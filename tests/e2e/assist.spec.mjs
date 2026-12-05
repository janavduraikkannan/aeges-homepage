import { test, expect } from '@playwright/test';

const ready = async (page) => { await page.goto('/'); await page.waitForFunction(() => document.documentElement.dataset.mode); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400); await page.mouse.move(700, 450); };
const y = (page) => page.evaluate(() => scrollY);
const cover = (page) => page.evaluate(() => Number(document.querySelector('#cover')?.dataset.amount ?? 0));
const still = async (page) => { let last = -1; for (let i = 0; i < 40; i++) { await page.waitForTimeout(250); const now = await y(page); if (now === last) return now; last = now; } return last; };
// A trackpad gesture: many small deltas close together.
const swipe = async (page, dx, dy, n = 12) => { for (let i = 0; i < n; i++) { await page.mouse.wheel(dx, dy); await page.waitForTimeout(16); } };

test.use({ viewport: { width: 1440, height: 900 } });

test('a swipe that stops mid-transition glides into the next chapter, and back up again', async ({ page }) => {
  await ready(page);
  await swipe(page, 0, 70); // 840px: partway through the opening
  const landed = await still(page);
  expect(landed).toBeGreaterThan(1800);
  expect(await cover(page)).toBe(0);
  await expect(page.locator('#cursus h2')).toBeInViewport();
  await swipe(page, 0, -40);
  expect(await still(page)).toBe(0);
});

test('the frieze comes to rest with a panel aligned, and sideways swipes move it', async ({ page }) => {
  await ready(page);
  await page.locator('.chip[href="#cursus"]').click();
  await page.waitForTimeout(500);
  const offsets = () => page.evaluate(() => { const f = document.querySelector('#cursus .frame').getBoundingClientRect(); const pad = parseFloat(getComputedStyle(document.querySelector('#cursus .frame')).paddingLeft); return [...document.querySelectorAll('#cursus .track .plate')].map((p) => p.getBoundingClientRect().left - f.left - pad); });
  const start = await y(page);
  await page.mouse.move(700, 450);
  await swipe(page, 40, 0, 10);
  expect(await still(page)).toBeGreaterThan(start + 200);
  await page.waitForTimeout(500);
  expect(Math.min(...(await offsets()).map(Math.abs))).toBeLessThan(12);
});

test('new input stops the glide at once', async ({ page }) => {
  await ready(page);
  await swipe(page, 0, 70);
  await page.waitForTimeout(450); // the glide is under way
  await page.keyboard.press('Shift');
  const a = await y(page);
  await page.waitForTimeout(80);
  expect(Math.abs((await y(page)) - a)).toBeLessThan(2);
});

test('reduced motion never moves the page on its own', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
  await swipe(page, 0, 40);
  const a = await still(page);
  expect(a).toBeGreaterThan(300);
  expect(a).toBeLessThan(600);
});
