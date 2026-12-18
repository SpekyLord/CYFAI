import type { DashboardState } from '@/contracts/states';
import { StatusBadge } from '@/components/ui/Badge';
import { DASHBOARD_STATUS } from '@/components/ui/status';

/** Icon plus text, never colour alone. Labels come from state-copy.ts via ui/status.ts. */
export function DashboardBadge({ state }: { state: DashboardState }) {
  return <StatusBadge look={DASHBOARD_STATUS[state]} />;
}
