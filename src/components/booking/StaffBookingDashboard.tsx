import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Search, UserCheck, Plus, Users, Clock, CheckCircle, XCircle } from 'lucide-react';
import {
  getBookingsByDate,
  getCurrentCapacity,
  updateBookingStatus,
  searchBookingByPhone,
  createBooking,
  Booking,
  Branch,
  Activity,
  BRANCH_LABELS,
  ACTIVITY_LABELS,
} from '@/lib/bookingService';
import { supabase } from '@/integrations/supabase/client';

interface StaffBookingDashboardProps {
  branch: Branch;
  activity: Activity;
}

const StaffBookingDashboard: React.FC<StaffBookingDashboardProps> = ({ branch, activity }) => {
  // Today's date
  const today = format(new Date(), 'yyyy-MM-dd');

  // All bookings for today
  const [bookings, setBookings] = useState<Booking[]>([]);

  // Live capacity
  const [capacity, setCapacity] = useState({ booked: 0, remaining: 20, isFull: false });

  // Search by phone
  const [searchPhone, setSearchPhone] = useState('');
  const [searchResults, setSearchResults] = useState<Booking[] | null>(null);

  // Walk-in form
  const [showWalkinForm, setShowWalkinForm] = useState(false);
  const [walkinName, setWalkinName] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');
  const [walkinTime, setWalkinTime] = useState('');
  const [walkinPeople, setWalkinPeople] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isLoading, setIsLoading] = useState(true);

  // ============================================
  // FETCH BOOKINGS AND CAPACITY
  // ============================================

  const fetchData = async () => {
    try {
      const [bookingsData, capacityData] = await Promise.all([
        getBookingsByDate(today, branch, activity),
        getCurrentCapacity(today, branch, activity),
      ]);
      setBookings(bookingsData);
      setCapacity(capacityData);
    } catch (error) {
      toast.error('Failed to fetch bookings');
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch on mount
  useEffect(() => {
    fetchData();
  }, [branch, activity]);

  // ============================================
  // REALTIME SUBSCRIPTION
  // Updates dashboard automatically when new booking comes in
  // ============================================

  useEffect(() => {
    const channel = supabase
      .channel(`bookings-changes-${branch}-${activity}`)
      .on('postgres_changes', {
        event: '*', // listen to INSERT, UPDATE, DELETE
        schema: 'public',
        table: 'bookings',
        filter: `branch=eq.${branch}`,
      }, () => {
        // When any change happens, refresh data
        fetchData();
      })
      .subscribe();

    // Cleanup when component unmounts
    return () => {
      supabase.removeChannel(channel);
    };
  }, [branch, activity]);

  // ============================================
  // SEARCH BY PHONE
  // ============================================

  const handleSearch = async () => {
    if (!searchPhone.trim()) {
      setSearchResults(null);
      return;
    }
    try {
      const results = await searchBookingByPhone(searchPhone, today);
      setSearchResults(results);
      if (results.length === 0) {
        toast.error('No bookings found for this number');
      }
    } catch {
      toast.error('Search failed');
    }
  };

  // ============================================
  // MARK AS ARRIVED
  // ============================================

  const handleMarkArrived = async (id: string) => {
    try {
      await updateBookingStatus(id, 'arrived');
      toast.success('Customer marked as arrived!');
      fetchData();
      if (searchResults) {
        setSearchResults(searchResults.map(b =>
          b.id === id ? { ...b, status: 'arrived' } : b
        ));
      }
    } catch {
      toast.error('Failed to update status');
    }
  };

  // ============================================
  // CANCEL BOOKING
  // ============================================

  const handleCancel = async (id: string) => {
    try {
      await updateBookingStatus(id, 'cancelled');
      toast.success('Booking cancelled');
      fetchData();
    } catch {
      toast.error('Failed to cancel booking');
    }
  };

  // ============================================
  // ADD WALK-IN
  // ============================================

  const handleWalkin = async () => {
    if (!walkinName || !walkinPhone || !walkinTime) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsSubmitting(true);
    try {
      await createBooking({
        name: walkinName,
        phone: walkinPhone,
        branch,
        activity,
        date: today,
        time: walkinTime,
        people_count: walkinPeople,
        is_walkin: true, // this is a walk-in added by staff
      });

      toast.success('Walk-in booking added!');
      setShowWalkinForm(false);
      setWalkinName('');
      setWalkinPhone('');
      setWalkinTime('');
      setWalkinPeople(1);
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add walk-in');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============================================
  // RENDER BOOKING CARD
  // ============================================

  const BookingCard = ({ booking }: { booking: Booking }) => (
    <div className={`p-4 rounded-2xl border-2 transition-all ${
      booking.status === 'arrived'
        ? 'border-green-200 bg-green-50'
        : booking.is_walkin
        ? 'border-blue-200 bg-blue-50'
        : 'border-border bg-card'
    }`}>
      <div className="flex items-start justify-between">
        <div>
          {/* Customer name and badges */}
          <div className="flex items-center gap-2 mb-1">
            <p className="font-bold">{booking.name}</p>
            {booking.is_walkin && (
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                Walk-in
              </span>
            )}
            {booking.status === 'arrived' && (
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                Arrived ✓
              </span>
            )}
          </div>

          {/* Booking details */}
          <p className="text-sm text-muted-foreground">📱 +91{booking.phone}</p>
          <p className="text-sm text-muted-foreground">⏰ {booking.time}</p>
          <p className="text-sm text-muted-foreground">👥 {booking.people_count} {booking.people_count === 1 ? 'person' : 'people'}</p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col gap-2">
          {booking.status === 'confirmed' && (
            <Button
              onClick={() => handleMarkArrived(booking.id)}
              size="sm"
              className="bg-green-500 hover:bg-green-600 text-white rounded-xl text-xs"
            >
              <UserCheck className="w-3 h-3 mr-1" />
              Arrived
            </Button>
          )}
          {booking.status === 'confirmed' && (
            <Button
              onClick={() => handleCancel(booking.id)}
              size="sm"
              variant="outline"
              className="rounded-xl text-xs text-red-500 border-red-200 hover:bg-red-50"
            >
              <XCircle className="w-3 h-3 mr-1" />
              Cancel
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* ============================================ */}
      {/* CAPACITY BAR                                 */}
      {/* ============================================ */}
      <div className={`p-4 rounded-2xl border-2 ${
        capacity.isFull
          ? 'border-red-200 bg-red-50'
          : capacity.booked >= 15
          ? 'border-yellow-200 bg-yellow-50'
          : 'border-green-200 bg-green-50'
      }`}>
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="font-bold">{BRANCH_LABELS[branch]}</p>
            <p className="text-sm text-muted-foreground">{ACTIVITY_LABELS[activity]} — Today</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-black">
              {capacity.booked}<span className="text-muted-foreground text-lg">/20</span>
            </p>
            <p className={`text-sm font-medium ${
              capacity.isFull ? 'text-red-600' : capacity.booked >= 15 ? 'text-yellow-600' : 'text-green-600'
            }`}>
              {capacity.isFull ? '❌ FULL' : `✅ ${capacity.remaining} spots left`}
            </p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-white rounded-full h-3 border">
          <div
            className={`h-3 rounded-full transition-all duration-500 ${
              capacity.isFull ? 'bg-red-500' : capacity.booked >= 15 ? 'bg-yellow-500' : 'bg-green-500'
            }`}
            style={{ width: `${(capacity.booked / 20) * 100}%` }}
          />
        </div>
      </div>

      {/* ============================================ */}
      {/* SEARCH BY PHONE                              */}
      {/* ============================================ */}
      <div className="space-y-3">
        <p className="font-bold flex items-center gap-2">
          <Search className="w-4 h-4 text-primary" />
          Search Customer by Phone
        </p>
        <div className="flex gap-2">
          <Input
            placeholder="Enter phone number..."
            value={searchPhone}
            onChange={(e) => setSearchPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="rounded-xl"
          />
          <Button onClick={handleSearch} className="rounded-xl">
            <Search className="w-4 h-4" />
          </Button>
        </div>

        {/* Search results */}
        {searchResults && (
          <div className="space-y-2">
            {searchResults.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No bookings found</p>
            ) : (
              searchResults.map(booking => (
                <BookingCard key={booking.id} booking={booking} />
              ))
            )}
          </div>
        )}
      </div>

      {/* ============================================ */}
      {/* ADD WALK-IN BUTTON                           */}
      {/* ============================================ */}
      <Button
        onClick={() => setShowWalkinForm(!showWalkinForm)}
        disabled={capacity.isFull}
        className="w-full rounded-2xl py-6 text-base font-bold"
        variant={capacity.isFull ? 'outline' : 'default'}
      >
        <Plus className="w-5 h-5 mr-2" />
        {capacity.isFull ? 'Slot Full — Cannot Add Walk-in' : 'Add Walk-in Customer'}
      </Button>

      {/* Walk-in form */}
      {showWalkinForm && !capacity.isFull && (
        <div className="p-4 rounded-2xl border-2 border-primary/20 bg-primary/5 space-y-3">
          <p className="font-bold">Walk-in Customer Details</p>
          <Input
            placeholder="Customer name"
            value={walkinName}
            onChange={(e) => setWalkinName(e.target.value)}
            className="rounded-xl"
          />
          <Input
            placeholder="Phone number (10 digits)"
            value={walkinPhone}
            onChange={(e) => setWalkinPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            className="rounded-xl"
          />
          <Input
            placeholder="Arrival time (e.g. 5:30 PM)"
            value={walkinTime}
            onChange={(e) => setWalkinTime(e.target.value)}
            className="rounded-xl"
          />
          <div className="flex items-center gap-3">
            <p className="text-sm font-medium">People:</p>
            <button
              onClick={() => setWalkinPeople(Math.max(1, walkinPeople - 1))}
              className="w-8 h-8 rounded-lg border-2 font-bold hover:border-primary transition-all"
            >-</button>
            <span className="font-black text-lg w-6 text-center">{walkinPeople}</span>
            <button
              onClick={() => setWalkinPeople(Math.min(capacity.remaining, walkinPeople + 1))}
              className="w-8 h-8 rounded-lg border-2 font-bold hover:border-primary transition-all"
            >+</button>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleWalkin}
              disabled={isSubmitting}
              className="flex-1 rounded-xl"
            >
              {isSubmitting ? 'Adding...' : 'Confirm Walk-in'}
            </Button>
            <Button
              onClick={() => setShowWalkinForm(false)}
              variant="outline"
              className="rounded-xl"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* ============================================ */}
      {/* TODAY'S BOOKINGS LIST                        */}
      {/* ============================================ */}
      <div className="space-y-3">
        <p className="font-bold flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" />
          Today's Bookings ({bookings.length})
        </p>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No bookings yet for today</p>
          </div>
        ) : (
          <div className="space-y-2">
            {bookings.map(booking => (
              <BookingCard key={booking.id} booking={booking} />
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default StaffBookingDashboard;