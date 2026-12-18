'use client';

// S-21 evidence display components. Used on every SME screen so wording stays consistent.
// Hash kinds are never mixed: Stellar tx (explorer-checkable), SHA-256 (files, plans), CYFAI audit hash (not Stellar).

import { useState } from 'react';
import { Copy, ExternalLink, Check, FlaskConical } from 'lucide-react';
import type { VerificationState } from '@/contracts/states';
import { EXPLORER_LABEL, HASH_LABELS } from '@/contracts/state-copy';
import { stellarExpertTxUrl } from '@/lib/explorer';
import { fromStroops } from '@/lib/amount';
import { getControllerMode } from '@/client/controllers';
import { buttonClass, cardClass, cardLimeClass, focusRing, inputClass, labelClass } from '@/components/ui/classes';
import { StatusBadge } from '@/components/ui/Badge';
import { VERIFICATION_STATUS } from '@/components/ui/status';

// Old names kept so pages move onto src/components/ui in step 4 without a big-bang rename.
export { focusRing };
export { PageHeader } from '@/components/ui/PageHeader';
export { ErrorNotice, Loading } from '@/components/ui/Notice';
export const card = cardClass;
export const panel = cardClass;
export const panelLime = cardLimeClass;
export const btnPrimary = buttonClass('primary');
export const btnPill = buttonClass('primary');
export const btnPillOutline = buttonClass('outline');
export const btnOutline = buttonClass('outline');
export const btnDanger = buttonClass('danger');
export const inputCls = inputClass;
export const labelCls = labelClass;

export function FixtureBanner() {
  if (getControllerMode() !== 'fixture') return null;
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-warn px-4 py-2 text-center text-xs font-semibold text-white">
      <FlaskConical size={14} aria-hidden /> FIXTURE DATA — not Testnet
    </div>
  );
}

export function TestnetChip() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-ok-line bg-ok-soft px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ok">
      <span className="size-1.5 rounded-full bg-ok" aria-hidden /> Testnet
    </span>
  );
}

export function TestnetNote() {
  return (
    <p className="text-[11px] leading-5 text-muted">
      Testnet — simulation, no real money. A verified payout proves distribution, not that the money was well spent.
    </p>
  );
}

// ---------- amounts ----------
export function Xlm({ stroops }: { stroops: string }) {
  let text = '—';
  try { text = fromStroops(stroops); } catch { /* keep placeholder */ }
  return <span className="font-mono tabular-nums">{text} <span className="text-muted">XLM</span></span>;
}

/** PHP planning figure: integer centavos in, pesos out, never converted from or to XLM. */
export function PhpPlanning({ centavos }: { centavos: string | null }) {
  if (!centavos) return <span className="text-muted">—</span>;
  const n = BigInt(centavos);
  const pesos = `${n / BigInt(100)}.${(n % BigInt(100)).toString().padStart(2, '0')}`;
  return (
    <span>
      <span className="font-mono tabular-nums">PHP {Number(pesos).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
      <span className="block text-[10px] text-muted">planning figure (PHP), not a crypto amount</span>
    </span>
  );
}

// ---------- hash ----------
export type HashKind = keyof typeof HASH_LABELS;

export function abbreviate(value: string, head = 8, tail = 6) {
  return value.length <= head + tail + 1 ? value : `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function HashChip({ value, kind, explorer = false }: { value: string; kind: HashKind; explorer?: boolean }) {
  const [copied, setCopied] = useState(false);
  const label = kind === 'auditHash' ? 'CYFAI audit hash (not a Stellar transaction)' : HASH_LABELS[kind];
  let href: string | null = null;
  if (explorer && kind === 'stellarTxHash') {
    try { href = stellarExpertTxUrl(value); } catch { href = null; }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard unavailable */ }
  };
  return (
    <span className="relative inline-flex max-w-full flex-wrap items-center gap-1.5 text-xs">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">{label}</span>
      <span className="font-mono text-ink-soft" title={value}>
        <span aria-hidden>{abbreviate(value)}</span>
        <span className="sr-only">{value}</span>
      </span>
      <button type="button" onClick={copy} aria-label={`Copy ${label}`} className={`rounded p-1 text-muted transition-colors duration-150 hover:bg-sunken ${focusRing}`}>
        {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
      </button>
      <span role="status" aria-live="polite" className="sr-only">{copied ? 'Copied' : ''}</span>
      {href && (
        <a href={href} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1 rounded text-brand underline underline-offset-2 ${focusRing}`}>
          {EXPLORER_LABEL} <ExternalLink size={11} aria-hidden />
        </a>
      )}
    </span>
  );
}

export function VerificationBadge({ state }: { state: VerificationState }) {
  return <StatusBadge look={VERIFICATION_STATUS[state]} />;
}

export function formatPht(iso: string | null | undefined) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${d.toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' })} PHT`;
}
