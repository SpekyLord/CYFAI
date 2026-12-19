'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { apiRequest, ApiClientError } from '@/client/http';
import * as data from '@/components/sme/data';
import { FixtureBanner, TestnetChip } from '@/components/sme/evidence';
import { ErrorNotice } from '@/components/ui/Notice';
import { buttonClass, focusRingOnDark, inputClass } from '@/components/ui/classes';

const labelOnDark = 'block text-xs font-semibold text-white/85';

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
    <div className="flex min-h-screen flex-col bg-brand-deep bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgb(181_238_113/0.18),transparent_70%)] text-white">
      <FixtureBanner />
      <main id="main" className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-5 py-12">
        <div className="mb-8 flex items-center justify-between">
          <span className="flex items-center gap-2.5">
            <Image src="/cyfai-logo.png" alt="" width={48} height={48} priority className="size-10 object-contain brightness-0 invert" />
            <span className="text-xl font-semibold tracking-[0.06em]">CYFAI</span>
          </span>
          <TestnetChip onDark />
        </div>
        <h1 className="text-[34px] font-light tracking-[-0.02em]">{creating ? 'Create your account' : 'Sign in'}</h1>
        <p className="mt-2 text-sm leading-6 text-white/70">{creating ? 'Create a workspace or join your team with an invitation code.' : 'Sign in to your business workspace.'}</p>
        {notice && <p role="status" className="mt-3 text-sm text-lime">{notice}</p>}
        <form onSubmit={submit} className="mt-6 space-y-5 rounded-2xl border border-white/15 bg-white/[0.07] p-6 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.5)] backdrop-blur-md">
          {creating && <div><label htmlFor="name" className={labelOnDark}>Full name</label><input id="name" required maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={`${inputClass} mt-2`} /></div>}
          <div>
            <label htmlFor="email" className={labelOnDark}>Email</label>
            <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} mt-2`} />
          </div>
          <div>
            <label htmlFor="password" className={labelOnDark}>Password</label>
            <input id="password" type="password" autoComplete={creating ? "new-password" : "current-password"} minLength={creating ? 12 : undefined} required value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputClass} mt-2`} />
          </div>
          <div aria-live="polite">{error && <ErrorNotice message={error} />}</div>
          <button type="submit" disabled={busy} className={`${buttonClass('lime', 'lg')} w-full`}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}</button>
        </form>
        <button type="button" className={`mt-5 self-start rounded text-sm font-semibold text-white/80 underline underline-offset-2 transition-colors duration-150 hover:text-white ${focusRingOnDark}`} disabled={busy} onClick={() => { setCreating(!creating); setError(null); setNotice(''); }}>{creating ? 'Already have an account? Sign in' : 'New to CYFAI? Create an account'}</button>
      </main>
    </div>
  );
}
