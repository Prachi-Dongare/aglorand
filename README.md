# TrustLedger AI — Frontend

Intelligent Payment Logging & Audit Infrastructure for Agentic Payments on Algorand.
This is the judge-facing UI: Dashboard, AI Marketplace, Transactions, Audit Timeline,
Verification, and Risk Monitor — all wired to realistic mock data so the frontend
runs standalone while the backend (x402, decision engine, Algorand indexing) is built.

## Stack

- React 19 + Vite
- Tailwind CSS v4 (via `@tailwindcss/vite`, tokens in `src/index.css`)
- React Router for page navigation
- Recharts for the dashboard charts
- lucide-react for icons
- Web Crypto API (`crypto.subtle.digest`) for real client-side SHA-256 on the Verification page

No backend is required to run or demo this UI.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL (usually `http://localhost:5173`).

Production build:

```bash
npm run build
npm run preview
```

## Where things live

```
src/
  components/       Sidebar, Topbar, StatCard, RiskGauge, Badges,
                     LedgerChain (signature audit-chain visual),
                     TransactionTable, ServiceCard, PaymentModal
  pages/            Dashboard, Marketplace, Transactions, TransactionDetail,
                     AuditTimeline, Verification, RiskMonitor, Settings
  data/mockData.js  All mock transactions, services, and the risk-scoring rules
  index.css         Design tokens (colors, fonts) + base styles
```

## Design system

- **Palette**: near-black navy background (`#0a0d14`), raised dark-navy cards,
  indigo accent (`#4c6ef5`) + cyan (`#22d3ee`) for verification/chain states,
  green/amber/red for approve/review/block.
- **Type**: Space Grotesk (display/headings), Inter (body/UI), JetBrains Mono
  (hashes, wallet addresses, transaction IDs, amounts).
- **Signature element**: the audit trail renders as a literal chain of linked
  hexagonal "ledger blocks" (`LedgerChain.jsx`) instead of a generic dot
  timeline, because the product's whole pitch is that a payment's history
  becomes a verifiable chain of proof.

## Wiring up the real backend later

Everything currently reads from `src/data/mockData.js`. To connect the real
backend once it's ready:

1. Replace the imports in each page with calls to your API client that
   return the same shapes used in `mockData.js` (`transactions`, `services`,
   `stats`, etc.).
2. `PaymentModal.jsx` currently simulates the x402 → Algorand → hash → audit
   flow with timed steps — swap the `setTimeout` progression for real
   websocket/polling events from the decision engine and Algorand indexer.
3. `Verification.jsx` already computes real SHA-256 client-side; swap
   `ORIGINAL_RESPONSE`/`storedHash` for the actual response payload and the
   hash pulled from your Algorand audit record.
4. Replace the `#` explorer links in `TransactionDetail.jsx` with real
   Algorand testnet/mainnet explorer URLs built from `tx.txId`.

## Suggested demo flow

Follow one request end to end: Marketplace → Request access → watch the
animated payment flow → open it in Transactions → view its Audit Timeline →
go to Verification and edit the payload to show "Response tampered." Then
show the second flow: request the GPU Compute API for $250 to trigger a
blocked payment and see the AI decision engine's evidence.
