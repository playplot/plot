# Architecture

npm workspaces, strict TypeScript everywhere.

```
packages/core   the game, no DOM: engine.ts (cast, posts, reach and heat, trust, clock, quests, milestones, plans,
                mentions), catalog.ts (108 stars, presets, star photos), data.ts, save.ts, api.ts
apps/server     Hono on Node: one POST /api/<route> per Claude feature, prompts in ai.ts, the key in .env
apps/web        React 19 + Vite + Motion: the page, plus the offline single file
```

**State.** A world is one `State` object (types.ts). The engine changes it in place; the page's Zustand store (`store.ts`) holds it and `commit()` saves it and bumps a version so components redraw (`useWorldVersion`). Ids: -1 the player, 0..n the cast then added people (`s.extra`), 1000+ outside accounts (`s.crowd`).

**Saves.** localStorage keys `alter.afterhours.1` (`{version, s, undo}`), `alter.worlds` (other worlds), `alter.theme`, `alter.photos`, `alter.lang`, `alter.nav`. Every load goes through `migrateSlot` (zod check + `upgrade`); a save that cannot be read is parked under `alter.unreadable.<time>`, never overwritten. `SaveStore` is the seam for cloud saves later.

**Claude.** `packages/core/src/api.ts` is the contract: a zod schema per route (checked on the server: 400 bad, 413 too big, 502 when Claude fails) and the response types. The page builds requests with `worldPayload` and `relevant` (at most 12 people) and calls them through `apps/web/src/api.ts`, which returns null on any failure so each action falls back to the scripted engine. The server cleans every answer (`clean`, `pick`): only known people, trimmed text, clamped numbers.

**Page.** `main.tsx` (shell, routes, error boundary), `pages.tsx` (Home, welcome and shared pieces), `screens.tsx` (the other screens, loaded on first visit), `sheets.tsx` (everything in the one `<dialog>`), `Post.tsx`, `actions.ts` (what the player can do, Claude or scripted), `photos.ts` (uploads, four bundled star photos, Wikimedia Commons files when photos are on and the page is served; never AI art), `i18n.ts` (Arabic for every interface string; `tv()` fills {placeholders}). Styles support right-to-left. Real URLs when served, hash URLs in the offline file. Styles are the original `styles.css` with CSS variables for both themes.

**Builds.** `vite build` → `apps/web/dist` (installable, service worker never caches /api). `vite build --mode offline` → `apps/web/dist/ALTER.html`, one file with no network and Claude off. `npm start` serves the API plus `dist` on one port.
