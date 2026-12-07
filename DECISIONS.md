# Decisions

**Stack (2026-12-07).** The first release was vanilla JavaScript because the package registry was unreachable. It is now TypeScript in npm workspaces: React 19 + Vite + Motion for the page, Hono on Node for the API, the game in a DOM-free `packages/core` shared by both (and by a native app later). Chosen so the project grows without another rebuild: accounts and cloud saves plug into `SaveStore` and Hono middleware; store apps wrap the same web build with Capacitor (Android builds on Windows; iOS builds on a rented macOS runner such as GitHub Actions or Codemagic).

**Same game, same saves.** The rebuild was a port, not a redesign: same look, same save keys, same Claude prompts word for word. The engine was checked against the old one on every preset before the old files were deleted.

**Mutable world, versioned redraw.** The engine changes the world in place (simple, and identical to the tested original), so the store bumps a version on `commit()` instead of copying state. React Compiler's immutability lint rules are off for that reason.

**Claude.** The official @anthropic-ai/sdk runs only on the server, so the key never reaches the page. Default model claude-sonnet-5-5 at low effort with server-side refusal fallback (not sent for Haiku). Every answer is validated and cleaned before use.

**Tests.** Vitest for the engine (including scripted outcomes) and the server (fake Claude, no paid calls); Playwright on the offline build for layout at 12 widths and a full day of play. Local runs use the Edge that ships with Windows.

**Monochrome (2026-12-07).** The blue-accent theme was replaced with X's black and white: the main button is the text color, and blue is kept only where it carries meaning (mentions, the verified badge). Muted text is #7a7f84 rather than X's #71767b, which falls under 4.5:1 on the raised dark surfaces. The tab underline is CSS, not Motion's `layoutId`, so Motion's layout features stay out of the bundle (only `domAnimation` loads, after first paint).

**English-only interface (2026-12-07).** The Arabic interface was dropped: only about 140 strings were translated, so Arabic mode was half English. Removed the language setting, `i18n.ts` and the right-to-left styles. Arabic game content stays: Arab stars, Claude answering in Arabic when the player writes it, and the "Write a post in Arabic" quest.

**Arabic restored (2026-12-07, same day).** Brought back because ALTER has Arab stars, this time complete: every visible string, label read aloud, toast, quest, milestone and ready-made world goes through `t()`, and an e2e test fails on any English interface word in Arabic. Saved world names stay English in the save and are translated when shown.
