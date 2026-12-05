import { test, expect } from '@playwright/test';

const ratio = (loc) => loc.evaluate((el) => {
  const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  let back = el; while (back && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(back).backgroundColor)) back = back.parentElement;
  const [a, b] = [lum(getComputedStyle(el).color), lum(getComputedStyle(back ?? document.documentElement).backgroundColor)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
});

test('every chip stays readable while hovered', async ({ page }) => {
  await page.goto('/');
  for (const chip of await page.locator('.chip:not(.home)').all()) {
    await chip.hover();
    await page.waitForTimeout(250);
    expect(await ratio(chip), await chip.textContent()).toBeGreaterThanOrEqual(4.5);
  }
});

test('Latin companions are at least 11px on a phone, and accent headings have contrast', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const sizes = await page.locator('h2 [lang="la"]').evaluateAll((s) => s.map((e) => parseFloat(getComputedStyle(e).fontSize)));
  expect(Math.min(...sizes)).toBeGreaterThanOrEqual(11);
  for (const h of await page.locator('.plate h3').all()) expect(await ratio(h), await h.textContent()).toBeGreaterThanOrEqual(4.5);
});

test('chapter accent text holds contrast even on the brightest part of its painted ground', async ({ page }) => {
  await page.goto('/');
  for (const id of ['concilium', 'tabulae', 'tributum', 'aegis']) {
    const worst = await page.locator(`#${id}`).evaluate((s) => {
      const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ground = Math.max(...getComputedStyle(s.querySelector('.stage')).backgroundImage.match(/rgb\([^)]+\)/g).map(lum));
      const probe = document.createElement('span'); probe.style.color = 'var(--accent)'; s.append(probe);
      const ink = lum(getComputedStyle(probe).color); probe.remove();
      return (ink + 0.05) / (ground + 0.05);
    });
    expect(worst, id).toBeGreaterThanOrEqual(4.5);
  }
});
