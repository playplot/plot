// The page: sidebar, the current screen, the right rail, the sheet and the toast.
import { Component, StrictMode, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  createBrowserRouter,
  createHashRouter,
  Outlet,
  RouterProvider,
  ScrollRestoration,
  useLocation,
  useMatch,
  useNavigate,
} from 'react-router';
import { LazyMotion, MotionConfig } from 'motion/react';
import { castOf, celebs, close as closest, loadAllStars, star } from '@alter/core';
import './styles.css';
import introLogo from './assets/plot-logo.webp?inline';
import introSong from './assets/plot-intro.mp3';
import { useStore, world, prefs } from './store';
import { checkStatus, onlineEdition } from './api';
import { bindNav } from './nav';
import { clock, startEvent } from './actions';
import {
  SheetHost,
  compose,
  timeView,
  openDrawer,
  follow,
  mainLinks,
  linkIcon,
  linkLabel,
  linkPath,
  type Link,
} from './sheets';
import { Bookmarks, Home, Trending, Welcome } from './pages';
import { Icon, Logo, Pic, Row, nameOf } from './ui';
import { commons } from './photos';
import { t, tv } from './i18n';

const mobileLinks: Link[] = ['home', 'explore', 'create', 'notes', 'messages'];
const titles: [string, string][] = [
  ['/explore', 'Explore'],
  ['/notifications', 'Notifications'],
  ['/messages/', 'Conversation'],
  ['/messages', 'Messages'],
  ['/post/', 'Post'],
  ['/bookmarks', 'Bookmarks'],
  ['/progress', 'Progress'],
  ['/worlds', 'Worlds'],
  ['/profile', 'Profile'],
];

/** A screen that throws shows a Reload card; the save is untouched (it lives in localStorage, not in React). */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? (
      <div className="pad empty" role="alert">
        <p>{t('Something went wrong on this screen. Your save is safe.')}</p>
        <button type="button" className="primary" onClick={() => location.reload()}>
          {t('Reload')}
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}

function NavLink({ n, mobile = false }: { n: Link; mobile?: boolean }) {
  const s = world(),
    { pathname } = useLocation();
  const selected =
    n !== 'settings' && n !== 'create' && (linkPath[n] === '/' ? pathname === '/' : pathname.startsWith(linkPath[n]));
  const count = n === 'notes' ? s.seen : n === 'messages' ? s.unread.length : 0;
  const cls = [selected ? 'selected' : '', n, !mobile && !mobileLinks.includes(n) ? 'desktop-only' : ''].join(' ');
  const label = t(linkLabel[n]);
  return (
    <button
      type="button"
      className={cls}
      aria-current={selected ? 'page' : undefined}
      aria-label={label + (count ? ' ' + tv('({n} unread)', { n: count }) : '')}
      title={label}
      onClick={() => follow(n)}
    >
      <Icon n={n === 'create' ? 'create' : linkIcon(n)} w={22} />
      <span>{label}</span>
      {count > 0 && <i aria-hidden="true" />}
    </button>
  );
}

const toggleNav = (force?: string) => {
  const m = force ?? (document.documentElement.dataset.nav === 'mini' ? '' : 'mini');
  document.documentElement.dataset.nav = m;
  try {
    localStorage.setItem('alter.nav', m);
  } catch {
    /* session only */
  }
};

function Shell() {
  useStore((x) => x.v);
  const aiOn = useStore((x) => x.aiOn),
    volatile = useStore((x) => x.volatile);
  const go = useNavigate(),
    { pathname } = useLocation();
  const s = world();
  const person = useMatch('/u/:id'),
    starPage = useMatch('/star/:i');
  const deep = /^\/(messages\/|post\/|u\/|star\/|notifications)/.test(pathname);
  const back = deep && (window.history.state?.idx ?? 0) > 0;
  const title = person
    ? nameOf(Number(person.params.id))
    : starPage
      ? celebs[Number(starPage.params.i)]?.[0] || ''
      : pathname === '/profile'
        ? s.me.name
        : t(titles.find(([p]) => pathname.startsWith(p))?.[1] || 'Home');
  const mosaic = castOf(s)
    .map((c) => star(c[0])?.[4])
    .filter((f): f is string => !!f);
  return (
    <div className="shell">
      <aside
        onPointerDown={(e) => (asideX = e.clientX)}
        onPointerUp={(e) => {
          if (asideX == null) return;
          const dx = (e.clientX - asideX) * (prefs().lang === 'ar' ? -1 : 1);
          asideX = null;
          if (Math.abs(dx) > 60) toggleNav(dx < 0 ? 'mini' : '');
        }}
      >
        <button
          type="button"
          className="logo-toggle"
          aria-label={t('Collapse or expand the sidebar')}
          title={t('Collapse or expand the sidebar')}
          onClick={() => (matchMedia('(min-width:1131px)').matches ? toggleNav() : go('/'))}
        >
          <Logo />
        </button>
        <nav className="desktop-nav" aria-label={t('Main navigation')}>
          {mainLinks.map((n) => (
            <NavLink key={n} n={n} />
          ))}
          <NavLink n="create" />
        </nav>
        <nav className="mobile-nav" aria-label={t('Mobile navigation')}>
          {mobileLinks.map((n) => (
            <NavLink key={n} n={n} mobile />
          ))}
        </nav>
        <div className="bottom">
          <Row a={-1} text={'@' + s.me.handle} onClick={() => go('/profile')} />
        </div>
      </aside>
      <section className="main enter" key={pathname}>
        <header>
          {back ? (
            <button type="button" data-a="back" aria-label={t('Back')} title={t('Back')} onClick={() => go(-1)}>
              <Icon n="back" />
            </button>
          ) : (
            <button
              type="button"
              className="mobile-only drawer-open"
              aria-label={t('Open navigation')}
              title={t('Open navigation')}
              onClick={openDrawer}
            >
              <Pic a={-1} w={33} />
              <span className="menu-badge" aria-hidden="true">
                <Icon n="menu" w={11} />
              </span>
            </button>
          )}
          <h3>
            {!back && pathname === '/' ? (
              <>
                <span className="home-title">{title}</span>
                <span className="home-brand" aria-hidden="true">
                  <Logo />
                </span>
              </>
            ) : (
              title
            )}
          </h3>
          <button type="button" className="clock" aria-label={t('Timeline')} title={t('Timeline')} onClick={timeView}>
            <Icon n="time" w={16} />
            {clock()}
          </button>
        </header>
        <Guard>
          <Suspense
            fallback={
              <div className="pad" aria-busy="true">
                <span className="skeleton" />
                <span className="skeleton short" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </Guard>
      </section>
      <section className="rail" aria-label={t('Current world')}>
        <button type="button" className="rail-search" onClick={() => go('/explore')}>
          <Icon n="explore" w={18} /> {t('Search PLOT')}
        </button>
        <div className="world">
          {mosaic.length > 0 && location.protocol.startsWith('http') && !import.meta.env.OFFLINE && (
            <div className="mosaic" aria-hidden="true">
              {mosaic.slice(0, 8).map((f) => (
                <img key={f} src={commons(f)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
              ))}
            </div>
          )}
          <small>{clock()}</small>
          <h2>{s.name || 'Dubai After Hours (old save)'}</h2>
        </div>
        <div className="rail-actions">
          <button type="button" onClick={timeView}>
            <Icon n="time" w={16} />
            {t('Advance time')}
          </button>
          <button type="button" onClick={() => void startEvent()}>
            <Icon n="event" w={16} />
            {t('Start an event')}
          </button>
        </div>
        <Trending />
        <h3>{t('In your circle')}</h3>
        {closest(s)
          .filter((a) => s.trust[a] >= 30)
          .slice(0, 4)
          .map((a) => (
            <Row key={a} a={a} text={castOf(s)[a][1].split(' · ')[0]} />
          ))}
        {!closest(s).some((a) => s.trust[a] >= 30) && (
          <p className="empty-hint">{t('Nobody yet. Follow, reply and DM people to build your circle.')}</p>
        )}
        <small>
          {t(aiOn ? 'Claude replies' : 'Local simulation')} · {t(volatile ? 'Session only' : 'Autosaved')}
        </small>
      </section>
    </div>
  );
}
let asideX: number | null = null;

function Toast() {
  const toast = useStore((x) => x.toast);
  return (
    <div id="toast" role="status">
      {toast && (
        <>
          {t(toast.text)}
          {toast.action && (
            <button
              type="button"
              className="undo"
              onClick={() => (useStore.setState({ toast: null }), toast.action?.run())}
            >
              {t(toast.action.label)}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function Root() {
  const go = useNavigate();
  bindNav(go);
  const playing = useStore((x) => !!x.slot.s);
  const { theme, lang } = useStore((x) => x.prefs);
  useStore((x) => x.v);
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = theme;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    html.lang = lang;
    try {
      html.dataset.nav = localStorage.getItem('alter.nav') || '';
    } catch {
      /* default sidebar */
    }
  }, [theme, lang]);
  useEffect(() => {
    // Ctrl/Cmd+Enter sends any composer; N starts a post when nothing is being typed and no sheet is open.
    const keys = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.matches?.('input, textarea, select, [contenteditable="true"]');
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && typing) {
        const form = el.closest('form');
        if (!form) return;
        e.preventDefault();
        form.requestSubmit();
      } else if (
        e.key.toLowerCase() === 'n' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !typing &&
        !document.querySelector('dialog[open]') &&
        useStore.getState().slot.s
      ) {
        e.preventDefault();
        compose();
      }
    };
    addEventListener('keydown', keys);
    return () => removeEventListener('keydown', keys);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={() => import('./motion-features').then((r) => r.default)} strict>
        {playing ? <Shell /> : <Welcome />}
        <SheetHost />
        <Toast />
        <Intro />
        <ScrollRestoration />
      </LazyMotion>
    </MotionConfig>
  );
}

/** Turns a song down over `ms`, then stops it. */
function fadeOut(a: HTMLAudioElement | null, ms = 600) {
  if (!a || a.paused) return;
  const start = a.volume,
    t0 = performance.now();
  const step = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    a.volume = start * (1 - k);
    if (k < 1) return;
    clearInterval(step);
    a.pause();
  }, 30);
}

/**
 * The PLOT start screen and intro. plot-intro.mp3 is 20 s cut from 16.3 s of the song (the drop).
 * First open in a browser session: the logo and "Tap to enter". The song starts at once and loops
 * if the browser allows it; the press then fades it out and enters the game. If the browser blocks
 * sound until a tap, the press starts it with the 3-second intro instead. Later reloads play the
 * intro silently. Off for reduced motion and for test browsers.
 */
function Intro() {
  const dialog = useRef<HTMLDialogElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [stage, setStage] = useState<'tap' | 'play' | 'leave' | 'done'>(() => {
    try {
      if (navigator.webdriver || matchMedia('(prefers-reduced-motion: reduce)').matches) return 'done';
      return sessionStorage.getItem('plot.entered') ? 'play' : 'tap';
    } catch {
      return 'done';
    }
  });
  const end = () => {
    fadeOut(audio.current);
    setStage('done');
  };
  const enter = () => {
    try {
      sessionStorage.setItem('plot.entered', '1');
    } catch {
      /* private mode: ask again next time */
    }
    const a = audio.current;
    if (a && !a.paused) {
      // The song is already playing: fade it out with the screen and go in.
      fadeOut(a);
      setStage('leave');
      setTimeout(() => setStage('done'), 600);
      return;
    }
    a?.play().catch(() => {});
    setStage('play');
  };

  useEffect(() => {
    if (stage !== 'tap') return;
    const a = new Audio(introSong);
    a.loop = true;
    audio.current = a;
    a.play().catch(() => {}); // allowed only if the browser lets this site autoplay sound
    return () => a.pause();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for the start screen
  }, []);
  useEffect(() => {
    if (stage === 'done') return;
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
    if (stage !== 'play') return;
    const timer = setTimeout(end, 3000);
    return () => clearTimeout(timer);
  }, [stage]);

  if (stage === 'done') return null;
  return (
    <dialog
      ref={dialog}
      className={'intro ' + stage}
      aria-label="PLOT"
      onCancel={(e) => (e.preventDefault(), stage === 'tap' ? enter() : end())}
      onClick={stage === 'tap' ? enter : end}
    >
      <div className="intro-logo">
        <img src={introLogo} alt="PLOT" width={930} height={340} />
      </div>
      {stage === 'tap' && (
        <button type="button" className="intro-tap" autoFocus>
          {t('Tap to enter')}
        </button>
      )}
    </dialog>
  );
}

// Secondary screens load on first visit; the offline build inlines this import, so it stays one file.
const screens = () => import('./screens');
const Explore = lazy(() => screens().then((m) => ({ default: m.Explore }))),
  Notifications = lazy(() => screens().then((m) => ({ default: m.Notifications }))),
  Messages = lazy(() => screens().then((m) => ({ default: m.Messages }))),
  Chat = lazy(() => screens().then((m) => ({ default: m.Chat }))),
  PostPage = lazy(() => screens().then((m) => ({ default: m.PostPage }))),
  Profile = lazy(() => screens().then((m) => ({ default: m.Profile }))),
  Progress = lazy(() => screens().then((m) => ({ default: m.Progress }))),
  Worlds = lazy(() => screens().then((m) => ({ default: m.Worlds })));

const routes = [
  {
    element: <Root />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/explore', element: <Explore /> },
      { path: '/notifications', element: <Notifications /> },
      { path: '/messages', element: <Messages /> },
      { path: '/messages/:id', element: <Chat /> },
      { path: '/post/:id', element: <PostPage /> },
      { path: '/profile', element: <Profile mode="me" /> },
      { path: '/u/:id', element: <Profile mode="person" /> },
      { path: '/star/:i', element: <Profile mode="star" /> },
      { path: '/bookmarks', element: <Bookmarks /> },
      { path: '/progress', element: <Progress /> },
      { path: '/worlds', element: <Worlds /> },
      { path: '*', element: <Home /> },
    ],
  },
];
// Real URLs when served; hash URLs in the offline file (file:// has no server to answer /explore).
const router =
  import.meta.env.OFFLINE || location.protocol === 'file:' ? createHashRouter(routes) : createBrowserRouter(routes);

document.documentElement.dataset.edition = onlineEdition ? 'online' : 'offline';
checkStatus();
createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
// The regional stars load after the first screen, then every list redraws with them.
void loadAllStars().then(() => useStore.setState((x) => ({ v: x.v + 1 })));
