import { Send } from 'lucide-react';
import { useState } from 'react';

interface MessageInputProps {
  onSend: (value: string) => void;
  disabled?: boolean;
}

export function MessageInput({ onSend, disabled }: MessageInputProps) {
  const [value, setValue] = useState('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      return;
    }
    onSend(trimmed);
    setValue('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <label htmlFor="agent-message" className="sr-only">
        Type your message
      </label>
      <textarea
        id="agent-message"
        aria-label="Type your message"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        rows={2}
        disabled={disabled}
        className="min-h-[72px] flex-1 resize-none rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-sky-400 dark:focus:ring-sky-500/20 dark:disabled:bg-slate-800"
        placeholder="Describe your request for the secure agent..."
      />
      <button
        type="submit"
        disabled={disabled}
        className="inline-flex items-center justify-center gap-2 rounded-3xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-500 dark:bg-slate-200 dark:text-slate-950 dark:hover:bg-slate-100"
      >
        <Send className="h-4 w-4" />
        Send
      </button>
    </form>
  );
}
