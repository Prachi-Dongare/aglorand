import { Moon, SunMedium } from 'lucide-react';

interface HeaderProps {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export function Header({ theme, toggleTheme }: HeaderProps) {
  return (
    <header className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white/90 px-6 py-6 shadow-soft backdrop-blur-xl dark:border-slate-700 dark:bg-slate-950/90 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-2">
        <p className="text-sm uppercase tracking-[0.32em] text-slate-500 dark:text-slate-400">AI agent frontend</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">TrustLedger agent interface</h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
          A secure, modern chat experience for fintech workflow requests. This demo uses mock AI responses and workflow stages.
        </p>
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-500"
      >
        {theme === 'dark' ? <SunMedium className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        {theme === 'dark' ? 'Light mode' : 'Dark mode'}
      </button>
    </header>
  );
}
