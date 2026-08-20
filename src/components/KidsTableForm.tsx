import React, { useCallback, memo } from 'react';
import { Participant, Gender, Duration } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface KidsTableFormProps {
  participants: Participant[];
  onUpdate: (index: number, participant: Participant) => void;
  onRemove: (index: number) => void;
  onAdd: () => void;
  maxKids: number;
  minKids?: number;
  isIndividualGroup?: boolean;
}

const AGE_OPTIONS = Array.from({ length: 50 }, (_, i) => i + 1);
const WEIGHT_OPTIONS = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80];
const DRESS_COLORS = ['Red', 'Blue', 'Green', 'Yellow', 'Orange', 'Pink', 'Purple', 'Black', 'White', 'Grey', 'Brown', 'Multi-color'];

const KidsTableForm: React.FC<KidsTableFormProps> = ({
  participants,
  onUpdate,
  onRemove,
  onAdd,
  maxKids,
  minKids = 1,
  isIndividualGroup = false,
}) => {
  // Memoized update handler to reduce re-renders
  const updateField = useCallback((index: number, field: keyof Participant, value: string | number) => {
    const updated = { ...participants[index], [field]: value };
    // Auto-assign wrist color based on duration
    if (field === 'duration') {
      updated.wristColor = value === 30 ? 'orange' : 'yellow';
    }
    onUpdate(index, updated);
  }, [participants, onUpdate]);

  return (
    <div className="w-full overflow-x-auto -mx-2 px-2">
      <div className="min-w-[720px]">
        {/* Header Row */}
        <div className="grid grid-cols-[28px_minmax(55px,0.8fr)_55px_55px_65px_65px_65px_28px] gap-1 bg-primary/10 p-2 rounded-t-lg border border-border text-center">
          <div className="text-xs font-semibold">#</div>
          <div className="text-xs font-semibold text-left">
            {isIndividualGroup ? 'Name' : 'Name'} <span className="text-destructive">*</span>
          </div>
          <div className="text-xs font-semibold">
            Age <span className="text-destructive">*</span>
          </div>
          <div className="text-xs font-semibold">
            Wt <span className="text-destructive">*</span>
          </div>
          <div className="text-xs font-semibold">
            Gender <span className="text-destructive">*</span>
          </div>
          <div className="text-xs font-semibold">
            Dress <span className="text-destructive">*</span>
          </div>
          <div className="text-xs font-semibold">
            Time <span className="text-destructive">*</span>
          </div>
          <div></div>
        </div>

        {/* Data Rows */}
        <div className="border-x border-b border-border rounded-b-lg divide-y divide-border">
          {participants.map((participant, index) => (
            <div
              key={participant.id}
              className="grid grid-cols-[28px_minmax(55px,0.8fr)_55px_55px_65px_65px_65px_28px] gap-1 p-1 items-center hover:bg-muted/30 transition-colors"
            >
              {/* Row Number */}
              <div className="text-xs text-muted-foreground text-center font-medium">
                {index + 1}
              </div>

              {/* Name - Text Input */}
              <Input
                placeholder="Name"
                value={participant.name}
                onChange={(e) => updateField(index, 'name', e.target.value)}
                className="h-8 text-xs"
              />

              {/* Age - Select */}
              <Select
                value={participant.age ? participant.age.toString() : ''}
                onValueChange={(v) => updateField(index, 'age', parseInt(v))}
              >
                <SelectTrigger className="h-8 text-xs px-2">
                  <SelectValue placeholder="Age" />
                </SelectTrigger>
                <SelectContent>
                  {AGE_OPTIONS.map((age) => (
                    <SelectItem key={age} value={age.toString()}>
                      {age}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Weight - Select */}
              <Select
                value={participant.weight ? participant.weight.toString() : ''}
                onValueChange={(v) => updateField(index, 'weight', parseInt(v))}
              >
                <SelectTrigger className="h-8 text-xs px-2">
                  <SelectValue placeholder="kg" />
                </SelectTrigger>
                <SelectContent>
                  {WEIGHT_OPTIONS.map((weight) => (
                    <SelectItem key={weight} value={weight.toString()}>
                      {weight}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Gender - Select */}
              <Select
                value={participant.gender}
                onValueChange={(v) => updateField(index, 'gender', v as Gender)}
              >
                <SelectTrigger className="h-8 text-xs px-2">
                  <SelectValue placeholder="M/F" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">M</SelectItem>
                  <SelectItem value="female">F</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>

              {/* Dress Color - Select */}
              <Select
                value={participant.dressColor}
                onValueChange={(v) => updateField(index, 'dressColor', v)}
              >
                <SelectTrigger className="h-8 text-xs px-2">
                  <SelectValue placeholder="Color" />
                </SelectTrigger>
                <SelectContent>
                  {DRESS_COLORS.map((color) => (
                    <SelectItem key={color} value={color.toLowerCase()}>
                      {color}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Duration - Select with wrist color indicator */}
              <Select
                value={participant.duration?.toString() || '30'}
                onValueChange={(v) => updateField(index, 'duration', parseInt(v) as Duration)}
              >
                <SelectTrigger className="h-8 text-xs px-2">
                  <div className="flex items-center gap-1.5">
                    <div 
                      className="w-3 h-3 rounded-full shrink-0" 
                      style={{ backgroundColor: participant.wristColor === 'orange' ? '#f97316' : '#eab308' }}
                    />
                    <span>{participant.duration}m</span>
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-orange-500" />
                      30m
                    </div>
                  </SelectItem>
                  <SelectItem value="60">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-yellow-500" />
                      60m
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>

              {/* Remove Button */}
              <div className="flex justify-center">
                {participants.length > minKids && (
                  <button
                    type="button"
                    onClick={() => onRemove(index)}
                    className="p-1 text-destructive hover:bg-destructive/10 rounded transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Add Button */}
        {participants.length < maxKids && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAdd}
            className="mt-2 w-full h-8 text-xs"
          >
            <Plus className="w-3 h-3 mr-1" />
            {isIndividualGroup ? `Add Person (${participants.length}/${maxKids})` : `Add Kid (${participants.length}/${maxKids})`}
          </Button>
        )}
      </div>
    </div>
  );
};

// Memoize the component to prevent unnecessary re-renders
export default memo(KidsTableForm);
