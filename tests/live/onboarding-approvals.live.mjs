import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Keypair } from '@stellar/stellar-sdk';
import { createClient } from '@supabase/supabase-js';
import * as reportModule from '../../src/lib/payment-report.ts';
const { paymentReportCsv } = reportModule.default ?? reportModule;

const base = process.argv[2] ?? 'http://localhost:3107';
const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).flatMap(line => {
  const i = line.indexOf('='); return i > 0 && !line.startsWith('#') ? [[line.slice(0, i), line.slice(i + 1)]] : [];
}));
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base) || new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname !== '127.0.0.1' || new URL(env.NEXT_PUBLIC_SUPABASE_URL).port !== '55321' || env.PAIFLOW_API_TOKEN) throw new Error('Run only on the CYFAI local stack with payment integration disabled.');
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const tag = randomBytes(4).toString('hex');
function check(condition, name) {
  if (!condition) throw new Error(name);
  console.log('PASS', name);
}
async function call(path, cookie = '', body, form) {
  const headers = { origin: base, cookie };
  if (body !== undefined) headers['content-type'] = 'application/json';
  const response = await fetch(base + path, {
    method: body !== undefined || form ? 'POST' : 'GET', headers,
    body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    signal: AbortSignal.timeout(45000),
  });
  const json = await response.json();
  return { status: response.status, data: json.data, code: json.error?.code,
    cookie: response.headers.getSetCookie().map(c => c.split(';')[0]).join('; ') };
}
async function account(label) {
  const email = `cyfai-${tag}-${label}@example.com`;
  const password = randomBytes(24).toString('base64url');
  const signup = await call('/api/auth/sign-up', '', { name: `Local test ${label}`, email, password });
  if (!signup.data?.signedIn) throw new Error(`Signup ${label} failed: ${signup.status} ${signup.code}`);
  const me = await call('/api/auth/me', signup.cookie);
  check(me.status === 200 && !me.data.isOperator, `New ${label} account signs up with normal privileges`);
  return { cookie: signup.cookie, userId: me.data.userId };
}
const owner = await account('owner');
const approver = await account('approver');
const outsider = await account('outsider');
const created = await call('/api/orgs', owner.cookie, { name: `Local workflow test ${tag}` });
check(created.status === 200 && created.data?.orgId, 'Owner creates organisation');
const org = created.data.orgId;
const prefix = `/api/orgs/${org}`;
const invite = await call(prefix + '/invites', owner.cookie, { role: 'approver' });
check(invite.status === 200 && invite.data?.code, 'Owner generates single-use approver invitation');
check((await call(prefix + '/invites', outsider.cookie, { role: 'approver' })).status === 403, 'Outsider cannot generate invitation');
const joined = await call('/api/orgs/join', approver.cookie, { code: invite.data.code });
check(joined.status === 200 && joined.data?.orgId === org, 'Approver joins through invite');
check((await call('/api/orgs/join', outsider.cookie, { code: invite.data.code })).status === 404, 'Invitation cannot be reused by another account');
check((await call(prefix + '/invites', approver.cookie, { role: 'member' })).status === 403, 'Approver cannot invite or elevate roles');
const membership = await call(prefix + '/members', owner.cookie);
check(membership.data?.some(m => m.userId === approver.userId && m.role === 'approver'), 'Directory shows correct member role');

const signer = Keypair.random();
const address = signer.publicKey();
const challenge = await call('/api/wallet/challenge', owner.cookie, { address });
const bound = await call('/api/wallet/bind', owner.cookie, { challengeId: challenge.data.challengeId, address, signerAddress: address, signedMessage: Buffer.from(signer.signMessage(challenge.data.message)).toString('base64') });
check(bound.status === 200, 'Owner proves wallet ownership with a genuine signature');
const operator = await call('/api/auth/sign-in', '', { email: 'operator@cyfai-demo.test', password: env.DEMO_OPERATOR_PASSWORD });
const operatorMe = await call('/api/auth/me', operator.cookie);
const deploymentId = randomUUID();
const recipients = [5000, 3000, 2000].map((bps, position) => ({ position, bps, address: Keypair.random().publicKey(), label: ['Operations','Payroll','Supplies'][position] }));
// Explicit synthetic deployment used only on the local stack. No Paiflow API or Stellar transaction is invoked.
const registration = await supabase.rpc('register_scoped_deployment', { p_operator: operatorMe.data.userId, p_org: org, p_input: { deploymentId, template: 'budget_split', splitRecipients: recipients, graphSnapshotSha256: 'f'.repeat(64), capabilitySnapshot: { localTestOnly: true } } });
check(registration.data?.ok, 'Local-only payment deployment fixture is scoped to organisation');
const otherOrg = await call('/api/orgs', outsider.cookie, { name: `Other local workspace ${tag}` });
check((await call(`/api/orgs/${otherOrg.data.orgId}/split-deployment`, outsider.cookie)).code === 'NO_SPLIT_DEPLOYMENT', 'Unrelated organisation cannot see the payment deployment');

const file = new FormData(); file.set('kind', 'invoice'); file.set('file', new Blob(['Local test invoice'], { type: 'text/plain' }), 'invoice.txt');
const document = await call(prefix + '/documents', owner.cookie, undefined, file);
check(document.status === 201, 'Supporting invoice is recorded');
const input = { purpose: 'Local test operating budget', totalStroops: '10000000', signerUserId: owner.userId, envelopes: recipients.map(r => ({ position: r.position, bps: r.bps, recipientAddress: r.address, label: r.label, planningPhpCentavos: null })), attachmentDocumentIds: [document.data.documentId] };
const first = await call(prefix + '/budget-plans', owner.cookie, input);
check(first.status === 200 && first.data.attachments?.[0]?.documentId === document.data.documentId, 'Plan is created with its supporting document');
const path = prefix + '/budget-plans/' + first.data.planId;
const list = await call(prefix + '/budget-plans', approver.cookie);
check(list.data?.[0]?.requiresMyApproval === true, 'Approver inbox contains assigned pending plan');
const rejected = await call(path + '/reject', approver.cookie, { versionId: first.data.versionId, planSha256: first.data.planSha256, reason: 'Adjust amount' });
check(rejected.data?.state === 'rejected', 'Approver rejects and records feedback');
const revised = await call(path + '/versions', owner.cookie, { ...input, totalStroops: '20000000', expectedVersionId: first.data.versionId });
check(revised.data?.version === 2 && revised.data.approvals.approved === 0 && revised.data.attachments?.length === 1, 'Revision retains attachments and resets approval decisions');
check(revised.data.previousVersion?.totalStroops === '10000000' && revised.data.previousVersion.rejectionReasons.includes('Adjust amount'), 'Revision exposes preceding amount and feedback');
check((await call(path + '/versions', owner.cookie, { ...input, expectedVersionId: first.data.versionId })).code === 'STALE_VERSION', 'Stale revision rejected');
const decision = { versionId: revised.data.versionId, planSha256: revised.data.planSha256 };
check((await call(path + '/approve', owner.cookie, decision)).data?.state === 'pending_approval', 'Owner approval alone does not authorise payment');
const final = await call(path + '/approve', approver.cookie, decision);
check(final.data?.state === 'approved' && final.data.approvals.approved === 2, 'All designated approvers approve new version');
check((await call(prefix + '/budget-plans', approver.cookie)).data?.[0]?.requiresMyApproval === false, 'Completed item leaves personal inbox');
check((await call(path, outsider.cookie)).status === 403, 'Outsider cannot read report data');
check(final.data.payment === null && final.data.payoutsVerified.verified === 0, 'No payout is claimed for the approved local test plan');
const csv = paymentReportCsv(final.data);
check(csv.includes('invoice.txt') && csv.includes(final.data.planSha256) && csv.includes('"Verified recipient XLM","0"'), 'Report exports the actual local plan, invoice evidence and accurate verified total');
console.log('Local onboarding and approval workflow verified. Test records are labelled Local workflow test.');
