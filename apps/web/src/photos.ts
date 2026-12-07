// Real photos only: the player's uploads, four bundled star photos, and free-licence Wikimedia Commons
// files when photos are on and the page is served. Everyone else gets a plain letter, like X. Never AI art.
import { celebs, starCovers, starStory, star, who, type Celeb, type Id, type State } from '@alter/core';
import { npcPool, storyLines } from './pool';
import { prefs, world } from './store';
import ronaldo from '../../../assets/ronaldo.jpg';
import ronaldoCover from '../../../assets/ronaldo-cover.jpg';
import messi from '../../../assets/avatar-messi.jpg';
import taylor from '../../../assets/avatar-taylor.jpg';
import zendaya from '../../../assets/avatar-zendaya.jpg';

const bundled: Record<string, string> = {
  'Cristiano Ronaldo': ronaldo,
  'Lionel Messi': messi,
  'Taylor Swift': taylor,
  Zendaya: zendaya,
};

export const commons = (f: string, width = 250) =>
  'https://commons.wikimedia.org/wiki/Special:FilePath/' +
  encodeURIComponent(f.replaceAll(' ', '_')) +
  '?width=' +
  width;
export const credit = (f: string) =>
  'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(f.replaceAll(' ', '_'));
export const safePhoto = (src: unknown) =>
  typeof src === 'string' && /^data:image\/(?:jpeg|png|webp|gif);base64,[a-z\d+/=]+$/i.test(src) ? src : '';
export const commonsOn = () =>
  prefs().photos === 'on' && !import.meta.env.OFFLINE && /^https?:$/.test(location.protocol);
export const hashOf = (label: string) => [...label].reduce((total, char) => total + (char.codePointAt(0) || 0), 0);

/** The star behind a cast member, if they are one. */
export const starOf = (a: Id): Celeb | undefined => (a >= 0 && a < 1000 ? star(who(world(), a)?.[0]) : undefined);

export function catalogPhoto(c?: Celeb) {
  if (!c || prefs().photos !== 'on') return '';
  return bundled[c[0]] || (commonsOn() ? commons(c[4]) : '');
}
const starField = (c: Celeb) =>
  ({ pop: 'music', hiphop: 'music', kpop: 'music', arab: 'music', sport: 'sport', creators: 'creators' })[
    c[2] as string
  ] || 'city';
export function catalogCover(c?: Celeb) {
  if (!c || prefs().photos !== 'on') return '';
  if (c[0] === 'Cristiano Ronaldo') return ronaldoCover;
  const l = starCovers[starField(c) as keyof typeof starCovers];
  return commonsOn() && l?.length ? commons(l[celebs.indexOf(c) % l.length], 900) : '';
}
function starStoryPhoto(c: Celeb) {
  if (!commonsOn()) return '';
  if (starStory[c[0]]) return commons(starStory[c[0]], 640);
  const l = starCovers[starField(c) as keyof typeof starCovers];
  return commons(l[(celebs.indexOf(c) + 1) % l.length], 640);
}

export function npcAvatar(bio: string, label: string) {
  if (/\b(anime|manga|cosplay|otaku)\b|أنمي|مانغا/i.test(bio)) return 'anime';
  if (
    /\b(gym|coach|athlet\w*|workout|fitness|train\w*|teammate|football\w*|boxer|weightlift\w*)\b|رياضة|نادي|تمارين/i.test(
      bio,
    )
  )
    return 'gym';
  if (/\b(nature|hiking|outdoors|plants|forest|travel\w*|surfer|climb\w*|wildlife|garden\w*)\b|طبيعة|سفر/i.test(bio))
    return 'nature';
  if (/\b(makeup|make-up|lipstick|beauty|cosmetic\w*|fashion\w*)\b|مكياج|موضة/i.test(bio)) return 'lips';
  if (/\b(singer|rapper|producer|dj|music\w*|songwriter|band)\b/i.test(bio)) return 'music';
  if (/\b(barista|cafe|café|chef|food\w*|baker)\b/i.test(bio)) return 'coffee';
  if (/\b(cars?|driver|racing|racer|mechanic)\b/i.test(bio)) return 'car';
  if (/\b(cats?|pets?|vet)\b/i.test(bio)) return 'cat';
  if (/\b(surf\w*|beach|sailor|island)\b/i.test(bio)) return 'beach';
  if (/\b(news|journalist|reporter|gossip|founder|investor|ceo|business|agent|manager)\b/i.test(bio)) return 'city';
  if (/\b(stan|fan|sneaker\w*|dancer|street)\b/i.test(bio)) return 'sneakers';
  return hashOf(label) % 2 ? 'hair' : 'back';
}

/** Each made-up person keeps one Commons file of their own (s.avatarFile), so nobody shares a photo. */
export function npcFile(a: Id, s: State = world()) {
  if (a < 0 || starOf(a) || safePhoto(s.pics?.[a]) || !commonsOn()) return '';
  const files = (s.avatarFile ??= {});
  if (files[a]) return files[a];
  const [n, bio] = who(s, a),
    used = new Set(Object.values(files)),
    list = npcPool[npcAvatar(bio, n)] || [],
    all = [...new Set(Object.values(npcPool).flat())];
  return (files[a] = list.find((f) => !used.has(f)) || all.find((f) => !used.has(f)) || all[hashOf(n) % all.length]);
}

/** The picture for anyone in the world: upload, then star photo, then their Commons file. */
export function photoOf(a: Id): { label: string; src: string; kind: string } {
  const s = world();
  const label = a === -1 ? s.me.name : who(s, a)[0];
  const upload = safePhoto(s.pics?.[a]),
    personStar = starOf(a);
  const kind = a >= 0 && !upload && !personStar ? npcAvatar(who(s, a)[1], label) : '';
  const file = kind ? npcFile(a) : '',
    art = file ? commons(file) : '';
  return { label, src: upload || catalogPhoto(personStar) || art, kind: art ? kind : '' };
}

/** A story for person a: their own words if Claude wrote one, else a line that fits who they are. */
export function storyOf(a: Id) {
  const s = world();
  const n = who(s, a)[0],
    c = starOf(a),
    own = (s.stories || []).find((x) => x[0] === a);
  const kind = c ? 'star' : npcAvatar(who(s, a)[1], n),
    k = hashOf(n) + ((s.time / 1440) | 0);
  let img = safePhoto(s.pics?.[a]) || '';
  if (c) img = starStoryPhoto(c) || catalogPhoto(c) || img;
  else if (!img && commonsOn()) {
    const list = npcPool[kind] || npcPool.any;
    img = commons(list[(k + 1) % list.length], 640);
  }
  const lines = storyLines[kind] || storyLines.back;
  return { img, text: own ? own[1] : lines[k % lines.length], time: own ? own[2] : null };
}

/** Only followed stars post stories. */
export function storyPeople() {
  const s = world();
  return [
    ...new Set(
      [...(s.stories || []).map((x) => x[0]), ...s.posts.map((p) => p.a)].filter(
        (a) => a >= 0 && a < 1000 && s.following.includes(a) && starOf(a),
      ),
    ),
  ].slice(0, 12);
}
