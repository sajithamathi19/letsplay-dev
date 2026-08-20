import React from 'react';

// This defines what a message object looks like
export interface Message {
  id: string;           // unique ID for each message
  role: 'user' | 'bot'; // who sent it — customer or bot
  content: string;      // the actual text
  timestamp: Date;      // when it was sent
}

interface ChatMessageProps {
  message: Message;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    // If user message → align right, If bot message → align left
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
      
      {/* Bot avatar — only shows for bot messages */}
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0">
          LP
        </div>
      )}

      {/* Message bubble */}
      <div
        className={`max-w-[75%] px-4 py-2 rounded-2xl text-sm ${
          isUser
            ? 'bg-primary text-white rounded-br-sm'   // user = orange bubble right
            : 'bg-muted text-foreground rounded-bl-sm' // bot = grey bubble left
        }`}
      >
        {/* Message text — whitespace-pre-wrap preserves line breaks */}
        <p className="whitespace-pre-wrap">{message.content}</p>
        
        {/* Timestamp */}
        <p className={`text-xs mt-1 ${isUser ? 'text-white/70' : 'text-muted-foreground'}`}>
          {message.timestamp.toLocaleTimeString('en-IN', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </p>
      </div>

      {/* User avatar — only shows for user messages */}
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-white text-xs font-bold ml-2 flex-shrink-0">
          You
        </div>
      )}

    </div>
  );
};

export default ChatMessage;