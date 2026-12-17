import { createAuthClient, ensureProfile } from '@/server/auth/session';
import { asRecord, readJson } from '@/server/http/json';
import { sameOrigin } from '@/server/http/origin';
import { limit } from '@/server/http/rate-limit';
import { handle, HttpError } from '@/server/http/respond';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  return handle(async () => {
    sameOrigin(request, 'json');
    const body = asRecord(await readJson(request));
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !name || name.length > 120 || password.length < 12 || password.length > 128) {
      throw new HttpError('VALIDATION', 'Enter a valid email, name and a password with at least 12 characters.');
    }
    limit('signIn', `signup:${email}`);
    const supabase = await createAuthClient();
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: name } } });
    if (error) {
      if (error.status === 0 || (error.status ?? 0) >= 500) throw new HttpError('INTERNAL', 'Account creation is temporarily unavailable.');
      throw new HttpError('VALIDATION', 'Could not create the account. Check your details or sign in to an existing account.');
    }
    if (data.session && data.user) await ensureProfile(data.user.id, name);
    return { signedIn: Boolean(data.session) };
  });
}
