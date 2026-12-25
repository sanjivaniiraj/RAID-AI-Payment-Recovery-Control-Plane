import test from 'node:test';
import assert from 'node:assert/strict';
import { counterfactual } from '../counterfactual.js';

test('returns all three options in descending expected-value order', () => {
  const result = counterfactual({ amount: 5000 }, { state: 'CONFIRMED_FAILURE', confidence: 0.97, duplicate_charge_risk: 0.03 });
  assert.deepEqual(result.options.map(option => option.action).sort(), ['ESCALATE', 'RECOVER NOW', 'VERIFY FIRST']);
  for (let i = 1; i < result.options.length; i++) {
    assert.ok(result.options[i - 1].expected_value >= result.options[i].expected_value);
  }
  assert.match(result.assumptions, /no money is moved/i);
});

test('handles empty input without throwing', () => {
  const result = counterfactual();
  assert.equal(result.options.length, 3);
  assert.ok(result.recommended.action);
});
