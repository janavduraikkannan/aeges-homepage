// Writes the art credits from art/manifest.json into the page, so they need no JavaScript.
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderCredits(entries) {
  return entries.filter((e) => e.outputs.length).map((e) =>
    `    <li><p><a href="${escape(e.sourceUrl)}" rel="noopener"><em>${escape(e.title)}</em></a>, ${escape(e.artist)}, ${escape(e.date)}. ${escape(e.institution)}. ${e.license === 'PD' ? 'Public domain' : 'CC0'}. Edits: ${escape(e.edits.join('; ') || 'none')}.</p></li>`).join('\n');
}

export function writeCredits(html, entries) {
  return html.replace(/<!-- credits -->[\s\S]*<!-- \/credits -->/, () => `<!-- credits -->\n${renderCredits(entries)}\n<!-- /credits -->`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const page = new URL('site/index.html', root);
  writeFileSync(page, writeCredits(readFileSync(page, 'utf8'), JSON.parse(readFileSync(new URL('art/manifest.json', root), 'utf8'))));
}
