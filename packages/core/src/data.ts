import type { CastEntry, StatName } from './types';

// Game text and tables. Generated once from the old engine.js; edit here from now on.

/** The original Dubai After Hours cast. No longer offered, kept so old saves still load. */
export const dubaiCast: CastEntry[] = [
  ["Omar Saif","Childhood friend · Always has a spare seat for you","I saved you a seat at our old spot. Karak after work?"],
  ["Layla Noor","Photographer · Chasing blue hour","The windows across the canal turned gold for exactly four minutes. Worth the wait."],
  ["Zaid Malik","Competitor · Founder of Sentinel","A signed contract is easy. Let’s see who can deliver."],
  ["Nadia Faris","Business journalist · Following the money","Who actually built the security team behind the biggest contract in town? My inbox is open."],
  ["Rami Kaleel","Investor · Hosts private founder dinners","Twelve chairs. No slides. Bring one idea you’re willing to defend tonight."],
  ["Mira Saleh","Creative director · Design District","New gallery in Al Quoz. Tiny room, huge sound system."],
  ["Tala Ray","DJ · Collecting rare records","Taking the long way to the booth tonight. Requests close at nine."],
  ["Idris Cole","Runner · Corniche club captain","Sunrise run by the canal tomorrow. First lap is easy, I promise."],
  ["Samir Naji","Founder · Building a design studio","Finally put the studio sign up. It’s slightly crooked and staying that way."],
  ["Hana Jaber","Architect · Old Dubai enthusiast","I’d trade a penthouse view for a shaded courtyard."],
  ["Leo Park","Chef · Late supper club","Dinner test number six. The saffron stays."],
  ["Zara Asad","Reporter · After Hours desk","Thursday’s founder dinner guest list changed twice today. Someone’s making room."],
  ["Jamal Reid","Film director · Looking for talent","Need an empty rooftop and an hour of quiet. Any leads?"],
  ["Reem Sami","Stylist · Vintage collector","Found the jacket I lost last winter in a resale shop. Bought it back."],
  ["Salma Ali","Product designer · Ex-classmate","That university project we almost abandoned just hit 10k users."],
  ["Noah James","Barista · Night shift","Last cup at midnight. Come early if you want the window seat."],
  ["Yusuf Kamal","Engineer · Reliability first","Best compliment for a launch? Nobody noticed the migration."],
  ["Amal Wali","Curator · Independent artists","Six new artists on the walls this Friday. Entry is free."],
  ["Ben Lin","Angel investor · Patient capital","A question for founders. What did your first customer teach you?"],
  ["Dina Sami","Marathon coach · Morning person","Small win. One of my runners finished her first 5K today."],
  ["Kareem Aziz","Host · Startup radio","Recording a show on overnight success that took nine years."],
  ["Rosa Luna","Singer · Studio sessions","Just heard our song playing in a taxi for the first time."],
  ["Noor Aziz","Editor · City guide","The best part of the marina is still the little ferry."],
  ["Malik Ade","Designer · Independent label","Samples arrived. I’ve been wearing the same shirt for four days."],
];
export const dubaiSecond: string[] = ["You still owe me a rematch. Same court on Friday?","Shooting the skyline on film tonight. One roll left.","Quiet week for announcements. Busy week for engineers.","Three founders gave me three versions of the same dinner.","My favourite deals started as a walk around the block.","Just booked our first international show.","Vinyl night is back on the calendar.","We finally found a route with shade.","Who knows a sign painter?","The creek looked like glass today.","Six seats left for the tasting menu.","Another last-minute invitation went out.","That location scout was worth it.","Going all black tonight.","The old lab is getting renovated.","Trying a new roast next week.","Our on-call engineer is finally asleep.","Doors open early on Saturday.","Founders, keep your first invoice.","Running shoes are packed.","The episode is live.","Acoustic set tomorrow at nine.","A new walking guide is coming.","First batch sold out in a day."];
export const dubaiGoal = "Become the most talked-about founder in Dubai";

/** Side quests [text, xp, test]. Offline the test decides; with Claude, Claude judges and writes new ones. */
export const quests: [string, number, RegExp][] = [
  ["Thank someone in public", 30, /thank|grateful|proud of|شكرا/i],
  ["Ask your followers a question", 20, /\?/],
  ["Call out a rival without naming them", 40, /fake|rival|copy|jealous|some people|certain people/i],
  ["Tease your next launch", 30, /launch|soon|coming|next week|announce/i],
  ["Share a win from your team", 30, /team|we did|signed|contract/i],
  ["Post about the city at night", 20, /night|skyline|marina|creek|dubai/i],
  ["Invite people to something", 30, /join|come|invite|tonight|friday/i],
  ["Write a post in Arabic", 30, /[ء-ي]/],
];
/** A ready-made post for a quest, used by "Suggest a post" when Claude is off. */
export const examples: Record<string, string> = {"Thank someone in public":"Grateful for the people who stayed when it was hard. You know who you are.","Ask your followers a question":"Honest question: what would you build if money was not a problem?","Call out a rival without naming them":"Funny how some people copy everything except the work.","Tease your next launch":"Something big is coming next week. Can’t say more yet.","Share a win from your team":"My team signed the biggest contract of our lives today. So proud of them.","Post about the city at night":"The city never really sleeps. Neither do I tonight.","Invite people to something":"Rooftop this Friday. Come say hi, bring a friend.","Write a post in Arabic":"شكرا لكل من آمن بنا من البداية"};

/** Chemistry the player picks for a character, with the trust it starts from. */
export const chemistry: Record<string, number> = {"Best friend":85,"Friend":65,"Family":75,"Partner":80,"Love interest":55,"Crush":50,"Ex":30,"Mentor":60,"Business partner":55,"Fan":70,"Rival":20,"Enemy":8,"It's complicated":45};

/** A star's background posts by group, written when they join a world. */
export const historicPosts: Record<string, string> = {"pop":"Tried a different melody in rehearsal. Sometimes the first idea needs a little room.","hiphop":"Left the beat running for an hour before I wrote a line. Needed to hear where it wanted to go.","film":"Read the scene out loud today. A pause can change the whole thing.","sport":"Early session finished. The work between matches matters just as much.","kpop":"One more clean run before we go home. Grateful for everyone in the room.","tech":"Took a prototype apart today. The smallest piece was the useful one.","creators":"Edited the same clip three ways. The quietest version worked best.","arab":"Spent the afternoon making something with friends. Looking forward to sharing it."};

/** Everyday lines for the cast's own posts offline. */
export const plain: string[] = ["Long day. Worth it.","Who else is still up?","Small win today.","Plans changed again.","Coffee first, then the world.","Some weeks feel like a month.","Gym at 6, regret at 6:05.","Hot take: nobody actually likes brunch.","New playlist, zero skips.","I need a vacation from my vacation.","Reading the comments was a mistake.","Not me starting three shows at once.","The group chat is on fire today.","Can someone explain why traffic is like this?"];
/** Offline lines for a friend who messages first. */
export const firstLines: string[] = ["Thinking of you. How did today go?","Free later? I owe you a coffee.","Did you see what everyone is posting?"];
/** Offline sudden events: [title, story, a friend's message]. */
export const dramas: [string, string, string][] = [["A rumour spreads","Someone claims you were seen leaving a private meeting late last night.","Is it true? People are asking."],["An old post resurfaces","A post you wrote years ago is trending again, out of context.","Saw the old post going around. You okay?"],["A surprise invitation","A big name invites you to a private event this weekend.","You got the invite too? Tell me everything."],["A public feud","Two people in your circle are arguing in the replies, and both tagged you.","Whose side are you on?"]];

export const stats: StatName[] = ["Clout","Networking","Sass","Humor","Aura"];
