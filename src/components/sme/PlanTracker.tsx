import { Check } from 'lucide-react';
import type { BudgetPlanDetailDTO } from '@/contracts/dto';
import { TRACKER_STEP_COUNT, toTrackerStep, type PlanState } from '@/contracts/states';

type Look = 'done' | 'current' | 'unknown' | 'review' | 'upcoming';

const CIRCLE: Record<Look, string> = {
  done: 'bg-brand text-white',
  current: 'border-2 border-brand bg-lime text-on-lime',
  unknown: 'border-2 border-warn bg-warn-soft text-warn',
  review: 'border-2 border-bad bg-bad-soft text-bad',
  upcoming: 'border border-line-strong text-muted',
};
const BAR: Record<Look, string> = { done: 'bg-brand', current: 'bg-lime-strong', unknown: 'bg-warn', review: 'bg-bad', upcoming: 'bg-line' };
const SR: Record<Look, string> = { done: 'complete', current: 'current step', unknown: 'outcome unknown', review: 'needs review', upcoming: 'not reached' };

/** Six steps from server state only (toTrackerStep); a closed plan is greyed out. */
export function PlanTracker({ plan }: { plan: BudgetPlanDetailDTO }) {
  const { done, stop } = toTrackerStep(plan.state, plan.payment?.state ?? null);
  const steps = [
    { label: 'Approvals', hint: `${plan.approvals.approved} of ${plan.approvals.required}` },
    { label: 'Approved', hint: 'Ready to sign' },
    { label: 'Payment pending', hint: stop === 'unknown' ? 'Outcome unknown' : plan.state === 'approved' ? 'Waiting for the signer' : 'Signed, submitted' },
    { label: stop === 'review' ? 'Needs review' : 'Transaction confirmed', hint: stop === 'review' ? 'Evidence mismatch' : 'On Stellar Testnet' },
    { label: 'Payouts verified', hint: `${plan.payoutsVerified.verified} of ${plan.payoutsVerified.total}` },
    { label: 'Distribution verified', hint: 'Verified' },
  ];
  const lookOf = (i: number): Look => {
    if (stop === 'closed') return 'upcoming';
    if (i < done) return 'done';
    if (i > done) return 'upcoming';
    return stop === 'unknown' ? 'unknown' : stop === 'review' ? 'review' : 'current';
  };
  return (
    <ol aria-label="Plan progress" className={`grid gap-4 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3 ${stop === 'closed' ? 'opacity-60' : ''}`}>
      {steps.map((s, i) => {
        const look = lookOf(i);
        const reached = look !== 'upcoming' || i === 0;
        return (
          <li key={s.label} aria-current={look === 'current' || look === 'unknown' || look === 'review' ? 'step' : undefined} className="flex flex-col gap-2.5">
            <div aria-hidden className={`h-1 rounded-full ${BAR[look]}`} />
            <div className="flex items-start gap-2.5">
              <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${CIRCLE[look]}`}>
                {look === 'done' ? <Check size={14} strokeWidth={3} /> : i + 1}
              </span>
              <div className="min-w-0">
                <div className={`text-sm font-semibold ${look === 'upcoming' ? 'text-ink-soft' : 'text-ink'}`}>{s.label}</div>
                <div className="text-xs text-muted">{reached ? s.hint : 'Not yet'}</div>
                <span className="sr-only">({SR[look]})</span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Compact six-dot tracker for list rows; the plan state alone (no attempt), so it never runs ahead. */
export function TrackerDots({ state }: { state: PlanState }) {
  const { done, stop } = toTrackerStep(state, null);
  const label = stop === 'closed' ? 'Closed' : stop === 'review' ? 'Needs review' : `${done} of ${TRACKER_STEP_COUNT} steps done`;
  return (
    <span role="img" aria-label={label} title={label} className="inline-flex items-center gap-1">
      {Array.from({ length: TRACKER_STEP_COUNT }, (_, i) => (
        <span key={i} className={`size-1.5 rounded-full ${stop === 'closed' ? 'bg-line-strong' : i < done ? 'bg-brand' : stop === 'review' && i === done ? 'bg-bad' : 'bg-line-strong'}`} />
      ))}
    </span>
  );
}
