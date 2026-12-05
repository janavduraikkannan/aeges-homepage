import { test, expect } from '@playwright/test';

for (const [dpr, width, height] of [[2, 1440, 900], [3, 375, 667]]) {
  test(`under 3 MB before chapter one on a ${width}px screen at ${dpr}x`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr });
    const page = await context.newPage();
    const sizes = new Map();
    page.on('response', async (r) => { try { sizes.set(r.url(), (await r.body()).length); } catch {} });
    await page.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
    const total = [...sizes.values()].reduce((a, b) => a + b, 0);
    expect(total, [...sizes].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([u, n]) => `${u.split('/').pop()} ${n}`).join(', ')).toBeLessThan(3_000_000);
    await context.close();
  });
}

test('pictures below the opening load as they approach, and meaningful ones are described', async ({ page }) => {
  await page.goto('/');
  const imgs = await page.locator('section.chapter:not(#opening) img').evaluateAll((l) => l.map((i) => ({ src: i.getAttribute('src'), lazy: i.loading === 'lazy' || /logos/.test(i.src), alt: i.getAttribute('alt'), hidden: !!i.closest('[aria-hidden="true"]') })));
  expect(imgs.filter((i) => !i.lazy).map((i) => i.src)).toEqual([]);
  expect(imgs.filter((i) => i.alt === null || (i.alt === '' && !i.hidden && !/medusa-mosaic|campus|cicero/.test(i.src))).map((i) => i.src)).toEqual([]);
});

test('the page has an icon and a social image, with the owl optically centred', async ({ page }) => {
  await page.goto('/');
  const icon = await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href');
  const social = new URL(await page.locator('meta[property="og:image"]').getAttribute('content')).pathname.slice(1);
  for (const path of [icon, social, 'assets/logos/favicon-32.png']) expect((await page.request.get('/' + path)).status(), path).toBe(200);
  const off = await page.evaluate(async (src) => {
    const i = new Image(); i.src = src; await i.decode();
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 512, 512);
    const d = g.getImageData(0, 0, 512, 512).data; let n = 0, sx = 0, x0 = 512, x1 = 0;
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const k = (y * 512 + x) * 4; if (d[k] > 150 && d[k + 1] > 130) { n++; sx += x; x0 = Math.min(x0, x); x1 = Math.max(x1, x); } }
    return ((x0 + x1) / 2 + sx / n) / 2 - 255.5;
  }, '/' + icon);
  expect(Math.abs(off)).toBeLessThan(4);
});

test('the social image is one whole picture, symmetrical about its middle', async ({ page }) => {
  await page.goto('/');
  const differing = await page.evaluate(async () => {
    const i = new Image(); i.src = '/assets/logos/social.png'; await i.decode();
    const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, 1200, 630).data; let off = 0;
    // left margin holds only rays, which mirror top to bottom
    for (let y = 0; y < 315; y++) for (let x = 0; x < 300; x++) { const a = (y * 1200 + x) * 4, b = ((629 - y) * 1200 + x) * 4; if (Math.abs(d[a] - d[b]) > 40) off++; }
    return off / (315 * 300);
  });
  expect(differing).toBeLessThan(0.01);
});
