import { createHash, randomBytes } from 'node:crypto';
import { requireOrgRole } from '@/server/auth/guards';
import { getServiceClient } from '@/server/db/client';
import { asRecord, readJson } from '@/server/http/json';
import { sameOrigin } from '@/server/http/origin';
import { handle, HttpError } from '@/server/http/respond';
import { limit } from '@/server/http/rate-limit';

export const runtime = 'nodejs';
export async function POST(request: Request, ctx: { params: Promise<{ orgId: string }> }) {
  return handle(async () => {
    sameOrigin(request, 'json');
    const { orgId } = await ctx.params;
    const me = await requireOrgRole(orgId, ['owner']);
    limit('approve', me.userId);
    const body = asRecord(await readJson(request));
    if (body.role !== 'approver' && body.role !== 'member') throw new HttpError('VALIDATION', 'Choose approver or member.');
    const code = randomBytes(24).toString('base64url');
    const { data, error } = await getServiceClient().rpc('create_organisation_invite', {
      p_actor: me.userId, p_org: me.orgId, p_role: body.role, p_hash: createHash('sha256').update(code).digest('hex'),
    });
    if (error) throw new HttpError('INTERNAL');
    if (!data) throw new HttpError('FORBIDDEN');
    return { code, expiresAt: data as string };
  });
}
