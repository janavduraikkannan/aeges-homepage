import { cpSync, mkdirSync, readdirSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
for (const d of ['site/vendor', 'site/assets/fonts', 'site/assets/logos']) mkdirSync(root + d, { recursive: true });
for (const f of ['gsap.min.js', 'ScrollTrigger.min.js']) cpSync(`${root}node_modules/gsap/dist/${f}`, `${root}site/vendor/${f}`);
for (const family of ['eb-garamond', 'cinzel']) {
  const dir = `${root}node_modules/@fontsource/${family}`;
  const files = readdirSync(`${dir}/files`).filter((f) => /-latin(-ext)?-(400|500|600|700)-(normal|italic)\.woff2$/.test(f));
  for (const f of files) cpSync(`${dir}/files/${f}`, `${root}site/assets/fonts/${f}`);
  cpSync(`${dir}/LICENSE`, `${root}site/assets/fonts/LICENSE-${family}.txt`);
}
cpSync(`${root}logos`, `${root}site/assets/logos`, { recursive: true, filter: (s) => !s.endsWith('.DS_Store') });
