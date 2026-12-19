'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { downloadPaymentReport } from '@/lib/payment-report';
import { ArrowLeft, RefreshCw, Download } from 'lucide-react';
import type { BudgetPlanDetailDTO } from '@/contracts/dto';
import { toTrackerStep } from '@/contracts/states';
import { STATE_COPY } from '@/contracts/state-copy';
import { ApiClientError } from '@/client/http';
import { usePlanEvidence } from '@/client/controllers';
import * as data from '@/components/sme/data';
import { useSession } from '@/components/sme/session';
import { DashboardBadge } from '@/components/sme/DashboardBadge';
import { RevisePlan } from '@/components/sme/RevisePlan';
import { PaymentPanel } from '@/components/sme/PaymentPanel';
import { PlanTimeline } from '@/components/sme/PlanTimeline';
import { PlanTracker } from '@/components/sme/PlanTracker';
import { HashChip, PhpPlanning, TestnetChip, TestnetNote, VerificationBadge, Xlm, formatPht } from '@/components/sme/evidence';
import { ErrorNotice, Loading } from '@/components/ui/Notice';
import { buttonClass, cardClass, focusRing, inputClass } from '@/components/ui/classes';

function progressText(plan: BudgetPlanDetailDTO): string {
  const { approved, required } = plan.approvals;
  switch (plan.state) {
    case 'draft':
    case 'pending_approval': return STATE_COPY.planned(approved, required);
    case 'approved': return STATE_COPY.approved;
    case 'payment_pending': return STATE_COPY.paymentPending;
    case 'payment_confirmed': return STATE_COPY.paymentConfirmed(plan.payoutsVerified.verified, plan.payoutsVerified.total);
    case 'distribution_verified': return STATE_COPY.distributionVerified;
    case 'mismatch':
    case 'operator_review': return STATE_COPY.mismatch;
    case 'rejected': return 'Changes requested: an approver rejected this version.';
    case 'cancelled': return 'Cancelled: the unsigned payment expired and was verified absent from Testnet.';
    case 'superseded': return 'Superseded: a newer version of this plan exists.';
  }
}

function ApprovalsPanel({ plan, onChanged }: { plan: BudgetPlanDetailDTO; onChanged: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const canApprove = plan.allowedActions.includes('approve');
  const canReject = plan.allowedActions.includes('reject');

  async function decide(kind: 'approve' | 'reject') {
    setBusy(true);
    setError(null);
    try {
      const body = { versionId: plan.versionId, planSha256: plan.planSha256 };
      if (kind === 'approve') await data.approvePlan(plan.orgId, plan.planId, body);
      else await data.rejectPlan(plan.orgId, plan.planId, { ...body, reason: reason.trim() });
      setRejecting(false);
      setReason('');
      await onChanged();
    } catch (e) {
      if (e instanceof ApiClientError && e.safe.code === 'STALE_VERSION') setError('A newer version exists; review it first.');
      else setError(e instanceof ApiClientError ? e.safe.message : 'Could not record your decision.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={`${cardClass} p-5`} aria-labelledby="appr-heading">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="appr-heading" className="text-sm font-semibold text-ink">Approvals</h2>
        <span className="text-xs font-semibold text-ink-soft">{plan.approvals.approved} of {plan.approvals.required} approved</span>
      </div>
      {plan.previousVersion && <div className="mt-3 rounded-lg bg-sunken p-3 text-sm">
        <p className="font-semibold">Changes since version {plan.previousVersion.version}</p>
        {plan.previousVersion.purpose !== plan.purpose && <p className="mt-1">Previous purpose: {plan.previousVersion.purpose}</p>}
        {plan.previousVersion.totalStroops !== plan.totalStroops && <p className="mt-1"><Xlm stroops={plan.previousVersion.totalStroops} /> → <Xlm stroops={plan.totalStroops} /></p>}
        {plan.previousVersion.rejectionReasons.map((reason, i) => <p key={i} className="mt-1">Previous feedback: {reason}</p>)}
      </div>}
      <ul className="mt-3 divide-y divide-line">
        {plan.approvalsDetail.map((a, i) => (
          <li key={i} className="py-2.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-ink-soft">{a.approverName}{a.isViewer && <span className="ml-2 text-[10px] uppercase text-muted">you</span>}</span>
              <span className="text-xs font-semibold text-ink-soft">
                {a.decision === 'approved' ? 'Approved' : a.decision === 'rejected' ? 'Rejected' : 'Pending'}
                {a.decidedAt && <span className="ml-1.5 font-normal text-muted">{formatPht(a.decidedAt)}</span>}
              </span>
            </div>
            {a.reason && <p className="mt-1 text-xs text-muted">Reason: {a.reason}</p>}
          </li>
        ))}
      </ul>
      {(canApprove || canReject) && (
        <div className="mt-4 space-y-3">
          {!rejecting && (
            <div className="flex flex-wrap gap-2">
              {canApprove && <button type="button" className={buttonClass('primary')} disabled={busy} onClick={() => void decide('approve')}>{busy ? 'Saving…' : 'Approve this version'}</button>}
              {canReject && <button type="button" className={buttonClass('danger')} disabled={busy} onClick={() => setRejecting(true)}>Reject…</button>}
            </div>
          )}
          {rejecting && (
            <div>
              <label htmlFor="reject-reason" className="text-xs font-semibold text-ink-soft">Reason for rejecting (required)</label>
              <textarea id="reject-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className={`${inputClass} mt-1.5 h-auto py-2`} />
              <div className="mt-2 flex gap-2">
                <button type="button" className={buttonClass('danger')} disabled={busy || reason.trim().length === 0} onClick={() => void decide('reject')}>{busy ? 'Saving…' : 'Reject this version'}</button>
                <button type="button" className={buttonClass('outline')} disabled={busy} onClick={() => setRejecting(false)}>Cancel</button>
              </div>
            </div>
          )}
          <div aria-live="polite">{error && <ErrorNotice message={error} />}</div>
        </div>
      )}
    </section>
  );
}

export default function PlanDetailPage() {
  const { planId } = useParams<{ planId: string }>();
  const { org } = useSession();
  const orgId = org?.orgId ?? '';
  const ev = usePlanEvidence(orgId, planId, { auto: true });
  const { plan } = ev;

  if (!org) return <p className="text-sm">Your account is not a member of an organisation yet.</p>;

  return (
    <div className="space-y-6">
      <Link href="/plans" className={`inline-flex items-center gap-2 rounded text-xs font-medium text-muted hover:text-brand ${focusRing}`}><ArrowLeft size={14} aria-hidden /> Back to budget plans</Link>
      {ev.loading && !plan && <Loading label="Loading the plan…" />}
      {ev.error && !plan && <ErrorNotice message={ev.error.message} code={ev.error.code} />}

      {plan && (
        <>
          <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <div className="mb-2 flex items-center gap-2"><TestnetChip /><DashboardBadge state={plan.dashboardState} /></div>
              <h1 className="text-[32px] font-light leading-tight tracking-[-0.02em] text-ink md:text-[40px]">{plan.purpose}</h1>
              <p className="mt-2 text-sm text-muted">Total <Xlm stroops={plan.totalStroops} /> · version {plan.version}</p>
            </div>
            <div className="flex flex-wrap gap-2"><button type="button" className={buttonClass('outline')} onClick={() => downloadPaymentReport(plan)}><Download size={14} aria-hidden /> Download report</button>{plan.allowedActions.includes('refresh_evidence') && <button type="button" className={buttonClass('outline')} onClick={() => void ev.refreshEvidence()} disabled={ev.refreshing}>
              <RefreshCw size={14} className={ev.refreshing ? 'animate-spin' : ''} aria-hidden /> {ev.refreshing ? 'Refreshing…' : 'Refresh evidence'}
            </button>}</div>
          </header>

          <section className={`${cardClass} p-5`} aria-labelledby="progress-heading">
            <h2 id="progress-heading" className="sr-only">Progress</h2>
            <PlanTracker plan={plan} />
            <p className="mt-4 text-base font-semibold text-ink" role="status" aria-live="polite">{toTrackerStep(plan.state, plan.payment?.state ?? null).stop === 'unknown' ? STATE_COPY.outcomeUnknown : progressText(plan)}</p>
            <p className="mt-1 text-xs text-muted">A verified payout proves distribution, not that the money was well spent. Testnet — simulation, no real money.</p>
            {ev.lastRefreshedAt && <p className="mt-1 text-[11px] text-muted">Evidence last refreshed {formatPht(ev.lastRefreshedAt)}</p>}
            {ev.error && <div className="mt-3"><ErrorNotice message={ev.error.message} code={ev.error.code} /></div>}
          </section>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-6">
              <section className={`${cardClass} p-5`} aria-labelledby="facts-heading">
                <h2 id="facts-heading" className="text-sm font-semibold text-ink">Plan facts</h2>
                <dl className="mt-3 space-y-2.5 text-sm">
                  <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Plan hash</dt><dd className="mt-0.5"><HashChip value={plan.planSha256} kind="sha256" /></dd></div>
                  {plan.ledgerBlockId != null && <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">CYFAI ledger block</dt><dd className="mt-0.5 text-xs">#{plan.ledgerBlockId} (application record, not a Stellar transaction)</dd></div>}
                  <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Authorised signer</dt><dd className="mt-0.5">{plan.signer.displayName} <span className="break-all font-mono text-xs text-muted">{plan.signer.address}</span></dd></div>
                  <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Split deployment</dt><dd className="mt-0.5 break-all font-mono text-xs">{plan.deployment.id}</dd></div>
                </dl>
              </section>

              {Boolean(plan.attachments?.length) && <section className={`${cardClass} p-5`}><h2 className="font-semibold text-ink">Supporting documents</h2><ul className="mt-3 space-y-3">{plan.attachments?.map(a => <li key={a.documentId} className="text-sm"><p>{a.filename}</p><HashChip value={a.sha256} kind="sha256" /></li>)}</ul><Link href="/documents" className="mt-3 inline-block text-sm underline">Open document records</Link></section>}
              <section className={`${cardClass} overflow-hidden`} aria-labelledby="env-heading">
                <h2 id="env-heading" className="border-b border-line px-5 py-4 text-sm font-semibold text-ink">Envelopes</h2>
                <div className="relative overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <caption className="sr-only">Envelopes with expected shares and payout verification</caption>
                    <thead className="bg-sunken text-[10px] uppercase tracking-[0.13em] text-muted">
                      <tr><th scope="col" className="px-5 py-2.5">Envelope</th><th scope="col" className="px-3">Expected share</th><th scope="col" className="px-3">PHP planning</th><th scope="col" className="px-3">Payout</th></tr>
                    </thead>
                    <tbody>
                      {plan.envelopes.map((e) => (
                        <tr key={e.position} className="border-t border-line align-top">
                          <td className="px-5 py-3">
                            <div className="font-semibold text-ink-soft">{e.label}</div>
                            <div className="text-xs text-muted">{e.bps / 100}% ({e.bps} bps)</div>
                            <div className="mt-0.5 break-all font-mono text-[10px] text-muted">{e.recipientAddress}</div>
                          </td>
                          <td className="px-3 py-3"><Xlm stroops={e.expectedShareStroops} /></td>
                          <td className="px-3 py-3 text-xs"><PhpPlanning centavos={e.planningPhpCentavos} /></td>
                          <td className="px-3 py-3">
                            {e.payout ? (
                              <div className="space-y-1.5">
                                <VerificationBadge state={e.payout.state} />
                                {e.payout.state === 'verified' && <div className="text-xs font-semibold text-ok">{STATE_COPY.envelopePaidVerified(e.label)}</div>}
                                {e.payout.state === 'mismatch' && <div className="text-xs text-bad">{STATE_COPY.mismatch}</div>}
                                {e.payout.stellarTxHash && <HashChip value={e.payout.stellarTxHash} kind="stellarTxHash" explorer />}
                              </div>
                            ) : <span className="text-xs text-muted">Not started</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {plan.paymentReceipt && (
                  <div className="space-y-1.5 border-t border-line px-5 py-4 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-ink-soft">Payment transaction <VerificationBadge state={plan.paymentReceipt.state} /></div>
                    {plan.paymentReceipt.state !== 'verified' && <p className="text-muted">{STATE_COPY.confirmedNotVerified}</p>}
                    {plan.paymentReceipt.stellarTxHash && <HashChip value={plan.paymentReceipt.stellarTxHash} kind="stellarTxHash" explorer />}
                  </div>
                )}
              </section>

              <section className={`${cardClass} p-5`} aria-labelledby="tl-heading">
                <h2 id="tl-heading" className="mb-4 text-sm font-semibold text-ink">Timeline</h2>
                <PlanTimeline entries={plan.timeline} />
              </section>
            </div>

            <div className="min-w-0 space-y-6">
              <ApprovalsPanel plan={plan} onChanged={ev.reload} />
              <RevisePlan key={plan.versionId} plan={plan} onChanged={ev.reload} />
              <PaymentPanel plan={plan} onChanged={ev.reload} />
              <TestnetNote />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
