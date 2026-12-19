import type { LucideIcon } from 'lucide-react';
import type { StatusLook, Tone } from './status';

const TONE: Record<Tone, string> = {
  neutral: 'border-line-strong bg-sunken text-ink-soft',
  brand: 'border-lime-strong bg-lime/40 text-on-lime',
  ok: 'border-ok-line bg-ok-soft text-ok',
  warn: 'border-warn-line bg-warn-soft text-warn',
  bad: 'border-bad-line bg-bad-soft text-bad',
  info: 'border-info-line bg-info-soft text-info',
};

type BadgeProps = { tone?: Tone; icon?: LucideIcon; children: React.ReactNode; className?: string };

/** The one pill. Status pills always pass an icon so state is never shown by colour alone. */
export function Badge({ tone = 'neutral', icon: Icon, children, className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${TONE[tone]} ${className}`.trim()}>
      {Icon && <Icon size={12} aria-hidden />}
      {children}
    </span>
  );
}

export function StatusBadge({ look }: { look: StatusLook }) {
  return <Badge tone={look.tone} icon={look.Icon}>{look.text}</Badge>;
}
