const cast=[
['Omar Saif','Childhood friend · Always has a spare seat for you','I saved you a seat at our old spot. Karak after work?'],
['Layla Noor','Photographer · Chasing blue hour','The windows across the canal turned gold for exactly four minutes. Worth the wait.'],
['Zaid Malik','Competitor · Founder of Sentinel','A signed contract is easy. Let’s see who can deliver.'],
['Nadia Faris','Business journalist · Following the money','Who actually built the security team behind the biggest contract in town? My inbox is open.'],
['Rami Kaleel','Investor · Hosts private founder dinners','Twelve chairs. No slides. Bring one idea you’re willing to defend tonight.'],
['Mira Saleh','Creative director · Design District','New gallery in Al Quoz. Tiny room, huge sound system.'],
['Tala Ray','DJ · Collecting rare records','Taking the long way to the booth tonight. Requests close at nine.'],
['Idris Cole','Runner · Corniche club captain','Sunrise run by the canal tomorrow. First lap is easy, I promise.'],
['Samir Naji','Founder · Building a design studio','Finally put the studio sign up. It’s slightly crooked and staying that way.'],
['Hana Jaber','Architect · Old Dubai enthusiast','I’d trade a penthouse view for a shaded courtyard.'],
['Leo Park','Chef · Late supper club','Dinner test number six. The saffron stays.'],
['Zara Asad','Reporter · After Hours desk','Thursday’s founder dinner guest list changed twice today. Someone’s making room.'],
['Jamal Reid','Film director · Looking for talent','Need an empty rooftop and an hour of quiet. Any leads?'],
['Reem Sami','Stylist · Vintage collector','Found the jacket I lost last winter in a resale shop. Bought it back.'],
['Salma Ali','Product designer · Ex-classmate','That university project we almost abandoned just hit 10k users.'],
['Noah James','Barista · Night shift','Last cup at midnight. Come early if you want the window seat.'],
['Yusuf Kamal','Engineer · Reliability first','Best compliment for a launch? Nobody noticed the migration.'],
['Amal Wali','Curator · Independent artists','Six new artists on the walls this Friday. Entry is free.'],
['Ben Lin','Angel investor · Patient capital','A question for founders. What did your first customer teach you?'],
['Dina Sami','Marathon coach · Morning person','Small win. One of my runners finished her first 5K today.'],
['Kareem Aziz','Host · Startup radio','Recording a show on overnight success that took nine years.'],
['Rosa Luna','Singer · Studio sessions','Just heard our song playing in a taxi for the first time.'],
['Noor Aziz','Editor · City guide','The best part of the marina is still the little ferry.'],
['Malik Ade','Designer · Independent label','Samples arrived. I’ve been wearing the same shirt for four days.']
];
const second=['You still owe me a rematch. Same court on Friday?','Shooting the skyline on film tonight. One roll left.','Quiet week for announcements. Busy week for engineers.','Three founders gave me three versions of the same dinner.','My favourite deals started as a walk around the block.','Just booked our first international show.','Vinyl night is back on the calendar.','We finally found a route with shade.','Who knows a sign painter?','The creek looked like glass today.','Six seats left for the tasting menu.','Another last-minute invitation went out.','That location scout was worth it.','Going all black tonight.','The old lab is getting renovated.','Trying a new roast next week.','Our on-call engineer is finally asleep.','Doors open early on Saturday.','Founders, keep your first invoice.','Running shoes are packed.','The episode is live.','Acoustic set tomorrow at nine.','A new walking guide is coming.','First batch sold out in a day.'];
// Side quests [text, xp, test]. Offline the test decides; with Claude, Claude judges and writes new ones.
const quests=[
['Thank someone in public',30,/thank|grateful|proud of|شكرا/i],
['Ask your followers a question',20,/\?/],
['Call out a rival without naming them',40,/fake|rival|copy|jealous|some people|certain people/i],
['Tease your next launch',30,/launch|soon|coming|next week|announce/i],
['Share a win from your team',30,/team|we did|signed|contract/i],
['Post about the city at night',20,/night|skyline|marina|creek|dubai/i],
['Invite people to something',30,/join|come|invite|tonight|friday/i],
['Write a post in Arabic',30,/[ء-ي]/]];
// A ready-made post for a quest, used by "Suggest a post" when Claude is off.
const examples={"Thank someone in public":"Grateful for the people who stayed when it was hard. You know who you are.","Ask your followers a question":"Honest question: what would you build if money was not a problem?","Call out a rival without naming them":"Funny how some people copy everything except the work.","Tease your next launch":"Something big is coming next week. Can’t say more yet.","Share a win from your team":"My team signed the biggest contract of our lives today. So proud of them.","Post about the city at night":"The city never really sleeps. Neither do I tonight.","Invite people to something":"Rooftop this Friday. Come say hi, bring a friend.","Write a post in Arabic":"شكرا لكل من آمن بنا من البداية"};
const example=q=>examples[q]||'Big things are coming. Can’t say what yet, but get ready.';
const goal='Become the most talked-about founder in Dubai';
// Level every 100 XP; the main goal completes at 1000 XP.
const level=s=>1+Math.floor(s.xp/100),goalPct=s=>Math.min(100,Math.floor(s.xp/10));
// Older saves have no progress fields; fill them in without touching anything else.
function upgrade(s){s.xp??=0;s.quests??=quests.slice(0,3).map(([t,x])=>[t,x]);s.qn??=3;s.why??={};s.chem??={};s.crowd??=[];s.pics??={};s.covers??={};s.stories??=[];s.stats??={Clout:10,Networking:10,Sass:10,Humor:10,Aura:10};s.f0??=s.followers;s.miles??=[];s.blocked??=[];s.plans??=[];s.facts??={};s.fol??={};s.events??=0;
// Older worlds labelled real people "(fictional)"; the name alone is enough.
for(let c of [...s.cast||[],...s.extra||[]])c[0]=c[0].replace(/\s*\(fictional\)/i,'');return s}
// Finish active quest i and put a new one in its place (Claude's if given, else the next unused one).
function complete(s,i,next){
let [t,x]=s.quests[i];s.xp+=x;
if(!next)for(let k=0;k<quests.length&&!next;k++){let q=quests[s.qn++%quests.length];if(!s.quests.some(([u])=>u===q[0]))next=[q[0],q[1]]}
s.quests[i]=next||s.quests[i];return [t,x]
}
// A custom world carries its own cast in the save; Dubai uses the built-in one.
// The celebrity catalog: globals in the page, required in Node.
const lib=()=>typeof celebs!=='undefined'?{celebs,presets}:require('./celebs');
const star=n=>lib().celebs.find(c=>c[0].toLowerCase()===String(n).toLowerCase());
// A ready-made world k from the catalog (see presets in celebs.js).
function preset(me,k){let [name,setting,goal,followers,gs,own]=lib().presets[k],stars=lib().celebs.filter(c=>gs.includes(c[2])).slice(0,30);
 let cast=[...own,...stars.map(([n,b,,,,p],i)=>[n,b,p,28+(i*7)%17])];
 let s=create(me,{name,setting,goal,followers,cast,dms:[],quests:[]});stars.forEach((c,i)=>seedHistory(s,own.length+i,c));s.posts.forEach(p=>spread(s,p));return s}
// Characters the player added (s.extra) come after the world's own cast.
const castOf=s=>(s?.cast||cast).concat(s?.extra||[]);
// Outside accounts (fans, haters, news and gossip pages) get ids from 1000 up, so cast indices never move.
function acct(s,x){if(typeof x!=='string')return x;let k=(s.crowd??=[]).indexOf(x);if(k<0)k=s.crowd.push(x)-1;return 1000+k}
const who=(s,a)=>a>=1000?[s.crowd[a-1000],'Fan, news or gossip account']:castOf(s)[a];
const accountSlug=text=>String(text).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'.').replace(/^\.|\.$/g,'');
const accountHandle=(s,a)=>a===-1?s.me.handle:accountSlug(who(s,a)?.[0]||'');
const mentionTokens=text=>String(text).matchAll(/(?<![\p{L}\p{N}_.@])@([\p{L}\p{N}_]+(?:\.[\p{L}\p{N}_]+)*)/gu);
function resolvedMentions(s,text){
 const result=new Map();
 if(!String(text).includes('@'))return result;
 const ids=[-1,...castOf(s).map((_,i)=>i),...(s.crowd||[]).map((_,i)=>1000+i)];
 const accounts=new Map(ids.reverse().map(a=>[accountHandle(s,a).toLowerCase(),a]));
 for(const match of mentionTokens(text)){
  const a=accounts.get(match[1].toLowerCase());
  if(a!==undefined)result.set(match.index,a);
 }
 return result;
}
const addressed=(s,t)=>[...new Set(resolvedMentions(s,t).values())].filter(a=>a>=0&&!s.blocked?.includes(a));
const mentionPlayer=(s,t)=>'@'+accountHandle(s,-1)+' '+t;
function mentionNotice(s,a,t,id){
 if(a>=0&&[...resolvedMentions(s,t).values()].includes(-1)&&!s.notes.some(([x,msg,d,k])=>x===a&&msg==='mentioned you'&&d==='post'&&k===id))note(s,a,'mentioned you','post',id);
}
// Chemistry the player picks for a character, with the trust it starts from.
const chemistry={'Best friend':85,Friend:65,Family:75,Partner:80,'Love interest':55,Crush:50,Ex:30,Mentor:60,'Business partner':55,Fan:70,Rival:20,Enemy:8};
// p = [name, bio, first post, trust]
function addPerson(s,[n,bio,post,trust,followers],chem){upgrade(s);(s.extra??=[]).push([n,bio,post]);let a=castOf(s).length-1;s.trust[a]=trust??chemistry[chem]??36;if(chem)s.chem[a]=chem;if(followers>0)s.fol[a]=Math.round(followers);s.following.push(a);add(s,a,post,10);seedHistory(s,a,star(n));return a}
const historicPosts={
 pop:'Tried a different melody in rehearsal. Sometimes the first idea needs a little room.',
 hiphop:'Left the beat running for an hour before I wrote a line. Needed to hear where it wanted to go.',
 film:'Read the scene out loud today. A pause can change the whole thing.',
 sport:'Early session finished. The work between matches matters just as much.',
 kpop:'One more clean run before we go home. Grateful for everyone in the room.',
 tech:'Took a prototype apart today. The smallest piece was the useful one.',
 creators:'Edited the same clip three ways. The quietest version worked best.',
 arab:'Spent the afternoon making something with friends. Looking forward to sharing it.'
};
function seedHistory(s,a,c){
 if(!c)return;
 const texts=c[0]==='Cristiano Ronaldo'?['Extra finishing drills after training. Repetition is its own kind of confidence.','Recovery day. Rest is part of the work too.']:[historicPosts[c[2]]];
 texts.forEach((text,i)=>s.posts.push({id:s.seq++,a,text,time:s.time-(i+2)*1440-(a%20),likes:21+(a*19+i*41)%230,shares:(a+i)%11,art:null,replies:[]}));
 s.posts.sort((p,q)=>q.time-p.time);
}
const plain=['Long day. Worth it.','Who else is still up?','Small win today.','Plans changed again.','Coffee first, then the world.','Some weeks feel like a month.','Gym at 6, regret at 6:05.','Hot take: nobody actually likes brunch.','New playlist, zero skips.','I need a vacation from my vacation.','Reading the comments was a mistake.','Not me starting three shows at once.','The group chat is on fire today.','Can someone explain why traffic is like this?'];
// What someone posts about a moment of the player's, in their own stance: news reports it, rivals mock it, friends back it, strangers gossip.
function aboutYou(s,a,m){const [n,bio]=who(s,a),q='“'+String(m.text).replace(/\s+/g,' ').trim().slice(0,70)+'”',at='@'+accountHandle(s,-1),t=s.trust[a]??0,rival=/rival|enemy|ex/i.test(s.chem?.[a]||''),hot=(m.heat??heat(m.text))>=6;
 if(/^News|gossip|tea|pulse|daily/i.test(bio+' '+n))return (hot?'BREAKING: ':'')+at+' '+(m.kind==='event'?'is at the centre of it: ':'posted ')+q+(hot?' The internet is not okay.':' Thoughts?');
 if(rival||t<0)return hot?'So we are just saying anything for attention now? '+at:'Some people will post anything. '+q+'… okay.';
 if(t>=60)return hot?'Whatever happens, I’m with '+at+'. Let them talk.':'Proud of '+at+'. '+q+' is exactly them.';
 const pick=l=>l[(a*3+(s.seq||0))%l.length];
 return hot?pick(['Wait. '+at+' really said '+q+'?? I need context.','Not '+at+' choosing chaos before breakfast.','Everyone pretending they didn’t screenshot what '+at+' posted last night.','I log off for ONE evening and '+at+' does this.','Receipts or it didn’t happen, '+at+'.','The group chat has not recovered from '+at+'’s post.','Bold of '+at+' to say that out loud. Respect, I guess?']):pick(['Saw '+at+' post '+q+'. Not mad at it.','Okay '+at+', I see you.',at+' woke up and chose to be honest. Fair.','Me reading '+at+'’s post at 2am: same.','Low-key agree with '+at+' on this one.'])}

// w = {name, setting, goal, followers, cast:[[name,bio,firstPost,trust]], dms:[[a,text]], quests:[[text,xp]]} from Claude.
function create(me,w){
let n=w.cast.length,posts=w.cast.map(([,,t],i)=>({id:i,a:i,text:t,time:-5-i*23,likes:12+(i*137)%602,shares:i%31,art:null,replies:[]})),chat={};
for(let [a,t] of w.dms)chat[a]=[[a,t]];
return {me,name:w.name,setting:w.setting,goal:w.goal,cast:w.cast.map(c=>c.slice(0,3)),time:0,seq:n,posts,followers:w.followers,trust:w.cast.map(()=>0),following:[],chat:{},unread:[],notes:[],seen:0,memory:{},choice:null,done:false,viewed:[],log:[],xp:0,quests:w.quests.length?w.quests:quests.slice(0,3).map(([t,x])=>[t,x]),qn:3,why:{}}
}
function start(me){
let posts=[1,2,3,4,0,11,...Array.from({length:24},(_,i)=>i).filter(i=>![1,2,3,4,0,11].includes(i)),...Array.from({length:26},(_,i)=>i%24)].map((a,i)=>({id:i,a,text:i<24?cast[a][2]:i<48?second[a]:['The neighbourhood has changed so much since school.','Printing a little photo book this month.'][a],time:-5-i*16,likes:12+(i*137+206)%602,shares:3+i%31,art:i%9===0?i%4:null,replies:[[(a+7)%24,['Save me a print.','I’d like to see the numbers.','Talk to the people who stayed late.','I’ll bring the hard questions.','Count me in.','Interesting timing.'][i%6]],[(a+3)%24,['That light!','You’ve been waiting to say this.','There’s more to this story.','See you there.','Sending you a message.'][i%5]]]}));
return {me,time:0,seq:50,posts,followers:1284,trust:cast.map((_,i)=>i===0?82:i===2?18:36),following:[0,1,3,4,5,6],chat:{0:[[0,'You signed it! How did the team take the news?']],4:[[4,'A few founders are having dinner on Thursday. Want a seat?']],3:[[3,'Could we talk on the record about your contract?']],1:[[1,'I took a shot of the skyline you might like.']],2:[[2,'Big announcement. Hope your team is ready.']],5:[[5,'Coffee in D3 this week?']]},unread:[4,0],notes:[[1,'followed you','person',1]],seen:0,memory:{},choice:null,done:false,viewed:[],log:[],xp:0,quests:quests.slice(0,3).map(([t,x])=>[t,x]),qn:3,why:{}}
}
function note(s,a,t,d,id){s.notes.unshift([a,t,d,id]);s.seen++}
function dm(s,a,t){(s.chat[a]??=[]).push([a,t]);if(!s.unread.includes(a))s.unread.push(a);note(s,a,'sent you a message','chat',a)}
// Trust 5 or less: they block you. It lifts once trust climbs back to 20.
function bond(s,i,v,why){if(!(i>=0&&i<1000))return;s.trust[i]=Math.max(0,Math.min(100,s.trust[i]+v));if(why)(s.why??={})[i]=[v,why];
let b=s.blocked??=[];const before=s.trust[i]-v;if(v<0&&s.trust[i]<=5&&(before>5||v<=-5)&&!b.includes(i)){b.push(i);note(s,i,'blocked you','person',i)}else if(s.trust[i]>=20&&b.includes(i)){s.blocked=b.filter(x=>x!==i);note(s,i,'unblocked you','person',i)}}
// Skills and scores the player builds by posting, each 0-100.
const stats=['Clout','Networking','Sass','Humor','Aura'];
function grow(s,d){let out={};for(let k of stats){let v=Math.round(Number(d?.[k])||0);if(v){s.stats[k]=Math.max(0,Math.min(100,s.stats[k]+v));out[k]=v}}return out}
// Offline: what the post shows about you.
function judge(t,hot,kind,work){let d={Clout:1+(work?2:0)};if(hot){d.Sass=3;d.Aura=1}if(kind){d.Networking=2;d.Aura=(d.Aura||0)+1}if(t.includes('?'))d.Networking=(d.Networking||0)+1;if(/😂|🤣|lol|haha|lmao|joke|funny|ههه/i.test(t))d.Humor=3;return d}
// Milestones: [task, done when, XP]. Checked after every action; each pays once.
const milestones=[['Follow 3 people',s=>s.following.length>=3,15],['Make your first post',s=>s.posts.some(p=>p.a===-1),20],['Get your first reply',s=>s.posts.some(p=>p.a===-1&&p.replies.some(([a])=>a!==-1)),20],['Talk to 5 people',s=>Object.values(s.chat).filter(h=>h.some(m=>m[0]===-1)).length>=5,40],['Add someone to your world',s=>s.extra?.length>0,30],['Survive 3 events',s=>s.events>=3,50],['Double your followers',s=>s.followers>=2*s.f0,50],['Reach level 3',s=>1+Math.floor(s.xp/100)>=3,50],['Get a skill to 30',s=>Object.values(s.stats).some(v=>v>=30),60],['Have a best friend (trust 95)',s=>s.trust.some(t=>t>=95),60],['Reach 10x your followers',s=>s.followers>=10*s.f0,100],['Reach level 10',s=>1+Math.floor(s.xp/100)>=10,200]];
function milestone(s){upgrade(s);let got=[];for(let [t,ok,x] of milestones)if(!s.miles.includes(t)&&ok(s)){s.miles.push(t);s.xp+=x;got.push([t,x])}return got}
// Plans for a later day: [day, what, people]. They happen when that day arrives.
const today=s=>1+Math.floor((s.time+1080)/1440);
function plan(s,day,what,people){upgrade(s);s.plans.push([day,what,people.slice(0,4)])}
function due(s){let d=today(s),now=(s.plans||[]).filter(p=>p[0]<=d);s.plans=(s.plans||[]).filter(p=>p[0]>d);return now}
// Offline result of a plan, in the shape happen() takes.
function hangout(s,[day,what,people]){let n=castOf(s).length;people=people.filter(a=>a<n&&!s.blocked?.includes(a));return {title:'Your plan: '+short(what,40),story:'Day '+day+'. '+what,followers:20+10*people.length,posts:people.slice(0,3).map((a,k)=>[a,['Best day in a while. Thanks for having me.','Still laughing about today.','We should do this again soon.'][k],[]]),dm:people.length?[people[0],'Today was really good. Thank you.']:null,changes:people.map(a=>[a,3,'Spent the day with you.'])}}
// A character's follower count: chosen, given by Claude, or a stable number from their name.
const fans=(s,a)=>s.fol?.[a]??(a<0?s.followers:star(who(s,a)?.[0])?.[3]??[...String(who(s,a)?.[0])].reduce((h,c)=>h*31+c.charCodeAt(0)>>>0,7)%4000*997+1200);
// How wild a post is, 0-10: shock topics, tags, shouting raise it; a bare "hi" is 0. Claude can judge it instead.
const shock=/\b(leak\w*|files?|exposed?|arrest\w*|pregnan\w*|break ?up|broke up|divorc\w*|cheat\w*|fight|scandal|lawsuit|sued|fired|quit|secret|epstein|diddy|banned|died|engaged|married|hack\w*|scam|fraud|confess\w*|truth about|beef|diss)\b|فضيحة|تسريب|طلاق|خيانة/i;
function heat(t){t=String(t).trim();if(/^(hi|hey|hello|yo|gm|good morning|good night)\b[\s!.]*$/i.test(t))return 0;let h=1;if(shock.test(t))h+=5;if(/@[\p{L}\p{N}_]/u.test(t))h+=1;if(/[!?]{2,}/.test(t))h+=1;if(/\b[A-Z]{4,}\b/.test(t))h+=1;if(t.length>140)h+=1;return Math.min(10,h)}
// Likes, reposts and reply counts follow the author's followers and the heat, like real X: 100 followers saying hi gets almost nothing, a scandal goes viral anyway.
function reach(followers,h,seed=0){const r=((seed*9301+49297)%233280)/233280,likes=Math.round(Math.max(0,followers)*Math.min(.25,.004*1.6**h*(.7+.6*r))+(h>=6?60*3**(h-5)*(.6+.8*r):0));return {likes,shares:Math.round(likes*(.08+.07*r)),talk:Math.round(likes*(.02+.02*r))}}
function spread(s,p,h=heat(p.text)){return Object.assign(p,reach(fans(s,p.a),h,p.id),{heat:h})}
function add(s,a,text,likes=0,replies=[]){let p={id:s.seq++,a:acct(s,a),text,likes,replies:replies.map(([x,t])=>[acct(s,x),t]),time:s.time,shares:0};spread(s,p);s.posts.unshift(p);mentionNotice(s,p.a,text,p.id);for(const [x,t] of p.replies)mentionNotice(s,x,t,p.id);return p}
// ai = optional {tone,reactions,dm,story,followers,changes:[[a,delta,why]],done:[quest index],quests:[[text,xp]]} from Claude; scripted otherwise
function publish(s,t,ai){
upgrade(s);
let hot=ai?ai.tone==='hot':/fake|lie|hate|jealous|rival|only|success|wrong|scam|fraud|steal|stole|copy|liar|betray|cancel|كذب|نجاح/i.test(t),kind=ai?ai.tone==='kind':/thank|love|proud|شكرا|grateful/i.test(t),work=/contract|launch|team|company/i.test(t),q=t.includes('?');
const n=castOf(s).length;
const usual=s.cast?[s.seq%n]:hot?[2,3]:kind?[0,1]:work?[4,2]:[q?1:5];
const given=(ai?.reactions||[]).filter(([a])=>!s.blocked.includes(a));
const targets=addressed(s,t).slice(0,6);
const responses=(targets.length?targets:given.length?[]:usual).filter(a=>!s.blocked.includes(a))
 .map(a=>given.find(([id])=>id===a)||[a,targets.length?mentionPlayer(s,answerText(s,a,t,'post')):answerText(s,a,t,'post')]);
responses.push(...given.filter(([a])=>!targets.includes(a)).slice(0,6-responses.length));
let p=add(s,-1,t,0,responses);if(Number.isFinite(ai?.heat))spread(s,p,Math.max(0,Math.min(10,Math.round(ai.heat))));
for(let [a] of p.replies)note(s,a,'replied to your post','post',p.id);
let changes=ai?ai.changes:s.cast?[]:hot?[[2,-5,'Took the jab personally.'],[0,2,'Worried about you after that post.']]:kind?[[0,3,'Felt the gratitude.'],[1,2,'Loved the warmth of it.']]:work?[[4,2,'Likes founders who talk about delivery.'],[2,-2,'Sees another threat to Sentinel.']]:[];
for(let [a,v,r] of changes)bond(s,a,v,r);
let f=ai?ai.followers:Math.max(hot?16:kind?7:2,Math.round(p.likes*.04)),xp=10,done=ai?ai.done:s.quests.map((_,i)=>i).filter(i=>quests.find(([q])=>q===s.quests[i][0])?.[2].test(t));
done=done.map((i,k)=>complete(s,i,ai?.quests[k]));s.xp+=xp;let st=grow(s,ai?.stats||judge(t,hot,kind,work));
p.out={f,xp:xp+done.reduce((n,[,x])=>n+x,0),changes,done,stats:st,story:ai?.story||(s.cast?'Your post goes out. A few people react.':hot?'The post spreads fast. Some read it as confidence, others as a dig at Sentinel.':kind?'People share it with kind words. Your circle feels a little closer.':work?'Investors take note of the update.':'A quiet post. A few friends check in.')};
if(ai){if(ai.dm)dm(s,ai.dm[0],ai.dm[1])}else if(s.cast);
else if(hot)dm(s,0,'I saw “'+short(t)+'”. Who upset you? This stays between us.');else if(!s.posts.slice(1).some(p=>p.a===-1))dm(s,0,'Saw your first post. How are you holding up after the deal?');
// Others post about you when it is big enough (Claude decides; news and fan pages included).
for(let [a,x] of ai?.buzz||[]){let q=add(s,a,x,Math.round(s.followers*.01)+20);note(s,q.a,'posted about you','post',q.id)}
s.followers+=f;return p
}
// given = optional reply text from Claude; scripted reply otherwise
function message(s,a,t,given){
let h=s.chat[a]??=[],m=s.memory[a]??=[];h.push([-1,t]);let prev=m.at(-1),ans=given;
if(ans);
else if(/remember|recall|what did i|my secret\?|تتذكر/i.test(t))ans=prev?'You told me “'+(m.findLast(x=>/secret|between us|private|سرّي/i.test(x))||prev)+'”.':'You haven’t told me anything about that yet.';
else if(/secret|private|between us|don.t tell|سرّي/i.test(t))ans=a===0?'You know me. This stays between us.':'Understood. I’ll keep that to myself.';
else ans=answerText(s,a,t,'dm');
if(!/remember|recall|what did i|my secret\?|تتذكر/i.test(t))m.push(t);
h.push([a,ans]);bond(s,a,2);return ans
}
// Offline replies react to what was said, with relationship and channel guiding the tone.
function answerText(s,a,t,channel,talkingAbout=''){
 const words=t.replace(/(^|\s)@[\p{L}\p{N}_.]+/gu,' ').trim();
 const detail=short((words||talkingAbout||t).replace(/[.!?؟]+$/,'').trim(),65);
 const bondType=s.chem?.[a]||'';
 const trust=s.trust[a]??38;
 const rival=/rival|enemy|ex/i.test(bondType)||trust<30;
 const closeFriend=/friend|partner|family|crush|love interest/i.test(bondType)||trust>=70;
 const privateChat=channel==='dm';
 if(/[ء-ي]/.test(words)){
  if(/كذب|خيانة|غيور|غيرة|غضب/.test(words))return 'عن «'+detail+'»؟ خلّينا نحكي بصراحة. ليش قلت هيك؟';
  if(/[؟?]/.test(words))return 'سؤالك عن «'+detail+'» مهم. شو النتيجة اللي بدّك توصل إلها؟';
  return closeFriend?'سمعتك بخصوص «'+detail+'». أنا معك، احكيلي شو صار.':'قرأت كلامك عن «'+detail+'». شو اللي صار بالضبط؟';
 }
 if(!words)return 'You tagged me. What did you want to ask?';
 if(/\b(jealous|jealousy|picked .+ over me|replaced me|ignored me|left me out)\b/i.test(words))return rival
  ?'Jealous? Don’t flatter yourself. If you’ve got something to say about “'+detail+'”, say it to me.'
  :privateChat?'Yeah, I was jealous. I didn’t like feeling left out, and I should’ve told you.':'That hit a nerve. We can talk about “'+detail+'” in private.';
 if(/\b(hate|lied|liar|betrayed|betrayal|fake|stole|fuck(?:ing)?|pissed|angry|scam|cheat(?:ed|ing)?)\b/i.test(words))return rival
  ?'What the hell? If “'+detail+'” is about me, own it and tell me what I supposedly did.'
  :privateChat?'I can tell “'+detail+'” is getting to you. Tell me what happened before I take a side.':'“'+detail+'” is a hell of a thing to say publicly. What happened?';
 if(/\b(date|flirt|crush|kiss|miss you|hot)\b/i.test(words)&&closeFriend&&!star(who(s,a)?.[0]))return privateChat
  ?'“'+detail+'”? You’re making me blush. What did you have in mind?':'You’re bold for putting “'+detail+'” out here. Ask me in private.';
 if(/\b(thanks?|thank you|proud|congrats|congratulations|grateful|love that)\b/i.test(words))return closeFriend
  ?'“'+detail+'” actually made me smile. I’m glad you told me.':'I appreciate you saying “'+detail+'”. That was kind of you.';
 if(/\b(sorry|apolog(?:y|ize|ise)|my fault)\b/i.test(words))return rival
  ?'I heard the apology. I’m still angry, so give me a little space.':'I appreciate you owning that. Can we talk about what to do next?';
 if(talkingAbout&&/\b(see you there|i can make it|count me in)\b/i.test(words))return 'Glad you’re coming. I’ll send the details before we meet.';
 if(privateChat&&/\b(can we meet|want to meet|meet me|are you free)\b/i.test(words))return rival
  ?'Tell me what we would be meeting about first. I don’t want another argument.'
  :'I can make time. Where did you want to meet, and when?';
 if(words.includes('?'))return rival
  ?'About “'+detail+'”? I’d need more than your side of the story.'
  :talkingAbout?'About “'+detail+'”? What part of “'+short(talkingAbout,45)+'” did you want me to explain?':'About “'+detail+'”? Tell me what you want to happen and I’ll give you my honest take.';
 if(/\b(hey|hello|hi)\b[!,. ]*$/i.test(words))return closeFriend?'Hey, good to hear from you. What are you up to?':'Hey. What’s on your mind?';
 if(rival)return 'I read what you said about “'+detail+'”. I see it differently.';
 return talkingAbout?'I saw your reply. What did you mean by “'+detail+'”?'
  :closeFriend?'I hear you on “'+detail+'”. What happened next?':'“'+detail+'” caught my attention. What made you bring it up?';
}
// Quote a post without cutting a word in half.
function short(t,n=60){return t.length<=n?t:t.slice(0,n).replace(/\s+\S*$/,'')+'…'}
// About one post per three simulated hours, 1 to 6 per advance.
const postsFor=h=>Math.min(6,Math.max(1,Math.round(h/3)));
// Offline lines for a friend who messages first, and for random events.
const first=['Thinking of you. How did today go?','Free later? I owe you a coffee.','Did you see what everyone is posting?'];
const dramas=[['A rumour spreads','Someone claims you were seen leaving a private meeting late last night.','Is it true? People are asking.'],['An old post resurfaces','A post you wrote years ago is trending again, out of context.','Saw the old post going around. You okay?'],['A surprise invitation','A big name invites you to a private event this weekend.','You got the invite too? Tell me everything.'],['A public feud','Two people in your circle are arguing in the replies, and both tagged you.','Whose side are you on?']];
// Closest people first; the game's own character for the player (-1) never appears here.
const close=s=>castOf(s).map((_,i)=>i).sort((a,b)=>s.trust[b]-s.trust[a]);
// world = optional [[a,text,replies]] posts from Claude; scripted posts otherwise.
// dms = optional [[a,text]] characters who message the player first; offline one friend does after 3+ hours.
function advance(s,h,world,dms,about){
s.time+=h*60;
if(world?.length)for(let [a,text,replies] of world)add(s,a,text,12+s.seq*37%300,replies);
else{const n=castOf(s).length,total=about?10:postsFor(h),mine=about?((about.heat??heat(about.text))>=6?5:3):0,used=new Set();
 for(let k=0;k<total;k++){let a=(s.seq*7+3+k*5)%n;for(let j=0;used.has(a)&&j<n;j++)a=(a+1)%n;used.add(a);
  const text=k<mine?aboutYou(s,a,about):s.cast||!second[a]?plain[(s.seq+k)%plain.length]:second[a]+' '+['#Dubai','#AfterHours','#CityLife'][s.seq%3];
  add(s,a,text,0,k<mine?[]:[[(a+1)%n,'Just saw this. Call me?']])}}
if(h>=24)for(let a of [...s.blocked||[]])bond(s,a,4,'Cooled off a little.');
if(dms)for(let [a,t] of dms)dm(s,a,t);
else if(h>=3){let a=close(s)[s.seq%3];dm(s,a,first[s.seq%first.length])}
}
// A sudden event. e = optional {title,story,followers,posts:[[a,text,replies]],dm:[a,text]|null,changes:[[a,delta,why]]} from Claude.
// A sudden situation the player must answer. Offline it is one of four, with three ways to respond.
function incident(s){s.rolls=(s.rolls||0)+1;let [title,story]=dramas[(s.seq+s.rolls)%dramas.length];return {title,story,choices:['Address it head-on','Laugh it off in public','Say nothing and let it pass']}}
// What happened after the player answered. e = {title,story,followers,posts:[[a,text,replies]],dm,changes} from Claude,
// or {title,story,k} offline, where k is the chosen response.
function happen(s,e){
upgrade(s);let n=castOf(s).length;
if(!e?.posts){let i=dramas.findIndex(d=>d[0]===e?.title),[title,story,msg]=dramas[i<0?s.seq%dramas.length:i],k=e?.k??0,a=(s.seq*5+1)%n,b=close(s).find(x=>x!==a);
 e={title,story:story+' '+['You face it directly.','You laugh it off.','You stay quiet.'][k],followers:[60,30,5][k],posts:[[a,story,[[b,'Wait, what?']]]],dm:[b,msg],changes:[[a,[-2,1,-1][k],['Did not like being called out.','Laughed along with you.','Read your silence as guilt.'][k]]]}}
let first;for(let [a,t,r] of e.posts){let q=add(s,a,t,40+s.seq*29%400,r);first??=q}
if(e.dm)dm(s,e.dm[0],e.dm[1]);
for(let [a,v,r] of e.changes)bond(s,a,v,r);
s.followers+=e.followers;s.xp+=20;s.log.push(e.title);s.events=(s.events||0)+1;
if(first)note(s,first.a,'posted about you','post',first.id);
return {f:e.followers,xp:20,changes:e.changes,done:[],story:e.title+'. '+e.story}
}
// The player replies to a post. ai = optional [[a,text]] replies from Claude; the author answers otherwise.
function comment(s,id,t,ai){
const p=s.posts.find(p=>p.id===id);if(!p)return;
p.replies.push([-1,t]);
if(p.a>=0)bond(s,p.a,2);
const responses=(ai||[]).slice();
const tagged=addressed(s,t);
const targets=[...new Set([p.a,...tagged])].filter(a=>a>=0&&!s.blocked?.includes(a));
for(const a of targets.slice(0,6))if(!responses.some(([x])=>x===a)){
 const text=answerText(s,a,t,'reply',p.text);
 responses.push([a,tagged.includes(a)?mentionPlayer(s,text):text]);
}
for(const [x,r] of responses){
 const a=acct(s,x);if(s.blocked?.includes(a))continue;
 p.replies.push([a,r]);note(s,a,'replied to you','post',id);mentionNotice(s,a,r,id);
}
return p
}
if(typeof module!=='undefined')module.exports={aboutYou,heat,reach,spread,cast,castOf,star,preset,who,acct,accountSlug,accountHandle,mentionTokens,resolvedMentions,addressed,chemistry,addPerson,incident,stats,grow,milestones,milestone,plan,due,hangout,today,fans,example,create,start,happen,comment,publish,message,advance,postsFor,upgrade,level,goalPct,goal};
