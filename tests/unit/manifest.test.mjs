import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateManifest } from '../../tools/manifest.mjs';

const good = {
  id: 'pallas', title: 'Pallas', artist: 'Saenredam', date: '1596', institution: 'NGA',
  sourceUrl: 'https://example.org/p', fileUrl: 'https://example.org/p.jpg', license: 'CC0',
  chapter: 'opening', nudity: 'none', gore: 'classical', edits: ['cropped'], outputs: [], alt: 'Minerva seated'
};
const errs = (over) => validateManifest([{ ...good, ...over }]);

test('complete entry is valid', () => assert.deepEqual(validateManifest([good]), []));
test('non public-domain license is rejected', () => assert.match(errs({ license: 'CC BY 4.0' }).join(), /license/));
test('missing sourceUrl is rejected', () => assert.match(errs({ sourceUrl: undefined }).join(), /sourceUrl/));
test('duplicate id is rejected', () => assert.match(validateManifest([good, good]).join(), /duplicate/));
test('unknown chapter is rejected', () => assert.match(errs({ chapter: 'prologue' }).join(), /chapter/));
test('covered entry needs a cover edit', () => {
  assert.match(errs({ nudity: 'covered' }).join(), /cover/);
  assert.deepEqual(errs({ nudity: 'covered', edits: ['covered with fig leaf'] }), []);
});
test('uncovered nudity value is rejected', () => assert.match(errs({ nudity: 'uncovered' }).join(), /nudity/));
test('the repository manifest is valid', () => {
  assert.deepEqual(validateManifest(JSON.parse(readFileSync(new URL('../../art/manifest.json', import.meta.url)))), []);
});
