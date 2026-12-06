# Milestone 1 · offline playtest
Implemented onboarding, six portrait choices, 24 cast members, 50 seed posts, 100 replies, 10 story cards, 6 chats, profile search, follows, bookmarks, replies, likes, reposts, notifications, direct memory recall, a three-way dinner, time advancement, rewind and branch switching. Light and dark themes are included. One persona and one saved alternate timeline are supported. Stories are static. Character responses are scripted in the standalone file.

# Milestone 2 · Claude replies
With npm run dev and ANTHROPIC_API_KEY in .env, direct messages and reactions to the player's posts come from Claude through ai.js. Post replies on other people's posts, the dinner, stories and time-advance posts are still scripted. A failed or missing key falls back to the scripted replies. Verified live with claude-sonnet-5-5 on 2026-12-06 (see TESTING.md). Next: playtest conversation quality and cost, then move post replies and time-advance activity to Claude.
