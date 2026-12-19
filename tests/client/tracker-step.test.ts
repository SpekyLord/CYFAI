import { describe, expect, it } from 'vitest';
import { PAYMENT_ATTEMPT_STATES, PLAN_STATES, TRACKER_STEP_COUNT, toTrackerStep, type PaymentAttemptState } from '@/contracts/states';

// Guards the honesty rules of the 6-step plan tracker:
// Approvals · Approved · Payment pending · Transaction confirmed · Payouts verified · Distribution verified.
const ATTEMPTS: (PaymentAttemptState | null)[] = [null, ...PAYMENT_ATTEMPT_STATES];
const every = PLAN_STATES.flatMap((plan) => ATTEMPTS.map((attempt) => ({ plan, attempt, pos: toTrackerStep(plan, attempt) })));

describe('toTrackerStep', () => {
  it('stays within the six steps', () => {
    for (const { pos } of every) {
      expect(pos.done).toBeGreaterThanOrEqual(0);
      expect(pos.done).toBeLessThanOrEqual(TRACKER_STEP_COUNT);
    }
  });

  it('marks distribution verified only for a distribution_verified plan', () => {
    for (const { plan, pos } of every) expect(pos.done === TRACKER_STEP_COUNT).toBe(plan === 'distribution_verified');
  });

  it('marks the transaction confirmed only once the plan says payment_confirmed or later', () => {
    for (const { plan, pos } of every) {
      if (pos.done >= 4) expect(['payment_confirmed', 'distribution_verified']).toContain(plan);
    }
  });

  it('stops at payment pending when the outcome is unknown', () => {
    expect(toTrackerStep('payment_pending', 'unknown')).toEqual({ done: 2, stop: 'unknown' });
    expect(toTrackerStep('approved', 'unknown')).toEqual({ done: 2, stop: 'unknown' });
  });

  it('flags review without claiming a confirmed transaction', () => {
    for (const plan of ['mismatch', 'operator_review'] as const) expect(toTrackerStep(plan, null)).toEqual({ done: 3, stop: 'review' });
  });

  it('greys out closed plans', () => {
    for (const plan of ['rejected', 'superseded', 'cancelled'] as const) expect(toTrackerStep(plan, 'success')).toEqual({ done: 0, stop: 'closed' });
  });

  it('follows the happy path', () => {
    expect(toTrackerStep('pending_approval', null)).toEqual({ done: 0, stop: null });
    expect(toTrackerStep('approved', null)).toEqual({ done: 2, stop: null });
    expect(toTrackerStep('payment_pending', 'submitted')).toEqual({ done: 2, stop: null });
    expect(toTrackerStep('payment_confirmed', 'success')).toEqual({ done: 4, stop: null });
    expect(toTrackerStep('distribution_verified', 'success')).toEqual({ done: 6, stop: null });
  });
});
