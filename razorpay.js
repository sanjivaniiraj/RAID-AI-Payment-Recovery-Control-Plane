import crypto from 'node:crypto';

const API = 'https://api.razorpay.com/v1';

function auth() {
  const id = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret) throw new Error('Razorpay test credentials are not configured');
  return 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64');
}

export async function razorpay(path, { method = 'GET', body } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: auth(), 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store'
  });
  const text = await response.text();
  let data;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  if (!response.ok) throw new Error(data?.error?.description || `Razorpay ${response.status}`);
  return data;
}

export function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) {
    return false;
  }
  if (typeof rawBody !== 'string' && !Buffer.isBuffer(rawBody) && !(rawBody instanceof Uint8Array)) {
    return false;
  }

  // Hash the exact bytes received. Do not parse or re-serialize webhook JSON first.
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest();
  const received = Buffer.from(signature, 'hex');
  return received.length === expected.length && crypto.timingSafeEqual(expected, received);
}

export async function fetchPayment(paymentId) {
  return razorpay(`/payments/${encodeURIComponent(paymentId)}`);
}

export async function capturePayment(paymentId, amount, currency = 'INR') {
  return razorpay(`/payments/${encodeURIComponent(paymentId)}/capture`, { method: 'POST', body: { amount: Math.round(amount * 100), currency } });
}

export async function createRetryOrder(amount, receipt) {
  return razorpay('/orders', { method: 'POST', body: { amount: Math.round(amount * 100), currency: 'INR', receipt, payment_capture: 1 } });
}
