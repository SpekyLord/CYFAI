type Slot = { children: React.ReactNode; className?: string };

/** Wide tables scroll inside their own box on small screens. */
export function Table({ children, className = '' }: Slot) {
  return (
    <div className="relative overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className={`w-full border-collapse text-sm ${className}`.trim()}>{children}</table>
    </div>
  );
}

export function TableHeader({ children }: Slot) {
  return <thead className="bg-sunken">{children}</thead>;
}

export function TableRow({ children, className = '' }: Slot) {
  return <tr className={`border-t border-line first:border-t-0 ${className}`.trim()}>{children}</tr>;
}

export function TableHead({ children, className = '' }: Slot) {
  return <th scope="col" className={`px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wide text-muted ${className}`.trim()}>{children}</th>;
}

export function TableCell({ children, className = '' }: Slot) {
  return <td className={`px-4 py-3 text-ink ${className}`.trim()}>{children}</td>;
}
