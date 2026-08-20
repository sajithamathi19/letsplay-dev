import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import { 
  MapPin, 
  Gamepad2, 
  Calendar, 
  Clock, 
  Users, 
  ArrowRight,
  ArrowLeft,
  CheckCircle
} from 'lucide-react';
import { 
  createBooking,
  Branch,
  Activity,
  BRANCH_LABELS,
  ACTIVITY_LABELS,
} from '@/lib/bookingService';
import { format, addDays } from 'date-fns';

const Booking: React.FC = () => {
  const navigate = useNavigate();
  
  const [step, setStep] = useState(1);
  const [branch, setBranch] = useState<Branch | null>(null);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [date, setDate] = useState<string>('');
  const [time, setTime] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [duration, setDuration] = useState<30 | 60>(30);
  const [peopleCount, setPeopleCount] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(false);

  const availableDates = Array.from({ length: 7 }, (_, i) => {
  const d = addDays(new Date(), i);
  return {
    label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : format(d, 'EEE, dd MMM'),
    value: format(d, 'yyyy-MM-dd'),
  };
});

  const handleSubmit = async () => {
    if (!branch || !activity || !date || !time || !name || !phone) {
      toast.error('Please fill in all fields');
      return;
    }

    const phoneRegex = /^[6-9]\d{9}$/;
    const cleanPhone = phone.replace(/\s/g, '').replace('+91', '');
    if (!phoneRegex.test(cleanPhone)) {
      toast.error('Please enter a valid 10 digit Indian mobile number');
      return;
    }

    setIsLoading(true);

    try {
      const booking = await createBooking({
        name,
        phone,
        branch,
        activity,
        date,
        time,
        duration,
        people_count: peopleCount,
        is_walkin: false,
      });

      navigate('/booking/confirmation', { 
        state: { booking } 
      });

    } catch (error: any) {
      toast.error(error.message || 'Booking failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/10 flex flex-col items-center justify-center p-6">
      
      <div className="w-full max-w-md mb-6 text-center">
        <h1 className="text-3xl font-black bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          LETSPLAY
        </h1>
        <p className="text-muted-foreground text-sm mt-1">Book your slot</p>
      </div>

      <div className="w-full max-w-md mb-6 flex gap-2">
        {[1,2,3,4,5].map((s) => (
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

        {/* STEP 2 — Pick Activity */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-primary" />
              What activity?
            </h2>
            <div className="space-y-3">
              {(branch === 'express_avenue'
                ? ['vr'] as Activity[]
                : ['trampoline', 'vr'] as Activity[]
              ).map((a) => (
                <button
                  key={a}
                  onClick={() => { setActivity(a); setStep(3); }}
                  className={`w-full p-4 rounded-2xl border-2 text-left transition-all duration-200 hover:border-primary ${
                    activity === a ? 'border-primary bg-primary/10' : 'border-border'
                  }`}
                >
                  <p className="font-bold">{ACTIVITY_LABELS[a]}</p>
                </button>
              ))}
            </div>
          </div>
        )}

      {/* STEP 3 — Pick Date */}
{step === 3 && (
  <div className="space-y-4">
    <h2 className="text-xl font-bold flex items-center gap-2">
      <Calendar className="w-5 h-5 text-primary" />
      Which date?
    </h2>
    <CalendarPicker
      mode="single"
      selected={date ? new Date(date) : undefined}
      onSelect={(d) => {
        if (d) {
          setDate(format(d, 'yyyy-MM-dd'));
          setStep(4);
        }
      }}
      disabled={(d) => 
        d < new Date(new Date().setHours(0,0,0,0)) || 
        d > addDays(new Date(), 7)
      }
      className="rounded-2xl border border-border w-full"
    />
  </div>
)}

        {/* STEP 4 — Pick Time, Duration and People */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              When and how many?
            </h2>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Arrival Time</label>
                <div className="flex gap-2 mt-1">
                  <Input
                    placeholder="e.g. 6:30"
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
                  >
                    AM
                  </button>
                  <button
                    onClick={() => setTime(time.replace(/ AM| PM/, '') + ' PM')}
                    className={`px-4 rounded-xl border-2 font-bold transition-all ${
                      time.includes('PM') ? 'border-primary bg-primary/10' : 'border-border'
                    }`}
                  >
                    PM
                  </button>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground">Duration</label>
                <div className="flex gap-3 mt-1">
                  <button
                    onClick={() => setDuration(30)}
                    className={`flex-1 p-4 rounded-2xl border-2 font-bold transition-all ${
                      duration === 30
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border'
                    }`}
                  >
                    <p className="text-lg">30 mins</p>
                    <p className="text-xs font-normal text-muted-foreground">Quick session</p>
                  </button>
                  <button
                    onClick={() => setDuration(60)}
                    className={`flex-1 p-4 rounded-2xl border-2 font-bold transition-all ${
                      duration === 60
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border'
                    }`}
                  >
                    <p className="text-lg">60 mins</p>
                    <p className="text-xs font-normal text-muted-foreground">Full session</p>
                  </button>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground">Number of People</label>
                <div className="flex items-center gap-3 mt-1">
                  <button
                    onClick={() => setPeopleCount(Math.max(1, peopleCount - 1))}
                    className="w-10 h-10 rounded-xl border-2 border-border font-bold text-lg hover:border-primary transition-all"
                  >
                    -
                  </button>
                  <span className="text-2xl font-black w-8 text-center">{peopleCount}</span>
                  <button
                    onClick={() => setPeopleCount(Math.min(20, peopleCount + 1))}
                    className="w-10 h-10 rounded-xl border-2 border-border font-bold text-lg hover:border-primary transition-all"
                  >
                    +
                  </button>
                </div>
              </div>

              <Button
                onClick={() => { if(time) setStep(5); else toast.error('Please enter arrival time'); }}
                className="w-full rounded-2xl"
              >
                Next <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 5 — Enter Name and Phone */}
        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              Your details
            </h2>
            <div className="space-y-3">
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
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Confirm Booking
                  </>
                )}
              </Button>
            </div>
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

export default Booking;