import type { BudgetPlanDetailDTO } from '@/contracts/dto';
import { fromStroops } from '@/lib/amount';
import { stellarExpertTxUrl } from '@/lib/explorer';

function csvCell(value: string | number | null | undefined): string {
  const text = value == null ? '' : String(value);
  const safe = /^[\s]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safe.replace(/"/g, '""') + '"';
}

const xlm = (amount: string | null | undefined) => amount == null ? '' : fromStroops(amount);
const explorer = (hash: string | null | undefined) => hash && /^[a-f0-9]{64}$/.test(hash) ? stellarExpertTxUrl(hash) : '';

/** Export the same safe evidence supplied to an authorised organisation viewer. */
export function paymentReportCsv(plan: BudgetPlanDetailDTO): string {
  const verified = plan.envelopes.reduce((total, e) =>
    e.payout?.state === 'verified' && e.payout.observedAmountStroops != null ? total + BigInt(e.payout.observedAmountStroops) : total, 0n);
  const rows: (string | number | null | undefined)[][] = [
    ['CYFAI payment evidence report', 'Stellar Testnet — simulated funds'],
    ['Plan', plan.purpose], ['Plan ID', plan.planId], ['Organisation ID', plan.orgId],
    ['Version', plan.version], ['Version SHA-256', plan.planSha256],
    ['Plan state', plan.state], ['Snapshot time (UTC)', plan.serverTime],
    ['Total planned XLM', xlm(plan.totalStroops)], ['Verified recipient XLM', xlm(verified.toString())],
    ['Verified recipients', plan.payoutsVerified.verified], ['Total recipients', plan.payoutsVerified.total],
    ['Signer', plan.signer.displayName], ['Signer address', plan.signer.address],
    ['Deployment ID', plan.deployment.id], ['Payment attempt state', plan.payment?.state ?? 'Not started'],
    ['Payment transaction status', plan.payment?.finalStatus],
    ['Original Stellar transaction hash', plan.payment?.originalTxHash],
    ['Original transaction explorer URL', explorer(plan.payment?.originalTxHash)],
    ['Payment receipt verification', plan.paymentReceipt?.state ?? 'Not started'],
    [''],
    ...(plan.previousVersion ? [
      ['Previous version', plan.previousVersion.version], ['Previous purpose', plan.previousVersion.purpose],
      ['Previous planned XLM', xlm(plan.previousVersion.totalStroops)],
      ...plan.previousVersion.rejectionReasons.map(reason => ['Previous rejection reason', reason]),
      [''],
    ] : []),
    ['Supporting document', 'SHA-256'],
    ...(plan.attachments ?? []).map(a => [a.filename, a.sha256]),
    [''],
    ['Approver', 'Decision', 'Decided at (UTC)', 'Reason'],
    ...plan.approvalsDetail.map(a => [a.approverName, a.decision, a.decidedAt, a.reason]),
    [''],
    ['Recipient envelope', 'Recipient address', 'Share (bps)', 'Expected XLM', 'Observed XLM', 'Verification status', 'Stellar transaction hash', 'Explorer URL', 'Checked at (UTC)'],
    ...plan.envelopes.map(e => [e.label, e.recipientAddress, e.bps, xlm(e.expectedShareStroops), xlm(e.payout?.observedAmountStroops), e.payout?.state ?? 'Not started', e.payout?.stellarTxHash, explorer(e.payout?.stellarTxHash), e.payout?.checkedAt]),
    [''],
    ['Version', 'SHA-256', 'Created at (UTC)', 'Superseded'],
    ...plan.versions.map(v => [v.version, v.planSha256, v.createdAt, v.superseded ? 'Yes' : 'No']),
    [''],
    ['Audit time (UTC)', 'Action', 'Role', 'Summary', 'Application audit hash', 'Stellar transaction hash'],
    ...plan.timeline.map(t => [t.at, t.kind, t.actorRole, t.summary, t.auditHash, t.stellarTxHash]),
    [''],
    ['Verified recipient amounts come from recorded payout evidence. A payment attempt or confirmation alone does not establish distribution.'],
  ];
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export function downloadPaymentReport(plan: BudgetPlanDetailDTO) {
  const url = URL.createObjectURL(new Blob([paymentReportCsv(plan)], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `cyfai-payment-${plan.planId}-v${plan.version}.csv`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
