import React from 'react';
import { Duration } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Clock } from 'lucide-react';

interface DurationPickerProps {
  value: Duration;
  onChange: (duration: Duration) => void;
}

const DURATION_CONFIG = [
  { duration: 30, color: '#f97316', colorName: 'Orange' },
  { duration: 60, color: '#eab308', colorName: 'Yellow' },
];

const DurationPicker: React.FC<DurationPickerProps> = ({ value, onChange }) => {
  return (
    <div className="grid grid-cols-2 gap-2">
      {DURATION_CONFIG.map(({ duration, color, colorName }) => (
        <button
          key={duration}
          type="button"
          onClick={() => onChange(duration as Duration)}
          className={cn(
            "flex items-center justify-center gap-2 p-2 rounded-lg border-2 transition-all duration-200",
            value === duration
              ? "border-primary bg-primary/10"
              : "border-border bg-muted/30 hover:border-primary/50"
          )}
        >
          <Clock className="w-4 h-4" />
          <span className="text-xs font-bold">{duration} min</span>
          <div 
            className="w-3 h-3 rounded-full border border-white shadow-sm"
            style={{ backgroundColor: color }}
          />
        </button>
      ))}
    </div>
  );
};

export default DurationPicker;
