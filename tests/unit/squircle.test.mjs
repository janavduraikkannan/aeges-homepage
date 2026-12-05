import { test } from 'node:test';
import assert from 'node:assert/strict';
import { squirclePath } from '../../site/js/squircle.js';

const points = (d) => [...d.matchAll(/[ML]\s*(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);

test('path is closed and stays inside the box', () => {
  const d = squirclePath(200, 60, 24);
  assert.match(d, /^M/);
  assert.match(d, /Z$/);
  const p = points(d);
  assert.ok(p.length > 20);
  for (const [x, y] of p) assert.ok(x >= 0 && x <= 200 && y >= 0 && y <= 60, `${x},${y}`);
});

test('a radius larger than half the box is clamped', () => {
  assert.equal(squirclePath(200, 60, 500), squirclePath(200, 60, 30));
});
