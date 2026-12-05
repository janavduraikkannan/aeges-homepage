import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { writeCredits } from '../../tools/credits.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const entries = JSON.parse(read('art/manifest.json'));

test('the credits written into the page match the manifest', () => {
  const page = read('site/index.html');
  assert.equal(writeCredits(page, entries), page, 'run: node tools/credits.mjs');
});

test('every art file belongs to a manifest entry, and every output exists', () => {
  const files = readdirSync(new URL('../../site/assets/art', import.meta.url)).filter((f) => f.endsWith('.webp'));
  const outputs = entries.flatMap((e) => e.outputs);
  assert.deepEqual(files.filter((f) => !outputs.includes(f)), []);
  assert.deepEqual(outputs.filter((f) => !files.includes(f)), []);
});

test('the page only uses art the manifest lists', () => {
  const used = [...read('site/index.html').matchAll(/assets\/art\/([\w-]+\.webp)/g)].map((m) => m[1]);
  const outputs = new Set(entries.flatMap((e) => e.outputs));
  assert.deepEqual(used.filter((f) => !outputs.has(f)), []);
});
