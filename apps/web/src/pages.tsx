// Home, the welcome flow and the pieces other screens share. The rest live in screens.tsx.
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, m } from 'motion/react';
import { castOf, celebs, freeform, groups, presets, preset, accountSlug, regions, regionOf, type Celeb, type Group, type Me, type Region } from '@alter/core';
import { Feed } from './Post';
import { Logo, Ava, Icon, Pic, Row, nameOf, Person, easeOut, motionTime } from './ui';
import { catalogPhoto, commons, storyPeople, commonsOn } from './photos';
import { enter, makeWorld, startEvent } from './actions';
import { compose, showStory, trend } from './sheets';
import { useWorldVersion, prefs, say, useStore, world } from './store';
import { t, tv } from './i18n';

export const matches = (q: string, ...terms: string[]) =>
  q
    .trim()
    .replace(/^@/, '')
    .toLowerCase()
    .split(/\s+/)
    .every((word) => terms.join(' ').toLowerCase().includes(word));
export const catalogPerson = (c: Celeb) =>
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
          <m.button
            type="button"
            id="newpill"
            className="newpill"
            aria-label={t('Show new posts')}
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
            <Icon n="arrow" w={14} /> {newPosts} {t('new posts')}
          </m.button>
        )}
      </AnimatePresence>
      {people.length > 0 && (
        <div className="story-tray">
          <button
            type="button"
            aria-label={t('Previous stories')}
            title={t('Previous stories')}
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
                aria-label={tv('View story by {name}', { name: nameOf(a) })}
                title={tv('View story by {name}', { name: nameOf(a) })}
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
            aria-label={t('More stories')}
            title={t('More stories')}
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
        <button type="button" aria-label={t('Write a post')} title={t('Write a post')} onClick={compose}>
          <Icon n="edit" w={19} />
        </button>
      </div>
      <div className="tabs slide" style={{ '--i': tab, '--n': 3 } as CSSProperties}>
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
            <bdi>{tag}</bdi>
          </button>
        ))}
    </>
  );
}

/** A row of country and region chips; tapping the chosen one again clears it. */
export function RegionChips({ region, setRegion }: { region: string; setRegion: (r: string) => void }) {
  return (
    <div className="filters regions" aria-label={t('Regions')}>
      {(Object.entries(regions) as [Region, string][]).map(([r, label]) => (
        <button type="button" key={r} className={r === region ? 'chosen' : ''} onClick={() => setRegion(r === region ? '' : r)}>
          {t(label)}
        </button>
      ))}
    </div>
  );
}

/** Ready-made worlds, or your own with the stars you pick. Used when joining and on the Worlds page. */
export function Chooser({ me }: { me: Me }) {
  const aiOn = useStore((x) => x.aiOn);
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('');
  const [region, setRegion] = useState('');
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [setting, setSetting] = useState('');
  const [goal, setGoal] = useState('');
  // Round-robin over the groups, so a mixed world (Freeform) shows one face from each.
  const face4 = (gs: Group[]) => {
    const lists = gs.map((g) => celebs.filter((c) => c[2] === g));
    return [0, 1, 2, 3]
      .flatMap((i) => lists.map((l) => l[i]))
      .filter(Boolean)
      .slice(0, 4)
      .map((c) => <Ava key={c[0]} n={c[0]} src={catalogPhoto(c)} w={34} />);
  };
  const shown = celebs
    .map((c, k) => [c, k] as const)
    .filter(
      ([c, k]) =>
        picked.has(k) ||
        ((!group || c[2] === group) &&
          (!region || regionOf(c) === region) &&
          matches(q, c[0], c[1], groups[c[2]], regions[regionOf(c)], accountSlug(c[0]))),
    )
    .filter(([, k], i) => i < (q || group || region ? 300 : 60) || picked.has(k));
  return (
    <>
      <div className="worldgrid">
        <button type="button" className="worldcard free" onClick={() => enter(freeform(me))}>
          <span className="stack">{face4(['pop', 'sport', 'film', 'leaders'])}</span>
          <b>{t('Freeform')}</b>
          <small>{t('Every star is out there. Nobody knows you yet: follow who you want, and they start at 0%.')}</small>
          <small className="goal">
            {t('Goal')} · {t('Build your own circle')}
          </small>
        </button>
        {presets.map(([n, set, g, , gs], k) => (
          <button type="button" className="worldcard" key={n} onClick={() => enter(preset(me, k))}>
            <span className="stack">{face4(gs)}</span>
            <b>{t(n)}</b>
            <small>{t(set)}</small>
            <small className="goal">
              {t('Goal')} · {t(g)}
            </small>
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
          placeholder={t('Where and when it happens, who is in it, what is going on, and who you are there')}
          value={setting}
          onChange={(e) => setSetting(e.target.value)}
        />
        <label htmlFor="goal">{t('Main goal')}</label>
        <input
          id="goal"
          maxLength={140}
          dir="auto"
          placeholder={t('e.g. Become the biggest artist in London')}
          autoComplete="off"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        />
        <label htmlFor="starq">{t('Who is in your world')}</label>
        <input
          id="starq"
          placeholder={t('Search 1,000+ stars')}
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="filters">
          {Object.entries(groups).map(([g, label]) => (
            <button type="button" key={g} className={g === group ? 'chosen' : ''} onClick={() => setGroup(g === group ? '' : g)}>
              {t(label)}
            </button>
          ))}
        </div>
        <RegionChips region={region} setRegion={setRegion} />
        <div className="star-picker" id="starlist">
          {shown.length ? (
            shown.map(([c, k]) => (
              <label className="star-pick" key={k}>
                <Ava n={c[0]} src={catalogPhoto(c)} w={48} />
                <span className="grow">
                  <b>{c[0]}</b>
                  <small>{t(groups[c[2]])}</small>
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
            <p className="empty">{t('No celebrities found.')}</p>
          )}
        </div>
        <small id="star-count" aria-live="polite">
          {picked.size} {t('selected')}
        </small>
        <button className="primary full">{t('Create my world')}</button>
        <small>
          {t(
            aiOn
              ? 'Claude builds the rest of the cast around your setting (about a minute).'
              : 'Offline: your stars plus a best friend, a rival and a news page. Run npm run dev for Claude-built worlds.',
          )}
        </small>
      </form>
    </>
  );
}

/** The first screens: create a persona, then choose a world. */
export function Welcome() {
  const [me, setMe] = useState<Me | null>(null);
  const [v, setV] = useState({ name: '', handle: '', bio: '' });
  if (me)
    return (
      <div className="pick-world">
        <Logo />
        <h2>{t('Choose your world')}</h2>
        <p>
          {t('Hi')} {me.name}. {t('Pick a ready-made world or make your own.')}
        </p>
        <Chooser me={me} />
      </div>
    );
  const mosaic = commonsOn() ? celebs.filter((c, k) => k % 9 === 0 && c[4]).map((c) => c[4]) : [];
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
            {t('Live another')}
            <br />
            {t('life.')}
          </h1>
          <p>
            {t(
              'Post, DM and make choices while 1,000+ stars, rivals and news pages react, remember and change their minds about you.',
            )}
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
          <div className="eyebrow">PLOT &nbsp; / &nbsp; LIVE ANOTHER LIFE</div>
          <h2>{t('Create your persona')}</h2>
          <p>{t('Then choose the world you enter.')}</p>
          <label htmlFor="name">{t('Display name')}</label>
          <input
            id="name"
            maxLength={28}
            placeholder={t('Your name')}
            required
            autoComplete="off"
            dir="auto"
            value={v.name}
            onChange={(e) => setV({ ...v, name: e.target.value })}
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
            onChange={(e) => setV({ ...v, handle: e.target.value })}
          />
          <label htmlFor="bio">{t('Bio')}</label>
          <input
            id="bio"
            maxLength={110}
            placeholder={t('Who you are, in a line')}
            dir="auto"
            value={v.bio}
            onChange={(e) => setV({ ...v, bio: e.target.value })}
          />
          <button className="primary full">
            {t('Continue')} <Icon n="arrow" />
          </button>
          <small className="center">{t('Your persona and worlds are saved in this browser.')}</small>
        </form>
      </section>
    </div>
  );
}
