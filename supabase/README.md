# CYFAI local backend

Run the following from the repository root with Docker Desktop running. The Supabase CLI starts PostgreSQL, Auth, Storage and the Data API locally. The application uses the same SDK and schema in both environments.

```powershell
npm exec --yes --package=supabase@3.7.0 -- supabase start --exclude realtime,imgproxy,studio,edge-runtime,logflare,vector,supavisor,postgres-meta
npm exec --yes --package=supabase@3.7.0 -- supabase status -o env | node supabase/apply/configure-local.mjs
node supabase/apply/provision-demo-accounts.mjs
npm run dev
```

Local API: http://127.0.0.1:55321. PostgreSQL: port 55322. The app is at http://localhost:3000. Demo accounts are `owner@cyfai-demo.test`, `approver1@cyfai-demo.test`, `approver2@cyfai-demo.test`, and `operator@cyfai-demo.test`. Their individual passwords are stored in `.env.local`. The setup script backs up a previous hosted configuration once and keeps existing local passwords on repeat runs.

For a new hosted project, apply all migrations in order (the CLI can push migrations after linking), replace the Supabase URL, public key, service-role key and database connection string in `.env.local`, and provision demo accounts with `node supabase/apply/provision-demo-accounts.mjs <project-ref>.supabase.co` if desired. Restart the application. Keep the service-role key and database password private. Configure Paiflow separately to enable actual Stellar Testnet payments.

For a local database test, install the standalone `pg` package with `npm install --prefix ../cyfai-pg pg@8`, then set `$env:CYFAI_PG_DIR='../cyfai-pg'` and run `npm run test:db`. Run `node supabase/apply/verify.mjs ../cyfai-pg` to inspect permissions and storage.

For end-to-end onboarding, approval and report verification, run `npx tsx tests/live/onboarding-approvals.live.mjs http://localhost:3000` with the local app running and Paiflow disabled. This creates clearly labelled local test organisations and an unfunded synthetic deployment; it never submits a Stellar payment. Owners can invite approvers from the Team page. Operators must register actual payment deployments for a specific organisation ID.

## Real Stellar Testnet rehearsal

With the local app running, configure the Paiflow beta base URL and developer token in `.env.local`. The explicit deployment ID must identify an available Testnet native XLM Split with historical payout evidence for the 50/30/20 recipients. The runner uses the demo organisation and creates a fresh Friendbot-funded wallet. It validates the prepared envelope and approved transfer before signing once.

```powershell
node tests/live/stellar-payout.live.mjs http://localhost:3000 <deployment-uuid> --execute-testnet
```

This submits a real Testnet transaction and uses test XLM for the payout and network fees. On December 17, 2026 the rehearsal verified 1 XLM in three recipient credits (0.5, 0.3, and 0.2 XLM) at ledger 6299808. The actual Testnet transaction fee was 14.618425 XLM. The local report included all three credits and the transaction hash. [View the transaction](https://stellar.expert/explorer/testnet/tx/5a63691e2cfad4fdf57c845360942575b5a07a061b940f09fa9a12d40743071e). The runner exercises CYFAI's API with an ephemeral Stellar key. A separate browser rehearsal on December 18, 2026 (PHT) passed with the official Freighter extension (Varial): wallet binding, plan creation, three approvals, extension signing, Paiflow submission, individual payout verification and CSV evidence. The actual network fee was 0.0019252 test XLM. [View the Freighter-signed transaction](https://stellar.expert/explorer/testnet/tx/7dc6d505168b27f6e246abf72c357c0af8ba5ab01530a8c2229f861d955b4d1d).

After all recipient payouts are verified, an operator can release the deployment from the Operator console using the plan UUID. If an unsigned attempt expires, use the Operator review queue's cancellation action after the ledger closes past the expiry. The API verifies the original hash is absent from Paiflow and Horizon before closing its reservation. Both actions preserve the evidence history.
