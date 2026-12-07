// Small building blocks shared by every screen, ported from the old string helpers (icon, ava, pic, row, …).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useReducedMotion } from 'motion/react';
import { accountHandle, addPerson, castOf, celebs, mentionTokens, resolvedMentions, who, type Celeb, type Id } from '@alter/core';
import { npcFallback, photoOf, starOf } from './photos';
import { closeSheet, commit, open, say, world } from './store';
import { t, tv } from './i18n';
import plotMark from './assets/plot-mark.webp';

const paths = {
  home: 'M3 10L12 3L21 10V21H15V14H9V21H3Z',
  explore: 'M21 21L16 16 M18 10A8 8 0 1 1 2 10A8 8 0 0 1 18 10',
  create: 'M12 4V20M4 12H20',
  messages: 'M21 4H3V18H7V22L13 18H21Z M7 9H17M7 13H13',
  profile: 'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7 M4 21Q4 14 12 14T20 21',
  notes: 'M5 10C5 0 19 0 19 10L21 17H3ZM10 20Q12 23 14 20',
  time: 'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L16 14',
  back: 'M20 12H4M11 5L4 12L11 19',
  arrow: 'M4 12H20M13 5L20 12L13 19',
  close: 'M6 6L18 18M18 6L6 18',
  like: 'M12 21L4 13C-3 5 7 0 12 7C17 0 27 5 20 13Z',
  repost: 'M3 12V7H19L15 3M21 12V17H5L9 21',
  save: 'M6 3H18V21L12 17L6 21Z',
  theme: 'M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z',
  event: 'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7',
  rewind: 'M4 4V10H10M4 10A9 9 0 1 1 5 17',
  send: 'M2 10L22 2L14 22L11 13ZM11 13L22 2',
  edit: 'M4 20L5 15L17 3L21 7L9 19Z',
  progress: 'M12 3L14.5 9H21L16 13L18 20L12 16L6 20L8 13L3 9H9.5Z',
  check: 'M5 12L10 17L19 7',
  image: 'M3 5H21V19H3Z M3 16L9 11L14 15L17 12L21 16 M15 8.5A1.5 1.5 0 1 1 18 8.5A1.5 1.5 0 0 1 15 8.5',
  views: 'M4 20V12M10 20V6M16 20V10M22 20V3',
  menu: 'M4 7H20M4 12H20M4 17H20',
  worlds: 'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M3 12H21M12 3C15 6 15 18 12 21C9 18 9 6 12 3',
  settings:
    'M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12M12 2V5M12 19V22M2 12H5M19 12H22M4.9 4.9L7 7M17 17L19.1 19.1M4.9 19.1L7 17M17 7L19.1 4.9',
};
export type IconName = keyof typeof paths;
export const Icon = ({ n, w = 21 }: { n: IconName; w?: number }) => (
  <svg
    aria-hidden="true"
    width={w}
    height={w}
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    fill="none"
  >
    <path d={paths[n]} />
  </svg>
);

export const Logo = () => (
  <span className="logo">
    <span className="logo-mark" aria-hidden="true" style={{ maskImage: `url(${plotMark})`, WebkitMaskImage: `url(${plotMark})` }} />
    <span>PLOT</span>
  </span>
);

export const num = (n: number) => Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
/** Motion timings in seconds, the same three steps as --motion-fast / -base / -slow in styles.css. */
export const motionTime = { fast: 0.14, base: 0.24, slow: 0.42 } as const;
export const easeOut = [0.2, 0.8, 0.2, 1] as const;

export const Bar = ({ n, label }: { n: number; label?: string }) => (
  <div
    className="bar"
    role={label ? 'meter' : undefined}
    aria-label={label}
    aria-valuemin={label ? 0 : undefined}
    aria-valuemax={label ? 100 : undefined}
    aria-valuenow={label ? n : undefined}
  >
    <i style={{ width: n + '%' }} />
  </div>
);
export const Signed = ({ v, unit = '' }: { v: number; unit?: string }) => (
  <span className={v < 0 ? 'down' : 'up'}>{(v > 0 ? '+' : '') + v + unit}</span>
);

/** A number that counts to its new value (followers after a post). Instant for reduced motion via MotionConfig. */
export function Count({ n }: { n: number }) {
  const [shown, setShown] = useState(n);
  const reduce = useReducedMotion();
  const from = useRef(n);
  useEffect(() => {
    if (reduce) {
      from.current = n;
      return;
    }
    if (from.current === n) return;
    const a = from.current,
      start = performance.now();
    let id = 0;
    // Ease-out cubic over --motion-base; plain rAF so the number needs none of Motion's engine.
    const tick = (now: number) => {
      const p = Math.min((now - start) / (motionTime.base * 1000), 1);
      from.current = Math.round(a + (n - a) * (1 - (1 - p) ** 3));
      setShown(from.current);
      if (p < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [n, reduce]);
  return <>{num(reduce ? n : shown)}</>;
}

export function PhotoImage({
  src,
  alt = '',
  className,
  kind,
}: {
  src?: string;
  alt?: string;
  className?: string;
  kind?: string;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const fallback = kind
    ? npcFallback(kind)
    : src?.startsWith('https://commons.wikimedia.org/wiki/Special:FilePath/')
      ? src.replace(/width=\d+$/, 'width=500')
      : '';
  const image = [src, fallback].find((x) => x && !failed.includes(x));
  if (!image) return null;
  return (
    <img
      className={className}
      src={image}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed((previous) => [...previous, image])}
    />
  );
}

export function Ava({ n, src, w, kind }: { n: string; src?: string; w: number; kind?: string }) {
  return (
    <span
      className="face mono"
      data-avatar={kind || undefined}
      style={{ width: w, height: w, fontSize: Math.round(w * 0.42), background: 'var(--avatar)' }}
    >
      {([...(n || '?')][0] || '?').toUpperCase()}
      <PhotoImage src={src} kind={kind} />
    </span>
  );
}

/** The timer adds no motion when the player prefers reduced motion. */
export function Typing({ name }: { name: string }) {
  return (
    <span className="typing" role="status">
      <span className="typing-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {name ? name + ' ' + t('is typing…') : t('People are replying…')}
    </span>
  );
}
export function Pic({ a, w }: { a: Id; w: number }) {
  const { label, src, kind } = photoOf(a);
  return <Ava n={label} src={src} w={w} kind={kind} />;
}

export const nameOf = (a: Id) => (a === -1 ? world().me.name : who(world(), a)[0]);
export const handleOf = (a: Id) => accountHandle(world(), a);
/** A star posting from outside the world (Freeform) opens their catalog page, where you can follow them in. */
export const pathOf = (a: Id) => {
  const c = a >= 1000 ? starOf(a) : undefined;
  return a === -1 ? '/profile' : c ? '/star/' + celebs.indexOf(c) : '/u/' + a;
};

export function Person({ a, w = 44 }: { a: Id; w?: number }) {
  const go = useNavigate();
  return (
    <button
      type="button"
      className="portrait"
      aria-label={a === -1 ? t('View your profile') : tv('View {name}', { name: nameOf(a) })}
      title={a === -1 ? t('View your profile') : tv('View {name}', { name: nameOf(a) })}
      onClick={() => go(pathOf(a))}
    >
      <Pic a={a} w={w} />
    </button>
  );
}

/** A tappable row: picture, name, one line under it. */
export function Row({ a, text, onClick, extra }: { a: Id; text: string; onClick?: () => void; extra?: ReactNode }) {
  const go = useNavigate();
  return (
    <button type="button" className="row" onClick={onClick || (() => go(pathOf(a)))}>
      <Pic a={a} w={45} />
      <span className="grow">
        <b>{nameOf(a)}</b>
        <small dir="auto">{text}</small>
      </span>
      {extra}
    </button>
  );
}

const badgePath = (() => {
  let d = '';
  for (let i = 0; i < 16; i++) {
    const r = i % 2 ? 9.6 : 11.4,
      th = (i * Math.PI) / 8 - Math.PI / 2;
    d += (i ? 'L' : 'M') + (12 + r * Math.cos(th)).toFixed(2) + ' ' + (12 + r * Math.sin(th)).toFixed(2);
  }
  return d + 'Z';
})();
export const Badge = () => (
  <svg className="verified" viewBox="0 0 24 24" width="18" height="18" role="img" aria-label={t('Verified account')}>
    <path d={badgePath} strokeWidth="2.4" strokeLinejoin="round" />
    <path
      d="M7.6 12.4l3 3 5.8-6.2"
      fill="none"
      stroke="#fff"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** A person in a list, X-style: picture, name, handle, followers, bio, and a follow button. */
export function Identity(props: {
  onClick: () => void;
  avatar: ReactNode;
  label: string;
  user: string;
  bio: string;
  followers: number;
  badge?: boolean;
  follow?: ReactNode;
}) {
  return (
    <div className="account">
      <button type="button" className="row" onClick={props.onClick}>
        {props.avatar}
        <span className="grow">
          <b>
            {props.label}
            {props.badge && <Badge />}
          </b>
          <small>
            @{props.user} · {num(props.followers)} {t('followers')}
          </small>
          <span className="account-bio" dir="auto">
            {props.bio}
          </span>
        </span>
      </button>
      {props.follow}
    </div>
  );
}

export function FollowButton({ a }: { a: Id }) {
  const s = world(),
    on = s.following.includes(a);
  const toggle = () => {
    if (on)
      return open(
        'Unfollow ' + nameOf(a) + '?',
        <>
          <p>{t('Their posts will leave your Following feed.')}</p>
          <SheetButton className="primary" onClick={() => setFollow(a, false)}>
            {t('Unfollow')}
          </SheetButton>
          <SheetButton className="secondary">{t('Cancel')}</SheetButton>
        </>,
      );
    setFollow(a, true);
  };
  return (
    <button type="button" className={'follow' + (on ? ' on' : '')} aria-pressed={on} onClick={toggle}>
      {t(on ? 'Following' : 'Follow')}
    </button>
  );
}
/** A star from outside the world joins it at 0% trust, followed. */
function followIn(c: Celeb) {
  const s = world();
  if (!castOf(s).some((x) => x[0] === c[0])) addPerson(s, [c[0], c[1], c[5], 0, c[3]], '');
  commit();
  say(c[0] + ' is In your world');
}
export function setFollow(a: Id, on: boolean) {
  const c = a >= 1000 && on ? starOf(a) : undefined;
  if (c) return void followIn(c);
  const s = world();
  s.following = on ? [...new Set([...s.following, a])] : s.following.filter((x) => x !== a);
  commit();
}

/** A button inside a sheet: runs its action, then closes the sheet (like every old data-a button did). */
export function SheetButton({
  onClick,
  className = 'option',
  children,
  label,
}: {
  onClick?: () => void;
  className?: string;
  children: ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      onClick={() => {
        closeSheet();
        onClick?.();
      }}
    >
      {children}
    </button>
  );
}

/** Text with @mentions turned into links to the person. */
export function MentionText({ text }: { text: string }) {
  const go = useNavigate();
  const s = world(),
    found = resolvedMentions(s, text),
    out: ReactNode[] = [];
  let offset = 0;
  for (const match of mentionTokens(text)) {
    const a = found.get(match.index);
    if (a === undefined) continue;
    out.push(text.slice(offset, match.index));
    out.push(
      <button type="button" className="mention" key={match.index} onClick={() => go(pathOf(a))}>
        {match[0]}
      </button>,
    );
    offset = match.index + match[0].length;
  }
  out.push(text.slice(offset));
  return <>{out}</>;
}

export const isStar = (a: Id) => !!starOf(a);
