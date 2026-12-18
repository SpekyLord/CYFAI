import type { LucideIcon } from 'lucide-react';

type EmptyStateProps = { icon: LucideIcon; title: string; children?: React.ReactNode; className?: string };

/** One look for "nothing here yet": icon, a short title, an optional next step. */
export function EmptyState({ icon: Icon, title, children, className = '' }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center gap-3 px-4 py-10 text-center ${className}`.trim()}>
      <span className="grid size-11 place-items-center rounded-full bg-sunken text-muted" aria-hidden><Icon size={18} strokeWidth={1.7} /></span>
      <p className="text-sm font-medium text-ink">{title}</p>
      {children && <div className="max-w-sm text-xs leading-5 text-muted">{children}</div>}
    </div>
  );
}
