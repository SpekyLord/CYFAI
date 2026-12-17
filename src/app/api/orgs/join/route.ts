import { createHash } from 'node:crypto';
import { requireSession } from '@/server/auth/guards';
import { getServiceClient } from '@/server/db/client';
import { asRecord, readJson } from '@/server/http/json';
import { sameOrigin } from '@/server/http/origin';
import { handle, HttpError } from '@/server/http/respond';
import { limit } from '@/server/http/rate-limit';

export const runtime = 'nodejs';
export async function POST(request: Request) {
  return handle(async () => {
    sameOrigin(request, 'json');
    const me = await requireSession();
    limit('approve', me.userId);
    const body = asRecord(await readJson(request));
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    if (!/^[A-Za-z0-9_-]{32}$/.test(code)) throw new HttpError('VALIDATION', 'Enter a valid invitation code.');
    const { data, error } = await getServiceClient().rpc('accept_organisation_invite', {
      p_actor: me.userId, p_hash: createHash('sha256').update(code).digest('hex'),
    });
    if (error) throw new HttpError('INTERNAL');
    if (!data) throw new HttpError('NOT_FOUND', 'This invitation is invalid, expired or already used.');
    return { orgId: data as string };
  });
}
