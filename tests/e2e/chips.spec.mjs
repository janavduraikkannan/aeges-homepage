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

test('both Sign up / Log in buttons lead to the app', async ({ page }) => {
  await page.route('https://app.tryaeges.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'app' }));
  for (const selector of ['.chips .signin', '#finale .seal']) {
    await page.goto('/');
    const link = page.locator(selector);
    await expect(link).toHaveText('Sign up / Log in');
    await expect(link).toHaveAttribute('href', 'https://app.tryaeges.com/');
    await link.click();
    await expect(page).toHaveURL('https://app.tryaeges.com/');
  }
});

test('the page leaves while the burst is still showing', async ({ page }) => {
  await page.route('**/departed', (route) => route.fulfill({ contentType: 'text/html', body: 'departed' }));
  await page.goto('/');
  await page.evaluate(() => {
    document.querySelector('.chips .signin').href = '/departed'; // same origin, so the note below survives the trip
    let clicked;
    addEventListener('click', () => { clicked = performance.now(); }, true);
    addEventListener('pagehide', () => {
      const burst = document.querySelector('.burst');
      sessionStorage.setItem('leaving', JSON.stringify({ after: performance.now() - clicked, opacity: burst ? Number(getComputedStyle(burst).opacity) : 0 }));
    });
  });
  await page.locator('.chips .signin').click();
  await expect(page).toHaveURL(/\/departed$/);
  const seen = JSON.parse(await page.evaluate(() => sessionStorage.getItem('leaving')));
  expect(seen.after).toBeGreaterThanOrEqual(100);
  expect(seen.after).toBeLessThan(500);
  expect(seen.opacity).toBeGreaterThan(0.05);
});

test('the keyboard reaches every chip and shows where it is', async ({ page, browserName }) => {
  await page.goto('/');
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'; // Safari's own default: plain Tab passes over links
  const seen = new Set();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press(tab);
    const f = await page.evaluate(() => { const el = document.activeElement, s = getComputedStyle(el); return { chip: el.classList.contains('chip'), name: el.getAttribute('href'), style: s.outlineStyle, offset: parseFloat(s.outlineOffset) }; });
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
