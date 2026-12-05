import { test, expect } from '@playwright/test';

const inView = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; });

for (const size of [{ width: 1440, height: 900 }, { width: 375, height: 667 }]) {
  test(`chips stay on screen at top, middle and bottom (${size.width})`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/');
    const chips = page.locator('.chip');
    expect(await chips.count()).toBe(8);
    for (const at of [0, 0.5, 1]) {
      await page.evaluate((f) => scrollTo(0, f * (document.documentElement.scrollHeight - innerHeight)), at);
      for (let i = 0; i < 8; i++) expect(await inView(chips.nth(i)), `chip ${i} at ${at}`).toBe(true);
    }
  });
}

test('a chapter chip brings its heading into view and becomes current', async ({ page }) => {
  await page.goto('/');
  const chip = page.locator('.chip[href="#tributum"]');
  await chip.click();
  await expect(page.locator('#tributum h2')).toBeInViewport();
  await expect(chip).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('.chip[aria-current]')).toHaveCount(1);
});

test('Sign up / Log in strikes and goes nowhere', async ({ page }) => {
  await page.goto('/');
  const button = page.locator('.chips .signin');
  await expect(button).toHaveText('Sign up / Log in');
  const url = page.url();
  await button.click();
  await expect(button).toHaveAttribute('data-striking', /.*/);
  await expect(button).not.toHaveAttribute('data-striking', /.*/, { timeout: 1000 });
  await button.press('Enter');
  await expect(button).toHaveAttribute('data-striking', /.*/);
  for (let i = 0; i < 5; i++) await button.click();
  await expect(page.locator('.burst')).toHaveCount(1);
  await expect(page.locator('.burst')).toHaveCount(0, { timeout: 1500 });
  expect(page.url()).toBe(url);
});

test('the large finale button strikes too', async ({ page }) => {
  await page.goto('/');
  const button = page.locator('#finale .seal');
  await button.click();
  await expect(button).toHaveAttribute('data-striking', /.*/);
});

test('the keyboard reaches every chip and shows where it is', async ({ page, browserName }) => {
  await page.goto('/');
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'; // Safari's own default: plain Tab passes over links
  const seen = new Set();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press(tab);
    const f = await page.evaluate(() => { const el = document.activeElement, s = getComputedStyle(el); return { chip: el.classList.contains('chip'), name: el.getAttribute('href') || 'signin', style: s.outlineStyle, offset: parseFloat(s.outlineOffset) }; });
    expect(f.chip).toBe(true);
    expect(f.style).not.toBe('none');
    expect(f.offset).toBeLessThan(0);
    seen.add(f.name);
  }
  expect(seen.size).toBe(8);
});

test('focusing something inside a chapter puts it on screen', async ({ page }) => {
  await page.goto('/');
  await page.locator('#finale .seal').focus();
  await expect(page.locator('#finale .seal')).toBeInViewport({ ratio: 0.99 });
});

test('chips do not cover chapter text', async ({ page }) => {
  for (const size of [{ width: 1280, height: 650 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    await page.goto('/');
    const right = await page.evaluate(() => Math.max(...[...document.querySelectorAll('nav .chip')].filter((c) => c.getBoundingClientRect().left < 100 && c.getBoundingClientRect().top > 80).map((c) => c.getBoundingClientRect().right)));
    const left = await page.evaluate(() => Math.min(...[...document.querySelectorAll('.chapter:not(#opening):not(#finale) :is(h2, .lede, .plate)')].map((e) => e.getBoundingClientRect().left)));
    expect(left).toBeGreaterThanOrEqual(right);
  }
});
