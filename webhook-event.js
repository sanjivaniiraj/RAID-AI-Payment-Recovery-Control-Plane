import crypto from 'node:crypto';

const SUPPORTED_EVENTS = new Set([
  'payment.authorized',
  'payment.captured',
  'payment.failed',
]);

/**
 * Validate a Razorpay webhook envelope after its raw-body signature is verified.
 * Returns a minimal record suitable for idempotent persistence; never returns
 * the full provider payload, which may contain unnecessary customer data.
 */
export function normalizeRazorpayWebhook(rawBody, eventId) {
  if (typeof rawBody !== 'string' && !Buffer.isBuffer(rawBody) && !(rawBody instanceof Uint8Array)) {
    throw new TypeError('Webhook body must be raw text or bytes');
  }

  if (
    typeof eventId !== 'string' ||
    eventId.trim().length === 0 ||
    eventId.length > 255 ||
    /[\u0000-\u001f\u007f]/.test(eventId)
  ) {
    throw new TypeError('A valid Razorpay event ID is required');
  }

  let event;
  try {
    event = JSON.parse(Buffer.isBuffer(rawBody) || rawBody instanceof Uint8Array
      ? Buffer.from(rawBody).toString('utf8')
      : rawBody);
  } catch {
    throw new TypeError('Webhook body must contain valid JSON');
  }

  if (!event || typeof event !== 'object' || Array.isArray(event)) {
    throw new TypeError('Webhook payload must be a JSON object');
  }

  if (!SUPPORTED_EVENTS.has(event.event)) {
    throw new TypeError('Unsupported Razorpay event type');
  }

  const payment = event.payload?.payment?.entity;
  if (!payment || typeof payment.id !== 'string' || !/^pay_[A-Za-z0-9]+$/.test(payment.id)) {
    throw new TypeError('Webhook payload is missing a valid payment ID');
  }

  const createdAt = Number(event.created_at);
  if (!Number.isSafeInteger(createdAt) || createdAt < 0) {
    throw new TypeError('Webhook payload is missing a valid creation timestamp');
  }

  const amount = payment.amount;
  if (amount !== undefined && (!Number.isSafeInteger(amount) || amount < 0)) {
    throw new TypeError('Webhook payment amount must be a non-negative integer');
  }

  const currency = payment.currency;
  if (currency !== undefined && (typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency))) {
    throw new TypeError('Webhook payment currency must be a three-letter uppercase code');
  }

  const payloadHash = crypto.createHash('sha256').update(rawBody).digest('hex');

  return Object.freeze({
    eventId: eventId.trim(),
    eventType: event.event,
    paymentId: payment.id,
    createdAt,
    amount: amount ?? null,
    currency: currency ?? null,
    payloadHash,
  });
}
