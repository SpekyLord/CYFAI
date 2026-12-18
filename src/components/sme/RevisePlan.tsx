'use client';

import { useState } from 'react';
import type { BudgetPlanDetailDTO } from '@/contracts/dto';
import { createPlanVersion } from '@/client/api/business';
import { ApiClientError } from '@/client/http';
import { fromStroops, toStroops } from '@/lib/amount';
import { ErrorNotice } from '@/components/ui/Notice';
import { buttonClass, cardClass, inputClass, labelClass } from '@/components/ui/classes';

export function RevisePlan({ plan, onChanged }: { plan: BudgetPlanDetailDTO; onChanged: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [purpose, setPurpose] = useState(plan.purpose);
  const [amount, setAmount] = useState(fromStroops(plan.totalStroops));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!plan.allowedActions.includes('edit_plan') || !plan.signer.userId) return null;
  async function revise(event: React.FormEvent) {
    event.preventDefault();
    if (!plan.signer.userId) return;
    setBusy(true); setError('');
    try {
      await createPlanVersion(plan.orgId, plan.planId, {
        purpose: purpose.trim(), totalStroops: toStroops(amount), signerUserId: plan.signer.userId,
        envelopes: plan.envelopes.map(e => ({ position: e.position, label: e.label, bps: e.bps, recipientAddress: e.recipientAddress, planningPhpCentavos: e.planningPhpCentavos })),
        attachmentDocumentIds: (plan.attachments ?? []).map(a => a.documentId),
      }, plan.versionId);
      setOpen(false);
      await onChanged();
    } catch (e) {
      setError(e instanceof ApiClientError && e.safe.code === 'STALE_VERSION' ? 'Another version was saved. Refresh the plan before editing.' : e instanceof Error ? e.message : 'Could not save the revision.');
    } finally { setBusy(false); }
  }
  return <section className={`${cardClass} p-5`}>
    <h2 className="font-semibold text-ink-soft">Revise plan</h2>
    <p className="mt-1 text-sm text-muted">A new version keeps the payment recipients and supporting records. Every approver must review the changes again.</p>
    {!open ? <button className={`${buttonClass('outline')} mt-3`} onClick={() => { setPurpose(plan.purpose); setAmount(fromStroops(plan.totalStroops)); setError(''); setOpen(true); }}>Edit purpose or amount</button> : <form onSubmit={revise} className="mt-4 space-y-3">
      <label className={labelClass} htmlFor="revision-purpose">Purpose</label><input id="revision-purpose" className={inputClass} value={purpose} onChange={e => setPurpose(e.target.value)} required maxLength={200} />
      <label className={labelClass} htmlFor="revision-amount">Total XLM</label><input id="revision-amount" className={inputClass} value={amount} onChange={e => setAmount(e.target.value)} required inputMode="decimal" />
      {error && <ErrorNotice message={error} />}
      <div className="flex flex-wrap gap-2"><button className={buttonClass('primary')} disabled={busy}>{busy ? 'Saving…' : 'Submit new version'}</button><button type="button" className={buttonClass('outline')} disabled={busy} onClick={() => setOpen(false)}>Cancel</button></div>
    </form>}
  </section>;
}
