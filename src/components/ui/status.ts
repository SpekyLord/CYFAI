// One place for how each state looks: tone, icon and text. Text for dashboard states comes from
// state-copy.ts; tests/client/status-copy.test.ts guards the honesty rules (icon + text, no "paid" early).

import { Archive, CheckCircle2, Clock, ShieldAlert, type LucideIcon } from 'lucide-react';
import type { DashboardState, VerificationState } from '@/contracts/states';
import { DASHBOARD_LABEL } from '@/contracts/state-copy';

export type Tone = 'neutral' | 'brand' | 'ok' | 'warn' | 'bad' | 'info';
export type StatusLook = { tone: Tone; Icon: LucideIcon; text: string };

export const DASHBOARD_STATUS: Record<DashboardState, StatusLook> = {
  planned: { tone: 'neutral', Icon: Clock, text: DASHBOARD_LABEL.planned },
  approved: { tone: 'brand', Icon: CheckCircle2, text: DASHBOARD_LABEL.approved },
  pending: { tone: 'info', Icon: Clock, text: DASHBOARD_LABEL.pending },
  verified_distribution: { tone: 'ok', Icon: CheckCircle2, text: DASHBOARD_LABEL.verified_distribution },
  needs_review: { tone: 'warn', Icon: ShieldAlert, text: DASHBOARD_LABEL.needs_review },
  closed: { tone: 'neutral', Icon: Archive, text: DASHBOARD_LABEL.closed },
};

export const VERIFICATION_STATUS: Record<VerificationState, StatusLook> = {
  not_started: { tone: 'neutral', Icon: Clock, text: 'Pending evidence' },
  awaiting_tx_final: { tone: 'neutral', Icon: Clock, text: 'Pending evidence' },
  awaiting_events: { tone: 'info', Icon: Clock, text: 'Pending evidence' },
  verified: { tone: 'ok', Icon: CheckCircle2, text: 'Verified' },
  mismatch: { tone: 'bad', Icon: ShieldAlert, text: 'Mismatch — under review' },
  operator_review: { tone: 'warn', Icon: ShieldAlert, text: 'Needs review' },
};
