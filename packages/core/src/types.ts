// The shapes of a world's state. Tuples keep the save format identical to the old vanilla build.

/** -1 is the player, 0..n the world's cast then added people (s.extra), 1000+ outside accounts (s.crowd). */
export type Id = number;
/** [name, bio, first post] */
export type CastEntry = [name: string, bio: string, post: string];
/** [name, bio, first post, trust, followers?] from a world builder or the Add form. */
export type NewPerson = [name: string, bio: string, post: string, trust?: number, followers?: number];
/** Who said what. Claude may name an outside account by string; acct() turns it into an id. */
export type Reply = [a: Id, text: string];
export type RawReply = [a: Id | string, text: string];
export type RawPost = [a: Id | string, text: string, replies: RawReply[]];
export type NoteKind = 'post' | 'person' | 'chat';
/** [who, what they did, kind of link, link id] */
export type Note = [a: Id, text: string, kind: NoteKind, id: number];
export type Quest = [text: string, xp: number];
/** [who, trust delta, why] */
export type Change = [a: Id, delta: number, why: string];
/** [day, what, people] */
export type Plan = [day: number, what: string, people: Id[]];
export type StatName = 'Clout' | 'Networking' | 'Sass' | 'Humor' | 'Aura';
export type Stats = Record<StatName, number>;

export interface Outcome {
  f: number;
  xp: number;
  changes: Change[];
  done: Quest[];
  stats?: Partial<Stats>;
  story: string;
}

export interface Post {
  id: number;
  a: Id;
  text: string;
  time: number;
  likes: number;
  shares: number;
  talk?: number;
  heat?: number;
  art?: number | null;
  replies: Reply[];
  out?: Outcome;
  img?: string;
  liked?: boolean;
  saved?: boolean;
  shared?: boolean;
  hidden?: boolean;
}

export interface Me {
  name: string;
  handle: string;
  bio?: string;
}

/** A loaded world. Every load goes through upgrade() (migrateSlot), which fills the fields old saves lack. */
export interface State {
  me: Me;
  /** Custom and preset worlds carry their own cast; the old Dubai world uses the built-in one. */
  name?: string;
  setting?: string;
  goal?: string;
  cast?: CastEntry[];
  extra?: CastEntry[];
  crowd: string[];
  time: number;
  seq: number;
  posts: Post[];
  followers: number;
  trust: number[];
  following: Id[];
  chat: Record<number, Reply[]>;
  unread: Id[];
  notes: Note[];
  seen: number;
  memory: Record<number, string[]>;
  choice: unknown;
  done: boolean;
  viewed: unknown[];
  log: string[];
  xp: number;
  quests: Quest[];
  qn: number;
  why: Record<number, [number, string]>;
  chem: Record<number, string>;
  pics: Record<number, string>;
  covers: Record<number, string>;
  stories: [Id, string, number?, Reply[]?][];
  /** Freeform world: stars outside your world drop in now and then; you choose who joins. */
  free?: boolean;
  /** What each person remembers about this world, newest last (remember() keeps 12). */
  mind?: Record<number, string[]>;
  /** When each chat last had a line (either side), to notice being left on read. */
  chatAt?: Record<number, number>;
  /** People who already checked in during the current silence. */
  pinged?: Record<number, boolean>;
  stats: Stats;
  f0: number;
  miles: string[];
  blocked: Id[];
  plans: Plan[];
  facts: Record<number, string[]>;
  fol: Record<number, number>;
  events: number;
  rolls?: number;
  scheduledReactions?: { day: number; moment: Moment; posts: RawPost[] }[];
  /** The Commons photo each made-up person was given, so nobody shares one. */
  avatarFile?: Record<number, string>;
}

/** A world as Claude or a preset describes it, before create() turns it into a state. */
export interface WorldSpec {
  name: string;
  setting: string;
  goal: string;
  followers: number;
  cast: NewPerson[];
  dms: [Id, string][];
  quests: Quest[];
}

/** What Claude returns after a post (scripted when it is off). */
export interface PostAI {
  tone?: 'hot' | 'kind' | 'plain' | string;
  reactions?: RawReply[];
  dm?: Reply | null;
  story?: string;
  followers: number;
  changes: Change[];
  done: number[];
  quests: Quest[];
  stats?: Partial<Stats>;
  buzz?: RawReply[];
  heat?: number;
}

/** A sudden event's result: from Claude, or { title, story, k } offline where k is the chosen response. */
export interface EventResult {
  title: string;
  story: string;
  k?: number;
  choice?: string;
  targets?: Id[];
  followers?: number;
  posts?: RawPost[];
  dm?: Reply | null;
  changes?: Change[];
}

/** The moment a next-day wave reacts to. */
export interface Moment {
  kind: 'post' | 'event' | 'milestone' | string;
  text: string;
  heat?: number;
  response?: string;
}
