import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickMode } from '../../site/js/motion/mode.js';
import { coverAmount } from '../../site/js/motion/cover.js';

test('reduced motion is still at any width; 820 is where full begins', () => {
  assert.equal(pickMode({ reducedMotion: true, width: 1600 }), 'still');
  assert.equal(pickMode({ reducedMotion: true, width: 300 }), 'still');
  assert.equal(pickMode({ reducedMotion: false, width: 819 }), 'compact');
  assert.equal(pickMode({ reducedMotion: false, width: 820 }), 'full');
});

test('a transition covers up to halfway and uncovers after', () => {
  assert.equal(coverAmount(0), 0);
  assert.equal(coverAmount(0.25), 0.5);
  assert.equal(coverAmount(0.5), 1);
  assert.equal(coverAmount(0.75), 0.5);
  assert.equal(coverAmount(1), 0);
  assert.equal(coverAmount(-3), 0);
  assert.equal(coverAmount(7), 0);
});
