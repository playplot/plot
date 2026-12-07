// The legacy engine.test.js, same assertions. Checks of Claude's output clean-up live with the server.
import { test, expect } from 'vitest';
import {
  freeform,
  bond,
  checkIns,
  temper,
  dm,
  replyOutcome,
  storyThread,
  storyComment,
  remember,
  minded,
  paced,
  regionOf,
  loadAllStars,
  ownLines,
  starArabic,
  addPerson,
  acct,
  accountHandle,
  advance,
  castOf,
  comment,
  create,
  dubaiCast,
  example,
  fans,
  goalPct,
  groups,
  hangout,
  happen,
  hoursUntilTomorrow,
  heat,
  incident,
  level,
  message,
  milestone,
  plan,
  postsFor,
  preset,
  presets,
  publish,
  reach,
  replyToStoryMentions,
  resolvedMentions,
  star,
  starStory,
  start,
  speechKey,
  upgrade,
  verifiedPlayer,
  who,
  celebs,
  due,
  type PostAI,
  type State,
} from './index';

const world = () => start({ name: 'Mo', handle: 'mo', bio: 'Founder' });
/** What ai.js clean() returns for a mostly empty Claude answer, with the given fields. */
const cleaned = (x: Partial<PostAI>): PostAI => ({
  heat: 0,
  tone: 'neutral',
  reactions: [],
  buzz: [],
  dm: null,
  story: '',
  followers: 0,
  changes: [],
  stats: { Clout: 0, Networking: 0, Sass: 0, Humor: 0, Aura: 0 },
  done: [],
  quests: [],
  ...x,
});
const last = <T>(a: T[]) => a[a.length - 1];

test('online mentions route to each character without repeating a model reply', () => {
  const s = world();
  const rami = '@' + accountHandle(s, 0),
    nadia = '@' + accountHandle(s, 3);
  const post = publish(
    s,
    `${rami} ${nadia} What did you hear at Meridian?`,
    cleaned({
      reactions: [
        [0, 'Meet me on the roof.'],
        [3, 'Meet me on the roof!'],
      ],
    }),
    true,
  );
  expect(post.replies.map(([a]) => a)).toEqual([0, 3]);
  expect(new Set(post.replies.map(([, text]) => speechKey(text))).size).toBe(2);
  expect(post.replies[1][1]).toContain('Meridian');
  comment(s, post.id, `${nadia} Who was there?`, null, true);
  expect(last(post.replies)[0]).toBe(3);
  const recipients = replyToStoryMentions(s, 0, `${nadia} What do you think of the rooftop?`, 'View from Meridian');
  expect(recipients).toEqual([3]);
  expect(last(s.chat[3])[1]).toContain('rooftop');
});

test('population and conversation seeds', () => {
  const s = world();
  expect(dubaiCast.length).toBe(24);
  expect(s.posts.length).toBe(50);
  expect(s.posts.flatMap((p) => p.replies).length).toBe(100);
  expect(Object.keys(s.chat).length).toBe(6);
});

test('controversy changes exposure, trust and inbox', () => {
  const s = world(),
    p = publish(s, 'Fake friends only love success');
  expect(p.replies[0][0]).toBe(2);
  expect(s.trust[2]).toBeLessThan(18);
  expect(last(s.chat[0])[1]).toMatch(/Fake/);
  expect(s.followers).toBe(1300);
});

test('private recall survives save and stays out of public channels and other worlds', () => {
  let s = world();
  message(s, 0, 'Secret: blue falcon');
  s = JSON.parse(JSON.stringify(s));
  message(s, 0, 'hello');
  expect(message(s, 0, 'remember?')).toMatch(/blue falcon/);
  expect(message(s, 2, 'remember?')).not.toMatch(/falcon/);
  expect(JSON.stringify([s.posts, s.notes, world()])).not.toMatch(/falcon/);
});

test('simulated time generates independent activity and unique posts', () => {
  const s = world();
  for (let i = 0; i < 20; i++) advance(s, 3);
  expect(new Set(s.posts.map((p) => p.id)).size).toBe(70);
  expect(s.time).toBe(3600);
});

test('Claude replies replace scripted ones', () => {
  const s = world();
  expect(message(s, 3, 'hi', 'Off the record?')).toBe('Off the record?');
  expect(last(s.chat[3])[1]).toBe('Off the record?');
  const p = publish(s, 'nice day', cleaned({ tone: 'hot', reactions: [[5, 'Bold.']] }));
  expect(p.replies).toEqual([[5, 'Bold.']]);
  expect(s.chat[0].length).toBe(1);
});

test('check-in DM comes from Claude when given, and the scripted one never cuts a word', () => {
  let s = world();
  publish(s, 'Fake friends always show up again once you start winning big this year');
  expect(last(s.chat[0])[1]).toMatch(/start winning…”/);
  s = world();
  publish(s, 'Funny how people change', cleaned({ tone: 'hot', dm: [1, 'You okay?'] }));
  expect(last(s.chat[1])[1]).toBe('You okay?');
  expect(s.chat[0].length).toBe(1);
  expect(s.trust[2]).toBe(18);
});

test('advancing time adds more posts for longer gaps, or Claude posts when given', () => {
  const s = world();
  expect([1, 3, 24].map(postsFor)).toEqual([1, 1, 6]);
  advance(s, 24);
  expect(s.posts.length).toBe(56);
  // A day's new posts are spread over the last hours, newest now, not all stamped "now".
  const fresh = s.posts.slice(0, 6).map((p) => s.time - p.time);
  expect(fresh[0]).toBe(0);
  expect(new Set(fresh).size).toBe(6);
  expect(Math.max(...fresh)).toBeLessThan(240);
  advance(s, 3, [
    [4, 'Tables set for Friday.', [[6, 'Save me a spot.']]],
    [9, 'Courtyard sketches today.', []],
  ]);
  expect(s.posts.length).toBe(58);
  expect(s.posts[0].text).toBe('Courtyard sketches today.');
  expect(s.posts[1].replies).toEqual([[6, 'Save me a spot.']]);
});

test('relationships are bounded', () => {
  const s = world();
  for (let i = 0; i < 60; i++) message(s, 0, 'Hello');
  expect(s.trust[0]).toBe(100);
});

test('posts give XP, finish side quests and explain relationship changes', () => {
  const s = world();
  let p = publish(s, 'Thank you to the team, we did it. Join us tonight?');
  expect(p.out!.done.map((q) => q[0])).toEqual(['Thank someone in public', 'Ask your followers a question']);
  expect(s.xp).toBe(60);
  expect(p.out!.xp).toBe(60);
  expect(s.quests.length).toBe(3);
  expect(s.quests.some(([t]) => p.out!.done.some(([d]) => d === t))).toBe(false);
  expect(s.why[0]).toEqual([3, 'Felt the gratitude.']);
  expect(s.trust[0]).toBe(85);
  publish(s, 'Fake friends only love success');
  expect(s.why[2][0]).toBe(-5);
  expect(level(s)).toBe(2);
  expect(goalPct(s)).toBe(11);
  expect(s.quests.map((q) => q[0])).toEqual([
    'Tease your next launch',
    'Share a win from your team',
    'Post about the city at night',
  ]);
  const ai = cleaned({
    tone: 'hot',
    story: 'It blew up.',
    followers: 5000,
    changes: [[3, 10, 'Smells a story.']],
    done: [1],
    quests: [['Give Nadia an interview', 100]],
  });
  const before = s.quests[1][0],
    xp = s.xp;
  p = publish(s, 'anything', ai);
  expect(s.quests[1][0]).toBe('Give Nadia an interview');
  expect(p.out!.done[0][0]).toBe(before);
  expect(s.xp).toBe(xp + 10 + p.out!.done[0][1]);
  expect(s.why[3][1]).toBe('Smells a story.');
  const old = world() as Partial<State>;
  for (const k of ['xp', 'quests', 'qn', 'why'] as const) delete old[k];
  const up = upgrade(old);
  expect(up.xp).toBe(0);
  expect(up.quests.length).toBe(3);
  publish(up, 'hello?');
  expect(up.xp).toBe(30);
});

test('a custom world uses its own cast offline and with Claude, and never Dubai lines', () => {
  const w = {
    name: 'London Lights',
    setting: 'Music scene in London',
    goal: 'Headline Wembley',
    followers: 900,
    cast: Array.from({ length: 10 }, (_, i): [string, string, string, number] => [
      'Star ' + i,
      'Singer · London',
      'First post ' + i,
      i * 10,
    ]),
    dms: [[3, 'Studio tonight?']] as [number, string][],
    quests: [['Drop a teaser', 40]] as [string, number][],
  };
  const s = create({ name: 'Mo', handle: 'mo', bio: 'Artist' }, w);
  expect(castOf(s).length).toBe(10);
  expect(s.trust).toEqual(Array(10).fill(0));
  expect(s.chat).toEqual({});
  expect(s.following).toEqual([]);
  expect(s.goal).toBe('Headline Wembley');
  expect(s.quests).toEqual([['Drop a teaser', 40]]);
  const p = publish(s, 'Fake friends only love success');
  message(s, 3, 'dinner at meridian?');
  for (let i = 0; i < 5; i++) advance(s, 24);
  expect(JSON.stringify(s)).not.toMatch(/Sentinel|Meridian rooftop|Omar|Zaid|#Dubai/);
  expect(s.posts.every((x) => x.a < 10 && x.replies.every(([a]) => a < 10))).toBe(true);
  expect(p.out!.changes).toEqual([]);
  publish(s, 'thanks all', cleaned({ tone: 'kind', reactions: [[9, 'Love it']], dm: [2, 'Proud of you'] }));
  expect(last(s.chat[2])[1]).toBe('Proud of you');
});

test('the world moves on its own: first messages, events and replies on posts', () => {
  const s = world(),
    before = s.chat[0].length;
  advance(s, 1);
  expect(s.chat[0].length).toBe(before);
  advance(s, 3);
  expect(Object.values(s.chat).flat().length).toBe(7);
  const n = Object.values(s.chat).flat().length;
  advance(s, 3, [], [[7, 'Run tomorrow?']]);
  expect(Object.values(s.chat).flat().length).toBe(n + 1);
  expect(s.chat[7][0][1]).toBe('Run tomorrow?');
  advance(s, 3, [], []);
  expect(Object.values(s.chat).flat().length).toBe(n + 1);
  const f = s.followers,
    e = incident(s);
  expect(e.choices.length).toBe(3);
  let o = happen(s, { title: e.title, story: '', k: 0 });
  expect(s.followers).toBe(f + 60);
  expect(o.xp).toBe(20);
  expect(o.story.length).toBeGreaterThan(20);
  expect(s.notes.some(([, text]) => text === 'posted about you')).toBe(false);
  expect(o.changes[0][1]).toBeLessThan(0);
  o = happen(s, {
    title: 'Leak',
    story: 'Your deck leaked.',
    followers: -40,
    posts: [[3, 'Who leaked it?', [[2, 'Not me.']]]],
    dm: [0, 'Call me now.'],
    changes: [[2, -4, 'Suspected of the leak.']],
  });
  expect(s.posts.some((p) => p.text === 'Who leaked it?')).toBe(false);
  advance(s, hoursUntilTomorrow(s), null, []);
  expect(s.posts[0].text).toBe('Who leaked it?');
  expect(s.notes[0][1]).toBe('posted about you');
  expect(last(s.chat[0])[1]).toBe('Call me now.');
  expect(s.why[2]).toEqual([-4, 'Suspected of the leak.']);
  expect(o.story).toBe('Leak. Your deck leaked.');
  const p = s.posts.find((x) => x.a === 4)!,
    t = s.trust[4];
  comment(s, p.id, 'See you there');
  const at = p.replies.findIndex(([, x]) => x === 'See you there');
  expect(p.replies.slice(at, at + 2)).toEqual([
    [-1, 'See you there'],
    [4, 'Glad you’re coming. I’ll send the details before we meet.'],
  ]);
  expect(s.trust[4]).toBe(t + 2);
  comment(s, p.id, 'Again', [
    [4, 'Sure.'],
    [6, 'Me too!'],
  ]);
  expect(p.replies.slice(-3)).toEqual([
    [-1, 'Again'],
    [4, 'Sure.'],
    [6, 'Me too!'],
  ]);
  expect(s.notes[0][0]).toBe(6);
});

test('added characters, chemistry and outside accounts', () => {
  const s = world(),
    n = castOf(s).length;
  const a = addPerson(s, ['Maya Lee', 'Singer · LA', 'New single Friday.'], 'Rival');
  expect(a).toBe(n);
  expect(castOf(s).length).toBe(n + 1);
  expect(s.trust[a]).toBe(20);
  expect(s.chem[a]).toBe('Rival');
  expect(s.posts[0].a).toBe(a);
  const p = publish(s, 'Big news tonight', {
    tone: 'hot',
    reactions: [['Fame Drop', 'Wow.']],
    buzz: [['Fame Drop', 'They just announced it.']],
    dm: null,
    story: '',
    followers: 10,
    changes: [],
    done: [],
    quests: [],
  });
  const k = acct(s, 'Fame Drop');
  expect(k).toBe(1000);
  expect(who(s, k)[0]).toBe('Fame Drop');
  expect(s.posts[0].a).toBe(-1);
  expect(p.replies[0][0]).toBe(k);
  advance(s, hoursUntilTomorrow(s), null, []);
  expect(s.posts[0].a).toBe(k);
  expect(s.crowd.length).toBe(1);
});

test('skills, milestones, blocking, plans and follower counts', () => {
  const s = upgrade(world());
  expect(Object.values(s.stats)).toEqual([0, 0, 0, 0, 0]);
  const p = publish(s, 'Thank you all, haha, what a week?');
  expect(p.out!.stats!.Humor! > 0 && p.out!.stats!.Networking! > 0).toBe(true);
  expect(s.stats.Humor).toBe(3);
  const m = milestone(s);
  expect(m.map((x) => x[0])).toEqual(['Follow 3 people', 'Make your first post', 'Get your first reply']);
  expect(milestone(s).length).toBe(0);
  const a = 2;
  while (s.trust[a] > 5) publish(s, 'Some people are fake and jealous of my success');
  expect(s.blocked.includes(a)).toBe(true);
  expect(s.notes.find((x) => x[1] === 'blocked you')![0]).toBe(a);
  for (let k = 0; k < 5 && s.blocked.includes(a); k++) advance(s, 24, [], []);
  expect(s.blocked.includes(a)).toBe(false);
  expect(s.notes[0][1]).toBe('unblocked you');
  const day = 1 + Math.floor((s.time + 1080) / 1440);
  plan(s, day + 1, 'Beach day with friends', [0, 1]);
  expect(due(s).length).toBe(0);
  advance(s, 24, [], []);
  const d = due(s);
  expect(d.length).toBe(1);
  expect(s.plans.length).toBe(0);
  const t = s.trust[0],
    o = happen(s, hangout(s, d[0]));
  expect(s.trust[0]).toBe(t + 3);
  expect(o.story).toMatch(/Beach day/);
  const b = addPerson(s, ['Big Star', 'Singer', 'Hi.', 50, 2500000], 'Friend');
  expect(fans(s, b)).toBe(2500000);
  expect(fans(s, 3)).toBe(fans(s, 3));
  expect(fans(s, 3)).toBeGreaterThan(1000);
  expect(example('Ask your followers a question')).toMatch(/\?/);
  expect(example('Unknown quest').length).toBeGreaterThan(10);
});

test('celebrity catalog, preset worlds and no dinner', () => {
  expect(celebs.length).toBeGreaterThanOrEqual(100);
  expect(new Set(celebs.map((c) => c[0])).size).toBe(celebs.length);
  for (const c of celebs) {
    expect(groups[c[2]], c[0]).toBeTruthy();
    // A star with no freely licensed photo has an empty file and shows a letter avatar.
    expect(c[3] > 0 && typeof c[4] === 'string' && !!c[5], c[0]).toBe(true);
  }
  presets.forEach((_, k) => {
    const s = preset({ name: 'Me', handle: 'me', bio: 'x' }, k),
      c = castOf(s);
    expect(c.length).toBeGreaterThanOrEqual(11);
    expect(s.posts.filter((p) => p.id < c.length).length).toBe(c.length);
    expect(new Set(s.posts.map((p) => p.id)).size).toBe(s.posts.length);
    expect(s.posts.filter((p) => p.id >= c.length).every((p) => p.time <= -2880 && star(c[p.a][0]))).toBe(true);
    const ronaldo = c.findIndex(([name]) => name === 'Cristiano Ronaldo');
    if (ronaldo >= 0) expect(s.posts.filter((p) => p.a === ronaldo).length).toBe(3);
    expect(s.chat).toEqual({});
    expect(s.trust.every((x) => x === 0) && !s.following.length && !s.blocked?.length).toBe(true);
    expect(fans(s, 3)).toBeGreaterThanOrEqual(1e6);
  });
  expect(star('taylor swift')![0]).toBe('Taylor Swift');
  const s = world();
  advance(s, 24);
  expect(JSON.stringify(s)).not.toMatch(/Meridian/);
});

test('targeted mentions and context-aware character responses', () => {
  const s = world();
  const p = publish(s, '@Omar.Saif, did you see the marina opening?');
  expect(p.replies[0][0]).toBe(0);
  expect(p.replies[0][1]).toMatch(/marina opening/);
  expect(resolvedMentions(s, 'email@omar.saif is an email').size).toBe(0);
  expect(message(s, 2, 'You lied about the concert')).toMatch(/lied about the concert/);
  expect(message(s, 0, 'Are you jealous I left you out?')).toMatch(/I was jealous/i);
  const original = s.posts.find((x) => x.a === 1)!;
  comment(s, original.id, '@omar.saif. What about the rehearsal?');
  expect(original.replies.some(([a, t]) => a === 0 && t.includes('rehearsal'))).toBe(true);
  advance(s, 3, [[0, 'Good work @' + s.me.handle + '.', []]]);
  expect(s.notes.some(([a, event]) => a === 0 && event === 'mentioned you')).toBe(true);
});

test('reach follows followers and how wild the post is', () => {
  expect(heat('hi')).toBe(0);
  expect(reach(100, heat('hi'), 3).likes).toBeLessThanOrEqual(3);
  expect(heat('I got the Epstein files!!')).toBeGreaterThanOrEqual(7);
  expect(reach(1300, heat('I got the Epstein files!!'), 3).likes).toBeGreaterThanOrEqual(500);
  expect(reach(95e6, heat('New song out now'), 3).likes).toBeGreaterThanOrEqual(1e5);
  const r = reach(5e5, 5, 9);
  expect(r.shares < r.likes && r.talk < r.shares).toBe(true);
});

test('you can answer a commenter under your own post and they reply', () => {
  const s = world();
  const p = publish(s, 'New chapter starts today');
  const a = p.replies.find(([x]) => x >= 0 && x < 1000)![0];
  comment(s, p.id, '@' + accountHandle(s, a) + ' thank you, means a lot');
  const at = p.replies.findLastIndex(([x]) => x === -1);
  const end = p.replies[at + 1];
  expect(end[0]).toBe(a);
  expect(end[1].length).toBeGreaterThan(0);
  expect(last(p.replies)[0]).toBeGreaterThanOrEqual(1000); // an outside account reacts too
});

test('stars have a story photo that is not their avatar, and a signature line of their own', () => {
  for (const c of celebs) if (starStory[c[0]]) expect(starStory[c[0]], c[0]).not.toBe(c[4]);
  expect(new Set(celebs.map((c) => c[5])).size).toBe(celebs.length);
  expect(Object.keys(starStory).length).toBeGreaterThanOrEqual(40);
});

test('Arab stars post and reply in Arabic', () => {
  const arabic = /[ء-ي]/;
  for (const [name, [native, ...lines]] of Object.entries(starArabic)) {
    expect(star(name), name).toBeTruthy();
    expect(native).toMatch(arabic);
    expect(lines.length, name).toBe(6);
    for (const line of lines) expect(line, name).toMatch(arabic);
  }
  const s = preset({ name: 'Me', handle: 'me', bio: 'x' }, 0);
  const c = star('Amr Diab')!;
  const a = addPerson(s, [c[0], c[1], c[5], 0, c[3]], '');
  expect(message(s, a, 'Hey, how was the concert?')).toMatch(arabic);
  expect(message(s, a, 'What are you working on?', undefined, true)).toMatch(arabic);
});

test('the next-day wave writes 10 posts, 3-5 about the player, from different people', () => {
  const s = preset({ name: 'Me', handle: 'me', bio: 'x' }, 0);
  publish(s, 'I got the Epstein files!!');
  const before = s.posts.length;
  advance(s, hoursUntilTomorrow(s), null, []);
  const fresh = s.posts.slice(0, s.posts.length - before);
  expect(fresh.length).toBe(10);
  expect(fresh.filter((p) => p.text.includes('@me')).length).toBe(5);
  expect(new Set(fresh.map((p) => p.a)).size).toBe(10);
});

test('rewritten event respects a custom answer and releases its posts once, even after reload', () => {
  let s = world();
  const before = s.posts.length;
  const response = 'Cancel the interview and send the prize money to the youth club.';
  const outcome = happen(s, {
    title: 'A live interview',
    story: 'The radio station invites you to their studio.',
    choice: response,
  });
  expect(outcome.story).toContain(response);
  expect(outcome.story).toContain('The attention fades');
  expect(s.posts).toHaveLength(before);
  advance(s, 1, null, []);
  expect(s.posts.some((p) => p.text.includes('youth club'))).toBe(false);
  s = JSON.parse(JSON.stringify(s));
  const hours = hoursUntilTomorrow(s);
  advance(s, hours, null, []);
  expect((s.time + 1080) % 1440).toBe(540);
  expect(s.posts[0].text).toContain('youth club');
  expect(s.scheduledReactions).toHaveLength(0);
  expect(hoursUntilTomorrow(s)).toBe(24);
  const count = s.posts.filter((p) => p.text === s.posts[0].text).length;
  expect(count).toBe(1);
  advance(s, 24, null, []);
  expect(s.posts.filter((p) => p.text.includes('A live interview')).length).toBe(1);
});

test('player earns and keeps blue verification at 100,000 total followers', () => {
  const s = upgrade({ ...world(), followers: 30_000, f0: 30_000 });
  expect(verifiedPlayer(s)).toBe(false);
  s.miles.push('Gain 10,000 followers for verification');
  s.followers = 99_999;
  expect(verifiedPlayer(s)).toBe(false);
  s.followers = 100_000;
  expect(verifiedPlayer(s)).toBe(true);
  milestone(s);
  s.followers = 99_999;
  expect(verifiedPlayer(s)).toBe(true);
});

test('upgrading an earned milestone preserves its reward and skill scores', () => {
  const s = upgrade(world());
  s.stats.Clout = 42;
  s.miles.push('Reach 1,000,000 followers for verification', 'Get a skill to 30');
  const xp = s.xp;
  upgrade(s);
  expect(s.miles).toEqual(['Reach 100,000 followers for verification', 'Reach 30% in any skill']);
  expect(s.xp).toBe(xp);
  expect(s.stats.Clout).toBe(42);
  expect(verifiedPlayer(s)).toBe(true);
});

test('an untouched save gets the zero skill baseline', () => {
  const s = upgrade({ ...world(), stats: { Clout: 10, Networking: 10, Sass: 10, Humor: 10, Aura: 10 } });
  expect(Object.values(s.stats)).toEqual([0, 0, 0, 0, 0]);
});

test('regional stars load after the built-in ones without moving them, each with six lines of their own', async () => {
  const before = celebs.map((c) => c[0]);
  await loadAllStars();
  expect(celebs.slice(0, before.length).map((c) => c[0])).toEqual(before);
  expect(celebs.length).toBeGreaterThan(before.length);
  expect(new Set(celebs.map((c) => c[0])).size).toBe(celebs.length);
  for (const c of celebs.slice(before.length)) {
    expect(groups[c[2]], c[0]).toBeTruthy();
    expect(ownLines(c[0])?.length, c[0]).toBe(6);
  }
});

test('Freeform starts with nobody followed and stars dropping in from outside, with no trust', () => {
  const s = freeform({ name: 'Me', handle: 'me' } as never);
  expect(s.free).toBe(true);
  expect(s.following).toEqual([]);
  expect(castOf(s).length).toBe(2);
  const outside = s.posts.filter((p) => p.a >= 1000);
  expect(outside.length).toBeGreaterThan(0);
  const before = s.posts.length;
  advance(s, 6);
  expect(s.posts.filter((p) => p.a >= 1000).length).toBeGreaterThan(outside.length);
  expect(s.posts.length).toBeGreaterThan(before);
  const id = addPerson(s, ['Taylor Swift', 'Singer', 'hi', 0, 1], '');
  expect(s.trust[id]).toBe(0);
  // Following a drop-in star moves their posts to their new account without posting them twice.
  const drop = s.posts.find((p) => p.a >= 1000)!;
  const name = s.crowd[drop.a - 1000];
  const was = drop.a;
  const them = addPerson(s, [name, 'Star', drop.text, 0, 1], '');
  expect(drop.a).toBe(them);
  expect(s.posts.some((p) => p.a === was)).toBe(false);
  expect(s.posts.filter((p) => p.a === them && p.text === drop.text).length).toBe(1);
});

test('trust moves faster with close people and slower with rivals', () => {
  expect(paced('Partner', 4)).toBeGreaterThan(paced(undefined, 4));
  expect(paced('Rival', 4)).toBeLessThan(paced(undefined, 4));
  expect(paced('Enemy', -4)).toBeLessThan(-4);
  expect(paced('Rival', 1)).toBe(1);
});

test('every star has a region', async () => {
  await loadAllStars();
  expect(regionOf(celebs.find((c) => c[0] === 'Drake')!)).toBe('canada');
  expect(regionOf(celebs.find((c) => c[0] === 'Amr Diab')!)).toBe('mena');
  expect(regionOf(celebs.find((c) => c[0] === 'Burna Boy')!)).toBe('africa');
});

test('people remember what happened in this world, and someone else joins a thread offline', () => {
  const s = freeform({ name: 'Me', handle: 'me' } as never);
  const a = addPerson(s, ['Taylor Swift', 'Singer', 'hi', 0, 1], '');
  for (let k = 0; k < 15; k++) remember(s, a, 'thing ' + k);
  expect(s.mind![a].length).toBe(12);
  expect(s.mind![a].at(-1)).toMatch(/^Day \d+: thing 14$/);
  expect(minded(s, a)).toMatch(/Personality: \w+ · Remembers: .*thing 14/);
  const b = addPerson(s, ['Drake', 'Rapper', 'yo', 0, 1], '');
  const p = s.posts.find((x) => x.a === b)!;
  comment(s, p.id, 'love this');
  expect(s.mind![b].some((m) => m.includes('love this'))).toBe(true);
});

test('stories get comments with the owner answering, and commenting gives an outcome without moving the clock', () => {
  const s = freeform({ name: 'Me', handle: 'me' } as never);
  const a = addPerson(s, ['Taylor Swift', 'Singer', 'hi', 0, 1], '');
  const e = storyThread(s, a, 'Studio night');
  expect(e[3]!.length).toBeGreaterThanOrEqual(3);
  expect(e[3]!.some(([x]) => x === a)).toBe(true);
  expect(storyThread(s, a, 'Studio night')).toBe(e);
  const time = s.time,
    trust = [...s.trust],
    f = s.followers;
  const n = storyComment(s, e, 'this is so good');
  const o = replyOutcome(s, 'this is so good', trust, n, 'on the story');
  expect(e[3]!.at(-3)).toEqual([-1, 'this is so good']);
  expect(s.time).toBe(time);
  expect(s.followers).toBe(f + o.f);
  expect(o.changes.find(([x]) => x === a)?.[1]).toBeGreaterThan(0);
  expect(o.story).toMatch(/replied to you on the story/);
});

test('left on read: clingy people check in once, proud ones stay quiet, and coming back gets a reaction', () => {
  const s = freeform({ name: 'Me', handle: 'me' } as never);
  const ids = ['Taylor Swift', 'Drake', 'Rihanna', 'Adele', 'Zendaya', 'Ed Sheeran', 'Dua Lipa', 'SZA'].map((n) =>
    addPerson(s, [n, 'Star', 'hi', 40, 1], ''),
  );
  for (const a of ids) dm(s, a, 'hey');
  s.time += 2 * 1440 + 10;
  checkIns(s);
  for (const a of ids) {
    const mood = temper(s, a),
      pinged = s.chat[a].length > 1;
    expect(pinged, mood).toBe(['clingy', 'warm', 'dramatic'].includes(mood));
  }
  const n = s.chat[ids[0]].length;
  checkIns(s);
  expect(s.chat[ids[0]].length).toBe(n); // once per silence
  const sassy = ids.find((a) => temper(s, a) === 'sassy' || temper(s, a) === 'proud');
  if (sassy !== undefined) expect(message(s, sassy, 'hi')).toMatch(/NOW you remember me|look who/);
});

test('a rival who warms up becomes complicated, with a note and a memory', () => {
  const s = freeform({ name: 'Me', handle: 'me' } as never);
  const a = addPerson(s, ['Drake', 'Rapper', 'yo', 55, 1], 'Rival');
  bond(s, a, 10, 'Respect');
  expect(s.chem[a]).toBe("It's complicated");
  expect(s.notes.some((x) => String(x[1]).includes("it's complicated"))).toBe(true);
  expect(s.mind![a].at(-1)).toMatch(/Rival → It's complicated/);
});
