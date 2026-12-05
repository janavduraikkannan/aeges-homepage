import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const html = readFileSync(new URL('../../site/index.html', import.meta.url), 'utf8');
const meta = (name) => html.match(new RegExp(`<meta property="${name}" content="([^"]*)"`))?.[1];

test('link previews get an absolute address for a picture that ships with the site', () => {
  const image = meta('og:image');
  assert.match(image ?? '', /^https:\/\/tryaeges\.com\//);
  assert.ok(existsSync(new URL(`../../site${new URL(image).pathname}`, import.meta.url)));
  assert.equal(meta('og:url'), 'https://tryaeges.com/');
});
