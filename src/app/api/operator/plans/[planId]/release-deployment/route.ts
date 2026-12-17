import { parseUuid, requireOperator } from '@/server/auth/guards';
import { getServiceClient } from '@/server/db/client';
import { sameOrigin } from '@/server/http/origin';
import { limit } from '@/server/http/rate-limit';
import { handle, HttpError } from '@/server/http/respond';

export const runtime = 'nodejs';

export async function POST(request: Request, context: { params: Promise<{ planId: string }> }) {
  return handle(async () => {
    sameOrigin(request, 'json');
    const operator = await requireOperator();
    limit('check', operator.userId);
    const { planId } = await context.params;
    const result = await getServiceClient().rpc('release_deployment_after_plan', {
      p_operator: operator.userId, p_plan: parseUuid(planId, 'plan'),
    });
    if (result.error) throw new HttpError('INTERNAL');
    if (!result.data?.ok) {
      if (result.data?.code === 'NOT_FOUND') throw new HttpError('NOT_FOUND', 'No active reservation for this plan.');
      throw new HttpError('STATE_CONFLICT', 'Only fully verified plans can release their deployment.');
    }
    return result.data.value;
  });
}
