// Builds the favicon and social image from the owl, centred optically:
// halfway between the centre of its bounding box and its centre of mass.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('..', import.meta.url);
const logos = (name) => new URL(`site/assets/logos/${name}`, root);
const owl = readFileSync(new URL('logos/aeges-owl.svg', root), 'utf8');
const paths = owl.slice(owl.indexOf('<g '), owl.lastIndexOf('</svg>')).replace('fill="#000000"', 'fill="#e9ddc4"');

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
const centre = await page.evaluate(async (svg) => {
  const image = new Image(); image.src = 'data:image/svg+xml;base64,' + btoa(svg); await image.decode();
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1000;
  const g = canvas.getContext('2d'); g.drawImage(image, 0, 0, 1000, 1000);
  const data = g.getImageData(0, 0, 1000, 1000).data;
  let n = 0, sx = 0, sy = 0, x0 = 1000, x1 = 0, y0 = 1000, y1 = 0;
  for (let y = 0; y < 1000; y++) for (let x = 0; x < 1000; x++) if (data[(y * 1000 + x) * 4 + 3] > 127) {
    n++; sx += x; sy += y; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { x: ((x0 + x1) / 2 + sx / n) / 2, y: ((y0 + y1) / 2 + sy / n) / 2 };
}, owl);

const mark = (cx, cy, scale) => `<g transform="translate(${cx} ${cy}) scale(${scale}) translate(${(-centre.x).toFixed(1)} ${(-centre.y).toFixed(1)})">${paths}</g>`;
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><rect width="1000" height="1000" rx="230" fill="#0b0a09"/>${mark(500, 500, 0.86)}</svg>\n`;
writeFileSync(logos('favicon.svg'), favicon);

const rays = Array.from({ length: 90 }, (_, i) => `<path d="M600 315L${(600 + 900 * Math.cos(i * Math.PI / 45)).toFixed(1)} ${(315 + 900 * Math.sin(i * Math.PI / 45)).toFixed(1)}"/>`).join('');
const social = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630"><rect width="1200" height="630" fill="#0b0a09"/><g stroke="#c9a24a" stroke-width="1.4" opacity="0.4">${rays}</g><circle cx="600" cy="315" r="262" fill="#0b0a09" stroke="#e9ddc4" stroke-width="2"/><circle cx="600" cy="315" r="248" fill="none" stroke="#e9ddc4"/>${mark(600, 315, 0.46)}</svg>`;

for (const [svg, width, height, name] of [[favicon, 32, 32, 'favicon-32.png'], [social, 1200, 630, 'social.png']]) {
  // a fresh page for each size: resizing a used one can leave stale tiles in the shot
  const sheet = await browser.newPage({ viewport: { width, height } });
  await sheet.setContent(`<style>*{margin:0}svg{display:block;width:${width}px;height:${height}px}</style>${svg}`);
  await sheet.screenshot({ path: logos(name).pathname, omitBackground: true });
  await sheet.close();
}
await browser.close();
console.log('optical centre', centre.x.toFixed(1), centre.y.toFixed(1));
