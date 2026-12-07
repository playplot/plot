// One post laid out like X (avatar left, everything else beside it), and the feed with day dividers.
import { Fragment } from 'react';
import { useNavigate } from 'react-router';
import { m } from 'motion/react';
import { bond, dayAt, today, verifiedPlayer, who, type Post } from '@alter/core';
import { Badge, Icon, MentionText, Person, easeOut, handleOf, motionTime, nameOf, num, pathOf } from './ui';
import { safePhoto, starOf } from './photos';
import { OutcomeBody, ago, postMenu } from './sheets';
import { commit, say, useWorldVersion, world } from './store';
import { t, tv } from './i18n';

const keys = { like: 'liked', repost: 'shared', save: 'saved' } as const;
type Action = keyof typeof keys;
export const views = (p: Post) =>
  Math.round(p.likes * (25 + ((p.id * 7) % 35))) + p.replies.length * 140 + ((p.id * 97) % 500) + 40;

function Control({ p, action }: { p: Post; action: Action }) {
  const on = !!p[keys[action]];
  const label = { save: 'Bookmark', like: 'Like', repost: 'Repost' }[action];
  const cls = action === 'save' ? 'bookmark' : on ? (action === 'like' ? 'heart' : 'on') : '';
  return (
    <button
      type="button"
      className={cls}
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={() => {
        p[keys[action]] = !on;
        if (action !== 'save') bond(world(), p.a, on ? -1 : 1);
        commit();
        if (action !== 'like') say(!on ? (action === 'save' ? 'Bookmarked' : 'Reposted to profile') : 'Removed');
      }}
    >
      <m.span
        key={String(on)}
        style={{ display: 'inline-flex' }}
        initial={on ? { scale: 0.84 } : false}
        animate={{ scale: 1 }}
        transition={{ duration: motionTime.base, ease: easeOut }}
      >
        <Icon n={action} w={18} />
      </m.span>
      {action === 'save' ? '' : num((action === 'like' ? p.likes : p.shares) + Number(on))}
    </button>
  );
}

export function PostCard({ p, open = false }: { p?: Post; open?: boolean }) {
  useWorldVersion();
  const go = useNavigate();
  if (!p) return <p className="empty">{t('This post is unavailable.')}</p>;
  const s = world(),
    a = p.a,
    c = starOf(a);
  const verified = c || (a >= 0 && /^News/.test(who(s, a)?.[1] || '')) || (a === -1 && verifiedPlayer(s));
  const aboutMe = a !== -1 && (p.text.includes('@' + s.me.handle) || p.text.includes(s.me.name));
  const img = safePhoto(p.img);
  return (
    <article className={(open ? 'open' : '') + (aboutMe ? ' about-me' : '')} data-post={p.id}>
      <Person a={a} w={40} />
      <div className="body">
        {p.shared && (
          <small className="re">
            <Icon n="repost" w={14} /> {t('You reposted')}
          </small>
        )}
        <div className="by">
          <button type="button" className="who" onClick={() => go(pathOf(a))}>
            <b>{nameOf(a)}</b>
            {verified && <Badge />}
            <small>
              @{handleOf(a)} · {ago(s, p.time)}
            </small>
          </button>
          {a === -1 && (
            <button
              type="button"
              className="more"
              aria-label={t('More options')}
              title={t('More options')}
              onClick={() => postMenu(p.id)}
            >
              <span aria-hidden="true">···</span>
            </button>
          )}
          <Control p={p} action="save" />
        </div>
        <div
          className="copy"
          dir="auto"
          data-post-body={open ? undefined : p.id}
          onClick={(e) =>
            !open && !(e.target as Element).closest('button') && !getSelection()?.toString() && go('/post/' + p.id)
          }
        >
          <MentionText text={p.text} />
        </div>
        {img && <img className="photo" src={img} alt={t('Photo in the post')} loading="lazy" />}
        <div className="actions">
          <button
            type="button"
            className="reply"
            aria-label={t('Replies')}
            title={t('Replies')}
            onClick={() => go('/post/' + p.id)}
          >
            <Icon n="messages" w={18} />
            {p.replies.length.toLocaleString()}
          </button>
          <Control p={p} action="repost" />
          <Control p={p} action="like" />
          <span className="views" aria-label={num(views(p)) + ' views'}>
            <Icon n="views" w={16} />
            {num(views(p))}
          </span>
        </div>
      </div>
      {open && p.out && (
        <details className="wide-out">
          <summary>{t('Post outcome')}</summary>
          <OutcomeBody o={p.out} />
        </details>
      )}
      {open && (
        <div className="thread">
          {p.replies.map(([i, text], k) => (
            <div className="comment" key={k}>
              <Person a={i} w={36} />
              <div>
                <button type="button" onClick={() => go(pathOf(i))}>
                  <b>{nameOf(i)}</b>
                  {i >= 0 && i < 1000 && starOf(i) && <Badge />}
                </button>{' '}
                <small>@{handleOf(i)}</small>
                <div dir="auto">
                  <MentionText text={text} />
                </div>
                {i !== -1 && (
                  <button
                    type="button"
                    className="replyto"
                    aria-label={tv('Reply to {name}', { name: nameOf(i) })}
                    title={tv('Reply to {name}', { name: nameOf(i) })}
                    onClick={() => replyTo(i)}
                  >
                    <Icon n="messages" w={14} /> {t('Reply')}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

/** "Reply" under a comment: tags that person in the reply box. */
let replyHook: ((a: number) => void) | null = null;
export const onReplyTo = (f: typeof replyHook) => {
  replyHook = f;
};
const replyTo = (a: number) => replyHook?.(a);

export function Feed({ posts }: { posts: Post[] }) {
  const s = world();
  if (!posts.length) return <p className="empty">{t('Nothing here yet.')}</p>;
  // A divider whenever the feed crosses into an earlier day.
  const rows = [];
  let last: number | undefined;
  const current = today(s);
  for (const p of posts) {
    const d = dayAt(p.time);
    rows.push(
      <Fragment key={p.id}>
        {d !== last && (
          <p className="day">{d === current ? t('Today') : d === current - 1 ? t('Yesterday') : t('Day') + ' ' + d}</p>
        )}
        <PostCard p={p} />
      </Fragment>,
    );
    last = d;
  }
  return <>{rows}</>;
}
