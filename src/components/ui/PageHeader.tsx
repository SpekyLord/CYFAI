export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && <div className="mb-3 text-[10px] font-semibold uppercase tracking-[0.17em] text-muted">{eyebrow}</div>}
        <h1 className="text-[32px] font-light leading-tight tracking-[-0.02em] text-ink md:text-[40px]">{title}</h1>
      </div>
      {children}
    </div>
  );
}
