import { AlertTriangle } from 'lucide-react';

export function ErrorNotice({ message, code }: { message: string; code?: string }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-bad-line bg-bad-soft px-3.5 py-3 text-xs leading-5 text-bad">
      <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden />
      <span>{message}{code && <span className="ml-1 font-mono text-[10px] opacity-70">({code})</span>}</span>
    </div>
  );
}

/** Skeleton bars; the label is read by screen readers. Pulse stops under reduced motion (globals.css). */
export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3 py-6">
      <span className="sr-only">{label}</span>
      {['w-2/3', 'w-full', 'w-5/6'].map((w) => <div key={w} aria-hidden className={`h-4 animate-pulse rounded-full bg-sunken ${w}`} />)}
    </div>
  );
}
