import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';

interface ConfirmationState {
  waiverId: string;
  wristColor: string;
  guardianName?: string;
  mobileNumber?: string;
  duration?: number;
  accompaniedByType?: string;
  participants?: Array<{
    id: string;
    name: string;
    age: number;
    gender: string;
    weight: number;
    dressColor: string;
  }>;
  bookingType?: 'individual' | 'group';
  groupSize?: number;
}

const WaiverConfirmation: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as ConfirmationState | null;
  
  const submittedAt = new Date();

  if (!state?.waiverId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="card-elevated p-8 max-w-md w-full text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-full bg-success/10 flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-success" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Waiver Submitted!</h2>
          <p className="text-muted-foreground">Your waiver has been submitted successfully.</p>
          <Button onClick={() => navigate('/')} variant="outline">
            <Home className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
        </div>
      </div>
    );
  }

  // Duration color: Orange for 30 min, Yellow for 60 min
  const duration = state.duration || 30;
  const durationColor = duration === 30 ? '#F97316' : '#EAB308';
  const durationLabel = duration === 30 ? 'Orange' : 'Yellow';

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="card-elevated p-6 max-w-2xl w-full space-y-6 animate-fade-in">
        <div className="text-center mb-2">
          <h1 className="text-2xl font-extrabold text-primary tracking-tight">LETSPLAY</h1>
          <p className="text-xs text-muted-foreground">Trampoline Park</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-success" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">Waiver Submitted!</h2>
            <p className="text-muted-foreground text-sm">
              Please proceed to the counter and show this confirmation.
            </p>
          </div>
        </div>

        {/* Table View */}
        <div className="overflow-x-auto border border-border rounded-lg">
          <table className="w-full text-sm">
            <tbody>
              <tr className="border-b border-border">
                <td className="p-3 font-semibold bg-muted/50 w-1/3">Booking ID</td>
                <td className="p-3 font-mono">#{state.waiverId}</td>
              </tr>
              <tr className="border-b border-border">
                <td className="p-3 font-semibold bg-muted/50">Date</td>
                <td className="p-3">{format(submittedAt, 'EEEE, MMMM d, yyyy')}</td>
              </tr>
              <tr className="border-b border-border">
                <td className="p-3 font-semibold bg-muted/50">Time</td>
                <td className="p-3">{format(submittedAt, 'h:mm a')}</td>
              </tr>
              <tr className="border-b border-border">
                <td className="p-3 font-semibold bg-muted/50">Duration</td>
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-5 h-5 rounded-full border border-white shadow-sm"
                      style={{ backgroundColor: durationColor }}
                    />
                    <span className="font-semibold">{durationLabel} - {duration} minutes</span>
                  </div>
                </td>
              </tr>
              {state.accompaniedByType && state.guardianName && (
                <tr className="border-b border-border">
                  <td className="p-3 font-semibold bg-muted/50">Accompanied By</td>
                  <td className="p-3 capitalize">{state.accompaniedByType} - {state.guardianName}</td>
                </tr>
              )}
              {state.mobileNumber && (
                <tr className="border-b border-border">
                  <td className="p-3 font-semibold bg-muted/50">Mobile</td>
                  <td className="p-3">{state.mobileNumber}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Kids Table */}
        {state.bookingType === 'individual' && state.participants && state.participants.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-semibold text-foreground">Participants</h3>
            <div className="overflow-x-auto border border-border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    <th className="p-3 text-left font-semibold">Name</th>
                    <th className="p-3 text-left font-semibold">Age</th>
                    <th className="p-3 text-left font-semibold">Weight</th>
                    <th className="p-3 text-left font-semibold">Gender</th>
                    <th className="p-3 text-left font-semibold">Dress Color</th>
                  </tr>
                </thead>
                <tbody>
                  {state.participants.map((p, idx) => (
                    <tr key={p.id} className={idx < state.participants!.length - 1 ? 'border-b border-border' : ''}>
                      <td className="p-3">{p.name}</td>
                      <td className="p-3">{p.age} years</td>
                      <td className="p-3">{p.weight} kg</td>
                      <td className="p-3 capitalize">{p.gender}</td>
                      <td className="p-3">{p.dressColor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {state.bookingType === 'group' && state.groupSize && (
          <div className="p-4 bg-muted/50 rounded-lg">
            <span className="font-semibold">Group Size: </span>
            <span>{state.groupSize} participants</span>
          </div>
        )}

        <div className="p-4 bg-primary/10 rounded-xl text-sm text-center">
          Show this confirmation to the staff at the counter.
        </div>

        <Button
          onClick={() => navigate('/')}
          variant="outline"
          className="w-full"
        >
          <Home className="w-4 h-4 mr-2" />
          Back to Home
        </Button>
      </div>
    </div>
  );
};

export default WaiverConfirmation;
