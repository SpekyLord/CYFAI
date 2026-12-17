import { Networks, Transaction, TransactionBuilder } from '@stellar/stellar-sdk';
import { PaiflowApiError } from '@paiflow/sdk';
import { parseUuid, requireOperator } from '@/server/auth/guards';
import { getAttempt } from '@/server/db/financial';
import { getServiceClient } from '@/server/db/client';
import { paiflowDeployment } from '@/server/paiflow/client';
import { sameOrigin } from '@/server/http/origin';
import { limit } from '@/server/http/rate-limit';
import { handle, HttpError } from '@/server/http/respond';

export const runtime = 'nodejs';

// An unsigned, expired envelope may be abandoned only after the Testnet ledger
// has closed beyond its time bound and the original hash is absent in both sources.
export async function POST(request: Request, context: { params: Promise<{ attemptId: string }> }) {
  return handle(async () => {
    sameOrigin(request, 'json');
    const operator = await requireOperator();
    limit('check', operator.userId);
    const { attemptId } = await context.params;
    const attempt = await getAttempt(parseUuid(attemptId, 'attempt'));
    if (!attempt) throw new HttpError('NOT_FOUND');
    if (attempt.network !== 'testnet' || !attempt.originalTxHash || !attempt.preparedXdr ||
      attempt.signedXdr || !attempt.expiresAt || Date.parse(attempt.expiresAt) >= Date.now() ||
      !['prepared', 'signing', 'expired_unsigned'].includes(attempt.state)) {
      throw new HttpError('STATE_CONFLICT', 'Only expired unsigned Testnet attempts can be cancelled.');
    }
    const tx = TransactionBuilder.fromXDR(attempt.preparedXdr, Networks.TESTNET);
    if (!(tx instanceof Transaction) || Buffer.from(tx.hash()).toString('hex') !== attempt.originalTxHash ||
      !tx.timeBounds?.maxTime || BigInt(tx.timeBounds.maxTime) === 0n) {
      throw new HttpError('STATE_CONFLICT', 'The prepared transaction does not have a verifiable expiry.');
    }
    const expiry = Math.max(Number(tx.timeBounds.maxTime) * 1000, Date.parse(attempt.expiresAt));
    if (!Number.isFinite(expiry) || expiry >= Date.now()) throw new HttpError('STATE_CONFLICT', 'Wait until the transaction time bound expires.');
    try {
      await paiflowDeployment(attempt.deploymentId).transactions.get(attempt.originalTxHash);
      throw new HttpError('STATE_CONFLICT', 'Paiflow has a transaction record. Reconcile it instead.');
    } catch (e) {
      if (e instanceof HttpError) throw e;
      if (!(e instanceof PaiflowApiError) || e.status !== 404) throw new HttpError('UPSTREAM_UNRESOLVED', 'Could not establish that Paiflow has no transaction record.');
    }

    const horizon = 'https://horizon-testnet.stellar.org';
    let ledgerClosedAt: string;
    try {
      const ledger = await fetch(horizon + '/ledgers?order=desc&limit=1', { signal: AbortSignal.timeout(10000) });
      if (!ledger.ok) throw new Error('Ledger unavailable');
      ledgerClosedAt = (await ledger.json())._embedded?.records?.[0]?.closed_at;
      if (!ledgerClosedAt || !(Date.parse(ledgerClosedAt) > expiry)) throw new HttpError('STATE_CONFLICT', 'Wait until the Testnet ledger closes after the expiry.');
      // Look up the hash after observing that the ledger is past the time bound.
      const original = await fetch(horizon + '/transactions/' + attempt.originalTxHash, { signal: AbortSignal.timeout(10000) });
      if (original.status !== 404) throw new HttpError('UPSTREAM_UNRESOLVED', 'The original transaction is present or Horizon cannot prove absence.');
    } catch (e) {
      if (e instanceof HttpError) throw e;
      throw new HttpError('UPSTREAM_UNRESOLVED', 'Could not verify the Testnet ledger.');
    }
    const result = await getServiceClient().rpc('cancel_expired_unsigned_plan', {
      p_operator: operator.userId, p_attempt: attempt.id, p_hash: attempt.originalTxHash, p_ledger_closed_at: ledgerClosedAt,
    });
    if (result.error) throw new HttpError('INTERNAL');
    if (!result.data?.ok) throw new HttpError('STATE_CONFLICT', 'The attempt changed before cancellation.');
    return result.data.value;
  });
}
