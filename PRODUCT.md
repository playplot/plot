# ALTER
A social-network life simulator: you post, DM and make choices on an X-style feed, and a world of characters (real public figures or made-up people) reacts, remembers and changes its mind about you. It runs offline with scripted replies, and with Claude through the local server.

After creating a persona you choose a world: six ready-made ones built from 108 real stars (pop, Hollywood, sports, K-pop, tech, Arab stars), the Dubai start, or your own from a description, a goal and stars you pick. The Meridian dinner was removed on 2026-12-07.

# What Status does (researched 2026-12-07)
Sources: the App Store page (4.6 stars, 211K ratings) and four YouTube videos with transcripts: a full play-through ("I Argued With AI Celebrities…", steyeuh), a beginner tutorial (Nick), a Status vs SocialAI comparison (egboj20) and a deep dive on the company and its problems (The Drama House), plus the screenshots the user sent.

- Become anyone: pick a famous persona or create your own; name, handle, bio; the app "crafts your scenario".
- Fandoms: hundreds of worlds (a band, an anime, a country); players can create and publish their own.
- Followers: you choose your first follower; famous characters follow you, reply, DM and post with you.
- Custom characters: name, photo, gender, follower count and a description they always act by; public or private.
- Quests: a first quest, side quests, and AI-typed post suggestions for them; XP and levels.
- Skills: Clout crafting, Networking ninja, Scandalous sass; stats like Humor and Aura that change after posts.
- Milestones that unlock things ("New character unlocked"); a Level tab with tasks such as "Get your first 10 followers".
- Situations: pop-up dilemmas ("A producer wants to meet in person. What is your next step?") with suggested answers, your own answer, re-roll.
- Outcome sheet: action, outcome, score changes and relationship changes with reasons.
- Feed: news and gossip pages (GMZ, Fame Drop), fan accounts, celebrities replying to each other with @mentions, view counts, "Yesterday" dividers.
- Schedule tab: plan a day, choose who is coming, describe it; it plays out on that day.
- Characters can dislike you enough to block you, and even block others.
- Stories with close friends.

What players complain about: energy and paywalls (about 5 free actions, 24 h waits, ads for actions, a subscription), "wait 15 minutes" server traffic, bugs, and the AI forgetting long histories.

# ALTER against Status
Already in ALTER: persona creation, built-in and custom worlds (fandoms), any person added with a chemistry and a photo, quests, XP, levels, an outcome sheet with reasons, situations with three answers, your own answer and re-roll, news, gossip and fan accounts, replies between characters, DMs that remember, characters messaging first, grouped notifications, stories, rewind and branches, no energy and no paywall.

Gaps, in build order (Milestone 7, all built 2026-12-07, see PROGRESS.md):
1. Skills and stats: Clout, Networking and Sass skills that rise with XP and how you post, plus Humor and Aura scores shown in the outcome sheet and on Progress.
2. Milestones: follower and level tasks ("Reach 10,000 followers") that unlock rewards.
3. Post suggestions: a button in the composer that writes a post for a side quest in your voice.
4. Schedule: plan something for a later day with chosen people; when the day comes it happens as an event.
5. Blocking: a character whose trust falls very low blocks you (no DMs or replies) until trust recovers.
6. Long-term memory: each character keeps short notes about you that Claude updates, so history survives beyond the last 30 messages.
7. Feed polish: view counts, day dividers ("Yesterday"), follower counts for characters.

Not copied on purpose: energy, gems, ads, subscriptions and waiting rooms. Publishing worlds to other players needs an online server (see ROADMAP.md). No pictures are drawn or generated. Stars use free-licence photos from Wikimedia Commons with credit; anything else is a photo the player uploads.

# Done means
Every gap above works offline with scripted rules and with Claude, older saves load, npm test and npm run build pass, it is checked live at 375 px, and TESTING.md and PROGRESS.md record the results.
