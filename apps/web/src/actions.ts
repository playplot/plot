// What the player can do. Each action asks Claude when it is on and uses the scripted engine otherwise,
// exactly as the old build did; the prompts live in @alter/server.
import {
  addPerson,
  addressed,
  advance,
  castOf,
  comment,
  create,
  due,
  example,
  hangout,
  happen,
  hoursUntilTomorrow,
  incident,
  isState,
  migrateSlot,
  message,
  postsFor,
  publish,
  relevant,
  short,
  scheduledBy,
  today,
  who,
  worldPayload as wd,
  type Celeb,
  type Id,
  type Me,
  type Outcome,
  type Slot,
  type State,
  type WorldSpec,
} from '@alter/core';
import { claude, recent, thread } from './api';
import { begin, checkpoint, commit, importSlots, say, useStore, world, type Pending } from './store';
import { nav } from './nav';
import { showOutcome, revealDay, showEvent } from './sheets';

export const clock = (s: Pick<State, 'time'> = world()) => {
  const m = s.time + 1080;
  return (
    'Day ' +
    (1 + Math.floor(m / 1440)) +
    ' · ' +
    (Math.floor(m / 60) % 12 || 12) +
    ':' +
    String(m % 60).padStart(2, '0') +
    (m % 1440 >= 720 ? ' PM' : ' AM')
  );
};
const set = useStore.setState;

export async function publishPost(text: string, img: string | null) {
  const w = world();
  const ai = await claude(
    'react',
    () => ({
      text: text + (img ? ' [with a photo]' : ''),
      me: w.me,
      trust: w.trust,
      followers: w.followers,
      quests: w.quests.map((q) => q[0]),
      world: wd(w, relevant(w, text)),
    }),
    'Posting…',
  );
  if (ai === undefined || useStore.getState().slot.s !== w) return;
  checkpoint();
  const p = publish(w, text, ai || undefined);
  if (img) p.img = img;
  commit();
  nav('/');
  showOutcome(p.out as Outcome, 'post');
}

export async function sendDm(a: Id, text: string) {
  const w = world();
  if (w.blocked.includes(a)) return say('They have blocked you');
  if (!useStore.getState().aiOn) {
    message(w, a, text);
    return commit();
  }
  if (useStore.getState().busy) return say('Waiting for a reply…');
  set({ pendingChat: { world: w, id: a, text } });
  const r = await claude(
    'chat',
    () => ({
      a,
      me: w.me,
      trust: w.trust[a],
      history: [...(w.chat[a] || []), [-1, text]],
      posts: recent(w, 12),
      facts: w.facts[a] || [],
      world: wd(w, [a, ...relevant(w, text, 5)]),
    }),
    '',
  );
  set({ pendingChat: null });
  message(w, a, text, r?.reply);
  if (r?.remember) w.facts[a] = [...(w.facts[a] || []), r.remember].slice(-12);
  commit();
}

export async function replyToPost(id: number, text: string) {
  const w = world(),
    p = w.posts.find((x) => x.id === id);
  if (!p) return;
  if (w.blocked.includes(p.a)) return say('They have blocked you');
  if (p.a === -1 || (p.a >= 0 && p.a < 1000)) {
    const keep =
      p.a >= 0
        ? [p.a, ...relevant(w, text, 6)]
        : [
            ...addressed(w, text),
            ...p.replies
              .map(([x]) => x)
              .filter((x) => x >= 0 && x < 1000)
              .slice(-2),
            ...relevant(w, text, 5),
          ];
    const r = await claude(
      'reply',
      () => ({ post: [p.a, p.text], thread: thread(w, p.replies), text, me: w.me, trust: w.trust, world: wd(w, keep) }),
      useStore.getState().aiOn ? (p.a === -1 ? 'People are replying…' : who(w, p.a)[0] + ' is typing…') : '',
    );
    if (r === undefined) return;
    comment(w, id, text, r?.replies);
  } else comment(w, id, text);
  commit();
}

export async function suggest(k: number): Promise<string | undefined> {
  const s = world(),
    q = s.quests[k]?.[0];
  if (!q) return;
  const r = await claude(
    'suggest',
    () => ({ quest: q, me: s.me, posts: recent(s, 8), world: wd(s, relevant(s, q, 6)) }),
    '',
  );
  if (r === undefined) return;
  return r?.text || example(q);
}

export async function startEvent(previous?: Pending) {
  const w = world();
  const e = await claude(
    'event',
    () => ({
      me: w.me, trust: w.trust, followers: w.followers, posts: recent(w, 20),
      world: wd(w, relevant(w)), exclude: previous?.title,
    }),
    'Finding a new event…',
  );
  if (e === undefined || useStore.getState().slot.s !== w) return;
  let next = e && e.title.toLowerCase() !== previous?.title.toLowerCase() ? e : incident(w);
  if (next.title === previous?.title) next = incident(w);
  set({ pending: next });
  commit();
  showEvent();
}

export async function rewriteEvent(title: string, story: string) {
  const w = world();
  const e = await claude('event', () => ({
    me: w.me, trust: w.trust, followers: w.followers, posts: recent(w, 20),
    world: wd(w, relevant(w, title + ' ' + story)), draft: { title, story },
  }), 'Updating the response options…');
  if (e === undefined || useStore.getState().slot.s !== w) return;
  set({ pending: {
    title, story,
    choices: e?.choices || [
      'Ask what happened before I react',
      'Explain my side publicly',
      'Step away and revisit it tomorrow',
    ],
  } });
  showEvent();
}

export async function answerEvent(choice: string) {
  const e = useStore.getState().pending;
  const w = world();
  if (!e || !choice) return;
  const r = await claude(
    'resolve',
    () => ({
      event: { title: e.title, story: e.story },
      choice,
      me: w.me,
      trust: w.trust,
      followers: w.followers,
      posts: recent(w, 12),
      world: wd(w, relevant(w, e.title + ' ' + e.story + ' ' + choice)),
    }),
    'People are reacting…',
  );
  if (r === undefined || useStore.getState().slot.s !== w) return;
  set({ pending: null });
  checkpoint();
  const o = happen(w, { ...(r || { title: e.title, story: e.story }), choice });
  commit();
  nav('/');
  showOutcome(o, 'event');
}

/** Runs the first plan that is due, after time passes. */
async function runPlans(w: State) {
  const [p] = due(w);
  if (!p) return false;
  const names = p[2].map((a) => who(w, a)[0]).join(', ');
  void claude(
    'resolve',
    () => ({
      event: {
        title: 'Your plan: ' + short(p[1], 40),
        story: 'Day ' + p[0] + '. The player planned: ' + p[1] + (names ? '. With ' + names + '.' : ''),
      },
      choice: p[1],
      me: w.me,
      trust: w.trust,
      followers: w.followers,
      posts: recent(w, 12),
      world: wd(w, [...p[2], ...relevant(w, p[1])]),
    }),
    'Your plan is happening…',
  ).then((r) => {
    checkpoint();
    const o = happen(w, r || hangout(w, p), true);
    commit();
    showOutcome(o, 'plan');
  });
  return true;
}

export async function advanceBy(hours: number, reveal = false) {
  const w = world();
  const dueReactions = scheduledBy(w, hours);
  const about = dueReactions.at(-1)?.moment;
  const queued = dueReactions.reduce((n, reaction) => n + reaction.posts.length, 0);
  const r = await claude(
    'life',
    () => ({
      hours,
      count: about ? Math.max(0, 10 - queued) : postsFor(hours),
      about: about || undefined,
      clock: clock({ time: w.time + Math.round(hours * 60) }),
      me: w.me,
      trust: w.trust,
      posts: recent(w, 20),
      world: wd(w, [
        ...relevant(w, '', 6),
        ...castOf(w)
          .map((_, i) => i)
          .filter((i) => (i + w.seq) % 7 === 0),
      ]),
    }),
    'Time passes…',
  );
  if (r === undefined || useStore.getState().slot.s !== w) return;
  if (Array.isArray(r?.stories) && r.stories.length) {
    (w.stories ??= []).unshift(
      ...r.stories.map(([a, x]): [Id, string, number] => [a, String(x).slice(0, 120), w.time + hours * 60]),
    );
    w.stories.length = Math.min(w.stories.length, 30);
  }
  const before = w.posts.length;
  advance(w, hours, r?.posts, r?.dms);
  commit();
  nav('/');
  const planned = await runPlans(w);
  if (reveal && !planned) revealDay(w.posts.length - before);
  else if (!planned) say(clock(w));
}

/** "See tomorrow's reactions": jump to 9 AM next day and let the world react to what just happened. */
export function nextDay() {
  return advanceBy(hoursUntilTomorrow(world()), true);
}

export function undo() {
  const slot = useStore.getState().slot;
  if (!slot.undo) return;
  slot.s = slot.undo;
  slot.undo = null;
  commit();
  nav('/');
  say('Post undone');
}

export function deletePost(id: number) {
  const s = world(),
    k = s.posts.findIndex((p) => p.id === id && p.a === -1);
  if (k < 0) return;
  const [p] = s.posts.splice(k, 1),
    notes = s.notes.filter((n) => n[2] === 'post' && n[3] === id);
  s.notes = s.notes.filter((n) => !(n[2] === 'post' && n[3] === id));
  commit();
  if (location.pathname.endsWith('/post/' + id) || location.hash.endsWith('/post/' + id)) nav('/');
  say(
    'Your post was deleted',
    {
      label: 'Undo',
      run: () => {
        if (world() !== s) return;
        s.posts.splice(k, 0, p);
        s.notes.push(...notes);
        commit();
        say('Post restored');
      },
    },
    5000,
  );
}

export async function addSomeone(name: string, about: string, chem: string, followers: number) {
  const w = world();
  if (castOf(w).some((c) => c[0].toLowerCase() === name.toLowerCase())) return say(name + ' is already here');
  const c = await claude(
    'character',
    () => ({ name, about, chemistry: chem, me: w.me, world: wd(w, relevant(w, name + ' ' + about, 5)) }),
    'Adding ' + name + '…',
  );
  if (c === undefined) return;
  const a = addPerson(
    w,
    [
      name,
      c?.bio || (about || chem).slice(0, 80),
      c?.post || 'Just joined. Say hi.',
      c?.trust,
      followers || c?.followers,
    ],
    chem,
  );
  commit();
  nav('/u/' + a);
  say(name + ' added · ' + chem);
}

/** A star from the catalog joins your world (or is already there). Returns their id. */
export function bringStar(c: Celeb) {
  const s = world();
  let id = castOf(s).findIndex((x) => x[0].trim().toLowerCase() === c[0].trim().toLowerCase());
  if (id < 0) id = addPerson(s, [c[0], c[1], c[5], 0, c[3]], '');
  return id;
}
export function followStar(c: Celeb) {
  const id = bringStar(c),
    s = world();
  if (!s.following.includes(id)) s.following.push(id);
  commit();
  say(c[0] + ' is In your world');
  return id;
}

/** "Make my own": Claude builds the cast around a setting, or offline a friend, a rival and a news page. */
export async function makeWorld(me: Me, setting: string, goal: string, picked: Celeb[]) {
  if (!picked.length && !setting) return say('Pick some stars or describe your world');
  const spec = setting
    ? await claude('world', () => ({ setting, goal, me, stars: picked.map((c) => c[0]) }), 'Building your world…')
    : null;
  if (spec === undefined) return;
  const x = spec
    ? create(me, spec as unknown as WorldSpec)
    : create(me, {
        name: 'My world',
        setting: setting || 'A world with ' + picked.map((c) => c[0]).join(', '),
        goal,
        followers: 5000,
        cast: [
          ['Sam Lee', 'Your best friend', 'Proud of you. Whatever happens next, I’m here.', 86],
          ['Alex Stone', 'Your rival', 'Funny how some people get famous overnight.', 20],
          ['Daily Buzz', 'News · celebrity', 'A new name is trending tonight.', 36],
        ],
        dms: [[0, 'Proud of you. Whatever happens next, I’m here.']],
        quests: [],
      });
  for (const c of picked) if (!castOf(x).some((y) => y[0] === c[0])) addPerson(x, [c[0], c[1], c[5], 36, c[3]], '');
  enter(x);
}
export function enter(w: State) {
  begin(w);
  nav('/');
  say('Welcome to ' + (w.name || 'your world'));
}

/** Saves leave the browser only as a file the player downloads. */
export function exportSave() {
  const { slot, others } = useStore.getState();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ db: slot, others })], { type: 'application/json' }));
  a.download = 'alter-save-day' + today(world()) + '.json';
  a.click();
  URL.revokeObjectURL(a.href);
  say('Save downloaded');
}
export function importSave(file: File) {
  file
    .text()
    .then((text) => {
      const j = JSON.parse(text) as { db?: unknown; others?: unknown[] };
      const list = [j?.db, ...(Array.isArray(j?.others) ? j.others : [])]
        .map(migrateSlot)
        .filter((d): d is Slot => !!d?.s);
      if (!list.length || !isState((j.db as Slot | undefined)?.s)) throw new Error('not a save');
      importSlots(list);
      nav('/worlds');
      say('Imported · ' + list.length + ' world(s) added');
    })
    .catch(() => say('That file is not an ALTER save'));
}
