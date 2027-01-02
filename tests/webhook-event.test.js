import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { normalizeRazorpayWebhook } from '../webhook-event.js';

const validEvent = {
  event: 'payment.failed',
  created_at: 1735689600,
  payload: {
    payment: {
      entity: { id: 'pay_test123', amount: 12500, currency: 'INR' }
    }
  }
};

test('normalizes a supported payment event into a minimal audit record', () => {
  const raw = JSON.stringify(validEvent);
  const result = normalizeRazorpayWebhook(raw, 'evt_test_001');

  assert.deepEqual(
    { eventId: result.eventId, eventType: result.eventType, paymentId: result.paymentId,
      createdAt: result.createdAt, amount: result.amount, currency: result.currency },
    { eventId: 'evt_test_001', eventType: 'payment.failed', paymentId: 'pay_test123',
      createdAt: 1735689600, amount: 12500, currency: 'INR' }
  );
  assert.match(result.payloadHash, /^[a-f0-9]{64}$/);
  assert.equal(Object.hasOwn(result, 'payload'), false);
});

test('accepts raw Buffer bytes without changing their hash', () => {
  const raw = Buffer.from(JSON.stringify(validEvent));
  assert.equal(
    normalizeRazorpayWebhook(raw, 'evt_test_002').payloadHash,
    createHash('sha256').update(raw).digest('hex')
  );
});

test('rejects missing, oversized, or control-character event IDs', () => {
  const raw = JSON.stringify(validEvent);
  assert.throws(() => normalizeRazorpayWebhook(raw, ''), /event ID/);
  assert.throws(() => normalizeRazorpayWebhook(raw, 'x'.repeat(256)), /event ID/);
  assert.throws(() => normalizeRazorpayWebhook(raw, 'evt_1\\nforged'), /event ID/);
});

test('rejects malformed JSON and unsupported event types', () => {
  assert.throws(() => normalizeRazorpayWebhook('{bad json', 'evt_1'), /valid JSON/);
  assert.throws(
    () => normalizeRazorpayWebhook(JSON.stringify({ ...validEvent, event: 'refund.created' }), 'evt_2'),
    /Unsupported/
  );
});

test('rejects missing payment identifiers and invalid amounts', () => {
  const missingPayment = { ...validEvent, payload: { payment: { entity: { id: 'order_123' } } } };
  assert.throws(() => normalizeRazorpayWebhook(JSON.stringify(missingPayment), 'evt_3'), /payment ID/);

  const invalidAmount = {
    ...validEvent,
    payload: { payment: { entity: { id: 'pay_test123', amount: -1 } } }
  };
  assert.throws(() => normalizeRazorpayWebhook(JSON.stringify(invalidAmount), 'evt_4'), /amount/);
});

test('rejects malformed currency codes', () => {
  for (const currency of ['inr', 'IN', 'INR1', '', 123]) {
    const event = {
      ...validEvent,
      payload: { payment: { entity: { ...validEvent.payload.payment.entity, currency } } }
    };
    assert.throws(
      () => normalizeRazorpayWebhook(JSON.stringify(event), 'evt_currency'),
      /currency/
    );
  }
});

test('allows an omitted currency and normalizes it to null', () => {
  const event = {
    ...validEvent,
    payload: { payment: { entity: { id: 'pay_test123', amount: 12500 } } }
  };
  assert.equal(normalizeRazorpayWebhook(JSON.stringify(event), 'evt_no_currency').currency, null);
});
