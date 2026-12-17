'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { BudgetPlanSummaryDTO } from '@/contracts/dto';
import * as data from '@/components/sme/data';
import { useSession } from '@/components/sme/session';
import { DashboardBadge } from '@/components/sme/DashboardBadge';
import { btnOutline, card, ErrorNotice, Loading, PageHeader, Xlm } from '@/components/sme/evidence';

export default function ApprovalInbox() {
  const { org } = useSession();
  const [plans, setPlans] = useState<BudgetPlanSummaryDTO[] | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'mine' | 'all'>('mine');
  const orgId = org?.orgId;
  useEffect(() => {
    if (!orgId) return;
    let active = true;
    data.listPlans(orgId).then((value) => { if (active) { setPlans(value); setError(''); } }, () => { if (active) setError('Could not load the approval inbox.'); });
    return () => { active = false; };
  }, [orgId]);
  const pending = plans?.filter((p) => p.state === 'pending_approval') ?? [];
  const mine = pending.filter((p) => p.requiresMyApproval);
  const visible = filter === 'mine' ? mine : pending;
  return <div className="space-y-5">
    <PageHeader eyebrow="Review spending" title="Approvals" />
    {!org && <Link href="/organisation" className={btnOutline}>Create or join a workspace</Link>}
    {error && <ErrorNotice message={error} />}
    {org && (!plans && !error ? <Loading label="Loading approvals…" /> : plans && <section className={`${card} p-5`}>
      <div className="flex flex-wrap gap-3"><button className={btnOutline} aria-pressed={filter === 'mine'} onClick={() => setFilter('mine')}>Needs my review ({mine.length})</button><button className={btnOutline} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All pending ({pending.length})</button></div>
      {visible.length === 0 ? <p className="py-8 text-sm text-[#52625a]">No plans awaiting {filter === 'mine' ? 'your decision' : 'approval'}.</p> : <ul className="mt-4 divide-y divide-[#edf0ec]">{visible.map((p) => <li key={p.planId} className="flex flex-wrap items-center justify-between gap-4 py-4"><div><Link href={`/plans/${p.planId}`} className="font-semibold text-[#174b3d] underline">{p.purpose}</Link><p className="mt-1 text-xs text-[#52625a]">Version {p.version} · {p.approvals.approved}/{p.approvals.required} approvals</p></div><Xlm stroops={p.totalStroops} /><DashboardBadge state={p.dashboardState} /><Link href={`/plans/${p.planId}`} className={btnOutline}>Review plan</Link></li>)}</ul>}
    </section>)}
  </div>;
}
