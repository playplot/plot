const cast=[
['Omar Saif','Childhood friend · Always has a spare seat for you','I saved you a seat at our old spot. Karak after work?'],
['Layla Noor','Photographer · Chasing blue hour','The windows across the canal turned gold for exactly four minutes. Worth the wait.'],
['Zaid Malik','Competitor · Founder of Sentinel','A signed contract is easy. Let’s see who can deliver.'],
['Nadia Faris','Business journalist · Following the money','Who actually built the security team behind the biggest contract in town? My inbox is open.'],
['Rami Kaleel','Investor · Host of the Meridian dinner','Twelve chairs. No slides. Bring one idea you’re willing to defend tonight.'],
['Mira Saleh','Creative director · Design District','New gallery in Al Quoz. Tiny room, huge sound system.'],
['Tala Ray','DJ · Collecting rare records','Taking the long way to the booth tonight. Requests close at nine.'],
['Idris Cole','Runner · Corniche club captain','Sunrise run by the canal tomorrow. First lap is easy, I promise.'],
['Samir Naji','Founder · Building a design studio','Finally put the studio sign up. It’s slightly crooked and staying that way.'],
['Hana Jaber','Architect · Old Dubai enthusiast','I’d trade a penthouse view for a shaded courtyard.'],
['Leo Park','Chef · Late supper club','Dinner test number six. The saffron stays.'],
['Zara Asad','Reporter · After Hours desk','Meridian’s guest list changed twice today. Someone’s making room.'],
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
const outcomes=[
['Attend dinner','Rami seats you beside a founder looking for a security partner.','We should talk numbers. Can you send a proposal on Sunday?',4,38],
['Bring Omar','You give Omar the second seat. He spots a mistake in the pitch before anyone else does.','You really took me with you. Next time I’m buying dinner.',0,17],
['Decline politely','You spend the evening with your team. Zaid takes the open seat.','I met Zaid tonight. I’ll keep you in mind for the next round.',4,-4]];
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
const goal='Become the most talked-about founder in Dubai';
// Level every 100 XP; the main goal completes at 1000 XP.
const level=s=>1+Math.floor(s.xp/100),goalPct=s=>Math.min(100,Math.floor(s.xp/10));
// Older saves have no progress fields; fill them in without touching anything else.
function upgrade(s){s.xp??=0;s.quests??=quests.slice(0,3).map(([t,x])=>[t,x]);s.qn??=3;s.why??={};return s}
// Finish active quest i and put a new one in its place (Claude's if given, else the next unused one).
function complete(s,i,next){
let [t,x]=s.quests[i];s.xp+=x;
if(!next)for(let k=0;k<quests.length&&!next;k++){let q=quests[s.qn++%quests.length];if(!s.quests.some(([u])=>u===q[0]))next=[q[0],q[1]]}
s.quests[i]=next||s.quests[i];return [t,x]
}
// A custom world carries its own cast in the save; Dubai uses the built-in one.
const castOf=s=>s?.cast||cast;
const plain=['Long day. Worth it.','Who else is still up?','Small win today.','Plans changed again.','Coffee first, then the world.','Some weeks feel like a month.'];
// w = {name, setting, goal, followers, cast:[[name,bio,firstPost,trust]], dms:[[a,text]], quests:[[text,xp]]} from Claude.
function create(me,w){
let n=w.cast.length,posts=w.cast.map(([,,t],i)=>({id:i,a:i,text:t,time:-5-i*23,likes:12+(i*137)%602,shares:i%31,art:null,replies:[]})),chat={};
for(let [a,t] of w.dms)chat[a]=[[a,t]];
return {me,name:w.name,setting:w.setting,goal:w.goal,cast:w.cast.map(c=>c.slice(0,3)),time:0,seq:n,posts,followers:w.followers,trust:w.cast.map(c=>c[3]),following:w.cast.map((_,i)=>i).slice(0,6),chat,unread:w.dms.map(([a])=>a),notes:w.dms.map(([a])=>[a,'sent you a message','chat',a]),seen:w.dms.length,memory:{},choice:null,done:false,viewed:[],log:[],xp:0,quests:w.quests.length?w.quests:quests.slice(0,3).map(([t,x])=>[t,x]),qn:3,why:{}}
}
function start(me){
let posts=[1,2,3,4,0,11,...Array.from({length:24},(_,i)=>i).filter(i=>![1,2,3,4,0,11].includes(i)),...Array.from({length:26},(_,i)=>i%24)].map((a,i)=>({id:i,a,text:i<24?cast[a][2]:i<48?second[a]:['The neighbourhood has changed so much since school.','Printing a little photo book this month.'][a],time:-5-i*16,likes:12+(i*137+206)%602,shares:3+i%31,art:i%9===0?i%4:null,replies:[[(a+7)%24,['Save me a print.','I’d like to see the numbers.','Talk to the people who stayed late.','I’ll bring the hard questions.','Count me in.','Interesting timing.'][i%6]],[(a+3)%24,['That light!','You’ve been waiting to say this.','There’s more to this story.','See you there.','Sending you a message.'][i%5]]]}));
return {me,time:0,seq:50,posts,followers:1284,trust:cast.map((_,i)=>i===0?82:i===2?18:36),following:[0,1,3,4,5,6],chat:{0:[[0,'You signed it! How did the team take the news?']],4:[[4,'Meridian rooftop, 9 pm. I can hold a seat for you. Check your invitation.']],3:[[3,'Could we talk on the record about your contract?']],1:[[1,'I took a shot of the skyline you might like.']],2:[[2,'Big announcement. Hope your team is ready.']],5:[[5,'Coffee in D3 this week?']]},unread:[4,0],notes:[[1,'followed you','person',1],[4,'invited you to Meridian','event',0]],seen:0,memory:{},choice:null,done:false,viewed:[],log:[],xp:0,quests:quests.slice(0,3).map(([t,x])=>[t,x]),qn:3,why:{}}
}
function note(s,a,t,d,id){s.notes.unshift([a,t,d,id]);s.seen++}
function dm(s,a,t){(s.chat[a]??=[]).push([a,t]);if(!s.unread.includes(a))s.unread.push(a);note(s,a,'sent you a message','chat',a)}
function bond(s,i,v,why){s.trust[i]=Math.max(0,Math.min(100,s.trust[i]+v));if(why)(s.why??={})[i]=[v,why]}
function add(s,a,text,likes=0,replies=[]){let p={id:s.seq++,a,text,likes,replies,time:s.time,shares:0};s.posts.unshift(p);return p}
// ai = optional {tone,reactions,dm,story,followers,changes:[[a,delta,why]],done:[quest index],quests:[[text,xp]]} from Claude; scripted otherwise
function publish(s,t,ai){
upgrade(s);
let hot=ai?ai.tone==='hot':/fake|lie|hate|jealous|rival|only|success|wrong|scam|fraud|steal|stole|copy|liar|betray|cancel|كذب|نجاح/i.test(t),kind=ai?ai.tone==='kind':/thank|love|proud|شكرا|grateful/i.test(t),work=/contract|launch|team|company/i.test(t),q=t.includes('?');
let n=castOf(s).length,responses=ai?.reactions.length?ai.reactions:s.cast?[[s.seq%n,plain[s.seq%plain.length]]]:hot?[[2,'Subtle. Care to put a name to that?'],[3,'That’s quite a claim. Is there a story here?']]:kind?[[0,'We’ve come a long way from that tiny office.'],[1,'This made my day 🤍']]:work?[[4,'What’s the next milestone?'],[2,'Let’s see the results first.']]:q?[[1,'I’d ask Omar. He always has an opinion.']]:[[5,['Catch me up over coffee?','I’ll take your word for it.','You’ve been quiet lately. Good to see you here.'][s.seq%3]]];
let p=add(s,-1,t,hot?91:kind?46:9+s.seq%21,responses);
for(let [a] of responses)note(s,a,'replied to your post','post',p.id);
let changes=ai?ai.changes:s.cast?[]:hot?[[2,-5,'Took the jab personally.'],[0,2,'Worried about you after that post.']]:kind?[[0,3,'Felt the gratitude.'],[1,2,'Loved the warmth of it.']]:work?[[4,2,'Likes founders who talk about delivery.'],[2,-2,'Sees another threat to Sentinel.']]:[];
for(let [a,v,r] of changes)bond(s,a,v,r);
let f=ai?ai.followers:hot?16:kind?7:2,xp=10,done=ai?ai.done:s.quests.map((_,i)=>i).filter(i=>quests.find(([q])=>q===s.quests[i][0])?.[2].test(t));
done=done.map((i,k)=>complete(s,i,ai?.quests[k]));s.xp+=xp;
p.out={f,xp:xp+done.reduce((n,[,x])=>n+x,0),changes,done,story:ai?.story||(s.cast?'Your post goes out. A few people react.':hot?'The post spreads fast. Some read it as confidence, others as a dig at Sentinel.':kind?'People share it with kind words. Your circle feels a little closer.':work?'Investors take note of the update.':'A quiet post. A few friends check in.')};
if(ai){if(ai.dm)dm(s,ai.dm[0],ai.dm[1])}else if(s.cast);
else if(hot)dm(s,0,'I saw “'+short(t)+'”. Who upset you? This stays between us.');else if(!s.posts.slice(1).some(p=>p.a===-1))dm(s,0,'Saw your first post. How are you holding up after the deal?');
s.followers+=f;return p
}
// given = optional reply text from Claude; scripted reply otherwise
function message(s,a,t,given){
let h=s.chat[a]??=[],m=s.memory[a]??=[];h.push([-1,t]);let prev=m.at(-1),ans=given;
if(ans);
else if(/remember|recall|what did i|my secret\?|تتذكر/i.test(t))ans=prev?'You told me “'+(m.findLast(x=>/secret|between us|private|سرّي/i.test(x))||prev)+'”.':'You haven’t told me anything about that yet.';
else if(/secret|private|between us|don.t tell|سرّي/i.test(t))ans=a===0?'You know me. This stays between us.':'Understood. I’ll keep that to myself.';
else if(!s.cast&&/dinner|meridian|invite/i.test(t))ans=a===4?(s.choice===null?'Your seat is still open. You can RSVP on the invitation.':s.choice===2?'Another time, then.':'See you on the terrace.'):'I heard Rami is hosting. Are you going?';
else if(/[ء-ي]/.test(t))ans=a===0?'هلا، احكيلي شو صار معك؟':'أهلًا، كيف كان يومك؟';
else ans=s.cast?plain:([['You sound like you did the night before the pitch. Walk with me?','Okay, tell me the part you left out.','I’m listening. Want advice or just company?'],['I’d love to get that on camera.','Come by the studio later?'],['Interesting. Is that the official line?','We’ll see.'],['Can I quote you on that?','When did you first hear this?'],['What do you need from me?','Let’s talk after dinner.']][a]||['What happened next?','I’ve been thinking about that too.','Let’s pick this up over coffee.']);
if(Array.isArray(ans))ans=ans[m.length%ans.length];if(!/remember|recall|what did i|my secret\?|تتذكر/i.test(t))m.push(t);
h.push([a,ans]);bond(s,a,2);return ans
}
function decide(s,k){if(s.choice!==null||!outcomes[k])return;s.choice=k;s.due=s.time+180;s.log.push(outcomes[k][0]);bond(s,k===1?0:4,k===2?-3:5,k===2?'You turned down the Meridian seat.':k===1?'You gave them a seat at Meridian.':'You accepted the Meridian invitation.');dm(s,4,['You’re on the list. Ask for me at the door.','Two seats. Make sure Omar brings his ideas.','Thanks for letting me know. I’ll offer the seat to Zaid.'][k])}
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
function advance(s,h,world,dms){
s.time+=h*60;
if(world?.length)for(let [a,text,replies] of world)add(s,a,text,12+s.seq*37%300,replies);
else for(let k=postsFor(h),n=castOf(s).length;k--;){let a=(s.seq*7+3)%n;add(s,a,s.cast?plain[s.seq%plain.length]:second[a]+' '+['#Dubai','#AfterHours','#CityLife'][s.seq%3],12+s.seq%40,[[(a+1)%n,'Just saw this. Call me?']])}
if(dms)for(let [a,t] of dms)dm(s,a,t);
else if(h>=3){let a=close(s)[s.seq%3];dm(s,a,first[s.seq%first.length])}
if(!s.done&&s.choice!==null&&s.time>=s.due){s.done=true;let [,story,msg,i,n]=outcomes[s.choice];s.followers+=n;s.log.push(story);dm(s,i,msg);bond(s,i,4,story);upgrade(s).xp+=50;add(s,11,['A new partnership may be taking shape at Meridian.','Two childhood friends stole the show at dinner.','Zaid took the final seat at Meridian tonight.'][s.choice],86);note(s,11,'covered the Meridian dinner','event',0)}
}
// A sudden event. e = optional {title,story,followers,posts:[[a,text,replies]],dm:[a,text]|null,changes:[[a,delta,why]]} from Claude.
function happen(s,e){
upgrade(s);let n=castOf(s).length;
if(!e){let [title,story,msg]=dramas[s.seq%dramas.length],a=(s.seq*5+1)%n,b=close(s).find(x=>x!==a);e={title,story,followers:30,posts:[[a,story,[[b,'Wait, what?']]]],dm:[b,msg],changes:[[a,-2,'Started the talk about you.']]}}
for(let [a,t,r] of e.posts)add(s,a,t,40+s.seq*29%400,r);
if(e.dm)dm(s,e.dm[0],e.dm[1]);
for(let [a,v,r] of e.changes)bond(s,a,v,r);
s.followers+=e.followers;s.xp+=20;s.log.push(e.title);
if(e.posts[0])note(s,e.posts[0][0],'posted about you','post',s.posts[0].id);
return {f:e.followers,xp:20,changes:e.changes,done:[],story:e.title+'. '+e.story}
}
// The player replies to a post. ai = optional [[a,text]] replies from Claude; the author answers otherwise.
function comment(s,id,t,ai){
let p=s.posts.find(p=>p.id===id);p.replies.push([-1,t]);if(p.a<0)return p;bond(s,p.a,2);
for(let [a,r] of ai?.length?ai:[[p.a,s.cast?['Fair point.','Ha, maybe.','Tell me more.'][s.seq%3]:['I’ll save you a seat.','Let me send you the details.','Care to explain?','Can we talk on record?','Let’s discuss it over dinner.'][p.a]||'I’ll keep that in mind.']]){p.replies.push([a,r]);if(a!==p.a)note(s,a,'replied to you','post',id)}
return p
}
function rewind(db){if(!db.checkpoint)return;db.future=structuredClone(db.s);db.s=db.checkpoint;db.checkpoint=null}
if(typeof module!=='undefined')module.exports={cast,castOf,create,start,happen,comment,publish,message,decide,advance,rewind,postsFor,upgrade,level,goalPct,goal};
