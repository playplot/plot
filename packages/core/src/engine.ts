// The simulation: cast, posts, trust, time, quests and the scripted replies used when Claude is off.
// A line-for-line port of the old engine.js; behaviour is pinned by engine.test.ts.
import { arabicLines, celebs, ownLines, presets, type Celeb } from './catalog';
import { distinctPost, distinctReply, recentPublicSpeech, speechKey } from './voices';
import {
  chemistry,
  dramas,
  dubaiCast,
  dubaiGoal,
  dubaiSecond,
  examples,
  firstLines,
  historicPosts,
  plain,
  quests,
  stats,
} from './data';
import type {
  CastEntry,
  Change,
  EventResult,
  Id,
  Me,
  Moment,
  NewPerson,
  NoteKind,
  Outcome,
  Plan,
  Post,
  PostAI,
  Quest,
  RawPost,
  RawReply,
  Reply,
  State,
  Stats,
  WorldSpec,
} from './types';

export { chemistry, stats };
export const goal = dubaiGoal;
export const example = (q: string) => examples[q] || 'Big things are coming. Can’t say what yet, but get ready.';
/** Level every 100 XP; the main goal completes at 1000 XP. */
export const level = (s: State) => 1 + Math.floor(s.xp / 100);
export const goalPct = (s: State) => Math.min(100, Math.floor(s.xp / 10));
export const verificationFollowers = 100_000;
export const verificationMilestone = 'Reach 100,000 followers for verification';
const skillMilestone = 'Reach 30% in any skill';
const earnedVerification = (s: State) => s.followers >= verificationFollowers;
export const verifiedPlayer = (s: State) => earnedVerification(s) || (s.miles || []).includes(verificationMilestone);

/** Older saves have no progress fields; fill them in without touching anything else. */
export function upgrade(raw: Partial<State>): State {
  const s = raw as State;
  s.xp ??= 0;
  s.quests ??= quests.slice(0, 3).map(([t, x]): Quest => [t, x]);
  s.qn ??= 3;
  s.why ??= {};
  s.chem ??= {};
  s.crowd ??= [];
  s.pics ??= {};
  s.covers ??= {};
  s.stories ??= [];
  const untouchedSkills = s.xp === 0 && stats.every((k) => s.stats?.[k] === 10) && !s.posts?.some((p) => p.a === -1);
  if (!s.stats || untouchedSkills) s.stats = { Clout: 0, Networking: 0, Sass: 0, Humor: 0, Aura: 0 };
  s.f0 ??= s.followers;
  s.miles ??= [];
  for (const [previous, current] of [
    ['Reach 1,000,000 followers for verification', verificationMilestone],
    ['Get a skill to 30', skillMilestone],
  ]) {
    const index = s.miles.indexOf(previous);
    if (index < 0) continue;
    if (s.miles.includes(current)) s.miles.splice(index, 1);
    else s.miles[index] = current;
  }
  s.blocked ??= [];
  s.plans ??= [];
  s.facts ??= {};
  s.fol ??= {};
  s.events ??= 0;
  // Older worlds labelled real people "(fictional)"; the name alone is enough.
  for (const c of [...(s.cast || []), ...(s.extra || [])]) c[0] = c[0].replace(/\s*\(fictional\)/i, '');
  return s;
}

/** Finish active quest i and put a new one in its place (Claude's if given, else the next unused one). */
function complete(s: State, i: number, next?: Quest): Quest {
  const [t, x] = s.quests[i];
  s.xp += x;
  if (!next)
    for (let k = 0; k < quests.length && !next; k++) {
      const q = quests[s.qn++ % quests.length];
      if (!s.quests.some(([u]) => u === q[0])) next = [q[0], q[1]];
    }
  s.quests[i] = next || s.quests[i];
  return [t, x];
}

export const star = (n: unknown): Celeb | undefined =>
  celebs.find((c) => c[0].toLowerCase() === String(n).toLowerCase());

/** A ready-made world k from the catalog (see presets in catalog.ts). */
export function preset(me: Me, k: number): State {
  const [name, setting, goal, followers, gs, own] = presets[k];
  const picked = celebs.filter((c) => gs.includes(c[2])).slice(0, 30);
  const cast: NewPerson[] = [...own, ...picked.map(([n, b, , , , p], i): NewPerson => [n, b, p, 28 + ((i * 7) % 17)])];
  const s = create(me, { name, setting, goal, followers, cast, dms: [], quests: [] });
  picked.forEach((c, i) => seedHistory(s, own.length + i, c));
  s.posts.forEach((p) => spread(s, p));
  return s;
}

/** Freeform: only a news page and a gossip page; every star can be found, and a few drop in now and then. */
export function freeform(me: Me): State {
  const s = create(me, {
    name: 'Freeform',
    setting: 'The open internet: every star and creator is out there, posting their own lives. Nobody knows you yet.',
    goal: 'Build your own circle',
    followers: 120,
    cast: [
      ['Daily Buzz', 'News · what everyone is talking about', 'Morning. Here is what the internet is arguing about today.', 0],
      ['Tea Spill', 'Gossip page · spill it', 'Who has the tea today? DMs open.', 0],
    ],
    dms: [],
    quests: [],
  });
  s.free = true;
  dropIn(s, 4);
  return s;
}

/** n posts from stars who are not in the world, as outside accounts (no trust, not followed). */
export function dropIn(s: State, n: number) {
  const inWorld = new Set(castOf(s).map((c) => c[0]));
  for (let k = 0; k < n && celebs.length; k++) {
    const c = celebs[(s.seq * 37 + k * 101) % celebs.length];
    if (inWorld.has(c[0])) continue;
    const text = ownLines(c[0])?.[(s.seq + k) % 6] || c[5];
    const p = add(s, acct(s, c[0]), text, Math.round(c[3] / 2000) + 40);
    p.time = s.time - k * 37;
  }
}

/** Something a person will remember about this world (newest last, 12 kept), sent to Claude with their bio. */
export function remember(s: State, a: Id, line: string) {
  if (!(a >= 0 && a < 1000)) return;
  const m = ((s.mind ??= {})[a] ??= []);
  m.push('Day ' + today(s) + ': ' + line.replace(/\s+/g, ' ').slice(0, 140));
  m.splice(0, m.length - 12);
}
export type Temper = 'clingy' | 'warm' | 'chill' | 'proud' | 'sassy' | 'dramatic';
const tempers: Temper[] = ['clingy', 'warm', 'chill', 'proud', 'sassy', 'dramatic'];
/** How someone acts when ignored or when the player comes back: set by the relationship, else stable per name. */
export function temper(s: State, a: Id): Temper {
  const [n = '', bio = ''] = who(s, a) || [];
  const chem = s.chem?.[a];
  if (/^(News|Gossip)/i.test(bio)) return 'chill';
  if (chem === 'Rival' || chem === 'Enemy') return [...n].length % 2 ? 'proud' : 'sassy';
  if (chem === 'Ex' || chem === "It's complicated") return 'dramatic';
  if (chem === 'Best friend' || chem === 'Family') return 'warm';
  if (chem === 'Partner' || chem === 'Crush' || chem === 'Love interest') return [...n].length % 2 ? 'clingy' : 'warm';
  return tempers[[...n].reduce((t, ch) => t + (ch.codePointAt(0) || 0), 0) % tempers.length];
}
/** Their personality and last few memories, for the bio Claude sees. */
export const minded = (s: State, a: Id) => {
  const m = [...(s.mind?.[a] || []).slice(-4), ...(s.facts?.[a] || []).slice(-2)];
  return ' · Personality: ' + temper(s, a) + (m.length ? ' · Remembers: ' + m.join(' / ').slice(0, 600) : '');
};

/** Characters the player added (s.extra) come after the world's own cast. */
export const castOf = (s?: Partial<State> | null): CastEntry[] => (s?.cast || dubaiCast).concat(s?.extra || []);

/** Outside accounts (fans, haters, news and gossip pages) get ids from 1000 up, so cast indices never move. */
export function acct(s: State, x: Id | string): Id {
  if (typeof x !== 'string') return x;
  let k = (s.crowd ??= []).indexOf(x);
  if (k < 0) k = s.crowd.push(x) - 1;
  return 1000 + k;
}
export const who = (s: State, a: Id): [string, string, string?] =>
  a >= 1000 ? [s.crowd[a - 1000], star(s.crowd[a - 1000])?.[1] || 'Fan, news or gossip account'] : castOf(s)[a];
export const accountSlug = (text: unknown) =>
  String(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '.')
    .replace(/^\.|\.$/g, '');
export const accountHandle = (s: State, a: Id) => (a === -1 ? s.me.handle : accountSlug(who(s, a)?.[0] || ''));
export const mentionTokens = (text: unknown) =>
  String(text).matchAll(/(?<![\p{L}\p{N}_.@])@([\p{L}\p{N}_]+(?:\.[\p{L}\p{N}_]+)*)/gu);

/** Position in the text → who an @handle points at. */
export function resolvedMentions(s: State, text: unknown): Map<number, Id> {
  const result = new Map<number, Id>();
  if (!String(text).includes('@')) return result;
  const ids = [-1, ...castOf(s).map((_, i) => i), ...(s.crowd || []).map((_, i) => 1000 + i)];
  const accounts = new Map(ids.reverse().map((a) => [accountHandle(s, a).toLowerCase(), a]));
  for (const match of mentionTokens(text)) {
    const a = accounts.get(match[1].toLowerCase());
    if (a !== undefined) result.set(match.index, a);
  }
  return result;
}
export const addressed = (s: State, t: string) =>
  [...new Set(resolvedMentions(s, t).values())].filter((a) => a >= 0 && !s.blocked?.includes(a));
export const mentionPlayer = (s: State, t: string) => '@' + accountHandle(s, -1) + ' ' + t;
function mentionNotice(s: State, a: Id, t: string, id: number) {
  if (
    a >= 0 &&
    [...resolvedMentions(s, t).values()].includes(-1) &&
    !s.notes.some(([x, msg, d, k]) => x === a && msg === 'mentioned you' && d === 'post' && k === id)
  )
    note(s, a, 'mentioned you', 'post', id);
}

/** p = [name, bio, first post, trust, followers] */
export function addPerson(s: State, [n, bio, post, trust, followers]: NewPerson, chem?: string): Id {
  upgrade(s);
  (s.extra ??= []).push([n, bio, post]);
  const a = castOf(s).length - 1;
  s.trust[a] = trust ?? (chem ? chemistry[chem] : undefined) ?? 36;
  if (chem) s.chem[a] = chem;
  if (followers && followers > 0) s.fol[a] = Math.round(followers);
  s.following.push(a);
  remember(s, a, 'The player followed me and I joined their world');
  // A drop-in star you follow keeps what they already posted here, under their new account.
  const was = (s.crowd ?? []).indexOf(n) + 1000;
  const posted = new Set<string>();
  if (was >= 1000)
    for (const p of s.posts) {
      if (p.a === was) {
        p.a = a;
        posted.add(p.text);
      }
      for (const r of p.replies ?? []) if (r[0] === was) r[0] = a;
    }
  if (!posted.has(post)) add(s, a, post, 10);
  seedHistory(s, a, star(n));
  return a;
}

function seedHistory(s: State, a: Id, c?: Celeb) {
  if (!c) return;
  const texts =
    c[0] === 'Cristiano Ronaldo'
      ? [
          'Extra finishing drills after training. Repetition is its own kind of confidence.',
          'Recovery day. Rest is part of the work too.',
        ]
      : [ownLines(c[0])?.[0] || historicPosts[c[2]]];
  texts.forEach((text, i) =>
    s.posts.push({
      id: s.seq++,
      a,
      text,
      time: s.time - (i + 2) * 1440 - (a % 20),
      likes: 21 + ((a * 19 + i * 41) % 230),
      shares: (a + i) % 11,
      art: null,
      replies: [],
    }),
  );
  s.posts.sort((p, q) => q.time - p.time);
}

/** What someone posts about a moment of the player's, in their own stance: news reports it, rivals mock it, friends back it, strangers gossip. */
export function aboutYou(s: State, a: Id, m: Moment): string {
  const [n, bio] = who(s, a),
    q =
      '“' +
      short(
        String(m.response || m.text)
          .replace(/\s+/g, ' ')
          .trim(),
        85,
      ) +
      '”',
    at = '@' + accountHandle(s, -1),
    t = s.trust[a] ?? 0,
    rival = /rival|enemy|ex/i.test(s.chem?.[a] || ''),
    hot = (m.heat ?? heat(m.text)) >= 6;
  if (/^News|gossip|tea|pulse|daily/i.test(bio + ' ' + n))
    return (
      (hot ? 'BREAKING: ' : '') +
      at +
      ' ' +
      (m.kind === 'event' ? 'is at the centre of it: ' : 'posted ') +
      q +
      (hot ? ' The internet is not okay.' : ' Thoughts?')
    );
  if (rival || t < 0)
    return hot
      ? 'So we are just saying anything for attention now? ' + at
      : 'Some people will post anything. ' + q + '… okay.';
  if (t >= 60)
    return hot
      ? 'Whatever happens, I’m with ' + at + '. Let them talk.'
      : 'Proud of ' + at + '. ' + q + ' is exactly them.';
  const pick = (l: string[]) => l[(a * 3 + (s.seq || 0)) % l.length];
  return hot
    ? pick([
        'Wait. ' + at + ' really said ' + q + '?? I need context.',
        'Not ' + at + ' choosing chaos before breakfast.',
        'Everyone pretending they didn’t screenshot what ' + at + ' posted last night.',
        'I log off for ONE evening and ' + at + ' does this.',
        'Receipts or it didn’t happen, ' + at + '.',
        'The group chat has not recovered from ' + at + '’s post.',
        'Bold of ' + at + ' to say that out loud. Respect, I guess?',
      ])
    : pick([
        'Saw ' + at + ' post ' + q + '. Not mad at it.',
        'Okay ' + at + ', I see you.',
        at + ' woke up and chose to be honest. Fair.',
        'Me reading ' + at + '’s post at 2am: same.',
        'Low-key agree with ' + at + ' on this one.',
      ]);
}

/** A new world from a spec (Claude's, a preset's or the Make-my-own form). */
export function create(me: Me, w: WorldSpec): State {
  const n = w.cast.length,
    posts: Post[] = w.cast.map(([, , t], i) => ({
      id: i,
      a: i,
      text: t,
      time: -5 - i * 23,
      likes: 12 + ((i * 137) % 602),
      shares: i % 31,
      art: null,
      replies: [],
    })),
    chat: Record<number, Reply[]> = {};
  for (const [a, t] of w.dms) chat[a] = [[a, t]];
  return {
    me,
    name: w.name,
    setting: w.setting,
    goal: w.goal,
    cast: w.cast.map((c): CastEntry => [c[0], c[1], c[2]]),
    time: 0,
    seq: n,
    posts,
    followers: w.followers,
    trust: w.cast.map(() => 0),
    following: [],
    chat: {},
    unread: [],
    notes: [],
    seen: 0,
    memory: {},
    choice: null,
    done: false,
    viewed: [],
    log: [],
    xp: 0,
    quests: w.quests.length ? w.quests : quests.slice(0, 3).map(([t, x]): Quest => [t, x]),
    qn: 3,
    why: {},
  } as unknown as State;
}

/** The original Dubai After Hours start. No longer offered; kept for tests and old saves. */
export function start(me: Me): State {
  const order = [1, 2, 3, 4, 0, 11];
  const authors = [
    ...order,
    ...Array.from({ length: 24 }, (_, i) => i).filter((i) => !order.includes(i)),
    ...Array.from({ length: 26 }, (_, i) => i % 24),
  ];
  const posts: Post[] = authors.map((a, i) => ({
    id: i,
    a,
    text:
      i < 24
        ? dubaiCast[a][2]
        : i < 48
          ? dubaiSecond[a]
          : ['The neighbourhood has changed so much since school.', 'Printing a little photo book this month.'][a],
    time: -5 - i * 16,
    likes: 12 + ((i * 137 + 206) % 602),
    shares: 3 + (i % 31),
    art: i % 9 === 0 ? i % 4 : null,
    replies: [
      [
        (a + 7) % 24,
        [
          'Save me a print.',
          'I’d like to see the numbers.',
          'Talk to the people who stayed late.',
          'I’ll bring the hard questions.',
          'Count me in.',
          'Interesting timing.',
        ][i % 6],
      ],
      [
        (a + 3) % 24,
        [
          'That light!',
          'You’ve been waiting to say this.',
          'There’s more to this story.',
          'See you there.',
          'Sending you a message.',
        ][i % 5],
      ],
    ],
  }));
  return {
    me,
    time: 0,
    seq: 50,
    posts,
    followers: 1284,
    trust: dubaiCast.map((_, i) => (i === 0 ? 82 : i === 2 ? 18 : 36)),
    following: [0, 1, 3, 4, 5, 6],
    chat: {
      0: [[0, 'You signed it! How did the team take the news?']],
      4: [[4, 'A few founders are having dinner on Thursday. Want a seat?']],
      3: [[3, 'Could we talk on the record about your contract?']],
      1: [[1, 'I took a shot of the skyline you might like.']],
      2: [[2, 'Big announcement. Hope your team is ready.']],
      5: [[5, 'Coffee in D3 this week?']],
    },
    unread: [4, 0],
    notes: [[1, 'followed you', 'person', 1]],
    seen: 0,
    memory: {},
    choice: null,
    done: false,
    viewed: [],
    log: [],
    xp: 0,
    quests: quests.slice(0, 3).map(([t, x]): Quest => [t, x]),
    qn: 3,
    why: {},
  } as unknown as State;
}

export function note(s: State, a: Id, t: string, d: NoteKind, id: number) {
  s.notes.unshift([a, t, d, id]);
  s.seen++;
}
export function dm(s: State, a: Id, t: string) {
  (s.chat[a] ??= []).push([a, t]);
  (s.chatAt ??= {})[a] = s.time;
  if (!s.unread.includes(a)) s.unread.push(a);
  note(s, a, 'sent you a message', 'chat', a);
}

/** Whole days the player has left a person's last message unanswered (0 if the player spoke last). */
export function leftOnRead(s: State, a: Id) {
  const h = s.chat[a];
  if (!h?.length || h.at(-1)![0] !== a) return 0;
  return Math.floor((s.time - (s.chatAt?.[a] ?? s.time)) / 1440);
}
const welcomeBack: Record<Temper, string> = {
  sassy: 'oh, NOW you remember me? 💅',
  proud: 'look who’s back.',
  dramatic: 'wow. you’re alive. incredible.',
  clingy: 'finally!! i was actually worried 🥺',
  warm: 'hey you! missed you 🤍',
  chill: '',
};
const checkInLines: Partial<Record<Temper, string[]>> = {
  clingy: ['hey where are you?? 🥺', 'did i do something? you went quiet', 'ok i miss talking to you, text me back'],
  warm: ['hey, just checking in. all good?', 'thinking of you, hope your week is ok 🤍'],
  dramatic: ['ok so we’re ignoring me now 🙃', 'wow. left on read. iconic.', 'fine. i’ll just talk to myself then'],
};
/** People left on read check in or stay silent, by personality: clingy after a day, warm and dramatic after two; proud, sassy and chill never. Once per silence, and it costs a little trust. */
export function checkIns(s: State) {
  for (const k of Object.keys(s.chat)) {
    const a = Number(k);
    if (!(a >= 0 && a < 1000) || s.blocked?.includes(a) || s.pinged?.[a]) continue;
    const days = leftOnRead(s, a),
      mood = temper(s, a),
      lines = checkInLines[mood];
    if (!lines || days < (mood === 'clingy' ? 1 : 2)) continue;
    dm(s, a, lines[(a + days) % lines.length]);
    (s.pinged ??= {})[a] = true;
    bond(s, a, mood === 'warm' ? -1 : -3, 'You left them on read.');
    remember(s, a, 'I checked on the player after ' + days + ' days of silence');
  }
}

/** Relationships change with trust: rivals can become something complicated, then more; close people who fall out become rivals. */
const drifts: [from: RegExp, to: string, when: (t: number) => boolean][] = [
  [/^(Rival|Enemy)$/, "It's complicated", (t) => t > 60],
  [/^It's complicated$/, 'Love interest', (t) => t > 75],
  [/^(Friend|Best friend|Crush|Love interest|Partner)$/, 'Rival', (t) => t < 15],
];
function drift(s: State, a: Id) {
  const was = s.chem?.[a];
  if (!was) return;
  const d = drifts.find(([from, , when]) => from.test(was) && when(s.trust[a]));
  if (!d) return;
  s.chem[a] = d[1];
  note(s, a, 'is now your ' + d[1].toLowerCase() + ' (was ' + was.toLowerCase() + ')', 'person', a);
  remember(s, a, 'Our relationship changed: ' + was + ' → ' + d[1]);
}

/** How fast trust moves with each relationship: close people warm up faster, rivals and enemies slower (and cool off faster). */
const pace: Record<string, number> = {
  Partner: 1.5, 'Best friend': 1.5, Fan: 1.3, Friend: 1.2, Family: 1.2, Crush: 1.2, 'Love interest': 1.2, "It's complicated": 1.1,
  Mentor: 1, 'Business partner': 0.8, Ex: 0.7, Rival: 0.6, Enemy: 0.4,
};
export function paced(chem: string | undefined, v: number) {
  const r = pace[chem || ''] ?? 1;
  if (!v || r === 1) return v;
  const x = v > 0 ? v * r : r < 1 ? v / r : v;
  return Math.sign(v) * Math.max(1, Math.round(Math.abs(x)));
}

/** Trust 5 or less: they block you. It lifts once trust climbs back to 20. */
export function bond(s: State, i: Id, v: number, why?: string) {
  if (!(i >= 0 && i < 1000)) return;
  v = paced(s.chem?.[i], v);
  s.trust[i] = Math.max(0, Math.min(100, s.trust[i] + v));
  if (why) (s.why ??= {})[i] = [v, why];
  drift(s, i);
  const b = (s.blocked ??= []);
  const before = s.trust[i] - v;
  if (v < 0 && s.trust[i] <= 5 && (before > 5 || v <= -5) && !b.includes(i)) {
    b.push(i);
    note(s, i, 'blocked you', 'person', i);
  } else if (s.trust[i] >= 20 && b.includes(i)) {
    s.blocked = b.filter((x) => x !== i);
    note(s, i, 'unblocked you', 'person', i);
  }
}

/** Skills move after every post, each 0-100. */
export function grow(s: State, d?: Partial<Record<string, unknown>>): Partial<Stats> {
  const out: Partial<Stats> = {};
  for (const k of stats) {
    const v = Math.round(Number(d?.[k]) || 0);
    const next = Math.max(0, Math.min(100, s.stats[k] + v));
    if (next !== s.stats[k]) out[k] = next - s.stats[k];
    s.stats[k] = next;
  }
  return out;
}

/** Offline: what the post shows about you. */
function judge(t: string, hot: boolean, kind: boolean, work: boolean): Partial<Stats> {
  const d: Partial<Stats> = { Clout: 1 + (work ? 2 : 0) };
  if (hot) {
    d.Sass = 3;
    d.Aura = 1;
  }
  if (kind) {
    d.Networking = 2;
    d.Aura = (d.Aura || 0) + 1;
  }
  if (t.includes('?')) d.Networking = (d.Networking || 0) + 1;
  if (/😂|🤣|lol|haha|lmao|joke|funny|ههه/i.test(t)) d.Humor = 3;
  return d;
}

/** Milestones: [task, done when, XP]. Checked after every action; each pays once. */
export const milestones: [string, (s: State) => boolean, number][] = [
  ['Follow 3 people', (s) => s.following.length >= 3, 15],
  ['Make your first post', (s) => s.posts.some((p) => p.a === -1), 20],
  ['Get your first reply', (s) => s.posts.some((p) => p.a === -1 && p.replies.some(([a]) => a !== -1)), 20],
  ['Talk to 5 people', (s) => Object.values(s.chat).filter((h) => h.some((m) => m[0] === -1)).length >= 5, 40],
  ['Add someone to your world', (s) => (s.extra?.length ?? 0) > 0, 30],
  ['Survive 3 events', (s) => s.events >= 3, 50],
  ['Gain 1,000 followers', (s) => s.followers - s.f0 >= 1_000, 30],
  ['Gain 10,000 followers', (s) => s.followers - s.f0 >= 10_000, 60],
  [verificationMilestone, earnedVerification, 80],
  ['Double your followers', (s) => s.followers >= 2 * s.f0, 50],
  ['Reach level 3', (s) => 1 + Math.floor(s.xp / 100) >= 3, 50],
  [skillMilestone, (s) => Object.values(s.stats).some((v) => v >= 30), 60],
  ['Have a best friend (trust 95)', (s) => s.trust.some((t) => t >= 95), 60],
  ['Reach 10x your followers', (s) => s.followers >= 10 * s.f0, 100],
  ['Reach level 10', (s) => 1 + Math.floor(s.xp / 100) >= 10, 200],
];
export function milestone(s: State): [string, number][] {
  upgrade(s);
  const got: [string, number][] = [];
  for (const [t, ok, x] of milestones)
    if (!s.miles.includes(t) && ok(s)) {
      s.miles.push(t);
      s.xp += x;
      got.push([t, x]);
    }
  return got;
}

/** Plans for a later day: [day, what, people]. They happen when that day arrives. */
export const dayAt = (time: number) => 1 + Math.floor((time + 1080) / 1440);
export const today = (s: State) => dayAt(s.time);
export const hoursUntilTomorrow = (s: State) => (1440 + 540 - ((s.time + 1080) % 1440)) / 60;
export const scheduledBy = (s: State, hours: number) =>
  (s.scheduledReactions || []).filter(({ day }) => day <= dayAt(s.time + Math.round(hours * 60)));

function scheduleReactions(s: State, moment: Moment, posts: RawPost[] = []) {
  (s.scheduledReactions ??= []).push({ day: today(s) + 1, moment, posts });
}
export function plan(s: State, day: number, what: string, people: Id[]) {
  upgrade(s);
  s.plans.push([day, what, people.slice(0, 4)]);
}
export function due(s: State): Plan[] {
  const d = today(s),
    now = (s.plans || []).filter((p) => p[0] <= d);
  s.plans = (s.plans || []).filter((p) => p[0] > d);
  return now;
}
/** Offline result of a plan, in the shape happen() takes. */
export function hangout(s: State, [day, what, people]: Plan): EventResult {
  const n = castOf(s).length;
  people = people.filter((a) => a < n && !s.blocked?.includes(a));
  return {
    title: 'Your plan: ' + short(what, 40),
    story: 'Day ' + day + '. ' + what,
    followers: 20 + 10 * people.length,
    posts: people
      .slice(0, 3)
      .map((a, k) => [
        a,
        ['Best day in a while. Thanks for having me.', 'Still laughing about today.', 'We should do this again soon.'][
          k
        ],
        [],
      ]),
    dm: people.length ? [people[0], 'Today was really good. Thank you.'] : null,
    changes: people.map((a): Change => [a, 3, 'Spent the day with you.']),
  };
}

/** A character's follower count: chosen, given by Claude, or a stable number from their name. */
export const fans = (s: State, a: Id): number =>
  s.fol?.[a] ??
  (a < 0
    ? s.followers
    : (star(who(s, a)?.[0])?.[3] ??
      ([...String(who(s, a)?.[0])].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 4000) * 997 + 1200));

/** How wild a post is, 0-10: shock topics, tags, shouting raise it; a bare "hi" is 0. Claude can judge it instead. */
const shock =
  /\b(leak\w*|files?|exposed?|arrest\w*|pregnan\w*|break ?up|broke up|divorc\w*|cheat\w*|fight|scandal|lawsuit|sued|fired|quit|secret|epstein|diddy|banned|died|engaged|married|hack\w*|scam|fraud|confess\w*|truth about|beef|diss)\b|فضيحة|تسريب|طلاق|خيانة/i;
export function heat(text: unknown): number {
  const t = String(text).trim();
  if (/^(hi|hey|hello|yo|gm|good morning|good night)\b[\s!.]*$/i.test(t)) return 0;
  let h = 1;
  if (shock.test(t)) h += 5;
  if (/@[\p{L}\p{N}_]/u.test(t)) h += 1;
  if (/[!?]{2,}/.test(t)) h += 1;
  if (/\b[A-Z]{4,}\b/.test(t)) h += 1;
  if (t.length > 140) h += 1;
  return Math.min(10, h);
}
/** Likes, reposts and reply counts follow the author's followers and the heat, like real X. */
export function reach(followers: number, h: number, seed = 0) {
  const r = ((seed * 9301 + 49297) % 233280) / 233280,
    likes = Math.round(
      Math.max(0, followers) * Math.min(0.25, 0.004 * 1.6 ** h * (0.7 + 0.6 * r)) +
        (h >= 6 ? 60 * 3 ** (h - 5) * (0.6 + 0.8 * r) : 0),
    );
  return { likes, shares: Math.round(likes * (0.08 + 0.07 * r)), talk: Math.round(likes * (0.02 + 0.02 * r)) };
}
export function spread(s: State, p: Post, h = heat(p.text)): Post {
  return Object.assign(p, reach(fans(s, p.a), h, p.id), { heat: h });
}

export function add(s: State, a: Id | string, text: string, likes = 0, replies: RawReply[] = [], time = s.time): Post {
  const p: Post = {
    id: s.seq++,
    a: acct(s, a),
    text,
    likes,
    replies: replies.map(([x, t]): Reply => [acct(s, x), t]),
    time,
    shares: 0,
  };
  spread(s, p);
  s.posts.unshift(p);
  mentionNotice(s, p.a, text, p.id);
  for (const [x, t] of p.replies) mentionNotice(s, x, t, p.id);
  return p;
}

/** The player posts. ai = Claude's verdict; scripted otherwise. */
export function publish(s: State, t: string, ai?: PostAI | null, online = false): Post {
  upgrade(s);
  const hot = ai
      ? ai.tone === 'hot'
      : /fake|lie|hate|jealous|rival|only|success|wrong|scam|fraud|steal|stole|copy|liar|betray|cancel|كذب|نجاح/i.test(
          t,
        ),
    kind = ai ? ai.tone === 'kind' : /thank|love|proud|شكرا|grateful/i.test(t),
    work = /contract|launch|team|company/i.test(t),
    q = t.includes('?');
  const n = castOf(s).length;
  const usual = s.cast
    ? Array.from({ length: Math.min(n, Math.max(1, Math.floor(heat(t) / 2))) }, (_, i) => (s.seq + i) % n)
    : hot
      ? [2, 3]
      : kind
        ? [0, 1]
        : work
          ? [4, 2]
          : [q ? 1 : 5];
  const given = (ai?.reactions || []).filter(([a]) => !(s.blocked as (Id | string)[]).includes(a));
  const targets = addressed(s, t).slice(0, 10);
  const responses: RawReply[] = (targets.length ? targets : given.length ? [] : usual)
    .filter((a) => !s.blocked.includes(a))
    .map(
      (a): RawReply =>
        given.find(([id]) => id === a) || [
          a,
          targets.length ? mentionPlayer(s, answerText(s, a, t, 'post')) : answerText(s, a, t, 'post'),
        ],
    );
  responses.push(...given.filter(([a]) => !(targets as (Id | string)[]).includes(a)).slice(0, 10 - responses.length));
  if (online) {
    const recent = recentPublicSpeech(s);
    for (const response of responses) {
      const [author, text] = response;
      response[1] = onlineReply(
        s,
        acct(s, author),
        t,
        'post',
        recent,
        given.some(([id, value]) => id === author && value === text) ? text : '',
      );
    }
  }
  const p = add(s, -1, t, 0, responses);
  if (Number.isFinite(ai?.heat)) spread(s, p, Math.max(0, Math.min(10, Math.round(ai!.heat!))));
  for (const [a] of p.replies) note(s, a, 'replied to your post', 'post', p.id);
  const changes: Change[] = ai
    ? ai.changes
    : s.cast
      ? []
      : hot
        ? [
            [2, -5, 'Took the jab personally.'],
            [0, 2, 'Worried about you after that post.'],
          ]
        : kind
          ? [
              [0, 3, 'Felt the gratitude.'],
              [1, 2, 'Loved the warmth of it.'],
            ]
          : work
            ? [
                [4, 2, 'Likes founders who talk about delivery.'],
                [2, -2, 'Sees another threat to Sentinel.'],
              ]
            : [];
  for (const [a, v, r] of changes) bond(s, a, v, r);
  const f = ai ? ai.followers : Math.max(hot ? 16 : kind ? 7 : 2, Math.round(p.likes * 0.04)),
    xp = 10;
  const doneIdx = ai
    ? ai.done
    : s.quests.map((_, i) => i).filter((i) => quests.find(([qt]) => qt === s.quests[i][0])?.[2].test(t));
  const done = doneIdx.map((i, k) => complete(s, i, ai?.quests[k]));
  s.xp += xp;
  const st = grow(s, ai?.stats || judge(t, hot, kind, work));
  const out: Outcome = {
    f,
    xp: xp + done.reduce((sum, [, x]) => sum + x, 0),
    changes,
    done,
    stats: st,
    story:
      ai?.story ||
      (s.cast
        ? 'Your post goes out. A few people react.'
        : hot
          ? 'The post spreads fast. Some read it as confidence, others as a dig at Sentinel.'
          : kind
            ? 'People share it with kind words. Your circle feels a little closer.'
            : work
              ? 'Investors take note of the update.'
              : 'A quiet post. A few friends check in.'),
  };
  p.out = out;
  if (ai) {
    if (ai.dm) dm(s, ai.dm[0], ai.dm[1]);
  } else if (!s.cast) {
    if (hot) dm(s, 0, 'I saw “' + short(t) + '”. Who upset you? This stays between us.');
    else if (!s.posts.slice(1).some((x) => x.a === -1))
      dm(s, 0, 'Saw your first post. How are you holding up after the deal?');
  }
  const buzz = (ai?.buzz || []).map(([a, text]): RawPost => [a, text, []]);
  scheduleReactions(s, { kind: 'post', text: t, heat: p.heat }, online ? newPublicPosts(s, buzz) : buzz);
  s.followers += f;
  return p;
}

const recallAsk = /remember|recall|what did i|my secret\?|تتذكر/i;
/** A DM. given = Claude's reply; scripted otherwise. */
export function message(s: State, a: Id, t: string, given?: string, online = false): string {
  const h = (s.chat[a] ??= []),
    m = (s.memory[a] ??= []);
  const away = h.at(-1)?.[0] === a ? leftOnRead(s, a) : 0;
  h.push([-1, t]);
  if (s.pinged) delete s.pinged[a];
  const prev = m.at(-1);
  let ans = given;
  if (!ans)
    ans = recallAsk.test(t)
      ? prev
        ? 'You told me “' + (m.findLast((x) => /secret|between us|private|سرّي/i.test(x)) || prev) + '”.'
        : 'You haven’t told me anything about that yet.'
      : /secret|private|between us|don.t tell|سرّي/i.test(t)
        ? a === 0
          ? 'You know me. This stays between us.'
          : 'Understood. I’ll keep that to myself.'
        : answerText(s, a, t, 'dm');
  if (online && !recallAsk.test(t)) {
    const seen = new Set(
      Object.values(s.chat).flatMap((lines) =>
        lines.slice(-8).flatMap(([id, text]) => (id >= 0 ? [speechKey(text)] : [])),
      ),
    );
    ans = onlineReply(s, a, t, 'dm', seen, given || (/secret|private|between us|don.t tell|سرّي/i.test(t) ? ans : ''));
  }
  if (!given && away >= 1) ans = (welcomeBack[temper(s, a)] + ' ' + ans).trim();
  if (away >= 1) remember(s, a, 'The player came back after leaving me on read for ' + away + (away === 1 ? ' day' : ' days'));
  if (!recallAsk.test(t)) m.push(t);
  h.push([a, ans]);
  (s.chatAt ??= {})[a] = s.time;
  bond(s, a, 2);
  return ans;
}

function onlineReply(
  s: State,
  a: Id,
  text: string,
  channel: 'post' | 'dm' | 'reply',
  seen: Set<string>,
  preferred = '',
  context = '',
) {
  const [name, bio] = who(s, a);
  const topic = text.replace(/(^|\s)@[\p{L}\p{N}_.]+/gu, ' ').trim() || context || text;
  const other = channel !== 'dm' ? addressed(s, text).find((id) => id !== a) : undefined;
  if (preferred && !seen.has(speechKey(preferred))) {
    seen.add(speechKey(preferred));
    return preferred;
  }
  const directedEmotion =
    /[ء-ي]|\b(jealous|jealousy|angry|pissed|lied|betrayed|sorry|apolog\w*|date|flirt|kiss|miss you)\b/i.test(topic);
  const situational = directedEmotion ? answerText(s, a, text, channel, context) : '';
  if (situational && !seen.has(speechKey(situational))) {
    seen.add(speechKey(situational));
    return situational;
  }
  const detail = short(topic.replace(/[.!?؟]+$/, ''), 85);
  const suffix =
    other === undefined ? '' : arabicLines(name) ? ' شو رأي @' + accountHandle(s, other) + '؟' : ' What does @' + accountHandle(s, other) + ' think?';
  return distinctReply(name, bio, detail, seen, suffix);
}

function newPublicPosts(s: State, posts: RawPost[]) {
  const seen = recentPublicSpeech(s);
  for (const pending of s.scheduledReactions || []) for (const [, text] of pending.posts) seen.add(speechKey(text));
  return posts.filter(([, text]) => {
    const key = speechKey(text);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** A story reply is intentionally shared with its owner and the people the player explicitly tags. */
export function replyToStoryMentions(s: State, owner: Id, text: string, caption: string) {
  const recipients = addressed(s, text).filter((a) => a !== owner);
  const seen = new Set(
    Object.values(s.chat).flatMap((lines) => lines.slice(-8).flatMap(([a, line]) => (a >= 0 ? [speechKey(line)] : []))),
  );
  for (const a of recipients) {
    const reply = onlineReply(s, a, text, 'dm', seen, '', caption);
    message(s, a, text, reply);
    if (!s.unread.includes(a)) s.unread.push(a);
    note(s, a, 'replied to your story mention', 'chat', a);
  }
  return recipients;
}

/** Offline replies react to what was said, with relationship and channel guiding the tone. */
export function answerText(s: State, a: Id, t: string, channel: 'post' | 'dm' | 'reply', talkingAbout = ''): string {
  const words = t.replace(/(^|\s)@[\p{L}\p{N}_.]+/gu, ' ').trim();
  const detail = short((words || talkingAbout || t).replace(/[.!?؟]+$/, '').trim(), 65);
  const bondType = s.chem?.[a] || '';
  const trust = s.trust[a] ?? 38;
  const rival = /rival|enemy|ex/i.test(bondType) || trust < 30;
  const closeFriend = /friend|partner|family|crush|love interest|complicated/i.test(bondType) || trust >= 70;
  const privateChat = channel === 'dm';
  if (/[ء-ي]/.test(words) || arabicLines(who(s, a)?.[0])) {
    if (/كذب|خيانة|غيور|غيرة|غضب/.test(words)) return 'عن «' + detail + '»؟ خلّينا نحكي بصراحة. ليش قلت هيك؟';
    if (/[؟?]/.test(words)) return 'سؤالك عن «' + detail + '» مهم. شو النتيجة اللي بدّك توصل إلها؟';
    return closeFriend
      ? 'سمعتك بخصوص «' + detail + '». أنا معك، احكيلي شو صار.'
      : 'قرأت كلامك عن «' + detail + '». شو اللي صار بالضبط؟';
  }
  if (!words) return 'You tagged me. What did you want to ask?';
  if (/\b(jealous|jealousy|picked .+ over me|replaced me|ignored me|left me out)\b/i.test(words))
    return rival
      ? 'Jealous? Don’t flatter yourself. If you’ve got something to say about “' + detail + '”, say it to me.'
      : privateChat
        ? 'Yeah, I was jealous. I didn’t like feeling left out, and I should’ve told you.'
        : 'That hit a nerve. We can talk about “' + detail + '” in private.';
  if (/\b(hate|lied|liar|betrayed|betrayal|fake|stole|fuck(?:ing)?|pissed|angry|scam|cheat(?:ed|ing)?)\b/i.test(words))
    return rival
      ? 'What the hell? If “' + detail + '” is about me, own it and tell me what I supposedly did.'
      : privateChat
        ? 'I can tell “' + detail + '” is getting to you. Tell me what happened before I take a side.'
        : '“' + detail + '” is a hell of a thing to say publicly. What happened?';
  if (/\b(date|flirt|crush|kiss|miss you|hot)\b/i.test(words) && closeFriend && !star(who(s, a)?.[0]))
    return privateChat
      ? '“' + detail + '”? You’re making me blush. What did you have in mind?'
      : 'You’re bold for putting “' + detail + '” out here. Ask me in private.';
  if (/\b(thanks?|thank you|proud|congrats|congratulations|grateful|love that)\b/i.test(words))
    return closeFriend
      ? '“' + detail + '” actually made me smile. I’m glad you told me.'
      : 'I appreciate you saying “' + detail + '”. That was kind of you.';
  if (/\b(sorry|apolog(?:y|ize|ise)|my fault)\b/i.test(words))
    return rival
      ? 'I heard the apology. I’m still angry, so give me a little space.'
      : 'I appreciate you owning that. Can we talk about what to do next?';
  if (talkingAbout && /\b(see you there|i can make it|count me in)\b/i.test(words))
    return 'Glad you’re coming. I’ll send the details before we meet.';
  if (privateChat && /\b(can we meet|want to meet|meet me|are you free)\b/i.test(words))
    return rival
      ? 'Tell me what we would be meeting about first. I don’t want another argument.'
      : 'I can make time. Where did you want to meet, and when?';
  if (words.includes('?'))
    return rival
      ? 'About “' + detail + '”? I’d need more than your side of the story.'
      : talkingAbout
        ? 'About “' + detail + '”? What part of “' + short(talkingAbout, 45) + '” did you want me to explain?'
        : 'About “' + detail + '”? Tell me what you want to happen and I’ll give you my honest take.';
  if (/\b(hey|hello|hi)\b[!,. ]*$/i.test(words))
    return closeFriend ? 'Hey, good to hear from you. What are you up to?' : 'Hey. What’s on your mind?';
  if (rival) return 'I read what you said about “' + detail + '”. I see it differently.';
  return talkingAbout
    ? 'I saw your reply. What did you mean by “' + detail + '”?'
    : closeFriend
      ? 'I hear you on “' + detail + '”. What happened next?'
      : '“' + detail + '” caught my attention. What made you bring it up?';
}

/** Quote a post without cutting a word in half. */
export function short(t: string, n = 60) {
  return t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '') + '…';
}
/** About one post per three simulated hours, 1 to 6 per advance. */
export const postsFor = (h: number) => Math.min(6, Math.max(1, Math.round(h / 3)));
/** Closest people first; the player (-1) never appears here. */
export const close = (s: State) =>
  castOf(s)
    .map((_, i) => i)
    .sort((a, b) => s.trust[b] - s.trust[a]);

/** Time passes. Public follow-ups are released on their scheduled simulated day. */
export function advance(s: State, h: number, world?: RawPost[] | null, dms?: Reply[] | null, online = false) {
  const scheduled = scheduledBy(s, h);
  s.time += Math.round(h * 60);
  if (scheduled.length) s.scheduledReactions = s.scheduledReactions!.filter(({ day }) => day > today(s));
  const moment = scheduled.at(-1)?.moment;
  const queued = scheduled.flatMap(({ day, posts }) => posts.map((post) => ({ day, post })));
  const total = moment ? Math.max(0, 10 - queued.length) : postsFor(h);
  const draft: RawPost[] = (online ? newPublicPosts(s, world || []) : world || []).slice(0, moment ? total : undefined);
  const written = recentPublicSpeech(s);
  if (online) for (const [, text] of draft) written.add(speechKey(text));
  if (online)
    for (const {
      post: [, text],
    } of queued)
      written.add(speechKey(text));
  const n = castOf(s).length;
  if (n && (!draft.length || moment || online)) {
    const seen = new Set([...draft.map(([a]) => a), ...queued.map(({ post: [a] }) => a)]);
    const tagsPlayer = (text: string) => [...resolvedMentions(s, text).values()].includes(-1);
    const targets = scheduled.slice(-5).reverse();
    const desired = moment ? Math.max(targets.length, (moment.heat ?? heat(moment.text)) >= 6 ? 5 : 3) : 0;
    const need = Math.max(
      0,
      Math.min(total, desired - queued.length - draft.filter(([, text]) => tagsPlayer(text)).length),
    );
    for (let k = 0, given = draft.length; k < total - given; k++) {
      let a = (s.seq * 7 + 3 + k * 5) % n;
      for (let j = 0; seen.has(a) && j < n; j++) a = (a + 1) % n;
      seen.add(a);
      const topic = k < need ? targets[k % targets.length].moment : null;
      const text = topic
        ? aboutYou(s, a, topic)
        : s.cast || !dubaiSecond[a]
          ? ownLines(who(s, a)?.[0])?.[(s.seq + k) % 6] || plain[(s.seq + k) % plain.length]
          : dubaiSecond[a] + ' ' + ['#Dubai', '#AfterHours', '#CityLife'][(s.seq + k) % 3];
      if (online) {
        const [name, bio] = who(s, a);
        const candidate = topic ? text : '';
        const unique =
          candidate && !written.has(speechKey(candidate)) ? candidate : distinctPost(name, bio, s.seq + k, written);
        if (!unique) continue;
        written.add(speechKey(unique));
        draft.push([a, unique, []]);
      } else draft.push([a, text, topic ? [] : [[(a + 1) % n, 'Just saw this. Call me?']]]);
    }
  }
  if (moment) {
    draft.sort(
      (a, b) =>
        Number(a[1].toLowerCase().includes('@' + s.me.handle.toLowerCase())) -
        Number(b[1].toLowerCase().includes('@' + s.me.handle.toLowerCase())),
    );
  }
  // Spread the new posts over the last few hours of the skip, so the feed reads 3h, 1h, 20m, now, not all "now".
  const span = Math.min(Math.round(h * 60), 240),
    fresh = draft.length + queued.filter(({ day }) => day === today(s)).length;
  let k = 0;
  const stamp = () => s.time - span + Math.round((span * ++k) / fresh);
  for (const [a, text, replies] of draft) add(s, a, text, 0, replies, stamp());
  for (const {
    day,
    post: [a, text, replies],
  } of queued) {
    const time = Math.min(s.time, (day - 1) * 1440 - 1080 + 540);
    const p = add(s, a, text, 0, replies, day === today(s) ? stamp() : time);
    note(s, p.a, 'posted about you', 'post', p.id);
  }
  if (queued.some(({ day }) => day < today(s))) s.posts.sort((a, b) => b.time - a.time);
  if (s.free) dropIn(s, Math.min(3, Math.max(1, Math.round(h / 4))));
  checkIns(s);
  if (h >= 24) for (const a of [...(s.blocked || [])]) bond(s, a, 4, 'Cooled off a little.');
  if (dms) for (const [a, t] of dms) dm(s, a, t);
  else if (h >= 3) {
    const a = close(s)[s.seq % 3];
    if (a !== undefined)
      dm(
        s,
        a,
        online
          ? onlineReply(s, a, s.posts[0]?.text || 'How has your day been?', 'dm', recentPublicSpeech(s))
          : firstLines[s.seq % firstLines.length],
      );
  }
}

/** A sudden situation the player must answer. Offline it is one of four, with three ways to respond. */
export function incident(s: State) {
  s.rolls = (s.rolls || 0) + 1;
  const [title, story] = dramas[(s.seq + s.rolls) % dramas.length];
  return { title, story, choices: ['Address it head-on', 'Laugh it off in public', 'Say nothing and let it pass'] };
}

/** What happened after the player answered. Public reactions are delivered tomorrow. */
export function happen(s: State, e: EventResult, immediate = false, online = false) {
  upgrade(s);
  const response = e.choice?.trim();
  const tagged = online ? e.targets || addressed(s, [e.title, e.story, response].join(' ')) : [];
  if (!e.posts) {
    const original = dramas.find(([title]) => title === e.title);
    const k =
      e.k ??
      (/\b(cancel|decline|leave|walk away|step away|ignore|stay quiet|say nothing)\b/i.test(response || '')
        ? 2
        : /\b(laugh|joke|meme|tease)\b/i.test(response || '')
          ? 1
          : /\b(ask|clarify|check|investigate|verify)\b/i.test(response || '')
            ? 3
            : 0);
    const story = e.story || original?.[1] || 'Your circle is waiting to see what you’ll do.';
    const consequences = [
      'Your response gets people talking.',
      'The tension eases as people pick up on the joke.',
      'The attention fades as you step back.',
      'People hold off on taking sides while you ask for more details.',
    ];
    const a = (s.seq * 5 + 1) % castOf(s).length;
    const b = close(s).find((x) => x !== a);
    const responseText = response
      ? ' You chose: “' + response + '” '
      : ' ' + ['You face it directly.', 'You laugh it off.', 'You stay quiet.'][k] + ' ';
    const followUp = response
      ? mentionPlayer(s, 'responded to “' + e.title + '”: “' + short(response, 120) + '” ' + consequences[k])
      : mentionPlayer(s, 'was at the centre of “' + e.title + '”. ' + consequences[k]);
    const context = e.story && e.story !== original?.[1] ? ' ' + short(e.story, 140) : '';
    e = {
      title: e.title,
      story: story + responseText + consequences[k],
      followers: [60, 30, 5, 14][k],
      posts: Number.isInteger(a) ? [[a, followUp + context, []]] : [],
      dm:
        b === undefined
          ? null
          : [
              b,
              response
                ? 'I heard about “' + short(response, 85) + '”. How are you feeling?'
                : original?.[2] || 'How are you holding up?',
            ],
      changes: Number.isInteger(a)
        ? [
            [
              a,
              [-2, 1, -1, 2][k],
              [
                'Had mixed feelings about your public response.',
                'Laughed along with you.',
                'Took your silence as distance.',
                'Respected that you asked for more details.',
              ][k],
            ],
          ]
        : [],
    };
  }
  const story = e.title + '. ' + e.story;
  if (online) {
    const recent = recentPublicSpeech(s);
    const posts = newPublicPosts(s, e.posts || []);
    for (const [, text] of posts) recent.add(speechKey(text));
    for (const a of tagged) {
      if (a < 0 || !who(s, a) || s.blocked.includes(a) || posts.some(([author]) => author === a)) continue;
      const reply = onlineReply(s, a, response || e.story, 'reply', recent, '', e.story);
      posts.push([a, mentionPlayer(s, reply), []]);
    }
    e.posts = posts;
  }
  if (immediate) {
    for (const [a, text, replies] of e.posts!) {
      const p = add(s, a, text, 0, replies);
      note(s, p.a, 'posted about you', 'post', p.id);
    }
  } else scheduleReactions(s, { kind: 'event', text: e.title, response, heat: 7 }, e.posts);
  if (e.dm) dm(s, e.dm[0], e.dm[1]);
  for (const [a, v, r] of e.changes || []) bond(s, a, v, r);
  s.followers += e.followers || 0;
  s.xp += 20;
  s.log.push(e.title);
  s.events = (s.events || 0) + 1;
  return { f: e.followers || 0, xp: 20, changes: e.changes || [], done: [] as Quest[], story };
}

/** The player replies to a post. ai = Claude's replies [[a,text]]; the author (and anyone tagged) answers otherwise. */
const onlookers = ['stan.account', 'tea.spill.daily', 'meme.central', 'realtalk.nobody', 'vibes.only', 'pop.crave.fan'];
const onlookerLines = {
  hot: ['ok this is getting messy 👀', 'screenshotting this before it gets deleted', 'the way you said that 💀', 'not you starting drama in the replies', 'popcorn ready 🍿'],
  kind: ['this is actually sweet', 'love this energy', 'facts', 'w reply', 'protect this person at all costs'],
};
/** Offline, an outside account reacts to what the player just said, so threads feel crowded like the real thing. */
function onlooker(s: State, replies: Reply[], t: string, seed: number) {
  const lines = onlookerLines[heat(t) >= 5 ? 'hot' : 'kind'];
  replies.push([acct(s, onlookers[seed % onlookers.length]), lines[(seed + t.length) % lines.length]]);
}

/** The small outcome of replying (under a post or a story): who answered, how trust moved with people you follow, a few followers. The clock does not move. */
export function replyOutcome(s: State, t: string, trustBefore: number[], answered: number, place: string): Outcome {
  const f = Math.round((heat(t) + 2) * (1 + Math.log10(s.followers + 10)));
  s.followers += f;
  s.xp += 3;
  const changes: Change[] = s.following
    .filter((a) => a >= 0 && a < 1000 && s.trust[a] !== trustBefore[a])
    .map((a): Change => [a, s.trust[a] - (trustBefore[a] ?? 0), s.why[a]?.[1] || 'Your reply']);
  return {
    f,
    xp: 3,
    changes,
    done: [],
    story: answered ? answered + (answered === 1 ? ' person replied to you ' : ' people replied to you ') + place + '.' : 'Your reply is up ' + place + '.',
  };
}

const fanStory = ['obsessed 😍', 'where is this??', 'the vibes 🔥', 'ok but the fit', 'need this energy today', '😂😂 why is this me', 'screenshotting this'];
const ownerStory = ['haha thank you 🤍', 'you know it 😉', 'come through next time', 'stop 😭', 'secret spot 🤫', 'love you guys'];
const ownerStoryArabic = ['تسلم 🤍', 'حبيبي والله', 'قريباً 😉', 'شكراً من قلبي', 'هههه 😂'];
export type StoryEntry = State['stories'][number];
/** The thread under a story: found or created, with 2-4 comments and the owner answering the first, written once. */
export function storyThread(s: State, a: Id, caption: string): StoryEntry {
  let e = s.stories.findLast((x) => x[0] === a && x[1] === caption);
  if (!e) {
    e = [a, caption, s.time];
    s.stories.unshift(e);
    s.stories.length = Math.min(s.stories.length, 30);
  }
  if (!e[3]) {
    const seed = [...caption].length + a * 7 + s.seq;
    const r: Reply[] = [];
    for (let k = 0; k < 2 + (seed % 2); k++)
      r.push([acct(s, onlookers[(seed + k * 5) % onlookers.length]), fanStory[(seed + k * 3) % fanStory.length]]);
    const n = castOf(s).length,
      friend = n > 1 ? (a + 1 + (seed % (n - 1))) % n : -1;
    if (friend >= 0 && friend !== a) r.push([friend, answerText(s, friend, caption, 'reply', caption)]);
    const own = arabicLines(who(s, a)?.[0]) ? ownerStoryArabic : ownerStory;
    r.splice(1, 0, [a, '@' + accountHandle(s, r[0][0]) + ' ' + own[seed % own.length]]);
    e[3] = r;
  }
  return e;
}

/** The player comments publicly on a story: the owner (Claude's lines, or scripted) and maybe someone else answer. */
export function storyComment(s: State, e: StoryEntry, t: string, ai?: RawReply[] | null) {
  const a = e[0],
    r = (e[3] ??= []);
  r.push([-1, t]);
  bond(s, a, 2);
  remember(s, a, 'The player commented "' + t.slice(0, 60) + '" on my story "' + e[1].slice(0, 50) + '"');
  const said = ai?.length ? ai : [[a, answerText(s, a, t, 'reply', e[1])] as RawReply];
  for (const [x, line] of said) {
    const id = acct(s, x);
    if (s.blocked?.includes(id)) continue;
    r.push([id, line]);
    remember(s, id, 'I answered the player on ' + (id === a ? 'my' : who(s, a)[0] + "'s") + ' story: "' + line.slice(0, 60) + '"');
  }
  if (!ai?.length) onlooker(s, r, t, r.length + s.seq);
  note(s, a, 'replied to your story comment', 'person', a);
  return said.length;
}

export function comment(s: State, id: number, t: string, ai?: RawReply[] | null, online = false): Post | undefined {
  const p = s.posts.find((x) => x.id === id);
  if (!p) return;
  p.replies.push([-1, t]);
  if (p.a >= 0) bond(s, p.a, 2);
  if (p.a >= 0) remember(s, p.a, 'The player replied "' + t.slice(0, 60) + '" under my post "' + p.text.slice(0, 50) + '"');
  const responses: RawReply[] = (ai || []).slice();
  const tagged = addressed(s, t);
  const previous = p.a === -1 && !tagged.length ? p.replies.findLast(([a]) => a >= 0)?.[0] : undefined;
  const targets = [...new Set([previous ?? p.a, ...tagged])].filter((a) => a >= 0 && !s.blocked?.includes(a));
  for (const a of targets.slice(0, 6))
    if (!responses.some(([x]) => x === a)) {
      const text = answerText(s, a, t, 'reply', p.text);
      responses.push([a, tagged.includes(a) ? mentionPlayer(s, text) : text]);
    }
  const seen = online ? recentPublicSpeech(s) : null;
  for (const [x, value] of responses) {
    const a = acct(s, x);
    const r = seen
      ? onlineReply(s, a, t, 'reply', seen, ai?.some(([id, line]) => id === x && line === value) ? value : '', p.text)
      : value;
    if (s.blocked?.includes(a)) continue;
    p.replies.push([a, r]);
    note(s, a, 'replied to you', 'post', id);
    mentionNotice(s, a, r, id);
    remember(s, a, 'I answered the player under ' + (p.a === a ? 'my' : p.a === -1 ? 'their' : who(s, p.a)[0] + "'s") + ' post: "' + r.slice(0, 60) + '"');
  }
  // Offline, someone else who knows the author joins in, so stars talk to each other too.
  const n = castOf(s).length;
  if (!ai && n > 2 && p.a >= 0 && p.a < 1000 && (p.id + p.replies.length) % 2 === 0) {
    const k = (p.id * 3 + s.seq) % n;
    if (k !== p.a && !s.blocked?.includes(k) && !p.replies.some(([x]) => x === k)) {
      const r = '@' + accountHandle(s, p.a) + ' ' + answerText(s, k, p.text, 'reply', p.text);
      p.replies.push([k, r]);
      remember(s, k, 'I replied to ' + who(s, p.a)[0] + ' under their post');
    }
  }
  if (!ai && !online) onlooker(s, p.replies, t, p.id + p.replies.length);
  return p;
}
