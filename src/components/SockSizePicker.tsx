import React from 'react';
import { Button } from '@/components/ui/button';
import { Minus, Plus } from 'lucide-react';
import { SockSizes, SockSize, SOCK_SIZE_OPTIONS, createEmptySockSizes, getTotalSockCount } from '@/lib/types';

interface SockSizePickerProps {
  sizes: SockSizes;
  onChange: (sizes: SockSizes) => void;
  totalParticipants?: number;
}

const SockSizePicker: React.FC<SockSizePickerProps> = ({ sizes, onChange, totalParticipants }) => {
  const totalSelected = getTotalSockCount(sizes);

  const handleIncrement = (size: SockSize) => {
    onChange({ ...sizes, [size]: sizes[size] + 1 });
  };

  const handleDecrement = (size: SockSize) => {
    if (sizes[size] > 0) {
      onChange({ ...sizes, [size]: sizes[size] - 1 });
    }
  };

  return (
    <div className="space-y-4">
      {totalParticipants && (
        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            {totalParticipants} participant{totalParticipants > 1 ? 's' : ''} • 
            <span className={`font-medium ml-1 ${totalSelected === totalParticipants ? 'text-emerald-600' : 'text-amber-600'}`}>
              {totalSelected} socks selected
            </span>
          </p>
        </div>
      )}
      
      <div className="grid grid-cols-3 gap-3">
        {SOCK_SIZE_OPTIONS.map((size) => (
          <div 
            key={size} 
            className={`p-3 rounded-xl border-2 transition-all ${
              sizes[size] > 0 
                ? 'border-emerald-400 bg-emerald-50' 
                : 'border-border bg-background'
            }`}
          >
            <div className="text-center mb-2">
              <span className="text-sm font-bold text-foreground">{size}</span>
            </div>
            
            <div className="flex items-center justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-full"
                onClick={() => handleDecrement(size)}
                disabled={sizes[size] === 0}
              >
                <Minus className="h-3 w-3" />
              </Button>
              
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-lg ${
                sizes[size] > 0 
                  ? 'bg-emerald-500 text-white' 
                  : 'bg-muted text-muted-foreground'
              }`}>
                {sizes[size]}
              </div>
              
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-full"
                onClick={() => handleIncrement(size)}
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Quick select buttons */}
      <div className="flex justify-center gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange(createEmptySockSizes())}
          className="text-xs"
        >
          Clear All
        </Button>
      </div>
    </div>
  );
};

export default SockSizePicker;
