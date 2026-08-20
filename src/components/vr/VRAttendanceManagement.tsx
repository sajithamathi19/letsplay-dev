import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { 
  ClipboardCheck, Clock, AlertTriangle, TrendingUp, RefreshCw, 
  Play, Square, ChevronLeft, ChevronRight, Calendar, Download
} from 'lucide-react';
import { downloadAttendanceExcel } from '@/lib/attendanceExcelExport';
import { toast } from 'sonner';
import { format, startOfMonth, endOfMonth, startOfWeek, addDays, addMonths, subMonths } from 'date-fns';

interface Employee {
  id: string;
  name: string;
  is_active: boolean;
}

interface Attendance {
  id: string;
  employee_id: string;
  date: string;
  time_in: string | null;
  time_out: string | null;
  scheduled_start: string | null;
  scheduled_end: string | null;
  is_late: boolean;
  late_reason: string | null;
  late_minutes: number;
  extra_hours_minutes: number;
  employee?: Employee;
}

interface Schedule {
  employee_id: string;
  scheduled_start: string | null;
  scheduled_end: string | null;
  is_day_off: boolean;
}

interface MonthlyStats {
  employee_id: string;
  employee_name: string;
  late_count: number;
  total_late_minutes: number;
  total_extra_minutes: number;
}

interface VRAttendanceManagementProps {
  isSuperAdmin: boolean;
}

const VRAttendanceManagement: React.FC<VRAttendanceManagementProps> = ({ isSuperAdmin }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<Attendance[]>([]);
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [todaySchedules, setTodaySchedules] = useState<Record<string, Schedule>>({});
  const [lateReasonDialog, setLateReasonDialog] = useState<{ open: boolean; employeeId: string; attendanceId: string }>({
    open: false,
    employeeId: '',
    attendanceId: '',
  });
  const [lateReason, setLateReason] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const today = format(new Date(), 'yyyy-MM-dd');
  const dayOfWeek = new Date().getDay();
  const weekStart = format(startOfWeek(new Date(), { weekStartsOn: 0 }), 'yyyy-MM-dd');

  const loadData = async () => {
    setLoading(true);

    const [employeesResult, attendanceResult, schedulesResult] = await Promise.all([
      supabase.from('vr_employees').select('*').eq('is_active', true).order('name'),
      supabase.from('vr_attendance').select('*').eq('date', today),
      supabase.from('vr_schedules')
        .select('*')
        .eq('week_start_date', weekStart)
        .eq('day_of_week', dayOfWeek),
    ]);

    if (employeesResult.data) {
      setEmployees(employeesResult.data);
    }

    if (attendanceResult.data) {
      setTodayAttendance(attendanceResult.data);
    }

    if (schedulesResult.data) {
      const scheduleMap: Record<string, Schedule> = {};
      schedulesResult.data.forEach(s => {
        scheduleMap[s.employee_id] = s;
      });
      setTodaySchedules(scheduleMap);
    }

    // Load monthly stats
    const monthStart = format(startOfMonth(currentMonth), 'yyyy-MM-dd');
    const monthEnd = format(endOfMonth(currentMonth), 'yyyy-MM-dd');

    const { data: monthlyData } = await supabase
      .from('vr_attendance')
      .select('employee_id, is_late, late_minutes, extra_hours_minutes')
      .gte('date', monthStart)
      .lte('date', monthEnd);

    if (monthlyData && employeesResult.data) {
      const stats: Record<string, MonthlyStats> = {};
      
      employeesResult.data.forEach(emp => {
        stats[emp.id] = {
          employee_id: emp.id,
          employee_name: emp.name,
          late_count: 0,
          total_late_minutes: 0,
          total_extra_minutes: 0,
        };
      });

      monthlyData.forEach(record => {
        if (stats[record.employee_id]) {
          if (record.is_late) {
            stats[record.employee_id].late_count++;
          }
          stats[record.employee_id].total_late_minutes += record.late_minutes || 0;
          stats[record.employee_id].total_extra_minutes += record.extra_hours_minutes || 0;
        }
      });

      setMonthlyStats(Object.values(stats));
    }

    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [currentMonth]);

  const getEmployeeAttendance = (employeeId: string) => {
    return todayAttendance.find(a => a.employee_id === employeeId);
  };

  const handleTimeIn = async (employeeId: string) => {
    const now = new Date();
    const schedule = todaySchedules[employeeId];
    
    let isLate = false;
    let lateMinutes = 0;

    if (schedule?.scheduled_start) {
      const [schedHour, schedMin] = schedule.scheduled_start.split(':').map(Number);
      const scheduledTime = new Date();
      scheduledTime.setHours(schedHour, schedMin, 0, 0);
      
      if (now > scheduledTime) {
        isLate = true;
        lateMinutes = Math.round((now.getTime() - scheduledTime.getTime()) / (1000 * 60));
      }
    }

    const { data, error } = await supabase
      .from('vr_attendance')
      .insert({
        employee_id: employeeId,
        date: today,
        time_in: now.toISOString(),
        scheduled_start: schedule?.scheduled_start || null,
        scheduled_end: schedule?.scheduled_end || null,
        is_late: isLate,
        late_minutes: lateMinutes,
      })
      .select()
      .single();

    if (error) {
      toast.error('Failed to record time in');
      console.error(error);
      return;
    }

    if (isLate) {
      setLateReasonDialog({ open: true, employeeId, attendanceId: data.id });
    } else {
      toast.success('Time in recorded');
    }

    loadData();
  };

  const handleTimeOut = async (employeeId: string) => {
    const attendance = getEmployeeAttendance(employeeId);
    if (!attendance) return;

    const now = new Date();
    let extraMinutes = 0;

    if (attendance.scheduled_end) {
      const [schedHour, schedMin] = attendance.scheduled_end.split(':').map(Number);
      const scheduledEnd = new Date();
      scheduledEnd.setHours(schedHour, schedMin, 0, 0);
      
      if (now > scheduledEnd) {
        extraMinutes = Math.round((now.getTime() - scheduledEnd.getTime()) / (1000 * 60));
      }
    }

    const { error } = await supabase
      .from('vr_attendance')
      .update({
        time_out: now.toISOString(),
        extra_hours_minutes: extraMinutes,
      })
      .eq('id', attendance.id);

    if (error) {
      toast.error('Failed to record time out');
      return;
    }

    toast.success(`Time out recorded${extraMinutes > 0 ? `. Extra time: ${Math.floor(extraMinutes / 60)}h ${extraMinutes % 60}m` : ''}`);
    loadData();
  };

  const handleSaveLateReason = async () => {
    if (!lateReasonDialog.attendanceId) return;

    const { error } = await supabase
      .from('vr_attendance')
      .update({ late_reason: lateReason })
      .eq('id', lateReasonDialog.attendanceId);

    if (error) {
      toast.error('Failed to save reason');
      return;
    }

    toast.success('Late reason saved');
    setLateReason('');
    setLateReasonDialog({ open: false, employeeId: '', attendanceId: '' });
    loadData();
  };

  const formatMinutes = (minutes: number) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => direction === 'next' ? addMonths(prev, 1) : subMonths(prev, 1));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-violet-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Attendance</h2>
          <p className="text-[10px] text-muted-foreground">{format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadData} className="h-7 px-2 text-xs">
          <RefreshCw className="w-3 h-3 mr-1" />
          Refresh
        </Button>
      </div>

      {/* Today's Attendance */}
      <Card>
        <CardHeader className="py-3 px-4">
          <CardTitle className="flex items-center gap-2 text-xs font-semibold">
            <ClipboardCheck className="w-3.5 h-3.5 text-violet-500" />
            Today's Attendance
          </CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          {employees.length === 0 ? (
            <p className="text-center text-muted-foreground py-4 text-xs">No active employees</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[10px] h-8 py-1">Employee</TableHead>
                  <TableHead className="text-[10px] h-8 py-1">Scheduled</TableHead>
                  <TableHead className="text-[10px] h-8 py-1">Time In</TableHead>
                  <TableHead className="text-[10px] h-8 py-1">Time Out</TableHead>
                  <TableHead className="text-[10px] h-8 py-1">Status</TableHead>
                  <TableHead className="text-[10px] h-8 py-1">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map(employee => {
                  const attendance = getEmployeeAttendance(employee.id);
                  const schedule = todaySchedules[employee.id];
                  const isDayOff = schedule?.is_day_off;

                  return (
                    <TableRow key={employee.id}>
                      <TableCell className="font-medium text-[11px] py-2">{employee.name}</TableCell>
                      <TableCell className="text-[11px] py-2">
                        {isDayOff ? (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Day Off</Badge>
                        ) : schedule?.scheduled_start ? (
                          <span className="text-[11px]">
                            {schedule.scheduled_start} - {schedule.scheduled_end}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-[11px]">Not set</span>
                        )}
                      </TableCell>
                      <TableCell className="text-[11px] py-2">
                        {attendance?.time_in ? format(new Date(attendance.time_in), 'hh:mm a') : '-'}
                      </TableCell>
                      <TableCell className="text-[11px] py-2">
                        {attendance?.time_out ? format(new Date(attendance.time_out), 'hh:mm a') : '-'}
                      </TableCell>
                      <TableCell className="py-2">
                        {attendance?.is_late && (
                          <div className="flex flex-col gap-0.5">
                            <Badge variant="destructive" className="w-fit text-[10px] px-1.5 py-0">
                              Late {formatMinutes(attendance.late_minutes)}
                            </Badge>
                            {attendance.late_reason && (
                              <span className="text-[10px] text-muted-foreground">{attendance.late_reason}</span>
                            )}
                          </div>
                        )}
                        {attendance?.extra_hours_minutes > 0 && (
                          <Badge variant="outline" className="bg-green-50 text-green-700 w-fit text-[10px] px-1.5 py-0">
                            +{formatMinutes(attendance.extra_hours_minutes)}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="py-2">
                        {!isDayOff && (
                          <div className="flex gap-1">
                            {!attendance ? (
                              <Button
                                size="sm"
                                onClick={() => handleTimeIn(employee.id)}
                                className="bg-green-500 hover:bg-green-600 h-6 px-2 text-[10px]"
                              >
                                <Play className="w-2.5 h-2.5 mr-1" />
                                Time In
                              </Button>
                            ) : !attendance.time_out ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleTimeOut(employee.id)}
                                className="h-6 px-2 text-[10px]"
                              >
                                <Square className="w-2.5 h-2.5 mr-1" />
                                Time Out
                              </Button>
                            ) : (
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Completed</Badge>
                            )}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Monthly Summary */}
      <Card>
        <CardHeader className="py-3 px-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-xs font-semibold">
              <Calendar className="w-3.5 h-3.5 text-violet-500" />
              Monthly Summary
            </CardTitle>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadAttendanceExcel('vr', currentMonth)}
                className="h-6 px-2 text-[10px]"
              >
                <Download className="w-3 h-3 mr-1" />
                Excel
              </Button>
              <Button variant="outline" size="icon" onClick={() => navigateMonth('prev')} className="h-6 w-6">
                <ChevronLeft className="w-3 h-3" />
              </Button>
              <span className="text-[11px] font-medium min-w-[90px] text-center">
                {format(currentMonth, 'MMMM yyyy')}
              </span>
              <Button variant="outline" size="icon" onClick={() => navigateMonth('next')} className="h-6 w-6">
                <ChevronRight className="w-3 h-3" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-4 pb-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] h-8 py-1">Employee</TableHead>
                <TableHead className="text-[10px] h-8 py-1">Late Count</TableHead>
                <TableHead className="text-[10px] h-8 py-1">Total Late Time</TableHead>
                <TableHead className="text-[10px] h-8 py-1">Extra Hours</TableHead>
                <TableHead className="text-[10px] h-8 py-1">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthlyStats.map(stat => (
                <TableRow key={stat.employee_id}>
                  <TableCell className="font-medium text-[11px] py-2">{stat.employee_name}</TableCell>
                  <TableCell className="text-[11px] py-2">
                    <span className={stat.late_count > 3 ? 'text-destructive font-bold' : ''}>
                      {stat.late_count}
                    </span>
                    {stat.late_count > 3 && (
                      <AlertTriangle className="w-3 h-3 inline ml-1 text-destructive" />
                    )}
                  </TableCell>
                  <TableCell className="text-[11px] py-2">{formatMinutes(stat.total_late_minutes)}</TableCell>
                  <TableCell className="text-green-600 text-[11px] py-2">
                    {stat.total_extra_minutes > 0 ? `+${formatMinutes(stat.total_extra_minutes)}` : '-'}
                  </TableCell>
                  <TableCell className="py-2">
                    {stat.late_count > 3 ? (
                      <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Exceeded limit</Badge>
                    ) : stat.late_count === 3 ? (
                      <Badge variant="outline" className="bg-yellow-50 text-yellow-700 text-[10px] px-1.5 py-0">At limit</Badge>
                    ) : (
                      <Badge variant="outline" className="bg-green-50 text-green-700 text-[10px] px-1.5 py-0">OK</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Late Reason Dialog */}
      <Dialog 
        open={lateReasonDialog.open} 
        onOpenChange={(open) => {
          if (!open) {
            setLateReasonDialog({ open: false, employeeId: '', attendanceId: '' });
            setLateReason('');
          }
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-orange-500 text-sm">
              <AlertTriangle className="w-4 h-4" />
              Late Arrival - Reason Required
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <p className="text-xs text-muted-foreground">
              Employee arrived late. Please provide a reason (optional but recommended).
            </p>
            <Textarea
              placeholder="Enter reason for being late..."
              value={lateReason}
              onChange={(e) => setLateReason(e.target.value)}
              rows={2}
              className="text-xs"
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLateReasonDialog({ open: false, employeeId: '', attendanceId: '' });
                  setLateReason('');
                }}
                className="flex-1 h-7 text-xs"
              >
                Skip
              </Button>
              <Button
                size="sm"
                onClick={handleSaveLateReason}
                className="flex-1 h-7 text-xs bg-violet-500 hover:bg-violet-600"
              >
                Save Reason
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VRAttendanceManagement;
