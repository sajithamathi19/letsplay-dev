import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Shield, User, Lock, ArrowRight, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { initVoices } from '@/lib/voiceAnnouncementService';
import { supabase } from '@/integrations/supabase/client';

const SuperAdminLogin: React.FC = () => {
  const navigate = useNavigate();
  const { signIn, user, adminRole, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize voices on mount for pre-loading
  useEffect(() => {
    initVoices();
  }, []);

  // Redirect if already logged in with correct role
  useEffect(() => {
    if (!isLoading && user && adminRole === 'super_admin') {
      navigate('/superadmin/dashboard');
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

      // Auth state change will handle the redirect
      toast.success('Welcome, Super Admin!');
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
        <div className="w-8 h-8 border-4 border-secondary/30 border-t-secondary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-secondary/5 via-background to-primary/10 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-secondary/10 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl -translate-x-1/3 translate-y-1/3" />
      <div className="absolute top-1/2 left-1/3 w-56 h-56 bg-accent/5 rounded-full blur-3xl" />
      
      {/* Bouncing circles decoration */}
      <div className="absolute top-24 left-16 w-4 h-4 bg-secondary/30 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
      <div className="absolute top-36 left-8 w-3 h-3 bg-primary/40 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
      <div className="absolute bottom-24 right-16 w-3 h-3 bg-secondary/20 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />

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
            {/* Brand Logo */}
            <div className="relative inline-block mb-4">
              <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full scale-150" />
              <h1 className="relative text-4xl font-black bg-gradient-to-r from-primary via-primary to-secondary bg-clip-text text-transparent tracking-tight">
                LETSPLAY
              </h1>
            </div>
            <p className="text-sm text-muted-foreground mb-6">Trampoline Park</p>
            
            {/* Icon */}
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-secondary/20 to-secondary/5 flex items-center justify-center border border-secondary/20">
              <Shield className="w-8 h-8 text-secondary" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Super Admin Login</h2>
            <p className="text-muted-foreground mt-1 text-sm">Analytics & Management Access</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <Input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 pl-12 rounded-xl bg-muted/50 border-border/50 focus:border-secondary"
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
                className="h-12 pl-12 rounded-xl bg-muted/50 border-border/50 focus:border-secondary"
                autoComplete="current-password"
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 font-semibold shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all duration-300"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              ) : (
                <span className="flex items-center gap-2">
                  Sign In
                  <ArrowRight className="w-5 h-5" />
                </span>
              )}
            </Button>

            <button
              type="button"
              onClick={async () => {
                if (!email.trim()) {
                  toast.error('Please enter your email address first');
                  return;
                }
                try {
                  const { error } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: `${window.location.origin}/reset-password`,
                  });
                  if (error) {
                    toast.error(error.message);
                  } else {
                    toast.success('Password reset link sent to your email!');
                  }
                } catch {
                  toast.error('Failed to send reset email');
                }
              }}
              className="w-full text-center text-sm text-muted-foreground hover:text-primary transition-colors mt-2"
            >
              Forgot Password?
            </button>
          </form>

          {/* Feature badges */}
          <div className="flex items-center justify-center gap-4 mt-6 pt-6 border-t border-border/50">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full">
              <Shield className="w-3 h-3" />
              Analytics
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full">
              <Shield className="w-3 h-3" />
              Reports
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminLogin;
