import { test, expect } from '@playwright/test';

const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 250)))));
const ready = async (page, url = '/') => { await page.goto(url); await page.waitForFunction(() => document.documentElement.dataset.mode); await page.evaluate(() => document.fonts.ready); await settle(page); };
const cover = (page) => page.evaluate(() => Number(document.querySelector('#cover')?.dataset.amount ?? 0));
const go = async (page, f) => { await page.evaluate((x) => scrollTo(0, x * (document.documentElement.scrollHeight - innerHeight)), f); await settle(page); };
// Opacity multiplied up the tree: a heading faded by any parent counts as hidden.
const opacity = (page, sel) => page.locator(sel).first().evaluate((el) => { let o = 1; for (let n = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; });
const spacers = (page) => page.locator('.pin-spacer').count();

test('jumping to the end, back, and reloading mid-page leaves no cover stuck', async ({ page }) => {
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  await go(page, 1);
  expect(await cover(page)).toBe(0);
  await expect(page.locator('#finale .credits li').last()).toBeInViewport();
  await page.locator('#finale h2').scrollIntoViewIfNeeded();
  await settle(page);
  await expect(page.locator('#finale h2')).toBeInViewport();
  expect(await opacity(page, '#finale h2')).toBeGreaterThan(0.95);
  await go(page, 0);
  expect(await cover(page)).toBe(0);
  expect(await opacity(page, '#opening h1')).toBeGreaterThan(0.95);
  await page.locator('.chip[href="#tributum"]').click();
  await settle(page);
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.mode);
  await settle(page); await settle(page);
  expect(await cover(page)).toBe(0);
  await expect(page.locator('#tributum h2')).toBeInViewport();
  expect(await opacity(page, '#tributum h2')).toBeGreaterThan(0.95);
  expect(errors).toEqual([]);
});

test('every chip lands on a fully revealed chapter with no cover', async ({ page }) => {
  await ready(page);
  for (const id of ['cursus', 'concilium', 'tabulae', 'tributum', 'tabularium', 'aegis']) {
    await page.locator(`.chip[href="#${id}"]`).click();
    await settle(page);
    expect(await cover(page), id).toBe(0);
    expect(await opacity(page, `#${id} h2`), id).toBeGreaterThan(0.95);
    expect(await opacity(page, `#${id} .plate:last-child`), id).toBeGreaterThan(0.95);
    await expect(page.locator(`.chip[href="#${id}"]`)).toHaveAttribute('aria-current', 'true');
  }
});

test('a transition covers the screen at its midpoint and reverses', async ({ page }) => {
  await ready(page);
  const seam = await page.evaluate(() => document.querySelector('#cursus').getBoundingClientRect().top + scrollY - innerHeight / 2);
  const at = async (y) => { await page.evaluate((v) => scrollTo(0, v), y); await settle(page); return cover(page); };
  expect(await at(seam)).toBeGreaterThan(0.97);
  expect(await at(0)).toBe(0);
  expect(await at(seam)).toBeGreaterThan(0.97);
});

test('crossing the breakpoint rebuilds once', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await ready(page);
  const wide = await spacers(page);
  expect(wide).toBeGreaterThan(0);
  const perChapter = () => page.locator('section.chapter').evaluateAll((s) => Math.max(...s.map((x) => x.querySelectorAll('.pin-spacer').length)));
  expect(await perChapter()).toBe(1);
  for (const width of [700, 1200]) { await page.setViewportSize({ width, height: 900 }); await page.waitForTimeout(500); await settle(page); expect(await perChapter()).toBeLessThanOrEqual(1); }
  expect(await spacers(page)).toBe(wide);
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'full');
});

test('tabbing to the finale from the top leaves the button fully visible', async ({ page }) => {
  await ready(page);
  await page.locator('#finale .seal').focus();
  await settle(page);
  await expect(page.locator('#finale .seal')).toBeInViewport({ ratio: 0.99 });
  expect(await opacity(page, '#finale .seal')).toBeGreaterThan(0.95);
  expect(await cover(page)).toBe(0);
});

test('reduced motion pins nothing and shows every heading', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'still');
  expect(await spacers(page)).toBe(0);
  for (const id of ['cursus', 'concilium', 'tabulae', 'tributum', 'tabularium', 'aegis', 'finale']) expect(await opacity(page, `#${id} h2`)).toBe(1);
  await go(page, 0.37);
  expect(await cover(page)).toBe(0);
});

for (const [name, setup] of [
  ['without WebGL', (page) => page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; })],
  ['with every image blocked', (page) => page.route(/\.(webp|svg|png|jpg)$/, (r) => r.abort())]
]) {
  test(`${name}, chapters stay readable and nothing throws`, async ({ page }) => {
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await setup(page);
    await ready(page);
    for (const id of ['cursus', 'aegis']) {
      await page.locator(`.chip[href="#${id}"]`).click(); await settle(page);
      await expect(page.locator(`#${id} h2`)).toBeInViewport();
      expect(await opacity(page, `#${id} h2`)).toBeGreaterThan(0.95);
    }
    const seam = await page.evaluate(() => document.querySelector('#concilium').getBoundingClientRect().top + scrollY - innerHeight / 2);
    await page.evaluate((v) => scrollTo(0, v), seam); await settle(page);
    expect(await cover(page)).toBeGreaterThan(0.97);
    expect(errors).toEqual([]);
  });
}
