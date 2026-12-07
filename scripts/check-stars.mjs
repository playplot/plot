// Checks a research batch (data/stars/<region>-<category>.json) before it goes into the game:
// every photo must exist on Wikimedia Commons under a free licence, every person must have an
// English Wikipedia page in "Living people", and nobody may already be in the catalog.
// Usage: node scripts/check-stars.mjs data/stars/mena-music.json
import { readFileSync } from 'node:fs';

const file = process.argv[2];
const batch = JSON.parse(readFileSync(file, 'utf8'));
const catalog = readFileSync(new URL('../packages/core/src/catalog.ts', import.meta.url), 'utf8');
const UA = { 'User-Agent': 'alter-star-check/1.0' };
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const wait = () => new Promise((r) => setTimeout(r, 1000));

async function api(host, params) {
  await wait(); // one request a second
  const q = new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  const r = await fetch(`https://${host}/w/api.php?${q}`, { headers: UA });
  return (await r.json()).query;
}
const chunks = (list, n = 50) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

// Photos: exists + free licence.
const files = [...new Set(batch.stars.flatMap((s) => [s.photo, s.story_photo]).filter(Boolean))];
const licence = {};
for (const part of chunks(files)) {
  const q = await api('commons.wikimedia.org', { action: 'query', prop: 'imageinfo', iiprop: 'extmetadata', titles: part.map((f) => 'File:' + f).join('|') });
  const norm = Object.fromEntries((q.normalized || []).map((n) => [n.to, n.from]));
  for (const p of q.pages) {
    const name = (norm[p.title] || p.title).replace(/^File:/, '');
    const m = p.imageinfo?.[0]?.extmetadata;
    const lic = m?.LicenseShortName?.value || '';
    licence[name] = p.missing ? 'MISSING' : /^(CC BY|CC0|Public domain|PD)/i.test(lic) ? 'ok ' + lic : 'NOT FREE ' + lic;
  }
}
// People: page exists and is in Living people.
const living = {};
for (const part of chunks(batch.stars.map((s) => s.wikipedia_title))) {
  const q = await api('en.wikipedia.org', { action: 'query', prop: 'categories', clcategories: 'Category:Living people', cllimit: 'max', redirects: '1', titles: part.join('|') });
  const back = Object.fromEntries([...(q.normalized || []), ...(q.redirects || [])].map((n) => [n.to, n.from]));
  for (const p of q.pages) {
    let t = p.title;
    while (back[t]) t = back[t];
    living[t] = p.missing ? 'NO PAGE' : p.categories ? 'living' : 'NOT LIVING';
  }
}
const known = new Set([...catalog.matchAll(/^ {2}\["([^"]+)"/gm)].map((m) => fold(m[1])));
let bad = 0;
for (const s of batch.stars) {
  const notes = [];
  if (known.has(fold(s.name))) notes.push('ALREADY IN GAME');
  if (living[s.wikipedia_title] !== 'living') notes.push('wikipedia: ' + living[s.wikipedia_title]);
  for (const k of ['photo', 'story_photo']) if (s[k] && !licence[s[k]]?.startsWith('ok')) notes.push(k + ': ' + licence[s[k]]);
  if (s.story_lines?.length !== 6) notes.push('needs 6 story lines');
  if (notes.length) bad++;
  console.log((notes.length ? '✗ ' : '✓ ') + s.name + (notes.length ? '  ' + notes.join('; ') : ''));
}
console.log(`\n${batch.stars.length - bad} clean, ${bad} with problems`);
