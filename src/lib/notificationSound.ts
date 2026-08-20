// Web Audio API based notification sounds - BANGER VERSION 🔥
// Cross-browser compatible version with fallbacks

let audioContext: AudioContext | null = null;

// Cross-browser AudioContext support
const AudioContextClass = window.AudioContext || 
  (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

const getAudioContext = (): AudioContext | null => {
  // Check if Web Audio API is supported
  if (!AudioContextClass) {
    console.warn('Web Audio API not supported in this browser');
    return null;
  }
  
  if (!audioContext) {
    try {
      audioContext = new AudioContextClass();
    } catch (e) {
      console.warn('Failed to create AudioContext:', e);
      return null;
    }
  }
  return audioContext;
};

// Epic notification sounds
export const playNotificationSound = (type: 'warning' | 'alert' | 'success' = 'warning') => {
  try {
    const ctx = getAudioContext();
    
    // Graceful fallback if no audio context
    if (!ctx) {
      console.warn('Audio context not available, skipping notification sound');
      return;
    }
    
    const now = ctx.currentTime;
    
    // Resume audio context if suspended (browser autoplay policy)
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // Ignore resume errors - user interaction required
      });
    }

    if (type === 'warning') {
      // EPIC WARNING SOUND - Dramatic rising arpeggio with impact
      const frequencies = [261.63, 329.63, 392, 523.25, 659.25, 783.99]; // C4 to G5
      
      // Sub bass hit
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(80, now);
      subOsc.frequency.exponentialRampToValueAtTime(40, now + 0.3);
      subGain.gain.setValueAtTime(0.4, now);
      subGain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      subOsc.connect(subGain);
      subGain.connect(ctx.destination);
      subOsc.start(now);
      subOsc.stop(now + 0.5);

      // Rising arpeggio
      frequencies.forEach((freq, index) => {
        const oscillator = ctx.createOscillator();
        const noteGain = ctx.createGain();
        
        oscillator.type = index % 2 === 0 ? 'sine' : 'triangle';
        oscillator.frequency.setValueAtTime(freq, now);
        
        const startTime = now + index * 0.08;
        noteGain.gain.setValueAtTime(0, startTime);
        noteGain.gain.linearRampToValueAtTime(0.25, startTime + 0.03);
        noteGain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.4);
        
        oscillator.connect(noteGain);
        noteGain.connect(ctx.destination);
        
        oscillator.start(startTime);
        oscillator.stop(startTime + 0.5);
      });

      // Final chord stab
      const chordFreqs = [523.25, 659.25, 783.99]; // C5 E5 G5
      chordFreqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0, now + 0.5);
        gain.gain.linearRampToValueAtTime(0.15, now + 0.55);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + 0.5);
        osc.stop(now + 1.3);
      });

    } else if (type === 'alert') {
      // BANGER ALERT SOUND - Alarm siren with bass drops 🚨
      
      // Heavy bass drop
      for (let i = 0; i < 3; i++) {
        const bassOsc = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bassOsc.type = 'sawtooth';
        const dropTime = now + i * 0.4;
        bassOsc.frequency.setValueAtTime(120, dropTime);
        bassOsc.frequency.exponentialRampToValueAtTime(40, dropTime + 0.2);
        bassGain.gain.setValueAtTime(0.35, dropTime);
        bassGain.gain.exponentialRampToValueAtTime(0.01, dropTime + 0.35);
        bassOsc.connect(bassGain);
        bassGain.connect(ctx.destination);
        bassOsc.start(dropTime);
        bassOsc.stop(dropTime + 0.4);
      }

      // Siren oscillation
      const sirenOsc = ctx.createOscillator();
      const sirenGain = ctx.createGain();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      
      sirenOsc.type = 'square';
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(6, now); // 6 Hz wobble
      lfoGain.gain.setValueAtTime(300, now);
      
      lfo.connect(lfoGain);
      lfoGain.connect(sirenOsc.frequency);
      sirenOsc.frequency.setValueAtTime(800, now);
      
      sirenGain.gain.setValueAtTime(0.2, now);
      sirenGain.gain.setValueAtTime(0.2, now + 1);
      sirenGain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);
      
      sirenOsc.connect(sirenGain);
      sirenGain.connect(ctx.destination);
      
      lfo.start(now);
      sirenOsc.start(now);
      lfo.stop(now + 1.5);
      sirenOsc.stop(now + 1.5);

      // Impact hits
      const impactFreqs = [200, 150, 100];
      impactFreqs.forEach((freq, i) => {
        const impactOsc = ctx.createOscillator();
        const impactGain = ctx.createGain();
        impactOsc.type = 'sine';
        const hitTime = now + 0.1 + i * 0.5;
        impactOsc.frequency.setValueAtTime(freq, hitTime);
        impactOsc.frequency.exponentialRampToValueAtTime(30, hitTime + 0.15);
        impactGain.gain.setValueAtTime(0.4, hitTime);
        impactGain.gain.exponentialRampToValueAtTime(0.01, hitTime + 0.2);
        impactOsc.connect(impactGain);
        impactGain.connect(ctx.destination);
        impactOsc.start(hitTime);
        impactOsc.stop(hitTime + 0.25);
      });

    } else if (type === 'success') {
      // VICTORY FANFARE - Triumphant sound 🎉
      const fanfare = [
        { freq: 392, time: 0, duration: 0.15 },      // G4
        { freq: 392, time: 0.15, duration: 0.1 },    // G4
        { freq: 392, time: 0.25, duration: 0.1 },    // G4
        { freq: 311.13, time: 0.35, duration: 0.25 }, // Eb4
        { freq: 349.23, time: 0.6, duration: 0.1 },  // F4
        { freq: 392, time: 0.7, duration: 0.4 },     // G4 (held)
        { freq: 349.23, time: 0.7, duration: 0.4 },  // F4 (harmony)
        { freq: 293.66, time: 0.7, duration: 0.4 },  // D4 (harmony)
      ];

      fanfare.forEach(({ freq, time, duration }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + time);
        
        gain.gain.setValueAtTime(0, now + time);
        gain.gain.linearRampToValueAtTime(0.2, now + time + 0.02);
        gain.gain.setValueAtTime(0.18, now + time + duration * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.01, now + time + duration);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(now + time);
        osc.stop(now + time + duration + 0.1);
      });

      // Sparkle effect
      for (let i = 0; i < 5; i++) {
        const sparkle = ctx.createOscillator();
        const sparkleGain = ctx.createGain();
        sparkle.type = 'sine';
        const sparkleTime = now + 1.1 + i * 0.08;
        sparkle.frequency.setValueAtTime(2000 + i * 400, sparkleTime);
        sparkleGain.gain.setValueAtTime(0, sparkleTime);
        sparkleGain.gain.linearRampToValueAtTime(0.08, sparkleTime + 0.02);
        sparkleGain.gain.exponentialRampToValueAtTime(0.001, sparkleTime + 0.2);
        sparkle.connect(sparkleGain);
        sparkleGain.connect(ctx.destination);
        sparkle.start(sparkleTime);
        sparkle.stop(sparkleTime + 0.25);
      }
    }
  } catch (e) {
    console.warn('Could not play notification sound:', e);
  }
};

// Ensure audio context is resumed on user interaction
export const initAudioContext = () => {
  const resume = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // Ignore resume errors
      });
    }
  };
  
  // Use passive event listeners for better scroll performance on mobile
  document.addEventListener('click', resume, { once: true, passive: true });
  document.addEventListener('touchstart', resume, { once: true, passive: true });
};
