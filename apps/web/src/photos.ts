// Online photos use Commons and local fallbacks. The standalone build keeps its existing photo preference.
import { ownLines, starStory, star, who, type Celeb, type Id, type State } from '@alter/core';
import { npcPool, storyLines } from './pool';
import { prefs, world } from './store';
import ronaldo from './assets/ronaldo.jpg';
import ronaldoCover from './assets/ronaldo-cover.jpg';
import messi from './assets/avatar-messi.jpg';
import taylor from './assets/avatar-taylor.jpg';
import zendaya from './assets/avatar-zendaya.jpg';
import anime from './assets/npc-anime.jpg';
import back from './assets/npc-back.jpg';
import hair from './assets/npc-hair.jpg';
import lips from './assets/npc-lips.jpg';
import gym from './assets/npc-gym.jpg';
import nature from './assets/npc-nature.jpg';
import { onlineEdition } from './api';

const npcFallbacks: Record<string, string> = { anime, back, hair, lips, gym, nature, beach: nature };
export const npcFallback = (kind: string) => (onlineEdition && kind ? npcFallbacks[kind] || back : '');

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
export const commonsOn = () => (onlineEdition || !!import.meta.env.PHOTOS) && /^https?:$/.test(location.protocol);
export const hashOf = (label: string) => [...label].reduce((total, char) => total + (char.codePointAt(0) || 0), 0);

/** The star behind a cast member, if they are one. */
export const starOf = (a: Id): Celeb | undefined => (a >= 0 ? star(who(world(), a)?.[0]) : undefined);

export function catalogPhoto(c?: Celeb) {
  if (!c || (!commonsOn() && prefs().photos !== 'on')) return '';
  return bundled[c[0]] || (commonsOn() && c[4] ? commons(c[4]) : '');
}
export function catalogCover(c?: Celeb) {
  if (commonsOn()) return catalogPhoto(c);
  return c?.[0] === 'Cristiano Ronaldo' && prefs().photos === 'on' ? ronaldoCover : '';
}
/** A star's story photo is always of that star: their stage or event shot, else their own portrait, larger. */
function starStoryPhoto(c: Celeb) {
  if (!commonsOn()) return '';
  const file = starStory[c[0]] || c[4];
  return file ? commons(file, 640) : '';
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

function npcProfileTheme(bio: string, name: string) {
  const theme = npcAvatar(bio, name);
  if (/^(anime|gym|nature|beach|hair|back|lips)$/.test(theme)) return theme;
  return hashOf(name) % 2 ? 'hair' : 'back';
}

/** Each made-up person keeps one Commons file of their own (s.avatarFile): their theme first, then any unused file. */
export function npcFile(a: Id, s: State = world()) {
  if (a < 0 || starOf(a) || safePhoto(s.pics?.[a]) || !commonsOn()) return '';
  const files = (s.avatarFile ??= {});
  // A file someone earlier already has is given up (saves from the polish branch stored duplicates).
  const taken = (f: string) => Object.entries(files).some(([k, g]) => g === f && Number(k) < a);
  if (files[a] && !taken(files[a])) return files[a];
  delete files[a];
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
  const kind = a >= 0 && !upload && !personStar ? npcProfileTheme(who(s, a)[1], label) : '';
  const file = kind ? npcFile(a) : '',
    art = file ? commons(file) : '';
  return { label, src: upload || catalogPhoto(personStar) || art || npcFallback(kind), kind };
}

/** The first of list, starting at k and wrapping, that nobody earlier in the tray already has. */
const fresh = (list: string[], k: number, used: Set<string>) => {
  const pick = list.map((_, i) => list[(k + i) % list.length]).find((x) => !used.has(x)) ?? list[k % list.length];
  used.add(pick);
  return pick;
};

function storyFor(a: Id, usedImg: Set<string>, usedText: Set<string>) {
  const s = world();
  const n = who(s, a)[0],
    c = starOf(a),
    own = (s.stories || []).find((x) => x[0] === a);
  const kind = c ? 'star' : npcAvatar(who(s, a)[1], n),
    k = a + ((s.time / 1440) | 0);
  let img = safePhoto(s.pics?.[a]) || '';
  if (c) img = starStoryPhoto(c) || catalogPhoto(c) || img;
  else if (!img && commonsOn()) {
    const list = (npcPool[kind] || npcPool.any).filter((f) => f !== npcFile(a));
    img = commons(fresh([...list, ...npcPool.any], k + 1, usedImg), 640);
  }
  // Everyone speaks in their own words first: their latest posts, then a star's signature line or a fitting line.
  const lines = [
    ...s.posts
      .filter((p) => p.a === a)
      .slice(0, 3)
      .map((p) => p.text),
    ...(c ? [...(ownLines(c[0]) || []), c[5]] : storyLines[kind] || storyLines.back),
  ];
  return {
    img,
    kind: c ? undefined : npcProfileTheme(who(s, a)[1], n),
    text: own ? own[1] : fresh(lines, k, usedText),
    time: own ? own[2] : null,
  };
}

/** A story for person a: Claude's words if it wrote one, else their own post or a fitting line, never the same
 * photo or line as someone before them in the tray. */
export function storyOf(a: Id) {
  const usedImg = new Set<string>(),
    usedText = new Set<string>();
  for (const b of storyPeople()) {
    const st = storyFor(b, usedImg, usedText);
    if (b === a) return st;
  }
  return storyFor(a, usedImg, usedText);
}

/** Followed characters can post stories online. */
export function storyPeople() {
  const s = world();
  return [
    ...new Set(
      [...(s.stories || []).map((x) => x[0]), ...s.posts.map((p) => p.a)].filter(
        (a) => a >= 0 && a < 1000 && s.following.includes(a) && (starOf(a) || commonsOn()),
      ),
    ),
  ].slice(0, 12);
}
