import test from 'node:test';
import assert from 'node:assert/strict';
import { scorePayment } from '../risk-model.js';

test('recognizes authorization plus timeout as late authorization', () => {
  const result = scorePayment({ amount: 1200 }, [{ event: 'authorization received' }, { event: 'timeout' }]);
  assert.equal(result.state, 'LATE_AUTHORIZATION');
  assert.equal(result.recommended_action, 'VERIFY');
  assert.equal(result.duplicate_charge_risk, 0.74);
});

test('captured payment is treated as successful and low duplicate risk', () => {
  const result = scorePayment({ amount: 1200, status: 'captured' }, []);
  assert.equal(result.state, 'CONFIRMED_SUCCESS');
  assert.equal(result.duplicate_charge_risk, 0.01);
});
