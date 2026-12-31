import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { verifyWebhookSignature } from '../razorpay.js';

const originalSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

function signature(body, secret) {
  return createHmac('sha256', secret).update(body, 'utf8').digest('hex');
}

test('accepts a valid HMAC-SHA256 signature for the exact raw payload', () => {
  const body = JSON.stringify({ event: 'payment.failed', payload: { payment: { entity: { id: 'pay_test_123' } } } });
  process.env.RAZORPAY_WEBHOOK_SECRET = 'local-test-secret';
  assert.equal(verifyWebhookSignature(body, signature(body, 'local-test-secret')), true);
});

test('rejects a signature generated for a modified payload', () => {
  process.env.RAZORPAY_WEBHOOK_SECRET = 'local-test-secret';
  const original = '{"event":"payment.failed"}';
  const modified = '{"event":"payment.captured"}';
  assert.equal(verifyWebhookSignature(modified, signature(original, 'local-test-secret')), false);
});

test('rejects missing secret or missing signature', () => {
  delete process.env.RAZORPAY_WEBHOOK_SECRET;
  assert.equal(verifyWebhookSignature('{"event":"payment.failed"}', 'abc'), false);
  process.env.RAZORPAY_WEBHOOK_SECRET = 'local-test-secret';
  assert.equal(verifyWebhookSignature('{"event":"payment.failed"}', ''), false);
});

test('rejects signatures with a different length without throwing', () => {
  process.env.RAZORPAY_WEBHOOK_SECRET = 'local-test-secret';
  assert.equal(verifyWebhookSignature('payload', 'short'), false);
});

test('accepts the exact raw bytes when the request body is a Buffer', () => {
  process.env.RAZORPAY_WEBHOOK_SECRET = 'local-test-secret';
  const body = Buffer.from('{"event":"payment.failed","amount":100}', 'utf8');
  assert.equal(verifyWebhookSignature(body, signature(body, 'local-test-secret')), true);
});

test('rejects a same-length signature containing non-hex characters', () => {
  process.env.RAZORPAY_WEBHOOK_SECRET = 'local-test-secret';
  const body = '{"event":"payment.failed"}';
  const malformed = 'z'.repeat(64);
  assert.equal(verifyWebhookSignature(body, malformed), false);
});

test.after(() => {
  if (originalSecret === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
  else process.env.RAZORPAY_WEBHOOK_SECRET = originalSecret;
});
test('accepts an uppercase hexadecimal representation of the valid signature', () => {
  process.env.RAZORPAY_WEBHOOK_SECRET = 'local-test-secret';
  const body = Buffer.from('{"event":"payment.captured"}', 'utf8');
  const valid = signature(body, 'local-test-secret').toUpperCase();
  assert.equal(verifyWebhookSignature(body, valid), true);
});

test('rejects non-string signatures and unsupported body values safely', () => {
  process.env.RAZORPAY_WEBHOOK_SECRET = 'local-test-secret';
  assert.equal(verifyWebhookSignature('payload', Buffer.alloc(32)), false);
  assert.equal(verifyWebhookSignature({ body: 'payload' }, 'a'.repeat(64)), false);
});
