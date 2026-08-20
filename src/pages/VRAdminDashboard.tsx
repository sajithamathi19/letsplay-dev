import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Gamepad2, LogOut, Package, Users, Calendar, ClipboardCheck, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import VRStockManagement from '@/components/vr/VRStockManagement';
import VREmployeeManagement from '@/components/vr/VREmployeeManagement';
import VRScheduleManagement from '@/components/vr/VRScheduleManagement';
import VRAttendanceManagement from '@/components/vr/VRAttendanceManagement';
import StaffBookingDashboard from '@/components/booking/StaffBookingDashboard';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const VRAdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, adminRole, isLoading: authLoading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState('attendance');

  useEffect(() => {
    if (!authLoading && (!user || (adminRole !== 'vr_store_manager' && adminRole !== 'super_admin'))) {
      navigate('/vr-admin');
    }
  }, [user, adminRole, authLoading, navigate]);
  // Birthday booking notifications
useEffect(() => {
  if (!user) return;

  const checkPendingBirthdays = async () => {
    const { data } = await supabase
      .from('birthday_bookings')
      .select('id')
      .eq('status', 'pending');

    if (data && data.length > 0) {
      toast.warning(
        `🎂 You have ${data.length} pending birthday booking${data.length > 1 ? 's' : ''}! Check the Super Admin dashboard.`,
        { duration: 10000 }
      );
    }
  };

  checkPendingBirthdays();
  const hourlyTimer = setInterval(checkPendingBirthdays, 60 * 60 * 1000);
  return () => clearInterval(hourlyTimer);
}, [user]);

  const handleLogout = async () => {
    await signOut();
    navigate('/vr-admin');
  };

  const isSuperAdmin = adminRole === 'super_admin';

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-500/5 via-background to-purple-500/5">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-card/80 backdrop-blur-md border-b border-border/50 shadow-sm">
        <div className="container py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500/20 to-purple-500/10 flex items-center justify-center border border-violet-500/20">
                <Gamepad2 className="w-4 h-4 text-violet-500" />
              </div>
              <div>
                <h1 className="text-sm font-bold bg-gradient-to-r from-violet-500 to-purple-500 bg-clip-text text-transparent">
                  VR Gaming Dashboard
                </h1>
                <p className="text-[10px] text-muted-foreground">
                  {isSuperAdmin ? 'Super Admin' : 'Store Manager'} • {user?.email}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <LogOut className="w-3 h-3 mr-1" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-flex h-8">
            <TabsTrigger value="attendance" className="flex items-center gap-1.5 text-xs h-7">
              <ClipboardCheck className="w-3 h-3" />
              <span className="hidden sm:inline">Attendance</span>
            </TabsTrigger>
            <TabsTrigger value="schedule" className="flex items-center gap-1.5 text-xs h-7">
              <Calendar className="w-3 h-3" />
              <span className="hidden sm:inline">Schedules</span>
            </TabsTrigger>
            <TabsTrigger value="employees" className="flex items-center gap-1.5 text-xs h-7">
              <Users className="w-3 h-3" />
              <span className="hidden sm:inline">Employees</span>
            </TabsTrigger>
            <TabsTrigger value="stock" className="flex items-center gap-1.5 text-xs h-7">
              <Package className="w-3 h-3" />
              <span className="hidden sm:inline">Stock</span>
            </TabsTrigger>
            <TabsTrigger value="bookings" className="flex items-center gap-1.5 text-xs h-7">
              <CalendarDays className="w-3 h-3" />
              <span className="hidden sm:inline">Bookings</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="attendance">
            <VRAttendanceManagement isSuperAdmin={isSuperAdmin} />
          </TabsContent>

          <TabsContent value="schedule">
            <VRScheduleManagement isSuperAdmin={isSuperAdmin} />
          </TabsContent>

          <TabsContent value="employees">
            <VREmployeeManagement isSuperAdmin={isSuperAdmin} />
          </TabsContent>

          <TabsContent value="stock">
            <VRStockManagement isSuperAdmin={isSuperAdmin} />
          </TabsContent>

          <TabsContent value="bookings">
            <StaffBookingDashboard
              branch="vr_mall"
              activity="vr"
            />
          </TabsContent>

        </Tabs>
      </main>
    </div>
  );
};

export default VRAdminDashboard;