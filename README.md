# ALTER

Live another life. Create a persona, choose a world (Pop Stars, Hollywood, Football & Sports, K-pop, Tech & Creators, Arab Stars) or make your own from 108 real stars, then post, DM, start events and plan days while the cast reacts, remembers and changes its mind about you. Use fictional details: it is a single-player game and saves are plain browser data.

## Play

- **Offline:** `npm install`, `npm run build`, then open `apps/web/dist/ALTER.html` in Chrome or Edge. One file, no network, scripted replies, letters instead of photos for most people.
- **With Claude replies:** copy `.env.example` to `.env`, set `ANTHROPIC_API_KEY` in it, run `npm run dev` and open http://127.0.0.1:4317. DMs, reactions, events, the next-day wave and new worlds are then written by Claude (`claude-sonnet-5-5` by default, `ALTER_MODEL` to change it). The key stays in the local server. Each call sends at most 12 people, so cost stays flat in big worlds. Any failure falls back to the scripted replies.
- **Hosted:** `npm run build && npm start` serves the app and the API on PORT (default 4317). The hosted page can be installed as an app.

Saves stay in the browser that made them (127.0.0.1 and localhost are separate). Download and import a save from Settings.

## Develop

Node 24. `npm run dev` (Vite on 4317 + API on 4318), `npm test` (Vitest), `npm run typecheck`, `npm run lint`, `npm run e2e` (Playwright on the offline build at 12 widths, uses Edge locally). CI runs all of them.

See ARCHITECTURE.md, DECISIONS.md, TESTING.md and ROADMAP.md.
