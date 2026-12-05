export const CHAPTERS = ['opening', 'cursus', 'concilium', 'tabulae', 'tributum', 'tabularium', 'aegis', 'finale'];
const TEXT = ['id', 'title', 'artist', 'date', 'institution', 'sourceUrl', 'fileUrl', 'alt'];
const ONE_OF = { license: ['CC0', 'PD'], chapter: CHAPTERS, nudity: ['none', 'covered'], gore: ['none', 'classical', 'owner-approved'] };

export function validateManifest(entries) {
  const errors = [];
  const seen = new Set();
  for (const e of entries) {
    const at = e.id ?? '(no id)';
    for (const k of TEXT) if (typeof e[k] !== 'string' || !e[k].trim()) errors.push(`${at}: missing ${k}`);
    for (const [k, ok] of Object.entries(ONE_OF)) if (!ok.includes(e[k])) errors.push(`${at}: bad ${k} "${e[k]}"`);
    for (const k of ['edits', 'outputs']) if (!Array.isArray(e[k])) errors.push(`${at}: ${k} must be a list`);
    if (e.nudity === 'covered' && !e.edits?.some((x) => x.includes('cover'))) errors.push(`${at}: covered entry has no cover edit`);
    if (seen.has(e.id)) errors.push(`${at}: duplicate id`);
    seen.add(e.id);
  }
  return errors;
}
