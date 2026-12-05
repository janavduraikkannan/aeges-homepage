import { test, expect } from '@playwright/test';

export const BUILT = ['opening', 'cursus', 'concilium', 'tabulae', 'tributum', 'tabularium', 'aegis', 'finale'];
const SIZES = [{ width: 1440, height: 900 }, { width: 1280, height: 650 }, { width: 375, height: 667 }, { width: 820, height: 1180 }];

const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60)))));
const ready = async (page, url = '/') => { await page.goto(url); await page.waitForFunction(() => document.documentElement.dataset.mode); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300); };

// Runs in the page: which of the chapter's texts can be read right now, in full and uncovered?
const readable = (id) => {
  const texts = [...document.querySelectorAll(`#${id} :is(h1 img, h2, h3, p, cite, .seal)`)].filter((e) => !e.closest('[aria-hidden="true"]') && e.getClientRects().length && getComputedStyle(e).display !== 'none');
  const chips = [...document.querySelectorAll('.chip')].map((c) => c.getBoundingClientRect());
  return texts.map((el) => {
    const r = el.getBoundingClientRect();
    let ok = r.width > 0 && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    let opacity = 1;
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      opacity *= Number(s.opacity);
      if (n !== el && n !== document.body && n !== document.documentElement && /hidden|clip/.test(s.overflow)) {
        const b = n.getBoundingClientRect();
        if (r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 1 || r.bottom > b.bottom + 1) ok = false;
      }
    }
    if (chips.some((c) => r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top)) ok = false;
    if (ok) { const line = el.getClientRects()[0]; const hit = document.elementFromPoint(line.left + line.width / 2, line.top + line.height / 2); if (!hit || !(el === hit || el.contains(hit))) ok = false; }
    return { ok: ok && opacity > 0.9, text: (el.alt || el.textContent).trim().slice(0, 40) };
  });
};

for (const size of SIZES) {
  for (const id of BUILT) {
    test(`${id} is fully readable at ${size.width}x${size.height}`, async ({ page }) => {
      await page.setViewportSize(size);
      await ready(page);
      if (id === 'finale') { await page.evaluate(() => scrollTo(0, document.querySelector('#finale').getBoundingClientRect().top + scrollY)); await page.waitForTimeout(700); }
      else if (id !== 'opening') { await page.locator(`.chip[href="#${id}"]`).click(); await settle(page); }
      const head = await page.evaluate(readable, id);
      expect(head[0].ok, `heading at rest: ${head[0].text}`).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

      const span = await page.locator(`#${id}`).evaluate((s) => ({ top: s.getBoundingClientRect().top + scrollY, height: s.offsetHeight, pinned: s.hasAttribute('data-pinned') }));
      const seen = new Map();
      const note = (list) => list.forEach((x, i) => seen.set(i, { text: x.text, ok: x.ok || seen.get(i)?.ok }));
      if (span.pinned) {
        for (let k = 0; k <= 60; k++) {
          await page.evaluate((y) => scrollTo(0, y), span.top + (k / 60) * (span.height - size.height));
          await settle(page);
          note(await page.evaluate(readable, id));
        }
      } else {
        for (let i = 0; i < head.length; i++) {
          await page.evaluate(([id, i]) => [...document.querySelectorAll(`#${id} :is(h1 img, h2, h3, p, cite, .seal)`)].filter((e) => !e.closest('[aria-hidden="true"]') && e.getClientRects().length)[i].scrollIntoView({ block: 'center' }), [id, i]);
          await settle(page);
          note(await page.evaluate(readable, id));
        }
      }
      expect([...seen.values()].filter((x) => !x.ok).map((x) => x.text)).toEqual([]);
    });
  }
}

test('the opening shows Minerva and the wordmark, with the only owl in the top left', async ({ page }) => {
  await ready(page);
  await expect(page.locator('#opening img[src*="pallas-oval"]')).toBeVisible();
  await expect(page.locator('#opening .wordmark')).toBeVisible();
  await expect(page.locator('#opening img[src*="logos/"]')).toHaveCount(1);
  await expect(page.locator('img[src*="aeges-owl"]')).toHaveCount(1);
  const mid = await page.locator('#opening .intro').evaluate((e) => { const r = e.getBoundingClientRect(); return (r.top + r.bottom) / 2 - innerHeight / 2; });
  expect(Math.abs(mid)).toBeLessThan(12);
});

test('the frieze has five pictured panels in order and travels sideways on a wide screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await ready(page);
  expect(await page.locator('#cursus .panel h3').allTextContents()).toEqual(['Background', 'Points', 'Evidence', 'Outline', 'Memorize']);
  await expect(page.locator('#cursus .panel img')).toHaveCount(5);
  await page.locator('.chip[href="#cursus"]').click(); await settle(page);
  const x = () => page.locator('#cursus .panel').first().evaluate((e) => e.getBoundingClientRect().left);
  const before = await x();
  await page.evaluate(() => scrollBy(0, innerHeight * 1.5)); await settle(page);
  expect(await x()).toBeLessThan(before - 300);
  await expect(page.locator('#cursus')).not.toContainText(/countdown/i);
});

test('art before chapter one stays under 3 MB', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  let bytes = 0;
  page.on('response', async (r) => { try { bytes += (await r.body()).length; } catch {} });
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(bytes).toBeLessThan(3 * 1024 * 1024);
});

test('every wide-screen scene holds still, and the shield swallows the screen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await ready(page);
  for (const id of ['opening', 'cursus', 'concilium', 'tabulae', 'tributum', 'tabularium', 'aegis']) await expect(page.locator(`#${id}`), id).toHaveAttribute('data-pinned', '');
  await page.evaluate(() => { const s = document.getElementById('aegis'); scrollTo(0, s.getBoundingClientRect().top + scrollY + s.offsetHeight - innerHeight - 2); });
  await page.waitForTimeout(900);
  const shield = await page.locator('#aegis .shield').evaluate((e) => ({ o: Number(getComputedStyle(e).opacity), w: e.getBoundingClientRect().width }));
  expect(shield.o).toBeGreaterThan(0.95);
  expect(shield.w).toBeGreaterThan(1440);
});

test('no plate lets its picture spill outside it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await ready(page);
  const spill = await page.locator('#concilium .plate').evaluateAll((p) => p.map((x) => x.querySelector('.art').getBoundingClientRect().right - x.getBoundingClientRect().right));
  expect(Math.max(...spill)).toBeLessThanOrEqual(0);
});
