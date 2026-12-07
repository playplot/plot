# ALTER celebrity universe: two prompts

Use them in order:

- **Prompt 1** goes to a research AI (Gemini, ChatGPT). Run it once per region and category; each run returns 25 people.
- **Prompt 2** goes to the coding agent (Claude Code). It builds the system that loads those files: each star gets their own photos, story lines and voice.

Run Prompt 1 for one batch first. Check it. Then run Prompt 2 with that batch so the pipeline is proven before you collect more.

---

## Prompt 1: research one batch (one region × one category)

```
You are an entertainment researcher building data for ALTER, a fictional social-media life simulator in the style of X. Players follow real public figures, who post, reply and share stories inside the game. Everything they "say" in the game is clearly fictional and in character.

TASK
Return the top 25 real, living public figures for:
  REGION:   [REGION]
  CATEGORY: [CATEGORY]
Rank them by today's overall reach: social followers plus mainstream fame.

REGIONS (people belong where their career and fanbase are anchored; Canadians like Drake stay in Canada):
  mena, africa, usa, canada, latam, europe, greater_china, japan_korea, south_asia, sea_oceania
CATEGORIES:
  creators    individual creators from EVERY platform: Instagram, TikTok, X, YouTube, Twitch, Kick, Snapchat; also podcasters and educators (no companies, kids or compilation channels). Mix platforms: do not return only YouTubers.
  music       singers, rappers, DJs, band members
  sports      active or iconic athletes
  film_tv     actors, directors, comedians, TV hosts
  gaming      streamers, esports pros
  culture     designers, chefs, authors, artists
  leaders     current office-holders and public figures; set leader_type to one of:
                head_of_state   presidents, prime ministers, monarchs who head the state
                business        CEOs and founders of major companies
                royal_public    royals and other public figures known for public service

HARD RULES
1. Real, living people only. No brands, channels, groups-as-accounts, fictional characters, or anyone who has died.
2. Skip everyone in this list. They are already in the game:
   [EXISTING_NAMES]
   If a person fits two categories, use their main one only.
3. Never invent facts. If you are not sure of a value, write null. Never guess a handle or a photo file name.
4. Photos must be real, freely licensed files that exist on Wikimedia Commons. Give the exact file name, for example "Taylor Swift at the 2023 MTV Video Music Awards (3).png". Never suggest or describe AI-generated images. If you do not know an exact file, write null.
5. In-game lines (first_post, story_lines) are short, friendly, in character, and about the person's public work: training, shows, music, filming, travel, fans, food, everyday moments. They must NOT touch relationships, health, pregnancy, religion, politics, legal cases, money disputes, rumours, or other real people. Do not quote anything they really said. Write fresh lines in their style.
6. Leaders (category leaders) get only neutral, ceremonial lines: visits, national days, openings, sports results of their own country, thanks to staff, everyday work. NO policy positions, elections, wars or conflicts, other countries or leaders, endorsements, promises or anything that could read as a real statement. Only people who hold the role today and are alive.
7. Language: write first_post and story_lines in the language the person really posts in (Arab stars in Arabic, in their own dialect: Egyptian, Levantine, Gulf or Darija). Put an English translation of each line in the matching "_en" field so it can be reviewed.
8. Each person must sound like themselves. A footballer, a K-pop idol and a tech founder must not read the same. No two people may share a line.

OUTPUT: only valid JSON, no text before or after, matching exactly:
{
  "region": "[REGION]",
  "category": "[CATEGORY]",
  "stars": [
    {
      "rank": 1,
      "name": "English name as on Wikipedia",
      "native_name": "name in their own script, or null",
      "arabic_name": "name in Arabic script if one is in common use, or null",
      "country": "ISO country name",
      "language": "ISO code of the language they post in, e.g. ar, en, es, ko",
      "platforms": {
        "instagram": "real handle without @, or null",
        "tiktok": null, "x": null, "youtube": null, "twitch": null, "kick": null, "snapchat": null
      },
      "primary_platform": "the platform they are biggest on: instagram | tiktok | x | youtube | twitch | kick | snapchat",
      "leader_type": "head_of_state | business | royal_public, or null if not a leader",
      "bio": "under 45 characters, X style, e.g. 'Singer · Short n’ Sweet'",
      "followers": 12000000,
      "wikipedia_title": "exact English Wikipedia article title",
      "photo": "exact Wikimedia Commons file of their face (portrait), or null",
      "story_photo": "a DIFFERENT exact Commons file of them (stage, match, event), or null",
      "voice": "one line on how they write: tone, length, emoji or not, catchphrase habits",
      "vibe": "one line on their public persona",
      "first_post": "their first in-game post, under 140 characters, in their language",
      "first_post_en": "English translation, or the same text if already English",
      "story_lines": ["6 different story captions, each under 80 characters, in their language"],
      "story_lines_en": ["the 6 lines in English, same order"],
      "confidence": "high | medium | low"
    }
  ]
}

Before answering, check: 25 entries; nobody from the skip list; no duplicate names; story_lines has 6 lines per person and none repeat across people; every handle in platforms is real or null; leaders follow rule 6; every field is either known or null.
```

Fill in `[REGION]`, `[CATEGORY]` and `[EXISTING_NAMES]`. The current 108 names are:

> Taylor Swift, Beyoncé, Rihanna, Ariana Grande, Billie Eilish, Dua Lipa, Selena Gomez, Justin Bieber, Ed Sheeran, Harry Styles, The Weeknd, Lady Gaga, Katy Perry, Olivia Rodrigo, Sabrina Carpenter, Shawn Mendes, Camila Cabello, Miley Cyrus, Charli XCX, Bruno Mars, Drake, Kendrick Lamar, Travis Scott, Nicki Minaj, Cardi B, SZA, Doja Cat, Post Malone, Megan Thee Stallion, Bad Bunny, J. Cole, Lil Nas X, Snoop Dogg, Ice Spice, Zendaya, Tom Holland, Timothée Chalamet, Margot Robbie, Ryan Reynolds, Dwayne Johnson, Jennifer Lopez, Leonardo DiCaprio, Scarlett Johansson, Florence Pugh, Pedro Pascal, Sydney Sweeney, Keanu Reeves, Chris Hemsworth, Anya Taylor-Joy, Jenna Ortega, Austin Butler, Emma Stone, Cristiano Ronaldo, Lionel Messi, Kylian Mbappé, Erling Haaland, Neymar, Mohamed Salah, Jude Bellingham, Vinícius Júnior, Lamine Yamal, LeBron James, Stephen Curry, Serena Williams, Lewis Hamilton, Max Verstappen, Simone Biles, Usain Bolt, Novak Djokovic, Carlos Alcaraz, LISA, JENNIE, ROSÉ, JISOO, Jung Kook, Jimin, V, RM, Elon Musk, Mark Zuckerberg, Jeff Bezos, Bill Gates, Sam Altman, Jensen Huang, Tim Cook, Oprah Winfrey, Kim Kardashian, Kylie Jenner, MrBeast, Kai Cenat, IShowSpeed, Logan Paul, KSI, Addison Rae, Charli D'Amelio, Khaby Lame, Amr Diab, Nancy Ajram, Elissa, Haifa Wehbe, Assala, Mohamed Ramadan, Ahmed Helmy, Wegz, Riyad Mahrez, Achraf Hakimi, Ramy Youssef, Mohammed Assaf

Save each answer as `data/stars/<region>-<category>.json`. Add every new name to the skip list before the next run.

---

## Prompt 2: build it into ALTER (coding agent)

```
Act as a staff TypeScript engineer on ALTER (repo alter-ai, branch codex/alter-play-polish, PR #3). Read PRODUCT.md, ARCHITECTURE.md, PROGRESS.md and DECISIONS.md first.

INVARIANTS (do not break)
- Never wipe or overwrite a save. Old saves load unchanged.
- The 108 existing stars keep their exact order and index in `celebs` (packages/core/src/catalog.ts), so saves and /star/:i links never shift. New stars are appended after them.
- dist/ALTER.html stays one offline file that plays fully with no network. Offline uses letter avatars.
- Real photos come only from freely licensed Wikimedia Commons files. No AI images, ever.
- The interface stays fully in English and Arabic (Settings › Language, right to left). Every new label goes through t() with an Arabic entry; the e2e "Arabic shows no English interface text" test must keep passing. Native and Arabic names are data, shown under the English name.
- No API key in the page. Claude runs only through apps/server.
- Hosted first-load script stays at or under today's 196 KB gzip (191 KiB).

WHAT EXISTS TODAY (reuse it)
- Celeb tuple: [name, bio, group, followers, commonsFile, firstPost]. `starStory` maps name to a story photo file. `starArabic` maps the 11 Arab stars to their Arabic name and 6 Arabic lines; their posts, replies and stories are already Arabic. Groups: pop, hiphop, film, sport, kpop, tech, creators, arab. Presets in catalog.ts.
- apps/web/src/photos.ts:
  - catalogPhoto(): portrait.
  - starStoryPhoto(): story photo, else the portrait.
  - storyOf(): the star's latest posts, then their signature line. Nobody in the tray repeats a photo or line.
- packages/core/src/voices.ts: voiceDirection() gives reply style from name and bio.
- Screens load lazily from apps/web/src/screens.tsx; Motion loads after first paint.

BUILD
1. Data import. Write scripts/import-stars.ts. It reads data/stars/*.json (the research files), validates each one with zod, and rejects:
   - a duplicate of an existing name (case- and accent-insensitive);
   - an empty field that is required;
   - a line over its length limit;
   - a duplicate story line.
   It writes one generated module per region in packages/core/src/stars/<region>.ts. Print a short report: added, skipped, and why.
2. Schema (backward compatible). Keep the Celeb tuple as it is. Add an optional profile record keyed by name:
   { id slug, nativeName, arabicName, region, country, category, leaderType, language, platforms { instagram, tiktok, x, youtube, twitch, kick, snapchat }, primaryPlatform, specialty, vibe, voice, storyLines[6], storyPhoto }
   Fold `starArabic` into this record (language "ar", storyLines from it) and remove the old record once nothing reads it.
   Fill it in for the 108 existing stars too, with 6 story lines and a voice each, so every star has their own personality. Write those lines yourself, following the content rules below.
3. Stories and voice.
   - storyOf() uses the star's own storyLines (rotated by day, still never repeating in the tray) and their storyPhoto, else their portrait.
   - Scripted replies and posts use the star's `voice` when Claude is off.
   - A star whose language is not English posts, replies and writes stories in that language, offline and with Claude, the way `starArabic` works today.
   - The server passes `voice`, `vibe` and `language` into the Claude prompt, so live replies stay in character.
   - Leaders use the leader content rules below in scripted lines and in the Claude prompt.
   - The profile shows a small badge for each platform the star is on (text labels, no brand logos), with the primary one first.
4. Photo checker. Write scripts/check-star-photos.ts. It is rate-limited (1 request a second), uses a generic User-Agent, and calls the Wikimedia API (action=query&prop=imageinfo&iiprop=url|extmetadata).
   - For every photo and storyPhoto, confirm the file exists and has a free licence (CC BY, CC BY-SA, CC0, public domain).
   - Record author, licence and file page URL in packages/core/src/stars/credits.json.
   - Clear any file that fails, so the star falls back to their portrait or letter avatar.
   - The script never downloads images into the repo and never generates any.
5. Loading.
   - Each region is its own lazy chunk on the hosted build, loaded when the player opens that region in Explore or the world picker, or plays a world that uses it.
   - The 108 base stars stay in the main bundle.
   - Offline, vite-plugin-singlefile inlines every chunk. Confirm the file still has zero outside requests.
6. Worlds.
   - Add curated presets: Middle East Stars, Africa Rising, Latin Heat, Europe Now, K-Pop & J-Culture, South Asia Icons, Greater China, SEA & Oceania, Global Creators, Gaming & Esports, World Football, World Leaders, Business Titans. Each gets an Arabic name in i18n.ts.
   - The "Make my own" builder and Explore get Region and Category filters, plus search that matches English and native names.
   - Existing presets keep their index.
7. Credits. The profile page shows the photo credit (author and licence, linking to the Commons file page) when a real photo is shown.

CONTENT RULES for every line you write or import
- In character, light and about public work.
- No relationships, health, religion, politics, legal matters, rumours, or other real people.
- No real quotes.
- Each star's 6 lines are distinct from each other and from every other star's.
- Leaders: neutral and ceremonial only. No policy, elections, conflicts, other countries or leaders, endorsements or promises. Claude is told the same.

TESTS
- Engine:
  - the old saves fixture loads unchanged;
  - celebs[0..107] are identical to before;
  - every star has 6 unique story lines;
  - no duplicate names across regions.
- e2e:
  - open one lazy region in Explore, follow a star from it, see their story with their own line;
  - an Arabic-language star's story is in Arabic, and the Arabic sweep test still passes;
  - offline ALTER.html makes no network requests.
- Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` and `E2E_PORT=4364 npm run e2e` (all 12 widths).
- Report the hosted first-load size before and after. Update TESTING.md, PROGRESS.md and DECISIONS.md with real results. Commit per step and push to PR #3. Do not merge.

START with one region (mena, all categories) end to end. Show me the result before importing the rest.
```

---

## What I fixed in your prompts

- **Arabic:**
  - The interface is English and Arabic again, fully translated, so the agent must keep the Arabic sweep test passing.
  - Arab stars (and anyone who posts in another language) write in their own language and dialect, with an English copy for review.
  - Native and Arabic names are data, shown under the English name.
- **All platforms:** each star records their real handle on Instagram, TikTok, X, YouTube, Twitch, Kick and Snapchat (or null), plus the platform they are biggest on. Creators must come from every platform, not only YouTube.
- **Leaders:** a new `leaders` category covering heads of state, business leaders, and royals and public figures. Their lines stay neutral and ceremonial: no politics, elections, conflicts or endorsements. New World Leaders and Business Titans worlds.
- **Phone drawer:** dropped Part 1. Its layout was already fixed, and a 44 px tap test at 375 px now runs in e2e.
- **Size:** 3,000 people in one go is too much for an AI to get right; it would invent people, handles and photo names. Now it's 25 per run, one region × category at a time, with `null` instead of guesses and a confidence field.
- **Personality:** every star now gets:
  - their own `voice` (how they write), `vibe`, a first post, and 6 story captions;
  - a portrait plus a different story photo.

  This is the "each celebrity has their own talk and pictures" you asked for. The existing 108 get the same treatment.
- **Safety:**
  - In-game lines avoid relationships, health, politics, legal matters and rumours, and are never presented as real quotes. These are real people.
  - Photos must be licensed Commons files checked by a script, with credits shown.
- **Compatibility:**
  - New stars are appended, so the 108 keep their index and saves don't break.
  - New data sits in a separate optional profile record instead of changing the tuple.
- **Categories:** "YouTube" became `creators` (every platform), founders and CEOs moved to `leaders`, and `culture` keeps designers, chefs and authors.
- **Stale details fixed:**
  - the e2e port is 4364, not 4335;
  - the size budget is 196 KB gzip now that Arabic is back;
  - the photo script now checks licences, rather than only fetching thumbnails.
