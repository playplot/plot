// Checks a research batch (data/stars/<region>-<category>.json) before it goes into the game:
// every photo must exist on Wikimedia Commons under a free licence, every person must have an
// English Wikipedia page in "Living people", and nobody may already be in the game.
// --fix fills a missing photo with the lead image of the person's Wikipedia page (when it is a free
// Commons file), clears photos that fail, and marks people who fail with "skip" so the importer leaves them out.
// Usage: node scripts/check-stars.mjs data/stars/mena-music.json [--fix]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

/** Batches may use short keys: w (Wikipedia title), ar (Arabic name, means the lines are Arabic), f (followers), post, lines. */
const norm = (s) => ({ ...s, wikipedia_title: s.wikipedia_title || s.w, arabic_name: s.arabic_name || s.ar, language: s.language || (s.ar ? 'ar' : 'en'), followers: s.followers ?? s.f, first_post: s.first_post || s.post, story_lines: s.story_lines || s.lines });

const [file, flag] = process.argv.slice(2);
const fix = flag === '--fix';
const batch = JSON.parse(readFileSync(file, 'utf8'));
batch.stars = batch.stars.map(norm);
const src = (p) => readFileSync(new URL('../packages/core/src/' + p, import.meta.url), 'utf8');
const UA = { 'User-Agent': 'alter-star-check/1.0' };
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const wait = () => new Promise((r) => setTimeout(r, 1500));
const title = (s) => s.wikipedia_title || s.name;

async function api(host, params) {
  await wait(); // one request a second
  const q = new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  for (let tries = 0; ; tries++) {
    const r = await fetch(`https://${host}/w/api.php?${q}`, { headers: UA });
    const text = await r.text();
    if (text.startsWith('{')) return JSON.parse(text).query;
    if (tries > 4) throw new Error(host + ': ' + text.slice(0, 80));
    await new Promise((ok) => setTimeout(ok, 10000 * (tries + 1))); // rate-limited: back off
  }
}
const chunks = (list, n = 50) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
/** Maps each asked title to its page, following normalisation and redirects. */
function byAsked(q) {
  const back = Object.fromEntries([...(q.normalized || []), ...(q.redirects || [])].map((n) => [n.to, n.from]));
  return Object.fromEntries(
    q.pages.map((p) => {
      let t = p.title;
      while (back[t]) t = back[t];
      return [t, p];
    }),
  );
}

// People: page exists, is in Living people, and (with --fix) its lead image.
const page = {};
for (const part of chunks(batch.stars.map(title))) {
  const q = await api('en.wikipedia.org', {
    action: 'query', prop: 'categories|pageimages', clcategories: 'Category:Living people', cllimit: 'max', piprop: 'name', redirects: '1', titles: part.join('|'),
  });
  Object.assign(page, byAsked(q));
}
const roles = {
  music: /singer|musician|rapper|band|songwriter|producer|dj/i,
  sports: /footballer|soccer|basketball|baseball|football|athlete|tennis|boxer|cricketer|swimmer|sprinter|runner|golfer|fighter|racing|driver|cyclist|gymnast|wrestler|skater|volleyball|rugby|hockey/i,
  film_tv: /actor|actress|comedian|presenter|director|host|filmmaker|entertainer/i,
  creators: /youtuber|influencer|podcaster|internet|personality|creator|vlogger|comedian|tiktoker/i,
  gaming: /gamer|streamer|youtuber|player|esports/i,
  culture: /chef|author|writer|novelist|designer|artist|photographer|architect|cook|poet/i,
  leaders: /politician|businessman|businesswoman|executive|prince|princess|king|queen|president|investor|philanthropist|entrepreneur/i,
};
// A name that lands on a disambiguation or the wrong person: try its "Name (role)" pages, e.g. "Usher (musician)".
const living = (p) => p && !p.missing && p.categories;
if (fix)
  for (const s of batch.stars.filter((s) => !living(page[title(s)]))) {
    await wait();
    const r = await fetch(`https://en.wikipedia.org/w/api.php?action=opensearch&format=json&limit=8&search=${encodeURIComponent(s.name + ' (')}`, { headers: UA });
    const text = await r.text();
    // Only a "(role)" that fits the batch's category, so "Alex Cooper (architect)" never stands in for a podcaster.
    const options = (text.startsWith('[') ? JSON.parse(text)[1] : []).filter((t) => t.startsWith(s.name + ' (') && roles[batch.category]?.test(t.slice(s.name.length)));
    if (!options.length) continue;
    const q = await api('en.wikipedia.org', { action: 'query', prop: 'categories|pageimages', clcategories: 'Category:Living people', cllimit: 'max', piprop: 'name', titles: options.join('|') });
    const hit = q.pages.find(living);
    if (hit) {
      s.wikipedia_title = s.w = hit.title;
      page[hit.title] = hit;
    }
  }

// Not on English Wikipedia: try Arabic Wikipedia under the Arabic name.
const arOnly = batch.stars.filter((s) => s.arabic_name && (!page[title(s)] || page[title(s)].missing));
for (const part of chunks(arOnly.map((s) => s.arabic_name))) {
  const q = await api('ar.wikipedia.org', {
    action: 'query', prop: 'categories|pageimages', clcategories: 'تصنيف:أشخاص أحياء', cllimit: 'max', piprop: 'name', redirects: '1', titles: part.join('|'),
  });
  const got = byAsked(q);
  for (const s of arOnly) if (got[s.arabic_name] && !got[s.arabic_name].missing) page[title(s)] = got[s.arabic_name];
}
if (fix) for (const s of batch.stars) if (!s.photo && page[title(s)]?.pageimage) s.photo = page[title(s)].pageimage.replaceAll('_', ' ');

// Photos: exists on Commons + free licence.
const files = [...new Set(batch.stars.flatMap((s) => [s.photo, s.story_photo]).filter(Boolean))];
const licence = {};
for (const part of chunks(files)) {
  const q = await api('commons.wikimedia.org', { action: 'query', prop: 'imageinfo', iiprop: 'extmetadata', titles: part.map((f) => 'File:' + f).join('|') });
  for (const [t, p] of Object.entries(byAsked(q))) {
    const lic = p.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value || '';
    licence[t.replace(/^File:/, '')] = p.missing ? 'MISSING' : /^(CC BY|CC0|Public domain|PD)/i.test(lic) ? 'ok' : 'NOT FREE ' + lic;
  }
}

// Names already in the game: the built-in catalog plus every region file.
const regionSrc = readdirSync(new URL('../packages/core/src/stars/', import.meta.url)).filter((f) => f !== 'index.ts').map((f) => src('stars/' + f));
const known = new Set([src('catalog.ts'), ...regionSrc].flatMap((t) => [...t.matchAll(/^ {2}\["([^"]+)"/gm)].map((m) => fold(m[1]))));
const seen = new Set();
let bad = 0;
for (const s of batch.stars) {
  const notes = [];
  const p = page[title(s)];
  if (known.has(fold(s.name)) && !fix) notes.push('ALREADY IN GAME');
  if (seen.has(fold(s.name))) notes.push('DUPLICATE IN BATCH');
  seen.add(fold(s.name));
  if (!p || p.missing) notes.push('no Wikipedia page');
  else if (!p.categories) notes.push('not in Living people');
  for (const k of ['photo', 'story_photo'])
    if (s[k] && licence[s[k]] !== 'ok') {
      if (fix) s[k] = null;
      else notes.push(k + ': ' + licence[s[k]]);
    }
  if (s.story_lines?.length !== 6) notes.push('needs 6 story lines');
  if (fix) s.skip = notes.length ? notes.join('; ') : undefined;
  if (notes.length) bad++;
  console.log((notes.length ? '✗ ' : '✓ ') + s.name + (notes.length ? '  ' + notes.join('; ') : '') + (fix && !s.photo ? '  (no free photo)' : ''));
}
// Results go to data/checked/, which the importer reads; the research file stays as written.
if (fix) writeFileSync(new URL('../data/checked/' + file.split(/[\\/]/).pop(), import.meta.url), JSON.stringify(batch, null, 1) + '\n');
console.log(`\n${batch.stars.length - bad} clean, ${bad} with problems${fix ? ' (marked skip)' : ''}`);
