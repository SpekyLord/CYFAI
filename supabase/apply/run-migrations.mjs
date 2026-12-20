// One-off runner for the DEDICATED project only. Reads SUPABASE_DB_URL from .env.local (never printed).
// Each file runs in its own transaction; stops at the first error. Refuses to run unless the public schema is empty.
// Usage: node supabase/apply/run-migrations.mjs <dir-containing-pg> [--only migrations/0NN_x.sql ...]
// With --only, runs just those files (for later migrations) and skips the empty-schema check.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const require = createRequire(join(resolve(process.argv[2]), 'package.json'));
const { Client } = require('pg');
const root = resolve(import.meta.dirname, '..');
const envFile = process.env.CYFAI_ENV_FILE ?? join(root, '..', '.env.local');
const env = Object.fromEntries(readFileSync(envFile, 'utf8').split(/\r?\n/)
  .filter((l) => l && !l.startsWith('#') && l.includes('=')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1).trim()]; }));
const url = env.SUPABASE_DB_URL;
if (!url || url.includes('PASTE_PASSWORD_HERE')) { console.error('SUPABASE_DB_URL is missing or still has the placeholder.'); process.exit(1); }
const api = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
const database = new URL(url);
const local = ['localhost', '127.0.0.1'].includes(api.hostname);
const ref = api.hostname.split('.')[0];
const matching = local
  ? ['localhost', '127.0.0.1'].includes(database.hostname)
  : database.hostname === `db.${ref}.supabase.co` || decodeURIComponent(database.username) === `postgres.${ref}`;
if (!matching) throw new Error('Database URL does not match the configured Supabase project.');

const onlyAt = process.argv.indexOf('--only');
const ONLY = onlyAt > 0 ? process.argv.slice(onlyAt + 1) : null;
const ALL = ['migrations/001_initial_schema.sql', 'apply/00_lockdown_inherited_tables.sql',
  'migrations/002_sme_identity_orgs_wallets.sql', 'migrations/003_sme_deployments.sql', 'migrations/004_sme_budget_plans.sql',
  'migrations/005_sme_financial_evidence.sql', 'migrations/006_sme_documents.sql', 'migrations/007_sme_ledger_audit.sql',
  'migrations/008_sme_business_functions.sql', 'migrations/009_sme_financial_functions.sql', 'migrations/010_service_role_grants.sql',
  'migrations/011_fix_create_plan_race.sql', 'migrations/012_release_deployment.sql', 'migrations/20261217140715_restrict_service_role_writes.sql', 'migrations/20261217141813_organisation_onboarding.sql', 'migrations/20261217142243_guarded_plan_revision.sql', 'migrations/20261217142509_scope_payment_deployments.sql', 'migrations/20261217142749_enforce_scoped_plan_creation.sql', 'migrations/20261217154908_cancel_expired_unsigned_plan.sql'];
const ORDER = ONLY ?? ALL;

const client = new Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
try { await client.connect(); } catch (e) { console.error('Connection failed:', e.code || e.message); process.exit(1); }
try {
  const who = (await client.query('select current_database() db, current_user usr')).rows[0];
  console.log(`Connected: db=${who.db} user=${who.usr}`);
  const n = (await client.query("select count(*)::int c from pg_tables where schemaname='public'")).rows[0].c;
  if (!ONLY && n > 0) { console.error(`public schema already has ${n} table(s); refusing to run on a non-empty project.`); process.exit(2); }
  for (const f of ORDER) {
    const sql = readFileSync(join(root, f), 'utf8');
    process.stdout.write(`Applying ${f} ... `);
    try { await client.query('begin'); await client.query(sql); await client.query('commit'); console.log('ok'); }
    catch (e) {
      await client.query('rollback').catch(() => {});
      console.log('FAILED');
      console.error(`  ${e.code || ''} ${e.message}${e.position ? ` (char ${e.position})` : ''}${e.where ? `\n  where: ${e.where}` : ''}`);
      process.exit(3);
    }
  }
  console.log('All migrations applied.');
} finally { await client.end().catch(() => {}); }
