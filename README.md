# CYFAI

<p align="center">
  <img src="public/cyfai-logo.png" alt="CYFAI logo" width="220" />
</p>

<p align="center"><strong>Clear approvals. Accountable payments. Verifiable records.</strong></p>

CYFAI is a financial transparency and payment coordination platform for small and medium-sized businesses. It helps a business turn a budget decision into a reviewable process: prepare a spending plan, collect approval from the people responsible, distribute funds through Paiflow, and check each payout against the Stellar network.

The goal is to make it easier for owners, finance teams, approvers, suppliers and other stakeholders to see what was authorized, where funds were sent, and what evidence supports the record. CYFAI combines practical business workflows with verifiable payment evidence, while keeping wallet signing in the user's Freighter wallet.

## What CYFAI does

- **Plan spending together.** Create a budget plan with recipients and allocations, then collect the required approvals before payment.
- **Distribute through Paiflow.** Submit an approved plan to its prepared Paiflow Split deployment. The business signs with Freighter; CYFAI does not hold wallet keys.
- **Verify payouts.** Check each recipient payout against Stellar transaction evidence and distinguish confirmed transactions from payouts that have not yet been verified.
- **Keep a reviewable record.** Preserve plan versions, approval history, documents and file-integrity checks so a reviewer can compare the current record with its evidence.
- **Understand budget performance.** Compare planned amounts with verified payouts, and export money-movement records for review.

CYFAI supports visibility and verification; it does not prove that a purchase was useful, compliant, or well spent. Stellar Testnet demonstrations use test assets and are not production financial services.

## How the flow works

```mermaid
flowchart LR
    A[Prepare budget plan] --> B[Collect approvals]
    B --> C[Owner signs with Freighter]
    C --> D[Paiflow Split on Stellar]
    D --> E[Verify each payout]
    E --> F[Review records and evidence]
```

## Demonstration status

**Live application:** [CYFAI on Netlify](https://cyfai.netlify.app) with hosted Supabase and Stellar Testnet.

On December 20, 2026 (PHT), the hosted application completed a 1 XLM payment through Paiflow. All three approvals and payouts of 0.5, 0.3 and 0.2 XLM were verified. The hosted CSV report matched the chain evidence. Stellar ledger 6350358 confirmed the transaction with a fee of 0.0160496 test XLM. [View the verified transaction](https://stellar.expert/explorer/testnet/tx/b636a9910c365e39bbd16e64ce737aec2c3198cd3456b718f69e8e4480d6d911).

On December 17, 2026, CYFAI completed a real Stellar Testnet payment using its local Supabase database and Paiflow SDK 0.3.0. Three approvers approved a 1 XLM plan, an independent ephemeral Testnet wallet signed the prepared transaction, and CYFAI verified all three recipient payouts (0.5, 0.3 and 0.2 XLM). Paiflow reported success and Stellar confirmed ledger 6299808. The signed-payment rehearsal exercised the same CYFAI API used by the Freighter UI. [View the verified transaction on Stellar Testnet](https://stellar.expert/explorer/testnet/tx/5a63691e2cfad4fdf57c845360942575b5a07a061b940f09fa9a12d40743071e).

On December 18, 2026 (PHT), the browser rehearsal also passed with the official Freighter extension, now named Varial. CYFAI verified wallet ownership, recorded a 1 XLM plan through the website, collected all three approvals, and submitted the transaction signed by the extension. The three recipient payouts and the payment evidence report were verified. Stellar confirmed ledger 6300001, with an actual Testnet fee of 0.0019252 XLM. [View the Freighter-signed transaction](https://stellar.expert/explorer/testnet/tx/7dc6d505168b27f6e246abf72c357c0af8ba5ab01530a8c2229f861d955b4d1d).

## Getting started

For a fully local database, authentication and file storage, follow the [local Supabase setup](supabase/README.md). A hosted Supabase project uses the same API and migrations.

```bash
# Node 22.22.2 is the version supported by the Paiflow SDK (>=22.22.2 <23)
npm ci
cp .env.local.example .env.local   # add local values; never commit this file
npm run dev                        # http://localhost:3000
```

Available checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, and `npm run check:bundle`. Database and local live-test instructions are in [TESTING.md](TESTING.md).

## Technology

| Area | Technology |
|---|---|
| Web application | Next.js App Router, TypeScript, Tailwind CSS |
| Server | Next.js route handlers |
| Data, files and sessions | Supabase PostgreSQL, Storage and cookie-based sessions |
| Payments | Paiflow SDK on Stellar Testnet; Freighter wallet signing |
| Integrity evidence | SHA-256 file and plan hashes with an application audit chain |

## Team

| Name | Program | University |
|---|---|---|
| Francis Gabriel P. Austria | BS Computer Science | West Visayas State University (WVSU) |
| Om Shanti Limpin | BS Computer Science | West Visayas State University (WVSU) |
| Carlos John Aristoki | BS Computer Science | West Visayas State University (WVSU) |

## License

Built for hackathon use. The source code is public as required by the competition rules.
