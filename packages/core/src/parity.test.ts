// Temporary: drives the old engine.js and the new engine.ts through the same moves and requires identical states.
// Delete together with the legacy files at the cut-over.
import { createRequire } from 'node:module';
import { test, expect } from 'vitest';
import * as next from './index';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const old: any = createRequire(import.meta.url)('../../../engine.js');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Engine = any;
const me = () => ({ name: 'Mo', handle: 'mo', bio: 'Founder' });

function script(e: Engine, s: Engine) {
  e.publish(s, 'Fake friends only love success');
  e.publish(s, 'Thank you to the team, we did it. Join us tonight?');
  e.message(s, 0, 'Secret: blue falcon');
  e.message(s, 0, 'remember?');
  e.message(s, 2, 'You lied about the concert');
  e.advance(s, 3);
  e.advance(s, 24);
  e.advance(s, 15, null, [], { kind: 'post', text: 'I got the Epstein files!!' });
  e.advance(s, 15, null, [], { kind: 'post', text: 'nice day' });
  const p = s.posts.find((x: Engine) => x.a === -1);
  e.comment(s, p.id, '@' + e.accountHandle(s, p.replies.find(([x]: [number]) => x >= 0)?.[0] ?? 0) + ' thanks!');
  e.comment(s, s.posts[3].id, 'See you there');
  e.addPerson(s, ['Maya Lee', 'Singer · LA', 'New single Friday.'], 'Rival');
  e.addPerson(s, ['Taylor Swift', 'Singer', 'Hi.', 50, 2500000], 'Friend');
  const ev = e.incident(s);
  e.happen(s, { title: ev.title, k: 1 });
  e.plan(s, e.today(s) + 1, 'Beach day', [0, 1]);
  e.advance(s, 24, [], []);
  for (const d of e.due(s)) e.happen(s, e.hangout(s, d));
  e.publish(s, 'Big news tonight', {
    tone: 'hot',
    reactions: [['Fame Drop', 'Wow.']],
    buzz: [['Fame Drop', 'They just announced it.']],
    dm: null,
    story: '',
    followers: 10,
    changes: [],
    done: [],
    quests: [],
    heat: 8,
  });
  while (s.trust[2] > 5) e.publish(s, 'Some people are fake and jealous of my success');
  e.milestone(s);
  return s;
}

test('Dubai start: old and new engines produce the same state', () => {
  expect(script(next, next.start(me()))).toEqual(script(old, old.start(me())));
});

test('every preset world: old and new engines produce the same state', () => {
  for (let k = 0; k < next.presets.length; k++) expect(script(next, next.preset(me(), k)), 'preset ' + k).toEqual(script(old, old.preset(me(), k)));
});

test('scripted replies match for many messages', () => {
  const a = next.start(me()),
    b = old.start(me());
  const lines = ['hey', 'are you jealous?', 'thanks so much', 'sorry, my fault', 'can we meet?', 'what happened?', 'شكرا ليش كذب', 'I miss you', 'random thought'];
  for (const [i, t] of lines.entries()) expect(next.message(a, i % 6, t)).toBe(old.message(b, i % 6, t));
  for (const t of lines) expect(next.heat(t)).toBe(old.heat(t));
});
