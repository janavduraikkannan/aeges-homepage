import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const entries = JSON.parse(readFileSync(new URL('../../art/manifest.json', import.meta.url), 'utf8'));
test.use({ javaScriptEnabled: false });

test('every artwork is credited with title, artist and source link, without JavaScript', async ({ page }) => {
  await page.goto('/');
  const credits = page.locator('#finale .credits');
  for (const e of entries.filter((x) => x.outputs.length)) {
    const item = credits.locator('li', { has: page.locator(`a[href="${e.sourceUrl}"]`) }).filter({ hasText: e.title });
    await expect(item, e.id).toContainText(e.artist);
  }
});
