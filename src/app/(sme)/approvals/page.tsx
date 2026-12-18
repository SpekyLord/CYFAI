'use client';

import Link from 'next/link';
import { ClipboardCheck } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { useEffect, useState } from 'react';
import type { BudgetPlanSummaryDTO } from '@/contracts/dto';
import * as data from '@/components/sme/data';
import { useSession } from '@/components/sme/session';
import { DashboardBadge } from '@/components/sme/DashboardBadge';
import { Xlm } from '@/components/sme/evidence';
import { ErrorNotice, Loading } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { buttonClass, cardClass } from '@/components/ui/classes';

// The chosen filter is filled so it can be told apart without reading aria-pressed.
const filterButton = `${buttonClass('outline')} aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white aria-pressed:hover:bg-brand-hover`;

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
    {!org && <Link href="/organisation" className={buttonClass('outline')}>Create or join a workspace</Link>}
    {error && <ErrorNotice message={error} />}
    {org && (!plans && !error ? <Loading label="Loading approvals…" /> : plans && <section className={`${cardClass} p-5`}>
      <div className="flex flex-wrap gap-3"><button className={filterButton} aria-pressed={filter === 'mine'} onClick={() => setFilter('mine')}>Needs my review ({mine.length})</button><button className={filterButton} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All pending ({pending.length})</button></div>
      {visible.length === 0 ? <EmptyState icon={ClipboardCheck} title={`No plans awaiting ${filter === 'mine' ? 'your decision' : 'approval'}`} /> : <ul className="mt-4 divide-y divide-line">{visible.map((p) => <li key={p.planId} className="flex flex-wrap items-center justify-between gap-4 py-4"><div><Link href={`/plans/${p.planId}`} className="font-semibold text-ink-soft underline">{p.purpose}</Link><p className="mt-1 text-xs text-muted">Version {p.version} · {p.approvals.approved}/{p.approvals.required} approvals</p></div><Xlm stroops={p.totalStroops} /><DashboardBadge state={p.dashboardState} /><Link href={`/plans/${p.planId}`} className={buttonClass('outline')}>Review plan</Link></li>)}</ul>}
    </section>)}
  </div>;
}
