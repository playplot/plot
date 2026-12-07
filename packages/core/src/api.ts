// The contract between the page and the Claude server: what each /api route takes and returns.
// Requests are checked with these schemas on the server; the server code still trims and clamps every field.
import { z } from 'zod';
import { addressed, castOf, minded } from './engine';
import { voiceDirection } from './voices';
import type { Change, Id, Quest, RawReply, Reply, State } from './types';

const id = z.number().int();
const text = z.string().max(5000);
const said = z.tuple([id, text]);
const me = z.object({ name: z.string().max(200), handle: z.string().max(200), bio: z.string().max(1000).optional() });
const trust = z.array(z.number().nullable()).max(2000);
/** A world as sent to Claude: at most a few people, [index, name, bio], so cost stays flat in big worlds. */
export const worldSchema = z.looseObject({
  name: z.string().max(200).optional(),
  setting: z.string().max(4000).optional(),
  goal: z.string().max(500).optional(),
  cast: z.array(z.tuple([id, z.string().max(200), z.string().max(1000)])).max(60).optional(),
});
const world = worldSchema.optional();
const posts = z.array(said).max(60).optional();

export const requests = {
  chat: z.object({ a: id, me, trust: z.number(), history: z.array(said).max(200), posts, facts: z.array(text).max(50).optional(), story: z.object({ author: text, caption: text }).optional(), away: z.number().int().min(0).max(999).optional(), world }),
  react: z.object({ text, me, trust, followers: z.number(), quests: z.array(text).max(10), posts, world }),
  life: z.object({
    hours: z.number(),
    count: z.number(),
    clock: z.string().max(100),
    me,
    trust,
    posts,
    world,
    about: z.object({ kind: z.string().max(40), text, heat: z.number().optional(), response: text.optional() }).optional(),
  }),
  event: z.object({ me, trust, followers: z.number(), posts, world, exclude: text.optional(), draft: z.object({ title: text, story: text }).optional() }),
  resolve: z.object({
    event: z.object({ title: text, story: text }),
    choice: text,
    targets: z.array(id).max(12).optional(),
    me,
    trust,
    followers: z.number(),
    posts,
    world,
  }),
  suggest: z.object({ quest: text, me, posts, world }),
  character: z.object({ name: z.string().max(200), about: text.optional(), chemistry: z.string().max(100).optional(), me, world }),
  reply: z.object({ post: said, thread: z.array(said).max(200), text, targets: z.array(id).max(12).optional(), me, trust, world }),
  world: z.object({ setting: text, goal: text.optional(), me, stars: z.array(z.string().max(100)).max(40).optional() }),
};
export type Route = keyof typeof requests;
export type RequestOf<R extends Route> = z.infer<(typeof requests)[R]>;
export type WirePosts = [Id | string, string, RawReply[]][];

export interface Responses {
  chat: { reply: string; remember: string };
  react: {
    heat: number;
    tone: 'hot' | 'kind' | 'neutral';
    reactions: RawReply[];
    buzz: RawReply[];
    dm: Reply | null;
    story: string;
    followers: number;
    changes: Change[];
    stats: Record<'Clout' | 'Networking' | 'Sass' | 'Humor' | 'Aura', number>;
    done: number[];
    quests: Quest[];
  };
  life: { posts: WirePosts; dms: Reply[]; stories: Reply[] };
  event: { title: string; story: string; choices: string[] };
  resolve: { title: string; story: string; followers: number; posts: WirePosts; dm: Reply | null; changes: Change[] };
  suggest: { text: string };
  character: { bio: string; post: string; trust: number; followers: number };
  reply: { replies: RawReply[] };
  world: {
    name: string;
    setting: string;
    goal: string;
    followers: number;
    cast: [string, string, string, number][];
    dms: Reply[];
    quests: Quest[];
  };
}
export interface Status {
  ai: boolean;
  model: string;
}

/** The world as Claude sees it: name, setting, goal and the chosen people with their relationship to the player. */
export function worldPayload(w: State, keep?: Id[]): z.infer<typeof worldSchema> {
  const c = castOf(w);
  return {
    name: w.name,
    setting: w.setting,
    goal: w.goal,
    cast: [...new Set(keep || c.map((_, i) => i))]
      .filter((i) => c[i])
      .slice(0, 12)
      .map((i): [number, string, string] => [
        i,
        c[i][0],
        c[i][1] + ' · Voice: ' + voiceDirection(c[i][0], c[i][1]) +
          (w.chem?.[i] ? " · the player's " + w.chem[i].toLowerCase() : '') +
          (w.blocked?.includes(i) ? ' · has blocked the player' : '') +
          minded(w, i),
      ]),
  };
}

/** The people who matter for this text: tagged, named, news pages, strong feelings, chemistry, chats, follows, recent posts. */
export function relevant(w: State, text = '', n = 10): Id[] {
  const tags = new Set(addressed(w, text));
  const words = new Set(String(text).toLowerCase().split(/[^\p{L}\p{N}]+/u));
  return castOf(w)
    .map(([nm, bio], i): [number, number] => {
      const full = nm.toLowerCase(),
        first = full.split(' ')[0];
      return [
        (tags.has(i) ? 200 : 0) +
          (String(text).toLowerCase().includes(full) || (first.length > 2 && words.has(first)) ? 100 : 0) +
          (/^News/.test(bio) ? 15 : 0) +
          Math.abs((w.trust[i] ?? 36) - 36) / 2 +
          (w.chem?.[i] ? 20 : 0) +
          (w.chat[i] ? 10 : 0) +
          (w.following.includes(i) ? 5 : 0) +
          (w.posts.slice(0, 12).some((p) => p.a === i) ? 8 : 0),
        i,
      ];
    })
    .sort((a, b) => b[0] - a[0])
    .slice(0, n)
    .map((x) => x[1]);
}
