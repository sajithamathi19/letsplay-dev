import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Users, Plus, Trash2, Edit2, RefreshCw, Phone, Mail, UserCheck, UserX, Briefcase, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Employee {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  designation: string | null;
  employment_type: string | null;
  is_active: boolean;
  created_at: string;
}

interface VREmployeeManagementProps {
  isSuperAdmin: boolean;
}

const VREmployeeManagement: React.FC<VREmployeeManagementProps> = ({ isSuperAdmin }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    designation: '',
    employment_type: 'full_time' as 'full_time' | 'part_time',
  });

  const loadEmployees = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('vr_employees')
      .select('*')
      .order('name');

    if (error) {
      toast.error('Failed to load employees');
      console.error(error);
    } else {
      setEmployees(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const handleAddEmployee = async () => {
    if (!formData.name.trim()) {
      toast.error('Please enter employee name');
      return;
    }

    const { error } = await supabase
      .from('vr_employees')
      .insert({
        name: formData.name.trim(),
        phone: formData.phone.trim() || null,
        email: formData.email.trim() || null,
        designation: formData.designation.trim() || null,
        employment_type: formData.employment_type,
      });

    if (error) {
      toast.error('Failed to add employee');
      return;
    }

    toast.success('Employee added successfully');
    setFormData({ name: '', phone: '', email: '', designation: '', employment_type: 'full_time' });
    setIsAddDialogOpen(false);
    loadEmployees();
  };

  const handleUpdateEmployee = async () => {
    if (!selectedEmployee || !formData.name.trim()) {
      toast.error('Please enter employee name');
      return;
    }

    const { error } = await supabase
      .from('vr_employees')
      .update({
        name: formData.name.trim(),
        phone: formData.phone.trim() || null,
        email: formData.email.trim() || null,
        designation: formData.designation.trim() || null,
        employment_type: formData.employment_type,
      })
      .eq('id', selectedEmployee.id);

    if (error) {
      toast.error('Failed to update employee');
      return;
    }

    toast.success('Employee updated successfully');
    setFormData({ name: '', phone: '', email: '', designation: '', employment_type: 'full_time' });
    setIsEditDialogOpen(false);
    setSelectedEmployee(null);
    loadEmployees();
  };

  const handleToggleActive = async (employee: Employee) => {
    const { error } = await supabase
      .from('vr_employees')
      .update({ is_active: !employee.is_active })
      .eq('id', employee.id);

    if (error) {
      toast.error('Failed to update status');
      return;
    }

    toast.success(`Employee ${!employee.is_active ? 'activated' : 'deactivated'}`);
    loadEmployees();
  };

  const handleDeleteEmployee = async (employee: Employee) => {
    if (!confirm(`Delete "${employee.name}"? This will also delete their attendance and schedule records.`)) return;

    const { error } = await supabase
      .from('vr_employees')
      .delete()
      .eq('id', employee.id);

    if (error) {
      toast.error('Failed to delete employee');
      return;
    }

    toast.success('Employee deleted');
    loadEmployees();
  };

  const openEditDialog = (employee: Employee) => {
    setSelectedEmployee(employee);
    setFormData({
      name: employee.name,
      phone: employee.phone || '',
      email: employee.email || '',
      designation: employee.designation || '',
      employment_type: (employee.employment_type as 'full_time' | 'part_time') || 'full_time',
    });
    setIsEditDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-violet-500" />
      </div>
    );
  }

  const activeEmployees = employees.filter(e => e.is_active);
  const inactiveEmployees = employees.filter(e => !e.is_active);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">Employees</h2>
          <p className="text-xs text-muted-foreground">
            {activeEmployees.length} active, {inactiveEmployees.length} inactive
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-7 text-xs bg-violet-500 hover:bg-violet-600">
              <Plus className="w-3 h-3 mr-1" />
              Add Employee
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-base">Add New Employee</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-3">
              <Input
                placeholder="Full name *"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="h-8 text-sm"
              />
              <Input
                placeholder="Phone number"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="h-8 text-sm"
              />
              <Input
                type="email"
                placeholder="Email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="h-8 text-sm"
              />
              <Input
                placeholder="Designation (e.g., Floor Staff)"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                className="h-8 text-sm"
              />
              <Select
                value={formData.employment_type}
                onValueChange={(value: 'full_time' | 'part_time') => setFormData({ ...formData, employment_type: value })}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="Employment Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_time" className="text-sm">Full Time</SelectItem>
                  <SelectItem value="part_time" className="text-sm">Part Time</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleAddEmployee} className="w-full h-8 text-sm bg-violet-500 hover:bg-violet-600">
                Add Employee
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {employees.map((employee) => (
          <Card key={employee.id} className={`relative ${!employee.is_active ? 'opacity-60' : ''}`}>
            <CardHeader className="pb-1 pt-3 px-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-1.5">
                  {employee.is_active ? (
                    <UserCheck className="w-4 h-4 text-green-500" />
                  ) : (
                    <UserX className="w-4 h-4 text-muted-foreground" />
                  )}
                  <CardTitle className="text-sm">{employee.name}</CardTitle>
                </div>
                <div className="flex items-center gap-0.5">
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => openEditDialog(employee)}
                    className="h-6 w-6"
                  >
                    <Edit2 className="w-3 h-3" />
                  </Button>
                  {isSuperAdmin && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => handleDeleteEmployee(employee)}
                      className="h-6 w-6 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-3">
              <div className="space-y-1 text-[11px] text-muted-foreground mb-2">
                {employee.designation && (
                  <div className="flex items-center gap-1.5">
                    <Briefcase className="w-3 h-3" />
                    {employee.designation}
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3 h-3" />
                  <span className={`px-1.5 py-0 rounded-full text-[10px] ${
                    employee.employment_type === 'full_time' 
                      ? 'bg-green-500/20 text-green-600' 
                      : 'bg-orange-500/20 text-orange-600'
                  }`}>
                    {employee.employment_type === 'full_time' ? 'Full Time' : 'Part Time'}
                  </span>
                </div>
                {employee.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3 h-3" />
                    {employee.phone}
                  </div>
                )}
                {employee.email && (
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3 h-3" />
                    {employee.email}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px]">{employee.is_active ? 'Active' : 'Inactive'}</span>
                <Switch
                  checked={employee.is_active}
                  onCheckedChange={() => handleToggleActive(employee)}
                  className="scale-75"
                />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {employees.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          <Users className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p className="text-xs">No employees yet. Add your first employee!</p>
        </div>
      )}

      {/* Edit Employee Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Edit Employee</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-3">
            <Input
              placeholder="Full name *"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="h-8 text-sm"
            />
            <Input
              placeholder="Phone number"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="h-8 text-sm"
            />
            <Input
              type="email"
              placeholder="Email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="h-8 text-sm"
            />
            <Input
              placeholder="Designation (e.g., Floor Staff)"
              value={formData.designation}
              onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
              className="h-8 text-sm"
            />
            <Select
              value={formData.employment_type}
              onValueChange={(value: 'full_time' | 'part_time') => setFormData({ ...formData, employment_type: value })}
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue placeholder="Employment Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="full_time" className="text-sm">Full Time</SelectItem>
                <SelectItem value="part_time" className="text-sm">Part Time</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleUpdateEmployee} className="w-full h-8 text-sm bg-violet-500 hover:bg-violet-600">
              Update Employee
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VREmployeeManagement;
