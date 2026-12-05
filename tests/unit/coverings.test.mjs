import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const json = (p) => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8'));

// Bare figures found by close inspection of the processed pictures. Positions are fractions of the picture.
const SPOTS = [
  ['triumph1', 'triumph-2', 0.440, 0.322],
  ['triumph2', 'triumph-4', 0.307, 0.209],
  ['triumph2', 'triumph-4', 0.317, 0.231],
  ['triumph3', 'triumph-6', 0.232, 0.454],
  ['vedder', 'vedder', 0.854, 0.769]
];

// The cover ops applied to one output since the picture was last cropped.
function coversFor(ops, name, carried = []) {
  let covers = [...carried];
  for (const op of ops) {
    if (op.op === 'crop') covers = [];
    if (op.op === 'cover') covers.push(op);
    if (op.op === 'branch') { const found = coversFor(op.ops, name, covers); if (found) return found; }
    if (op.op === 'export' && op.name === name) return covers;
  }
  return null;
}

test('every bare figure found on inspection has a covering baked over it', () => {
  const manifest = json('art/manifest.json');
  for (const [id, name, x, y] of SPOTS) {
    const covers = coversFor(json(`art/recipes/${id}.json`), name) ?? [];
    assert.ok(covers.some((c) => Math.hypot(c.x - x, c.y - y) < 0.006), `${name} at ${x}, ${y}`);
    assert.equal(manifest.find((e) => e.id === id).nudity, 'covered', id);
  }
});

// Pallas is covered on the uncut sheet, before any picture is cut from it, so every cut inherits it.
test('the seated muse at the foot of Pallas is covered on the uncut sheet', () => {
  const ops = json('art/recipes/pallas.json');
  const sheet = ops.slice(0, ops.findIndex((o) => o.op === 'branch'));
  assert.ok(sheet.some((c) => c.op === 'cover' && Math.hypot(c.x - 0.625, c.y - 0.841) < 0.006));
});
