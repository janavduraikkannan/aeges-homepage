import { test, expect } from '@playwright/test';

const IDS = ['opening', 'cursus', 'concilium', 'tabulae', 'tributum', 'tabularium', 'aegis', 'finale'];
const FACTS = {
  opening: [/An Extremely Good Extemp System/i, /NSDA Extemporaneous Speaking/],
  cursus: ['4:00', '5:00', '7:30', '2:00', '30:00', 'Debrief', /guidelines/i, /six searches/i],
  concilium: ['Perplexity', 'Gemini', 'Grok', 'Claude', 'December 2026'],
  tabulae: ['Show what was sent', /version/i, /export/i, /ships with/i],
  tributum: ['$0.20–0.40', 'December 2026', /demo mode/i, /rough estimate/i],
  tabularium: ['Topics', 'Honcho', /search/i],
  aegis: ['AI summary · not citable', /Tournament mode/i, /responsib/i, 'December 2026'],
  finale: ['Sign up / Log in']
};

test.use({ javaScriptEnabled: false });

test('without JavaScript every chapter is present, in order, with its facts readable', async ({ page }) => {
  await page.goto('/');
  expect(await page.locator('section.chapter').evaluateAll((s) => s.map((x) => x.id))).toEqual(IDS);
  for (const [id, facts] of Object.entries(FACTS)) {
    const section = page.locator(`#${id}`);
    await expect(section.locator('h1, h2').first()).toBeVisible();
    for (const fact of facts) await expect(section).toContainText(fact);
  }
});

test('each chapter heading pairs English with Latin', async ({ page }) => {
  await page.goto('/');
  const latin = await page.locator('section.chapter:not(#opening):not(#finale) h2 [lang="la"]').allTextContents();
  expect(latin.map((s) => s.trim())).toEqual(['Cursus', 'Concilium', 'Tabulae', 'Tributum', 'Tabularium', 'Aegis']);
});

test('nothing promises a download or repository, and nothing leaves this machine', async ({ page }) => {
  const outside = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:4173/') && !r.url().startsWith('data:')) outside.push(r.url()); });
  const missing = [];
  page.on('response', (r) => { if (r.status() >= 400) missing.push(r.url()); });
  await page.goto('/', { waitUntil: 'networkidle' });
  const text = await page.locator('body').innerText();
  expect(text).not.toMatch(/download aeges|github|app store/i);
  expect(outside).toEqual([]);
  expect(missing).toEqual([]);
});
