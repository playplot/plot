# ALTER · Dubai After Hours

Open ALTER.html in Chrome. The entire game runs offline. The same file in the same browser profile uses the same save when browser storage is available. Moving the file, private browsing or clearing site data may separate or remove saves. Use fictional details. This is a single-player game and its saves are plain browser data.

Create a founder, post “Fake friends only come back after success”, then open Messages and chat with Omar. Try “Secret: our investor is leaving” and “What do you remember?”. Ask Zaid the same question. Open Meridian rooftop, bring Omar, advance one day and rewind via the clock. Try declining instead.

## Development

With Node 22 or newer, run npm run build to generate dist/ALTER.html. The standalone file needs no dependencies. npm run dev serves the build at http://127.0.0.1:4317 on your own machine. Restart after edits. Run npm test to exercise the game and interface handlers. npm run browser creates dist/check.html for Chrome checks. Local browser saves are separate from hosted saves.

## Claude replies (optional)

Run npm install, copy .env.example to .env and set ANTHROPIC_API_KEY, then npm run dev and open http://127.0.0.1:4317. Direct messages, reactions to your posts, a friend's check-in, and what the cast posts while time passes are then written by Claude (claude-sonnet-5-5 by default, ALTER_MODEL to change it, e.g. claude-haiku-5-5 for cheaper and faster). The key stays in the local server and never reaches the page. Each character only sees its own chat with you plus public posts. If the key is missing or a request fails, the scripted replies are used and the rail shows "Local simulation". Open Worlds to create a new world from your own description and goal; Claude builds its cast, and you can switch between worlds at any time. Start an event for sudden drama and choose how to respond; characters may also message you first when time passes. Add anyone to your world from Explore with a chemistry (friend, crush, rival...), and upload a photo for any profile; photos stay in your browser. Tap a side quest in the composer for a suggested post, plan days with friends from the timeline menu, and watch your skills and milestones on Progress. Push someone too far and they block you. Every message, reply, post, event, time advance and new world is one paid API call.

See TESTING.md and ROADMAP.md for limitations and future work.
