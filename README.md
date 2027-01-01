# RAID AI — Payment Recovery Control Plane

[![CI](https://github.com/sanjivaniiraj/RAID-AI-Payment-Recovery-Control-Plane/actions/workflows/ci.yml/badge.svg)](https://github.com/sanjivaniiraj/RAID-AI-Payment-Recovery-Control-Plane/actions/workflows/ci.yml)

RAID is a hackathon prototype exploring safer payment-recovery decisions. It combines a Next.js dashboard with deterministic risk, policy, and counterfactual modules. The demo uses synthetic payment scenarios; it does not charge customers or move money.

## Product principles

- **AI may advise; deterministic policy gates actions.**
- Treat ambiguous payment states conservatively.
- Explain recommendations and compare alternatives.
- Keep demo metrics clearly separated from real payment performance.

## Current implementation status

| Area | Status |
| --- | --- |
| Next.js dashboard | Implemented |
| Deterministic risk classification | Implemented |
| Recovery policy and counterfactual modules | Implemented |
| Synthetic benchmark/evaluation logic | Implemented |
| Razorpay API helper | Implemented, requires server-side test credentials |
| Webhook HMAC verification helper | Implemented and unit-tested |
| Webhook envelope normalization | Implemented and unit-tested; not mounted as an HTTP route |
| HTTP webhook receiver and event persistence | **Not implemented / not mounted** |
| Analyze, recover, verify, counterfactual HTTP routes | **Not implemented / not mounted** |
| Supabase event storage | Helper exists; no mounted webhook workflow |

The repository contains `razorpay.js` with a raw-payload HMAC-SHA256 verifier and `webhook-event.js` with post-verification event-envelope validation and minimal audit-record normalization. These are reusable primitives only. Unit tests cover signature verification and event normalization. There is currently no Next.js route handler at `app/api/razorpay/webhook/route.js`; do not register this demo as a live Razorpay webhook endpoint.

`route.js` at the repository root is not an App Router endpoint. The actual application entry point is `app/page.js`.

## Run locally

Requirements: Node.js 20 or 22 and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Validate

```bash
npm test
npm run build
```

The Node test suite covers deterministic recovery-policy gates, risk classification, counterfactual decision ordering, and webhook signature verification. Tests use synthetic inputs and do not call Razorpay, Supabase, or an AI provider.

## Environment and secrets

The dashboard and deterministic tests do not require credentials. Optional Razorpay REST helpers read `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`; webhook signature verification reads `RAZORPAY_WEBHOOK_SECRET`. Keep all values server-side and use Razorpay Test Mode only. Never commit credentials or expose them through `NEXT_PUBLIC_*` variables.

## Demo limitations

- Recovery amounts, benchmark results, and example events are synthetic.
- No production recovery rate or payment outcome is claimed.
- The current UI is a prototype, not a production payment service.
- A mounted webhook receiver, persistent idempotency store, and provider integration tests are future work.

## Architecture

The intended decision flow is:

`Observe → Reconstruct → Diagnose → Predict → Policy Gate → Verify`

The current repository implements local deterministic policy/risk/evaluation modules and a dashboard. The full server-side integration described in [README-BACKEND.md](./README-BACKEND.md) is design documentation, not a claim that those HTTP endpoints are live.
