import { test, expect } from '@playwright/test';

const settle = (page, ms = 600) => page.waitForTimeout(ms);
const ready = async (page, url = '/') => { await page.goto(url); await page.waitForFunction(() => document.documentElement.dataset.mode); await page.evaluate(() => document.fonts.ready); await settle(page); };
const opacity = (page, sel) => page.locator(sel).first().evaluate((el) => { let o = 1; for (let n = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; });
const shown = async (page, id) => {
  await expect(page.locator(`.chip[href="#${id}"]`)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator(`#${id} h2`)).toBeInViewport();
  expect(await opacity(page, `#${id} h2`), `${id} heading`).toBeGreaterThan(0.95);
  expect(await opacity(page, `#${id} .plate:last-child`), `${id} last plate`).toBeGreaterThan(0.95);
};

test('reloading in a later chapter comes back to it', async ({ page }) => {
  await ready(page);
  for (const id of ['tabularium', 'aegis']) {
    await page.locator(`.chip[href="#${id}"]`).click(); await settle(page);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.mode); await settle(page, 1200);
    await shown(page, id);
  }
});

for (const [from, id, to] of [
  [{ width: 1440, height: 900 }, 'aegis', { width: 1440, height: 860 }],
  [{ width: 1440, height: 900 }, 'tributum', { width: 1200, height: 900 }],
  [{ width: 1440, height: 900 }, 'concilium', { width: 1280, height: 650 }],
  [{ width: 1280, height: 650 }, 'tabulae', { width: 1440, height: 900 }]
]) {
  test(`resizing ${from.width}x${from.height} to ${to.width}x${to.height} keeps ${id} on screen`, async ({ page }) => {
    await page.setViewportSize(from);
    await ready(page);
    await page.locator(`.chip[href="#${id}"]`).click(); await settle(page);
    await page.setViewportSize(to); await settle(page, 1200);
    await shown(page, id);
  });
}

test('a phone toolbar sliding away does not rebuild the page', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 750 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await ready(page, 'http://127.0.0.1:4173/');
  await page.evaluate(() => { document.querySelector('.pin-spacer').dataset.kept = '1'; });
  await page.setViewportSize({ width: 390, height: 664 }); await settle(page);
  await expect(page.locator('.pin-spacer[data-kept]')).toHaveCount(1);
  await page.setViewportSize({ width: 750, height: 390 }); await settle(page);
  await expect(page.locator('.pin-spacer[data-kept]')).toHaveCount(0);
  await context.close();
});

for (const size of [{ width: 667, height: 375 }, { width: 844, height: 390 }]) {
  test(`the opening fits a phone on its side at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await ready(page);
    for (const sel of ['#opening .wordmark', '#opening .tagline', '#opening .lede']) await expect(page.locator(sel), sel).toBeInViewport({ ratio: 0.99 });
    const minerva = await page.locator('#opening .pallas img').boundingBox();
    expect(minerva.height).toBeGreaterThan(150);
    const lede = await page.locator('#opening .lede').boundingBox();
    const chips = await page.locator('nav .chip').evaluateAll((l) => l.map((c) => c.getBoundingClientRect().toJSON()));
    expect(chips.filter((c) => lede.x < c.right && lede.x + lede.width > c.left && lede.y < c.bottom && lede.y + lede.height > c.top)).toEqual([]);
  });
}

test('a small scroll on a screen too short to hold the opening is left where it is', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 375, height: 420 });
  await ready(page);
  await expect(page.locator('#opening')).toHaveAttribute('data-flow', '');
  await page.mouse.move(200, 200); await page.mouse.wheel(0, 50);
  await settle(page, 1600);
  expect(Math.abs(await page.evaluate(() => scrollY) - 50)).toBeLessThan(10);
});

for (const size of [{ width: 844, height: 390 }, { width: 1280, height: 420 }, { width: 1440, height: 900 }]) {
  test(`no chip sits on another at ${size.width}x${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await ready(page);
    const boxes = await page.locator('nav .chip').evaluateAll((l) => l.map((c) => ({ n: c.getAttribute('href') || 'signin', ...c.getBoundingClientRect().toJSON() })));
    const bad = [];
    boxes.forEach((a, i) => { if (a.top < 0 || a.bottom > size.height) bad.push(`${a.n} off screen`); for (const b of boxes.slice(i + 1)) if (a.left < b.right && a.right > b.left && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5) bad.push(`${a.n} on ${b.n}`); });
    expect(bad).toEqual([]);
  });
}

test('keyboard focus shows on the large finale button', async ({ page }) => {
  await ready(page);
  await page.locator('#finale .seal').focus(); await settle(page);
  const s = await page.locator('#finale .seal').evaluate((e) => { const c = getComputedStyle(e); return { style: c.outlineStyle, ring: c.outlineColor, face: c.backgroundColor }; });
  expect(s.style).toBe('solid');
  expect(s.ring).not.toBe(s.face);
});
