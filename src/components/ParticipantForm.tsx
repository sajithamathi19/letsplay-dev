import React from 'react';
import { Participant, Gender, Duration } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, User } from 'lucide-react';

const AGE_OPTIONS = Array.from({ length: 65 }, (_, i) => i + 1);
const DRESS_COLORS = ['Red', 'Blue', 'Green', 'Yellow', 'Orange', 'Purple', 'Pink', 'White', 'Black', 'Grey', 'Brown', 'Multi-color'];

interface ParticipantFormProps {
  participant: Participant;
  index: number;
  onChange: (participant: Participant) => void;
  onRemove?: () => void;
  showRemove: boolean;
}

const ParticipantForm: React.FC<ParticipantFormProps> = ({
  participant,
  index,
  onChange,
  onRemove,
  showRemove,
}) => {
  const update = (field: keyof Participant, value: string | number) => {
    onChange({ ...participant, [field]: value });
  };

  return (
    <div className="card-elevated p-3 space-y-3 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="w-3 h-3 text-primary" />
          </div>
          <span className="text-sm font-semibold">Kid {index + 1}</span>
        </div>
        {showRemove && onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="p-1.5 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="col-span-2">
          <label className="text-xs text-muted-foreground mb-1 block">
            Name <span className="text-destructive">*</span>
          </label>
          <Input
            placeholder="Full Name"
            value={participant.name}
            onChange={(e) => update('name', e.target.value)}
            className="input-field h-9 text-sm"
          />
        </div>
        
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Age <span className="text-destructive">*</span>
          </label>
          <Select
            value={participant.age ? String(participant.age) : ''}
            onValueChange={(v) => update('age', parseInt(v))}
          >
            <SelectTrigger className="input-field h-9 text-sm">
              <SelectValue placeholder="Age" />
            </SelectTrigger>
            <SelectContent>
              {AGE_OPTIONS.map((age) => (
                <SelectItem key={age} value={String(age)}>{age}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Gender <span className="text-destructive">*</span>
          </label>
          <Select
            value={participant.gender}
            onValueChange={(v) => update('gender', v as Gender)}
          >
            <SelectTrigger className="input-field h-9 text-sm">
              <SelectValue placeholder="Gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Dress Color <span className="text-destructive">*</span>
          </label>
          <Select
            value={participant.dressColor}
            onValueChange={(v) => update('dressColor', v)}
          >
            <SelectTrigger className="input-field h-9 text-sm">
              <SelectValue placeholder="Color" />
            </SelectTrigger>
            <SelectContent>
              {DRESS_COLORS.map((color) => (
                <SelectItem key={color} value={color}>{color}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-xs text-muted-foreground mb-1 block">
            Duration <span className="text-destructive">*</span>
          </label>
          <Select
            value={String(participant.duration)}
            onValueChange={(v) => update('duration', parseInt(v) as Duration)}
          >
            <SelectTrigger className="input-field h-9 text-sm">
              <SelectValue placeholder="Duration" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f97316]" /> 30 min
                </span>
              </SelectItem>
              <SelectItem value="60">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#eab308]" /> 60 min
                </span>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
};

export default ParticipantForm;
