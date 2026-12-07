import { arabicLines, ownLines } from './catalog';
import type { State } from './types';

export const speechKey = (text: string) =>
  text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function recentPublicSpeech(s: State) {
  return new Set(s.posts.slice(0, 40).flatMap((p) => [p.text, ...p.replies.slice(-8).map(([, text]) => text)]).map(speechKey));
}

const roles = [
  { match: /journalist|reporter|news|gossip/i, hint: 'observant and precise, asks for sources', opener: 'Before this turns into a headline', question: 'What can you confirm firsthand?', posts: ['Chasing a lead this morning. The timeline still does not add up.', 'Two people gave me two very different versions of yesterday. Checking both.', 'Finishing a draft. A quote without its context can change the whole story.'] },
  { match: /football|sport|athlet|tennis|basketball|gym|teammate|coach/i, hint: 'direct and grounded in training and competition', opener: 'My honest take from the field', question: 'What are you going to do about it?', posts: ['The early session was tough. Those last reps were worth it.', 'Watched the footage back. You only notice the little mistakes the second time.', 'Recovery day. The quiet work counts too.'] },
  { match: /song|music|singer|producer|rapper|dj|artist/i, hint: 'expressive and specific about craft and atmosphere', opener: 'That stuck in my head', question: 'What happened before that?', posts: ['Changed the arrangement at the last minute. The room finally felt right.', 'Half the session was spent on one line. I think we finally found it.', 'Listening back on the walk home hits differently than it did in the studio.'] },
  { match: /founder|business|investor|tech|ceo|manager/i, hint: 'practical, considers trade-offs before responding', opener: 'Here is the part I would think through', question: 'What is the next step you actually want?', posts: ['Cleared my afternoon for the decision we kept putting off.', 'A short meeting that ends with an actual decision is a good day.', 'Cut a feature we all liked so the part people use can get better.'] },
  { match: /actor|actress|creator|model|film|writer|designer/i, hint: 'visual, notices social details and how things feel', opener: 'The detail I keep coming back to', question: 'How did it feel from where you were standing?', posts: ['Changed the opening shot. Suddenly the whole thing made sense.', 'Kept one imperfect take. It felt more honest than the clean one.', 'Found a good corner to work in while everyone else was rushing.'] },
];
const ordinary = {
  hint: 'conversational and grounded in their own life',
  opener: 'The bit I noticed',
  question: 'How are you feeling about it now?',
  posts: ['Took the long way home and finally cleared my head.', 'I left my phone in my bag for an hour. That was a better break than I expected.', 'Had coffee with someone I hadn’t seen in months. We missed the rain entirely.'],
};
const cadence = ['short and candid', 'dry and understated', 'warm with a follow-up question', 'reflective and a little guarded'];
const fingerprint = (name: string) => [...name].reduce((h, char) => (Math.imul(31, h) + char.codePointAt(0)!) >>> 0, 0);
const rank = (name: string, bio: string) => ({ role: roles.find(({ match }) => match.test(bio)) || ordinary, seed: fingerprint(name) });

export function voiceDirection(name: string, bio: string) {
  const { role, seed } = rank(name, bio);
  return role.hint + ', ' + cadence[seed % cadence.length];
}

/** Keep real details from the current exchange and pick a different phrasing when a template repeats. */
export function distinctReply(name: string, bio: string, detail: string, previous: Set<string>, suffix = '') {
  const { role, seed } = rank(name, bio);
  const alternatives = arabicLines(name) ? [
    'وصلني كلامك عن «' + detail + '». احكيلي أكتر',
    'بخصوص «' + detail + '»، شو رأيك إنت؟',
    'فكرت كتير في «' + detail + '». بحب أسمعها منك',
    '«' + detail + '» مهم. قولّي شو بدك يصير بعدين',
  ] : [
    role.opener + ': “' + detail + '.” ' + role.question,
    'You brought up “' + detail + '.” ' + role.question,
    'I’ve been thinking about “' + detail + '.” I’d rather hear it from you.',
    'That part about “' + detail + '” matters. Tell me what you want to happen next.',
  ];
  const candidates = [...alternatives.slice(seed % 4), ...alternatives.slice(0, seed % 4)].map((line) => line + suffix);
  const reply = candidates.find((text) => text && !previous.has(speechKey(text))) ||
    'Give me a second to think about “' + detail + '.” I want to get this right.' + suffix;
  previous.add(speechKey(reply));
  return reply;
}

export function distinctPost(name: string, bio: string, seed: number, previous: Set<string>) {
  const { role } = rank(name, bio);
  const own = ownLines(name) || role.posts;
  const offset = (fingerprint(name) + seed) % own.length;
  const posts = [...own.slice(offset), ...own.slice(0, offset)];
  const text = posts.find((line) => !previous.has(speechKey(line)));
  if (text) previous.add(speechKey(text));
  return text;
}
