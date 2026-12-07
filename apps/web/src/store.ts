// One store for the whole page. The engine in @alter/core changes the world in place, so every change
// ends with commit(): save, then bump `v` so React draws the new state.
import type { ReactNode } from 'react';
import { create } from 'zustand';
import { KEYS, localSaveStore, milestone, upgrade, type KeyValue, type Slot, type State } from '@alter/core';

export type Prefs = { theme: 'dark' | 'light'; photos: 'on' | 'off'; lang: 'en' | 'ar' };
export interface Sheet {
  title: string;
  body: ReactNode;
  kind?: string;
}
export interface Toast {
  text: string;
  action?: { label: string; run: () => void };
}
/** A sudden event waiting for the player's answer. */
export interface Pending {
  title: string;
  story: string;
  choices: string[];
}

interface Store {
  slot: Slot;
  others: Slot[];
  prefs: Prefs;
  v: number;
  aiOn: boolean;
  busy: boolean;
  volatile: boolean;
  toast: Toast | null;
  sheet: Sheet | null;
  /** Shown above the feed after "See tomorrow's reactions". */
  newPosts: number;
  pending: Pending | null;
  /** A player message on its way to Claude, drawn in the chat until the reply lands. */
  pendingChat: { world: State; id: number; text: string } | null;
  pendingReply: { world: State; id: number; text: string; typing: string } | null;
}

// Private mode and some embedded browsers throw on storage: play on in memory and say so.
const memory = new Map<string, string>();
const storage: KeyValue = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return memory.get(k) ?? null;
    }
  },
  setItem: (k, v) => {
    memory.set(k, v);
    localStorage.setItem(k, v);
  },
};
const saves = localSaveStore(storage);
const loaded = saves.load();

export const useStore = create<Store>(() => ({
  slot: loaded.active,
  others: loaded.others,
  prefs: {
    theme: storage.getItem(KEYS.theme) === 'light' ? 'light' : 'dark',
    photos: storage.getItem(KEYS.photos) === 'off' ? 'off' : 'on',
    lang: storage.getItem(KEYS.lang) === 'ar' ? 'ar' : 'en',
  },
  v: 0,
  aiOn: false,
  busy: false,
  volatile: false,
  toast: null,
  sheet: null,
  newPosts: 0,
  pending: null,
  pendingChat: null,
  pendingReply: null,
}));

const get = useStore.getState,
  set = useStore.setState;

/** Redraw this component after every commit(): the engine changes the world in place. */
export const useWorldVersion = () => useStore((x) => x.v);

/** The world being played. Only call where one exists (the welcome screen handles the rest). */
export const world = () => get().slot.s as State;
export const prefs = () => get().prefs;

let timer: ReturnType<typeof setTimeout> | undefined;
export function say(text: string, action?: Toast['action'], ms = 3200) {
  clearTimeout(timer);
  set({ toast: text ? { text, action } : null });
  timer = setTimeout(() => set({ toast: null }), ms);
}

/** Save everything and redraw. Milestones are checked here, like the old build. */
export function commit() {
  const { slot, others, prefs: p } = get();
  const m = slot.s?.stats && milestone(slot.s);
  if (m?.length)
    setTimeout(
      () => say('Milestone · ' + m.map((x) => x[0]).join(', ') + ' · +' + m.reduce((n, x) => n + x[1], 0) + ' XP'),
      400,
    );
  try {
    saves.save(slot, others);
    storage.setItem(KEYS.theme, p.theme);
    storage.setItem(KEYS.photos, p.photos);
    storage.setItem(KEYS.lang, p.lang);
    set({ volatile: false });
  } catch {
    set({ volatile: true });
    say('Storage unavailable. Keep this tab open.');
  }
  set((x) => ({ v: x.v + 1 }));
}

export const setPrefs = (p: Partial<Prefs>) => {
  set((x) => ({ prefs: { ...x.prefs, ...p } }));
  commit();
};
export const open = (title: string, body: ReactNode, kind = '') => set({ sheet: { title, body, kind } });
export const closeSheet = () => set({ sheet: null });

/** Keep a one-step Undo point before a post, event or plan changes the world. */
export const checkpoint = () => {
  get().slot.undo = structuredClone(world());
};
export const dropUndo = () => {
  get().slot.undo = null;
};

/** Enter a new world; the one being played moves to the saved list. */
export function begin(w: State) {
  upgrade(w);
  const { slot, others } = get();
  set({ slot: { s: w }, others: slot.s ? [...others, slot] : others, newPosts: 0, pending: null });
  commit();
}
export function switchTo(k: number) {
  const { slot, others } = get();
  const next = others[k];
  if (!next) return;
  set({ slot: next, others: [...others.filter((_, i) => i !== k), slot], newPosts: 0, pending: null });
  commit();
}
export function removeWorld(k: number) {
  set((x) => ({ others: x.others.filter((_, i) => i !== k) }));
  commit();
}
export function importSlots(list: Slot[]) {
  set((x) => ({ others: [...x.others, ...list] }));
  commit();
}
