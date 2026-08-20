import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Check, Plus, Trash2, Sun, ArrowLeft, Sparkles } from 'lucide-react';
import { submitEnquiry } from '@/lib/enquiryService';
import { useNavigate } from 'react-router-dom';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIME_SLOTS = [
  { value: 'morning', label: '🌅 Morning (9 AM - 12 PM)' },
  { value: 'afternoon', label: '☀️ Afternoon (12 PM - 4 PM)' },
  { value: 'evening', label: '🌆 Evening (4 PM - 7 PM)' },
];

const SummerClassEnquiry: React.FC = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Form state
  const [parentName, setParentName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryFor, setEnquiryFor] = useState<'my_kids' | 'someone_else'>('my_kids');
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [preferredTime, setPreferredTime] = useState('');
  const [notes, setNotes] = useState('');
  const [participants, setParticipants] = useState<{ name: string; age: string }[]>([
    { name: '', age: '' },
  ]);

  const toggleDay = (day: string) => {
    setSelectedDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const addParticipant = () => {
    if (participants.length < 5) {
      setParticipants([...participants, { name: '', age: '' }]);
    }
  };

  const removeParticipant = (index: number) => {
    if (participants.length > 1) {
      setParticipants(participants.filter((_, i) => i !== index));
    }
  };

  const updateParticipant = (index: number, field: 'name' | 'age', value: string) => {
    const updated = [...participants];
    if (field === 'age') {
      // Only allow digits, max 2 chars
      value = value.replace(/\D/g, '').slice(0, 2);
    }
    updated[index] = { ...updated[index], [field]: value };
    setParticipants(updated);
  };

  const validateForm = (): string | null => {
    if (!parentName.trim()) return 'Please enter your name';
    if (!mobileNumber.trim() || mobileNumber.replace(/\D/g, '').length < 10)
      return 'Please enter a valid 10-digit mobile number';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return 'Please enter a valid email address';
    if (selectedDays.length === 0) return 'Please select at least one preferred day';
    if (!preferredTime) return 'Please select a preferred time slot';

    for (let i = 0; i < participants.length; i++) {
      if (!participants[i].name.trim()) return `Please enter name for participant ${i + 1}`;
      const age = parseInt(participants[i].age);
      if (!participants[i].age || isNaN(age) || age < 1 || age > 50)
        return `Please enter a valid age (1-50) for participant ${i + 1}`;
    }

    return null;
  };

  const handleSubmit = async () => {
    const error = validateForm();
    if (error) {
      toast.error(error);
      return;
    }

    setIsSubmitting(true);
    const result = await submitEnquiry({
      parentName: parentName.trim(),
      mobileNumber: mobileNumber.replace(/\D/g, ''),
      email: email.trim(),
      enquiryFor,
      participantNames: participants.map(p => p.name.trim()),
      participantAges: participants.map(p => parseInt(p.age)),
      preferredDays: selectedDays,
      preferredTime,
      numberOfParticipants: participants.length,
      notes: notes.trim() || undefined,
    });
    setIsSubmitting(false);

    if (result.success) {
      setIsSubmitted(true);
      toast.success('Enquiry submitted successfully!');
    } else {
      toast.error(result.error || 'Failed to submit. Please try again.');
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-6 animate-fade-in">
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
            <Check className="w-10 h-10 text-emerald-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Thank You! 🎉</h1>
          <p className="text-gray-600 text-lg">
            Your summer class enquiry has been submitted successfully. Our team will contact you shortly!
          </p>
          <div className="bg-white rounded-2xl p-6 border border-amber-200 shadow-sm">
            <p className="text-sm text-gray-500 mb-1">Enquiry for</p>
            <p className="font-semibold text-gray-900">
              {participants.map(p => p.name).join(', ')}
            </p>
            <p className="text-sm text-gray-500 mt-3 mb-1">Preferred Days</p>
            <p className="font-medium text-amber-700">{selectedDays.join(', ')}</p>
          </div>
          <Button
            onClick={() => navigate('/')}
            variant="outline"
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-500 text-white">
        <div className="max-w-lg mx-auto px-4 py-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Sun className="w-8 h-8 animate-pulse" />
            <Sparkles className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-black tracking-tight">SUMMER CLASSES</h1>
          <p className="text-lg font-bold tracking-widest uppercase mt-1">LETSPLAY</p>
          <p className="text-white/90 text-sm mt-2">
            Register your interest for our exciting summer programs!
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-lg mx-auto px-4 py-6 space-y-5 pb-10">
        {/* Contact Details */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-amber-100 space-y-4">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            📋 Contact Details
          </h2>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Your Name <span className="text-red-500">*</span>
            </label>
            <Input
              placeholder="Enter your full name"
              value={parentName}
              onChange={(e) => setParentName(e.target.value)}
              maxLength={100}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Mobile Number <span className="text-red-500">*</span>
            </label>
            <Input
              placeholder="10-digit mobile number"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
              inputMode="numeric"
              maxLength={10}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Email Address <span className="text-red-500">*</span>
            </label>
            <Input
              type="email"
              placeholder="your.email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={255}
            />
          </div>
        </div>

        {/* Enquiry For */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-amber-100 space-y-4">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            👨‍👧‍👦 Enquiry For
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setEnquiryFor('my_kids')}
              className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${
                enquiryFor === 'my_kids'
                  ? 'border-amber-500 bg-amber-50 text-amber-700'
                  : 'border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-300'
              }`}
            >
              👶 My Kids
            </button>
            <button
              type="button"
              onClick={() => setEnquiryFor('someone_else')}
              className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${
                enquiryFor === 'someone_else'
                  ? 'border-amber-500 bg-amber-50 text-amber-700'
                  : 'border-gray-200 bg-gray-50 text-gray-600 hover:border-gray-300'
              }`}
            >
              👤 Someone Else
            </button>
          </div>
        </div>

        {/* Participants */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-amber-100 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 flex items-center gap-2">
              🎯 Participant Details
            </h2>
            {participants.length < 5 && (
              <Button variant="ghost" size="sm" onClick={addParticipant} className="text-amber-600 gap-1">
                <Plus className="w-4 h-4" /> Add
              </Button>
            )}
          </div>

          {participants.map((p, idx) => (
            <div key={idx} className="flex gap-3 items-start">
              <div className="flex-1 space-y-2">
                <div className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder={`Participant ${idx + 1} name *`}
                      value={p.name}
                      onChange={(e) => updateParticipant(idx, 'name', e.target.value)}
                      maxLength={100}
                    />
                  </div>
                  <div className="w-20">
                    <Input
                      placeholder="Age *"
                      value={p.age}
                      onChange={(e) => updateParticipant(idx, 'age', e.target.value)}
                      inputMode="numeric"
                      maxLength={2}
                    />
                  </div>
                </div>
              </div>
              {participants.length > 1 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-10 w-10 text-red-400 hover:text-red-600 shrink-0"
                  onClick={() => removeParticipant(idx)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
            </div>
          ))}
        </div>

        {/* Preferred Days */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-amber-100 space-y-4">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            📅 Preferred Days <span className="text-red-500 text-sm">*</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {DAYS.map(day => (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border-2 ${
                  selectedDays.includes(day)
                    ? 'border-amber-500 bg-amber-500 text-white shadow-md'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-amber-300'
                }`}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        {/* Preferred Time */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-amber-100 space-y-3">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            ⏰ Preferred Time <span className="text-red-500 text-sm">*</span>
          </h2>
          <div className="space-y-2">
            {TIME_SLOTS.map(slot => (
              <button
                key={slot.value}
                type="button"
                onClick={() => setPreferredTime(slot.value)}
                className={`w-full p-3 rounded-xl text-left text-sm font-medium transition-all border-2 ${
                  preferredTime === slot.value
                    ? 'border-amber-500 bg-amber-50 text-amber-700'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-amber-300'
                }`}
              >
                {slot.label}
              </button>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-amber-100 space-y-3">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            💬 Additional Notes <span className="text-xs text-gray-400">(Optional)</span>
          </h2>
          <Textarea
            placeholder="Any special requests, allergies, or questions..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            maxLength={500}
          />
        </div>

        {/* Submit */}
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="w-full py-7 text-lg font-bold rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-xl shadow-amber-500/25"
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Submitting...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Check className="w-5 h-5" />
              Submit Enquiry
            </span>
          )}
        </Button>

        <p className="text-center text-xs text-gray-400">
          Your information is safe with us. We'll contact you about available classes.
        </p>
      </div>
    </div>
  );
};

export default SummerClassEnquiry;
