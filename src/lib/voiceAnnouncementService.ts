// Voice Announcement Service using Browser Web Speech API (Free!)
// Handles queued announcements with female voice for session warnings/endings

type AnnouncementType = 'warning' | 'ended';

interface QueuedAnnouncement {
  name: string;
  type: AnnouncementType;
  duration?: number;
  minutesRemaining?: number;
}

// Queue for batching announcements
let announcementQueue: QueuedAnnouncement[] = [];
let isProcessingQueue = false;
let queueTimeout: ReturnType<typeof setTimeout> | null = null;

// Time to wait for more announcements before processing (batch window)
const BATCH_WINDOW = 3000;

// Cache for female voice
let femaleVoice: SpeechSynthesisVoice | null = null;

/**
 * Get a female voice from available browser voices
 */
const getFemaleVoice = (): SpeechSynthesisVoice | null => {
  if (femaleVoice) return femaleVoice;
  
  const voices = window.speechSynthesis.getVoices();
  
  // Prefer English female voices
  const preferredVoices = [
    'Google UK English Female',
    'Google US English Female', 
    'Microsoft Zira',
    'Samantha',
    'Karen',
    'Moira',
    'Tessa',
    'Fiona',
    'Victoria',
    'Alex',
  ];
  
  // Try to find a preferred voice
  for (const name of preferredVoices) {
    const voice = voices.find(v => v.name.includes(name));
    if (voice) {
      femaleVoice = voice;
      return voice;
    }
  }
  
  // Fallback: find any English female voice
  const englishFemale = voices.find(v => 
    v.lang.startsWith('en') && 
    (v.name.toLowerCase().includes('female') || 
     v.name.toLowerCase().includes('woman') ||
     // Common female voice names
     /zira|samantha|karen|moira|tessa|fiona|victoria|alice|susan|linda/i.test(v.name))
  );
  
  if (englishFemale) {
    femaleVoice = englishFemale;
    return englishFemale;
  }
  
  // Last resort: any English voice
  const englishVoice = voices.find(v => v.lang.startsWith('en'));
  if (englishVoice) {
    femaleVoice = englishVoice;
    return englishVoice;
  }
  
  // Absolute fallback: first available voice
  femaleVoice = voices[0] || null;
  return femaleVoice;
};

/**
 * Initialize voices (must be called after user interaction)
 */
export const initVoices = () => {
  // Voices may load asynchronously
  if (window.speechSynthesis.getVoices().length === 0) {
    window.speechSynthesis.onvoiceschanged = () => {
      getFemaleVoice();
    };
  } else {
    getFemaleVoice();
  }
};

/**
 * Queue a voice announcement for a customer
 * Announcements are batched together if they arrive within the batch window
 */
export const queueVoiceAnnouncement = (
  name: string,
  type: AnnouncementType,
  duration?: number,
  minutesRemaining?: number
) => {
  announcementQueue.push({ name, type, duration, minutesRemaining });
  
  // Reset the batch window timer
  if (queueTimeout) {
    clearTimeout(queueTimeout);
  }
  
  // Wait for more announcements before processing
  queueTimeout = setTimeout(() => {
    processAnnouncementQueue();
  }, BATCH_WINDOW);
};

/**
 * Process all queued announcements
 */
const processAnnouncementQueue = async () => {
  if (isProcessingQueue || announcementQueue.length === 0) return;
  
  isProcessingQueue = true;
  const queue = [...announcementQueue];
  announcementQueue = [];
  
  // Group announcements by type
  const warningAnnouncements = queue.filter(a => a.type === 'warning');
  const endedAnnouncements = queue.filter(a => a.type === 'ended');
  
  try {
    // Process warning announcements
    if (warningAnnouncements.length > 0) {
      const text = buildAnnouncementText(warningAnnouncements, 'warning');
      await speakAnnouncement(text);
    }
    
    // Process ended announcements
    if (endedAnnouncements.length > 0) {
      const text = buildAnnouncementText(endedAnnouncements, 'ended');
      await speakAnnouncement(text);
    }
  } catch (error) {
    console.error('Failed to process voice announcements:', error);
  } finally {
    isProcessingQueue = false;
  }
};

/**
 * Build announcement text for multiple customers
 */
const buildAnnouncementText = (announcements: QueuedAnnouncement[], type: AnnouncementType): string => {
  const names = announcements.map(a => a.name);
  
  if (type === 'warning') {
    if (names.length === 1) {
      const a = announcements[0];
      return `Attention please! ${names[0]}'s session will end in ${a.minutesRemaining || 5} minutes. Please prepare to collect your child.`;
    } else if (names.length === 2) {
      return `Attention please! ${names[0]} and ${names[1]}'s sessions will end in 5 minutes. Please prepare to collect your children.`;
    } else {
      const lastTwo = names.slice(-2);
      const others = names.slice(0, -2);
      const nameList = [...others, `${lastTwo[0]} and ${lastTwo[1]}`].join(', ');
      return `Attention please! Sessions ending in 5 minutes for: ${nameList}. Please prepare to collect your children.`;
    }
  } else {
    if (names.length === 1) {
      return `Attention! ${names[0]}'s session has now ended. Please proceed to the exit area to collect your child. Thank you!`;
    } else if (names.length === 2) {
      return `Attention! ${names[0]} and ${names[1]}'s sessions have now ended. Please proceed to the exit area. Thank you!`;
    } else {
      const lastTwo = names.slice(-2);
      const others = names.slice(0, -2);
      const nameList = [...others, `${lastTwo[0]} and ${lastTwo[1]}`].join(', ');
      return `Attention! Sessions have ended for: ${nameList}. Please proceed to the exit area. Thank you!`;
    }
  }
};

/**
 * Speak an announcement using Web Speech API
 */
const speakAnnouncement = (text: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!('speechSynthesis' in window)) {
      console.warn('Web Speech API not supported');
      resolve();
      return;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Get female voice
    const voice = getFemaleVoice();
    if (voice) {
      utterance.voice = voice;
    }
    
    // Configure voice settings
    utterance.rate = 0.9; // Slightly slower for clarity
    utterance.pitch = 1.1; // Slightly higher pitch
    utterance.volume = 1.0; // Full volume
    
    utterance.onend = () => {
      resolve();
    };
    
    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event);
      resolve(); // Don't reject, just continue
    };

    console.log(`Speaking announcement: ${text}`);
    window.speechSynthesis.speak(utterance);
  });
};

/**
 * Test voice announcement (for demo purposes)
 */
export const testVoiceAnnouncement = async (type: 'warning' | 'ended' = 'warning') => {
  // Direct test without queue for immediate feedback
  const text = type === 'warning'
    ? "Attention please! Demo Customer's session will end in 5 minutes. Please prepare to collect your child."
    : "Attention! Demo Customer's session has now ended. Please proceed to the exit area to collect your child. Thank you!";
  
  await speakAnnouncement(text);
};
