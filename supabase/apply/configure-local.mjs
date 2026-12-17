import { existsSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

// Pipe `supabase status -o env` here. Keys stay in the ignored .env.local file.
function parseEnv(text) {
  return Object.fromEntries(text.split(/\r?\n/).flatMap((line) => {
    const match = /^([A-Z][A-Z0-9_]*)=(.*)$/.exec(line.trim());
    return match ? [[match[1], match[2].replace(/^"(.*)"$/, '$1')]] : [];
  }));
}
const status = parseEnv(readFileSync(0, 'utf8'));
const api = status.API_URL;
const anon = status.ANON_KEY ?? status.PUBLISHABLE_KEY;
const service = status.SERVICE_ROLE_KEY ?? status.SECRET_KEY;
const db = status.DB_URL;
if (!api || !anon || !service || !db || new URL(api).hostname !== '127.0.0.1' || new URL(api).port !== '55321' || new URL(db).port !== '55322') {
  throw new Error('Expected the running CYFAI local Supabase status on ports 55321 and 55322.');
}
const path = '.env.local';
const previous = existsSync(path) ? parseEnv(readFileSync(path, 'utf8')) : {};
const alreadyLocal = previous.NEXT_PUBLIC_SUPABASE_URL === api;
if (existsSync(path) && !alreadyLocal && !existsSync('.env.local.hosted-backup')) {
  copyFileSync(path, '.env.local.hosted-backup');
}
const env = {
  NEXT_PUBLIC_SUPABASE_URL: api,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: anon,
  SUPABASE_SERVICE_ROLE_KEY: service,
  SUPABASE_DB_URL: db,
  PAIFLOW_BASE_URL: 'https://beta.app.paiflow.xyz',
  PAIFLOW_API_TOKEN: '',
  CYFAI_RECONCILER: '0',
};
for (const role of ['OWNER', 'APPROVER1', 'APPROVER2', 'OPERATOR']) {
  const key = `DEMO_${role}_PASSWORD`;
  env[key] = alreadyLocal && previous[key] ? previous[key] : randomBytes(24).toString('base64url');
}
writeFileSync(path, Object.entries(env).map(([key, value]) => `${key}=${value}`).join('\n') + '\n');
console.log('CYFAI local environment configured. Demo passwords are stored in .env.local. Payments remain disabled until a real integration is configured.');
