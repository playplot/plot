// Appends a checked research batch to packages/core/src/catalog.ts. Run scripts/check-stars.mjs first.
// New stars go after the existing ones, so saves and /star/:i links never shift.
// Usage: node scripts/import-stars.mjs data/stars/mena-music.json arab ["Name to skip" ...]
import { readFileSync, writeFileSync } from 'node:fs';

const [file, group, ...skip] = process.argv.slice(2);
const path = new URL('../packages/core/src/catalog.ts', import.meta.url);
let src = readFileSync(path, 'utf8');
const have = new Set([...src.matchAll(/^ {2}\["([^"]+)"/gm)].map((m) => m[1]));
const stars = JSON.parse(readFileSync(file, 'utf8')).stars.filter((s) => !skip.includes(s.name) && !have.has(s.name));
const j = JSON.stringify;
const insertBefore = (marker, after, text) => {
  const start = src.indexOf(marker);
  const at = src.indexOf(after, start);
  if (start < 0 || at < 0) throw new Error('marker not found: ' + marker);
  src = src.slice(0, at) + text + src.slice(at);
};
insertBefore('export const celebs: Celeb[] = [', '\n];',
  stars.map((s) => '\n  ' + j([s.name, s.bio, group, s.followers, s.photo || s.story_photo || '', s.first_post]) + ',').join(''));
const story = stars.filter((s) => s.photo && s.story_photo && s.photo !== s.story_photo);
insertBefore('export const starStory', '};', story.map((s) => ',' + j(s.name) + ':' + j(s.story_photo)).join(''));
const arabic = stars.filter((s) => s.language === 'ar');
insertBefore('export const starArabic', '\n};', arabic.map((s) => '\n  ' + j(s.name) + ': ' + j([s.arabic_name || s.native_name, ...s.story_lines]) + ',').join(''));
writeFileSync(path, src);
console.log(`added ${stars.length}: ${stars.map((s) => s.name).join(', ')}`);
