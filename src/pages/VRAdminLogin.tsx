import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Lock, User, ArrowRight, Gamepad2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';

const VRAdminLogin: React.FC = () => {
  const navigate = useNavigate();
  const { signIn, user, adminRole, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Redirect if already logged in with correct role
  useEffect(() => {
    if (!isLoading && user && (adminRole === 'vr_store_manager' || adminRole === 'super_admin')) {
      navigate('/vr-admin/dashboard');
    }
  }, [user, adminRole, isLoading, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim() || !password.trim()) {
      toast.error('Please enter email and password');
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await signIn(email, password);

      if (error) {
        toast.error(error.message || 'Invalid credentials');
        return;
      }

      toast.success('Welcome, VR Gaming Manager!');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Network error. Please try again.';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-500/10 via-background to-purple-500/10 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute top-0 left-0 w-72 h-72 bg-violet-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
      <div className="absolute top-1/3 right-1/4 w-48 h-48 bg-fuchsia-500/5 rounded-full blur-3xl" />
      
      {/* Bouncing circles decoration */}
      <div className="absolute top-20 right-10 w-4 h-4 bg-violet-500/30 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
      <div className="absolute top-32 right-20 w-3 h-3 bg-purple-500/40 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
      <div className="absolute bottom-20 left-10 w-3 h-3 bg-violet-500/20 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />

      <div className="relative z-10 w-full max-w-md animate-fade-in">
        {/* Back Button */}
        <button
          onClick={() => navigate('/')}
          className="mb-6 flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back to Home</span>
        </button>

        <div className="bg-card/80 backdrop-blur-sm rounded-3xl border border-border/50 p-8 shadow-2xl">
          <div className="text-center mb-8">
            {/* LETSPLAY Brand */}
            <div className="relative inline-block mb-2">
              <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full scale-150" />
              <h1 className="relative text-3xl font-black bg-gradient-to-r from-primary via-primary to-secondary bg-clip-text text-transparent tracking-tight">
                LETSPLAY
              </h1>
            </div>
            
            {/* VR Gaming Logo */}
            <div className="relative inline-block mb-4">
              <div className="absolute inset-0 bg-violet-500/20 blur-xl rounded-full scale-150" />
              <h2 className="relative text-4xl font-black bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 bg-clip-text text-transparent tracking-tight">
                VR GAMING
              </h2>
            </div>
            <p className="text-sm text-muted-foreground mb-6">Virtual Reality Zone</p>
            
            {/* Icon */}
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-violet-500/20 to-purple-500/5 flex items-center justify-center border border-violet-500/20">
              <Gamepad2 className="w-8 h-8 text-violet-500" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Store Manager Login</h2>
            <p className="text-muted-foreground mt-1 text-sm">Employee & Stock Management</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 pl-12 rounded-xl bg-muted/50 border-border/50 focus:border-violet-500"
                autoComplete="email"
              />
            </div>
            
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12 pl-12 rounded-xl bg-muted/50 border-border/50 focus:border-violet-500"
                autoComplete="current-password"
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600 font-semibold shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 transition-all duration-300"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <span className="flex items-center gap-2">
                  Sign In
                  <ArrowRight className="w-5 h-5" />
                </span>
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default VRAdminLogin;
