import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle, X, Send, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import ChatMessage, { Message } from './ChatMessage';
import { getCurrentCapacity } from '@/lib/bookingService';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

// ============================================
// HARDCODED FAQ ANSWERS
// ============================================

const FAQ_RESPONSES: Record<string, string> = {
  location: `📍 We have two branches:\n\n🏢 VR Mall, Anna Nagar\n2nd Floor (Trampoline) & 3rd Floor (VR Games)\n📞 9500963469\n\n🏢 Express Avenue, Royapettah\n3rd Floor (VR Games)\n📞 99405 77660`,
  timing: `⏰ We are open EVERY DAY!\n\n🕙 10:30 AM – 10:00 PM\n\nBoth branches have the same timings!`,
  socks: `🧦 Yes! Socks are MANDATORY for trampolining.\n\nDon't worry if you don't have them — we sell socks at the park in all sizes!`,
  age: `👶 All ages are welcome!\n\nChildren under 5 years must be accompanied by a parent or guardian at all times.`,
  booking: `📅 You can book a slot online!\n\nJust click the Book a Slot button on our homepage or I can take you there right now!\n\nType "book" to go to the booking page.`,
  waiver: `📋 Every participant needs to fill a waiver form before jumping!\n\nYou can fill it at:\n👉 ji5.co.in/waiver\n\nWe recommend filling it before you arrive to save time!`,
  birthday: `🎂 Yes! We do birthday parties!\n\nClick "Book Birthday Party" on our homepage or type "birthday" to go there now!\n\nOur team will contact you within 24 hours to confirm your booking.`,
  price: `💰 Please contact us for pricing:\n\n📞 VR Mall: 9500963469\n📞 Express Avenue: 99405 77660\n\nOr visit us in person!`,
  cancel: `❌ Need to cancel your booking?\n\nGo to ji5.co.in/booking/cancel and enter your phone number to find and cancel your booking.`,
};

// ============================================
// SYSTEM PROMPT FOR GROQ
// ============================================

const SYSTEM_PROMPT = `You are a friendly customer service chatbot for Let's Play Chennai, a trampoline and VR gaming park in Chennai, India.

You help customers with:
- Information about the park (location, timings, activities)
- Booking slots
- Waiver form information
- General questions

Key facts:
- Two branches: VR Mall Anna Nagar (Trampoline + VR) and Express Avenue Royapettah (VR only)
- Open daily 10:30 AM to 10:00 PM
- Socks are mandatory for trampolining
- Sessions: 30 mins or 60 mins
- Maximum 20 people per slot per hour
- Phone VR Mall: 9500963469
- Phone Express Avenue: 99405 77660

Keep responses SHORT, friendly and use emojis. 
If someone wants to book, tell them to type "book".
If someone wants a birthday party, tell them to type "birthday".
If someone wants to cancel, tell them to type "cancel".
Always respond in the same language the customer uses.
If they write in Tamil, respond in Tamil.`;

const ChatWidget: React.FC = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'bot',
      content: `Hi! 👋 Welcome to Let's Play Chennai!\n\nI can help you with:\n📍 Location & Timings\n🎮 Activities\n📅 Bookings\n🎂 Birthday Parties\n🧦 Socks & Rules\n❌ Cancel Booking\n\nWhat would you like to know?`,
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ============================================
  // CHECK FAQ
  // ============================================

  const checkFAQ = (text: string): string | null => {
    const lower = text.toLowerCase();
    if (lower.includes('location') || lower.includes('where') || lower.includes('address') || lower.includes('branch')) return FAQ_RESPONSES.location;
    if (lower.includes('time') || lower.includes('timing') || lower.includes('open') || lower.includes('close') || lower.includes('hours')) return FAQ_RESPONSES.timing;
    if (lower.includes('sock') || lower.includes('footwear') || lower.includes('shoes')) return FAQ_RESPONSES.socks;
    if (lower.includes('age') || lower.includes('kid') || lower.includes('child') || lower.includes('baby')) return FAQ_RESPONSES.age;
    if (lower.includes('waiver') || lower.includes('form') || lower.includes('sign')) return FAQ_RESPONSES.waiver;
    if (lower.includes('birthday') || lower.includes('party') || lower.includes('celebration')) return FAQ_RESPONSES.birthday;
    if (lower.includes('price') || lower.includes('cost') || lower.includes('fee') || lower.includes('charge') || lower.includes('how much')) return FAQ_RESPONSES.price;
    if (lower.includes('cancel')) return FAQ_RESPONSES.cancel;
    return null;
  };

  // ============================================
  // CHECK AVAILABILITY — with branch and time awareness
  // ============================================

  const checkAvailability = async (userText: string): Promise<string> => {
    try {
      const today = format(new Date(), 'yyyy-MM-dd');

      const isVRMall = userText.toLowerCase().includes('vr mall') ||
                       userText.toLowerCase().includes('anna nagar');
      const isExpressAvenue = userText.toLowerCase().includes('express') ||
                              userText.toLowerCase().includes('royapettah') ||
                              userText.toLowerCase().includes('ea');

      const timeMatch = userText.match(/(\d{1,2}):?(\d{0,2})\s*(am|pm)/i);

      if (!isVRMall && !isExpressAvenue) {
        return `Which branch would you like to check?\n\n` +
          `1️⃣ VR Mall, Anna Nagar\n` +
          `2️⃣ Express Avenue, Royapettah\n\n` +
          `Just say "VR Mall" or "Express Avenue"!`;
      }

      const branch = isVRMall ? 'vr_mall' : 'express_avenue';
      const branchLabel = isVRMall ? 'VR Mall, Anna Nagar' : 'Express Avenue, Royapettah';

      if (timeMatch) {
        let hours = parseInt(timeMatch[1]);
        const mins = parseInt(timeMatch[2] || '0');
        const period = timeMatch[3].toUpperCase();

        if (period === 'PM' && hours !== 12) hours += 12;
        if (period === 'AM' && hours === 12) hours = 0;

        const requestedMinutes = hours * 60 + mins;
        const timeStr = `${timeMatch[1]}:${timeMatch[2] || '00'} ${period}`;

        const { data } = await supabase
          .from('bookings')
          .select('activity, people_count, time, duration')
          .eq('date', today)
          .eq('branch', branch)
          .neq('status', 'cancelled');

        if (data) {
          let trampolineCount = 0;
          let vrCount = 0;

          data.forEach((b) => {
            const match = b.time?.match(/(\d+):(\d+)\s*(AM|PM)/i);
            if (!match) return;

            let bHours = parseInt(match[1]);
            const bMins = parseInt(match[2]);
            const bPeriod = match[3].toUpperCase();

            if (bPeriod === 'PM' && bHours !== 12) bHours += 12;
            if (bPeriod === 'AM' && bHours === 12) bHours = 0;

            const startMins = bHours * 60 + bMins;
            const endMins = startMins + (b.duration || 30);

            if (requestedMinutes >= startMins && requestedMinutes < endMins) {
              if (b.activity === 'trampoline') trampolineCount += b.people_count;
              if (b.activity === 'vr') vrCount += b.people_count;
            }
          });

          let response = `📊 Availability at ${branchLabel} at ${timeStr}:\n\n`;

          if (branch === 'vr_mall') {
            response += `🤸 Trampoline: ${20 - trampolineCount}/20 spots available ${trampolineCount >= 20 ? '❌ FULL' : '✅'}\n`;
            response += `🎮 VR Gaming: ${20 - vrCount}/20 spots available ${vrCount >= 20 ? '❌ FULL' : '✅'}`;
          } else {
            response += `🎮 VR Gaming: ${20 - vrCount}/20 spots available ${vrCount >= 20 ? '❌ FULL' : '✅'}`;
          }

          response += `\n\nWant to book? Type "book"!`;
          return response;
        }
      }

      // No time mentioned — show current availability
      const [trampoline, vr] = await Promise.all([
        branch === 'vr_mall'
          ? getCurrentCapacity(today, 'vr_mall', 'trampoline')
          : Promise.resolve({ remaining: 20, isFull: false, booked: 0 }),
        getCurrentCapacity(today, branch, 'vr'),
      ]);

      let response = `📊 Current availability at ${branchLabel}:\n\n`;

      if (branch === 'vr_mall') {
        response += `🤸 Trampoline: ${trampoline.remaining}/20 spots left ${trampoline.isFull ? '❌ FULL' : '✅'}\n`;
        response += `🎮 VR Gaming: ${vr.remaining}/20 spots left ${vr.isFull ? '❌ FULL' : '✅'}\n\n`;
      } else {
        response += `🎮 VR Gaming: ${vr.remaining}/20 spots left ${vr.isFull ? '❌ FULL' : '✅'}\n\n`;
      }

      response += `Want to check a specific time? Ask like "Is 5 PM available at VR Mall?"`;
      return response;

    } catch {
      return `Sorry, I couldn't fetch availability right now. Please call us!\n📞 VR Mall: 9500963469\n📞 Express Avenue: 99405 77660`;
    }
  };

  // ============================================
  // CALL GROQ API
  // ============================================

  const callGroq = async (userMessage: string): Promise<string> => {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama3-8b-8192',
        max_tokens: 300,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages.slice(-6).map(m => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.content,
          })),
          { role: 'user', content: userMessage },
        ],
      }),
    });

    const data = await response.json();
    return data.choices[0]?.message?.content || "Sorry, I couldn't understand that. Please try again!";
  };

  // ============================================
  // SEND MESSAGE
  // ============================================

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userText = input.trim();
    setInput('');

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userText,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    try {
      let botResponse = '';

      // Special commands
      if (userText.toLowerCase() === 'book') {
        setIsOpen(false);
        navigate('/booking');
        return;
      }

      if (userText.toLowerCase() === 'birthday') {
        setIsOpen(false);
        navigate('/birthday');
        return;
      }

      if (userText.toLowerCase() === 'cancel') {
        setIsOpen(false);
        navigate('/booking/cancel');
        return;
      }

      // Availability check
      if (userText.toLowerCase().includes('availab') ||
          userText.toLowerCase().includes('how many') ||
          userText.toLowerCase().includes('crowded') ||
          userText.toLowerCase().includes('busy') ||
          userText.toLowerCase().includes('full') ||
          userText.toLowerCase().includes('slot') ||
          userText.toLowerCase().includes('space')) {
        botResponse = await checkAvailability(userText);
      }
      // FAQ check
      else {
        const faqAnswer = checkFAQ(userText);
        if (faqAnswer) {
          botResponse = faqAnswer;
        } else {
          botResponse = await callGroq(userText);
        }
      }

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'bot',
        content: botResponse,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, botMessage]);

    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'bot',
        content: "Sorry, something went wrong! Please call us directly.\n📞 9500963469",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* Floating Chat Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-primary rounded-full shadow-lg hover:shadow-xl flex items-center justify-center transition-all duration-300 hover:scale-110 z-50"
      >
        {isOpen
          ? <X className="w-6 h-6 text-white" />
          : <MessageCircle className="w-6 h-6 text-white" />
        }
        {!isOpen && (
          <div className="absolute top-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-80 h-[500px] bg-card rounded-3xl shadow-2xl border border-border flex flex-col z-50 overflow-hidden">
          
          {/* Header */}
          <div className="bg-primary p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white font-black">
              LP
            </div>
            <div>
              <p className="text-white font-bold text-sm">Let's Play Assistant</p>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-400 rounded-full" />
                <p className="text-white/80 text-xs">Online</p>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4">
            {messages.map(message => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {isLoading && (
              <div className="flex justify-start mb-3">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold mr-2">
                  LP
                </div>
                <div className="bg-muted px-4 py-3 rounded-2xl rounded-bl-sm">
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Replies */}
          <div className="px-4 py-2 flex gap-2 overflow-x-auto">
            {['Location', 'Timings', 'Book', 'Availability', 'Birthday', 'Cancel'].map(q => (
              <button
                key={q}
                onClick={() => setInput(q)}
                className="flex-shrink-0 px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium hover:bg-primary/20 transition-all"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="p-4 border-t border-border flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyPress}
              placeholder="Ask me anything..."
              className="flex-1 rounded-xl"
              disabled={isLoading}
            />
            <Button
              onClick={sendMessage}
              disabled={isLoading || !input.trim()}
              className="rounded-xl px-3"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>

        </div>
      )}
    </>
  );
};

export default ChatWidget;