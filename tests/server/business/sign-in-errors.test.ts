import { beforeEach, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const auth = vi.hoisted(() => ({ signInWithPassword: vi.fn() }));
vi.mock('@/server/auth/session', () => ({
  createAuthClient: async () => ({ auth }),
  loadSession: vi.fn(),
}));
vi.mock('@/server/http/rate-limit', () => ({ limit: vi.fn() }));
import { POST } from '@/app/api/auth/sign-in/route';

beforeEach(() => vi.clearAllMocks());

it.each([0, 500, 503])('reports auth service failures with status %s as unavailable', async (status) => {
  auth.signInWithPassword.mockResolvedValue({ data: { user: null }, error: { status } });
  const response = await POST(new Request('http://localhost/api/auth/sign-in', {
    method: 'POST', headers: { origin: 'http://localhost', 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'owner@example.test', password: 'test-password' }),
  }));
  expect(response.status).toBe(500);
  expect((await response.json()).error.message).toContain('unavailable');
});

it('keeps invalid credentials generic', async () => {
  auth.signInWithPassword.mockResolvedValue({ data: { user: null }, error: { status: 400 } });
  const response = await POST(new Request('http://localhost/api/auth/sign-in', {
    method: 'POST', headers: { origin: 'http://localhost', 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'owner@example.test', password: 'test-password' }),
  }));
  expect(response.status).toBe(401);
  expect((await response.json()).error.message).toBe('Invalid email or password.');
});
