// The one door to Claude. The offline file never knocks; the hosted page asks /api and falls back
// to the scripted engine on any failure, so the game always answers.
import type { RequestOf, Responses, Route, State, Reply, Status } from '@alter/core';
import { useStore, say } from './store';

export const onlineEdition = !import.meta.env.OFFLINE;
const served = onlineEdition && typeof location !== 'undefined' && location.protocol.startsWith('http');

export function checkStatus() {
  if (!served) return;
  fetch('/api/status')
    .then((r) => r.json() as Promise<Status>)
    .then((j) => useStore.setState({ aiOn: !!j.ai }))
    .catch(() => {});
}

/**
 * Ask Claude. Returns the answer, null when Claude is off or failed (use the scripted reply),
 * or undefined when another request is still running (do nothing).
 */
export async function claude<R extends Route>(
  route: R,
  body: () => RequestOf<R>,
  wait: string,
): Promise<Responses[R] | null | undefined> {
  const { aiOn, busy } = useStore.getState();
  if (!aiOn) return null;
  if (busy) {
    say('Waiting for a reply…');
    return undefined;
  }
  useStore.setState({ busy: true });
  if (wait) say(wait, undefined, 120_000); // stays up until Claude answers (often 10-25 s)
  try {
    const r = await fetch('/api/' + route, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body()),
    });
    if (r.ok) {
      if (wait) say('');
      return (await r.json()) as Responses[R];
    }
  } catch {
    /* falls through to the scripted reply */
  } finally {
    useStore.setState({ busy: false });
  }
  say('Claude unavailable · scripted reply used');
  return null;
}

/** Posts for Claude: outside accounts go as -2 with their name in the text. */
export const recent = (w: State, n: number): Reply[] =>
  w.posts.slice(0, n).map((p) => (p.a >= 1000 ? [-2, w.crowd[p.a - 1000] + ': ' + p.text] : [p.a, p.text]));
export const thread = (w: State, r: Reply[]): Reply[] =>
  r.map(([a, t]) => (a >= 1000 ? [-2, w.crowd[a - 1000] + ': ' + t] : [a, t]));
