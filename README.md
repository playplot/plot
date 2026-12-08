<p align="center">
  <img src="docs/plot-banner.jpg" alt="PLOT: Live another life. Free at playplot.github.io/plot">
</p>

<p align="center"><b>Live another life.</b> A free life simulator in a social feed: become a rising star, post, DM 1,000+ stars, start drama, and watch the world remember you.</p>

<p align="center">
  <a href="https://playplot.github.io/plot/"><b>▶ Play free in your browser</b></a> ·
  <a href="https://github.com/playplot/plot/releases/latest"><b>⬇ Download PLOT.html</b></a> ·
  <a href="#build-your-own-game-like-this">Build your own</a>
</p>

<p align="center">
  <img src="docs/plot-demo.gif" alt="Playing PLOT: make a persona, pick Pop Stars, post, see the outcome, and wake up to Day 2 with stars reacting" width="330">
</p>

---

## What is PLOT?

Make a persona, pick a world (Pop Stars, Hollywood, Football & Sports, K-pop, Tech & Creators, Arab Stars, or Freeform with every star and world leader out there), and live in a feed that reacts to you:

- **Post** and get an outcome: followers, XP, skills, and who changed their mind about you and why.
- **DM anyone.** People remember your secrets and promises and bring them up later.
- **Reply under posts and stories.** Stars and fans answer, argue and join in.
- **Start events.** Sudden drama with three ways to respond, or write your own.
- **Advance time.** The next day brings new posts about you, check-ins from friends, and stories.
- **Relationships drift.** Rivals can become "it's complicated", friends can turn on you, ignored friends notice.
- **Make your own world** from a description and a goal, with the stars you pick.

English by default, Arabic in Settings. Light and dark mode. Works on phones.

## Free, private, no catch

- **No account, no ads, no tracking.** Your saves stay in your own browser. Download or import them from Settings.
- **The free version never needs the internet.** Replies are written by the game itself.
- **Want AI replies?** Run PLOT on your own computer with your own Claude API key (below). The key stays on your computer and is only sent to Anthropic.

## Play

| How                                                                       | What you get                                                    |
| ------------------------------------------------------------------------- | --------------------------------------------------------------- |
| [Play in your browser](https://playplot.github.io/plot/)                 | The full game with built-in replies. Nothing to install.        |
| [Download `PLOT.html`](https://github.com/playplot/plot/releases/latest) | One file. Double-click it and play offline, forever.            |
| Run it with Claude (below)                                                | Every DM, reply, event and new world is written live by Claude. |

### With Claude replies

You need [Node.js 24](https://nodejs.org) and an [Anthropic API key](https://console.anthropic.com). Each message costs one small API call, paid from your own key.

```
git clone https://github.com/playplot/plot.git
cd plot
npm install
```

Copy `.env.example` to `.env`, open `.env` and put your key after `ANTHROPIC_API_KEY=`. Then run `npm run dev` and open http://127.0.0.1:4317. If Claude is unavailable, the game falls back to its built-in replies.

## Build your own game like this

PLOT is MIT-licensed: fork it, learn from it, and make your own world. Here is how it fits together:

- **`packages/core`**: the whole game in plain TypeScript, with no UI: the world state, posts, trust, XP, events, time, memory, and the built-in replies. It runs offline and is covered by tests (`npm test`).
- **`apps/web`**: the React feed (Vite). `npm run build` also makes `dist/PLOT.html`, a single offline file with everything inlined.
- **`apps/server`**: a small server that holds your API key and asks Claude for replies. It sends only the 10-12 people a moment needs, so cost stays flat in big worlds. Any failure falls back to the built-in replies, so the game always answers.
- **Stars**: `data/checked/*.json`, checked by `scripts/check-stars.mjs` (living people, freely licensed photos, no duplicates) and imported with `scripts/import-stars.mjs`.

Read [ARCHITECTURE.md](ARCHITECTURE.md) and [DECISIONS.md](DECISIONS.md) for the details, and [CONTRIBUTING.md](CONTRIBUTING.md) to send changes back.

To make your own game from it: change the worlds and cast in `packages/core`, swap the look in `apps/web/src/styles.css`, and **use your own name and logo**. The PLOT name and logo are not part of the MIT licence.

## Support PLOT

PLOT is free and stays free. If you enjoy it, you can support it on [GitHub Sponsors](https://github.com/sponsors/playplot) or [Ko-fi](https://ko-fi.com/playplot), star the repo, and share your best moments on TikTok.

## Credits and disclaimer

PLOT is a fan-made simulation. Real people appear under their own names, but everything they "say" in PLOT is written by the game or by AI, not by them. They are not part of PLOT and do not endorse it. PLOT is not affiliated with X, Status or any person in it.

- **Photos:** Wikimedia Commons, each under its own licence. Every file, author and licence is listed in [CREDITS.md](CREDITS.md).
- **Music:** the intro music was generated with Google Gemini.
- **Code:** [MIT](LICENSE).
