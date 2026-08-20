import React, { useRef, useState, useEffect, useCallback } from 'react';

interface SignaturePadProps {
  value: string;
  onChange: (signature: string) => void;
}

const SignaturePad: React.FC<SignaturePadProps> = ({ value, onChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const lastValueRef = useRef<string>(value);

  // Initialize canvas with cross-browser compatible settings
  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    // Get device pixel ratio for sharp rendering on all devices
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    
    // Set canvas size accounting for device pixel ratio
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    const ctx = canvas.getContext('2d', { 
      willReadFrequently: true,
      alpha: true 
    });
    
    if (!ctx) return;
    
    // Scale context to account for device pixel ratio
    ctx.scale(dpr, dpr);
    
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    contextRef.current = ctx;

    // Load existing signature if present and unchanged
    if (lastValueRef.current && lastValueRef.current === value) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (contextRef.current) {
          contextRef.current.drawImage(img, 0, 0, rect.width, rect.height);
        }
      };
      img.onerror = () => {
        console.warn('Failed to load signature image');
      };
      img.src = lastValueRef.current;
    }
  }, [value]);

  useEffect(() => {
    initCanvas();
    
    // Handle resize for responsive canvas
    const handleResize = () => {
      // Debounce resize to prevent excessive redraws
      const timeoutId = setTimeout(initCanvas, 100);
      return () => clearTimeout(timeoutId);
    };
    
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, [initCanvas]);

  const getCoordinates = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    
    if ('touches' in e && e.touches.length > 0) {
      const touch = e.touches[0];
      return {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      };
    }
    
    if ('clientX' in e) {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
    
    return { x: 0, y: 0 };
  }, []);

  const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    // Prevent default only for touch to avoid scroll interference
    if ('touches' in e) {
      e.preventDefault();
    }
    
    const ctx = contextRef.current;
    if (!ctx) return;

    setIsDrawing(true);
    const { x, y } = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  }, [getCoordinates]);

  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    
    // Prevent default only for touch to avoid scroll interference
    if ('touches' in e) {
      e.preventDefault();
    }

    const ctx = contextRef.current;
    if (!ctx) return;

    const { x, y } = getCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }, [isDrawing, getCoordinates]);

  const stopDrawing = useCallback(() => {
    if (!isDrawing) return;
    setIsDrawing(false);
    
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        const dataUrl = canvas.toDataURL('image/png');
        lastValueRef.current = dataUrl;
        onChange(dataUrl);
      } catch (err) {
        console.warn('Failed to export canvas:', err);
      }
    }
  }, [isDrawing, onChange]);

  const clear = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = contextRef.current;
    if (!ctx || !canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width * dpr, rect.height * dpr);
    lastValueRef.current = '';
    onChange('');
  }, [onChange]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="w-full h-32 bg-muted/30 rounded-xl border-2 border-dashed border-border cursor-crosshair touch-none"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
        <p className="absolute bottom-2 left-3 text-xs text-muted-foreground pointer-events-none">
          Sign here
        </p>
      </div>
      <button
        type="button"
        onClick={clear}
        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        Clear signature
      </button>
    </div>
  );
};

export default SignaturePad;
