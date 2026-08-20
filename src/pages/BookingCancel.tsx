import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Search, XCircle, MapPin, Clock, Calendar, Users, ArrowLeft } from 'lucide-react';
import { 
  getUpcomingBookingsByPhone, 
  cancelBooking,
  Booking,
  BRANCH_LABELS,
  ACTIVITY_LABELS
} from '@/lib/bookingService';

const BookingCancel: React.FC = () => {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // ============================================
  // SEARCH BOOKINGS BY PHONE
  // ============================================

  const handleSearch = async () => {
    if (phone.length !== 10) {
      toast.error('Please enter a valid 10 digit phone number');
      return;
    }

    setIsSearching(true);
    try {
      const data = await getUpcomingBookingsByPhone(phone);
      setBookings(data);
      setSearched(true);
      if (data.length === 0) {
        toast.error('No upcoming bookings found for this number');
      }
    } catch {
      toast.error('Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  // ============================================
  // CANCEL A BOOKING
  // ============================================

  const handleCancel = async (booking: Booking) => {
    setCancellingId(booking.id);
    try {
      await cancelBooking(booking.id);
      setBookings(bookings.filter(b => b.id !== booking.id));
      toast.success('Booking cancelled successfully!');
    } catch {
      toast.error('Failed to cancel booking. Please try again.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/10 flex flex-col items-center justify-center p-6">
      
      {/* Header */}
      <div className="w-full max-w-md mb-6 text-center">
        <h1 className="text-3xl font-black bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          LETSPLAY
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Cancel your booking</p>
      </div>

      <div className="w-full max-w-md bg-card rounded-3xl border border-border shadow-xl p-6 space-y-4">
        
        {/* Phone Search */}
        <div>
          <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
            <Search className="w-5 h-5 text-primary" />
            Find your booking
          </h2>
          <div className="flex gap-2">
            <div className="flex items-center border-2 border-border rounded-xl overflow-hidden focus-within:border-primary transition-all flex-1">
              <span className="px-3 py-2 bg-muted font-bold text-sm">+91</span>
              <Input
                placeholder="Enter 10 digit number"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                type="tel"
                className="border-0 focus-visible:ring-0"
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <Button 
              onClick={handleSearch} 
              disabled={isSearching}
              className="rounded-xl"
            >
              {isSearching ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Bookings List */}
        {searched && bookings.length === 0 && (
          <div className="text-center py-6 text-muted-foreground">
            <XCircle className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>No upcoming bookings found</p>
          </div>
        )}

        {bookings.map((booking) => (
          <div 
            key={booking.id}
            className="p-4 rounded-2xl border-2 border-border space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm">{booking.name}</span>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                booking.status === 'confirmed' 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-blue-100 text-blue-700'
              }`}>
                {booking.status}
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="w-3 h-3" />
                <span>{BRANCH_LABELS[booking.branch]}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="w-3 h-3" />
                <span>{booking.date}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{booking.time} · {booking.duration} mins</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="w-3 h-3" />
                <span>{booking.people_count} {booking.people_count === 1 ? 'person' : 'people'} · {ACTIVITY_LABELS[booking.activity]}</span>
              </div>
            </div>

            {booking.status === 'confirmed' && (
              <Button
                onClick={() => handleCancel(booking)}
                disabled={cancellingId === booking.id}
                variant="outline"
                className="w-full rounded-xl border-red-200 text-red-600 hover:bg-red-50 mt-2"
              >
                {cancellingId === booking.id ? (
                  <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <XCircle className="w-4 h-4 mr-2" />
                    Cancel Booking
                  </>
                )}
              </Button>
            )}
          </div>
        ))}

        {/* Back to home */}
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>

      </div>
    </div>
  );
};

export default BookingCancel;