import * as XLSX from 'xlsx';
import { supabase } from '@/integrations/supabase/client';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { toast } from 'sonner';

interface Employee {
  id: string;
  name: string;
}

interface AttendanceRecord {
  employee_id: string;
  date: string;
  time_in: string | null;
  time_out: string | null;
  scheduled_start: string | null;
  scheduled_end: string | null;
  is_late: boolean;
  late_minutes: number | null;
  late_reason: string | null;
  extra_hours_minutes: number | null;
}

const formatMinutes = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
};

export const downloadAttendanceExcel = async (
  department: 'trampoline' | 'vr',
  month: Date
) => {
  const monthStart = format(startOfMonth(month), 'yyyy-MM-dd');
  const monthEnd = format(endOfMonth(month), 'yyyy-MM-dd');
  const monthLabel = format(month, 'MMMM yyyy');

  const employeeTable = department === 'trampoline' ? 'trampoline_employees' : 'vr_employees';
  const attendanceTable = department === 'trampoline' ? 'trampoline_attendance' : 'vr_attendance';
  const deptLabel = department === 'trampoline' ? 'Trampoline' : 'VR Gaming';

  toast.info('Generating report...');

  const [empResult, attResult] = await Promise.all([
    supabase.from(employeeTable).select('id, name').eq('is_active', true).order('name'),
    supabase.from(attendanceTable).select('*').gte('date', monthStart).lte('date', monthEnd).order('date'),
  ]);

  if (empResult.error || attResult.error) {
    toast.error('Failed to fetch data');
    return;
  }

  const employees: Employee[] = empResult.data || [];
  const records: AttendanceRecord[] = attResult.data || [];

  const empMap = new Map(employees.map(e => [e.id, e.name]));

  const wb = XLSX.utils.book_new();

  // Sheet 1: Daily Records
  const dailyRows = records.map(r => ({
    'Date': format(new Date(r.date), 'dd MMM yyyy'),
    'Day': format(new Date(r.date), 'EEEE'),
    'Employee': empMap.get(r.employee_id) || 'Unknown',
    'Scheduled Start': r.scheduled_start || '-',
    'Scheduled End': r.scheduled_end || '-',
    'Time In': r.time_in ? format(new Date(r.time_in), 'hh:mm a') : '-',
    'Time Out': r.time_out ? format(new Date(r.time_out), 'hh:mm a') : '-',
    'Late': r.is_late ? 'Yes' : 'No',
    'Late Minutes': r.late_minutes || 0,
    'Late Reason': r.late_reason || '-',
    'Extra Minutes': r.extra_hours_minutes || 0,
  }));

  const ws1 = XLSX.utils.json_to_sheet(dailyRows.length > 0 ? dailyRows : [{ 'Date': 'No records found' }]);
  // Set column widths
  ws1['!cols'] = [
    { wch: 14 }, { wch: 10 }, { wch: 20 }, { wch: 14 }, { wch: 14 },
    { wch: 12 }, { wch: 12 }, { wch: 6 }, { wch: 12 }, { wch: 30 }, { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, 'Daily Records');

  // Sheet 2: Monthly Summary
  const statsMap: Record<string, { late_count: number; total_late: number; total_extra: number; days_present: number }> = {};
  employees.forEach(e => {
    statsMap[e.id] = { late_count: 0, total_late: 0, total_extra: 0, days_present: 0 };
  });
  records.forEach(r => {
    if (statsMap[r.employee_id]) {
      statsMap[r.employee_id].days_present++;
      if (r.is_late) statsMap[r.employee_id].late_count++;
      statsMap[r.employee_id].total_late += r.late_minutes || 0;
      statsMap[r.employee_id].total_extra += r.extra_hours_minutes || 0;
    }
  });

  const summaryRows = employees.map(e => {
    const s = statsMap[e.id];
    return {
      'Employee': e.name,
      'Days Present': s.days_present,
      'Late Count': s.late_count,
      'Total Late Time': formatMinutes(s.total_late),
      'Total Extra Time': formatMinutes(s.total_extra),
      'Status': s.late_count > 3 ? 'EXCEEDED LIMIT' : s.late_count === 3 ? 'AT LIMIT' : 'OK',
    };
  });

  const ws2 = XLSX.utils.json_to_sheet(summaryRows.length > 0 ? summaryRows : [{ 'Employee': 'No employees found' }]);
  ws2['!cols'] = [
    { wch: 20 }, { wch: 14 }, { wch: 12 }, { wch: 16 }, { wch: 16 }, { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, ws2, 'Monthly Summary');

  const fileName = `${deptLabel}_Attendance_${format(month, 'MMM_yyyy')}.xlsx`;
  XLSX.writeFile(wb, fileName);
  toast.success(`Downloaded ${fileName}`);
};
