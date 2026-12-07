// The save format and where it lives. Keys and shape match the old vanilla build, so existing saves load unchanged.
import { z } from 'zod';
import { upgrade } from './engine';
import type { State } from './types';

export const KEYS = {
  active: 'alter.afterhours.1',
  worlds: 'alter.worlds',
  theme: 'alter.theme',
  photos: 'alter.photos',
  nav: 'alter.nav',
} as const;

/** Bump when the shape changes, and add a step to migrateSlot. Saves without a version are version 0 (the vanilla build). */
export const SAVE_VERSION = 1;

/** One world on disk: its state and the one-step Undo checkpoint. */
export interface Slot {
  version?: number;
  s?: State;
  undo?: State | null;
}

// Enough of a state to trust it: checked on load and on import, everything else passes through untouched.
const stateSchema = z.looseObject({
  me: z.looseObject({ name: z.string(), handle: z.string() }),
  time: z.number(),
  seq: z.number(),
  followers: z.number(),
  trust: z.array(z.number()),
  following: z.array(z.number()),
  posts: z.array(
    z.looseObject({
      id: z.number(),
      a: z.number(),
      text: z.string(),
      replies: z.array(z.tuple([z.number(), z.string()])),
    }),
  ),
  chat: z.record(z.string(), z.array(z.tuple([z.number(), z.string()]))),
  notes: z.array(z.tuple([z.number(), z.string(), z.string(), z.number()])),
});
export const isState = (x: unknown): x is State => stateSchema.safeParse(x).success;

/** Bring any stored slot up to the current version. Returns null for anything that is not a save. */
export function migrateSlot(raw: unknown): Slot | null {
  if (!raw || typeof raw !== 'object') return null;
  const slot = raw as Slot;
  if (slot.s !== undefined) {
    if (!isState(slot.s)) return null;
    upgrade(slot.s);
  }
  if (slot.undo && isState(slot.undo)) upgrade(slot.undo);
  else slot.undo = null;
  slot.version = SAVE_VERSION;
  return slot;
}

/** Where saves are kept. Browser storage now; a cloud store slots in here when accounts arrive. */
export interface SaveStore {
  load(): { active: Slot; others: Slot[] };
  save(active: Slot, others: Slot[]): void;
}

/** localStorage, or anything with the same two methods (tests, native storage later). */
export interface KeyValue {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const parse = (text: string | null): unknown => {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
};

/** localStorage (or anything shaped like it). A slot that fails to parse is skipped, never overwritten on load. */
export function localSaveStore(storage: KeyValue, prefix = ''): SaveStore {
  const k = (key: string) => (prefix ? key.replace(/^alter\./, prefix) : key);
  return {
    load() {
      const text = storage.getItem(k(KEYS.active)),
        migrated = migrateSlot(parse(text));
      // Never lose a save we could not read: park the raw text before the game writes a fresh one.
      if (text && !migrated) storage.setItem(k('alter.unreadable') + '.' + Date.now(), text);
      const active = migrated ?? {};
      const list = parse(storage.getItem(k(KEYS.worlds)));
      const others = Array.isArray(list) ? list.map(migrateSlot).filter((x): x is Slot => !!x?.s) : [];
      return { active, others };
    },
    save(active, others) {
      storage.setItem(k(KEYS.active), JSON.stringify(active));
      storage.setItem(k(KEYS.worlds), JSON.stringify(others));
    },
  };
}
