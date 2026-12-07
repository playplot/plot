# Contributing to PLOT

Thanks for helping. Bug reports, world ideas and pull requests are all welcome.

## Set up

Node 24, then:

```
npm install
npm run dev
```

`npm run dev` runs the game at http://127.0.0.1:4317. It only uses Claude if you put your own key in `.env` (copy `.env.example`); without one, the built-in replies are used.

## Before you open a pull request

Run all five checks. CI runs them too:

```
npm test
npm run typecheck
npm run lint
npm run build
npm run e2e
```

## Rules

- **The offline file must stay fully playable.** `apps/web/dist/PLOT.html` must work with no network and no key. Every Claude feature needs a built-in fallback.
- **Old saves must keep loading.** Don't rename the `alter.*` storage keys.
- **Never commit `.env` or any API key.**
- **Real people:** living public figures only, with a freely licensed Wikimedia Commons photo. Run `node scripts/check-stars.mjs` on new star files, and `node scripts/credits.mjs` to update CREDITS.md. Nothing sexual about real people, and no invented crimes presented as fact.
- **Keep changes small,** and add a test for any new game rule in `packages/core`.
