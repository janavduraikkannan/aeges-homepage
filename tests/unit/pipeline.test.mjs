import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const repo = new URL('../..', import.meta.url).pathname;
const py = (args) => spawnSync('uv', ['run', '--quiet', '--project', join(repo, 'tools'), 'python', ...args], { encoding: 'utf8' });

function fixture(ops) {
  const root = mkdtempSync(join(tmpdir(), 'aeges-'));
  for (const d of ['art/source', 'art/recipes', 'site/assets/art']) mkdirSync(join(root, d), { recursive: true });
  const base = { title: 't', artist: 'a', date: 'd', institution: 'i', sourceUrl: 's', fileUrl: 'f', license: 'CC0', chapter: 'opening', gore: 'none', alt: 'x', edits: [], outputs: [] };
  writeFileSync(join(root, 'art/manifest.json'), JSON.stringify([
    { ...base, id: 'figure', nudity: 'covered', edits: ['covered with leaf'] },
    { ...base, id: 'leaf', nudity: 'none' }
  ]));
  const made = py(['-c', `from PIL import Image\nImage.new('RGB',(400,600),(200,180,150)).save(r'${root}/art/source/figure.png')\nImage.new('RGBA',(50,50),(0,255,0,255)).save(r'${root}/art/source/leaf.png')`]);
  assert.equal(made.status, 0, made.stderr);
  writeFileSync(join(root, 'art/recipes/figure.json'), JSON.stringify(ops));
  return root;
}
const run = (root) => py([join(repo, 'tools/process.py'), 'figure', '--root', root]);
const exportOp = { op: 'export', name: 'figure', widths: [200, 900] };
const cover = { op: 'cover', leaf: 'leaf', x: 0.5, y: 0.5, scale: 0.4, rotate: 0 };

test('covered entry without a cover op refuses to export', () => {
  const root = fixture([exportOp]);
  const r = run(root);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /cover/);
  assert.equal(existsSync(join(root, 'site/assets/art/figure-200.webp')), false);
});

test('cover after export is still refused', () => {
  assert.notEqual(run(fixture([exportOp, cover])).status, 0);
});

test('covered entry exports baked pixels, never upscales, records outputs', () => {
  const root = fixture([cover, exportOp]);
  const r = run(root);
  assert.equal(r.status, 0, r.stderr);
  const out = join(root, 'site/assets/art');
  assert.ok(existsSync(join(out, 'figure-200.webp')));
  assert.ok(existsSync(join(out, 'figure-400.webp')));
  assert.equal(existsSync(join(out, 'figure-900.webp')), false);
  const px = py(['-c', `from PIL import Image\nprint(Image.open(r'${out}/figure-400.webp').convert('RGB').getpixel((200,300)))`]);
  const [red, green] = px.stdout.match(/\d+/g).map(Number);
  assert.ok(green > 200 && red < 60, px.stdout);
  const manifest = JSON.parse(readFileSync(join(out, 'manifest.json')));
  assert.deepEqual(manifest[0].outputs, ['figure-200.webp', 'figure-400.webp']);
});

test('a covering can be toned to match the plate', () => {
  const root = fixture([{ ...cover, tone: 'silver' }, exportOp]);
  assert.equal(run(root).status, 0);
  const px = py(['-c', `from PIL import Image\nprint(Image.open(r'${root}/site/assets/art/figure-400.webp').convert('RGB').getpixel((200,300)))`]);
  const [r, g, b] = px.stdout.match(/\d+/g).map(Number);
  assert.ok(Math.abs(r - g) < 15 && Math.abs(g - b) < 15, px.stdout);
});

test('a branch makes a detail without changing the main image', () => {
  const root = fixture([cover, { op: 'branch', ops: [{ op: 'crop', box: [0, 0, 0.25, 0.25] }, { op: 'export', name: 'detail', widths: [100] }] }, exportOp]);
  const r = run(root);
  assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(readFileSync(join(root, 'site/assets/art/manifest.json')));
  assert.deepEqual(m[0].outputs, ['detail-100.webp', 'figure-200.webp', 'figure-400.webp']);
});

test('a branch cannot export a covered work before it is covered', () => {
  const r = run(fixture([{ op: 'branch', ops: [exportOp] }, cover]));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /without a cover op/);
});

test('plug makes the gaps inside a covering leaf solid', () => {
  const root = fixture([cover, exportOp]);
  const made = py(['-c', `from PIL import Image\nim=Image.new('RGBA',(50,50),(0,255,0,255))\nim.paste((0,0,0,0),(20,20,30,30))\nim.save(r'${root}/art/source/leaf.png')`]);
  assert.equal(made.status, 0, made.stderr);
  writeFileSync(join(root, 'art/recipes/leaf.json'), JSON.stringify([{ op: 'plug', points: [[0.3, 0.3], [0.7, 0.3], [0.7, 0.7], [0.3, 0.7]] }]));
  assert.equal(run(root).status, 0);
  const px = py(['-c', `from PIL import Image\nprint(Image.open(r'${root}/site/assets/art/figure-400.webp').convert('RGB').getpixel((200,300)))`]);
  const [r, g] = px.stdout.match(/\d+/g).map(Number);
  assert.ok(g > 200 && r < 60, px.stdout);
});

test('the shipped covering leaf has no gap near its centre', () => {
  const leaf = join(repo, 'site/assets/art/figleaf-480.webp');
  const r = py(['-c', `from PIL import Image\nim=Image.open(r'${leaf}').convert('RGBA');w,h=im.size\nprint(im.getchannel('A').crop((int(w*.34),int(h*.42),int(w*.66),int(h*.66))).getextrema()[0])`]);
  assert.ok(Number(r.stdout) > 250, `lowest alpha ${r.stdout}${r.stderr}`);
});

test('contact sheet keeps every picture inside its own folder', () => {
  const root = fixture([cover, exportOp]);
  assert.equal(run(root).status, 0);
  const r = py([join(repo, 'tools/contact_sheet.py'), '--root', root]);
  assert.equal(r.status, 0, r.stderr);
  const dir = join(root, 'art/preview');
  const refs = [...readFileSync(join(dir, 'contact.html'), 'utf8').matchAll(/<(?:img [^>]*src|a href)='([^']+\.(?:webp|jpg))'/g)].map((m) => m[1]);
  assert.ok(refs.length > 0);
  for (const ref of refs) {
    assert.ok(!ref.startsWith('/') && !ref.includes('..'), ref);
    assert.ok(existsSync(join(dir, ref)), ref);
  }
});
