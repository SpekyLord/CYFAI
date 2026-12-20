# Three-minute CYFAI hackathon demo

**Live demo:** [CYFAI](https://cyfai.netlify.app) and the [verified hosted plan](https://cyfai.netlify.app/plans/ec325f31-97eb-4aa0-9e4f-96de41e6b37f). The December 20 hosted rehearsal verified all three recipient payouts, the CSV report and Stellar ledger 6350358. [View the hosted transaction](https://stellar.expert/explorer/testnet/tx/b636a9910c365e39bbd16e64ce737aec2c3198cd3456b718f69e8e4480d6d911).

The December 18, 2026 (PHT) rehearsal completed with CYFAI's local Supabase database, Paiflow and the official Freighter browser extension (Varial). The signed Testnet transaction and all three payouts are verified.

## Prepare

- Start the local Supabase stack and application using the [local setup instructions](../supabase/README.md). Adjust the links below if you use a different app port.
- The owner (`owner@cyfai-demo.test`) signs in and binds the funded Testnet wallet. The two approvers sign in from independent browser profiles or separate sessions. The demo passwords are stored privately in `.env.local`.
- Open the [verified rehearsal plan](http://localhost:3107/plans/02f222a5-061b-4f51-a180-cb0cce18333f) on the existing local database and the [actual Stellar transaction](https://stellar.expert/explorer/testnet/tx/7dc6d505168b27f6e246abf72c357c0af8ba5ab01530a8c2229f861d955b4d1d). The historical plan is already paid.
- For a fresh live run, confirm the operator has released the verified deployment for reuse. Create a new plan and obtain all three approvals before reviewing the payment. Have the recorded result ready if the network takes longer than the presentation.

## The story

**0:00–0:20 — The problem.**

Small businesses need to show what spending was approved, who authorized it and whether the intended recipients actually received the money. CYFAI connects those records to Stellar payment evidence.

**0:20–1:00 — Budget and approvals.**

Show a 1 XLM plan split across Operations (50%), Payroll (30%) and Supplies (20%). Show the plan hash, three approver decisions and the payment gate. Every approval is attached to the same plan version. A revision requires fresh approvals.

**1:00–1:50 — Wallet and payment.**

Show the authorized signer and the reviewed amount, recipient shares and fee. For a fresh live run, sign the prepared Testnet transaction with the Freighter extension. CYFAI stores the preparation and signed envelope before submission and checks the original transaction if the outcome is uncertain. For the completed rehearsal, show the transaction hash and open the Stellar explorer.

**1:50–2:35 — Verification.**

Show payment confirmation followed by three individually verified payouts. Compare the approved amounts with the observed on-chain credits of 0.5, 0.3 and 0.2 XLM. The plan reaches verified distribution only after all three match. Download the payment report to show the evidence, approval and audit records together.

**2:35–3:00 — Business workspace.**

Show the Team, Approvals, Documents and Reports screens. Explain that organisations manage their own reviewers, supporting documents and payment history. End with the verified distribution view and the public Stellar transaction link.

## Verified rehearsal facts

- Transaction `7dc6d505168b27f6e246abf72c357c0af8ba5ab01530a8c2229f861d955b4d1d`; Stellar Testnet ledger 6300001; Paiflow status `SUCCESS`.
- Paid amount 1 XLM. Verified recipient credits 0.5, 0.3 and 0.2 XLM. Actual Testnet network fee 0.0019252 XLM.
- Three approvals, verified wallet binding, verified transaction receipt, three verified payouts and matching CSV report.
- An earlier unsigned expired attempt was reconciled after checking both Paiflow and Stellar, with its evidence retained. Verified deployments can be released by the operator for another plan.
- The rehearsal uses test assets. The application audit chain records actions in Supabase, and the payment evidence is on Stellar.

## Judge questions

- **What if the payment times out?** CYFAI checks the original transaction hash and preserves the attempt. An eligible expired unsigned transaction can be cancelled after the ledger proves its expiry and absence.
- **Who can see the records?** Authorized organisation members and operators, with server-enforced roles. The wallet keeps its private key.
- **What remains?** Hosted Supabase and Netlify support remote review. Production financial operation would require separate validation and security assurance.
