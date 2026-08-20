import React from 'react';
import { WRIST_COLORS, WristColor } from '@/lib/types';
import { cn } from '@/lib/utils';

interface WristColorPickerProps {
  value: WristColor;
  onChange: (color: WristColor) => void;
}

const WristColorPicker: React.FC<WristColorPickerProps> = ({ value, onChange }) => {
  return (
    <div className="space-y-3">
      <label className="text-sm font-semibold text-foreground">Wrist Band Color</label>
      <div className="flex flex-wrap gap-3">
        {WRIST_COLORS.map((color) => (
          <button
            key={color.value}
            type="button"
            onClick={() => onChange(color.value)}
            className={cn(
              "wrist-badge",
              value === color.value && "ring-2 ring-offset-2 ring-foreground scale-110"
            )}
            style={{ backgroundColor: color.hex, color: '#fff' }}
            title={color.label}
          >
            {color.label[0]}
          </button>
        ))}
      </div>
    </div>
  );
};

export default WristColorPicker;
