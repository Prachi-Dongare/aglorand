import { MessageSquare } from 'lucide-react';
import type { ChatMessage } from '../types';

interface ChatBubbleProps {
  message: ChatMessage;
}

export function ChatBubble({ message }: ChatBubbleProps) {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[90%] rounded-3xl border px-5 py-4 shadow-sm ${isUser ? 'border-slate-200 bg-slate-900 text-slate-100 dark:border-slate-600 dark:bg-slate-800' : 'border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'}`}>
        <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400">
          <MessageSquare className="h-3.5 w-3.5" />
          {isUser ? 'You' : 'Agent'}
        </div>
        <p className="whitespace-pre-line text-sm leading-7">{message.text}</p>
      </div>
    </div>
  );
}
