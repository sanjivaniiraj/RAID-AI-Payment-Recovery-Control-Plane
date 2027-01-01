# Backend integration design — not currently mounted

This document records the intended server-side architecture for RAID. **The endpoints below are planned integration work, not implemented HTTP routes in the current repository.** Do not configure a real Razorpay webhook against this deployment.

## Planned endpoints

| Endpoint | Intended responsibility | Current status |
| --- | --- | --- |
| `GET /api/health` | Report server-side integration configuration | Not mounted |
| `POST /api/analyze` | Diagnose payment state and apply policy checks | Not mounted |
| `POST /api/recover` | Execute a bounded, policy-approved test-mode action | Not mounted |
| `POST /api/verify` | Retrieve provider payment status | Not mounted |
| `POST /api/razorpay/webhook` | Verify raw-body HMAC, validate event, deduplicate, persist | Not mounted |

## Existing primitives

- `razorpay.js` contains a server-side Razorpay REST helper and `verifyWebhookSignature(rawBody, signature)`.
- `supabase.js` contains a small Supabase REST helper and best-effort audit writer.
- `tests/razorpay-webhook.test.js` tests the HMAC verifier with synthetic payloads.
- `webhook-event.js` validates supported payment event envelopes after signature verification and returns a minimal audit record with a SHA-256 payload hash.
- `tests/webhook-event.test.js` covers supported event normalization, raw-byte hashing, event ID validation, malformed payloads, and invalid payment fields.

These modules do not by themselves create HTTP endpoints, event persistence, or replay protection.

## Planned webhook sequence

1. Read the request body as raw bytes/text before JSON parsing.
2. Verify `x-razorpay-signature` with `RAZORPAY_WEBHOOK_SECRET`.
3. Parse JSON only after signature verification.
4. Allowlist supported event names and validate required identifiers.
5. Require a stable provider event ID and enforce a unique database constraint.
6. Persist the event idempotently before acknowledging it.
7. Record processing status and handle retries safely.

## Planned database

A future Supabase migration should define a `webhook_events` table with a unique event ID, event type, received timestamp, payload hash, processing status, and safe error metadata. Avoid storing unnecessary personal or payment-card data.

## Environment variables

Keep credentials in server-only environment settings:

- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Use Razorpay Test Mode only. Never expose secrets through client-side bundles or `NEXT_PUBLIC_*` variables.

## Safety boundary

The model must not have direct money-moving authority. Any future recovery route must validate input, verify current payment state, apply deterministic policy gates, enforce idempotency, and default to escalation when evidence is incomplete. No real payment action should be enabled by this design document alone.
