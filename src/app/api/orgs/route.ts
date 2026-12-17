import { getServiceClient } from '@/server/db/client';
import { asRecord, readJson } from '@/server/http/json';
import { sameOrigin } from '@/server/http/origin';
import { requireSession } from '@/server/auth/guards';
import { limit } from '@/server/http/rate-limit';
import { handle, HttpError } from '@/server/http/respond';

export const runtime = 'nodejs';

export async function GET() {
  return handle(async () => {
    const session = await requireSession();
    limit('request', session.userId);
    return session.orgs;
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    sameOrigin(request, 'json');
    const session = await requireSession();
    limit('approve', session.userId);
    const body = asRecord(await readJson(request));
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name || name.length > 160) throw new HttpError('VALIDATION', 'Enter an organisation name of up to 160 characters.');
    const result = await getServiceClient().rpc('create_organisation', { p_actor: session.userId, p_name: name });
    if (result.error) throw new HttpError('INTERNAL');
    if (!result.data) throw new HttpError('FORBIDDEN');
    return { orgId: result.data as string };
  });
}
