import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, FileCheck2, PenLine, ShieldCheck, Users, XCircle, type LucideIcon } from 'lucide-react';
import { FixtureBanner, TestnetChip } from '@/components/sme/evidence';
import { StatusBadge } from '@/components/ui/Badge';
import { VERIFICATION_STATUS } from '@/components/ui/status';
import { buttonClass, focusRingOnDark } from '@/components/ui/classes';

// SME landing (PRD G-10, SHOULD). No figures: the example card shows only the fixed MVP shares, labelled as an example.
const ENVELOPES = [
  { label: 'Operations', share: 50 },
  { label: 'Payroll', share: 30 },
  { label: 'Supplies', share: 20 },
];

const STEPS: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: FileCheck2, title: 'Record the budget plan', body: 'The owner writes down purpose, total and envelopes. CYFAI stores a SHA-256 fingerprint of that exact version.' },
  { icon: Users, title: 'Every approver says yes', body: 'Each designated approver approves the same version. Payment stays locked until all of them have.' },
  { icon: PenLine, title: 'Sign one payment', body: 'The authorised signer signs in their own Freighter wallet. Paiflow receives it and splits it into the envelopes.' },
  { icon: ShieldCheck, title: 'Check every payout', body: 'CYFAI checks the Stellar transaction and each envelope payout before anything is marked verified.' },
];

const PROVES = [
  'Who approved which version of the plan, and when.',
  'That the signed payment happened, with its Stellar transaction hash.',
  'That each envelope received its share, checked payout by payout.',
  'That a file is byte-identical to the one recorded.',
];

const DOES_NOT_PROVE = [
  'That the money was well spent. A payout proves distribution, not good spending.',
  'Why a file changed. A mismatch says it differs from what was recorded; this alone does not prove tampering.',
  'Anything with real money yet. This runs on Stellar Testnet, a simulation.',
];

const darkLink = `inline-flex h-12 items-center gap-2 rounded-full border border-white/25 px-6 text-sm font-medium text-white transition-colors duration-150 hover:bg-white/10 ${focusRingOnDark}`;

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <FixtureBanner />

      <section className="bg-brand-deep bg-[radial-gradient(ellipse_60%_80%_at_25%_0%,rgb(181_238_113/0.18),transparent_70%)] text-white">
        <div className="mx-auto max-w-[1180px] px-5 pb-20 pt-6 md:px-8">
          <header className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2.5">
              <Image src="/cyfai-logo.png" alt="" width={40} height={40} priority className="size-9 object-contain brightness-0 invert" />
              <span className="text-lg font-semibold tracking-[0.06em]">CYFAI</span>
            </span>
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex"><TestnetChip onDark /></span>
              <Link href="/sign-in" className={buttonClass('lime', 'sm')}>Sign in</Link>
            </div>
          </header>

          <main id="main" className="mt-16 grid items-center gap-12 lg:mt-24 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-lime">For small and medium businesses</p>
              <h1 className="mt-5 text-[40px] font-light leading-[1.08] tracking-[-0.03em] md:text-[56px]">
                Paiflow moves the money. CYFAI proves what was approved and what was paid.
              </h1>
              <p className="mt-6 max-w-[540px] text-base leading-7 text-white/75">
                Record a budget, collect every approver&apos;s yes, sign one payment in your own wallet, and see each envelope&apos;s payout checked on Stellar. CYFAI never holds your funds or your keys.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/sign-in" className={buttonClass('lime', 'lg')}>Sign in to your workspace <ArrowRight size={16} aria-hidden /></Link>
                <a href="#how" className={darkLink}>How it works</a>
              </div>
            </div>

            <ExampleCard />
          </main>
        </div>
      </section>

      <section id="how" aria-labelledby="how-heading" className="mx-auto max-w-[1180px] scroll-mt-6 px-5 py-20 md:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">How it works</p>
        <h2 id="how-heading" className="mt-3 max-w-[640px] text-[32px] font-light leading-tight tracking-[-0.02em] md:text-[40px]">From a plan in a chat to payouts you can show anyone.</h2>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="rounded-2xl border border-line bg-surface p-6">
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-full bg-sunken text-brand" aria-hidden><Icon size={18} strokeWidth={1.7} /></span>
                <span className="font-mono text-xs text-muted">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-[17px] font-medium">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="proof-heading" className="mx-auto max-w-[1180px] px-5 pb-20 md:px-8">
        <h2 id="proof-heading" className="text-[32px] font-light leading-tight tracking-[-0.02em] md:text-[40px]">What CYFAI proves, and what it does not.</h2>
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <ProofList title="CYFAI proves" icon={CheckCircle2} tone="text-ok" items={PROVES} />
          <ProofList title="CYFAI does not prove" icon={XCircle} tone="text-warn" items={DOES_NOT_PROVE} />
        </div>
      </section>

      <section className="bg-brand-deep text-white">
        <div className="mx-auto flex max-w-[1180px] flex-col items-start justify-between gap-6 px-5 py-14 md:flex-row md:items-center md:px-8">
          <div>
            <h2 className="text-[28px] font-light tracking-[-0.02em]">Already have a workspace?</h2>
            <p className="mt-2 text-sm text-white/70">Sign in to see your budget plans, approvals and verified payouts.</p>
          </div>
          <Link href="/sign-in" className={buttonClass('lime', 'lg')}>Sign in <ArrowRight size={16} aria-hidden /></Link>
        </div>
        <p className="mx-auto max-w-[1180px] border-t border-white/10 px-5 py-6 text-xs text-white/60 md:px-8">
          Testnet — simulation, no real money. Stellar assets and Stellar wallets only.
        </p>
      </section>
    </div>
  );
}

function ExampleCard() {
  return (
    <figure className="rounded-3xl border border-white/15 bg-white/[0.07] p-6 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.5)] backdrop-blur-md md:p-8">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-[0.12em] text-white/70">Example · Testnet</span>
        <TestnetChip onDark />
      </div>
      <p className="mt-5 text-xl font-medium">October operating budget</p>
      <p className="mt-1 text-sm text-white/65">One payment, split into three envelopes.</p>
      <ul className="mt-6 space-y-3">
        {ENVELOPES.map((e) => (
          <li key={e.label} className="rounded-2xl bg-surface p-4 text-ink">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">{e.label} <span className="font-mono text-xs text-muted">{e.share}%</span></span>
              <StatusBadge look={VERIFICATION_STATUS.verified} />
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden>
              <div className="h-full rounded-full bg-lime-strong" style={{ width: `${e.share}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <figcaption className="mt-5 text-xs leading-5 text-white/65">Illustration only. Each payout is marked verified only after it is checked against its Stellar transaction.</figcaption>
    </figure>
  );
}

function ProofList({ title, icon: Icon, tone, items }: { title: string; icon: LucideIcon; tone: string; items: string[] }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 md:p-8">
      <h3 className="text-lg font-medium">{title}</h3>
      <ul className="mt-5 space-y-4">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-6 text-ink-soft">
            <Icon size={18} className={`mt-0.5 shrink-0 ${tone}`} aria-hidden />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
