const $=q=>document.querySelector(q),app=$('#app'),modal=$('#modal'),key='alter.afterhours.1';
let db={},page='home',idx=-1,tab=0,avatar=0,theme='dark',timer,volatile=false;
try{db=JSON.parse(localStorage.getItem(key))||{};theme=localStorage.getItem('alter.theme')||'dark'}catch{volatile=true}
let s=db.s,others=[];
try{others=JSON.parse(localStorage.getItem('alter.worlds'))||[]}catch{}
const C=()=>castOf(s),wd=w=>({name:w.name,setting:w.setting,goal:w.goal,cast:castOf(w).map(([n,b],i)=>[n,b+(w.chem?.[i]?' · the player\'s '+w.chem[i].toLowerCase():'')+(w.blocked?.includes(i)?' · has blocked the player':'')])});
// Posts for Claude: outside accounts go as -2 with their name in the text.
const recent=(w,n)=>w.posts.slice(0,n).map(p=>p.a>=1000?[-2,w.crowd[p.a-1000]+': '+p.text]:[p.a,p.text]),thread=(w,r)=>r.map(([a,t])=>a>=1000?[-2,w.crowd[a-1000]+': '+t]:[a,t]);
let pending=null;
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths={home:'M3 10L12 3L21 10V21H15V14H9V21H3Z',explore:'M21 21L16 16 M18 10A8 8 0 1 1 2 10A8 8 0 0 1 18 10',create:'M12 4V20M4 12H20',messages:'M21 4H3V18H7V22L13 18H21Z M7 9H17M7 13H13',profile:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7 M4 21Q4 14 12 14T20 21',notes:'M5 10C5 0 19 0 19 10L21 17H3ZM10 20Q12 23 14 20',time:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L16 14',back:'M20 12H4M11 5L4 12L11 19',arrow:'M4 12H20M13 5L20 12L13 19',close:'M6 6L18 18M18 6L6 18',like:'M12 21L4 13C-3 5 7 0 12 7C17 0 27 5 20 13Z',repost:'M3 12V7H19L15 3M21 12V17H5L9 21',save:'M6 3H18V21L12 17L6 21Z',theme:'M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z',event:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7',rewind:'M4 4V10H10M4 10A9 9 0 1 1 5 17',send:'M2 10L22 2L14 22L11 13ZM11 13L22 2',edit:'M4 20L5 15L17 3L21 7L9 19Z',progress:'M12 3L14.5 9H21L16 13L18 20L12 16L6 20L8 13L3 9H9.5Z'};
const icon=(n,w=21)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${paths[n]}"/></svg>`;
const btn=(act,txt,cl='',label='')=>`<button type="button" data-a="${act}" class="${cl}" ${label?'aria-label="'+label+'" title="'+label+'"':''}>${txt}</button>`;
const codeLogo='<div class="logo"><svg width="31" height="29" viewBox="0 0 32 30"><path fill="currentColor" d="M0 28L14 2H20L7 28ZM17 13L21 6L32 28H14L17 22H22Z"/></svg>ALTER</div>';
// Claude replies only when served by `npm run dev` with a key; the standalone file stays scripted.
let aiOn=false,busy=false;
if(typeof location!=='undefined'&&location.protocol.startsWith('http'))fetch('/api/status').then(r=>r.json()).then(j=>{aiOn=!!j.ai;if(s)render()}).catch(()=>{});
async function claude(path,body){try{let r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(r.ok)return await r.json()}catch{}toast('Claude unavailable · scripted reply used');return null}
function toast(t){$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3200)}
// The event the player must answer, with its choices and a free answer.
function situation(){let e=pending;pop(esc(e.title),'<div class="art wide" style="'+scene(3)+'"></div><p>'+esc(e.story)+'</p>'+e.choices.map((c,k)=>btn('pick:'+k,esc(c)+icon('arrow',17),'option')).join('')+'<form id="pick"><label for="own">Write my own response</label><textarea id="own" required maxlength="300" dir="auto"></textarea><button class="primary full">Respond</button></form>'+btn('drama',icon('rewind')+' Something else','option'))}
function answer(choice,k){let e=pending,w=s;if(!e||!choice)return;
 const show=r=>{pending=null;db.undo=structuredClone(w);let o=happen(w,r||{title:e.title,k:k<3?k:0});tab=0;go('home');outcomeView(o,'event')};
 if(!aiOn)return show();if(busy)return toast('Waiting for a reply…');busy=true;toast('People are reacting…');
 claude('resolve',{event:{title:e.title,story:e.story},choice,me:w.me,trust:w.trust,followers:w.followers,posts:recent(w,12),world:wd(w)}).then(r=>{busy=false;show(r)})}
// Fills the composer with a post for side quest k: Claude's, or a ready-made one offline.
function hint(k){let q=s.quests[k]?.[0],box=$('#publish textarea');if(!q||!box)return;if(!aiOn){box.value=example(q);return box.focus()}
 if(busy)return toast('Waiting for a reply…');busy=true;box.placeholder='Writing…';claude('suggest',{quest:q,me:s.me,posts:recent(s,8),world:wd(s)}).then(r=>{busy=false;box.value=r?.text||example(q);box.focus()})}
// Plan a day: when, who, what. It happens when that day comes.
function planView(){let d=today(s),people=close(s).filter(a=>!s.blocked.includes(a)).slice(0,8);pop('Plan something','<form id="plan"><label for="what">What are you planning?</label><textarea id="what" required maxlength="300" dir="auto" placeholder="e.g. Studio session, then dinner at the marina"></textarea><label for="day">When</label><select id="day">'+[1,2,3,7].map(k=>'<option value="'+(d+k)+'">'+(k===1?'Tomorrow':'In '+k+' days')+' · Day '+(d+k)+'</option>').join('')+'</select><label>Who is coming</label><div class="who">'+people.map(a=>'<label class="pick"><input type="checkbox" value="'+a+'"> '+name(a)+'</label>').join('')+'</div><button class="primary full">Add to schedule</button></form>'+(s.plans.length?'<h3>Coming up</h3>'+s.plans.map(([day,w,p])=>'<p class="quest">Day '+day+' · '+esc(w)+(p.length?' · with '+p.map(name).join(', '):'')+'</p>').join(''):''))}
// Runs the first plan that is due, after time passes.
function runPlans(w){let [p]=due(w);if(!p)return false;let names=p[2].map(a=>who(w,a)[0]).join(', ');
 const show=r=>{db.undo=structuredClone(w);let o=happen(w,r||hangout(w,p));save();render();outcomeView(o,'plan')};
 if(!aiOn){show();return true}busy=true;toast('Your plan is happening…');
 claude('resolve',{event:{title:'Your plan: '+short(p[1],40),story:'Day '+p[0]+'. The player planned: '+p[1]+(names?'. With '+names+'.':'')},choice:p[1],me:w.me,trust:w.trust,followers:w.followers,posts:recent(w,12),world:wd(w)}).then(r=>{busy=false;show(r)});return true}
// Pictures stay in this browser: resized to 160 px and saved with the game.
function upload(input){let f=input.files[0],a=Number(input.dataset.pic);if(!f)return;let img=new Image();img.onload=()=>{let c=document.createElement('canvas'),k=160/Math.min(img.width,img.height);c.width=c.height=160;c.getContext('2d').drawImage(img,(160-img.width*k)/2,(160-img.height*k)/2,img.width*k,img.height*k);URL.revokeObjectURL(img.src);(s.pics??={})[a]=c.toDataURL('image/jpeg',.82);save();render();toast('Photo saved')};img.onerror=()=>toast('That file is not an image');img.src=URL.createObjectURL(f)}
function save(){let m=s&&s.stats&&milestone(s);if(m?.length)setTimeout(()=>toast('Milestone · '+m.map(x=>x[0]).join(', ')+' · +'+m.reduce((n,x)=>n+x[1],0)+' XP'),400);try{localStorage.setItem(key,JSON.stringify(db));localStorage.setItem('alter.worlds',JSON.stringify(others));localStorage.setItem('alter.theme',theme);volatile=false}catch{volatile=true;toast('Storage unavailable. Keep this tab open.')}}
const name=a=>a===-1?esc(s.me.name):esc(who(s,a)[0]),handle=a=>a===-1?esc(s.me.handle):name(a).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'.').replace(/^\.|\.$/g,''),pic=(a,w)=>s.pics?.[a]?'<img class="face" src="'+s.pics[a]+'" width="'+w+'" height="'+w+'" alt="">':a>=1000?'<span class="face mono" style="width:'+w+'px;height:'+w+'px;font-size:'+(w*.42)+'px">'+name(a)[0].toUpperCase()+'</span>':face(a<0?s.me.avatar:a,w);
const person=(a,w=44)=>btn('person:'+a,pic(a,w),'portrait','View '+(a===-1?'your profile':name(a)));
const row=(a,t,action='person:'+a,extra='')=>btn(action,pic(a,45)+'<span class="grow"><b>'+name(a)+'</b><small dir="auto">'+esc(t)+'</small></span>'+extra,'row');
const clock=()=>{let t=s.time+1080;return 'Day '+(1+Math.floor(t/1440))+' · '+(Math.floor(t/60)%12||12)+':'+String(t%60).padStart(2,'0')+(t%1440>=720?' PM':' AM')};
const scene=(seed=0)=>'background-image:url('+skyline(seed)+')';
function welcome(){
app.innerHTML=`<div class="welcome"><section class="cover" style="${scene()}">${codeLogo}<div><span class="tag">CHAPTER 01 &nbsp; / &nbsp; UAE</span><h1>Dubai<br>After Hours</h1><p>You just landed the deal of your career. Now a private dinner could change who gets the credit.</p></div></section><section class="entry"><form id="join"><div class="eyebrow">ALTER &nbsp; / &nbsp; LIVE ANOTHER LIFE</div><h2>Create your persona</h2><p>Meet the city as someone new.</p><label>Choose a portrait</label><div class="avatars">${[0,1,2,3,4,5].map(i=>btn('avatar:'+i,face(i,52),i===avatar?'picked':'','Portrait '+(i+1))).join('')}</div><label for="name">Display name</label><input id="name" maxlength="28" placeholder="Your name" required autocomplete="off" dir="auto"><label for="handle">Username</label><input id="handle" maxlength="22" pattern="[A-Za-z0-9_.]{1,22}" placeholder="your.handle" required autocomplete="off"><label for="bio">Bio</label><input id="bio" maxlength="110" value="Cybersecurity founder · Dubai" dir="auto"><button class="primary full">Enter Dubai ${icon('arrow')}</button><small class="center">Local simulation · Fictional cast · No API key</small></form></section></div>`;
$('#name').oninput=e=>{if(!$('#handle').dataset.edited)$('#handle').value=e.target.value.toLowerCase().trim().replace(/\s+/g,'.').replace(/[^a-z0-9_.]/g,'').slice(0,22)};
$('#handle').oninput=e=>e.target.dataset.edited='yes'
}
function pop(title,body){modal.innerHTML='<header><h3>'+title+'</h3>'+btn('close',icon('close'),'','Close')+'</header>'+body;if(!modal.open)modal.showModal();modal.querySelector('textarea')?.focus()}
function eventCard(){return btn('event','<span class="invitepic" style="'+scene(2)+'"></span><span class="grow"><small>'+(s.done?'Dinner recap':s.choice===null?'Private invitation':'RSVP sent')+'</small><b>Meridian rooftop</b></span>'+icon('arrow',18),'invite')}
function eventView(){pop('Meridian rooftop','<div class="art wide" style="'+scene(2)+'"></div><p>Rami has a seat for you at a private dinner above the city. Your rival Zaid is waiting for a cancellation.</p>'+(s.choice===null?'<small>A checkpoint will be saved before your choice.</small>'+outcomes.map(([t],k)=>btn('choose:'+k,t+icon('arrow',17),'option')).join(''):'<b>'+outcomes[s.choice][0]+'</b><p>'+(s.done?outcomes[s.choice][1]:'Advance three hours to see how the evening goes.')+'</p>'+btn('time',icon('time')+' Advance time','primary')+btn('rewind',icon('rewind')+' Rewind decision','option')))}
function timeView(){pop('Your timeline','<p>'+clock()+' · '+esc(s.name||'Dubai')+'</p>'+btn('plan',icon('event',18)+' Plan something'+(s.plans.length?' · '+s.plans.length+' coming up':''),'option')+[1,3,24].map(h=>btn('advance:'+h,'Advance '+(h===24?'one day':h+' hour'+(h>1?'s':''))+icon('arrow',17),'option')).join('')+btn('worlds','Worlds · '+esc(s.name||'Dubai After Hours')+icon('arrow',17),'option')+(s.cast?'':btn('event','Meridian dinner '+icon('event'),'option'))+(db.checkpoint?btn('rewind',icon('rewind')+' Rewind dinner decision','option'):'')+(db.future?btn('swap','Switch to saved branch · '+(outcomes[db.future.choice]?.[0]||'Before dinner'),'option'):'')+btn('theme',icon('theme')+' Use '+(theme==='dark'?'light':'dark')+' mode','option')+'<small>'+(volatile?'Storage unavailable':'Autosaved in this browser')+' · Local simulation</small>')}
function ago(p){let m=s.time-p.time;return m<1?'now':m<60?m+'m':m<1440?Math.floor(m/60)+'h':Math.floor(m/1440)+'d'}
function post(p,open=false){
let a=p.a,k=':'+p.id;
return `<article>${p.shared?'<small>↻ You reposted</small>':''}<div class="by">${person(a)}<div class="grow">${btn('person:'+a,'<b>'+name(a)+'</b>'+(a>=0&&a<6?'<span class="verified">✓</span>':''))}<small>@${handle(a)} · ${ago(p)}</small></div>${btn('save'+k,icon('save',18),p.saved?'on':'','Bookmark')}</div><div class="copy" dir="auto">${esc(p.text)}</div>${p.art!=null?btn('post'+k,'<span class="art" style="'+scene(p.art)+'"></span>','photo','Open post'):''}<div class="actions">${btn('like'+k,icon('like',19)+num(p.likes+(p.liked?1:0)),p.liked?'heart':'','Like')}<small>${num(views(p))} views</small>${btn('post'+k,icon('messages',18)+p.replies.length,'','Replies')}${btn('repost'+k,icon('repost',20)+(p.shares+(p.shared?1:0)),p.shared?'on':'','Repost')}</div>${open&&p.out?outcomeHtml(p.out):''}${open?p.replies.map(([i,t])=>'<div class="comment">'+person(i,32)+'<div><b>'+name(i)+'</b><div dir="auto">'+esc(t)+'</div></div></div>').join(''):''}</article>`
}
const num=n=>Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(n),views=p=>p.likes*31+p.replies.length*140+p.id*97%500+40;
const bar=n=>'<div class="bar"><i style="width:'+n+'%"></i></div>',signed=v=>'<span class="'+(v<0?'down':'up')+'">'+(v>0?'+':'')+v+'</span>';
// What a post did: followers, XP, who changed their mind about you and why, quests finished.
function outcomeHtml(o){return '<div class="outcome"><p><b>'+signed(o.f)+' followers</b> · <b>+'+o.xp+' XP</b></p><p>'+esc(o.story)+'</p>'+(o.stats&&Object.keys(o.stats).length?'<p class="skills">'+Object.entries(o.stats).map(([k,v])=>k+' '+signed(v)).join(' · ')+'</p>':'')+o.changes.map(([a,v,r])=>row(a,r,'person:'+a,signed(v))).join('')+o.done.map(([t,x])=>'<p class="quest">✓ '+esc(t)+' <b>+'+x+' XP</b></p>').join('')+'</div>'}
function outcomeView(o,what='post'){pop('Outcome',outcomeHtml(o)+(db.undo?btn('undo',icon('rewind')+' Undo this '+what,'option'):''))}
// Notifications about the same thing are grouped: "Omar, Layla and 2 others replied to your post".
function inbox(){let g=new Map();for(let [a,t,d,i] of s.notes){let k=t+'|'+d+'|'+i;if(!g.has(k))g.set(k,{who:[],t,d,i});let x=g.get(k);if(!x.who.includes(a))x.who.push(a)}
return [...g.values()].map(({who,t,d,i})=>btn(d+':'+i,'<span class="stack">'+who.slice(0,3).map(a=>pic(a,40)).join('')+'</span><span class="grow"><b>'+(who.length<3?who.map(name).join(' and '):name(who[0])+', '+name(who[1])+' and '+(who.length-2)+' other'+(who.length>3?'s':''))+'</b><small>'+t+'</small></span>','row')).join('')||'<p class="empty">Nothing yet.</p>'}
function progress(){let known=[...new Set([...Object.keys(s.chat),...Object.keys(s.why)].map(Number))].sort((a,b)=>s.trust[b]-s.trust[a]);
return '<div class="pad progress"><small>MAIN GOAL · LEVEL '+level(s)+'</small><h2>'+esc(s.goal||goal)+'</h2>'+bar(goalPct(s))+'<p>'+goalPct(s)+'% · '+s.xp%100+' / 100 XP to level '+(level(s)+1)+'</p><h3>Side quests</h3>'+s.quests.map(([t,x])=>'<p class="quest">'+esc(t)+' <b>+'+x+' XP</b></p>').join('')+'<h3>Skills</h3>'+stats.map(k=>'<p class="stat"><span>'+k+'</span><b>'+s.stats[k]+'</b></p>'+bar(s.stats[k])).join('')+'<h3>Milestones ('+s.miles.length+'/'+milestones.length+')</h3>'+milestones.map(([t,,x])=>'<p class="quest'+(s.miles.includes(t)?' got':'')+'">'+(s.miles.includes(t)?'✓ ':'')+esc(t)+' <b>+'+x+' XP</b></p>').join('')+'<h3>Relationships ('+known.length+')</h3></div>'+known.map(a=>row(a,s.why[a]?.[1]||C()[a][1],'person:'+a,'<span class="trust">'+s.trust[a]+'%'+(s.why[a]?' '+signed(s.why[a][0]):'')+'</span>')).join('')}
// Your saved worlds and a form to make a new one with Claude.
function worlds(){return '<div class="pad"><small>NOW PLAYING</small><h2>'+esc(s.name||'Dubai After Hours')+'</h2><p>Day '+(1+Math.floor((s.time+1080)/1440))+' · '+s.followers.toLocaleString()+' followers</p>'+others.map((d,k)=>btn('world:'+k,'<span class="grow"><b>'+esc(d.s.name||'Dubai After Hours')+'</b><small>'+d.s.followers.toLocaleString()+' followers</small></span>'+icon('arrow',17),'option')).join('')+'</div><form id="world" class="pad"><h3>New world</h3><label for="setting">World setting</label><textarea id="setting" required maxlength="1600" dir="auto" placeholder="Where and when it happens, who is in it, what is going on, and who you are there"></textarea><label for="goal">Main goal</label><input id="goal" maxlength="140" dir="auto" placeholder="e.g. Become the biggest artist in London" autocomplete="off"><button class="primary full">Create with Claude</button><small>'+(aiOn?'Takes about a minute. Your current world stays saved.':'Needs Claude replies: run npm run dev with a key in .env.')+'</small></form>'}
function feed(ps){let last=today(s);return ps.map(p=>{let d=1+Math.floor((p.time+1080)/1440),h=d<last?'<p class="day">'+(today(s)-d===1?'Yesterday':'Day '+d)+'</p>':'';last=Math.min(last,d);return h+post(p)}).join('')||'<p class="empty">Nothing here yet.</p>'}
function inputForm(id,ph){return '<form class="send" id="'+id+'"><input required maxlength="400" dir="auto" autocomplete="off" placeholder="'+ph+'" aria-label="'+ph+'"><button class="primary" aria-label="Send">'+icon('send')+'</button></form>'}
function home(){return '<div class="stories">'+(s.cast?C().map((_,i)=>i).slice(0,10):[1,4,0,3,6,5,2,7,8,9]).map(a=>btn('story:'+a,'<span>'+pic(a,53)+'</span>'+name(a).split(' ')[0],s.viewed.includes(a)?'viewed':'')).join('')+'</div><div class="quick">'+person(-1,39)+btn('create','What’s happening?','grow')+btn('drama',icon('event',19),'','Start an event')+btn('create',icon('edit',19),'','Write a post')+'</div>'+(s.cast?'':'<div class="mobileInvite">'+eventCard()+'</div>')+'<div class="tabs">'+['For you','Following','Saved'].map((t,i)=>btn('tab:'+i,t,tab===i?'active':'')).join('')+'</div>'+feed(s.posts.filter(p=>!tab||(tab===1?s.following.includes(p.a):p.saved)))}
const photo=a=>'<label class="option">Upload a photo<input type="file" accept="image/*" data-pic="'+a+'" hidden></label>';
function profile(a){return '<div class="profile"><div class="art wide" style="'+scene(1)+'"></div>'+pic(a,82)+'<h2>'+name(a)+'</h2><small>@'+handle(a)+'</small><p>'+esc(a<0?s.me.bio:who(s,a)[1])+'</p>'+(a<0?'':'<p><b>'+num(fans(s,a))+'</b> followers'+(s.blocked.includes(a)?' · <span class="down">Blocked you</span>':'')+'</p>')+photo(a)+(a>=1000?'':a<0?'<b>'+s.followers.toLocaleString()+'</b> followers &nbsp; <b>'+s.following.length+'</b> following<br>'+btn('time','Timeline & settings','option')+btn('theme','Switch theme','option'): '<label for="chem">Your chemistry</label><select id="chem" data-chem="'+a+'"><option value="">None</option>'+Object.keys(chemistry).map(k=>'<option'+(s.chem?.[a]===k?' selected':'')+'>'+k+'</option>').join('')+'</select>'+(s.facts[a]?.length?'<details><summary>What '+name(a).split(' ')[0]+' remembers ('+s.facts[a].length+')</summary>'+s.facts[a].map(f=>'<small>· '+esc(f)+'</small>').join('')+'</details>':'')+'<p>Trust '+s.trust[a]+' / 100'+(s.why[a]?'<br><small>'+signed(s.why[a][0])+' '+esc(s.why[a][1])+'</small>':'')+'</p>'+(s.blocked.includes(a)?'':btn('chat:'+a,'Message','primary'))+btn('follow:'+a,s.following.includes(a)?'Following':'Follow','secondary'))+'</div>'+feed(s.posts.filter(p=>p.a===a||a===-1&&p.shared))}
function find(q=''){return C().map(([n,t],i)=>(n+' '+t+' '+handle(i)).toLowerCase().includes(q.toLowerCase())?row(i,t):'').join('')||'<p class="empty">No people found.</p>'}
function content(){
switch(page){
case 'home':return home();
case 'explore':return '<div class="pad"><input id="search" placeholder="Search people or interests" aria-label="Search people"></div><div id="people">'+find()+'</div><form id="addp" class="pad"><h3>Add someone</h3><label for="pname">Name</label><input id="pname" required maxlength="40" dir="auto" autocomplete="off" placeholder="Anyone, real or made up"><label for="pabout">Who they are</label><input id="pabout" maxlength="300" dir="auto" autocomplete="off" placeholder="e.g. Pop star, my old classmate"><label for="pfol">Followers (optional)</label><input id="pfol" type="number" min="0" max="1000000000" inputmode="numeric" placeholder="e.g. 2500000"><label for="pchem">Chemistry</label><select id="pchem">'+Object.keys(chemistry).map(k=>'<option>'+k+'</option>').join('')+'</select><button class="primary full">Add to my world</button></form>';
case 'profile':case 'person':return profile(idx);
case 'messages':return Object.keys(s.chat).map(Number).sort((a,b)=>Number(s.unread.includes(b))-Number(s.unread.includes(a))).map(a=>row(a,s.chat[a].at(-1)[1],'chat:'+a,s.unread.includes(a)?'<i></i>':'')).join('');
case 'chat':return '<div class="chat">'+row(idx,'Private conversation')+'<div class="history">'+(s.chat[idx]||[]).map(([a,t])=>'<div dir="auto" class="bubble '+(a===-1?'mine':'')+'">'+esc(t)+'</div>').join('')+'</div>'+inputForm('dm','Write a message')+'</div>';
case 'progress':return progress();
case 'worlds':return worlds();
case 'notes':return inbox();
case 'post':return post(s.posts.find(p=>p.id===idx),true)+inputForm('reply','Write a reply')
}}
const pages={home:'Home',explore:'Explore',create:'Create',messages:'Messages',profile:'Profile',chat:'Conversation',post:'Post',person:'Profile',notes:'Notifications',progress:'Progress',worlds:'Worlds'};
function render(){
document.documentElement.dataset.theme=theme;
if(!s)return welcome();upgrade(s);
let nav=['home','explore','create','messages','progress','profile'].map(n=>btn(n,icon(n,23)+'<span>'+pages[n]+'</span>'+(n==='messages'&&s.unread.length?'<i></i>':''),(page===n?'selected ':'')+n,pages[n])).join('');
app.innerHTML=`<div class="shell"><aside>${codeLogo}<nav>${nav}</nav><div class="bottom">${btn('theme',icon('theme')+'Switch theme')}${row(-1,'@'+s.me.handle,'profile')}</div></aside><section class="main"><header>${['chat','post','person','notes'].includes(page)?btn('back',icon('back'),'','Back'):''}<h3>${pages[page]}</h3>${btn('time',icon('time',16)+clock(),'clock')}${btn('notes',icon('notes')+(s.seen?'<i></i>':''),'','Notifications')}</header>${content()}</section><section class="rail"><div class="world" style="${scene()}"><small>YOUR WORLD</small><h2>${esc(s.name||'Dubai After Hours')}</h2></div>${s.cast?'':eventCard()}${btn('worlds',icon('explore',18)+'Worlds','option')}${btn('time',icon('time',18)+'Advance time','option')}${btn('drama',icon('event',18)+'Start an event','option')}${btn('progress',icon('progress',18)+'Level '+level(s)+' · Goal '+goalPct(s)+'%','option')}<h3>In your circle</h3>${[0,1,2,4].map(a=>row(a,C()[a][1].split(' ·')[0])).join('')}<small>${aiOn?'Claude replies':'Local simulation'} · ${volatile?'Session only':'Autosaved'}</small></section></div>`;
if(page==='chat')$('.history').scrollTop=$('.history').scrollHeight;
if(page==='person'||page==='profile'){let p=$('[data-pic]');if(p)p.onchange=()=>upload(p);let c=$('[data-chem]');if(c)c.onchange=()=>{let a=Number(c.dataset.chem);if(c.value)s.chem[a]=c.value;else delete s.chem[a];save();toast(c.value?name(a)+' · '+c.value:'Chemistry cleared')}}
if(page==='explore')$('#search').oninput=e=>$('#people').innerHTML=find(e.target.value)
}
let stack=[];
function go(p,i=-1){if(['post','chat','person','notes'].includes(p)&&p!==page)stack.push([page,idx,scrollY]);else if(!['post','chat','person','notes'].includes(p))stack=[];page=p;idx=i;if(p==='chat')s.unread=s.unread.filter(a=>a!==i);if(p==='notes')s.seen=0;save();render();window.scrollTo(0,0)}
document.addEventListener('click',e=>{
let b=e.target.closest('[data-a]');if(!b)return;
let [a,n]=b.dataset.a.split(':'),i=Number(n);if(a==='hint')return hint(i);modal.close();if(a!=='undo')db.undo=null;
if(a==='close')return;
if(a==='avatar'){avatar=i;document.querySelectorAll('.avatars button').forEach((x,j)=>x.classList.toggle('picked',i===j));return}
if(a==='back'){let [p,k,y]=stack.pop()||['home',-1,0];page=p;idx=k;render();scrollTo(0,y);return}
if(a==='create')return pop('New post','<div class="chips">'+s.quests.map(([q],k)=>btn('hint:'+k,'✦ '+esc(q),'chip')).join('')+'</div><form id="publish"><textarea required maxlength="500" dir="auto" placeholder="What’s happening?" aria-label="Post text"></textarea><button class="primary full">Publish</button></form>');
if(a==='event')return eventView();
if(a==='time')return timeView();
if(a==='plan')return planView();
if(a==='story'){if(!s.viewed.includes(i))s.viewed.push(i);save();render();return pop(name(i),'<div class="story" style="'+scene(i%3)+'"><strong>'+esc(s.cast?C()[i][2]:second[i])+'</strong></div>'+btn('chat:'+i,'Message '+name(i),'option'))}
if(a==='choose'){db.checkpoint=structuredClone(s);decide(s,i);save();render();return eventView()}
if(a==='world'){let d=others.splice(i,1)[0];if(!d)return;others.push(db);db=d;s=db.s;stack=[];tab=0;go('home');toast(s.name||'Dubai After Hours');return}
if(a==='drama'){
 const w=s,show=e=>{pending=e||incident(w);save();situation()};
 if(!aiOn)return show();if(busy)return toast('Waiting for a reply…');busy=true;toast('Something is happening…');
 claude('event',{me:w.me,trust:w.trust,followers:w.followers,posts:recent(w,20),world:wd(w)}).then(e=>{busy=false;show(e)});return}
if(a==='pick')return answer(pending?.choices[i],i);
if(a==='undo'){if(db.undo){db.s=s=db.undo;db.undo=null;tab=0;go('home');toast('Post undone')}return}
if(a==='rewind'){db.futureCheckpoint=structuredClone(db.checkpoint);rewind(db);s=db.s;tab=0;go('home');toast('Decision rewound · Previous branch saved');return}
if(a==='swap'){[db.s,db.future]=[db.future,db.s];[db.checkpoint,db.futureCheckpoint]=[db.futureCheckpoint,db.checkpoint];s=db.s;tab=0;go('home');return}
if(a==='advance'){
 const step=(world,dms)=>{let before=w.done;advance(w,i,world,dms);tab=0;go('home');if(!before&&w.done)eventView();else if(!runPlans(w))toast(clock())},w=s;
 if(!aiOn)return step();
 if(busy)return toast('Waiting for a reply…');busy=true;toast('Time passes in '+(s.name||'Dubai')+'…');
 claude('life',{hours:i,count:postsFor(i),clock:clock(),me:w.me,trust:w.trust,posts:recent(w,20),world:wd(w)}).then(r=>{busy=false;step(r?.posts,r?.dms)});return}
if(a==='theme')theme=theme==='dark'?'light':'dark';
else if(a==='tab')tab=i;
else if(a==='follow'){s.following=s.following.includes(i)?s.following.filter(x=>x!==i):[...s.following,i]}
else if(['like','repost','save'].includes(a)){let p=s.posts.find(p=>p.id===i),k={like:'liked',repost:'shared',save:'saved'}[a];p[k]=!p[k];if(k!=='saved')bond(s,p.a,p[k]?1:-1);toast(p[k]?{like:'Liked',repost:'Reposted to profile',save:'Bookmarked'}[a]:'Removed')}
else return go(a,Number.isFinite(i)?i:-1);
save();render()
});
document.addEventListener('submit',e=>{
e.preventDefault();let f=e.target,t=f.querySelector('textarea,input').value.trim();if(!t)return toast('Enter some text first');
if(f.id==='join'){let h=$('#handle').value;if(cast.some((_,i)=>handle(i)===h.toLowerCase()))return toast('That handle is taken');db.s=s=start({name:t,avatar,handle:h,bio:$('#bio').value});go('home');return}
if(f.id==='pick')return answer(t,3);
if(f.id==='plan'){let people=[...f.querySelectorAll('.who input:checked')].map(x=>Number(x.value));plan(s,Number($('#day').value),t,people);save();modal.close();toast('Planned for Day '+$('#day').value);return}
if((f.id==='dm'&&s.blocked.includes(idx))||(f.id==='reply'&&s.blocked.includes(s.posts.find(p=>p.id===idx)?.a)))return toast('They have blocked you');
if(f.id==='addp'){let about=$('#pabout').value.trim(),chem=$('#pchem').value,w=s,add=c=>{let fol=Number($('#pfol').value)||c?.followers,a=addPerson(w,[t,c?.bio||(about||chem).slice(0,80),c?.post||'Just joined. Say hi.',c?.trust,fol],chem);go('person',a);toast(t+' added · '+chem)};
 if(C().some(c=>c[0].toLowerCase()===t.toLowerCase()))return toast(t+' is already here');
 if(!aiOn)return add();if(busy)return toast('Waiting for a reply…');busy=true;toast('Adding '+t+'…');
 claude('character',{name:t,about,chemistry:chem,me:w.me,world:wd(w)}).then(c=>{busy=false;add(c)});return}
if(f.id==='world'){
 if(!aiOn)return toast('Creating a world needs Claude replies');if(busy)return toast('Waiting for a reply…');busy=true;toast('Building your world…');
 claude('world',{setting:t,goal:$('#goal').value,me:s.me}).then(w=>{busy=false;if(!w)return;others.push(db);db={s:create(s.me,w)};s=db.s;stack=[];tab=0;go('home');toast('Welcome to '+w.name)});return}
if(aiOn&&(f.id==='publish'||f.id==='dm')){
 if(busy)return toast('Waiting for a reply…');busy=true;const w=s,a=idx;
 if(f.id==='publish'){modal.close();toast('Posting…');claude('react',{text:t,me:w.me,trust:w.trust,followers:w.followers,quests:w.quests.map(q=>q[0]),world:wd(w)}).then(ai=>{busy=false;db.undo=structuredClone(w);let p=publish(w,t,ai||undefined);tab=0;go('home');outcomeView(p.out)});return}
 f.querySelector('input').value='';$('.history').insertAdjacentHTML('beforeend','<div dir="auto" class="bubble mine">'+esc(t)+'</div>');toast(name(a)+' is typing…');
 claude('chat',{a,me:w.me,trust:w.trust[a],history:[...(w.chat[a]||[]),[-1,t]],posts:recent(w,12),facts:w.facts[a]||[],world:wd(w)}).then(r=>{busy=false;message(w,a,t,r?.reply);if(r?.remember)(w.facts[a]??=[]).push(r.remember),w.facts[a]=w.facts[a].slice(-12);if(r)toast('');save();render();$('#dm input')?.focus()});
 return
}
if(f.id==='publish'){db.undo=structuredClone(s);let p=publish(s,t);modal.close();tab=0;go('home');outcomeView(p.out);return}
if(f.id==='dm')message(s,idx,t);
if(f.id==='reply'){let p=s.posts.find(p=>p.id===idx);
 if(aiOn&&p.a>=0&&p.a<1000){if(busy)return toast('Waiting for a reply…');busy=true;const w=s;f.querySelector('input').value='';toast(name(p.a)+' is typing…');
  claude('reply',{post:[p.a,p.text],thread:thread(w,p.replies),text:t,me:w.me,trust:w.trust,world:wd(w)}).then(r=>{busy=false;comment(w,p.id,t,r?.replies);if(r)toast('');save();render()});return}
 comment(s,idx,t)}
save();render();f.id==='dm'?$('#dm input').focus():$('#reply input').scrollIntoView()
});
render();

