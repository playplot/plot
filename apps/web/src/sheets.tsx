// Everything that opens over the page, in one native <dialog> (focus trap and Escape come free).
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { m } from 'motion/react';
import {
  addressed,
  chemistry,
  close as closest,
  plan,
  storyThread,
  today,
  who,
  type Id,
  type Outcome,
  type State,
} from '@alter/core';
import { closeSheet, commit, open, prefs, say, setPrefs, useStore, world, type Pending } from './store';
import {
  advanceBy,
  answerEvent,
  clock,
  deletePost,
  exportSave,
  importSave,
  nextDay,
  publishPost,
  rewriteEvent,
  startEvent,
  suggest,
  undo,
  sendDm,
  commentStory,
} from './actions';
import {
  Icon,
  Pic,
  easeOut,
  motionTime,
  Row,
  Signed,
  SheetButton,
  nameOf,
  num,
  handleOf,
  Person,
  MentionText,
  PhotoImage,
} from './ui';
import { MentionField } from './mentions';
import { storyOf, storyPeople } from './photos';
import { onlineEdition } from './api';
import { nav } from './nav';
import { t, tv } from './i18n';

export function SheetHost() {
  const sheet = useStore((x) => x.sheet);
  useStore((x) => x.v);
  const ref = useRef<HTMLDialogElement>(null);
  // Closes we cause ourselves fire their event later; only a close by the player (Escape) should clear the sheet.
  const ours = useRef(false);
  useLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (sheet && !d.open) d.showModal();
    if (!sheet && d.open) {
      ours.current = true;
      d.close();
    }
    if (sheet?.kind !== 'event-sheet') d.querySelector<HTMLElement>('textarea, #sreply input')?.focus();
  }, [sheet]);
  const drawer = sheet?.kind === 'drawer';
  const x0 = useRef(0);
  return (
    <dialog
      id="modal"
      ref={ref}
      className={sheet?.kind || ''}
      aria-labelledby="dialog-title"
      onClose={() => {
        if (ours.current) ours.current = false;
        else closeSheet();
      }}
      onClick={(e) => drawer && e.target === e.currentTarget && closeSheet()}
      onTouchStart={(e) => (x0.current = e.changedTouches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - x0.current;
        if (drawer && (prefs().lang === 'ar' ? dx : -dx) > 50) closeSheet();
      }}
    >
      {sheet && (
        <>
          <header>
            <h3 id="dialog-title">{t(sheet.title)}</h3>
            <button type="button" aria-label={t('Close')} title={t('Close')} onClick={closeSheet}>
              <Icon n="close" />
            </button>
          </header>
          {sheet.body}
        </>
      )}
    </dialog>
  );
}

/** What a post, event or plan did: followers, XP, who changed their mind and why, quests done. */
export function OutcomeBody({ o, heat }: { o: Outcome; heat?: number }) {
  return (
    <div className="outcome">
      <p>
        <b>
          <Signed v={o.f} /> {t('followers')}
        </b>{' '}
        · <b>+{o.xp} XP</b>
        {heat != null && (
          <>
            {' '}
            ·{' '}
            <b>
              {t('Heat')} {heat}/10
            </b>
          </>
        )}
      </p>
      <p>{o.story}</p>
      {o.stats && Object.keys(o.stats).length > 0 && (
        <p className="skills">
          {Object.entries(o.stats).map(([k, v], i) => (
            <span key={k}>
              {i ? ' · ' : ''}
              {t(k)} <Signed v={v} unit=" pp" />
            </span>
          ))}
        </p>
      )}
      {o.changes.map(([a, v, r]) => (
        <Row key={a} a={a} text={r} onClick={() => (closeSheet(), nav('/u/' + a))} extra={<Signed v={v} />} />
      ))}
      {o.done.map(([q, x]) => (
        <p className="quest" key={q}>
          ✓ {t(q)} <b>+{x} XP</b>
        </p>
      ))}
    </div>
  );
}

export function showOutcome(o: Outcome, what: 'post' | 'event' | 'plan' | 'reply' = 'post', heat?: number, back?: () => void) {
  open(
    'Outcome',
    <>
      <OutcomeBody o={o} heat={heat} />
      {world().quests?.[0] && (
        <p className="meter">
          {t('Next quest')}: {t(world().quests[0][0])}
        </p>
      )}
      {what === 'reply' ? (
        <SheetButton className="primary full" onClick={back}>
          {t('Back to the thread')}
        </SheetButton>
      ) : (
        <SheetButton className="primary full nextday" onClick={nextDay}>
          {t('See tomorrow’s reactions')} <Icon n="arrow" w={18} />
        </SheetButton>
      )}
      {what !== 'reply' && useStore.getState().slot.undo && (
        <SheetButton onClick={undo}>
          <Icon n="rewind" /> {t('Undo this ' + what)}
        </SheetButton>
      )}
    </>,
  );
}

/** The next morning: a day card that flips in, then the new posts with a pill like X. */
export function revealDay(n: number) {
  useStore.setState({ newPosts: n });
  open(
    '',
    <>
      <m.div
        className="daycard"
        initial={{ y: 12, scale: 0.98, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ duration: motionTime.base, ease: easeOut }}
      >
        <small>{t('A new day')}</small>
        <h2>
          {t('Day')} {today(world())}
        </h2>
        <p>
          {clock().split(' · ')[1]} · {n} {t('new posts')}
        </p>
      </m.div>
      <SheetButton className="primary full">{t('See what people said')}</SheetButton>
    </>,
    'sheet daycard-sheet',
  );
}

/** Choose a suggested response, revise it, or write one from scratch. */
/** Opens straight away while Claude writes the event, so the wait has a place to happen. */
export function showEventLoading() {
  open(
    t('Something is happening…'),
    <div className="event-loading" role="status" aria-live="polite">
      <p>{t('Writing what happens next…')}</p>
      <span className="skeleton" />
      <span className="skeleton" />
      <span className="skeleton short" />
      <span className="skeleton option" />
      <span className="skeleton option" />
      <span className="skeleton option" />
    </div>,
    'event-sheet',
  );
}

export function showEvent() {
  const event = useStore.getState().pending;
  if (event) open(event.title, <EventBody key={JSON.stringify(event)} event={event} />, 'event-sheet');
}
function EventBody({ event }: { event: Pending }) {
  const [choice, setChoice] = useState<number | null>(null);
  const [answer, setAnswer] = useState('');
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(event.title);
  const [story, setStory] = useState(event.story);
  const busy = useStore((s) => s.busy);
  return (
    <>
      <div className="event-heading">
        <span>{t('Situation')}</span>
        <div className="event-tools">
          <button type="button" disabled={busy} onClick={() => void startEvent(event)}>
            <Icon n="rewind" w={16} /> {t('Reroll')}
          </button>
          <button type="button" disabled={busy} aria-expanded={editing} onClick={() => setEditing(!editing)}>
            <Icon n="edit" w={16} /> {t('Rewrite event')}
          </button>
        </div>
      </div>
      {editing ? (
        <form
          className="event-editor"
          onSubmit={(e) => {
            e.preventDefault();
            if (title.trim() && story.trim()) void rewriteEvent(title.trim(), story.trim());
          }}
        >
          <label htmlFor="event-title">{t('Event title')}</label>
          <input id="event-title" value={title} maxLength={90} required onChange={(e) => setTitle(e.target.value)} />
          <label htmlFor="event-story">{t('What happens?')}</label>
          <MentionField multiline id="event-story" value={story} maxLength={500} required onChange={setStory} />
          <button type="submit" className="primary full" disabled={busy}>
            {t('Update event')}
          </button>
        </form>
      ) : (
        <>
          <p className="event-story" dir="auto">
            <MentionText text={event.story} />
          </p>
          <div className="event-choices" role="group" aria-label={t('Suggested answers')}>
            {event.choices.map((text, i) => (
              <button
                type="button"
                className="option"
                key={i}
                aria-pressed={choice === i}
                disabled={busy}
                onClick={() => {
                  setChoice(i);
                  setAnswer(text);
                }}
              >
                <span>{text}</span>
                <Icon n={choice === i ? 'check' : 'arrow'} w={17} />
              </button>
            ))}
          </div>
          <form
            id="pick"
            onSubmit={(e) => {
              e.preventDefault();
              if (answer.trim()) void answerEvent(answer.trim());
            }}
          >
            <label htmlFor="own">{t(choice === null ? 'Write my own response' : 'Your response')}</label>
            <MentionField
              multiline
              id="own"
              required
              maxLength={300}
              value={answer}
              placeholder={t('Choose an answer above or write your own')}
              onChange={setAnswer}
            />
            <button type="submit" className="primary full" disabled={busy || !answer.trim()}>
              {t('Send response')}
            </button>
          </form>
        </>
      )}
    </>
  );
}

// A photo for the next post: up to 720 px, kept in the save.
// ponytail: photos live in localStorage (about 5 MB); move them to IndexedDB if players post many.
function shrink(file: File, max: number, quality: number): Promise<string> {
  return new Promise((ok, fail) => {
    const img = new Image(),
      url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const k = Math.min(1, max / img.width),
        c = document.createElement('canvas');
      c.width = img.width * k;
      c.height = img.height * k;
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
      ok(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => (URL.revokeObjectURL(url), fail(new Error('not an image')));
    img.src = url;
  });
}

export const compose = () => open('New post', <Compose />);
function Compose() {
  const s = world();
  const [text, setText] = useState('');
  const [shot, setShot] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return say('Enter some text first');
    closeSheet();
    void publishPost(text.trim(), shot);
  };
  return (
    <>
      <div className="chips">
        {s.quests.map(([q], k) => (
          <button
            type="button"
            className="chip"
            key={q}
            onClick={async () => {
              setWriting(true);
              const r = await suggest(k);
              setWriting(false);
              if (r) setText(r);
            }}
          >
            <Icon n="edit" w={14} />
            {t(q)}
          </button>
        ))}
      </div>
      <form id="publish" onSubmit={submit}>
        <div className="compose-entry">
          <Pic a={-1} w={40} />
          <MentionField
            multiline
            value={text}
            onChange={setText}
            required
            maxLength={500}
            placeholder={writing ? 'Writing…' : t('What’s happening?')}
            aria-label={t('Post text')}
          />
        </div>
        {shot && <img id="preview" src={shot} alt={t('Attachment preview')} />}
        {shot && (
          <button
            type="button"
            className="option"
            onClick={() => (setShot(null), file.current && (file.current.value = ''))}
          >
            {t('Remove photo')}
          </button>
        )}
        <div className="compose-actions">
          <label className="attach">
            <Icon n="image" w={20} /> {t('Photo')}
            <input
              type="file"
              accept="image/*"
              id="pimg"
              ref={file}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f)
                  shrink(f, 720, 0.72)
                    .then(setShot)
                    .catch(() => say('That file is not an image'));
              }}
            />
          </label>
          <span id="post-length">{text.length} / 500</span>
          <button className="primary">{t('Publish')}</button>
        </div>
      </form>
    </>
  );
}

export function timeView() {
  const s = world(),
    { theme, photos, lang } = prefs(),
    { volatile, aiOn } = useStore.getState();
  open(
    'Your timeline',
    <>
      <p>
        {clock()} · {s.name || 'Your world'}
      </p>
      <SheetButton onClick={planView}>
        <Icon n="event" w={18} /> {t('Plan something')}
        {s.plans.length ? ' · ' + s.plans.length + ' coming up' : ''}
      </SheetButton>
      {[1, 3, 24].map((h) => (
        <SheetButton key={h} onClick={() => advanceBy(h)}>
          {t('Advance')} {h === 24 ? 'one day' : h + ' hour' + (h > 1 ? 's' : '')}
          <Icon n="arrow" w={17} />
        </SheetButton>
      ))}
      <SheetButton onClick={() => nav('/worlds')}>
        {t('Worlds')} · {s.name || 'Dubai After Hours'}
        <Icon n="arrow" w={17} />
      </SheetButton>
      <SheetButton onClick={() => setPrefs({ theme: theme === 'dark' ? 'light' : 'dark' })}>
        <Icon n="theme" /> {t(theme === 'dark' ? 'Use light mode' : 'Use dark mode')}
      </SheetButton>
      <SheetButton onClick={() => setPrefs({ photos: photos === 'on' ? 'off' : 'on' })}>
        {t('Real photos')} · {photos === 'on' ? t('On') + ' (Wikimedia Commons)' : t('Off')}
      </SheetButton>
      <SheetButton onClick={() => setPrefs({ lang: lang === 'ar' ? 'en' : 'ar' })}>
        {t('Language')} · {lang === 'ar' ? 'العربية' : 'English'}
      </SheetButton>
      <SheetButton onClick={exportSave}>{t('Download save')}</SheetButton>
      <ImportSave />
      <small>
        {t(volatile ? 'Storage unavailable' : 'Autosaved in this browser')} ·{' '}
        {t(aiOn ? 'Claude replies' : 'Local simulation')}
      </small>
    </>,
  );
}
const ImportSave = () => (
  <label className="option">
    {t('Import a save')}
    <input
      type="file"
      accept="application/json,.json"
      hidden
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        closeSheet();
        importSave(f);
      }}
    />
  </label>
);

export function settings() {
  const { photos, lang, theme } = prefs(),
    aiOn = useStore.getState().aiOn;
  open(
    'Settings',
    <>
      <h4>{t('Account')}</h4>
      <SheetButton onClick={() => nav('/profile')}>{t('Profile')}</SheetButton>
      <h4>{t('Appearance & accessibility')}</h4>
      <SheetButton onClick={() => setPrefs({ theme: theme === 'dark' ? 'light' : 'dark' })}>
        {t('Switch theme')}
      </SheetButton>
      <small>{t('Uses your device’s reduced motion preference.')}</small>
      <h4>{t('Language & photos')}</h4>
      <SheetButton onClick={() => (setPrefs({ lang: lang === 'ar' ? 'en' : 'ar' }), settings())}>
        {t('Language')} · {lang === 'ar' ? 'العربية' : 'English'}
      </SheetButton>
      {!onlineEdition && (
        <SheetButton onClick={() => (setPrefs({ photos: photos === 'on' ? 'off' : 'on' }), settings())}>
          {t('Real photos')} · {t(photos === 'on' ? 'On' : 'Off')}
        </SheetButton>
      )}
      <h4>{t('Gameplay')}</h4>
      <SheetButton onClick={() => nav('/worlds')}>{t('Worlds')}</SheetButton>
      <SheetButton onClick={timeView}>{t('Your timeline')}</SheetButton>
      <small>{t(aiOn ? 'Claude replies' : 'Local simulation')}</small>
      <h4>{t('Save management')}</h4>
      <SheetButton onClick={exportSave}>{t('Download save')}</SheetButton>
      <ImportSave />
      <h4>{t('About PLOT')}</h4>
      <small>{t('Live another life. PLOT is a free, open-source fan simulation: what real people say here is written by the game or by AI, not by them, and they are not part of PLOT. Photos: Wikimedia Commons (see CREDITS.md). Intro music generated with Google Gemini.')}</small>
      <small>
        <a href="https://ko-fi.com/playplot" target="_blank" rel="noopener noreferrer">
          {t('Support PLOT on Ko-fi')}
        </a>
      </small>
    </>,
    'settings',
  );
}

/** Plan a day: when, who, what. It happens when that day comes. */
export const planView = () => open('Plan something', <PlanForm />);
function PlanForm() {
  const s = world(),
    d = today(s),
    people = closest(s)
      .filter((a) => !s.blocked.includes(a))
      .slice(0, 8);
  const [what, setWhat] = useState(''),
    [day, setDay] = useState(d + 1),
    [who_, setWho] = useState<Id[]>([]);
  return (
    <>
      <form
        id="plan"
        onSubmit={(e) => {
          e.preventDefault();
          if (!what.trim()) return;
          plan(s, day, what.trim(), who_);
          commit();
          closeSheet();
          say('Planned for Day ' + day);
        }}
      >
        <label htmlFor="what">{t('What are you planning?')}</label>
        <textarea
          id="what"
          required
          maxLength={300}
          dir="auto"
          placeholder={t('e.g. Studio session, then dinner at the marina')}
          value={what}
          onChange={(e) => setWhat(e.target.value)}
        />
        <label htmlFor="day">{t('When')}</label>
        <select id="day" value={day} onChange={(e) => setDay(Number(e.target.value))}>
          {[1, 2, 3, 7].map((k) => (
            <option key={k} value={d + k}>
              {(k === 1 ? t('Tomorrow') : tv('In {n} days', { n: k })) + ' · ' + t('Day') + ' ' + (d + k)}
            </option>
          ))}
        </select>
        <label>{t('Who is coming')}</label>
        <div className="who">
          {people.map((a) => (
            <label className="pick" key={a}>
              <input
                type="checkbox"
                checked={who_.includes(a)}
                onChange={(e) => setWho(e.target.checked ? [...who_, a] : who_.filter((x) => x !== a))}
              />{' '}
              {nameOf(a)}
            </label>
          ))}
        </div>
        <button className="primary full">{t('Add to schedule')}</button>
      </form>
      {s.plans.length > 0 && (
        <>
          <h3>{t('Coming up')}</h3>
          {s.plans.map(([day_, w, p], i) => (
            <p className="quest" key={i}>
              {t('Day')} {day_} · {w}
              {p.length ? ' · with ' + p.map(nameOf).join(', ') : ''}
            </p>
          ))}
        </>
      )}
    </>
  );
}

export const editProfile = () => open('Edit profile', <EditProfile />);
function EditProfile() {
  const me = world().me;
  const [v, setV] = useState({ name: me.name, handle: me.handle, bio: me.bio || '' });
  return (
    <form
      id="edit-profile"
      onSubmit={(e) => {
        e.preventDefault();
        Object.assign(me, v);
        commit();
        closeSheet();
      }}
    >
      <label htmlFor="edit-name">{t('Display name')}</label>
      <input
        id="edit-name"
        required
        maxLength={28}
        value={v.name}
        onChange={(e) => setV({ ...v, name: e.target.value })}
      />
      <label htmlFor="edit-handle">{t('Username')}</label>
      <input
        id="edit-handle"
        required
        maxLength={22}
        pattern="[A-Za-z0-9_.]{1,22}"
        value={v.handle}
        onChange={(e) => setV({ ...v, handle: e.target.value })}
      />
      <label htmlFor="edit-bio">{t('Bio')}</label>
      <textarea
        id="edit-bio"
        maxLength={110}
        dir="auto"
        value={v.bio}
        onChange={(e) => setV({ ...v, bio: e.target.value })}
      />
      <button className="primary full">{t('Save profile')}</button>
    </form>
  );
}

export const mainLinks = [
  'home',
  'explore',
  'notes',
  'messages',
  'bookmarks',
  'progress',
  'worlds',
  'profile',
  'settings',
] as const;
export type Link = (typeof mainLinks)[number] | 'create';
export const linkPath: Record<Link, string> = {
  home: '/',
  explore: '/explore',
  notes: '/notifications',
  messages: '/messages',
  bookmarks: '/bookmarks',
  progress: '/progress',
  worlds: '/worlds',
  profile: '/profile',
  settings: '',
  create: '',
};
export const linkLabel: Record<Link, string> = {
  home: 'Home',
  explore: 'Explore',
  notes: 'Notifications',
  messages: 'Messages',
  bookmarks: 'Bookmarks',
  progress: 'Progress',
  worlds: 'Worlds',
  profile: 'Profile',
  settings: 'Settings',
  create: 'New post',
};
export const linkIcon = (n: Link) =>
  (({ worlds: 'worlds', bookmarks: 'save', settings: 'settings' }) as const)[n as 'worlds'] || (n as 'home');
export const follow = (n: Link) => (n === 'settings' ? settings() : n === 'create' ? compose() : nav(linkPath[n]));

/** Phone drawer: your profile on top, slides in from the side, swipe or tap outside to close. */
export function openDrawer() {
  const s = world();
  open(
    '',
    <>
      <SheetButton className="row drawer-me" onClick={() => nav('/profile')}>
        <Pic a={-1} w={44} />
        <span className="grow">
          <b>{s.me.name}</b>
          <small>@{s.me.handle}</small>
          <small>
            <b>{num(s.followers)}</b> {t('followers')} · <b>{s.following.length}</b> {t('Following').toLowerCase()}
          </small>
        </span>
      </SheetButton>
      {mainLinks.map((n) => (
        <SheetButton key={n} onClick={() => follow(n)}>
          <Icon n={linkIcon(n)} w={20} />
          {t(linkLabel[n])}
        </SheetButton>
      ))}
    </>,
    'drawer',
  );
}

export const postMenu = (id: number) =>
  open(
    'Post',
    <SheetButton className="option danger" onClick={() => confirmDelete(id)}>
      <Icon n="close" w={18} /> {t('Delete')}
    </SheetButton>,
    'sheet',
  );
const confirmDelete = (id: number) =>
  open(
    'Delete post?',
    <>
      <p>
        {t(
          'This can’t be undone and it will be removed from your profile, the timeline of any accounts that follow you, and from search results.',
        )}
      </p>
      <SheetButton className="primary danger full" onClick={() => deletePost(id)}>
        {t('Delete')}
      </SheetButton>
      <SheetButton className="secondary full">{t('Cancel')}</SheetButton>
    </>,
    'sheet',
  );

/** Stories: 8 seconds each, tap or swipe or arrow keys to move, pause while typing a reply. */
export const showStory = (a: Id) => open(nameOf(a), <Story first={a} />, 'story-viewer');
function Story({ first }: { first: Id }) {
  const [a, setA] = useState(first);
  const [paused, setPaused] = useState(false);
  const [reply, setReply] = useState('');
  const [open_, setOpen] = useState(false);
  const [pub, setPub] = useState(false);
  const bar = useRef<HTMLProgressElement>(null);
  const typing = useRef(false);
  const s = world();
  // The order is fixed while the viewer is open; opening a story adds its comment thread, which would reshuffle it.
  const [order] = useState(storyPeople);
  const step = (n: number) => {
    const list = order,
      next = list[list.indexOf(a) + n];
    if (next === undefined) return n > 0 && closeSheet();
    setA(next);
  };
  useEffect(() => {
    if (!s.viewed.includes(a)) {
      s.viewed.push(a);
      commit();
    }
    useStore.setState((x) => ({ sheet: x.sheet && { ...x.sheet, title: nameOf(a) } }));
    let last = 0,
      frame = 0,
      value = 0;
    const tick = (time: number) => {
      if (!last) last = time;
      if (!paused && !typing.current && !openRef.current) value += time - last;
      last = time;
      if (bar.current) bar.current.value = value;
      if (value >= 8000) return step(1);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const key = (e: KeyboardEvent) => {
      if ((e.target as Element).matches('input,textarea') || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      e.preventDefault();
      step((e.key === 'ArrowRight' ? 1 : -1) * (prefs().lang === 'ar' ? -1 : 1));
    };
    document.addEventListener('keydown', key);
    return () => (cancelAnimationFrame(frame), document.removeEventListener('keydown', key));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart the clock only when the person or pause changes
  }, [a, paused]);
  const st = storyOf(a);
  const x0 = useRef(0);
  const openRef = useRef(false);
  useEffect(() => {
    openRef.current = open_;
  }, [open_]);
  useStore((x) => x.v); // redraw once the thread below is seeded and committed
  useEffect(() => {
    const n = s.stories.length;
    const e = storyThread(s, a, st.text);
    if (s.stories.length !== n || e[3]) commit();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one thread per person and caption
  }, [a, st.text]);
  const thread = s.stories.findLast((x) => x[0] === a && x[1] === st.text)?.[3] || [];
  return (
    <>
      <div className="story-tools">
        <button
          type="button"
          data-a="storyStep:-1"
          aria-label={t('Previous story')}
          title={t('Previous story')}
          onClick={() => step(-1)}
        >
          <Icon n="back" w={18} />
        </button>
        <button type="button" onClick={() => setPaused(!paused)}>
          {t(paused ? 'Resume' : 'Pause')}
        </button>
        <button
          type="button"
          data-a="storyStep:1"
          aria-label={t('Next story')}
          title={t('Next story')}
          onClick={() => step(1)}
        >
          <Icon n="arrow" w={18} />
        </button>
      </div>
      <progress className="story-progress" max={8000} defaultValue={0} ref={bar} aria-label={t('Story progress')} />
      <div
        className="story"
        onTouchStart={(e) => (x0.current = e.changedTouches[0].clientX)}
        onTouchEnd={(e) => {
          const d = e.changedTouches[0].clientX - x0.current;
          if (Math.abs(d) > 45) step((d < 0 ? 1 : -1) * (prefs().lang === 'ar' ? -1 : 1));
        }}
      >
        <Person a={a} w={64} />
        {st.img && <PhotoImage className="storyimg" src={st.img} kind={st.kind} alt={t('Story attachment')} />}
        <strong dir="auto">
          <MentionText text={st.text} />
        </strong>
        <small>{st.time != null ? ago(s, st.time) : 'Story'}</small>
      </div>
      <button type="button" className="story-comments-toggle" aria-expanded={open_} onClick={() => setOpen(!open_)}>
        {t('Comments')} ({thread.length})
      </button>
      {open_ && (
        <div className="story-comments" aria-label={t('Story comments')}>
          {thread.map(([x, line], i) => (
            <p key={i} dir="auto">
              <b>{x === -1 ? s.me.name : nameOf(x)}</b> <MentionText text={line} />
            </p>
          ))}
        </div>
      )}
      {!s.blocked.includes(a) && (
        <label className="story-mode">
          <input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} /> {t('Public comment')}
        </label>
      )}
      {!s.blocked.includes(a) && (
        <form
          className="send"
          id="sreply"
          onSubmit={(e) => {
            e.preventDefault();
            const { busy, pendingChat } = useStore.getState();
            if (!reply.trim() || (onlineEdition && (busy || pendingChat?.world === s))) return;
            if (pub) {
              setReply('');
              setOpen(true);
              void commentStory(a, st.text, reply.trim());
              return;
            }
            closeSheet();
            nav('/messages/' + a);
            void sendDm(a, reply.trim(), st.text);
          }}
        >
          <MentionField
            required
            maxLength={300}
            placeholder={t(pub ? 'Comment publicly' : 'Send privately')}
            aria-label={t(pub ? 'Comment on story' : 'Reply to story')}
            value={reply}
            onChange={setReply}
            onFocus={() => (typing.current = true)}
            onBlur={() => (typing.current = false)}
          />
          <button className="primary" aria-label={t('Send')}>
            <Icon n="send" />
          </button>
          {onlineEdition && addressed(s, reply).some((id) => id !== a) && (
            <small className="story-share">{t('Shared with the author and anyone you tag.')}</small>
          )}
        </form>
      )}
    </>
  );
}

export const ago = (s: State, time: number) => {
  const m = s.time - time;
  return m < 1
    ? t('now')
    : m < 60
      ? m + t('m')
      : m < 1440
        ? Math.floor(m / 60) + t('h')
        : Math.floor(m / 1440) + t('d');
};

/** Position a new profile or cover photo; the old one stays until the player saves. */
export function crop(file: File, a: Id, cover: boolean) {
  const url = URL.createObjectURL(file),
    img = new Image(),
    s = world();
  img.onerror = () => (URL.revokeObjectURL(url), say('That file is not an image'));
  img.onload = () => {
    URL.revokeObjectURL(url);
    if (world() !== s) return;
    open(cover ? 'Position cover' : 'Position profile photo', <Crop img={img} a={a} cover={cover} />);
  };
  img.src = url;
}
function Crop({ img, a, cover }: { img: HTMLImageElement; a: Id; cover: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [v, setV] = useState({ x: 50, y: 50, zoom: 100 });
  useEffect(() => {
    const c = canvas.current,
      ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const scale = (Math.max(c.width / img.width, c.height / img.height) * v.zoom) / 100,
      w = img.width * scale,
      h = img.height * scale;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(img, ((c.width - w) * v.x) / 100, ((c.height - h) * v.y) / 100, w, h);
  }, [img, v]);
  const range = (k: 'x' | 'y' | 'zoom', label: string, min = 0, max = 100) => (
    <>
      <label htmlFor={'crop-' + k}>{label}</label>
      <input
        id={'crop-' + k}
        type="range"
        min={min}
        max={max}
        value={v[k]}
        onChange={(e) => setV({ ...v, [k]: Number(e.target.value) })}
      />
    </>
  );
  return (
    <form
      id="crop"
      onSubmit={(e) => {
        e.preventDefault();
        const s = world();
        (cover ? s.covers : s.pics)[a] = canvas.current?.toDataURL('image/jpeg', 0.82) || '';
        commit();
        closeSheet();
        say('Photo saved');
      }}
    >
      <canvas
        id="crop-view"
        ref={canvas}
        width={cover ? 600 : 160}
        height={cover ? 200 : 160}
        aria-label={t('Photo crop preview')}
      />
      {range('x', 'Horizontal position')}
      {range('y', 'Vertical position')}
      {range('zoom', 'Zoom', 100, 220)}
      <button className="primary full">{t('Save photo')}</button>
    </form>
  );
}

/** Every post with a hashtag, in a sheet. */
export const trend = (tag: string, feed: ReactNode) => open(tag, feed);

export const chemistryNames = Object.keys(chemistry);
export const whoName = (a: Id) => who(world(), a)[0];
export { handleOf };
