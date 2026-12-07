const test=require('node:test'),assert=require('node:assert/strict'),{cast,start,publish,message,advance}=require('./engine');
const world=()=>start({name:'Mo',handle:'mo',avatar:0,bio:'Founder'});
test('population and conversation seeds',()=>{const s=world();assert.equal(cast.length,24);assert.equal(s.posts.length,50);assert.equal(s.posts.flatMap(p=>p.replies).length,100);assert.equal(Object.keys(s.chat).length,6)});
test('controversy changes exposure, trust and inbox',()=>{let s=world(),p=publish(s,'Fake friends only love success');assert.equal(p.replies[0][0],2);assert.ok(s.trust[2]<18);assert.match(s.chat[0].at(-1)[1],/Fake/);assert.equal(s.followers,1300)});
test('private recall survives save and stays out of public channels and other worlds',()=>{let s=world();message(s,0,'Secret: blue falcon');s=JSON.parse(JSON.stringify(s));message(s,0,'hello');assert.match(message(s,0,'remember?'),/blue falcon/);assert.doesNotMatch(message(s,2,'remember?'),/falcon/);assert.doesNotMatch(JSON.stringify([s.posts,s.notes,world()]),/falcon/)});
test('simulated time generates independent activity and unique posts',()=>{let s=world();for(let i=0;i<20;i++)advance(s,3);assert.equal(new Set(s.posts.map(p=>p.id)).size,70);assert.equal(s.time,3600)});
test('Claude replies replace scripted ones and model output is sanitised',()=>{
 const {clean}=require('./ai');let s=world();
 assert.equal(message(s,3,'hi','Off the record?'),'Off the record?');assert.equal(s.chat[3].at(-1)[1],'Off the record?');
 const ai=clean({tone:'hot',reactions:[{character:5,text:' Bold. '},{character:5,text:'dup'},{character:99,text:'ghost'},{character:1.5,text:'x'},{character:7,text:''}]});
 assert.deepEqual(ai,{heat:0,tone:'hot',reactions:[[5,'Bold.']],buzz:[],dm:null,story:'',followers:0,changes:[],stats:{Clout:0,Networking:0,Sass:0,Humor:0,Aura:0},done:[],quests:[]});assert.equal(clean({tone:'evil'}).tone,'neutral');
 let p=publish(s,'nice day',ai);assert.deepEqual(p.replies,[[5,'Bold.']]);assert.equal(s.chat[0].length,1);
});
test('check-in DM comes from Claude when given, and the scripted one never cuts a word',()=>{
 const {clean}=require('./ai');let s=world(),long='Fake friends always show up again once you start winning big this year';
 publish(s,long);assert.match(s.chat[0].at(-1)[1],/start winning…”/);
 s=world();publish(s,'Funny how people change',clean({tone:'hot',reactions:[],dm:{character:1,text:'You okay?'}}));
 assert.equal(s.chat[1].at(-1)[1],'You okay?');assert.equal(s.chat[0].length,1);assert.equal(s.trust[2],18);
 assert.equal(clean({tone:'hot',reactions:[],dm:{character:0,text:''}}).dm,null);
});
test('advancing time adds more posts for longer gaps, or Claude posts when given',()=>{
 const {postsFor}=require('./engine');let s=world();
 assert.deepEqual([1,3,24].map(postsFor),[1,1,6]);
 advance(s,24);assert.equal(s.posts.length,56);
 advance(s,3,[[4,'Tables set for Friday.',[[6,'Save me a spot.']]],[9,'Courtyard sketches today.',[]]]);
 assert.equal(s.posts.length,58);assert.equal(s.posts[0].text,'Courtyard sketches today.');assert.deepEqual(s.posts[1].replies,[[6,'Save me a spot.']]);
});
test('relationships are bounded',()=>{let s=world();for(let i=0;i<60;i++)message(s,0,'Hello');assert.equal(s.trust[0],100)});
test('posts give XP, finish side quests and explain relationship changes',()=>{
 const {clean}=require('./ai'),{upgrade,level,goalPct}=require('./engine');let s=world();
 let p=publish(s,'Thank you to the team, we did it. Join us tonight?');
 assert.deepEqual(p.out.done.map(q=>q[0]),['Thank someone in public','Ask your followers a question']);
 assert.equal(s.xp,60);assert.equal(p.out.xp,60);assert.equal(s.quests.length,3);assert.ok(!s.quests.some(([t])=>p.out.done.some(([d])=>d===t)));
 assert.deepEqual(s.why[0],[3,'Felt the gratitude.']);assert.equal(s.trust[0],85);
 publish(s,'Fake friends only love success');assert.equal(s.why[2][0],-5);assert.equal(level(s),2);assert.equal(goalPct(s),11);assert.deepEqual(s.quests.map(q=>q[0]),['Tease your next launch','Share a win from your team','Post about the city at night']);
 const ai=clean({tone:'hot',reactions:[],dm:{character:0,text:''},story:' It blew up. ',followers:99999,changes:[{character:3,delta:40,reason:'Smells a story.'},{character:3,delta:1,reason:'dup'},{character:50,delta:2,reason:'x'},{character:4,delta:0,reason:'none'}],done:[1,1,7,-1],quests:[{text:'Give Nadia an interview',xp:500},{text:'extra',xp:5}]},3);
 assert.deepEqual([ai.story,ai.followers,ai.changes,ai.done,ai.quests],['It blew up.',5000,[[3,10,'Smells a story.']],[1],[['Give Nadia an interview',100]]]);
 let before=s.quests[1][0],xp=s.xp;p=publish(s,'anything',ai);
 assert.equal(s.quests[1][0],'Give Nadia an interview');assert.equal(p.out.done[0][0],before);assert.equal(s.xp,xp+10+p.out.done[0][1]);assert.equal(s.why[3][1],'Smells a story.');
 let old=world();for(const k of ['xp','quests','qn','why'])delete old[k];upgrade(old);assert.equal(old.xp,0);assert.equal(old.quests.length,3);publish(old,'hello?');assert.equal(old.xp,30);
});
test('a custom world uses its own cast offline and with Claude, and never Dubai lines',()=>{
 const {create,castOf}=require('./engine'),{clean}=require('./ai');
 const w={name:'London Lights',setting:'Music scene in London',goal:'Headline Wembley',followers:900,cast:Array.from({length:10},(_,i)=>['Star '+i,'Singer · London','First post '+i,i*10]),dms:[[3,'Studio tonight?']],quests:[['Drop a teaser',40]]};
 let s=create({name:'Mo',handle:'mo',avatar:0,bio:'Artist'},w);
 assert.equal(castOf(s).length,10);assert.deepEqual(s.trust,Array(10).fill(0));assert.deepEqual(s.chat,{});assert.deepEqual(s.following,[]);assert.equal(s.goal,'Headline Wembley');assert.deepEqual(s.quests,[['Drop a teaser',40]]);
 let p=publish(s,'Fake friends only love success');message(s,3,'dinner at meridian?');for(let i=0;i<5;i++)advance(s,24);
 const all=JSON.stringify(s);assert.doesNotMatch(all,/Sentinel|Meridian rooftop|Omar|Zaid|#Dubai/);assert.ok(s.posts.every(p=>p.a<10&&p.replies.every(([a])=>a<10)));assert.deepEqual(p.out.changes,[]);
 const ai=clean({tone:'kind',reactions:[{character:9,text:'Love it'},{character:12,text:'ghost'}],dm:{character:2,text:'Proud of you'},changes:[{character:11,delta:3,reason:'x'}],done:[],quests:[]},1,castOf(s));
 assert.deepEqual(ai.reactions,[[9,'Love it']]);assert.deepEqual(ai.changes,[]);publish(s,'thanks all',ai);assert.equal(s.chat[2].at(-1)[1],'Proud of you');
});
test('the world moves on its own: first messages, events and replies on posts',()=>{
 const {happen,comment,incident}=require('./engine');let s=world(),before=s.chat[0].length;
 advance(s,1);assert.equal(s.chat[0].length,before);advance(s,3);assert.equal(Object.values(s.chat).flat().length,7);
 let n=Object.values(s.chat).flat().length;advance(s,3,[],[[7,'Run tomorrow?']]);assert.equal(Object.values(s.chat).flat().length,n+1);assert.equal(s.chat[7][0][1],'Run tomorrow?');
 advance(s,3,[],[]);assert.equal(Object.values(s.chat).flat().length,n+1);
 let f=s.followers,e=incident(s);assert.equal(e.choices.length,3);let o=happen(s,{title:e.title,k:0});assert.equal(s.followers,f+60);assert.equal(o.xp,20);assert.ok(o.story.length>20);assert.equal(s.notes[0][1],'posted about you');assert.ok(o.changes[0][1]<0);
 o=happen(s,{title:'Leak',story:'Your deck leaked.',followers:-40,posts:[[3,'Who leaked it?',[[2,'Not me.']]]],dm:[0,'Call me now.'],changes:[[2,-4,'Suspected of the leak.']]});
 assert.equal(s.posts[0].text,'Who leaked it?');assert.equal(s.chat[0].at(-1)[1],'Call me now.');assert.deepEqual(s.why[2],[-4,'Suspected of the leak.']);assert.equal(o.story,'Leak. Your deck leaked.');
 let p=s.posts.find(p=>p.a===4),t=s.trust[4];comment(s,p.id,'See you there');assert.deepEqual(p.replies.slice(-2),[[-1,'See you there'],[4,'Glad you’re coming. I’ll send the details before we meet.']]);assert.equal(s.trust[4],t+2);
 comment(s,p.id,'Again',[[4,'Sure.'],[6,'Me too!']]);assert.deepEqual(p.replies.slice(-3),[[-1,'Again'],[4,'Sure.'],[6,'Me too!']]);assert.equal(s.notes[0][0],6);
});
test('added characters, chemistry and outside accounts',()=>{
 const {addPerson,castOf,who,acct}=require('./engine');let s=world(),n=castOf(s).length;
 let a=addPerson(s,['Maya Lee','Singer · LA','New single Friday.'],'Rival');
 assert.equal(a,n);assert.equal(castOf(s).length,n+1);assert.equal(s.trust[a],20);assert.equal(s.chem[a],'Rival');assert.equal(s.posts[0].a,a);
 let p=publish(s,'Big news tonight',{tone:'hot',reactions:[['Fame Drop','Wow.']],buzz:[['Fame Drop','They just announced it.']],dm:null,story:'',followers:10,changes:[],done:[],quests:[]});
 let k=acct(s,'Fame Drop');assert.equal(k,1000);assert.deepEqual(who(s,k)[0],'Fame Drop');assert.equal(s.posts[0].a,k);assert.equal(p.replies[0][0],k);assert.equal(s.crowd.length,1);
});
test('skills, milestones, blocking, plans and follower counts',()=>{
 const {milestone,plan,due,hangout,happen,fans,example,addPerson}=require('./engine');let s=world();
 let p=publish(s,'Thank you all, haha, what a week?');assert.ok(p.out.stats.Humor>0&&p.out.stats.Networking>0);assert.equal(s.stats.Humor,13);
 let m=milestone(s);assert.deepEqual(m.map(x=>x[0]),['Follow 3 people','Make your first post','Get your first reply']);assert.equal(milestone(s).length,0);
 let a=2;while(s.trust[a]>5)publish(s,'Some people are fake and jealous of my success');
 assert.ok(s.blocked.includes(a));assert.equal(s.notes.find(n=>n[1]==='blocked you')[0],a);
 for(let k=0;k<5&&s.blocked.includes(a);k++)advance(s,24,[],[]);assert.ok(!s.blocked.includes(a));assert.equal(s.notes[0][1],'unblocked you');
 let day=1+Math.floor((s.time+1080)/1440);plan(s,day+1,'Beach day with friends',[0,1]);assert.equal(due(s).length,0);
 advance(s,24,[],[]);let d=due(s);assert.equal(d.length,1);assert.equal(s.plans.length,0);
 let t=s.trust[0],o=happen(s,hangout(s,d[0]));assert.equal(s.trust[0],t+3);assert.match(o.story,/Beach day/);
 let b=addPerson(s,['Big Star','Singer','Hi.',50,2500000],'Friend');assert.equal(fans(s,b),2500000);assert.equal(fans(s,3),fans(s,3));assert.ok(fans(s,3)>1000);
 assert.match(example('Ask your followers a question'),/\?/);assert.ok(example('Unknown quest').length>10);
});
test('celebrity catalog, preset worlds and no dinner',()=>{
 const {celebs,presets,groups}=require('./celebs'),{preset,star,castOf,fans}=require('./engine'),ai=require('./ai');
 assert.ok(celebs.length>=100);assert.equal(new Set(celebs.map(c=>c[0])).size,celebs.length);
 for(let c of celebs){assert.ok(groups[c[2]],c[0]);assert.ok(c[3]>0&&c[4]&&c[5],c[0])}
 presets.forEach((_,k)=>{
  const s=preset({name:'Me',handle:'me',bio:'x',avatar:0},k),c=castOf(s);
  assert.ok(c.length>=11);
  assert.equal(s.posts.filter(p=>p.id<c.length).length,c.length);
  assert.equal(new Set(s.posts.map(p=>p.id)).size,s.posts.length);
  assert.ok(s.posts.filter(p=>p.id>=c.length).every(p=>p.time<=-2880&&star(c[p.a][0])));
  const ronaldo=c.findIndex(([name])=>name==='Cristiano Ronaldo');
  if(ronaldo>=0)assert.equal(s.posts.filter(p=>p.a===ronaldo).length,3);
  assert.deepEqual(s.chat,{});assert.ok(s.trust.every(x=>x===0)&&!s.following.length&&!s.blocked?.length);
  assert.ok(fans(s,3)>=1e6);
 });
 assert.equal(star('taylor swift')[0],'Taylor Swift');
 let s=world();advance(s,24);assert.doesNotMatch(JSON.stringify(s),/Meridian/);
 // the page sends [index, name, bio] for a few people; indices stay, everyone else is unknown to Claude
 let c=[];c[7]=['Taylor Swift','Singer'];c[31]=['Pop Pulse','News'];
 assert.deepEqual(ai.pick([{character:7,text:'hi'},{character:3,text:'no'}],c),[[7,'hi']]);
});

test('targeted mentions and context-aware character responses',()=>{
 const {comment,advance,resolvedMentions}=require('./engine');
 const s=world();
 const p=publish(s,'@Omar.Saif, did you see the marina opening?');
 assert.equal(p.replies[0][0],0);
 assert.match(p.replies[0][1],/marina opening/);
 assert.equal(resolvedMentions(s,'email@omar.saif is an email').size,0);
 assert.match(message(s,2,'You lied about the concert'),/lied about the concert/);
 assert.match(message(s,0,'Are you jealous I left you out?'),/I was jealous/i);
 const original=s.posts.find(post=>post.a===1);
 comment(s,original.id,'@omar.saif. What about the rehearsal?');
 assert.ok(original.replies.some(([a,t])=>a===0&&t.includes('rehearsal')));
 advance(s,3,[[0,'Good work @'+s.me.handle+'.',[]]]);
 assert.ok(s.notes.some(([a,event])=>a===0&&event==='mentioned you'));
});
test('reach follows followers and how wild the post is',()=>{
 const {heat,reach}=require('./engine');
 assert.equal(heat('hi'),0);assert.ok(reach(100,heat('hi'),3).likes<=3);
 assert.ok(heat('I got the Epstein files!!')>=7);assert.ok(reach(1300,heat('I got the Epstein files!!'),3).likes>=500);
 assert.ok(reach(95e6,heat('New song out now'),3).likes>=1e5);
 const r=reach(5e5,5,9);assert.ok(r.shares<r.likes&&r.talk<r.shares);
});
test('you can answer a commenter under your own post and they reply',()=>{
 const {comment,accountHandle,castOf}=require('./engine');let s=world();
 const p=publish(s,'New chapter starts today');const a=p.replies.find(([x])=>x>=0&&x<1000)[0];
 comment(s,p.id,'@'+accountHandle(s,a)+' thank you, means a lot');
 const last=p.replies.at(-1);assert.equal(last[0],a);assert.ok(last[1].length>0);
 assert.equal(p.replies.at(-2)[0],-1);
});
test('stars have a story photo that is not their avatar, and covers for every field',()=>{
 const {celebs,starStory,starCovers}=require('./celebs');
 for(const c of celebs)if(starStory[c[0]])assert.notEqual(starStory[c[0]],c[4],c[0]);
 for(const k of ['music','sport','city','creators'])assert.ok(starCovers[k].length>=4,k);
 assert.ok(Object.keys(starStory).length>=40);
});
