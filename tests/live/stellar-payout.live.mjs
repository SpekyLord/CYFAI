import fs from 'node:fs';
import { Asset, Keypair, Networks, Transaction, TransactionBuilder } from '@stellar/stellar-sdk';
import { Paiflow } from '@paiflow/sdk';

const env = Object.fromEntries(fs.readFileSync(process.env.CYFAI_ENV_FILE ?? '.env.local', 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#') && l.includes('=')).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const base = process.argv[2] ?? 'http://localhost:3107';
const deploymentId = process.argv[3];
const hosted = process.argv.includes('--hosted-testnet');
const targetMatches = hosted
  ? /^https:\/\/[a-z0-9.-]+$/.test(base) && base === env.CYFAI_HOSTED_ORIGIN && /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(env.NEXT_PUBLIC_SUPABASE_URL ?? '')
  : /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base) && env.NEXT_PUBLIC_SUPABASE_URL === 'http://127.0.0.1:55321';
if (!process.argv.includes('--execute-testnet') || !targetMatches || !/^[a-f0-9-]{36}$/.test(deploymentId ?? '') || env.PAIFLOW_BASE_URL !== 'https://beta.app.paiflow.xyz') {
  throw new Error('Requires the dedicated CYFAI database, trusted Paiflow beta origin, explicit deployment ID and --execute-testnet. Hosted tests additionally require --hosted-testnet and CYFAI_HOSTED_ORIGIN to match the target.');
}
if (!/^(pfk|pfd)_[a-f0-9]{64}$/.test(env.PAIFLOW_API_TOKEN ?? '')) throw new Error('Configure the Paiflow SDK credential first.');
function check(condition, name) {
  if (!condition) throw new Error(name);
  console.log('PASS', name);
}
async function call(path, cookie = '', body) {
  const headers = { origin: base, cookie };
  if (body !== undefined) headers['content-type'] = 'application/json';
  const res = await fetch(base + path, { method: body !== undefined ? 'POST' : 'GET', headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60000), redirect: 'error' });
  const json = await res.json();
  return { status: res.status, data: json.data, code: json.error?.code, cookie: res.headers.getSetCookie().map(c => c.split(';')[0]).join('; ') };
}
const success = (r, name) => { check(r.status >= 200 && r.status < 300, name + ' (' + r.status + (r.code ? ' ' + r.code : '') + ')'); return r.data; };
async function signIn(role) {
  const r = await call('/api/auth/sign-in', '', { email: role + '@cyfai-demo.test', password: env['DEMO_' + role.toUpperCase() + '_PASSWORD'] });
  const me = success(r, role + ' signs in');
  return { cookie: r.cookie, me };
}

const deployment = new Paiflow({ baseUrl: env.PAIFLOW_BASE_URL, token: env.PAIFLOW_API_TOKEN }).deployment(deploymentId);
const caps = (await deployment.capabilities.get()).data;
check(caps.network === 'testnet' && caps.inputAsset?.kind === 'native' && caps.triggerType === 'deposit' && caps.operations.execute.status === 'supported', 'Live Testnet deposit capability');
const page = (await deployment.events.list({ limit: 100 })).data;
const recorded = page.items.filter(e => e.kind === 'PAYOUT' && e.topic === 'payout' && Array.isArray(e.data?.recipients));
check(recorded.length > 0 && !page.hasMore, 'Prior on-chain Split event evidence is available');
const payout = recorded.at(-1);
const contract = payout.data.from;
check(typeof contract === 'string' && /^C[A-Z2-7]{55}$/.test(contract), 'Known payout contract');
const recipients = payout.data.recipients.map((r, position) => ({ position, address: r.address, bps: r.bps, label: ['Operations','Payroll','Supplies'][position] }));
check(recipients.length === 3 && recipients.map(r => r.bps).join(',') === '5000,3000,2000' && recorded.every(e => e.data.from === contract && e.data.recipients.every((r,i) => r.address === recipients[i]?.address && r.bps === recipients[i]?.bps && r.is_cash_out === false)), 'Historic payout events agree on intended recipients and shares');
for (const r of recipients) check((await fetch('https://horizon-testnet.stellar.org/accounts/' + r.address)).ok, 'Recipient exists on Testnet: ' + r.label);

const [owner, a1, a2, operator] = await Promise.all(['owner','approver1','approver2','operator'].map(signIn));
const orgId = owner.me.orgs[0]?.orgId;
check(Boolean(orgId) && !owner.me.binding, 'Demo organisation and unused signer binding');
const registry = success(await call('/api/operator/deployments', operator.cookie), 'Read deployment registry');
const existing = registry.find(d => d.deploymentId === deploymentId);
const reg = existing ?? success(await call('/api/operator/deployments', operator.cookie, { orgId, deploymentId, template: 'budget_split', splitRecipients: recipients }), 'Operator registers actual Paiflow deployment');
check(reg.orgId === orgId && reg.status === 'available' && reg.splitRecipients?.every((r,i) => r.address === recipients[i]?.address && r.bps === recipients[i]?.bps), 'Deployment scoped to demo organisation and available for a new approved plan');

// Independent test wallet, never persisted or sent to the CYFAI application.
const signer = Keypair.random();
const address = signer.publicKey();
const funding = await fetch('https://friendbot.stellar.org/?addr=' + encodeURIComponent(address), { signal: AbortSignal.timeout(60000) });
check(funding.ok, 'Funded independent wallet with free Testnet XLM');
const challenge = success(await call('/api/wallet/challenge', owner.cookie, { address }), 'Request wallet challenge');
success(await call('/api/wallet/bind', owner.cookie, { address, signerAddress: address, challengeId: challenge.challengeId, signedMessage: Buffer.from(signer.signMessage(challenge.message)).toString('base64') }), 'Bind wallet using SEP-53 signature');
const prefix = '/api/orgs/' + orgId + '/budget-plans';
const plan = success(await call(prefix, owner.cookie, { purpose: 'Live Testnet operating budget rehearsal', totalStroops: '10000000', signerUserId: owner.me.userId, envelopes: recipients.map(r => ({ position: r.position, label: r.label, recipientAddress: r.address, bps: r.bps, planningPhpCentavos: null })) }), 'Create 1 XLM plan');
const path = prefix + '/' + plan.planId;
console.log('Review plan: ' + base + '/plans/' + plan.planId);
const denied = await call(path + '/pay/prepare', owner.cookie, {});
check(denied.code === 'PLAN_NOT_APPROVED', 'Payment refused before unanimous approval');
for (const user of [owner,a1,a2]) success(await call(path + '/approve', user.cookie, { versionId: plan.versionId, planSha256: plan.planSha256 }), user.me.displayName + ' approves exact plan hash');
const approved = success(await call(path, owner.cookie), 'Read approved plan');
check(approved.state === 'approved' && approved.approvals.approved === approved.approvals.required && approved.approvals.required === 3, 'Three of three approvals recorded');
const review = success(await call(path + '/pay/prepare', owner.cookie, {}), 'Prepare real Paiflow Testnet transaction');
check(review.network === 'testnet' && review.networkPassphrase === Networks.TESTNET && review.amountStroops === '10000000' && review.deploymentId === deploymentId, 'Prepared payment matches approved amount and deployment');
check(review.recipients.every((r,i) => r.address === recipients[i]?.address && r.expectedShareStroops === ['5000000','3000000','2000000'][i]) && review.recipients.length === 3, 'Prepared payment review lists the expected Split');
const tx = TransactionBuilder.fromXDR(review.xdr, Networks.TESTNET);
check(tx instanceof Transaction && tx.source === address && tx.operations.length === 1 && BigInt(tx.fee) <= 250000000n, 'Unsigned envelope has expected source, one operation and fee within 25 Testnet XLM limit');
console.log('Prepared fee (stroops):', tx.fee);
const op = JSON.parse(JSON.stringify(tx.operations[0], (_, v) => typeof v === 'bigint' ? v.toString() : v));
const invoke = op.func?.invoke_contract ?? op.func?.invokeContract ?? op.func?.value ?? op.func;
const expected = { address };
const args = invoke.args ?? invoke.invoke_contract?.args;
const invokeAddress = invoke.contract_address ?? invoke.contractAddress;
const method = invoke.function_name ?? invoke.functionName;
check((op.type === 'invokeHostFunction' || op.type === 'invoke_host_function') && invokeAddress === contract && method === 'deposit' && args?.length === 2 && args[0].address === expected.address && args[1].i128 === '10000000', 'Unsigned transaction invokes the known contract, sender and precise deposit');
const auth = op.auth;
const root = auth?.[0]?.root_invocation;
const rootFn = root?.function?.contract_fn;
const transfer = root?.sub_invocations?.[0]?.function?.contract_fn;
check(auth?.length === 1 && auth[0].credentials === 'source_account' && root?.sub_invocations?.length === 1 &&
  rootFn?.contract_address === contract && rootFn?.function_name === 'deposit' && rootFn?.args?.[0]?.address === address && rootFn?.args?.[1]?.i128 === '10000000' &&
  transfer?.contract_address === Asset.native().contractId(Networks.TESTNET) && transfer?.function_name === 'transfer' &&
  transfer?.args?.length === 3 && transfer.args[0]?.address === address && transfer.args[1]?.address === contract && transfer.args[2]?.i128 === '10000000' &&
  root.sub_invocations[0].sub_invocations?.length === 0, 'Authorization is limited to the approved native XLM transfer');
check(Buffer.from(tx.hash()).toString('hex') === review.originalTxHash, 'Original Stellar transaction hash matches the prepared envelope');
tx.sign(signer);
console.log('Submitting one signed Testnet transaction only:', review.originalTxHash);
const submit = await call(path + '/pay/submit', owner.cookie, { attemptId: review.attemptId, signedXdr: tx.toXDR() });
console.log('Submission response', submit.status, submit.data?.state ?? submit.code);
let current;
for (let i = 0; i < 8; i++) {
  if (i > 0) await new Promise(r => setTimeout(r, 16000));
  const observation = await call(path + '/evidence/refresh', owner.cookie, {});
  console.log('Evidence refresh', i+1, observation.status, observation.data?.state ?? observation.code, observation.data?.payoutsVerified);
  if (observation.data) current = observation.data;
  if (current?.state === 'distribution_verified') break;
  if (current?.payment?.finalStatus === 'FAILED' || current?.state === 'mismatch') break;
}
check(current?.state === 'distribution_verified' && current.payoutsVerified.verified === 3 && current.paymentReceipt?.state === 'verified', 'All three payouts independently verified');
check(current.envelopes.every((e,i) => e.payout?.state === 'verified' && e.payout.observedAmountStroops === ['5000000','3000000','2000000'][i]), 'Recipient credits equal approved shares');
console.log('Stellar transaction: https://stellar.expert/explorer/testnet/tx/' + review.originalTxHash);
const unbind = await call('/api/wallet/unbind', owner.cookie, {});
check(unbind.status === 200, 'Completed test wallet unbound; signer key is not retained');
success(await call('/api/operator/plans/' + plan.planId + '/release-deployment', operator.cookie, {}), 'Release verified deployment for the next demo');
console.log('Complete real Testnet payment verified in CYFAI database.');
