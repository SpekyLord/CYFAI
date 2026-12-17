import { describe, expect, it } from 'vitest';
import { planDetailFixture } from '@/contracts/fixtures';
import { paymentReportCsv } from '@/lib/payment-report';

describe('payment evidence CSV', () => {
  it('exports only verified amounts as the distributed total and preserves evidence', () => {
    const plan = planDetailFixture('payment_confirmed', { partial: true });
    const csv = paymentReportCsv(plan);
    const verified = plan.envelopes.filter(e => e.payout?.state === 'verified').reduce((s, e) => s + BigInt(e.payout!.observedAmountStroops!), 0n);
    expect(verified).toBeGreaterThan(0n);
    const whole = verified / 10_000_000n;
    const fraction = (verified % 10_000_000n).toString().padStart(7, '0').replace(/0+$/, '');
    expect(csv).toContain(`"Verified recipient XLM","${whole}${fraction ? '.' + fraction : ''}"`);
    expect(csv).toContain(plan.planSha256);
    expect(csv).toContain('https://stellar.expert/explorer/testnet/tx/');
    expect(csv).toContain('Testnet');
  });

  it('does not treat an approved plan as a payout and neutralizes spreadsheet formulas', () => {
    const plan = planDetailFixture('approved');
    plan.purpose = '=HYPERLINK("https://example.test")';
    const csv = paymentReportCsv(plan);
    expect(csv).toContain('"Verified recipient XLM","0"');
    expect(csv).toContain('"Payment attempt state","Not started"');
    expect(csv).toContain('"Plan","\'=HYPERLINK(""https://example.test"")"');
  });
});
