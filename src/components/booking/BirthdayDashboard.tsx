import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { BRANCH_LABELS, Branch } from '@/lib/bookingService';
import { format } from 'date-fns';
import { PartyPopper, Phone, MapPin, Calendar, Users, CheckCircle, XCircle } from 'lucide-react';

interface BirthdayBooking {
  id: string;
  name: string;
  phone: string;
  branch: Branch;
  date: string;
  time: string;
  kids_count: number;
  persons_count: number;
  age_group: string;
  food_preference?: string;
  food_type?: string;
  special_requests?: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  created_at: string;
}

const BirthdayDashboard: React.FC = () => {
  const [bookings, setBookings] = useState<BirthdayBooking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'confirmed' | 'cancelled'>('pending');

  const fetchBookings = async () => {
    const { data, error } = await supabase
      .from('birthday_bookings')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast.error('Failed to fetch birthday bookings');
      return;
    }
    setBookings(data as BirthdayBooking[]);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchBookings();

    const channel = supabase
      .channel('birthday-bookings-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'birthday_bookings',
      }, fetchBookings)
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleUpdateStatus = async (id: string, status: 'confirmed' | 'cancelled') => {
    const { error } = await supabase
      .from('birthday_bookings')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      toast.error('Failed to update status');
      return;
    }

    toast.success(`Birthday booking ${status}!`);
    fetchBookings();
  };

  const filtered = bookings.filter(b => filter === 'all' ? true : b.status === filter);

  return (
    <div className="space-y-4">

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Pending', value: bookings.filter(b => b.status === 'pending').length, color: 'text-orange-500' },
          { label: 'Confirmed', value: bookings.filter(b => b.status === 'confirmed').length, color: 'text-green-500' },
          { label: 'Cancelled', value: bookings.filter(b => b.status === 'cancelled').length, color: 'text-red-500' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-card rounded-2xl border border-border p-4 text-center">
            <p className={`text-2xl font-black ${color}`}>{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {(['pending', 'confirmed', 'cancelled', 'all'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              filter === f
                ? 'bg-primary text-white'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      {isLoading ? (
        <p className="text-center text-muted-foreground py-8">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <PartyPopper className="w-8 h-8 mx-auto mb-2 opacity-30" />
          <p>No birthday bookings found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((booking) => (
            <div
              key={booking.id}
              className={`p-4 rounded-2xl border-2 space-y-3 ${
                booking.status === 'confirmed' ? 'border-green-200 bg-green-50' :
                booking.status === 'cancelled' ? 'border-red-200 bg-red-50' :
                'border-orange-200 bg-orange-50'
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PartyPopper className="w-4 h-4 text-primary" />
                  <p className="font-bold">{booking.name}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                  booking.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                  booking.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                  'bg-orange-100 text-orange-700'
                }`}>
                  {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                </span>
              </div>

              {/* Details */}
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="w-3 h-3" />
                  <span>+91{booking.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="w-3 h-3" />
                  <span>{BRANCH_LABELS[booking.branch]}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="w-3 h-3" />
                  <span>{booking.date} at {booking.time}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
  <Users className="w-3 h-3" />
  <span>{booking.kids_count} kids · {booking.persons_count} persons · {booking.age_group}</span>
</div>

{booking.food_preference && (
  <div className="flex items-center gap-2 text-sm text-muted-foreground">
    <span>🍽️</span>
    <span>
      {booking.food_preference === 'with_food' ? 'With Food' : 'Without Food'}
      {booking.food_type && ` · ${booking.food_type === 'veg' ? '🥦 Veg' : '🍗 Non-Veg'}`}
    </span>
  </div>
)}
              </div>

              {/* Special Requests */}
              {booking.special_requests && (
                <div className="bg-white/60 rounded-xl p-3 text-sm">
                  <p className="text-xs text-muted-foreground mb-1">Special Requests:</p>
                  <p>{booking.special_requests}</p>
                </div>
              )}

              {/* Received time */}
              <p className="text-xs text-muted-foreground">
                Received: {format(new Date(booking.created_at), 'dd MMM yyyy, h:mm a')}
              </p>

              {/* Action Buttons */}
              {booking.status === 'pending' && (
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleUpdateStatus(booking.id, 'confirmed')}
                    size="sm"
                    className="flex-1 bg-green-500 hover:bg-green-600 rounded-xl"
                  >
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Confirm
                  </Button>
                  <Button
                    onClick={() => handleUpdateStatus(booking.id, 'cancelled')}
                    size="sm"
                    variant="outline"
                    className="flex-1 rounded-xl text-red-500 border-red-200 hover:bg-red-50"
                  >
                    <XCircle className="w-3 h-3 mr-1" />
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BirthdayDashboard;