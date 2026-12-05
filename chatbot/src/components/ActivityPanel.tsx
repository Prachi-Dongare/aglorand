import { CheckCircle2, Loader2 } from 'lucide-react';
import type { ActivityStep } from '../types';

interface ActivityPanelProps {
  steps: ActivityStep[];
  currentIndex: number;
}

export function ActivityPanel({ steps, currentIndex }: ActivityPanelProps) {
  return (
    <div className="divide-y divide-slate-200 overflow-hidden rounded-3xl border border-slate-200 bg-white/90 shadow-sm dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-950/90">
      {steps.map((step, index) => {
        const isCurrent = index === currentIndex;
        const isCompleted = step.active && index < currentIndex;
        return (
          <div
            key={step.label}
            className={`flex items-start gap-4 px-5 py-4 ${index !== steps.length - 1 ? 'border-b border-slate-200 dark:border-slate-700' : ''}`}
          >
            <div className="mt-1 flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              {isCurrent ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className={`h-5 w-5 ${isCompleted ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500'}`} />}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{step.label}</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {isCompleted
                  ? 'Completed successfully'
                  : isCurrent
                  ? 'In progress'
                  : 'Pending next step'}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
