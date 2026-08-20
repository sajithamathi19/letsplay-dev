import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sparkles, Users, Shield, ArrowRight, Clock, Heart, Gamepad2, Sun, Calendar } from 'lucide-react';
import ChatWidget from '@/components/chatbot/ChatWidget';
import { supabase } from '@/integrations/supabase/client';

const Index: React.FC = () => {
  const navigate = useNavigate();

  const [capacity, setCapacity] = useState({
    vr_mall_trampoline: 0,
    vr_mall_vr: 0,
    express_avenue_vr: 0,
  });

  useEffect(() => {
    const fetchCapacity = async () => {
      const today = new Date().toISOString().split('T')[0];
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      const { data } = await supabase
        .from('bookings')
        .select('branch, activity, people_count, time, duration')
        .eq('date', today)
        .eq('status', 'arrived');

      if (data) {
        const counts = { vr_mall_trampoline: 0, vr_mall_vr: 0, express_avenue_vr: 0 };
        
        data.forEach((b) => {
          const timeStr = b.time || '';
          const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
          if (!match) return;

          let hours = parseInt(match[1]);
          const mins = parseInt(match[2]);
          const period = match[3].toUpperCase();

          if (period === 'PM' && hours !== 12) hours += 12;
          if (period === 'AM' && hours === 12) hours = 0;

          const startMinutes = hours * 60 + mins;
          const endMinutes = startMinutes + (b.duration || 30);

          if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
            if (b.branch === 'vr_mall' && b.activity === 'trampoline') counts.vr_mall_trampoline += b.people_count;
            if (b.branch === 'vr_mall' && b.activity === 'vr') counts.vr_mall_vr += b.people_count;
            if (b.branch === 'express_avenue' && b.activity === 'vr') counts.express_avenue_vr += b.people_count;
          }
        });

        setCapacity(counts);
      }
    };

    fetchCapacity();

    // Refresh every minute so the crowd meter stays accurate
    const timer = setInterval(fetchCapacity, 60000);

    const channel = supabase
      .channel('homepage-capacity')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, fetchCapacity)
      .subscribe();

    return () => {
      clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/10 flex flex-col overflow-hidden relative">
      
      {/* Decorative Elements */}
      <div className="absolute top-0 left-0 w-72 h-72 bg-primary/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-secondary/10 rounded-full blur-3xl translate-x-1/3 translate-y-1/3" />
      <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-accent/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      
      {/* Bouncing circles decoration */}
      <div className="absolute top-20 right-10 w-4 h-4 bg-primary/30 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
      <div className="absolute top-32 right-20 w-3 h-3 bg-secondary/40 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
      <div className="absolute top-16 right-28 w-2 h-2 bg-primary/20 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center relative z-10">
        <div className="animate-fade-in space-y-8 max-w-md w-full">
          
          {/* Logo */}
          <div className="space-y-3">
            <div className="relative inline-block">
              <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full scale-150" />
              <h1 className="relative text-5xl md:text-6xl font-black bg-gradient-to-r from-primary via-primary to-secondary bg-clip-text text-transparent tracking-tight">
                LETSPLAY
              </h1>
            </div>
            <div className="flex items-center justify-center gap-2">
              <div className="h-px w-12 bg-gradient-to-r from-transparent to-primary/50" />
              <p className="text-lg font-bold text-foreground tracking-widest uppercase">
                Trampoline & VR Gaming
              </p>
              <div className="h-px w-12 bg-gradient-to-l from-transparent to-primary/50" />
            </div>
          </div>
          
          {/* Tagline */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-secondary/20 to-primary/20 blur-xl rounded-full" />
            <p className="relative text-2xl md:text-3xl font-bold bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent animate-pulse">
              ✨ Gaming Paradise for All ✨
            </p>
          </div>

          {/* Main CTA Buttons */}
         <div className="space-y-3">
  <Button
    onClick={() => navigate('/waiver')}
    className="w-full py-8 text-lg font-bold rounded-2xl bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary shadow-xl shadow-primary/25 hover:shadow-primary/40 transition-all duration-300 group"
  >
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
        <Sparkles className="w-5 h-5" />
      </div>
      <span>Start Waiver Form</span>
      <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform duration-300" />
    </div>
  </Button>

  <Button
    onClick={() => navigate('/booking')}
    className="w-full py-8 text-lg font-bold rounded-2xl bg-gradient-to-r from-secondary to-secondary/80 hover:from-secondary/90 hover:to-secondary shadow-xl shadow-secondary/25 hover:shadow-secondary/40 transition-all duration-300 group"
  >
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
        <Calendar className="w-5 h-5" />
      </div>
      <span>Book a Slot</span>
      <ArrowRight className="w-5 h-5 ml-auto group-hover:translate-x-1 transition-transform" />
    </div>
  </Button>

  <Button
    onClick={() => navigate('/birthday')}
    className="w-full py-8 text-lg font-bold rounded-2xl bg-gradient-to-r from-pink-500 to-pink-400 hover:from-pink-600 hover:to-pink-500 shadow-xl shadow-pink-500/25 hover:shadow-pink-500/40 transition-all duration-300 group"
  >
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
        🎂
      </div>
      <span>Book Birthday Party</span>
      <ArrowRight className="w-5 h-5 ml-auto group-hover:translate-x-1 transition-transform" />
    </div>
  </Button>
</div>

          {/* Feature Cards */}
          <div className="grid grid-cols-3 gap-3 pt-6">
            <div className="group p-4 bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 hover:border-primary/30 hover:shadow-lg transition-all duration-300">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <p className="text-xs font-semibold text-foreground">Family Friendly</p>
            </div>
            <div className="group p-4 bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 hover:border-secondary/30 hover:shadow-lg transition-all duration-300">
              <div className="w-10 h-10 bg-secondary/10 rounded-xl flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                <Shield className="w-5 h-5 text-secondary" />
              </div>
              <p className="text-xs font-semibold text-foreground">Safe & Secure</p>
            </div>
            <div className="group p-4 bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 hover:border-accent/30 hover:shadow-lg transition-all duration-300">
              <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                <Heart className="w-5 h-5 text-accent" />
              </div>
              <p className="text-xs font-semibold text-foreground">Fun for All</p>
            </div>
          </div>

          {/* Live Crowd Meter */}
          <div className="space-y-3">
            <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">Live Availability</p>
            {[
              { label: 'VR Mall — Trampoline', count: capacity.vr_mall_trampoline },
              { label: 'VR Mall — VR Gaming', count: capacity.vr_mall_vr },
              { label: 'Express Avenue — VR', count: capacity.express_avenue_vr },
            ].map(({ label, count }) => {
              const remaining = 20 - count;
              const percent = (count / 20) * 100;
              const color = count >= 20 ? 'bg-red-500' : count >= 15 ? 'bg-yellow-500' : 'bg-green-500';
              const textColor = count >= 20 ? 'text-red-600' : count >= 15 ? 'text-yellow-600' : 'text-green-600';
              const status = count >= 20 ? '❌ Full' : count >= 15 ? '🟡 Almost Full' : '✅ Available';

              return (
                <div key={label} className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-bold">{label}</p>
                    <p className={`text-xs font-bold ${textColor}`}>{status}</p>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2 mb-1">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${color}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">{remaining} of 20 spots available</p>
                </div>
              );
            })}
          </div>

          {/* Summer Class */}
          <div className="pt-2 flex justify-center">
            <button
              onClick={() => navigate('/summer-class')}
              className="group p-4 w-28 bg-amber-50 dark:bg-amber-950/30 backdrop-blur-sm rounded-2xl border-2 border-amber-300 dark:border-amber-700 hover:border-amber-400 hover:shadow-lg hover:shadow-amber-500/10 transition-all duration-300"
            >
              <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/50 rounded-xl flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                <Sun className="w-5 h-5 text-amber-500" />
              </div>
              <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 leading-tight">Summer Class</p>
            </button>
          </div>

        </div>
      </div>

      {/* Staff Access Footer */}
      <footer className="relative z-10 p-6">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground px-2">Staff Access</span>
            <div className="h-px flex-1 bg-border" />
          </div>
          <div className="flex gap-3 mb-3">
            <button
              onClick={() => navigate('/admin')}
              className="flex-1 py-3 px-4 text-sm font-medium text-orange-500 hover:text-orange-600 bg-orange-500/5 hover:bg-orange-500/10 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 border border-orange-500/20"
            >
              <Clock className="w-4 h-4" />
              Trampoline
            </button>
            <button
              onClick={() => navigate('/vr-admin')}
              className="flex-1 py-3 px-4 text-sm font-medium text-violet-500 hover:text-violet-600 bg-violet-500/5 hover:bg-violet-500/10 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 border border-violet-500/20"
            >
              <Gamepad2 className="w-4 h-4" />
              VR Gaming
            </button>
          </div>
          <button
            onClick={() => navigate('/superadmin')}
            className="w-full py-4 px-4 text-base font-semibold text-primary hover:text-primary/80 bg-primary/5 hover:bg-primary/10 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 border border-primary/20"
          >
            <Shield className="w-5 h-5" />
            Super Admin
          </button>
        </div>
      </footer>

      <ChatWidget />

    </div>
  );
};

export default Index;