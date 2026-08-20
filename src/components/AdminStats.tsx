import React, { useMemo, useState } from 'react';
import { format, isWeekend, startOfDay, eachDayOfInterval, getHours, isSameDay, isAfter, isBefore, endOfDay } from 'date-fns';
import * as XLSX from 'xlsx';
import { WaiverForm } from '@/lib/types';
import { Users, TrendingUp, Calendar, Sun, Baby, UserCircle, User, CalendarDays, CheckCircle, Clock, Download, ArrowRight } from 'lucide-react';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, AreaChart, Area } from 'recharts';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface AdminStatsProps {
  waivers: WaiverForm[];
}

// Age categories
const getAgeCategory = (age: number): 'kids' | 'teens' | 'adults' => {
  if (age <= 12) return 'kids';
  if (age <= 17) return 'teens';
  return 'adults';
};

const AdminStats: React.FC<AdminStatsProps> = ({ waivers }) => {
  const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
  const [toDate, setToDate] = useState<Date | undefined>(undefined);
  
  // Determine if we're in "live today" mode (no date range selected)
  const isLiveToday = !fromDate && !toDate;
  const effectiveFromDate = fromDate || startOfDay(new Date());
  const effectiveToDate = toDate || endOfDay(new Date());

  const stats = useMemo(() => {
    // Filter waivers by date range
    const targetWaivers = waivers.filter(w => {
      const waiverDate = new Date(w.submittedAt);
      return (
        (isAfter(waiverDate, effectiveFromDate) || isSameDay(waiverDate, effectiveFromDate)) &&
        (isBefore(waiverDate, effectiveToDate) || isSameDay(waiverDate, effectiveToDate))
      );
    });
    
    // Total participants for target date (counting participants)
    const targetParticipants = targetWaivers.reduce((sum, w) => {
      if (w.bookingType === 'group') return sum + (w.groupSize || 0);
      return sum + w.participants.length;
    }, 0);

    // Age-based segmentation for FILTERED participants only
    let targetKidsCount = 0;
    let targetTeensCount = 0;
    let targetAdultsCount = 0;

    // Card type counting for target date
    let targetNewCardCount = 0;
    let targetOldCardCount = 0;

    targetWaivers.forEach(w => {
      w.participants.forEach(p => {
        const category = getAgeCategory(p.age);
        if (category === 'kids') targetKidsCount++;
        else if (category === 'teens') targetTeensCount++;
        else targetAdultsCount++;
      });
      // Count card types
      if (w.cardType === 'new_card') targetNewCardCount++;
      else if (w.cardType === 'old_card') targetOldCardCount++;
    });
    
    // Calculate returning customer rate (old cards = returning customers)
    const totalCards = targetNewCardCount + targetOldCardCount;
    const returningRate = totalCards > 0 ? Math.round((targetOldCardCount / totalCards) * 100) : 0;

    // Weekend vs Weekday analysis - for FILTERED waivers
    const weekendWaivers = targetWaivers.filter(w => isWeekend(new Date(w.submittedAt)));
    const weekdayWaivers = targetWaivers.filter(w => !isWeekend(new Date(w.submittedAt)));

    const weekendParticipants = weekendWaivers.reduce((sum, w) => {
      if (w.bookingType === 'group') return sum + (w.groupSize || 0);
      return sum + w.participants.length;
    }, 0);

    const weekdayParticipants = weekdayWaivers.reduce((sum, w) => {
      if (w.bookingType === 'group') return sum + (w.groupSize || 0);
      return sum + w.participants.length;
    }, 0);

    // Average per day calculations for filtered range
    const uniqueDays = new Set(targetWaivers.map(w => format(new Date(w.submittedAt), 'yyyy-MM-dd')));
    const avgParticipantsPerDay = uniqueDays.size > 0 
      ? Math.round((weekendParticipants + weekdayParticipants) / uniqueDays.size) 
      : 0;

    // Duration preference - for FILTERED waivers
    const duration30 = targetWaivers.filter(w => w.duration === 30).length;
    const duration60 = targetWaivers.filter(w => w.duration === 60).length;

    // Day-by-day trend for selected date range
    const rangeDays = eachDayOfInterval({
      start: startOfDay(effectiveFromDate),
      end: startOfDay(effectiveToDate)
    }).map(day => {
      const dayWaivers = targetWaivers.filter(w => 
        isSameDay(new Date(w.submittedAt), day)
      );
      
      let dayKids = 0;
      let dayTeens = 0;
      let dayAdults = 0;
      
      dayWaivers.forEach(w => {
        w.participants.forEach(p => {
          const category = getAgeCategory(p.age);
          if (category === 'kids') dayKids++;
          else if (category === 'teens') dayTeens++;
          else dayAdults++;
        });
      });

      return {
        day: format(day, 'EEE'),
        date: format(day, 'MMM d'),
        waivers: dayWaivers.length,
        kids: dayKids,
        teens: dayTeens,
        adults: dayAdults,
        total: dayKids + dayTeens + dayAdults,
        isWeekend: isWeekend(day)
      };
    });

    // Hourly trend analysis - for FILTERED waivers only
    const hourlyData: Record<number, { kids: number; teens: number; adults: number }> = {};
    for (let i = 9; i <= 21; i++) {
      hourlyData[i] = { kids: 0, teens: 0, adults: 0 };
    }

    targetWaivers.forEach(w => {
      const hour = getHours(new Date(w.submittedAt));
      if (hour >= 9 && hour <= 21) {
        w.participants.forEach(p => {
          const category = getAgeCategory(p.age);
          if (category === 'kids') hourlyData[hour].kids++;
          else if (category === 'teens') hourlyData[hour].teens++;
          else hourlyData[hour].adults++;
        });
      }
    });

    const hourlyTrend = Object.entries(hourlyData).map(([hour, data]) => ({
      hour: `${hour}:00`,
      hourNum: parseInt(hour),
      kids: data.kids,
      teens: data.teens,
      adults: data.adults,
      total: data.kids + data.teens + data.adults
    }));

    // Find peak hour
    const peakHour = hourlyTrend.reduce((max, curr) => 
      curr.total > max.total ? curr : max, hourlyTrend[0]
    );

    return {
      selectedDay: {
        waivers: targetWaivers.length,
        participants: targetParticipants,
        kids: targetKidsCount,
        teens: targetTeensCount,
        adults: targetAdultsCount,
        pending: targetWaivers.filter(w => w.status === 'pending').length,
        checkedIn: targetWaivers.filter(w => w.status === 'checked-in').length,
        completed: targetWaivers.filter(w => w.status === 'completed').length,
        newCardCount: targetNewCardCount,
        oldCardCount: targetOldCardCount,
        returningRate,
      },
      overall: {
        total: waivers.length,
        pending: waivers.filter(w => w.status === 'pending').length,
        checkedIn: waivers.filter(w => w.status === 'checked-in').length,
        completed: waivers.filter(w => w.status === 'completed').length,
      },
      ageGroups: {
        kids: targetKidsCount,
        teens: targetTeensCount,
        adults: targetAdultsCount,
        total: targetKidsCount + targetTeensCount + targetAdultsCount
      },
      weekendVsWeekday: {
        weekendWaivers: weekendWaivers.length,
        weekdayWaivers: weekdayWaivers.length,
        weekendParticipants,
        weekdayParticipants,
        avgWeekendParticipants: weekendWaivers.length > 0 ? Math.round(weekendParticipants / Math.max(1, new Set(weekendWaivers.map(w => format(new Date(w.submittedAt), 'yyyy-MM-dd'))).size)) : 0,
        avgWeekdayParticipants: weekdayWaivers.length > 0 ? Math.round(weekdayParticipants / Math.max(1, new Set(weekdayWaivers.map(w => format(new Date(w.submittedAt), 'yyyy-MM-dd'))).size)) : 0,
      },
      duration: {
        duration30,
        duration60,
        preference: duration60 > duration30 ? '60 min' : '30 min'
      },
      avgParticipantsPerDay,
      last7Days: rangeDays,
      hourlyTrend,
      peakHour
    };
  }, [waivers, effectiveFromDate, effectiveToDate]);

  const ageGroupData = [
    { name: 'Kids (≤12)', value: stats.ageGroups.kids, fill: 'hsl(var(--primary))' },
    { name: 'Teens (13-17)', value: stats.ageGroups.teens, fill: 'hsl(var(--secondary))' },
    { name: 'Adults (18+)', value: stats.ageGroups.adults, fill: 'hsl(var(--accent))' },
  ];

  const weekendWeekdayData = [
    { name: 'Weekday', value: stats.weekendVsWeekday.weekdayParticipants, fill: 'hsl(var(--primary))' },
    { name: 'Weekend', value: stats.weekendVsWeekday.weekendParticipants, fill: 'hsl(var(--secondary))' },
  ];

  const chartConfig = {
    waivers: {
      label: "Waivers",
      color: "hsl(var(--primary))",
    },
    kids: {
      label: "Kids",
      color: "hsl(var(--primary))",
    },
    teens: {
      label: "Teens",
      color: "hsl(var(--secondary))",
    },
    adults: {
      label: "Adults",
      color: "hsl(var(--accent))",
    },
    total: {
      label: "Total",
      color: "hsl(var(--primary))",
    },
  };

  // Download report for selected date range
  const downloadRangeReport = () => {
    const filteredData = waivers.filter(w => {
      const waiverDate = new Date(w.submittedAt);
      return (
        (isAfter(waiverDate, effectiveFromDate) || isSameDay(waiverDate, effectiveFromDate)) &&
        (isBefore(waiverDate, effectiveToDate) || isSameDay(waiverDate, effectiveToDate))
      );
    });

    if (filteredData.length === 0) {
      toast.error('No waivers found for this date range');
      return;
    }

    const periodLabel = isLiveToday 
      ? format(new Date(), 'yyyy-MM-dd') 
      : `${format(effectiveFromDate, 'yyyy-MM-dd')}_to_${format(effectiveToDate, 'yyyy-MM-dd')}`;

    const exportData: Record<string, string | number>[] = [];
    
    filteredData.forEach(w => {
      const baseData = {
        'Waiver ID': w.id,
        'Date': format(new Date(w.submittedAt), 'yyyy-MM-dd'),
        'Time': format(new Date(w.submittedAt), 'HH:mm'),
        'Accompanied By': `${(w.accompaniedByType || 'parent').charAt(0).toUpperCase() + (w.accompaniedByType || 'parent').slice(1)} - ${w.guardianName}`,
        'Mobile': w.mobileNumber,
        'Duration (min)': w.duration,
        'Duration Color': w.duration === 30 ? 'Orange' : 'Yellow',
        'Socks': w.socks === 'with_socks' ? `With Socks (${w.socksCount || 0})` : w.socks === 'without_socks' ? 'Without Socks' : 'N/A',
        'Status': w.status,
        'Entry Time': w.entryTime ? format(new Date(w.entryTime), 'HH:mm') : 'N/A',
        'Exit Time': w.exitTime ? format(new Date(w.exitTime), 'HH:mm') : 'N/A',
      };

      if (w.bookingType === 'group') {
        exportData.push({
          ...baseData,
          'Kid Name': `Group of ${w.groupSize}`,
          'Age': '',
          'Weight (kg)': '',
          'Gender': '',
          'Dress Color': '',
        });
      } else {
        w.participants.forEach((p, idx) => {
          exportData.push({
            ...(idx === 0 ? baseData : {
              'Waiver ID': '',
              'Date': '',
              'Time': '',
              'Accompanied By': '',
              'Mobile': '',
              'Duration (min)': '',
              'Duration Color': '',
              'Socks': '',
              'Status': '',
              'Entry Time': '',
              'Exit Time': '',
            }),
            'Kid Name': p.name,
            'Age': p.age,
            'Weight (kg)': p.weight,
            'Gender': p.gender,
            'Dress Color': p.dressColor,
          });
        });
      }
    });

    // Calculate socks summary
    const socksWithCount = filteredData.filter(w => w.socks === 'with_socks').length;
    const socksWithoutCount = filteredData.filter(w => w.socks === 'without_socks').length;
    const totalSocksGiven = filteredData
      .filter(w => w.socks === 'with_socks')
      .reduce((sum, w) => sum + (w.socksCount || 0), 0);

    // Add empty row and summary
    exportData.push({
      'Waiver ID': '', 'Date': '', 'Time': '', 'Accompanied By': '', 'Mobile': '',
      'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Status': '',
      'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '', 'Weight (kg)': '', 'Gender': '', 'Dress Color': '',
    });
    exportData.push({
      'Waiver ID': 'SOCKS SUMMARY', 'Date': '', 'Time': '', 'Accompanied By': '', 'Mobile': '',
      'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Status': '',
      'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '', 'Weight (kg)': '', 'Gender': '', 'Dress Color': '',
    });
    exportData.push({
      'Waiver ID': 'With Socks (Waivers)', 'Date': socksWithCount, 'Time': '', 'Accompanied By': '', 'Mobile': '',
      'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Status': '',
      'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '', 'Weight (kg)': '', 'Gender': '', 'Dress Color': '',
    });
    exportData.push({
      'Waiver ID': 'Total Socks Given', 'Date': totalSocksGiven, 'Time': '', 'Accompanied By': '', 'Mobile': '',
      'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Status': '',
      'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '', 'Weight (kg)': '', 'Gender': '', 'Dress Color': '',
    });
    exportData.push({
      'Waiver ID': 'Without Socks', 'Date': socksWithoutCount, 'Time': '', 'Accompanied By': '', 'Mobile': '',
      'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Status': '',
      'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '', 'Weight (kg)': '', 'Gender': '', 'Dress Color': '',
    });

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Waivers');
    
    const colWidths = Object.keys(exportData[0]).map(key => ({
      wch: Math.max(key.length, 15)
    }));
    ws['!cols'] = colWidths;

    XLSX.writeFile(wb, `Waivers_${periodLabel}.xlsx`);
    toast.success(`Downloaded ${filteredData.length} waivers`);
  };

  const handleResetToLive = () => {
    setFromDate(undefined);
    setToDate(undefined);
  };

  return (
    <div className="space-y-4 analytics-container">
      {/* Date Range Selector Header */}
      <div className="flex flex-col gap-3 bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            {/* From Date */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-[140px] justify-start text-left font-normal",
                    !fromDate && "text-muted-foreground"
                  )}
                >
                  <CalendarDays className="mr-2 h-4 w-4" />
                  {fromDate ? format(fromDate, "MMM d, yyyy") : "From"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 z-50" align="start">
                <CalendarComponent
                  mode="single"
                  selected={fromDate}
                  onSelect={(date) => {
                    setFromDate(date);
                    // If toDate is not set or is before fromDate, set it to same date
                    if (date && (!toDate || isBefore(toDate, date))) {
                      setToDate(date);
                    }
                  }}
                  disabled={(date) => date > new Date()}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>

            <ArrowRight className="w-4 h-4 text-muted-foreground" />

            {/* To Date */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-[140px] justify-start text-left font-normal",
                    !toDate && "text-muted-foreground"
                  )}
                >
                  <CalendarDays className="mr-2 h-4 w-4" />
                  {toDate ? format(toDate, "MMM d, yyyy") : "To"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 z-50" align="start">
                <CalendarComponent
                  mode="single"
                  selected={toDate}
                  onSelect={setToDate}
                  disabled={(date) => date > new Date() || (fromDate ? isBefore(date, fromDate) : false)}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>

            {!isLiveToday && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleResetToLive}
                className="text-muted-foreground"
              >
                Show Today (Live)
              </Button>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            {isLiveToday ? (
              <span className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-xs font-medium">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                Live Today
              </span>
            ) : (
              <span className="text-sm text-muted-foreground">
                {isSameDay(effectiveFromDate, effectiveToDate) 
                  ? format(effectiveFromDate, 'MMMM d, yyyy')
                  : `${format(effectiveFromDate, 'MMM d')} - ${format(effectiveToDate, 'MMM d, yyyy')}`
                }
              </span>
            )}
            
            <Button 
              onClick={downloadRangeReport}
              size="sm"
              className="gap-2"
            >
              <Download className="w-4 h-4" />
              Download
            </Button>
          </div>
        </div>
      </div>

      {/* Day Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="card-elevated p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Baby className="w-5 h-5 text-primary" />
            </div>
            <div>
              <div className="text-2xl analytics-value text-foreground">{stats.selectedDay.kids}</div>
              <div className="text-[10px] analytics-label">{isLiveToday ? 'Kids Today' : 'Kids'}</div>
            </div>
          </div>
        </div>
        
        <div className="card-elevated p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-secondary/10">
              <UserCircle className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <div className="text-2xl analytics-value text-foreground">{stats.selectedDay.teens}</div>
              <div className="text-[10px] analytics-label">{isLiveToday ? 'Teens Today' : 'Teens'}</div>
            </div>
          </div>
        </div>

        <div className="card-elevated p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-accent/10">
              <User className="w-5 h-5 text-accent-foreground" />
            </div>
            <div>
              <div className="text-2xl analytics-value text-foreground">{stats.selectedDay.adults}</div>
              <div className="text-[10px] analytics-label">{isLiveToday ? 'Adults Today' : 'Adults'}</div>
            </div>
          </div>
        </div>

        {/* Card Type Stats */}
        <div className="card-elevated p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <span className="text-lg">🆕</span>
            </div>
            <div>
              <div className="text-2xl analytics-value text-foreground">{stats.selectedDay.newCardCount}</div>
              <div className="text-[10px] analytics-label">New Cards</div>
            </div>
          </div>
        </div>

        <div className="card-elevated p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10">
              <span className="text-lg">🔄</span>
            </div>
            <div>
              <div className="text-2xl analytics-value text-foreground">{stats.selectedDay.oldCardCount}</div>
              <div className="text-[10px] analytics-label">Old Cards</div>
            </div>
          </div>
        </div>
      </div>

      {/* Returning Customer Rate */}
      <div className="card-elevated p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10">
              <TrendingUp className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <div className="text-[10px] analytics-label mb-1">Returning Customers</div>
              <div className="text-2xl analytics-value text-foreground">{stats.selectedDay.returningRate}%</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">
              {stats.selectedDay.oldCardCount} of {stats.selectedDay.newCardCount + stats.selectedDay.oldCardCount} customers
            </div>
            <div className="text-[10px] text-muted-foreground/70">
              came back this period
            </div>
          </div>
        </div>
        {/* Visual progress bar for returning rate */}
        <div className="mt-3 h-2 bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500"
            style={{ width: `${stats.selectedDay.returningRate}%` }}
          />
        </div>
      </div>

      {/* Age Group Distribution */}
      <div className="card-elevated p-4">
        <h3 className="text-sm analytics-heading mb-3 flex items-center gap-2">
          <Users className="w-4 h-4" />
          Age Group Distribution (All Time)
        </h3>
        <div className="grid grid-cols-3 gap-3 mb-3">
          <div className="text-center p-3 bg-primary/10 rounded-lg">
            <div className="text-xl analytics-value text-primary">{stats.ageGroups.kids}</div>
            <div className="text-[10px] analytics-label">Kids (≤12)</div>
          </div>
          <div className="text-center p-3 bg-secondary/10 rounded-lg">
            <div className="text-xl analytics-value text-secondary">{stats.ageGroups.teens}</div>
            <div className="text-[10px] analytics-label">Teens (13-17)</div>
          </div>
          <div className="text-center p-3 bg-accent/10 rounded-lg">
            <div className="text-xl analytics-value text-foreground">{stats.ageGroups.adults}</div>
            <div className="text-[10px] analytics-label">Adults (18+)</div>
          </div>
        </div>
        <div className="flex gap-2">
          {ageGroupData.map((group, idx) => (
            <div key={idx} className="flex-1">
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full rounded-full transition-all"
                  style={{ 
                    width: `${(group.value / Math.max(1, stats.ageGroups.total)) * 100}%`,
                    backgroundColor: group.fill
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Last 7 Days Trend */}
        <div className="card-elevated p-4">
          <h3 className="text-sm analytics-heading mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Last 7 Days Trend (by Age)
          </h3>
          <ChartContainer config={chartConfig} className="h-[200px] w-full">
            <BarChart data={stats.last7Days} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
              <XAxis 
                dataKey="day" 
                tick={{ fontSize: 11, fontFamily: 'Inter' }} 
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                tick={{ fontSize: 11, fontFamily: 'JetBrains Mono' }} 
                tickLine={false}
                axisLine={false}
                width={30}
              />
              <ChartTooltip 
                content={<ChartTooltipContent />}
                cursor={{ fill: 'hsl(var(--muted))' }}
              />
              <Bar 
                dataKey="kids" 
                stackId="a"
                fill="hsl(var(--primary))" 
                radius={[0, 0, 0, 0]}
                name="Kids"
              />
              <Bar 
                dataKey="teens" 
                stackId="a"
                fill="hsl(var(--secondary))" 
                radius={[0, 0, 0, 0]}
                name="Teens"
              />
              <Bar 
                dataKey="adults" 
                stackId="a"
                fill="hsl(var(--accent))" 
                radius={[4, 4, 0, 0]}
                name="Adults"
              />
            </BarChart>
          </ChartContainer>
        </div>

        {/* Weekend vs Weekday Analysis */}
        <div className="card-elevated p-4">
          <h3 className="text-sm analytics-heading mb-3 flex items-center gap-2">
            <Sun className="w-4 h-4" />
            Weekend vs Weekday
          </h3>
          <div className="flex items-center gap-4">
            <ChartContainer config={chartConfig} className="h-[140px] w-[140px]">
              <PieChart>
                <Pie
                  data={weekendWeekdayData}
                  cx="50%"
                  cy="50%"
                  innerRadius={35}
                  outerRadius={55}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {weekendWeekdayData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <ChartTooltip content={<ChartTooltipContent />} />
              </PieChart>
            </ChartContainer>
            <div className="flex-1 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-primary" />
                  <span className="text-sm font-medium">Weekday</span>
                </div>
                <div className="text-right">
                  <div className="analytics-value text-base">{stats.weekendVsWeekday.weekdayParticipants}</div>
                  <div className="text-[10px] analytics-label">~{stats.weekendVsWeekday.avgWeekdayParticipants}/day</div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-secondary" />
                  <span className="text-sm font-medium">Weekend</span>
                </div>
                <div className="text-right">
                  <div className="analytics-value text-base">{stats.weekendVsWeekday.weekendParticipants}</div>
                  <div className="text-[10px] analytics-label">~{stats.weekendVsWeekday.avgWeekendParticipants}/day</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hourly Time Trend - Redesigned */}
      <div className="card-elevated overflow-hidden">
        {/* Header with gradient background */}
        <div className="bg-gradient-to-r from-primary/20 via-secondary/15 to-accent/10 p-4 border-b border-border/50">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm analytics-heading flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-background/80 backdrop-blur-sm">
                  <Clock className="w-4 h-4 text-primary" />
                </div>
                Hourly Business Trend
              </h3>
              <p className="text-[10px] analytics-label mt-1 normal-case tracking-normal">
                Discover your busiest hours
              </p>
            </div>
            {stats.peakHour && (
              <div className="text-right bg-background/80 backdrop-blur-sm rounded-lg px-3 py-2 border border-primary/20">
                <div className="text-[10px] analytics-label">Peak Hour</div>
                <div className="text-lg analytics-value text-primary">{stats.peakHour.hour}</div>
                <div className="text-[10px] analytics-label">{stats.peakHour.total} visitors</div>
              </div>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 py-3 bg-muted/30 border-b border-border/30">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-primary shadow-sm shadow-primary/50" />
            <span className="text-xs font-medium analytics-heading">Kids</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-secondary shadow-sm shadow-secondary/50" />
            <span className="text-xs font-medium analytics-heading">Teens</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-accent shadow-sm shadow-accent/50" />
            <span className="text-xs font-medium analytics-heading">Adults</span>
          </div>
        </div>

        {/* Chart */}
        <div className="p-4">
          <ChartContainer config={chartConfig} className="h-[200px] w-full">
            <BarChart data={stats.hourlyTrend} margin={{ top: 10, right: 10, left: -15, bottom: 5 }}>
              <defs>
                <linearGradient id="kidsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={1} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.6} />
                </linearGradient>
                <linearGradient id="teensGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--secondary))" stopOpacity={1} />
                  <stop offset="100%" stopColor="hsl(var(--secondary))" stopOpacity={0.6} />
                </linearGradient>
                <linearGradient id="adultsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity={1} />
                  <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity={0.6} />
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="hour" 
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', fontFamily: 'Inter' }} 
                tickLine={false}
                axisLine={false}
                interval={0}
                angle={-45}
                textAnchor="end"
                height={40}
              />
              <YAxis 
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', fontFamily: 'JetBrains Mono' }} 
                tickLine={false}
                axisLine={false}
                width={25}
              />
              <ChartTooltip 
                content={<ChartTooltipContent />}
                cursor={{ fill: 'hsl(var(--muted))', opacity: 0.3 }}
              />
              <Bar 
                dataKey="kids" 
                stackId="hourly"
                fill="url(#kidsGradient)" 
                radius={[0, 0, 0, 0]}
                name="Kids"
              />
              <Bar 
                dataKey="teens" 
                stackId="hourly"
                fill="url(#teensGradient)" 
                radius={[0, 0, 0, 0]}
                name="Teens"
              />
              <Bar 
                dataKey="adults" 
                stackId="hourly"
                fill="url(#adultsGradient)" 
                radius={[3, 3, 0, 0]}
                name="Adults"
              />
            </BarChart>
          </ChartContainer>
        </div>

        {/* Quick Stats Footer */}
        <div className="grid grid-cols-3 divide-x divide-border/50 border-t border-border/50 bg-muted/20">
          <div className="p-3 text-center">
            <div className="text-[10px] analytics-label">Morning (9-12)</div>
            <div className="text-sm analytics-value mt-0.5">
              {stats.hourlyTrend.slice(0, 4).reduce((sum, h) => sum + h.total, 0)}
            </div>
          </div>
          <div className="p-3 text-center">
            <div className="text-[10px] analytics-label">Afternoon (12-17)</div>
            <div className="text-sm analytics-value mt-0.5">
              {stats.hourlyTrend.slice(3, 8).reduce((sum, h) => sum + h.total, 0)}
            </div>
          </div>
          <div className="p-3 text-center">
            <div className="text-[10px] analytics-label">Evening (17-21)</div>
            <div className="text-sm analytics-value mt-0.5">
              {stats.hourlyTrend.slice(8).reduce((sum, h) => sum + h.total, 0)}
            </div>
          </div>
        </div>
      </div>

      {/* Duration Preference */}
      <div className="card-elevated p-4">
        <h3 className="text-sm analytics-heading mb-3">Duration Preference</h3>
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium">30 min</span>
              <span className="analytics-value">{stats.duration.duration30}</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary rounded-full transition-all"
                style={{ 
                  width: `${(stats.duration.duration30 / Math.max(1, stats.duration.duration30 + stats.duration.duration60)) * 100}%` 
                }}
              />
            </div>
          </div>
          <div className="flex-1">
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium">60 min</span>
              <span className="analytics-value">{stats.duration.duration60}</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-secondary rounded-full transition-all"
                style={{ 
                  width: `${(stats.duration.duration60 / Math.max(1, stats.duration.duration30 + stats.duration.duration60)) * 100}%` 
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminStats;
