# Test strategy

RAID uses Node's built-in test runner; no test framework dependency is required.

## Run

```bash
npm test
```

## Coverage

- **Policy safety:** bounded recoveries, duplicate-charge blocks, late authorization, unknown/low-confidence evidence, and amount ceilings.
- **Risk model:** late authorization recognition and captured-payment handling.
- **Counterfactual analysis:** all three decision options, expected-value ordering, and safe behavior for empty inputs.
- **Webhook authentication:** valid HMAC-SHA256 signatures, payload-tampering rejection, missing configuration, missing signatures, and malformed signature lengths.

These are deterministic unit tests for the local decision logic. They do not call Razorpay, OpenAI, Supabase, or move money. Integration and live-provider behavior require separately configured test credentials and are not covered by this suite.
