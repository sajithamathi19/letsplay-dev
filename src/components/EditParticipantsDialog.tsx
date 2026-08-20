import React, { useState, useRef, useCallback } from 'react';
import { Participant, Gender, Duration } from '@/lib/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Trash2, User, Save } from 'lucide-react';

const AGE_OPTIONS = Array.from({ length: 65 }, (_, i) => i + 1);
const DRESS_COLORS = ['Red', 'Blue', 'Green', 'Yellow', 'Orange', 'Purple', 'Pink', 'White', 'Black', 'Grey', 'Brown', 'Multi-color'];
import { toast } from 'sonner';

interface EditParticipantsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  participants: Participant[];
  guardianName: string;
  onSave: (participants: Participant[]) => Promise<void> | void;
}

const EditParticipantsDialog: React.FC<EditParticipantsDialogProps> = ({
  open,
  onOpenChange,
  participants,
  guardianName,
  onSave,
}) => {
  const [editParticipants, setEditParticipants] = useState<Participant[]>([]);
  const hasInitialized = useRef(false);

  // Only initialize when dialog first opens, not on every re-render
  if (open && !hasInitialized.current) {
    hasInitialized.current = true;
    setEditParticipants([...participants]);
  }
  if (!open && hasInitialized.current) {
    hasInitialized.current = false;
  }

  const addParticipant = useCallback((e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setEditParticipants(prev => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: '',
        age: 0,
        gender: 'male' as Gender,
        weight: 0,
        dressColor: '',
        duration: 30,
        wristColor: 'orange',
        addedAt: new Date().toISOString(),
      },
    ]);
  }, []);

  const updateParticipant = (index: number, field: keyof Participant, value: string | number) => {
    setEditParticipants(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeParticipant = (index: number) => {
    if (editParticipants.length <= 1) {
      toast.error('At least one participant is required');
      return;
    }
    setEditParticipants(prev => prev.filter((_, i) => i !== index));
  };

  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    for (let i = 0; i < editParticipants.length; i++) {
      const p = editParticipants[i];
      if (!p.name.trim()) {
        toast.error(`Kid ${i + 1}: Name is required`);
        return;
      }
      if (!p.age || p.age <= 0) {
        toast.error(`Kid ${i + 1}: Valid age is required`);
        return;
      }
      if (!p.dressColor.trim()) {
        toast.error(`Kid ${i + 1}: Dress color is required`);
        return;
      }
    }
    try {
      setSaving(true);
      await onSave(editParticipants);
    } catch (err) {
      console.error('Save failed:', err);
      toast.error('Failed to save participants');
    } finally {
      setSaving(false);
    }
  };

  // Controlled close - only close via our buttons, never from Radix events
  const handleOpenChange = useCallback((newOpen: boolean) => {
    if (!newOpen) {
      // Only allow closing through explicit button clicks, not Radix events
      return;
    }
    onOpenChange(newOpen);
  }, [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="max-w-md max-h-[85vh] overflow-y-auto"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        onFocusOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-center">
            Edit Participants - {guardianName}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
          {editParticipants.map((p, index) => (
            <div key={p.id || index} className="border border-border rounded-lg p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-3 h-3 text-primary" />
                  </div>
                  <span className="text-sm font-semibold">Kid {index + 1}</span>
                </div>
                {editParticipants.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); removeParticipant(index); }}
                    className="p-1.5 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2">
                  <label className="text-xs text-muted-foreground mb-1 block">Name *</label>
                  <Input
                    placeholder="Full Name"
                    value={p.name}
                    onChange={(e) => updateParticipant(index, 'name', e.target.value)}
                    className="h-8 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Age *</label>
                  <select
                    value={p.age || ''}
                    onChange={(e) => updateParticipant(index, 'age', parseInt(e.target.value) || 0)}
                    className="h-8 text-sm w-full rounded-md border border-input bg-background px-3 py-1"
                  >
                    <option value="">Age</option>
                    {AGE_OPTIONS.map((age) => (
                      <option key={age} value={age}>{age}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Gender</label>
                  <select
                    value={p.gender}
                    onChange={(e) => updateParticipant(index, 'gender', e.target.value)}
                    className="h-8 text-sm w-full rounded-md border border-input bg-background px-3 py-1"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Dress Color *</label>
                  <select
                    value={p.dressColor}
                    onChange={(e) => updateParticipant(index, 'dressColor', e.target.value)}
                    className="h-8 text-sm w-full rounded-md border border-input bg-background px-3 py-1"
                  >
                    <option value="">Color</option>
                    {DRESS_COLORS.map((color) => (
                      <option key={color} value={color}>{color}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Duration</label>
                  <select
                    value={p.duration || 30}
                    onChange={(e) => updateParticipant(index, 'duration', parseInt(e.target.value) as Duration)}
                    className="h-8 text-sm w-full rounded-md border border-input bg-background px-3 py-1"
                  >
                    <option value={30}>🟠 30 min</option>
                    <option value={60}>🟡 60 min</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Weight (kg) *</label>
                  <Input
                    type="number"
                    placeholder="Weight"
                    value={p.weight || ''}
                    onChange={(e) => updateParticipant(index, 'weight', parseInt(e.target.value) || 0)}
                    className="h-8 text-sm"
                    min={1}
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Socks</label>
                  <select
                    value={(p as any).socks || 'with_socks'}
                    onChange={(e) => updateParticipant(index, 'socks' as any, e.target.value)}
                    className="h-8 text-sm w-full rounded-md border border-input bg-background px-3 py-1"
                  >
                    <option value="with_socks">With Socks</option>
                    <option value="without_socks">Without Socks</option>
                  </select>
                </div>
                {p.addedAt && (
                  <div className="col-span-2">
                    <label className="text-xs text-muted-foreground mb-1 block">Added At</label>
                    <div className="h-8 text-sm flex items-center px-3 bg-muted/50 rounded-md text-muted-foreground">
                      {new Date(p.addedAt).toLocaleTimeString()}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              addParticipant(e);
            }}
            className="w-full"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Participant
          </Button>
        </div>
        <DialogFooter className="flex gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
            Cancel
          </Button>
          <Button onClick={handleSave} className="flex-1" disabled={saving}>
            <Save className="w-4 h-4 mr-1" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditParticipantsDialog;
