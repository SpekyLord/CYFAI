'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SessionDTO } from '@/contracts/dto';
import { ApiClientError } from '@/client/http';
import * as data from './data';

interface SessionValue {
  session: SessionDTO;
  /** The org the user works in. The MVP has one org per demo account; the first is used. */
  org: SessionDTO['orgs'][number] | null;
  selectOrg(orgId: string): void;
  refresh(): Promise<void>;
  signOut(): Promise<void>;
}

const Ctx = createContext<SessionValue | null>(null);

export function useSession(): SessionValue {
  const value = useContext(Ctx);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<SessionDTO | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await data.getMe();
      setSession(next);
      setSelectedOrgId(current => {
        let saved: string | null = null;
        try { saved = localStorage.getItem(`cyfai.workspace.${next.userId}`); } catch { /* storage unavailable */ }
        return [current, saved].find(id => next.orgs.some(o => o.orgId === id)) ?? next.orgs[0]?.orgId ?? null;
      });
      setFailed(null);
    } catch (e) {
      if (e instanceof ApiClientError && e.status === 401) router.replace('/sign-in');
      else setFailed(e instanceof ApiClientError ? e.safe.message : 'Could not load your session.');
    }
  }, [router]);

  // State is updated only after the asynchronous request settles.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void refresh(); }, [refresh]);

  const signOut = useCallback(async () => {
    try { await data.signOut(); } finally { router.replace('/sign-in'); }
  }, [router]);

  const selectOrg = useCallback((orgId: string) => {
    setSelectedOrgId(orgId);
    if (session) try { localStorage.setItem(`cyfai.workspace.${session.userId}`, orgId); } catch { /* storage unavailable */ }
  }, [session]);

  if (failed) {
    return <div role="alert" className="p-10 text-center text-sm text-[#7e2f23]">{failed} <button className="underline" onClick={() => void refresh()}>Retry</button></div>;
  }
  if (!session) return <div role="status" aria-live="polite" className="p-10 text-center text-sm text-[#6d7f75]">Loading your workspace…</div>;
  return <Ctx.Provider value={{ session, org: session.orgs.find((o) => o.orgId === selectedOrgId) ?? session.orgs[0] ?? null, selectOrg, refresh, signOut }}>{children}</Ctx.Provider>;
}
