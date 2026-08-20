import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Calendar, ChevronLeft, ChevronRight, RefreshCw, Save, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { format, startOfWeek, addDays, addWeeks, subWeeks } from 'date-fns';

interface Employee {
  id: string;
  name: string;
  is_active: boolean;
}

interface Schedule {
  id?: string;
  employee_id: string;
  week_start_date: string;
  day_of_week: number;
  scheduled_start: string | null;
  scheduled_end: string | null;
  is_day_off: boolean;
  day_off_type: string | null;
}

const DAY_OFF_TYPES = [
  'Comp Off – Worked on Weekly Off',
  'Comp Off – Worked on Weekend Peak Day',
  'Comp Off – Worked on Public Holiday',
  'Comp Off – Event Duty',
  'Comp Off – Late Night Shift Extension',
  'Comp Off – Emergency Duty Call',
  'Comp Off – Festival Rush Support',
  'Sick Leave (SL)',
  'Earned Leave (EL)',
];

interface TrampolineScheduleManagementProps {
  isSuperAdmin: boolean;
}

const DAYS_OF_WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const TrampolineScheduleManagement: React.FC<TrampolineScheduleManagementProps> = ({ isSuperAdmin }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentWeekStart, setCurrentWeekStart] = useState(() => 
    startOfWeek(new Date(), { weekStartsOn: 0 })
  );
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [localSchedules, setLocalSchedules] = useState<Record<number, Schedule>>({});

  const weekStartStr = format(currentWeekStart, 'yyyy-MM-dd');

  const loadData = async () => {
    setLoading(true);
    
    const [employeesResult, schedulesResult] = await Promise.all([
      supabase.from('trampoline_employees').select('id, name, is_active').eq('is_active', true).order('name'),
      supabase.from('trampoline_schedules').select('*').eq('week_start_date', weekStartStr),
    ]);

    if (employeesResult.error) {
      toast.error('Failed to load employees');
    } else {
      setEmployees(employeesResult.data || []);
      if (!selectedEmployee && employeesResult.data?.length) {
        setSelectedEmployee(employeesResult.data[0].id);
      }
    }

    if (!schedulesResult.error) {
      setSchedules(schedulesResult.data || []);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [currentWeekStart]);

  useEffect(() => {
    if (selectedEmployee) {
      const employeeSchedules = schedules.filter(s => s.employee_id === selectedEmployee);
      const scheduleMap: Record<number, Schedule> = {};
      
      for (let day = 0; day < 7; day++) {
        const existing = employeeSchedules.find(s => s.day_of_week === day);
        scheduleMap[day] = existing || {
          employee_id: selectedEmployee,
          week_start_date: weekStartStr,
          day_of_week: day,
          scheduled_start: null,
          scheduled_end: null,
          is_day_off: false,
          day_off_type: null,
        };
      }
      
      setLocalSchedules(scheduleMap);
    }
  }, [selectedEmployee, schedules, weekStartStr]);

  const handleScheduleChange = (day: number, field: string, value: string | boolean) => {
    setLocalSchedules(prev => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  };

  const handleSaveSchedule = async () => {
    if (!selectedEmployee) {
      toast.error('Please select an employee');
      return;
    }

    setSaving(true);

    try {
      for (const day of Object.keys(localSchedules).map(Number)) {
        const schedule = localSchedules[day];
        
        if (schedule.id) {
          await supabase
            .from('trampoline_schedules')
            .update({
              scheduled_start: schedule.scheduled_start,
              scheduled_end: schedule.scheduled_end,
              is_day_off: schedule.is_day_off,
              day_off_type: schedule.is_day_off ? schedule.day_off_type : null,
            })
            .eq('id', schedule.id);
        } else {
          await supabase
            .from('trampoline_schedules')
            .insert({
              employee_id: selectedEmployee,
              week_start_date: weekStartStr,
              day_of_week: day,
              scheduled_start: schedule.scheduled_start,
              scheduled_end: schedule.scheduled_end,
              is_day_off: schedule.is_day_off,
              day_off_type: schedule.is_day_off ? schedule.day_off_type : null,
            });
        }
      }

      toast.success('Schedule saved successfully');
      loadData();
    } catch (error) {
      toast.error('Failed to save schedule');
      console.error(error);
    }

    setSaving(false);
  };

  const navigateWeek = (direction: 'prev' | 'next') => {
    setCurrentWeekStart(prev => direction === 'next' ? addWeeks(prev, 1) : subWeeks(prev, 1));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Weekly Schedule</h2>
          <p className="text-muted-foreground">Set work hours for each employee</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => navigateWeek('prev')}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="px-4 py-2 bg-muted rounded-lg text-sm font-medium min-w-[200px] text-center">
            Week of {format(currentWeekStart, 'MMM d, yyyy')}
          </div>
          <Button variant="outline" size="icon" onClick={() => navigateWeek('next')}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Employee Schedule
            </CardTitle>
            <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                {employees.map(emp => (
                  <SelectItem key={emp.id} value={emp.id}>{emp.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {employees.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No active employees. Add employees first.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {DAYS_OF_WEEK.map((dayName, dayIndex) => {
                const daySchedule = localSchedules[dayIndex];
                const dayDate = format(addDays(currentWeekStart, dayIndex), 'MMM d');
                
                return (
                  <div key={dayIndex} className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 bg-muted/50 rounded-lg">
                    <div className="w-32 font-medium">
                      <div>{dayName}</div>
                      <div className="text-sm text-muted-foreground">{dayDate}</div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <span className="text-sm">Day Off</span>
                      <Switch
                        checked={daySchedule?.is_day_off || false}
                        onCheckedChange={(checked) => handleScheduleChange(dayIndex, 'is_day_off', checked)}
                      />
                    </div>

                    {daySchedule?.is_day_off && (
                      <div className="flex-1">
                        <Select
                          value={daySchedule?.day_off_type || ''}
                          onValueChange={(val) => handleScheduleChange(dayIndex, 'day_off_type', val)}
                        >
                          <SelectTrigger className="w-full sm:w-[280px]">
                            <SelectValue placeholder="Select leave/comp off type" />
                          </SelectTrigger>
                          <SelectContent>
                            {DAY_OFF_TYPES.map(type => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {!daySchedule?.is_day_off && (
                      <div className="flex items-center gap-2 flex-1">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <Input
                          type="time"
                          value={daySchedule?.scheduled_start || ''}
                          onChange={(e) => handleScheduleChange(dayIndex, 'scheduled_start', e.target.value)}
                          className="w-32"
                        />
                        <span>to</span>
                        <Input
                          type="time"
                          value={daySchedule?.scheduled_end || ''}
                          onChange={(e) => handleScheduleChange(dayIndex, 'scheduled_end', e.target.value)}
                          className="w-32"
                        />
                      </div>
                    )}
                  </div>
                );
              })}

              <Button
                onClick={handleSaveSchedule}
                disabled={saving}
                className="w-full"
              >
                {saving ? (
                  <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Schedule
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default TrampolineScheduleManagement;
