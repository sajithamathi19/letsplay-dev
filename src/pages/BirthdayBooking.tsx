import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { MapPin, Calendar, Users, ArrowLeft, CheckCircle, PartyPopper } from 'lucide-react';
import { BRANCH_LABELS, Branch } from '@/lib/bookingService';
import { supabase } from '@/integrations/supabase/client';
import { format, addDays } from 'date-fns';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';

const AGE_GROUPS = [
  '2 - 4 years',
  '5 - 7 years',
  '8 - 10 years',
  '11 - 13 years',
  '14+ years',
  'Mixed ages',
];

const BirthdayBooking: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [branch, setBranch] = useState<Branch | null>(null);
  const [date, setDate] = useState<string>('');
  const [time, setTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [kidsCount, setKidsCount] = useState(5);
  const [ageGroup, setAgeGroup] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [personsCount, setPersonsCount] = useState(10);
  const [foodPreference, setFoodPreference] = useState<'with_food' | 'without_food' | ''>('');
  const [foodType, setFoodType] = useState<'veg' | 'non_veg' | ''>('');

  const handleSubmit = async () => {
    if (!branch || !date || !time || !name || !phone || !ageGroup) {
      toast.error('Please fill in all fields');
      return;
    }

    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      toast.error('Please enter a valid 10 digit Indian mobile number');
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('birthday_bookings')
        .insert([{
          name,
          phone,
          branch,
          date,
          time,
          kids_count: kidsCount,
          persons_count: personsCount,
          age_group: ageGroup,
          food_preference: foodPreference || null,
          food_type: foodType || null,
          special_requests: specialRequests || null,

        }]);

      if (error) throw new Error(error.message);

      setIsConfirmed(true);
    } catch (error: any) {
      toast.error(error.message || 'Booking failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Success screen
  if (isConfirmed) {
    const whatsappMessage = encodeURIComponent(
      `Hi! I just submitted a birthday party booking at Let's Play Chennai! 🎂\n\n` +
      `👤 Name: ${name}\n` +
      `📍 Branch: ${BRANCH_LABELS[branch!]}\n` +
      `📅 Date: ${date}\n` +
      `⏰ Time: ${time}\n` +
      `👧 Kids: ${kidsCount}\n` +
      `🎂 Age Group: ${ageGroup}\n` +
      `📱 Phone: +91${phone}\n` +
      `${specialRequests ? `📝 Special Requests: ${specialRequests}\n` : ''}` +
      `\nPlease confirm my birthday booking!`
    );
    const whatsappUrl = `https://wa.me/91${phone}?text=${whatsappMessage}`;

    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/10 flex flex-col items-center justify-center p-6">
        <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mb-6">
          <PartyPopper className="w-10 h-10 text-orange-500" />
        </div>
        <h1 className="text-2xl font-black text-center mb-1">Birthday Request Sent!</h1>
        <p className="text-muted-foreground text-center mb-6">Our team will contact you within 24 hours to confirm.</p>

        <div className="w-full max-w-md bg-card rounded-3xl border border-border shadow-xl p-6 space-y-3 mb-6">
          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Branch</p>
              <p className="font-bold">{BRANCH_LABELS[branch!]}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Date & Time</p>
              <p className="font-bold">{date} at {time}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Kids</p>
              <p className="font-bold">{kidsCount} kids · {ageGroup}</p>
            </div>
          </div>
        </div>

        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="w-full max-w-md">
          <Button className="w-full rounded-2xl py-6 text-lg font-bold bg-green-500 hover:bg-green-600">
            Save to WhatsApp
          </Button>
        </a>
        <button onClick={() => navigate('/')} className="mt-4 text-sm text-muted-foreground hover:text-foreground transition-colors">
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/10 flex flex-col items-center justify-center p-6">
      
      {/* Header */}
      <div className="w-full max-w-md mb-6 text-center">
        <h1 className="text-3xl font-black bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          LETSPLAY
        </h1>
        <p className="text-muted-foreground text-sm mt-1">🎂 Birthday Party Booking</p>
      </div>

      {/* Progress Bar */}
      <div className="w-full max-w-md mb-6 flex gap-2">
        {[1,2,3,4].map((s) => (
          <div
            key={s}
            className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
              s <= step ? 'bg-primary' : 'bg-muted'
            }`}
          />
        ))}
      </div>

      <div className="w-full max-w-md bg-card rounded-3xl border border-border shadow-xl p-6 space-y-4">

        {/* STEP 1 — Pick Branch */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              Which branch?
            </h2>
            <div className="space-y-3">
              {(['vr_mall', 'express_avenue'] as Branch[]).map((b) => (
                <button
                  key={b}
                  onClick={() => { setBranch(b); setStep(2); }}
                  className={`w-full p-4 rounded-2xl border-2 text-left transition-all duration-200 hover:border-primary ${
                    branch === b ? 'border-primary bg-primary/10' : 'border-border'
                  }`}
                >
                  <p className="font-bold">{BRANCH_LABELS[b]}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2 — Pick Date and Time */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              When is the party?
            </h2>
            <CalendarPicker
              mode="single"
              selected={date ? new Date(date) : undefined}
              onSelect={(d) => { if (d) setDate(format(d, 'yyyy-MM-dd')); }}
              disabled={(d) => d < new Date(new Date().setHours(0,0,0,0))}
              className="rounded-2xl border border-border w-full"
            />
            <div>
              <label className="text-sm font-medium text-muted-foreground">Preferred Time</label>
              <div className="flex gap-2 mt-1">
                <Input
                  placeholder="e.g. 4:00"
                  value={time.replace(/ AM| PM/, '')}
                  onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9:]/g, '');
                    setTime(val + (time.includes('PM') ? ' PM' : ' AM'));
                  }}
                  className="flex-1"
                />
                <button
                  onClick={() => setTime(time.replace(/ AM| PM/, '') + ' AM')}
                  className={`px-4 rounded-xl border-2 font-bold transition-all ${
                    time.includes('AM') ? 'border-primary bg-primary/10' : 'border-border'
                  }`}
                >AM</button>
                <button
                  onClick={() => setTime(time.replace(/ AM| PM/, '') + ' PM')}
                  className={`px-4 rounded-xl border-2 font-bold transition-all ${
                    time.includes('PM') ? 'border-primary bg-primary/10' : 'border-border'
                  }`}
                >PM</button>
              </div>
            </div>
            <Button
              onClick={() => { if (date && time) setStep(3); else toast.error('Please select date and time'); }}
              className="w-full rounded-2xl"
            >
              Next <ArrowLeft className="w-4 h-4 ml-2 rotate-180" />
            </Button>
          </div>
        )}

        {/* STEP 3 — Kids details */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Tell us about the kids!
            </h2>
            <div>
  <label className="text-sm font-medium text-muted-foreground">Number of Kids</label>
  <div className="flex items-center gap-3 mt-1">
    <button
      onClick={() => setKidsCount(Math.max(1, kidsCount - 1))}
      className="w-10 h-10 rounded-xl border-2 border-border font-bold text-lg hover:border-primary transition-all"
    >-</button>
    <span className="text-2xl font-black w-8 text-center">{kidsCount}</span>
    <button
      onClick={() => setKidsCount(kidsCount + 1)}
      className="w-10 h-10 rounded-xl border-2 border-border font-bold text-lg hover:border-primary transition-all"
    >+</button>
  </div>
</div>

<div>
  <label className="text-sm font-medium text-muted-foreground">Total Number of Persons</label>
  <div className="flex items-center gap-3 mt-1">
    <button
      onClick={() => setPersonsCount(Math.max(1, personsCount - 1))}
      className="w-10 h-10 rounded-xl border-2 border-border font-bold text-lg hover:border-primary transition-all"
    >-</button>
    <span className="text-2xl font-black w-8 text-center">{personsCount}</span>
    <button
      onClick={() => setPersonsCount(personsCount + 1)}
      className="w-10 h-10 rounded-xl border-2 border-border font-bold text-lg hover:border-primary transition-all"
    >+</button>
  </div>
</div>

<div>
  <label className="text-sm font-medium text-muted-foreground">Food Preference</label>
  <div className="flex gap-3 mt-1">
    <button
      onClick={() => setFoodPreference('with_food')}
      className={`flex-1 p-3 rounded-xl border-2 font-medium transition-all ${
        foodPreference === 'with_food' ? 'border-primary bg-primary/10' : 'border-border'
      }`}
    >
      🍽️ With Food
    </button>
    <button
      onClick={() => setFoodPreference('without_food')}
      className={`flex-1 p-3 rounded-xl border-2 font-medium transition-all ${
        foodPreference === 'without_food' ? 'border-primary bg-primary/10' : 'border-border'
      }`}
    >
      🚫 Without Food
    </button>
  </div>
</div>

{foodPreference === 'with_food' && (
  <div>
    <label className="text-sm font-medium text-muted-foreground">Food Type</label>
    <div className="flex gap-3 mt-1">
      <button
        onClick={() => setFoodType('veg')}
        className={`flex-1 p-3 rounded-xl border-2 font-medium transition-all ${
          foodType === 'veg' ? 'border-green-500 bg-green-50' : 'border-border'
        }`}
      >
        🥦 Veg
      </button>
      <button
        onClick={() => setFoodType('non_veg')}
        className={`flex-1 p-3 rounded-xl border-2 font-medium transition-all ${
          foodType === 'non_veg' ? 'border-red-400 bg-red-50' : 'border-border'
        }`}
      >
        🍗 Non-Veg
      </button>
    </div>
  </div>
)}
            <div>
              <label className="text-sm font-medium text-muted-foreground">Age Group</label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                {AGE_GROUPS.map((age) => (
                  <button
                    key={age}
                    onClick={() => setAgeGroup(age)}
                    className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${
                      ageGroup === age ? 'border-primary bg-primary/10' : 'border-border'
                    }`}
                  >
                    {age}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Special Requests (optional)</label>
              <textarea
                placeholder="e.g. Cake cutting area, decorations, dietary requirements..."
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                className="w-full mt-1 p-3 rounded-xl border-2 border-border focus:border-primary outline-none text-sm resize-none h-20"
              />
            </div>
            <Button
              onClick={() => { if (ageGroup) setStep(4); else toast.error('Please select an age group'); }}
              className="w-full rounded-2xl"
            >
              Next <ArrowLeft className="w-4 h-4 ml-2 rotate-180" />
            </Button>
          </div>
        )}

        {/* STEP 4 — Contact Details */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-primary" />
              Your details
            </h2>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Your Name</label>
              <Input
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Phone Number</label>
              <div className="flex items-center border-2 border-border rounded-xl mt-1 overflow-hidden focus-within:border-primary transition-all">
                <span className="px-3 py-2 bg-muted font-bold text-sm">+91</span>
                <Input
                  placeholder="Enter 10 digit number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  type="tel"
                  className="border-0 focus-visible:ring-0"
                />
              </div>
            </div>
            <Button
              onClick={handleSubmit}
              disabled={isLoading}
              className="w-full rounded-2xl py-6 text-lg font-bold"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <PartyPopper className="w-5 h-5 mr-2" />
                  Submit Birthday Booking
                </>
              )}
            </Button>
          </div>
        )}

        {/* Back Button */}
        {step > 1 && (
          <button
            onClick={() => setStep(step - 1)}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        )}

      </div>
    </div>
  );
};

export default BirthdayBooking;