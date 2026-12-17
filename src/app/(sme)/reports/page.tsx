'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useSession } from '@/components/sme/session';
import * as data from '@/components/sme/data';
import { downloadPaymentReport } from '@/lib/payment-report';
import type { BudgetPlanSummaryDTO } from '@/contracts/dto';
import { DashboardBadge } from '@/components/sme/DashboardBadge';
import { btnOutline, card, PageHeader, ErrorNotice, Loading, Xlm } from '@/components/sme/evidence';

export default function ReportsPage() {
  const { org } = useSession();
  const [plans, setPlans] = useState<BudgetPlanSummaryDTO[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const orgId = org?.orgId;
  useEffect(() => {
    if (!orgId) return;
    let active = true;
    data.listPlans(orgId).then(p => { if (active) setPlans(p); }, () => { if (active) setError('Could not load payment reports.'); });
    return () => { active = false; };
  }, [orgId]);
  async function download(id: string) {
    if (!orgId) return;
    setBusy(id); setError('');
    try { downloadPaymentReport(await data.getPlan(orgId, id)); }
    catch { setError('Could not download the report. Try again.'); }
    finally { setBusy(null); }
  }
  return <div className="space-y-5">
    <PageHeader eyebrow="Financial records" title="Payment reports" />
    <p className="text-sm text-[#52625a]">Download plan approvals, expected amounts, verified recipient payouts and transaction evidence as a spreadsheet-ready CSV.</p>
    {error && <ErrorNotice message={error} />}
    {!org && <Link href="/organisation" className={btnOutline}>Create or join a workspace</Link>}
    {org && (!plans ? !error && <Loading label="Loading payment reports…" /> : <section className={`${card} p-5`}>
      {plans.length === 0 ? <p className="py-6 text-sm">No budget plans yet.</p> : <ul className="divide-y divide-[#edf0ec]">{plans.map(p => <li key={p.planId} className="flex flex-wrap items-center justify-between gap-4 py-4"><div><Link className="font-semibold text-[#174b3d] underline" href={`/plans/${p.planId}`}>{p.purpose}</Link><p className="text-xs">Version {p.version}</p></div><Xlm stroops={p.totalStroops} /><DashboardBadge state={p.dashboardState} /><button className={btnOutline} disabled={busy !== null} onClick={() => void download(p.planId)}><Download size={15} />{busy === p.planId ? 'Preparing…' : 'Download report'}</button></li>)}</ul>}
    </section>)}
  </div>;
}
