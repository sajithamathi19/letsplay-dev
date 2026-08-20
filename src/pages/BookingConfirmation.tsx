import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { CheckCircle, MapPin, Gamepad2, Calendar, Clock, Users, MessageCircle } from 'lucide-react';
import { BRANCH_LABELS, ACTIVITY_LABELS, Booking } from '@/lib/bookingService';

const BookingConfirmation: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const booking = location.state?.booking as Booking;

  // If someone visits this page directly without a booking, send them back
 if (!booking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">No booking found.</p>
          <button 
            onClick={() => navigate('/booking')}
            className="text-primary underline"
          >
            Make a booking
          </button>
        </div>
      </div>
    );
  }

  // Build the WhatsApp message
  const whatsappMessage = encodeURIComponent(
    `Hi! I just booked a slot at Let's Play Chennai! 🎉\n\n` +
    `📍 Branch: ${BRANCH_LABELS[booking.branch]}\n` +
    `🎮 Activity: ${ACTIVITY_LABELS[booking.activity]}\n` +
    `📅 Date: ${booking.date}\n` +
    `⏰ Time: ${booking.time}\n` +
    `👥 People: ${booking.people_count}\n` +
    `📱 Phone: ${booking.phone}\n\n` +
    `🆔 Booking ID: ${booking.id}\n\n` +
    `📋 IMPORTANT: Please fill out your waiver form before arriving to save time!\n` +
    `👉 ji5.co.in/waiver\n\n` +
    `See you soon! 🤸‍♂️`
  );

  const whatsappUrl = `https://wa.me/91${booking.phone}?text=${whatsappMessage}`;
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/10 flex flex-col items-center justify-center p-6">
      
      {/* Success Icon */}
      <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6">
        <CheckCircle className="w-10 h-10 text-green-600" />
      </div>

      {/* Title */}
      <h1 className="text-2xl font-black text-center mb-1">Booking Confirmed!</h1>
      <p className="text-muted-foreground text-center mb-6">See you soon at Let's Play!</p>

      {/* Booking Details Card */}
      <div className="w-full max-w-md bg-card rounded-3xl border border-border shadow-xl p-6 space-y-4 mb-6">
        
        <div className="flex items-center gap-3">
          <MapPin className="w-5 h-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">Branch</p>
            <p className="font-bold">{BRANCH_LABELS[booking.branch]}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Gamepad2 className="w-5 h-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">Activity</p>
            <p className="font-bold">{ACTIVITY_LABELS[booking.activity]}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">Date</p>
            <p className="font-bold">{booking.date}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Clock className="w-5 h-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">Time</p>
            <p className="font-bold">{booking.time}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Users className="w-5 h-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">People</p>
            <p className="font-bold">{booking.people_count} {booking.people_count === 1 ? 'person' : 'people'}</p>
          </div>
        </div>

        <div className="pt-2 border-t border-border">
          <p className="text-xs text-muted-foreground">Booking ID</p>
          <p className="font-mono text-sm font-bold text-primary">{booking.id}</p>
        </div>

      </div>

      {/* WhatsApp Button */}
      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="w-full max-w-md">
        <Button className="w-full rounded-2xl py-6 text-lg font-bold bg-green-500 hover:bg-green-600">
          <MessageCircle className="w-5 h-5 mr-2" />
          Save Booking to WhatsApp
        </Button>
      </a>

      {/* Back to Home */}
     <button
  onClick={() => navigate('/')}
  className="mt-4 text-sm text-muted-foreground hover:text-foreground transition-colors"
>
  Back to Home
</button>

<button
  onClick={() => navigate('/booking/cancel')}
  className="mt-2 text-sm text-red-500 hover:text-red-600 transition-colors"
>
  Need to cancel? Click here
</button>

    </div>
  );
};

export default BookingConfirmation;