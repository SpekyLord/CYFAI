'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiRequest, ApiClientError } from '@/client/http';
import { listMembers } from '@/client/api/business';
import type { OrgMemberDTO } from '@/contracts/dto';
import { useSession } from '@/components/sme/session';
import { ErrorNotice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { buttonClass, cardClass, inputClass, labelClass } from '@/components/ui/classes';

export default function OrganisationPage() {
  const { session, org, refresh, selectOrg } = useSession();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [role, setRole] = useState<'approver' | 'member'>('approver');
  const [invite, setInvite] = useState<{ code: string; expiresAt: string } | null>(null);
  const [members, setMembers] = useState<OrgMemberDTO[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const orgId = org?.orgId;
  useEffect(() => {
    if (!orgId) return;
    let active = true;
    listMembers(orgId).then((value) => { if (active) setMembers(value); }, () => { if (active) setError('Could not load teammates.'); });
    return () => { active = false; };
  }, [orgId]);

  async function changeWorkspace(event: React.FormEvent, joining: boolean) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      const result = await apiRequest<{ orgId: string }>(joining ? '/api/orgs/join' : '/api/orgs', { body: joining ? { code } : { name } });
      await refresh();
      selectOrg(result.orgId);
      setName(''); setCode('');
    } catch (e) {
      setError(e instanceof ApiClientError ? e.safe.message : 'Could not update your workspace.');
    } finally { setBusy(false); }
  }

  async function makeInvite(event: React.FormEvent) {
    event.preventDefault(); if (!orgId) return;
    setBusy(true); setError(''); setNotice(''); setInvite(null);
    try {
      setInvite(await apiRequest<{ code: string; expiresAt: string }>(`/api/orgs/${orgId}/invites`, { body: { role } }));
    } catch (e) { setError(e instanceof ApiClientError ? e.safe.message : 'Could not make an invitation.'); }
    finally { setBusy(false); }
  }

  const hasApprover = members?.some((m) => m.role === 'approver') ?? false;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Workspace" title={org?.name ?? 'Set up your business'} />
      {error && <ErrorNotice message={error} />}
      {notice && <p role="status" className="text-sm text-ink-soft">{notice}</p>}
      {org && <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${cardClass} p-5`}>
          <h2 className="font-semibold text-ink-soft">Get ready for your first payment</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li>✓ Organisation created</li>
            <li>{hasApprover ? '✓ Approver added' : '○ Add an approver before creating a budget plan'}</li>
            <li>{session.binding ? '✓ Wallet connected' : <Link href="/wallet/bind" className="underline">○ Bind your Stellar wallet</Link>}</li>
            <li><Link href="/plans/new" className="underline">Review payment setup and create a budget plan</Link></li>
          </ul>
        </section>
        <section className={`${cardClass} p-5`}>
          <h2 className="font-semibold text-ink-soft">Team members</h2>
          <p className="mt-1 break-all text-xs text-muted">Organisation ID: {orgId}</p>
          {members === null ? <p className="mt-3 text-sm">Loading teammates…</p> : <ul className="mt-3 divide-y divide-line">{members.map((m) => <li key={m.userId} className="flex justify-between py-3 text-sm"><span>{m.displayName}{m.isViewer && ' (you)'}</span><span className="capitalize text-muted">{m.role}</span></li>)}</ul>}
          {org.role === 'owner' && <form onSubmit={makeInvite} className="mt-4 space-y-3 border-t border-line pt-4">
            <label className={labelClass} htmlFor="invite-role">Invite a teammate</label>
            <select id="invite-role" className={inputClass} value={role} onChange={(e) => setRole(e.target.value as typeof role)}><option value="approver">Approver — reviews spending</option><option value="member">Member — views records</option></select>
            <button className={buttonClass('primary')} disabled={busy}>Generate invitation code</button>
            {invite && <div className="rounded-lg bg-ok-soft p-3 text-sm"><p className="font-medium">Share this single-use code privately. Expires {new Date(invite.expiresAt).toLocaleDateString()}.</p><code className="mt-2 block break-all">{invite.code}</code><button type="button" className={`${buttonClass('outline')} mt-2`} onClick={async () => { try { await navigator.clipboard.writeText(invite.code); setNotice('Invitation copied.'); } catch { setNotice('Copy the code manually.'); } }}>Copy code</button></div>}
          </form>}
        </section>
      </div>}
      {!session.isOperator && <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={(event) => void changeWorkspace(event, false)} className={`${cardClass} space-y-3 p-5`}>
          <h2 className="font-semibold text-ink-soft">Create an organisation</h2>
          <label htmlFor="org-name" className={labelClass}>Business name</label>
          <input id="org-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required maxLength={160} />
          <button className={buttonClass('primary')} disabled={busy}>Create workspace</button>
        </form>
        <form onSubmit={(event) => void changeWorkspace(event, true)} className={`${cardClass} space-y-3 p-5`}>
          <h2 className="font-semibold text-ink-soft">Join an organisation</h2>
          <label htmlFor="join-code" className={labelClass}>Invitation code</label>
          <input id="join-code" className={inputClass} value={code} onChange={(e) => setCode(e.target.value)} required autoComplete="off" />
          <button className={buttonClass('primary')} disabled={busy}>Join workspace</button>
        </form>
      </div>}
    </div>
  );
}
