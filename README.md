# RAID AI : Revenue Recovery Control Plane

[![CI](https://github.com/sanjivaniiraj/RAID-AI-Payment-Recovery-Control-Plane/actions/workflows/ci.yml/badge.svg)](https://github.com/sanjivaniiraj/RAID-AI-Payment-Recovery-Control-Plane/actions/workflows/ci.yml)



RAID is a hackathon prototype for the Razorpay AI Revenue Recovery track. It demonstrates an agentic loop that detects revenue at risk, reconstructs ambiguous payment states, diagnoses root cause, selects a bounded intervention, verifies the outcome, and records an audit trail.

## Demo positioning
- **AI reasons, policy controls money.**
- Synthetic batch metrics demonstrate measured recovery instead of a single cherry-picked transaction.
- **Razorpay webhook adapter is implemented:** `payment.failed`, `payment.authorized`, and `payment.captured` are accepted at `/api/razorpay/webhook`. The server validates `x-razorpay-signature` with HMAC-SHA256 over the raw request body and uses `x-razorpay-event-id` for idempotent processing when Supabase is configured.
- The browser never receives Razorpay secrets; live webhook validation is enabled only when `RAZORPAY_WEBHOOK_SECRET` is configured server-side. The demo itself remains test-mode/synthetic.

## Run
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm start
```

## Important
The UI's recovery numbers are synthetic evaluation/demo values. Do not present them as production Razorpay results. The prototype does not contain real payment credentials or production payment execution.


## Implementation status and limitations

This repository is a prototype, not a production payment service. The current tracked source includes the Next.js UI, deterministic recovery/policy modules, a Razorpay REST helper, a webhook-signature verification helper, and local unit tests.

**Important implementation boundary:** the tracked repository tree does not currently contain the documented `app/api/*` route handlers or a deployable Razorpay webhook receiver. Therefore, references below to `/api/razorpay/webhook`, `/api/analyze`, `/api/recover`, `/api/verify`, `/api/counterfactual`, and `/api/evaluate` describe intended integration paths, not verified live endpoints in this commit. Do not configure a real Razorpay webhook against this demo yet.

The `razorpay.js` helper can make authenticated Razorpay REST calls when test credentials are configured, and `verifyWebhookSignature` validates HMAC-SHA256 signatures over the exact raw payload. The helper alone does not receive HTTP requests, persist events, or provide replay protection.

The UI's recovery numbers and benchmark examples are synthetic. No live payment processing, customer charging, or production recovery performance is claimed.

## Local setup

```bash
npm install
npm run dev
```

For local checks:

```bash
npm test
npm run build
```

## Environment and secrets

Never commit credentials. Razorpay credentials and any future database/model credentials must be stored in the deployment platform's encrypted environment settings. Use Razorpay Test Mode only during development. No secrets are required to run the deterministic UI and unit tests.

## Decision optimization
RAID now includes a counterfactual endpoint (`POST /api/counterfactual`) that compares RECOVER NOW, VERIFY FIRST and ESCALATE using expected value and duplicate-risk cost. It is decision support only; it never moves money.

## Benchmark
`POST /api/evaluate` generates a reproducible 10,000-event synthetic universe (seed 42), runs an explainable risk model + deterministic policy engine on every record, and compares RAID against a naive recovery baseline. The UI loads with a precomputed seed-42 result for judge visibility, and the button reruns the same benchmark server-side. Benchmark recovery is simulated and safe; it never represents production Razorpay performance.

## Architecture upgrade (v3)
The decision path is now Observe → Reconstruct → Diagnose → Predict → Policy Gate → Verify. The counterfactual endpoint estimates expected value for Recover Now, Verify First and Escalate so the system can explain not only what it recommends, but why alternative actions are worse.

## Local unit tests

Run the deterministic safety and decision-logic suite with:

```bash
npm test
```

The suite covers recovery-policy gates, duplicate-charge and late-authorization handling, risk-model state classification, and counterfactual option ordering. See [TESTING.md](./TESTING.md) for scope and limitations. These tests do not call live payment or AI providers and do not move money.
