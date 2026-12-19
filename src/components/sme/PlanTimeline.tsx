import type { TimelineEntryDTO } from '@/contracts/dto';
import { Clock } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { HashChip, formatPht } from './evidence';

/** Replaces the inherited government AuditTimeline. Each hash keeps its own kind label. */
export function PlanTimeline({ entries }: { entries: TimelineEntryDTO[] }) {
  if (entries.length === 0) return <EmptyState icon={Clock} title="No recorded events yet" />;
  return (
    <ol className="space-y-4">
      {entries.map((e, i) => (
        <li key={`${e.at}-${i}`} className="border-l-2 border-line-strong pl-4">
          <div className="text-[11px] text-muted">{formatPht(e.at)} · {e.actorRole}</div>
          <div className="mt-0.5 text-sm font-medium text-ink-soft">{e.summary}</div>
          <div className="mt-1.5 space-y-1">
            {e.stellarTxHash && <div><HashChip value={e.stellarTxHash} kind="stellarTxHash" explorer /></div>}
            {e.sha256 && <div><HashChip value={e.sha256} kind="sha256" /></div>}
            {e.auditHash && <div><HashChip value={e.auditHash} kind="auditHash" /></div>}
            {e.ledgerBlockId != null && <div className="text-[11px] text-muted">CYFAI ledger block #{e.ledgerBlockId} (application record, not a Stellar transaction)</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
