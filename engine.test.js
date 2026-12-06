const test=require('node:test'),assert=require('node:assert/strict'),{cast,start,publish,message,decide,advance,rewind}=require('./engine');
const world=()=>start({name:'Mo',handle:'mo',avatar:0,bio:'Founder'});
test('population and conversation seeds',()=>{const s=world();assert.equal(cast.length,24);assert.equal(s.posts.length,50);assert.equal(s.posts.flatMap(p=>p.replies).length,100);assert.equal(Object.keys(s.chat).length,6)});
test('controversy changes exposure, trust and inbox',()=>{let s=world(),p=publish(s,'Fake friends only love success');assert.equal(p.replies[0][0],2);assert.ok(s.trust[2]<18);assert.match(s.chat[0].at(-1)[1],/Fake/);assert.equal(s.followers,1300)});
test('private recall survives save and stays out of public channels and other worlds',()=>{let s=world();message(s,0,'Secret: blue falcon');s=JSON.parse(JSON.stringify(s));message(s,0,'hello');assert.match(message(s,0,'remember?'),/blue falcon/);assert.doesNotMatch(message(s,2,'remember?'),/falcon/);assert.doesNotMatch(JSON.stringify([s.posts,s.notes,world()]),/falcon/)});
for(let k=0;k<3;k++)test('dinner branch '+k+' only settles once and rewind restores state',()=>{let s=world(),before=structuredClone(s),db={s,checkpoint:structuredClone(s)};decide(s,k);decide(s,2-k);assert.equal(s.choice,k);advance(s,1);assert.ok(!s.done);advance(s,24);assert.equal(s.followers,[1322,1301,1280][k]);advance(s,24);assert.equal(s.log.length,2);message(s,0,'secret after dinner');rewind(db);assert.deepEqual(db.s,before);assert.equal(db.future.done,true);assert.equal(db.s.memory[0],undefined)});
test('simulated time generates independent activity and unique posts',()=>{let s=world();for(let i=0;i<20;i++)advance(s,3);assert.equal(new Set(s.posts.map(p=>p.id)).size,70);assert.equal(s.time,3600)});
test('Claude replies replace scripted ones and model output is sanitised',()=>{
 const {clean}=require('./ai');let s=world();
 assert.equal(message(s,3,'hi','Off the record?'),'Off the record?');assert.equal(s.chat[3].at(-1)[1],'Off the record?');
 const ai=clean({tone:'hot',reactions:[{character:5,text:' Bold. '},{character:5,text:'dup'},{character:99,text:'ghost'},{character:1.5,text:'x'},{character:7,text:''}]});
 assert.deepEqual(ai,{tone:'hot',reactions:[[5,'Bold.']]});assert.equal(clean({tone:'evil'}).tone,'neutral');
 let p=publish(s,'nice day',ai);assert.deepEqual(p.replies,[[5,'Bold.']]);assert.match(s.chat[0].at(-1)[1],/nice day/);
});
test('relationships are bounded',()=>{let s=world();for(let i=0;i<60;i++)message(s,0,'Hello');assert.equal(s.trust[0],100)});
