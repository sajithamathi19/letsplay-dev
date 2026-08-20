import React, { useEffect, useState } from 'react';
import { AlertTriangle, Clock, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NotificationOverlayProps {
  type: 'warning' | 'alert';
  title: string;
  message: string;
  onClose: () => void;
}

// Bouncing Kid Character Component
const BouncingKid: React.FC<{ isWarning: boolean; bounce: boolean }> = ({ isWarning, bounce }) => (
  <div className={cn(
    "relative transition-all duration-300 ease-out",
    bounce ? "translate-y-0 scale-100" : "-translate-y-6 scale-95"
  )}>
    {/* Kid's body */}
    <svg viewBox="0 0 120 140" className="w-32 h-36">
      {/* Hair */}
      <ellipse cx="60" cy="25" rx="28" ry="20" className={cn(
        isWarning ? "fill-amber-800" : "fill-red-900"
      )} />
      <circle cx="45" cy="20" r="8" className={cn(
        isWarning ? "fill-amber-800" : "fill-red-900"
      )} />
      <circle cx="75" cy="20" r="8" className={cn(
        isWarning ? "fill-amber-800" : "fill-red-900"
      )} />
      
      {/* Face */}
      <circle cx="60" cy="40" r="25" className="fill-[#FFDAB9]" />
      
      {/* Eyes */}
      <ellipse cx="50" cy="38" rx="5" ry="6" className="fill-white" />
      <ellipse cx="70" cy="38" rx="5" ry="6" className="fill-white" />
      <circle cx="51" cy="39" r="3" className={cn(
        "transition-transform",
        isWarning ? "fill-amber-900" : "fill-red-900"
      )} />
      <circle cx="71" cy="39" r="3" className={cn(
        isWarning ? "fill-amber-900" : "fill-red-900"
      )} />
      {/* Eye sparkles */}
      <circle cx="52" cy="37" r="1" className="fill-white" />
      <circle cx="72" cy="37" r="1" className="fill-white" />
      
      {/* Eyebrows */}
      <path d={isWarning ? "M44 30 Q50 28 56 32" : "M44 28 Q50 32 56 28"} 
        className="stroke-amber-900 stroke-2 fill-none" />
      <path d={isWarning ? "M64 32 Q70 28 76 30" : "M64 28 Q70 32 76 28"} 
        className="stroke-amber-900 stroke-2 fill-none" />
      
      {/* Cheeks */}
      <circle cx="40" cy="45" r="5" className="fill-pink-300 opacity-60" />
      <circle cx="80" cy="45" r="5" className="fill-pink-300 opacity-60" />
      
      {/* Mouth */}
      {isWarning ? (
        <path d="M50 52 Q60 60 70 52" className="stroke-red-400 stroke-2 fill-none" />
      ) : (
        <ellipse cx="60" cy="54" rx="8" ry="6" className="fill-red-400" />
      )}
      
      {/* Body/Shirt */}
      <path d="M35 65 Q60 60 85 65 L90 100 Q60 105 30 100 Z" className={cn(
        isWarning ? "fill-yellow-400" : "fill-red-500"
      )} />
      
      {/* Shirt design */}
      <text x="60" y="88" textAnchor="middle" className="fill-white text-[10px] font-bold">
        {isWarning ? "⏰" : "!"}
      </text>
      
      {/* Arms */}
      <g className={cn(
        "transition-transform duration-300 origin-[35px_70px]",
        bounce ? "rotate-[-25deg]" : "rotate-[25deg]"
      )}>
        <path d="M35 70 Q15 60 10 75 Q5 85 20 90" className="fill-[#FFDAB9]" />
        <circle cx="15" cy="88" r="6" className="fill-[#FFDAB9]" />
      </g>
      <g className={cn(
        "transition-transform duration-300 origin-[85px_70px]",
        bounce ? "rotate-[25deg]" : "rotate-[-25deg]"
      )}>
        <path d="M85 70 Q105 60 110 75 Q115 85 100 90" className="fill-[#FFDAB9]" />
        <circle cx="105" cy="88" r="6" className="fill-[#FFDAB9]" />
      </g>
      
      {/* Shorts */}
      <path d="M35 98 L30 120 L50 120 L55 105 L65 105 L70 120 L90 120 L85 98 Z" className={cn(
        isWarning ? "fill-blue-500" : "fill-blue-700"
      )} />
      
      {/* Legs */}
      <rect x="35" y="118" width="15" height="18" rx="4" className="fill-[#FFDAB9]" />
      <rect x="70" y="118" width="15" height="18" rx="4" className="fill-[#FFDAB9]" />
      
      {/* Shoes */}
      <ellipse cx="42" cy="138" rx="12" ry="6" className={cn(
        isWarning ? "fill-orange-500" : "fill-red-600"
      )} />
      <ellipse cx="78" cy="138" rx="12" ry="6" className={cn(
        isWarning ? "fill-orange-500" : "fill-red-600"
      )} />
    </svg>
    
    {/* Motion lines when bouncing */}
    <div className={cn(
      "absolute -bottom-2 left-1/2 -translate-x-1/2 transition-opacity duration-200",
      bounce ? "opacity-0" : "opacity-100"
    )}>
      <div className="flex gap-2">
        {[...Array(3)].map((_, i) => (
          <div key={i} className={cn(
            "w-1 rounded-full",
            isWarning ? "bg-yellow-400" : "bg-red-400"
          )} style={{ height: `${8 + i * 4}px` }} />
        ))}
      </div>
    </div>
  </div>
);

// Trampoline Mascot Component
const TrampolineMascot: React.FC<{ isWarning: boolean; bounce: boolean }> = ({ isWarning, bounce }) => (
  <div className={cn(
    "relative transition-all duration-300 ease-out",
    bounce ? "translate-y-0" : "-translate-y-8"
  )}>
    <svg viewBox="0 0 140 120" className="w-36 h-32">
      {/* Trampoline frame */}
      <ellipse cx="70" cy="105" rx="60" ry="12" className="fill-gray-700" />
      <ellipse cx="70" cy="100" rx="55" ry="10" className={cn(
        isWarning ? "fill-yellow-400" : "fill-red-500"
      )} />
      
      {/* Bounce surface pattern */}
      <path d="M20 100 Q70 85 120 100" className="stroke-white/30 stroke-1 fill-none" />
      <path d="M25 100 Q70 90 115 100" className="stroke-white/30 stroke-1 fill-none" />
      
      {/* Legs of trampoline */}
      <rect x="25" y="105" width="6" height="15" className="fill-gray-600" />
      <rect x="109" y="105" width="6" height="15" className="fill-gray-600" />
      
      {/* Mascot face on trampoline surface */}
      <g className={cn(
        "transition-transform duration-300",
        bounce ? "scale-100" : "scale-110"
      )} style={{ transformOrigin: '70px 95px' }}>
        {/* Face circle */}
        <circle cx="70" cy="60" r="35" className={cn(
          isWarning ? "fill-yellow-300" : "fill-red-400"
        )} />
        
        {/* Inner face */}
        <circle cx="70" cy="60" r="30" className="fill-white" />
        
        {/* Eyes */}
        <g className={cn(
          "transition-transform duration-200",
          bounce ? "" : "translate-y-1"
        )}>
          <circle cx="58" cy="55" r="8" className="fill-white" />
          <circle cx="82" cy="55" r="8" className="fill-white" />
          <circle cx="58" cy="55" r="5" className={cn(
            isWarning ? "fill-amber-600" : "fill-red-600"
          )} />
          <circle cx="82" cy="55" r="5" className={cn(
            isWarning ? "fill-amber-600" : "fill-red-600"
          )} />
          <circle cx="59" cy="53" r="2" className="fill-white" />
          <circle cx="83" cy="53" r="2" className="fill-white" />
        </g>
        
        {/* Eyebrows for alert */}
        {!isWarning && (
          <>
            <path d="M50 42 L66 48" className="stroke-red-800 stroke-2 fill-none" />
            <path d="M90 42 L74 48" className="stroke-red-800 stroke-2 fill-none" />
          </>
        )}
        
        {/* Blush */}
        <ellipse cx="45" cy="65" rx="6" ry="4" className="fill-pink-300 opacity-50" />
        <ellipse cx="95" cy="65" rx="6" ry="4" className="fill-pink-300 opacity-50" />
        
        {/* Mouth */}
        {isWarning ? (
          <path d="M55 72 Q70 82 85 72" className={cn(
            "stroke-amber-600 stroke-3 fill-none"
          )} />
        ) : (
          <ellipse cx="70" cy="75" rx="12" ry="8" className="fill-red-500" />
        )}
        
        {/* Arms waving */}
        <g className={cn(
          "transition-transform duration-300 origin-[35px_60px]",
          bounce ? "rotate-[-20deg]" : "rotate-[20deg]"
        )}>
          <ellipse cx="25" cy="60" rx="12" ry="8" className={cn(
            isWarning ? "fill-yellow-300" : "fill-red-400"
          )} />
        </g>
        <g className={cn(
          "transition-transform duration-300 origin-[105px_60px]",
          bounce ? "rotate-[20deg]" : "rotate-[-20deg]"
        )}>
          <ellipse cx="115" cy="60" rx="12" ry="8" className={cn(
            isWarning ? "fill-yellow-300" : "fill-red-400"
          )} />
        </g>
      </g>
      
      {/* Spring effect lines */}
      <g className={cn(
        "transition-opacity duration-200",
        bounce ? "opacity-0" : "opacity-100"
      )}>
        <path d="M50 95 Q45 90 50 85" className={cn(
          "stroke-2 fill-none",
          isWarning ? "stroke-yellow-600" : "stroke-red-600"
        )} />
        <path d="M90 95 Q95 90 90 85" className={cn(
          "stroke-2 fill-none",
          isWarning ? "stroke-yellow-600" : "stroke-red-600"
        )} />
      </g>
    </svg>
  </div>
);

const NotificationOverlay: React.FC<NotificationOverlayProps> = ({
  type,
  title,
  message,
  onClose,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [characterBounce, setCharacterBounce] = useState(false);
  const [useKidCharacter, setUseKidCharacter] = useState(true);

  useEffect(() => {
    // Randomly choose character
    setUseKidCharacter(Math.random() > 0.5);
    
    // Trigger entrance animation with requestAnimationFrame for smoother rendering
    const entranceFrame = requestAnimationFrame(() => {
      setIsVisible(true);
    });
    
    // Character bounce animation loop - use longer interval to reduce CPU
    const bounceInterval = setInterval(() => {
      setCharacterBounce(prev => !prev);
    }, 500); // Increased from 400 to 500ms for better performance

    // Auto-dismiss after 8 seconds
    const timeout = setTimeout(() => {
      handleClose();
    }, 8000);

    return () => {
      cancelAnimationFrame(entranceFrame);
      clearInterval(bounceInterval);
      clearTimeout(timeout);
    };
  }, []);

  const handleClose = () => {
    setIsVisible(false);
    setTimeout(onClose, 300);
  };

  const isWarning = type === 'warning';

  return (
    <div 
      className={cn(
        "fixed inset-0 z-[100] flex items-center justify-center p-4 transition-all duration-300",
        isVisible ? "bg-black/50 backdrop-blur-sm" : "bg-transparent pointer-events-none"
      )}
      // Use CSS will-change for better GPU acceleration
      style={{ willChange: isVisible ? 'auto' : 'opacity, backdrop-filter' }}
    >
      <div className={cn(
        "relative w-full max-w-lg transform transition-all duration-500 ease-out",
        isVisible ? "scale-100 opacity-100 translate-y-0" : "scale-75 opacity-0 translate-y-10"
      )}>
        {/* Glow effect */}
        <div className={cn(
          "absolute inset-0 rounded-3xl blur-xl opacity-60 animate-pulse",
          isWarning ? "bg-yellow-500" : "bg-red-500"
        )} />
        
        {/* Main card */}
        <div className={cn(
          "relative rounded-3xl p-8 shadow-2xl border-4 overflow-hidden",
          isWarning 
            ? "bg-gradient-to-br from-yellow-400 via-orange-400 to-yellow-500 border-yellow-300" 
            : "bg-gradient-to-br from-red-500 via-red-600 to-red-700 border-red-400"
        )}>
          {/* Animated background pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className={cn(
              "absolute w-40 h-40 rounded-full -top-10 -left-10",
              isWarning ? "bg-orange-600" : "bg-red-800"
            )} />
            <div className={cn(
              "absolute w-32 h-32 rounded-full -bottom-8 -right-8",
              isWarning ? "bg-yellow-600" : "bg-red-800"
            )} />
          </div>

          {/* Close button */}
          <button 
            onClick={handleClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/40 transition-colors z-10"
          >
            <X className="w-6 h-6 text-white" />
          </button>

          {/* Animated character */}
          <div className="flex justify-center mb-4 relative">
            {/* Floating icon above character */}
            <div className={cn(
              "absolute -top-2 left-1/2 -translate-x-1/2 transition-all duration-300 z-10",
              characterBounce ? "scale-110 -translate-y-2" : "scale-90 translate-y-0"
            )}>
              <div className={cn(
                "p-3 rounded-full shadow-lg",
                isWarning ? "bg-white" : "bg-white"
              )}>
                {isWarning ? (
                  <Clock className={cn(
                    "w-8 h-8",
                    isWarning ? "text-orange-500" : "text-red-500"
                  )} />
                ) : (
                  <AlertTriangle className="w-8 h-8 text-red-500 animate-pulse" />
                )}
              </div>
            </div>

            {/* Character */}
            <div className="mt-12">
              {useKidCharacter ? (
                <BouncingKid isWarning={isWarning} bounce={characterBounce} />
              ) : (
                <TrampolineMascot isWarning={isWarning} bounce={characterBounce} />
              )}
            </div>
          </div>

          {/* Title with shake animation for alert */}
          <h2 className={cn(
            "text-3xl font-black text-center text-white mb-3 drop-shadow-lg",
            !isWarning && "animate-[shake_0.5s_ease-in-out_infinite]"
          )}>
            {title}
          </h2>

          {/* Message */}
          <p className="text-xl text-center text-white/90 font-semibold leading-relaxed">
            {message}
          </p>

          {/* Action indicator */}
          <div className="mt-6 flex justify-center">
            <div className={cn(
              "px-6 py-3 rounded-full font-bold text-lg shadow-inner flex items-center gap-2",
              isWarning 
                ? "bg-yellow-600/30 text-white" 
                : "bg-red-800/30 text-white animate-pulse"
            )}>
              {isWarning ? (
                <>
                  <Clock className="w-5 h-5" />
                  Time Running Out!
                </>
              ) : (
                <>
                  <AlertTriangle className="w-5 h-5" />
                  Action Required!
                </>
              )}
            </div>
          </div>

          {/* Animated particles/sparkles */}
          <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
            {[...Array(8)].map((_, i) => (
              <div
                key={i}
                className={cn(
                  "absolute w-2 h-2 rounded-full",
                  isWarning ? "bg-yellow-200" : "bg-red-200",
                  i % 2 === 0 ? "animate-ping" : "animate-pulse"
                )}
                style={{
                  left: `${10 + i * 12}%`,
                  top: `${15 + (i % 3) * 25}%`,
                  animationDelay: `${i * 0.15}s`,
                  animationDuration: '1.5s'
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationOverlay;
