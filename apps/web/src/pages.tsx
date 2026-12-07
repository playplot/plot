// The screens, one per route.
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import {
  castOf,
  celebs,
  chemistry,
  fans,
  goal as dubaiGoal,
  goalPct,
  groups,
  level,
  milestones,
  presets,
  preset,
  stats,
  today,
  who,
  verifiedPlayer,
  verificationFollowers,
  verificationMilestone,
  accountSlug,
  type Celeb,
  type Group,
  type Id,
  type Me,
} from '@alter/core';
import { Feed, PostCard, onReplyTo } from './Post';
import {
  Logo,
  Ava,
  Badge,
  Bar,
  FollowButton,
  Icon,
  Identity,
  Pic,
  PhotoImage,
  Typing,
  MentionText,
  Row,
  Signed,
  handleOf,
  nameOf,
  num,
  pathOf,
  Person,
  Count,
  easeOut,
  motionTime,
} from './ui';
import { MentionField } from './mentions';
import {
  catalogCover,
  catalogPhoto,
  photoOf,
  commons,
  credit,
  npcFile,
  safePhoto,
  starOf,
  storyPeople,
  commonsOn,
} from './photos';
import { addSomeone, bringStar, enter, followStar, makeWorld, replyToPost, sendDm, startEvent } from './actions';
import { compose, crop, editProfile, settings, showStory, trend } from './sheets';
import { useWorldVersion, commit, prefs, removeWorld, say, switchTo, useStore, world } from './store';
import { nav } from './nav';
import { t } from './i18n';

const matches = (q: string, ...terms: string[]) =>
  q
    .trim()
    .replace(/^@/, '')
    .toLowerCase()
    .split(/\s+/)
    .every((word) => terms.join(' ').toLowerCase().includes(word));
const catalogPerson = (c: Celeb) =>
  castOf(world()).findIndex((x) => x[0].trim().toLowerCase() === c[0].trim().toLowerCase());

let homeTab = 0,
  storyScroll = 0;
export function Home() {
  useWorldVersion();
  const s = world();
  const go = useNavigate();
  const [tab, setTab] = useState(homeTab);
  const tray = useRef<HTMLDivElement>(null);
  const newPosts = useStore((x) => x.newPosts);
  useLayoutEffect(() => {
    const el = tray.current;
    if (el) el.scrollLeft = storyScroll;
    return () => {
      if (el) storyScroll = el.scrollLeft;
    };
  }, []);
  const people = storyPeople();
  const choose = (i: number) => {
    homeTab = i;
    setTab(i);
  };
  return (
    <>
      <AnimatePresence>
        {newPosts > 0 && (
          <motion.button
            type="button"
            id="newpill"
            className="newpill"
            aria-label="Show new posts"
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -4, opacity: 0 }}
            transition={{ duration: motionTime.base, ease: easeOut }}
            onClick={() => {
              choose(0);
              useStore.setState({ newPosts: 0 });
              window.scrollTo({
                top: 0,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
              });
            }}
          >
            <Icon n="arrow" w={14} /> {newPosts} new posts
          </motion.button>
        )}
      </AnimatePresence>
      {people.length > 0 && (
        <div className="story-tray">
          <button
            type="button"
            aria-label="Previous stories"
            title="Previous stories"
            onClick={() => scrollTray(tray.current, -1)}
          >
            <Icon n="back" w={16} />
          </button>
          <div className="stories" ref={tray}>
            {people.map((a) => (
              <button
                type="button"
                key={a}
                className={s.viewed.includes(a) ? 'viewed' : ''}
                aria-label={'View story by ' + nameOf(a)}
                title={'View story by ' + nameOf(a)}
                onClick={() => showStory(a)}
              >
                <span>
                  <Pic a={a} w={53} />
                </span>
                <small className="story-name">{nameOf(a)}</small>
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="More stories"
            title="More stories"
            onClick={() => scrollTray(tray.current, 1)}
          >
            <Icon n="arrow" w={16} />
          </button>
        </div>
      )}
      {s.following.length === 0 && (
        <button type="button" className="first-follow" onClick={() => go('/explore')}>
          <Icon n="explore" w={18} />
          <span>{t('Choose your first follow')}</span>
          <Icon n="arrow" w={16} />
        </button>
      )}
      <div className="quick">
        <Person a={-1} w={39} />
        <button type="button" className="grow" onClick={compose}>
          {t('What’s happening?')}
        </button>
        <button
          type="button"
          aria-label={t('Start an event')}
          title={t('Start an event')}
          onClick={() => void startEvent()}
        >
          <Icon n="event" w={19} />
        </button>
        <button type="button" aria-label="Write a post" title="Write a post" onClick={compose}>
          <Icon n="edit" w={19} />
        </button>
      </div>
      <div className="tabs">
        {['For you', 'Following', 'Saved'].map((label, i) => (
          <button type="button" key={label} className={tab === i ? 'active' : ''} onClick={() => choose(i)}>
            {t(label)}
          </button>
        ))}
      </div>
      <div id="feed">
        <Feed posts={s.posts.filter((p) => !tab || (tab === 1 ? p.a === -1 || s.following.includes(p.a) : p.saved))} />
      </div>
    </>
  );
}
const scrollTray = (el: HTMLElement | null, dir: number) =>
  el?.scrollBy({
    left: dir * 240 * (prefs().lang === 'ar' ? -1 : 1),
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  });

export function Bookmarks() {
  useWorldVersion();
  return <Feed posts={world().posts.filter((p) => p.saved)} />;
}

/** Hashtags in the latest posts, or the busiest threads when there are none. Shown on Explore and the right rail. */
export function Trending() {
  useWorldVersion();
  const s = world(),
    go = useNavigate();
  const tags = new Map<string, number>();
  for (const p of s.posts.slice(0, 30))
    for (const tag of p.text.match(/#[\p{L}\p{N}_]+/gu) || []) tags.set(tag, (tags.get(tag) || 0) + 1);
  const recentPosts = s.posts.slice(0, 20);
  if (!tags.size && recentPosts.length)
    return (
      <>
        <h3>{t('Active conversations')}</h3>
        {[...recentPosts]
          .sort((a, b) => b.replies.length - a.replies.length)
          .slice(0, 2)
          .map((p) => (
            <Row key={p.id} a={p.a} text={p.text} onClick={() => go('/post/' + p.id)} />
          ))}
      </>
    );
  if (!tags.size) return null;
  return (
    <>
      <h3>{t('Trending in your world')}</h3>
      {[...tags]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([tag]) => (
          <button
            type="button"
            key={tag}
            className="option"
            onClick={() => trend(tag, <Feed posts={s.posts.filter((p) => p.text.includes(tag))} />)}
          >
            {tag}
          </button>
        ))}
    </>
  );
}

const recentSearches: string[] = [];
let lastSearch = { q: '', category: '' };
export function Explore() {
  useWorldVersion();
  const s = world(),
    go = useNavigate();
  const [q, setQ] = useState(lastSearch.q);
  const [category, setCategory] = useState(lastSearch.category);
  useEffect(() => {
    lastSearch = { q, category };
  }, [q, category]);
  const remember = () => {
    const x = q.trim();
    if (!x) return;
    const j = recentSearches.indexOf(x);
    if (j >= 0) recentSearches.splice(j, 1);
    recentSearches.unshift(x);
    recentSearches.splice(5);
  };
  const bio = (a: Id) => (a < 0 ? s.me.bio || '' : who(s, a)[1]);
  const ids = [-1, ...castOf(s).map((_, i) => i), ...s.crowd.map((_, i) => 1000 + i)];
  const people = ids
    .filter((a) => category !== 'News' || a >= 1000 || /^News/.test(bio(a)))
    .filter((a) => matches(q, nameOf(a), handleOf(a), bio(a)));
  const starRows = (Object.entries(groups) as [Group, string][])
    .map(([g, label]) => {
      const list = celebs
        .map((c, k) => [c, k] as const)
        .filter(
          ([c]) => c[2] === g && (!category || category === g) && matches(q, c[0], c[1], label, accountSlug(c[0])),
        );
      if (!list.length) return null;
      return (
        <div key={g}>
          <h3 className="pad group">{label}</h3>
          {list.map(([c, k]) => {
            const i = catalogPerson(c);
            return (
              <Identity
                key={k}
                onClick={() => (remember(), go(i < 0 ? '/star/' + k : '/u/' + i))}
                avatar={i < 0 ? <Ava n={c[0]} src={catalogPhoto(c)} w={45} /> : <Pic a={i} w={45} />}
                label={c[0]}
                user={accountSlug(c[0])}
                bio={c[1]}
                followers={i < 0 ? c[3] : fans(s, i)}
                badge
                follow={
                  i < 0 ? (
                    <button type="button" className="follow" onClick={() => (remember(), followStar(c))}>
                      {t('Follow')}
                    </button>
                  ) : (
                    <FollowButton a={i} />
                  )
                }
              />
            );
          })}
        </div>
      );
    })
    .filter(Boolean);
  return (
    <>
      <div className="discover pad">
        <input
          id="search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t('Search people or interests')}
          aria-label={t('Search people')}
        />
        <div className="filters">
          {[['', 'For you'], ['People', 'People'], ['News', 'News'], ...Object.entries(groups)].map(([g, label]) => (
            <button type="button" key={g} className={g === category ? 'chosen' : ''} onClick={() => setCategory(g)}>
              {t(label)}
            </button>
          ))}
        </div>
      </div>
      <div id="results">
        {!q && !category && recentSearches.length > 0 && (
          <div className="pad">
            <h3>{t('Recent searches')}</h3>
            <div className="chips">
              {recentSearches.map((x) => (
                <button type="button" className="chip" key={x} onClick={() => setQ(x)}>
                  {x}
                </button>
              ))}
            </div>
          </div>
        )}
        {!q && !category && <Trending />}
        {(!category || category === 'People' || category === 'News') && (
          <>
            <h3 className="pad group">{t('People in your world')}</h3>
            <div id="people">
              {people.length ? (
                people.map((a) => (
                  <Identity
                    key={a}
                    onClick={() => (remember(), go(pathOf(a)))}
                    avatar={<Pic a={a} w={45} />}
                    label={nameOf(a)}
                    user={handleOf(a)}
                    bio={bio(a)}
                    followers={fans(s, a)}
                    badge={!!starOf(a)}
                    follow={a < 0 ? null : <FollowButton a={a} />}
                  />
                ))
              ) : (
                <p className="empty">No people found.</p>
              )}
            </div>
          </>
        )}
        {category !== 'People' && category !== 'News' && (
          <>
            <h3 className="pad">{t('Celebrities')}</h3>
            <div id="stars">{starRows.length ? starRows : <p className="empty">No celebrities found.</p>}</div>
          </>
        )}
      </div>
      <AddSomeone />
    </>
  );
}
function AddSomeone() {
  const names = Object.keys(chemistry);
  const [v, setV] = useState({ name: '', about: '', fol: '', chem: names[0] });
  return (
    <form
      id="addp"
      className="pad"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.name.trim()) return say('Enter some text first');
        void addSomeone(v.name.trim(), v.about.trim(), v.chem, Number(v.fol) || 0);
      }}
    >
      <h3>{t('Add someone')}</h3>
      <label htmlFor="pname">{t('Name')}</label>
      <input
        id="pname"
        required
        maxLength={40}
        dir="auto"
        autoComplete="off"
        placeholder="Anyone, real or made up"
        value={v.name}
        onChange={(e) => setV({ ...v, name: e.target.value })}
      />
      <label htmlFor="pabout">{t('Who they are')}</label>
      <input
        id="pabout"
        maxLength={300}
        dir="auto"
        autoComplete="off"
        placeholder="e.g. Pop star, my old classmate"
        value={v.about}
        onChange={(e) => setV({ ...v, about: e.target.value })}
      />
      <label htmlFor="pfol">{t('Followers (optional)')}</label>
      <input
        id="pfol"
        type="number"
        min={0}
        max={1000000000}
        inputMode="numeric"
        placeholder="e.g. 2500000"
        value={v.fol}
        onChange={(e) => setV({ ...v, fol: e.target.value })}
      />
      <label htmlFor="pchem">{t('Chemistry')}</label>
      <select id="pchem" value={v.chem} onChange={(e) => setV({ ...v, chem: e.target.value })}>
        {names.map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      <button className="primary full">{t('Add to my world')}</button>
    </form>
  );
}

// Notifications about the same thing are grouped: "Omar, Layla and 2 others replied to your post".
const noteFilters = [
  ['', 'All'],
  ['replied', 'Replies'],
  ['mention', 'Mentions'],
  ['liked', 'Likes'],
  ['repost', 'Reposts'],
  ['followed', 'Followers'],
  ['message', 'Messages'],
  ['story', 'Stories'],
  ['event', 'Events'],
  ['relationship', 'Relationships'],
];
let noteFilter = '';
export function Notifications() {
  useWorldVersion();
  const s = world(),
    go = useNavigate();
  const [filter, setFilter] = useState(noteFilter);
  useEffect(() => {
    if (!s.seen) return;
    s.seen = 0;
    commit();
  }, [s]);
  const grouped = new Map<string, { who: Id[]; text: string; kind: string; id: number }>();
  for (const [a, text, kind, id] of s.notes) {
    if (filter && !text.toLowerCase().includes(filter)) continue;
    const key = text + '|' + kind + '|' + id;
    if (!grouped.has(key)) grouped.set(key, { who: [], text, kind, id });
    const g = grouped.get(key)!;
    if (!g.who.includes(a)) g.who.push(a);
  }
  const target = (kind: string, id: number) =>
    kind === 'post' ? '/post/' + id : kind === 'chat' ? '/messages/' + id : pathOf(id);
  return (
    <>
      <div className="filters pad" aria-label="Notification filters">
        {noteFilters.map(([key, label]) => (
          <button
            type="button"
            key={key}
            className={key === filter ? 'chosen' : ''}
            onClick={() => setFilter((noteFilter = key))}
          >
            {t(label)}
          </button>
        ))}
      </div>
      <div id="notes-results">
        {grouped.size ? (
          [...grouped.values()].map(({ who: w, text, kind, id }) => (
            <div className="notice" key={text + kind + id}>
              <span className="stack">
                {w.slice(0, 3).map((a) => (
                  <Person key={a} a={a} w={35} />
                ))}
              </span>
              <button type="button" className="row" onClick={() => go(target(kind, id))}>
                <span className="grow">
                  <b>
                    {w.length < 3
                      ? w.map(nameOf).join(' and ')
                      : nameOf(w[0]) + ', ' + nameOf(w[1]) + ' and ' + (w.length - 2) + ' others'}
                  </b>
                  <small>{text}</small>
                </span>
              </button>
            </div>
          ))
        ) : (
          <p className="empty">No matching activity.</p>
        )}
      </div>
    </>
  );
}

function Conversations({ previews = true }: { previews?: boolean }) {
  useWorldVersion();
  const s = world(),
    go = useNavigate();
  const [q, setQ] = useState('');
  const ids = Object.keys(s.chat)
    .map(Number)
    .sort((a, b) => Number(s.unread.includes(b)) - Number(s.unread.includes(a)));
  return (
    <>
      <div className="conversation-search">
        <input
          type="search"
          placeholder={t('Search conversations')}
          aria-label={t('Search conversations')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="conversation-results">
        {ids.length ? (
          ids
            .filter((a) => matches(q, nameOf(a), handleOf(a), s.chat[a].at(-1)?.[1] || ''))
            .map((a) => (
              <Row
                key={a}
                a={a}
                text={previews ? s.chat[a].at(-1)?.[1] || '' : '@' + handleOf(a)}
                onClick={() => go('/messages/' + a)}
                extra={s.unread.includes(a) ? <i aria-label="Unread" /> : null}
              />
            ))
        ) : (
          <p className="empty">Open a profile to start a conversation.</p>
        )}
      </div>
    </>
  );
}
export const Messages = () => <Conversations />;

const drafts = new Map<number, string>(),
  chatScroll = new Map<number, number>();
export function Chat() {
  useWorldVersion();
  const idx = Number(useParams().id),
    s = world();
  const pendingChat = useStore((x) => x.pendingChat);
  const busy = useStore((x) => x.busy);
  const [text, setText] = useState(drafts.get(idx) || '');
  const [atEnd, setAtEnd] = useState(true);
  const history = useRef<HTMLDivElement>(null);
  const lines = s.chat[idx] || [];
  const waiting = pendingChat?.world === s && pendingChat.id === idx;
  useEffect(() => {
    if (!s.unread.includes(idx)) return;
    s.unread = s.unread.filter((a) => a !== idx);
    commit();
  }, [s, idx]);
  useLayoutEffect(() => {
    const h = history.current;
    if (!h) return;
    const saved = chatScroll.get(idx);
    h.scrollTop = saved === undefined || saved === Infinity ? h.scrollHeight : saved;
    return () => {
      chatScroll.set(idx, h.scrollHeight - h.scrollTop - h.clientHeight < 60 ? Infinity : h.scrollTop);
    };
  }, [idx]);
  // New lines keep you at the bottom if you were there.
  useLayoutEffect(() => {
    const h = history.current;
    if (h && atEnd) h.scrollTop = h.scrollHeight;
  }, [lines.length, waiting, atEnd]);
  useEffect(() => () => void drafts.set(idx, text), [idx, text]);
  const send = (e: FormEvent) => {
    e.preventDefault();
    const x = text.trim();
    if (!x) return say('Enter some text first');
    if (busy || waiting) return say('Waiting for a reply…');
    setText('');
    drafts.delete(idx);
    setAtEnd(true);
    void sendDm(idx, x);
  };
  if (!who(s, idx)) return <p className="empty">This conversation is unavailable.</p>;
  return (
    <div className="chat-split">
      <section className="conversation-list">
        <Conversations previews={false} />
      </section>
      <div className="chat">
        <Row a={idx} text="Private simulation" />
        <div
          className="history"
          data-chat={idx}
          aria-label={t('Messages')}
          ref={history}
          onScroll={(e) =>
            setAtEnd(e.currentTarget.scrollHeight - e.currentTarget.scrollTop - e.currentTarget.clientHeight < 60)
          }
        >
          {lines.map(([a, line], k) => (
            <Bubble key={k} a={a} text={line} />
          ))}
          {waiting && <Bubble a={-1} text={pendingChat.text} />}
        </div>
        <button type="button" className="latest" hidden={atEnd} onClick={() => setAtEnd(true)}>
          {t('Latest messages')}
        </button>
        {waiting && <Typing name={nameOf(idx)} />}
        <form className="send" id="dm" onSubmit={send}>
          <MentionField
            required
            maxLength={400}
            value={text}
            onChange={setText}
            placeholder={t('Write a message')}
            aria-label={t('Write a message')}
          />
          <button className="primary" aria-label={t('Send')} disabled={busy || waiting}>
            <Icon n="send" />
          </button>
        </form>
      </div>
    </div>
  );
}
const Bubble = ({ a, text }: { a: Id; text: string }) => (
  <div dir="auto" className={'bubble ' + (a === -1 ? 'mine' : '')}>
    <MentionText text={text} />
  </div>
);

export function PostPage() {
  useWorldVersion();
  const id = Number(useParams().id),
    s = world();
  const p = s.posts.find((x) => x.id === id);
  const pending = useStore((state) => state.pendingReply);
  const busy = useStore((state) => state.busy);
  const waiting = pending?.world === s && pending.id === id;
  const [text, setText] = useState('');
  const field = useRef<HTMLFormElement>(null);
  useEffect(() => {
    onReplyTo((a) => {
      setText('@' + handleOf(a) + ' ');
      const input = field.current?.querySelector('input');
      input?.focus();
      input?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    return () => onReplyTo(null);
  }, []);
  return (
    <>
      <PostCard p={p} open />
      {waiting && (
        <div className="reply-pending">
          <Bubble a={-1} text={pending.text} />
          <Typing name={pending.typing} />
        </div>
      )}
      {p && (
        <form
          className="send"
          id="reply"
          ref={field}
          onSubmit={(e) => {
            e.preventDefault();
            const x = text.trim();
            if (!x) return say('Enter some text first');
            if (busy || waiting) return say('Waiting for a reply…');
            setText('');
            void replyToPost(id, x);
          }}
        >
          <MentionField
            required
            maxLength={400}
            value={text}
            onChange={setText}
            placeholder={t('Write a reply')}
            aria-label={t('Write a reply')}
          />
          <button className="primary" aria-label={t('Send')} disabled={busy || waiting}>
            <Icon n="send" />
          </button>
        </form>
      )}
    </>
  );
}

const profileTabs = new Map<string, number>();
/** Anyone's profile: the player (/profile), a person in the world (/u/:id) or a star not yet in it (/star/:i). */
export function Profile({ mode }: { mode: 'me' | 'person' | 'star' }) {
  useWorldVersion();
  const params = useParams(),
    go = useNavigate(),
    s = world();
  const k = Number(params.i);
  const entry = mode === 'star' ? celebs[k] : undefined;
  const a: Id = mode === 'me' ? -1 : mode === 'person' ? Number(params.id) : -2;
  const key = mode + ':' + (params.id || params.i || '');
  const [tab, setTab] = useState(profileTabs.get(key) || 0);
  useEffect(() => void profileTabs.set(key, tab), [key, tab]);
  if (mode === 'star' && !entry) return <p className="empty">This profile is unavailable.</p>;
  if (mode === 'person' && !who(s, a)) return <p className="empty">This profile is unavailable.</p>;
  if (entry) {
    const existing = catalogPerson(entry);
    if (existing >= 0) return <Navigate to={'/u/' + existing} replace />;
  }
  const player = a === -1,
    active = !entry,
    c = entry || starOf(a);
  const n = entry ? entry[0] : nameOf(a),
    user = entry ? accountSlug(entry[0]) : handleOf(a);
  const bio = entry ? entry[1] : player ? s.me.bio || '' : who(s, a)[1];
  const posts = active ? s.posts.filter((p) => p.a === a || (player && p.shared)) : [];
  const originalPosts = posts.filter((p) => p.a === a).length;
  const isVerified = player && verifiedPlayer(s);
  const replies = active ? s.posts.filter((p) => p.replies.some(([id]) => id === a)) : [];
  const category = c ? groups[c[2]] : player ? '' : bio.split(' · ')[0];
  const file = c && commonsOn() ? c[4] : active && !player && a < 1000 ? npcFile(a) : '';
  const cover =
    c && commonsOn()
      ? active
        ? photoOf(a).src
        : catalogPhoto(c)
      : (active && safePhoto(s.covers[a])) || catalogCover(c);
  const upload = (cover_: boolean) => (
    <label className="option upload">
      {cover_ ? 'Change cover' : t('Upload a photo')}
      <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && crop(e.target.files[0], a, cover_)} />
    </label>
  );
  const restore = (which: 'pics' | 'covers') => {
    delete s[which][a];
    commit();
  };
  const tabs = player ? ['Posts', 'Replies', 'Media', 'Likes'] : ['Posts', 'Replies', 'Media'];
  return (
    <>
      <div className="profile">
        <div className="profile-cover" data-celebrity={c ? true : undefined}>
          {cover && <PhotoImage src={cover} />}
          <span>{category}</span>
        </div>
        <div className="profile-top">
          {active ? <Pic a={a} w={94} /> : <Ava n={entry![0]} src={catalogPhoto(entry)} w={94} />}
          <div className="profile-actions">
            {entry ? (
              <>
                <button
                  type="button"
                  className="follow"
                  onClick={() => go('/u/' + followStar(entry), { replace: true })}
                >
                  {t('Follow')}
                </button>
                <button type="button" className="secondary" onClick={() => go('/messages/' + bringStar(entry))}>
                  {t('Message')}
                </button>
              </>
            ) : player ? (
              <button type="button" className="secondary" onClick={settings}>
                {t('Settings')}
              </button>
            ) : (
              <>
                <FollowButton a={a} />
                {!s.blocked.includes(a) && (
                  <button type="button" className="secondary" onClick={() => go('/messages/' + a)}>
                    {t('Message')}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        <h2>
          {n}
          {(c || isVerified) && <Badge />}
        </h2>
        <small dir="ltr">@{user}</small>
        <p className="profile-bio" dir="auto">
          {bio}
        </p>
        <div className="profile-counts">
          <span>
            <b>{entry ? num(entry[3]) : player ? <Count n={s.followers} /> : num(fans(s, a))}</b> {t('followers')}
          </span>
          {player && (
            <span>
              <b>{s.following.length}</b> {t('Following').toLowerCase()}
            </span>
          )}
          <span>
            <b>{originalPosts.toLocaleString()}</b> {t(originalPosts === 1 ? 'post' : 'posts')}
          </span>
        </div>
        {player && !isVerified && (
          <small className="verification-hint">
            {t('Earn blue verification at')} {verificationFollowers.toLocaleString()} {t('followers')}
          </small>
        )}
        {c?.[0] === 'Cristiano Ronaldo' && (commonsOn() || prefs().photos === 'on') ? (
          <small>
            Photos by Anna Nessi ·{' '}
            <a href={credit('Cristiano Ronaldo 2018.jpg')} target="_blank" rel="noopener">
              Portrait
            </a>{' '}
            ·{' '}
            <a href={credit('Rui Patrício & Cristiano Ronaldo.jpg')} target="_blank" rel="noopener">
              Cover
            </a>{' '}
            ·{' '}
            <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">
              CC BY-SA 3.0
            </a>
          </small>
        ) : (
          file && (
            <small>
              <a href={credit(file)} target="_blank" rel="noopener">
                Photo: Wikimedia Commons
              </a>
            </small>
          )
        )}
        <small className="simulation-note">{t('Fictional simulation')}</small>
        {active && (
          <details>
            <summary>{player ? 'Edit photo' : 'Account details'}</summary>
            {!c && (
              <>
                {upload(false)}
                {upload(true)}
                {s.pics[a] && (
                  <button type="button" className="option" onClick={() => restore('pics')}>
                    Restore default picture
                  </button>
                )}
                {s.covers[a] && (
                  <button type="button" className="option" onClick={() => restore('covers')}>
                    Restore default cover
                  </button>
                )}
                {player && (
                  <button type="button" className="option" onClick={editProfile}>
                    Edit profile
                  </button>
                )}
              </>
            )}
            {!player && a < 1000 && <Details a={a} n={n} />}
          </details>
        )}
      </div>
      <div className="tabs">
        {tabs.map((label, i) => (
          <button type="button" key={label} className={tab === i ? 'active' : ''} onClick={() => setTab(i)}>
            {t(label)}
          </button>
        ))}
      </div>
      {entry && tab === 0 ? (
        <section className="preview-post">
          <strong>{n}</strong>
          <small>Sample post</small>
          <p dir="auto">{entry[5]}</p>
        </section>
      ) : (
        <Feed
          posts={[posts, replies, posts.filter((p) => safePhoto(p.img)), s.posts.filter((p) => p.liked)][tab] || []}
        />
      )}
    </>
  );
}
function Details({ a, n }: { a: Id; n: string }) {
  const s = world();
  return (
    <>
      <label htmlFor="chem">{t('Your chemistry')}</label>
      <select
        id="chem"
        value={s.chem?.[a] || ''}
        onChange={(e) => {
          if (e.target.value) s.chem[a] = e.target.value;
          else delete s.chem[a];
          commit();
          say(e.target.value ? nameOf(a) + ' · ' + e.target.value : 'Chemistry cleared');
        }}
      >
        <option value="">None</option>
        {Object.keys(chemistry).map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      <p>
        {s.blocked.includes(a) ? 'Blocked you · ' : ''}Trust {s.trust[a]} / 100
        {s.why[a] && (
          <>
            {' · '}
            <Signed v={s.why[a][0]} /> {s.why[a][1]}
          </>
        )}
      </p>
      {s.facts[a]?.length > 0 && (
        <>
          <h3>What {n.split(' ')[0]} remembers</h3>
          {s.facts[a].map((f, i) => (
            <small key={i}>{f}</small>
          ))}
        </>
      )}
    </>
  );
}

export function Progress() {
  useWorldVersion();
  const s = world();
  const known = [...new Set([...Object.keys(s.chat), ...Object.keys(s.why)].map(Number))].sort(
    (a, b) => s.trust[b] - s.trust[a],
  );
  return (
    <>
      <div className="pad progress">
        <section className="goal-card">
          <small className="eyebrow">{t('Main goal')}</small>
          <h2>{s.goal || dubaiGoal}</h2>
          <p className="meter">
            <span>{t('Goal')}</span>
            <b>{goalPct(s)}%</b>
          </p>
          <Bar n={goalPct(s)} label={t('Goal')} />
          <p className="meter">
            <span>
              {t('Level')} {level(s)}
            </span>
            <b>{s.xp % 100} / 100 XP</b>
          </p>
          <Bar n={s.xp % 100} label={t('Level')} />
        </section>
        <h3>{t('Side quests')}</h3>
        {s.quests.map(([q, x]) => (
          <p className="quest" key={q}>
            {q} <b>+{x} XP</b>
          </p>
        ))}
        <h3>{t('Skills')}</h3>
        {stats.map((k) => (
          <div key={k}>
            <p className="stat">
              <span>{t(k)}</span>
              <b>{s.stats[k]}%</b>
            </p>
            <Bar n={s.stats[k]} label={t(k)} />
          </div>
        ))}
        <h3>
          {t('Milestones')} ({milestones.filter(([m]) => s.miles.includes(m)).length}/{milestones.length})
        </h3>
        {milestones.map(([m, , x]) => (
          <p className={'quest' + (s.miles.includes(m) ? ' got' : '')} key={m}>
            <span>
              {s.miles.includes(m) ? '✓ ' : ''}
              {m}
              {m === verificationMilestone && !verifiedPlayer(s) && (
                <small>
                  {s.followers.toLocaleString()} / {verificationFollowers.toLocaleString()} {t('followers')}
                </small>
              )}
            </span>
            <b>+{x} XP</b>
          </p>
        ))}
        <h3>
          {t('Relationships')} ({known.length})
        </h3>
      </div>
      {known.map((a) => (
        <Row
          key={a}
          a={a}
          text={s.why[a]?.[1] || castOf(s)[a]?.[1] || ''}
          extra={
            <span className="trust">
              {s.trust[a]}%{s.why[a] && <> {<Signed v={s.why[a][0]} />}</>}
            </span>
          }
        />
      ))}
    </>
  );
}

/** Ready-made worlds, or your own with the stars you pick. Used when joining and on the Worlds page. */
export function Chooser({ me }: { me: Me }) {
  const aiOn = useStore((x) => x.aiOn);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [setting, setSetting] = useState('');
  const [goal, setGoal] = useState('');
  const face4 = (gs: Group[]) =>
    celebs
      .filter((c) => gs.includes(c[2]))
      .slice(0, 4)
      .map((c) => <Ava key={c[0]} n={c[0]} src={catalogPhoto(c)} w={34} />);
  const shown = celebs
    .map((c, k) => [c, k] as const)
    .filter(([c]) => matches(q, c[0], c[1], groups[c[2]], accountSlug(c[0])));
  return (
    <>
      <div className="worldgrid">
        {presets.map(([n, set, g, , gs], k) => (
          <button type="button" className="worldcard" key={n} onClick={() => enter(preset(me, k))}>
            <span className="stack">{face4(gs)}</span>
            <b>{n}</b>
            <small>{set}</small>
            <small className="goal">Goal · {g}</small>
          </button>
        ))}
      </div>
      <form
        id="own"
        className="pad"
        onSubmit={(e) => {
          e.preventDefault();
          void makeWorld(
            me,
            setting.trim(),
            goal.trim() || 'Become famous',
            [...picked].map((k) => celebs[k]),
          );
        }}
      >
        <h3>{t('Make my own')}</h3>
        <label htmlFor="setting">{t('World setting')}</label>
        <textarea
          id="setting"
          maxLength={1600}
          dir="auto"
          placeholder="Where and when it happens, who is in it, what is going on, and who you are there"
          value={setting}
          onChange={(e) => setSetting(e.target.value)}
        />
        <label htmlFor="goal">{t('Main goal')}</label>
        <input
          id="goal"
          maxLength={140}
          dir="auto"
          placeholder="e.g. Become the biggest artist in London"
          autoComplete="off"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        />
        <label htmlFor="starq">{t('Who is in your world')}</label>
        <input
          id="starq"
          placeholder="Search 100+ stars"
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="star-picker" id="starlist">
          {shown.length ? (
            shown.map(([c, k]) => (
              <label className="star-pick" key={k}>
                <Ava n={c[0]} src={catalogPhoto(c)} w={48} />
                <span className="grow">
                  <b>{c[0]}</b>
                  <small>{groups[c[2]]}</small>
                </span>
                <input
                  type="checkbox"
                  value={k}
                  checked={picked.has(k)}
                  onChange={(e) =>
                    setPicked((p) => (e.target.checked ? new Set(p).add(k) : new Set([...p].filter((x) => x !== k))))
                  }
                />
              </label>
            ))
          ) : (
            <p className="empty">No celebrities found.</p>
          )}
        </div>
        <small id="star-count" aria-live="polite">
          {picked.size} selected
        </small>
        <button className="primary full">{t('Create my world')}</button>
        <small>
          {aiOn
            ? 'Claude builds the rest of the cast around your setting (about a minute).'
            : 'Offline: your stars plus a best friend, a rival and a news page. Run npm run dev for Claude-built worlds.'}
        </small>
      </form>
    </>
  );
}

export function Worlds() {
  useWorldVersion();
  const s = world(),
    others = useStore((x) => x.others);
  const [armed, setArmed] = useState(-1);
  return (
    <>
      <div className="pad">
        <small>{t('NOW PLAYING')}</small>
        <h2>{s.name || 'Dubai After Hours (old save)'}</h2>
        <p>
          Day {today(s)} · {s.followers.toLocaleString()} {t('followers')}
        </p>
        {others.map((d, k) =>
          d.s ? (
            <div className="saved" key={k}>
              <button
                type="button"
                className="option"
                onClick={() => (switchTo(k), nav('/'), say(world().name || 'Dubai After Hours (old save)'))}
              >
                <span className="grow">
                  <b>{d.s.name || 'Dubai After Hours'}</b>
                  <small>
                    Day {today(d.s)} · {d.s.followers.toLocaleString()} {t('followers')}
                  </small>
                </span>
                <Icon n="arrow" w={17} />
              </button>
              <button
                type="button"
                className="danger"
                aria-label={'Delete ' + (d.s.name || 'Dubai After Hours')}
                title={'Delete ' + (d.s.name || 'Dubai After Hours')}
                onClick={() => {
                  if (armed !== k) return setArmed(k);
                  setArmed(-1);
                  removeWorld(k);
                  say('World deleted');
                }}
              >
                {t(armed === k ? 'Tap again to delete' : 'Delete')}
              </button>
            </div>
          ) : null,
        )}
        <h3>{t('New world')}</h3>
      </div>
      <Chooser me={s.me} />
    </>
  );
}

/** The first screens: create a persona, then choose a world. */
export function Welcome() {
  const [me, setMe] = useState<Me | null>(null);
  const [v, setV] = useState({ name: '', handle: '', bio: '', edited: false });
  if (me)
    return (
      <div className="pick-world">
        <Logo />
        <h2>{t('Choose your world')}</h2>
        <p>Hi {me.name}. Pick a ready-made world or make your own.</p>
        <Chooser me={me} />
      </div>
    );
  const mosaic = commonsOn() ? celebs.filter((_, k) => k % 9 === 0).map((c) => c[4]) : [];
  return (
    <div className="welcome">
      <section className="cover">
        {mosaic.length > 0 && (
          <div className="mosaic" aria-hidden="true">
            {mosaic.slice(0, 8).map((f) => (
              <img key={f} src={commons(f)} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />
            ))}
          </div>
        )}
        <Logo />
        <div>
          <h1>
            Live another
            <br />
            life.
          </h1>
          <p>
            Post, DM and make choices while 100+ stars, rivals and news pages react, remember and change their minds
            about you.
          </p>
        </div>
      </section>
      <section className="entry">
        <form
          id="join"
          onSubmit={(e) => {
            e.preventDefault();
            if (!v.name.trim()) return say('Enter some text first');
            setMe({ name: v.name.trim(), handle: v.handle, bio: v.bio || 'New here' });
            window.scrollTo(0, 0);
          }}
        >
          <div className="eyebrow">ALTER &nbsp; / &nbsp; LIVE ANOTHER LIFE</div>
          <h2>{t('Create your persona')}</h2>
          <p>Then choose the world you enter.</p>
          <label htmlFor="name">{t('Display name')}</label>
          <input
            id="name"
            maxLength={28}
            placeholder="Your name"
            required
            autoComplete="off"
            dir="auto"
            value={v.name}
            onChange={(e) =>
              setV({
                ...v,
                name: e.target.value,
                handle: v.edited
                  ? v.handle
                  : e.target.value
                      .toLowerCase()
                      .trim()
                      .replace(/\s+/g, '.')
                      .replace(/[^a-z0-9_.]/g, '')
                      .slice(0, 22),
              })
            }
          />
          <label htmlFor="handle">{t('Username')}</label>
          <input
            id="handle"
            maxLength={22}
            pattern="[A-Za-z0-9_.]{1,22}"
            placeholder="your.handle"
            required
            autoComplete="off"
            value={v.handle}
            onChange={(e) => setV({ ...v, handle: e.target.value, edited: true })}
          />
          <label htmlFor="bio">{t('Bio')}</label>
          <input
            id="bio"
            maxLength={110}
            placeholder="Who you are, in a line"
            dir="auto"
            value={v.bio}
            onChange={(e) => setV({ ...v, bio: e.target.value })}
          />
          <button className="primary full">
            {t('Continue')} <Icon n="arrow" />
          </button>
          <small className="center">Your persona and worlds are saved in this browser.</small>
        </form>
      </section>
    </div>
  );
}
