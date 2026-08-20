import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Participant, AccompaniedByType, BookingType } from '@/lib/types';
import { createWaiver, lookupByMobile, updateExistingWaiver } from '@/lib/waiversService';
import { waiverFormSchema } from '@/lib/validation';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import KidsTableForm from '@/components/KidsTableForm';
import SignaturePad from '@/components/SignaturePad';
import { Check, Calendar, ArrowLeft, LogOut, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const generateId = (): string => {
  return Math.random().toString(36).substring(2, 9).toUpperCase();
};

const createEmptyParticipant = (): Participant => ({
  id: generateId(),
  name: '',
  age: 0,
  gender: 'male',
  weight: 0,
  dressColor: '',
  duration: 30,
  wristColor: 'orange',
});

const CustomerWaiverForm: React.FC = () => {
  const navigate = useNavigate();
  const today = format(new Date(), 'EEEE, MMMM d, yyyy');
  
  const [guardianName, setGuardianName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [accompaniedByType, setAccompaniedByType] = useState<AccompaniedByType | ''>('');
  const [occasion, setOccasion] = useState('General');
  const [participants, setParticipants] = useState<Participant[]>([createEmptyParticipant()]);
  const [signature, setSignature] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [existingWaiverCode, setExistingWaiverCode] = useState<string | null>(null);
  const [existingWaiverStatus, setExistingWaiverStatus] = useState<string | null>(null);

  // Lookup previous waiver when mobile number is complete (10+ digits)
  const handleMobileChange = useCallback(async (value: string) => {
    const sanitized = value.replace(/[^0-9]/g, '').slice(0, 15);
    setMobileNumber(sanitized);

    // Auto-lookup when we have at least 10 digits
    if (sanitized.length >= 10) {
      setIsLookingUp(true);
      try {
        const result = await lookupByMobile(sanitized);
        if (result.found && result.guardianName) {
          setGuardianName(result.guardianName);
          if (result.accompaniedBy) {
            setAccompaniedByType(result.accompaniedBy as AccompaniedByType);
          }
          if (result.cardNumber) {
            setCardNumber(result.cardNumber);
          }
          if (result.participants && result.participants.length > 0) {
            const loadedParticipants = result.participants.map((p) => ({
              ...p,
              id: generateId(),
            }));
            setParticipants(loadedParticipants);
          }
          if (result.existingWaiverCode) {
            setExistingWaiverCode(result.existingWaiverCode);
            setExistingWaiverStatus(result.existingWaiverStatus || null);
            const statusLabel = result.existingWaiverStatus === 'checked_in' ? 'playing' : 'pending';
            toast.success(`Welcome back! You have a ${statusLabel} waiver - adding kids will update it.`);
          } else {
            toast.success('Welcome back! Your details have been loaded.');
          }
        }
      } catch (error) {
        console.error('Lookup error:', error);
      } finally {
        setIsLookingUp(false);
      }
    }
  }, []);

  const addParticipant = () => {
    if (participants.length < 50) {
      setParticipants([...participants, createEmptyParticipant()]);
    }
  };

  const removeParticipant = (index: number) => {
    if (participants.length > 1) {
      setParticipants(participants.filter((_, i) => i !== index));
    }
  };

  const updateParticipant = (index: number, updated: Participant) => {
    const newParticipants = [...participants];
    newParticipants[index] = updated;
    setParticipants(newParticipants);
  };

  const validateForm = (): boolean => {
    // Use zod validation
    if (!accompaniedByType) {
      toast.error('Please select Accompanied By type');
      return false;
    }

    // Validate card number - must be exactly 8 alphanumeric characters
    const sanitizedCard = cardNumber.trim().toUpperCase();
    if (!sanitizedCard || sanitizedCard.length !== 8 || !/^[A-Z0-9]{8}$/.test(sanitizedCard)) {
      toast.error('Card number must be exactly 8 alphanumeric characters');
      return false;
    }

    const validationResult = waiverFormSchema.safeParse({
      guardianName,
      mobileNumber,
      accompaniedByType,
      participants,
      signature,
      termsAccepted,
    });

    if (!validationResult.success) {
      const firstError = validationResult.error.errors[0];
      toast.error(firstError.message);
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setIsSubmitting(true);
    
    // Use first participant's wrist color and duration for waiver-level info
    const firstParticipant = participants[0];

    try {
      const bookingType: BookingType = participants.length >= 4 ? 'group' : 'individual';
      const waiverData = {
        wristColor: firstParticipant.wristColor,
        duration: firstParticipant.duration,
        bookingType,
        accompaniedByType: accompaniedByType as AccompaniedByType,
        guardianName,
        mobileNumber,
        participants,
        occasion,
        groupSize: participants.length >= 4 ? participants.length : undefined,
        signature,
        termsAccepted,
        cardNumber: cardNumber.trim().toUpperCase(),
      };

      let savedWaiver;
      let dbError;

      // Check if we should update an existing waiver (pending or checked-in)
      if (existingWaiverCode && existingWaiverStatus) {
        const result = await updateExistingWaiver(existingWaiverCode, waiverData, existingWaiverStatus);
        savedWaiver = result.data;
        dbError = result.error;
      } else {
        // Create new waiver
        const result = await createWaiver(waiverData, '');
        savedWaiver = result.data;
        dbError = result.error;
      }

      if (dbError) {
        console.error('Database error:', dbError);
        toast.error('Failed to submit waiver. Please try again.');
        setIsSubmitting(false);
        return;
      }

      const waiverId = savedWaiver?.id;
      if (!waiverId) {
        toast.error('Failed to generate waiver ID. Please try again.');
        setIsSubmitting(false);
        return;
      }

      toast.success('Waiver submitted successfully!');

      navigate('/confirmation', { 
        state: { 
          waiverId,
          wristColor: firstParticipant.wristColor,
          guardianName,
          mobileNumber,
          duration: firstParticipant.duration,
          accompaniedByType,
          participants: participants.map(p => ({
            id: p.id,
            name: p.name,
            age: p.age,
            gender: p.gender,
            weight: p.weight,
            dressColor: p.dressColor,
          })),
          bookingType: participants.length >= 4 ? 'group' : 'individual',
          groupSize: participants.length >= 4 ? participants.length : undefined,
        } 
      });
    } catch (error) {
      console.error('Submit error:', error);
      toast.error('An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 glass border-b border-border/50">
        <div className="container py-3">
          <div className="text-center mb-2">
            <h1 className="text-lg font-bold text-primary">Welcome to LETSPLAY Trampoline</h1>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/')}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h2 className="text-base font-semibold text-foreground">Waiver Form</h2>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="w-3 h-3" />
                  {today}
                </div>
              </div>
            </div>
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Exit
            </button>
          </div>
        </div>
      </header>

      <main className="container py-6 pb-32">
        <form onSubmit={handleSubmit} className="space-y-6 max-w-lg mx-auto">
          {/* Accompanied By */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">Accompanied By <span className="text-destructive">*</span></h2>
            <div className="flex gap-2">
              {[
                { value: 'parent', label: 'Parent' },
                { value: 'guardian', label: 'Guardian' },
                { value: 'individual_group', label: 'Individual' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setAccompaniedByType(option.value as AccompaniedByType)}
                  className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg border transition-colors ${
                    accompaniedByType === option.value
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-foreground border-border hover:bg-muted'
                  }`}
                >
                  {option.label}
                </button>
              ))}
          </div>
          </section>

          {/* Occasion */}
          <section className="space-y-2 border-t border-border/50 pt-4">
            <h2 className="text-sm font-semibold text-foreground">Occasion</h2>
            <select
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="w-full h-9 px-3 text-sm rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="General">General</option>
              <option value="Birthday">Birthday</option>
              <option value="Anniversary Celebration">Anniversary Celebration</option>
              <option value="Event">Event</option>
              <option value="Other">Other</option>
            </select>
          </section>

          {/* Contact Details */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">Contact Details</h2>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                Contact Name <span className="text-destructive">*</span>
              </label>
              <Input
                placeholder="Contact Full Name"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value.slice(0, 100))}
                maxLength={100}
                className="input-field h-9 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                Mobile Number <span className="text-destructive">*</span>
                {isLookingUp && (
                  <span className="ml-2 inline-flex items-center text-primary">
                    <Loader2 className="w-3 h-3 animate-spin mr-1" />
                    Looking up...
                  </span>
                )}
              </label>
              <Input
                type="tel"
                placeholder="10-15 digit mobile number"
                value={mobileNumber}
                onChange={(e) => handleMobileChange(e.target.value)}
                maxLength={15}
                className="input-field h-9 text-sm"
              />
              <p className="text-[10px] text-muted-foreground mt-1">
                Returning customer? Enter your mobile to auto-fill details
              </p>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">
                Card Number <span className="text-destructive">*</span>
              </label>
              <Input
                placeholder="8-digit alphanumeric (e.g. 02D8799F)"
                value={cardNumber}
                onChange={(e) => {
                  const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                  if (value.length <= 8) {
                    setCardNumber(value);
                  }
                }}
                maxLength={8}
                className={`input-field h-9 text-sm font-mono tracking-wider ${
                  cardNumber.length > 0 && cardNumber.length !== 8
                    ? 'border-amber-500 focus-visible:ring-amber-500'
                    : cardNumber.length === 8
                      ? 'border-emerald-500 focus-visible:ring-emerald-500'
                      : ''
                }`}
              />
              <p className="text-[10px] text-muted-foreground mt-1">
                {cardNumber.length}/8 characters {cardNumber.length === 8 && '✓'}
              </p>
            </div>
          </section>

          {/* Participants - Excel-like Table Layout */}
          <section className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">Participant Details</h2>
            <p className="text-xs text-muted-foreground">Scroll horizontally to see all fields →</p>
            
            <KidsTableForm
              participants={participants}
              onUpdate={updateParticipant}
              onRemove={removeParticipant}
              onAdd={addParticipant}
              maxKids={50}
              minKids={1}
              isIndividualGroup={true}
            />
          </section>

          {/* Terms & Signature */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-foreground">Terms & Signature</h2>
            
            <div className="card-elevated p-4 space-y-4">
              <div className="text-[10px] text-muted-foreground space-y-1.5 leading-tight">
                <p className="font-semibold text-xs text-foreground">Terms and Conditions:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>All participants must strictly follow the safety guidelines of the trampoline park.</li>
                  <li>Food and drinks are not allowed inside the trampoline area.</li>
                  <li>Management is not responsible for any loss or damage to personal belongings.</li>
                  {accompaniedByType === 'individual_group' ? (
                    <li>Participants enter and jump at their own risk. The management shall not be responsible for any injuries, accidents, or damages.</li>
                  ) : (
                    <>
                      <li>Children under 5 years must be accompanied by a parent/guardian at all times.</li>
                      <li>The parent/guardian assumes full responsibility for the safety and supervision of the child(ren) listed above.</li>
                    </>
                  )}
                </ul>
                
              </div>

              <div className="flex items-start gap-3">
                <Checkbox
                  id="terms"
                  checked={termsAccepted}
                  onCheckedChange={(checked) => setTermsAccepted(checked as boolean)}
                  className="mt-1"
                />
                <label htmlFor="terms" className="text-[10px] font-medium cursor-pointer leading-tight">
                  {accompaniedByType === 'individual_group' ? (
                    <>
                      I hereby confirm that I am voluntarily participating in LETS PLAY Trampoline activities at my own risk and accept full responsibility for any injury, loss, or damage that may occur during participation.
                      <br /><br />
                      I declare that I am physically fit to participate and will follow all safety instructions given by the staff.
                    </>
                  ) : (
                    <>
                      I, as the {accompaniedByType === 'parent' ? 'Parent' : 'Guardian'}, hereby give consent for the child(ren) listed above to participate in LETS PLAY Trampoline activities.
                      <br /><br />
                      I acknowledge that I have read and understood the safety guidelines and accept full responsibility for any injury, loss, or damage that may occur during participation.
                    </>
                  )}
                </label>
              </div>

              <SignaturePad value={signature} onChange={setSignature} />
            </div>
          </section>

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary w-full py-6 text-lg"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                Submitting...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Check className="w-5 h-5" />
                Submit Waiver
              </span>
            )}
          </Button>
        </form>
      </main>
    </div>
  );
};

export default CustomerWaiverForm;
