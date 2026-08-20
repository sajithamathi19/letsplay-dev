import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ArrowLeft, LogOut, RefreshCw, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import StockManagement from '@/components/StockManagement';

const StockManagementPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, adminRole, isLoading: authLoading, signOut } = useAuth();

  // Redirect if not logged in or not admin
  React.useEffect(() => {
    if (!authLoading && (!user || !adminRole)) {
      navigate('/admin');
    }
  }, [user, adminRole, authLoading, navigate]);

  const handleLogout = async () => {
    await signOut();
    navigate(adminRole === 'super_admin' ? '/superadmin' : '/admin');
  };

  const isSuperAdmin = adminRole === 'super_admin';

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-card/80 backdrop-blur-md border-b border-border/50 shadow-sm">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(isSuperAdmin ? '/superadmin/dashboard' : '/admin/dashboard')}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <div className="flex items-center gap-2">
                  <Package className="w-6 h-6 text-primary" />
                  <h1 className="text-xl font-bold">Stock Management</h1>
                </div>
                <p className="text-xs text-muted-foreground">
                  {isSuperAdmin ? 'Super Admin' : 'Store Manager'} • Manage inventory
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleLogout}
                className="flex flex-col items-center p-2 hover:bg-destructive/10 rounded-xl transition-all duration-200 min-w-[60px] group"
              >
                <div className="w-9 h-9 rounded-xl bg-destructive/10 flex items-center justify-center group-hover:bg-destructive/20 transition-colors">
                  <LogOut className="w-4 h-4 text-destructive" />
                </div>
                <span className="text-[10px] mt-1 text-destructive">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-6">
        <StockManagement isSuperAdmin={isSuperAdmin} />
      </main>
    </div>
  );
};

export default StockManagementPage;
