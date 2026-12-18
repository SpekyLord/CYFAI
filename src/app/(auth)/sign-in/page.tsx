'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { apiRequest, ApiClientError } from '@/client/http';
import * as data from '@/components/sme/data';
import { FixtureBanner, TestnetChip } from '@/components/sme/evidence';
import { ErrorNotice } from '@/components/ui/Notice';
import { buttonClass, inputClass, labelClass } from '@/components/ui/classes';

// S-11. Accounts are pre-provisioned; there is no sign-up. Errors are generic on purpose:
// never reveal whether an account exists.
function message(e: unknown): string {
  if (e instanceof ApiClientError) {
    if (e.status === 429) {
      const s = e.safe.retryAfterMs ? Math.ceil(e.safe.retryAfterMs / 1000) : null;
      return `Too many attempts. Try again${s ? ` in ${s} seconds` : ' shortly'}.`;
    }
    if (e.status === 400 || e.status === 401) return 'Email or password is incorrect.';
  }
  return 'Sign-in is unavailable right now. Try again shortly.';
}

export default function SignInPage() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (creating) {
        const result = await apiRequest<{ signedIn: boolean }>('/api/auth/sign-up', { body: { name, email, password } });
        if (!result.signedIn) {
          setNotice('Check your email to confirm your account, then sign in.');
          setCreating(false); setBusy(false); return;
        }
        router.replace('/organisation');
      } else {
        await data.signIn({ email, password });
        router.replace('/plans');
      }
    } catch (e) {
      setError(creating && e instanceof ApiClientError ? e.safe.message : message(e));
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <FixtureBanner />
      <main id="main" className="mx-auto flex min-h-[80vh] max-w-[420px] flex-col justify-center px-5 py-12">
        <div className="mb-6 flex items-center justify-between">
          <Image src="/cyfai-logo.png" alt="CYFAI" width={128} height={128} priority className="h-24 w-28 object-contain" />
          <TestnetChip />
        </div>
        <h1 className="text-[34px] font-light tracking-[-0.02em] text-ink">{creating ? 'Create your account' : 'Sign in'}</h1>
        <p className="mt-2 text-sm leading-6 text-muted">{creating ? 'Create a workspace or join your team with an invitation code.' : 'Sign in to your business workspace.'}</p>
        {notice && <p role="status" className="mt-3 text-sm text-ink-soft">{notice}</p>}
        <form onSubmit={submit} className="mt-6 space-y-5 rounded-xl border border-line bg-white p-6">
          {creating && <div><label htmlFor="name" className={labelClass}>Full name</label><input id="name" required maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={`${inputClass} mt-2`} /></div>}
          <div>
            <label htmlFor="email" className={labelClass}>Email</label>
            <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} mt-2`} />
          </div>
          <div>
            <label htmlFor="password" className={labelClass}>Password</label>
            <input id="password" type="password" autoComplete={creating ? "new-password" : "current-password"} minLength={creating ? 12 : undefined} required value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} mt-2`} />
          </div>
          <div aria-live="polite">{error && <ErrorNotice message={error} />}</div>
          <button type="submit" disabled={busy} className={`${buttonClass('primary')} w-full`}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}</button>
        </form>
        <button type="button" className="mt-4 text-sm font-semibold text-ink-soft underline" disabled={busy} onClick={() => { setCreating(!creating); setError(null); setNotice(''); }}>{creating ? 'Already have an account? Sign in' : 'New to CYFAI? Create an account'}</button>
      </main>
    </div>
  );
}
