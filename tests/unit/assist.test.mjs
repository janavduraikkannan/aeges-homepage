import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settleTarget } from '../../site/js/motion/assist.js';

const zones = [{ from: 0, to: 1000 }, { from: 1000, to: 1400 }, { from: 3000, to: 4000 }];

test('stopping partway carries on in the direction of travel', () => {
  assert.equal(settleTarget(500, 1, zones, 100), 1000);
  assert.equal(settleTarget(500, -1, zones, 100), 0);
  assert.equal(settleTarget(1200, 1, zones, 100), 1400);
});

test('a small nudge returns to where it started', () => {
  assert.equal(settleTarget(40, 1, zones, 100), 0);
  assert.equal(settleTarget(3960, -1, zones, 100), 4000);
});

test('the allowance never swallows a short zone', () => {
  assert.equal(settleTarget(1150, 1, zones, 900), 1400);
});

test('resting places and free reading are left alone', () => {
  for (const y of [0, 1000, 1000.6, 2000, 4000, 5000]) assert.equal(settleTarget(y, 1, zones, 100), null, String(y));
});
