'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Check, ChevronDown, FileText, LayoutDashboard, LogOut, MoreHorizontal, ShieldCheck, WalletCards, Users, ClipboardCheck, ChartNoAxesCombined, type LucideIcon } from 'lucide-react';
import { SessionProvider, useSession } from '@/components/sme/session';
import { FixtureBanner } from '@/components/sme/evidence';
import { focusRing } from '@/components/ui/classes';

type NavItem = { href: string; label: string; short: string; icon: LucideIcon; tab: boolean };

/** Escape or a click outside closes an open menu or sheet. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) close(); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open, close]);
  return ref;
}

function TestnetPill() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/50 bg-lime/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-lime">
      <span className="size-1.5 rounded-full bg-lime" aria-hidden /> Testnet
    </span>
  );
}

function AccountMenu() {
  const { session, org, selectOrg, signOut } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const initial = session.displayName.replace(/\[[^\]]*\]/g, '').match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? '?';
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen(!open)}
        className={`inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/5 pl-1.5 pr-3 text-sm text-white transition-colors duration-150 hover:bg-white/10 ${focusRing}`}>
        <span aria-hidden className="grid size-8 place-items-center rounded-full bg-lime font-semibold text-on-lime">{initial}</span>
        <span className="hidden max-w-[180px] truncate xl:inline">{org ? `${org.name} · ${org.role}` : session.displayName}</span>
        <ChevronDown size={14} aria-hidden />
        <span className="sr-only">Account and workspace</span>
      </button>
      {open && (
        <div id="account-menu" role="menu" className="absolute right-0 top-full z-40 mt-2 w-72 rounded-2xl border border-line bg-surface p-2 text-ink shadow-xl">
          <div className="px-3 py-2">
            <div className="truncate text-sm font-medium">{session.displayName}</div>
            {org && <div className="truncate text-xs text-muted">{org.name} · <span className="uppercase tracking-wide">{org.role}</span></div>}
          </div>
          {session.orgs.length > 1 && (
            <div className="border-t border-line py-1">
              <div className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.17em] text-muted">Switch workspace</div>
              {session.orgs.map((o) => (
                <button key={o.orgId} type="button" role="menuitemradio" aria-checked={o.orgId === org?.orgId}
                  onClick={() => { selectOrg(o.orgId); setOpen(false); router.push('/plans'); }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-sunken ${focusRing}`}>
                  <span className="truncate">{o.name} · {o.role}</span>
                  {o.orgId === org?.orgId && <Check size={14} aria-hidden />}
                </button>
              ))}
            </div>
          )}
          <div className="border-t border-line pt-1">
            <button type="button" role="menuitem" onClick={() => void signOut()} className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-sunken ${focusRing}`}>
              <LogOut size={14} aria-hidden /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PhoneTabs({ items, isActive }: { items: NavItem[]; isActive: (href: string) => boolean }) {
  const [more, setMore] = useState(false);
  const ref = useDismiss(more, () => setMore(false));
  const extra = items.filter((i) => !i.tab);
  const tab = (active: boolean) => `flex flex-col items-center gap-1 py-1.5 text-[13px] ${active ? 'font-semibold text-lime' : 'text-white/80'} ${focusRing}`;
  const iconWrap = (active: boolean) => `grid h-7 w-12 place-items-center rounded-full ${active ? 'bg-lime text-on-lime' : ''}`;
  return (
    <div ref={ref} className="fixed inset-x-0 bottom-0 z-30 lg:hidden">
      {more && (
        <div id="more-sheet" className="space-y-1 rounded-t-3xl border-t border-white/10 bg-brand-deep px-3 pb-2 pt-3">
          {extra.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setMore(false)} aria-current={isActive(href) ? 'page' : undefined}
              className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 text-[15px] ${isActive(href) ? 'bg-lime text-on-lime' : 'text-white hover:bg-white/10'} ${focusRing}`}>
              <Icon size={20} strokeWidth={1.8} aria-hidden />{label}
            </Link>
          ))}
        </div>
      )}
      <nav aria-label="Workspace" className="grid grid-cols-5 border-t border-white/10 bg-brand-deep px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5">
        {items.filter((i) => i.tab).map(({ href, short, icon: Icon }) => (
          <Link key={href} href={href} aria-current={isActive(href) ? 'page' : undefined} className={tab(isActive(href))}>
            <span className={iconWrap(isActive(href))}><Icon size={19} strokeWidth={1.8} aria-hidden /></span>{short}
          </Link>
        ))}
        <button type="button" onClick={() => setMore(!more)} aria-expanded={more} aria-controls="more-sheet" className={tab(extra.some((i) => isActive(i.href)))}>
          <span className={iconWrap(extra.some((i) => isActive(i.href)))}><MoreHorizontal size={19} strokeWidth={1.8} aria-hidden /></span>More
        </button>
      </nav>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { session, org } = useSession();
  const navigation: NavItem[] = [
    { href: '/plans', label: 'Budget plans', short: 'Plans', icon: LayoutDashboard, tab: true },
    { href: '/approvals', label: 'Approvals', short: 'Approvals', icon: ClipboardCheck, tab: true },
    { href: '/organisation', label: 'Team', short: 'Team', icon: Users, tab: false },
    { href: '/documents', label: 'Documents', short: 'Docs', icon: FileText, tab: true },
    { href: '/reports', label: 'Reports', short: 'Reports', icon: ChartNoAxesCombined, tab: false },
    { href: '/wallet', label: 'Wallet', short: 'Wallet', icon: WalletCards, tab: true },
    ...(session.isOperator ? [{ href: '/operator', label: 'Operator', short: 'Operator', icon: ShieldCheck, tab: false }] : []),
  ];
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-surface focus:p-3">Skip to content</a>
      <FixtureBanner />
      <header className="bg-brand-deep bg-[radial-gradient(ellipse_60%_140%_at_30%_0%,rgb(181_238_113/0.16),transparent_70%)] px-4 py-3 md:px-8">
        <div className="mx-auto flex max-w-[1280px] items-center gap-4">
          <Link href="/plans" className={`flex shrink-0 items-center gap-2.5 rounded-full text-white ${focusRing}`}>
            <Image src="/cyfai-logo.png" alt="" width={40} height={40} priority className="size-9 object-contain brightness-0 invert" />
            <span className="text-lg font-semibold tracking-[0.06em]">CYFAI</span>
          </Link>
          <nav aria-label="Workspace" className="mx-auto hidden gap-1 rounded-full border border-white/10 bg-white/5 p-1 lg:flex">
            {navigation.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={isActive(href) ? 'page' : undefined}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm transition-colors duration-150 ${focusRing} ${isActive(href) ? 'bg-lime font-semibold text-on-lime' : 'font-medium text-white/80 hover:bg-white/10 hover:text-white'}`}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2.5 lg:ml-0">
            <TestnetPill />
            <AccountMenu />
          </div>
        </div>
      </header>
      <main key={org?.orgId ?? 'no-org'} id="main" className="mx-auto w-full max-w-[1280px] px-4 pb-28 pt-6 md:px-8 lg:pb-12">
        {children}
      </main>
      <PhoneTabs items={navigation} isActive={isActive} />
    </div>
  );
}

export default function SmeLayout({ children }: { children: React.ReactNode }) {
  return <SessionProvider><Shell>{children}</Shell></SessionProvider>;
}
