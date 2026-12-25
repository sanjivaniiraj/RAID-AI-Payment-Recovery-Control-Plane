import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePolicy } from '../policy.js';

test('allows only a confirmed, bounded low-risk recovery', () => {
  const result = evaluatePolicy({ state: 'CONFIRMED_FAILURE', confidence: 0.97, duplicate_charge_risk: 0.03, recommended_action: 'RECOVER' }, { amount: 2500 });
  assert.equal(result.allowed, true);
  assert.equal(result.action, 'RECOVER');
});

test('blocks duplicate-charge risk even when the model recommends recovery', () => {
  const result = evaluatePolicy({ state: 'DUPLICATE_RISK', confidence: 0.99, duplicate_charge_risk: 0.91, recommended_action: 'RECOVER' }, { amount: 2500 });
  assert.equal(result.allowed, false);
  assert.equal(result.action, 'DO NOT RETRY');
});

test('requires verification for late authorization', () => {
  const result = evaluatePolicy({ state: 'LATE_AUTHORIZATION', confidence: 0.95, duplicate_charge_risk: 0.88, recommended_action: 'VERIFY' }, { amount: 2500 });
  assert.equal(result.allowed, false);
  assert.equal(result.action, 'DO NOT RETRY');
});

test('escalates unknown or low-confidence evidence', () => {
  const result = evaluatePolicy({ state: 'UNKNOWN', confidence: 0.7, duplicate_charge_risk: 0.05, recommended_action: 'RECOVER' }, { amount: 1000 });
  assert.equal(result.allowed, false);
  assert.equal(result.action, 'ESCALATE');
});

test('enforces the configured recovery amount ceiling', () => {
  const result = evaluatePolicy({ state: 'CONFIRMED_FAILURE', confidence: 0.97, duplicate_charge_risk: 0.03, recommended_action: 'RECOVER' }, { amount: 10001 });
  assert.equal(result.allowed, false);
  assert.equal(result.action, 'ESCALATE');
});
