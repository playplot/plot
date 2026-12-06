const $=q=>document.querySelector(q),app=$('#app'),modal=$('#modal'),key='alter.afterhours.1';
let db={},page='home',idx=-1,tab=0,avatar=0,theme='dark',timer,volatile=false;
try{db=JSON.parse(localStorage.getItem(key))||{};theme=localStorage.getItem('alter.theme')||'dark'}catch{volatile=true}
let s=db.s,others=[];
try{others=JSON.parse(localStorage.getItem('alter.worlds'))||[]}catch{}
const C=()=>castOf(s);
// Claude only hears about the people a request is about: keep = cast indices, sent as [index, name, bio].
const wd=(w,keep)=>{let c=castOf(w);return {name:w.name,setting:w.setting,goal:w.goal,cast:[...new Set(keep||c.map((_,i)=>i))].filter(i=>c[i]).slice(0,12).map(i=>[i,c[i][0],c[i][1]+(w.chem?.[i]?' · the player\'s '+w.chem[i].toLowerCase():'')+(w.blocked?.includes(i)?' · has blocked the player':'')])}};
// The n people most likely to care: named in the text first, then news pages, strong feelings, chemistry, chats, follows and recent posters.
function relevant(w,text='',n=10){let words=new Set(String(text).toLowerCase().split(/[^\p{L}\p{N}]+/u));
 return castOf(w).map(([nm,bio],i)=>{let full=nm.toLowerCase(),first=full.split(' ')[0];
  return [(String(text).toLowerCase().includes(full)||first.length>2&&words.has(first)?100:0)+(/^News/.test(bio)?15:0)+Math.abs((w.trust[i]??36)-36)/2+(w.chem?.[i]?20:0)+(w.chat[i]?10:0)+(w.following.includes(i)?5:0)+(w.posts.slice(0,12).some(p=>p.a===i)?8:0),i]}).sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>x[1])}
// Real photos come from Wikimedia Commons (free licences) and only load when the player allows it.
let photos=localStorage.getItem('alter.photos')??'on',lang=localStorage.getItem('alter.lang')||'en';
const commons=f=>'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(f)+'?width=240',credit=f=>'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(f.replaceAll(' ','_'));
const starOf=a=>star(a<0?s?.me?.name:who(s,a)?.[0]);
// Posts for Claude: outside accounts go as -2 with their name in the text.
const recent=(w,n)=>w.posts.slice(0,n).map(p=>p.a>=1000?[-2,w.crowd[p.a-1000]+': '+p.text]:[p.a,p.text]),thread=(w,r)=>r.map(([a,t])=>a>=1000?[-2,w.crowd[a-1000]+': '+t]:[a,t]);
let pending=null;
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths={home:'M3 10L12 3L21 10V21H15V14H9V21H3Z',explore:'M21 21L16 16 M18 10A8 8 0 1 1 2 10A8 8 0 0 1 18 10',create:'M12 4V20M4 12H20',messages:'M21 4H3V18H7V22L13 18H21Z M7 9H17M7 13H13',profile:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7 M4 21Q4 14 12 14T20 21',notes:'M5 10C5 0 19 0 19 10L21 17H3ZM10 20Q12 23 14 20',time:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L16 14',back:'M20 12H4M11 5L4 12L11 19',arrow:'M4 12H20M13 5L20 12L13 19',close:'M6 6L18 18M18 6L6 18',like:'M12 21L4 13C-3 5 7 0 12 7C17 0 27 5 20 13Z',repost:'M3 12V7H19L15 3M21 12V17H5L9 21',save:'M6 3H18V21L12 17L6 21Z',theme:'M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z',event:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7',rewind:'M4 4V10H10M4 10A9 9 0 1 1 5 17',send:'M2 10L22 2L14 22L11 13ZM11 13L22 2',edit:'M4 20L5 15L17 3L21 7L9 19Z',progress:'M12 3L14.5 9H21L16 13L18 20L12 16L6 20L8 13L3 9H9.5Z',check:'M5 12L10 17L19 7',image:'M3 5H21V19H3Z M3 16L9 11L14 15L17 12L21 16 M15 8.5A1.5 1.5 0 1 1 18 8.5A1.5 1.5 0 0 1 15 8.5',views:'M4 20V12M10 20V6M16 20V10M22 20V3'};
const icon=(n,w=21)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${paths[n]}"/></svg>`;
const btn=(act,txt,cl='',label='')=>`<button type="button" data-a="${act}" class="${cl}" ${label?'aria-label="'+label+'" title="'+label+'"':''}>${txt}</button>`;
const codeLogo='<div class="logo"><svg width="31" height="29" viewBox="0 0 32 30"><path fill="currentColor" d="M0 28L14 2H20L7 28ZM17 13L21 6L32 28H14L17 22H22Z"/></svg>ALTER</div>';
// Claude replies only when served by `npm run dev` with a key; the standalone file stays scripted.
let aiOn=false,busy=false;
if(typeof location!=='undefined'&&location.protocol.startsWith('http')){navigator.serviceWorker?.register('/sw.js').catch(()=>{})}
if(typeof location!=='undefined'&&location.protocol.startsWith('http'))fetch('/api/status').then(r=>r.json()).then(j=>{aiOn=!!j.ai;if(s)render()}).catch(()=>{});
async function claude(path,body){try{let r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(r.ok)return await r.json()}catch{}toast('Claude unavailable · scripted reply used');return null}
function toast(t){$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',3200)}
// The event the player must answer, with its choices and a free answer.
function situation(){let e=pending;pop(esc(e.title),'<p>'+esc(e.story)+'</p>'+e.choices.map((c,k)=>btn('pick:'+k,esc(c)+icon('arrow',17),'option')).join('')+'<form id="pick"><label for="own">Write my own response</label><textarea id="own" required maxlength="300" dir="auto"></textarea><button class="primary full">Respond</button></form>'+btn('drama',icon('rewind')+' Something else','option'))}
function answer(choice,k){let e=pending,w=s;if(!e||!choice)return;
 const show=r=>{pending=null;db.undo=structuredClone(w);let o=happen(w,r||{title:e.title,k:k<3?k:0});tab=0;go('home');outcomeView(o,'event')};
 if(!aiOn)return show();if(busy)return toast('Waiting for a reply…');busy=true;toast('People are reacting…');
 claude('resolve',{event:{title:e.title,story:e.story},choice,me:w.me,trust:w.trust,followers:w.followers,posts:recent(w,12),world:wd(w,relevant(w,e.title+' '+e.story+' '+choice))}).then(r=>{busy=false;show(r)})}
// Fills the composer with a post for side quest k: Claude's, or a ready-made one offline.
function hint(k){let q=s.quests[k]?.[0],box=$('#publish textarea');if(!q||!box)return;if(!aiOn){box.value=example(q);return box.focus()}
 if(busy)return toast('Waiting for a reply…');busy=true;box.placeholder='Writing…';claude('suggest',{quest:q,me:s.me,posts:recent(s,8),world:wd(s,relevant(s,q,6))}).then(r=>{busy=false;box.value=r?.text||example(q);box.focus()})}
// Plan a day: when, who, what. It happens when that day comes.
function planView(){let d=today(s),people=close(s).filter(a=>!s.blocked.includes(a)).slice(0,8);pop('Plan something','<form id="plan"><label for="what">What are you planning?</label><textarea id="what" required maxlength="300" dir="auto" placeholder="e.g. Studio session, then dinner at the marina"></textarea><label for="day">When</label><select id="day">'+[1,2,3,7].map(k=>'<option value="'+(d+k)+'">'+(k===1?'Tomorrow':'In '+k+' days')+' · Day '+(d+k)+'</option>').join('')+'</select><label>Who is coming</label><div class="who">'+people.map(a=>'<label class="pick"><input type="checkbox" value="'+a+'"> '+name(a)+'</label>').join('')+'</div><button class="primary full">Add to schedule</button></form>'+(s.plans.length?'<h3>Coming up</h3>'+s.plans.map(([day,w,p])=>'<p class="quest">Day '+day+' · '+esc(w)+(p.length?' · with '+p.map(name).join(', '):'')+'</p>').join(''):''))}
// Runs the first plan that is due, after time passes.
function runPlans(w){let [p]=due(w);if(!p)return false;let names=p[2].map(a=>who(w,a)[0]).join(', ');
 const show=r=>{db.undo=structuredClone(w);let o=happen(w,r||hangout(w,p));save();render();outcomeView(o,'plan')};
 if(!aiOn){show();return true}busy=true;toast('Your plan is happening…');
 claude('resolve',{event:{title:'Your plan: '+short(p[1],40),story:'Day '+p[0]+'. The player planned: '+p[1]+(names?'. With '+names+'.':'')},choice:p[1],me:w.me,trust:w.trust,followers:w.followers,posts:recent(w,12),world:wd(w,[...p[2],...relevant(w,p[1])])}).then(r=>{busy=false;show(r)});return true}
// A photo for the next post: up to 720 px, kept in the save.
// ponytail: photos live in localStorage (about 5 MB); move them to IndexedDB if players post many.
let shot=null;
function attach(input){let f=input.files[0];if(!f)return;let img=new Image();img.onload=()=>{let k=Math.min(1,720/img.width),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);shot=c.toDataURL('image/jpeg',.72);let p=$('#preview');p.src=shot;p.hidden=false};img.onerror=()=>toast('That file is not an image');img.src=URL.createObjectURL(f)}
// Pictures stay in this browser: resized to 160 px and saved with the game.
function upload(input){let f=input.files[0],a=Number(input.dataset.pic);if(!f)return;let img=new Image();img.onload=()=>{let c=document.createElement('canvas'),k=160/Math.min(img.width,img.height);c.width=c.height=160;c.getContext('2d').drawImage(img,(160-img.width*k)/2,(160-img.height*k)/2,img.width*k,img.height*k);URL.revokeObjectURL(img.src);(s.pics??={})[a]=c.toDataURL('image/jpeg',.82);save();render();toast('Photo saved')};img.onerror=()=>toast('That file is not an image');img.src=URL.createObjectURL(f)}
// Step two of joining, and "New world" later: ready-made worlds, Dubai, or your own with the stars you pick.
function chooser(){let face4=gs=>celebs.filter(c=>gs.includes(c[2])).slice(0,4).map(c=>photos==='on'?'<img class="face" src="'+commons(c[4])+'" width="34" height="34" alt="" loading="lazy">':'').join('');
 return '<div class="worldgrid">'+presets.map(([n,set,goal,f,gs],k)=>btn('begin:'+k,'<span class="stack">'+face4(gs)+'</span><b>'+esc(n)+'</b><small>'+esc(set)+'</small><small class="goal">Goal · '+esc(goal)+'</small>','worldcard')).join('')+btn('begin:'+presets.length,'<b>Dubai After Hours</b><small>Original story: a cybersecurity founder, a rival company and a city that never sleeps. Fictional cast.</small><small class="goal">Goal · '+goal+'</small>','worldcard')+'</div><form id="own" class="pad"><h3>Make my own</h3><label for="setting">World setting</label><textarea id="setting" maxlength="1600" dir="auto" placeholder="Where and when it happens, who is in it, what is going on, and who you are there"></textarea><label for="goal">Main goal</label><input id="goal" maxlength="140" dir="auto" placeholder="e.g. Become the biggest artist in London" autocomplete="off"><label for="starq">Who is in your world</label><input id="starq" placeholder="Search 100+ stars" autocomplete="off"><div class="who" id="starlist">'+starPicks('')+'</div><button class="primary full">Create my world</button><small>'+(aiOn?'Claude builds the rest of the cast around your setting (about a minute).':'Offline: your stars plus a best friend, a rival and a news page. Run npm run dev for Claude-built worlds.')+'</small></form>'}
const starPicks=q=>celebs.map((c,k)=>(c[0]+' '+c[1]+' '+groups[c[2]]).toLowerCase().includes(q.toLowerCase())?'<label class="pick"><input type="checkbox" value="'+k+'"> '+esc(c[0])+'</label>':'').join('');
// Everyone in the catalog, by group: add them to your world like following someone.
function stars(q=''){return Object.entries(groups).map(([g,label])=>{let list=celebs.map((c,k)=>[c,k]).filter(([c])=>c[2]===g&&(c[0]+' '+c[1]).toLowerCase().includes(q.toLowerCase()));if(!list.length)return '';
 return '<h3 class="pad group">'+label+'</h3>'+list.map(([c,k])=>{let i=C().findIndex(x=>x[0]===c[0]);return '<div class="row">'+ava(c[0],photos==='on'&&commons(c[4]),45,k)+'<span class="grow"><b>'+esc(c[0])+'</b><small>'+esc(c[1])+' · '+num(c[3])+'</small></span>'+(i<0?btn('star:'+k,'Add','follow'):btn('person:'+i,'In your world','follow on'))+'</div>'}).join('')}).join('')}
// Begin world k (presets, then Dubai) or one built from the "Make my own" form.
function begin(w){if(s)others.push(db);db={s:w};s=w;stack=[];tab=0;go('home');toast('Welcome to '+(s.name||'Dubai After Hours'))}
// Saves leave the browser only as a file the player downloads.
function exportSave(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({db,others})],{type:'application/json'}));a.download='alter-save-day'+today(s)+'.json';a.click();URL.revokeObjectURL(a.href);toast('Save downloaded')}
function importSave(input){let f=input.files[0];if(!f)return;f.text().then(t=>{let j=JSON.parse(t);if(!j?.db?.s?.me)throw 0;others.push(j.db,...(j.others||[]).filter(d=>d?.s?.me));save();go('worlds');toast('Imported · '+(1+(j.others||[]).length)+' world(s) added')}).catch(()=>toast('That file is not an ALTER save'))}
// Arabic interface: translates the app's own words after each render; player and character text is never touched.
// ponytail: exact-match dictionary over text nodes; a proper string table if the interface grows much more.
const ar={'Home':'الرئيسية','Explore':'استكشف','Messages':'الرسائل','Profile':'الملف','Progress':'التقدم','Notifications':'الإشعارات','Worlds':'العوالم','Post':'منشور','Conversation':'محادثة','For you':'لك','Following':'المتابَعون','Saved':'المحفوظات','What’s happening?':'ماذا يحدث؟','Publish':'انشر','Message':'رسالة','Follow':'تابع','Add':'أضف','In your world':'في عالمك','Advance time':'قدّم الوقت','Start an event':'ابدأ حدثاً','Plan something':'خطط لشيء','Outcome':'النتيجة','Side quests':'المهام الجانبية','Skills':'المهارات','Relationships':'العلاقات','Write a reply':'اكتب رداً','Write a message':'اكتب رسالة','Your timeline':'خطك الزمني','Add someone':'أضف شخصاً','Add to my world':'أضف إلى عالمي','Create my world':'أنشئ عالمي','Make my own':'اصنع عالمي','Choose your world':'اختر عالمك','Create your persona':'أنشئ شخصيتك','Display name':'الاسم','Username':'اسم المستخدم','Bio':'نبذة','Continue':'متابعة','Respond':'رد','Something else':'شيء آخر','Write my own response':'اكتب ردي الخاص','Upload a photo':'ارفع صورة','Your chemistry':'علاقتكما','Name':'الاسم','Who they are':'من هم','Chemistry':'العلاقة','Followers (optional)':'المتابعون (اختياري)','World setting':'وصف العالم','Main goal':'الهدف الرئيسي','Who is in your world':'من في عالمك','Add to schedule':'أضف إلى الجدول','Who is coming':'من سيأتي','When':'متى','What are you planning?':'ماذا تخطط؟','Download save':'نزّل الحفظ','Import a save':'استورد حفظاً','Real photos':'صور حقيقية','Language':'اللغة','Celebrities':'المشاهير','People in your world':'الناس في عالمك','NOW PLAYING':'تلعب الآن','New world':'عالم جديد','Delete':'احذف','Tap again to delete':'اضغط مجدداً للحذف','Yesterday':'أمس','views':'مشاهدة','followers':'متابع','Reply':'رد','Undo this post':'تراجع عن المنشور','Undo this event':'تراجع عن الحدث','Undo this plan':'تراجع عن الخطة'};
function translate(root){if(lang!=='ar'||!root?.querySelectorAll)return;document.documentElement.dir='rtl';document.documentElement.lang='ar';
 let walk=document.createTreeWalker(root,4),n;while(n=walk.nextNode()){let t=n.nodeValue.trim();if(ar[t])n.nodeValue=n.nodeValue.replace(t,ar[t])}
 root.querySelectorAll('[placeholder]').forEach(e=>{if(ar[e.placeholder])e.placeholder=ar[e.placeholder]})}
function save(){let m=s&&s.stats&&milestone(s);if(m?.length)setTimeout(()=>toast('Milestone · '+m.map(x=>x[0]).join(', ')+' · +'+m.reduce((n,x)=>n+x[1],0)+' XP'),400);try{localStorage.setItem(key,JSON.stringify(db));localStorage.setItem('alter.worlds',JSON.stringify(others));localStorage.setItem('alter.theme',theme);localStorage.setItem('alter.photos',photos);localStorage.setItem('alter.lang',lang);volatile=false}catch{volatile=true;toast('Storage unavailable. Keep this tab open.')}}
const name=a=>a===-1?esc(s.me.name):esc(who(s,a)[0]),handle=a=>a===-1?esc(s.me.handle):name(a).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'.').replace(/^\.|\.$/g,''),pic=(a,w)=>{let st=photos==='on'&&starOf(a);return ava(a===-1?s.me.name:who(s,a)[0],s.pics?.[a]||st&&commons(st[4]),w,a)};
const person=(a,w=44)=>btn('person:'+a,pic(a,w),'portrait','View '+(a===-1?'your profile':name(a)));
const row=(a,t,action='person:'+a,extra='')=>btn(action,pic(a,45)+'<span class="grow"><b>'+name(a)+'</b><small dir="auto">'+esc(t)+'</small></span>'+extra,'row');
const clock=()=>{let t=s.time+1080;return 'Day '+(1+Math.floor(t/1440))+' · '+(Math.floor(t/60)%12||12)+':'+String(t%60).padStart(2,'0')+(t%1440>=720?' PM':' AM')};
// No drawn or generated art: real photos (uploads or Wikimedia Commons) or a plain letter, like X's default avatar.
const ava=(n,src,w,k=0)=>'<span class="face mono" style="width:'+w+'px;height:'+w+'px;font-size:'+Math.round(w*.42)+'px;background:hsl('+((k*47+200)%360)+' 40% 40%)">'+esc(([...(n||'?')][0]||'?').toUpperCase())+(src?'<img src="'+src+'" alt="" loading="lazy" onerror="this.remove()">':'')+'</span>',
 mosaic=files=>photos==='on'&&files.length?'<div class="mosaic" aria-hidden="true">'+files.slice(0,8).map(x=>'<img src="'+commons(x)+'" alt="" loading="lazy" onerror="this.remove()">').join('')+'</div>':'';
let newMe=null;
function welcome(){if(newMe){app.innerHTML='<div class="pick-world">'+codeLogo+'<h2>Choose your world</h2><p>Hi '+esc(newMe.name)+'. Pick a ready-made world or make your own.</p>'+chooser()+'</div>';wire();translate(app);return}
app.innerHTML=`<div class="welcome"><section class="cover">${mosaic(celebs.filter((c,k)=>k%9===0).map(c=>c[4]))}${codeLogo}<div><span class="tag">LIVE ANOTHER LIFE</span><h1>Be anyone.<br>Go viral.</h1><p>Post, DM and make choices while 100+ stars, rivals and news pages react, remember and change their minds about you.</p></div></section><section class="entry"><form id="join"><div class="eyebrow">ALTER &nbsp; / &nbsp; LIVE ANOTHER LIFE</div><h2>Create your persona</h2><p>Then choose the world you enter.</p><label for="name">Display name</label><input id="name" maxlength="28" placeholder="Your name" required autocomplete="off" dir="auto"><label for="handle">Username</label><input id="handle" maxlength="22" pattern="[A-Za-z0-9_.]{1,22}" placeholder="your.handle" required autocomplete="off"><label for="bio">Bio</label><input id="bio" maxlength="110" placeholder="Who you are, in a line" dir="auto"><button class="primary full">Continue ${icon('arrow')}</button><small class="center">Add a real photo later from your profile · Plays offline · Claude replies with npm run dev</small></form></section></div>`;
$('#name').oninput=e=>{if(!$('#handle').dataset.edited)$('#handle').value=e.target.value.toLowerCase().trim().replace(/\s+/g,'.').replace(/[^a-z0-9_.]/g,'').slice(0,22)};
$('#handle').oninput=e=>e.target.dataset.edited='yes'
}
function pop(title,body){modal.innerHTML='<header><h3>'+title+'</h3>'+btn('close',icon('close'),'','Close')+'</header>'+body;if(!modal.open)modal.showModal();translate(modal);modal.querySelector('textarea')?.focus()}
function timeView(){pop('Your timeline','<p>'+clock()+' · '+esc(s.name||'Dubai')+'</p>'+btn('plan',icon('event',18)+' Plan something'+(s.plans.length?' · '+s.plans.length+' coming up':''),'option')+[1,3,24].map(h=>btn('advance:'+h,'Advance '+(h===24?'one day':h+' hour'+(h>1?'s':''))+icon('arrow',17),'option')).join('')+btn('worlds','Worlds · '+esc(s.name||'Dubai After Hours')+icon('arrow',17),'option')+btn('theme',icon('theme')+' Use '+(theme==='dark'?'light':'dark')+' mode','option')+btn('photos','Real photos · '+(photos==='on'?'On (Wikimedia Commons)':'Off'),'option')+btn('lang','Language · '+(lang==='ar'?'العربية':'English'),'option')+btn('export','Download save','option')+'<label class="option">Import a save<input type="file" accept="application/json,.json" id="importf" hidden></label><small>'+(volatile?'Storage unavailable':'Autosaved in this browser')+' · '+(aiOn?'Claude replies':'Local simulation')+'</small>');$('#importf').onchange=e=>importSave(e.target)}
function ago(p){let m=s.time-p.time;return m<1?'now':m<60?m+'m':m<1440?Math.floor(m/60)+'h':Math.floor(m/1440)+'d'}
// One post, laid out like X: avatar on the left, everything else in a column beside it.
function post(p,open=false){
let a=p.a,k=':'+p.id,big=a>=0&&a<1000&&(starOf(a)||/^News/.test(C()[a]?.[1]||''));
return `<article class="${open?'open':''}">${person(a,40)}<div class="body">${p.shared?'<small class="re">'+icon('repost',14)+' You reposted</small>':''}<div class="by">${btn('person:'+a,'<b>'+name(a)+'</b>'+(big?'<span class="verified" aria-label="Verified">'+icon('check',12)+'</span>':'')+'<small>@'+handle(a)+' · '+ago(p)+'</small>','who')}${btn('save'+k,icon('save',18),p.saved?'on':'','Bookmark')}</div><div class="copy" dir="auto">${esc(p.text)}</div>${p.img?'<img class="photo" src="'+p.img+'" alt="Photo in the post" loading="lazy">':''}<div class="actions">${btn('post'+k,icon('messages',18)+num(p.replies.length),'reply','Replies')}${btn('repost'+k,icon('repost',18)+num(p.shares+(p.shared?1:0)),p.shared?'on':'','Repost')}${btn('like'+k,icon('like',18)+num(p.likes+(p.liked?1:0)),p.liked?'heart':'','Like')}<span class="views">${icon('views',16)}${num(views(p))}</span></div></div>${open&&p.out?'<div class="wide-out">'+outcomeHtml(p.out)+'</div>':''}${open?'<div class="thread">'+p.replies.map(([i,t])=>'<div class="comment">'+person(i,36)+'<div><b>'+name(i)+'</b> <small>@'+handle(i)+'</small><div dir="auto">'+esc(t)+'</div></div></div>').join('')+'</div>':''}</article>`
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
let armed=-1;
function worlds(){return '<div class="pad"><small>NOW PLAYING</small><h2>'+esc(s.name||'Dubai After Hours')+'</h2><p>Day '+today(s)+' · '+s.followers.toLocaleString()+' followers</p>'+others.map((d,k)=>'<div class="saved">'+btn('world:'+k,'<span class="grow"><b>'+esc(d.s.name||'Dubai After Hours')+'</b><small>Day '+today(d.s)+' · '+d.s.followers.toLocaleString()+' followers</small></span>'+icon('arrow',17),'option')+btn('del:'+k,armed===k?'Tap again to delete':'Delete','danger','Delete '+esc(d.s.name||'Dubai After Hours'))+'</div>').join('')+'<h3>New world</h3></div>'+chooser()+'<form id="world" class="pad" hidden><h3>New world</h3><label for="setting">World setting</label><textarea id="setting" required maxlength="1600" dir="auto" placeholder="Where and when it happens, who is in it, what is going on, and who you are there"></textarea><label for="goal">Main goal</label><input id="goal" maxlength="140" dir="auto" placeholder="e.g. Become the biggest artist in London" autocomplete="off"><button class="primary full">Create with Claude</button><small>'+(aiOn?'Takes about a minute. Your current world stays saved.':'Needs Claude replies: run npm run dev with a key in .env.')+'</small></form>'}
function feed(ps){let last=today(s);return ps.map(p=>{let d=1+Math.floor((p.time+1080)/1440),h=d<last?'<p class="day">'+(today(s)-d===1?'Yesterday':'Day '+d)+'</p>':'';last=Math.min(last,d);return h+post(p)}).join('')||'<p class="empty">Nothing here yet.</p>'}
function inputForm(id,ph){return '<form class="send" id="'+id+'"><input required maxlength="400" dir="auto" autocomplete="off" placeholder="'+ph+'" aria-label="'+ph+'"><button class="primary" aria-label="Send">'+icon('send')+'</button></form>'}
function home(){return '<div class="stories">'+[...new Set(s.posts.map(p=>p.a).filter(a=>a>=0&&a<1000&&s.following.includes(a)))].slice(0,12).map(a=>btn('story:'+a,'<span>'+pic(a,53)+'</span>'+name(a).split(' ')[0],s.viewed.includes(a)?'viewed':'')).join('')+'</div><div class="quick">'+person(-1,39)+btn('create','What’s happening?','grow')+btn('drama',icon('event',19),'','Start an event')+btn('create',icon('edit',19),'','Write a post')+'</div>'+'<div class="tabs">'+['For you','Following','Saved'].map((t,i)=>btn('tab:'+i,t,tab===i?'active':'')).join('')+'</div>'+feed(s.posts.filter(p=>!tab||(tab===1?s.following.includes(p.a):p.saved)))}
const photo=a=>'<label class="option">Upload a photo<input type="file" accept="image/*" data-pic="'+a+'" hidden></label>';
function profile(a){return '<div class="profile"><div class="art wide"></div>'+pic(a,82)+'<h2>'+name(a)+'</h2><small>@'+handle(a)+'</small><p>'+esc(a<0?s.me.bio:who(s,a)[1])+'</p>'+(a<0?'':'<p><b>'+num(fans(s,a))+'</b> followers'+(s.blocked.includes(a)?' · <span class="down">Blocked you</span>':'')+'</p>')+(photos==='on'&&!s.pics?.[a]&&starOf(a)?'<small><a href="'+credit(starOf(a)[4])+'" target="_blank" rel="noopener">Photo: Wikimedia Commons</a></small>':'')+photo(a)+(a>=1000?'':a<0?'<b>'+s.followers.toLocaleString()+'</b> followers &nbsp; <b>'+s.following.length+'</b> following<br>'+btn('time','Timeline & settings','option')+btn('theme','Switch theme','option'): '<label for="chem">Your chemistry</label><select id="chem" data-chem="'+a+'"><option value="">None</option>'+Object.keys(chemistry).map(k=>'<option'+(s.chem?.[a]===k?' selected':'')+'>'+k+'</option>').join('')+'</select>'+(s.facts[a]?.length?'<details><summary>What '+name(a).split(' ')[0]+' remembers ('+s.facts[a].length+')</summary>'+s.facts[a].map(f=>'<small>· '+esc(f)+'</small>').join('')+'</details>':'')+'<p>Trust '+s.trust[a]+' / 100'+(s.why[a]?'<br><small>'+signed(s.why[a][0])+' '+esc(s.why[a][1])+'</small>':'')+'</p>'+(s.blocked.includes(a)?'':btn('chat:'+a,'Message','primary'))+btn('follow:'+a,s.following.includes(a)?'Following':'Follow','secondary'))+'</div>'+feed(s.posts.filter(p=>p.a===a||a===-1&&p.shared))}
function find(q=''){return C().map(([n,t],i)=>(n+' '+t+' '+handle(i)).toLowerCase().includes(q.toLowerCase())?row(i,t):'').join('')||'<p class="empty">No people found.</p>'}
function content(){
switch(page){
case 'home':return home();
case 'explore':return '<div class="pad"><input id="search" placeholder="Search people or interests" aria-label="Search people"></div><h3 class="pad group">People in your world</h3><div id="people">'+find()+'</div><h3 class="pad">Celebrities</h3><div id="stars">'+stars()+'</div><form id="addp" class="pad"><h3>Add someone</h3><label for="pname">Name</label><input id="pname" required maxlength="40" dir="auto" autocomplete="off" placeholder="Anyone, real or made up"><label for="pabout">Who they are</label><input id="pabout" maxlength="300" dir="auto" autocomplete="off" placeholder="e.g. Pop star, my old classmate"><label for="pfol">Followers (optional)</label><input id="pfol" type="number" min="0" max="1000000000" inputmode="numeric" placeholder="e.g. 2500000"><label for="pchem">Chemistry</label><select id="pchem">'+Object.keys(chemistry).map(k=>'<option>'+k+'</option>').join('')+'</select><button class="primary full">Add to my world</button></form>';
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
app.innerHTML=`<div class="shell"><aside>${codeLogo}<nav>${nav}</nav><div class="bottom">${btn('theme',icon('theme')+'Switch theme')}${row(-1,'@'+s.me.handle,'profile')}</div></aside><section class="main"><header>${['chat','post','person','notes'].includes(page)?btn('back',icon('back'),'','Back'):''}<h3>${pages[page]}</h3>${btn('time',icon('time',16)+clock(),'clock')}${btn('notes',icon('notes')+(s.seen?'<i></i>':''),'','Notifications')}</header>${content()}</section><section class="rail"><div class="world">${mosaic(castOf(s).map(c=>star(c[0])?.[4]).filter(Boolean))}<small>YOUR WORLD</small><h2>${esc(s.name||'Dubai After Hours')}</h2></div>${btn('worlds',icon('explore',18)+'Worlds','option')}${btn('time',icon('time',18)+'Advance time','option')}${btn('drama',icon('event',18)+'Start an event','option')}${btn('progress',icon('progress',18)+'Level '+level(s)+' · Goal '+goalPct(s)+'%','option')}<h3>In your circle</h3>${close(s).slice(0,4).map(a=>row(a,C()[a][1].split(' ·')[0])).join('')}<small>${aiOn?'Claude replies':'Local simulation'} · ${volatile?'Session only':'Autosaved'}</small></section></div>`;
if(page==='chat')$('.history').scrollTop=$('.history').scrollHeight;
if(page==='person'||page==='profile'){let p=$('[data-pic]');if(p)p.onchange=()=>upload(p);let c=$('[data-chem]');if(c)c.onchange=()=>{let a=Number(c.dataset.chem);if(c.value)s.chem[a]=c.value;else delete s.chem[a];save();toast(c.value?name(a)+' · '+c.value:'Chemistry cleared')}}
if(page==='explore')$('#search').oninput=e=>{$('#people').innerHTML=find(e.target.value);$('#stars').innerHTML=stars(e.target.value)}
if(page==='worlds')wire();translate(app)
}
function wire(){let q=$('#starq');if(q?.addEventListener)q.oninput=e=>$('#starlist').innerHTML=starPicks(e.target.value)}
let stack=[];
function go(p,i=-1){if(['post','chat','person','notes'].includes(p)&&p!==page)stack.push([page,idx,scrollY]);else if(!['post','chat','person','notes'].includes(p))stack=[];page=p;idx=i;if(p==='chat')s.unread=s.unread.filter(a=>a!==i);if(p==='notes')s.seen=0;save();render();window.scrollTo(0,0)}
document.addEventListener('click',e=>{
let b=e.target.closest('[data-a]');if(!b)return;
let [a,n]=b.dataset.a.split(':'),i=Number(n);if(a==='hint')return hint(i);modal.close();if(a!=='undo')db.undo=null;if(a!=='del')armed=-1;
if(a==='close')return;
if(a==='back'){let [p,k,y]=stack.pop()||['home',-1,0];page=p;idx=k;render();scrollTo(0,y);return}
if(a==='create'){shot=null;setTimeout(()=>{let f=$('#pimg');if(f)f.onchange=()=>attach(f)});return pop('New post','<div class="chips">'+s.quests.map(([q],k)=>btn('hint:'+k,icon('edit',14)+esc(q),'chip')).join('')+'</div><form id="publish"><textarea required maxlength="500" dir="auto" placeholder="What’s happening?" aria-label="Post text"></textarea><img id="preview" alt="" hidden><label class="attach">'+icon('image',20)+' Photo<input type="file" accept="image/*" id="pimg" hidden></label><button class="primary full">Publish</button></form>')}
if(a==='time')return timeView();
if(a==='plan')return planView();
if(a==='story'){if(!s.viewed.includes(i))s.viewed.push(i);save();render();let last=s.posts.find(p=>p.a===i);return pop(name(i),'<div class="story">'+pic(i,64)+(last?.img?'<img class="storyimg" src="'+last.img+'" alt="">':'')+'<strong dir="auto">'+esc(last?.text||C()[i][2])+'</strong><small>'+(last?ago(last):'')+'</small></div>'+(s.blocked.includes(i)?'':'<form class="send" id="sreply" data-to="'+i+'"><input required maxlength="300" dir="auto" autocomplete="off" placeholder="Reply to '+name(i)+'…" aria-label="Reply to story"><button class="primary" aria-label="Send">'+icon('send')+'</button></form>'))}
if(a==='begin'){let me=newMe||s.me;newMe=null;return begin(i<presets.length?preset(me,i):start(me))}
if(a==='del'){if(armed!==i){armed=i;return render()}armed=-1;others.splice(i,1);save();render();toast('World deleted');return}
if(a==='star'){let c=celebs[i];if(!c||C().some(x=>x[0]===c[0]))return;addPerson(s,[c[0],c[1],c[5],36,c[3]],'');save();render();toast(c[0]+' is in your world');return}
if(a==='photos'){photos=photos==='on'?'off':'on';save();render();return timeView()}
if(a==='lang'){lang=lang==='ar'?'en':'ar';save();return location.reload()}
if(a==='export')return exportSave();
if(a==='world'){let d=others.splice(i,1)[0];if(!d)return;others.push(db);db=d;s=db.s;stack=[];tab=0;go('home');toast(s.name||'Dubai After Hours');return}
if(a==='drama'){
 const w=s,show=e=>{pending=e||incident(w);save();situation()};
 if(!aiOn)return show();if(busy)return toast('Waiting for a reply…');busy=true;toast('Something is happening…');
 claude('event',{me:w.me,trust:w.trust,followers:w.followers,posts:recent(w,20),world:wd(w,relevant(w))}).then(e=>{busy=false;show(e)});return}
if(a==='pick')return answer(pending?.choices[i],i);
if(a==='undo'){if(db.undo){db.s=s=db.undo;db.undo=null;tab=0;go('home');toast('Post undone')}return}
if(a==='advance'){
 const step=(world,dms)=>{advance(w,i,world,dms);tab=0;go('home');if(!runPlans(w))toast(clock())},w=s;
 if(!aiOn)return step();
 if(busy)return toast('Waiting for a reply…');busy=true;toast('Time passes in '+(s.name||'Dubai')+'…');
 claude('life',{hours:i,count:postsFor(i),clock:clock(),me:w.me,trust:w.trust,posts:recent(w,20),world:wd(w,[...relevant(w,'',6),...castOf(w).map((_,i)=>i).filter(i=>(i+w.seq)%7===0)])}).then(r=>{busy=false;step(r?.posts,r?.dms)});return}
if(a==='theme')theme=theme==='dark'?'light':'dark';
else if(a==='tab')tab=i;
else if(a==='follow'){s.following=s.following.includes(i)?s.following.filter(x=>x!==i):[...s.following,i]}
else if(['like','repost','save'].includes(a)){let p=s.posts.find(p=>p.id===i),k={like:'liked',repost:'shared',save:'saved'}[a];p[k]=!p[k];if(k!=='saved')bond(s,p.a,p[k]?1:-1);toast(p[k]?{like:'Liked',repost:'Reposted to profile',save:'Bookmarked'}[a]:'Removed')}
else return go(a,Number.isFinite(i)?i:-1);
save();render()
});
document.addEventListener('submit',e=>{
e.preventDefault();let f=e.target,t=f.querySelector('textarea,input').value.trim();if(!t)return toast('Enter some text first');
if(f.id==='join'){newMe={name:t,avatar,handle:$('#handle').value,bio:$('#bio').value||'New here'};render();window.scrollTo(0,0);return}
if(f.id==='own'){let me=newMe||s.me,setting=$('#setting').value.trim(),goal=$('#goal').value.trim()||'Become famous',picked=[...f.querySelectorAll('#starlist input:checked')].map(x=>celebs[Number(x.value)]);
 if(!picked.length&&!setting)return toast('Pick some stars or describe your world');
 const build=w=>{let x=w?create(me,w):create(me,{name:'My world',setting:setting||'A world with '+picked.map(c=>c[0]).join(', '),goal,followers:5000,cast:[['Sam Lee','Your best friend','Proud of you. Whatever happens next, I’m here.',86],['Alex Stone','Your rival','Funny how some people get famous overnight.',20],['Daily Buzz','News · celebrity','A new name is trending tonight.',36]],dms:[[0,'Proud of you. Whatever happens next, I’m here.']],quests:[]});
  for(let c of picked)if(!castOf(x).some(y=>y[0]===c[0]))addPerson(x,[c[0],c[1],c[5],36,c[3]],'');newMe=null;begin(x)};
 if(!aiOn||!setting)return build();if(busy)return toast('Waiting for a reply…');busy=true;toast('Building your world…');
 claude('world',{setting,goal,me,stars:picked.map(c=>c[0])}).then(w=>{busy=false;build(w)});return}
if(f.id==='pick')return answer(t,3);
if(f.id==='sreply'){let a=Number(f.dataset.to);modal.close();go('chat',a);$('#dm input').value=t;return $('#dm button')?.click?.()}
if(f.id==='plan'){let people=[...f.querySelectorAll('.who input:checked')].map(x=>Number(x.value));plan(s,Number($('#day').value),t,people);save();modal.close();toast('Planned for Day '+$('#day').value);return}
if((f.id==='dm'&&s.blocked.includes(idx))||(f.id==='reply'&&s.blocked.includes(s.posts.find(p=>p.id===idx)?.a)))return toast('They have blocked you');
if(f.id==='addp'){let about=$('#pabout').value.trim(),chem=$('#pchem').value,w=s,add=c=>{let fol=Number($('#pfol').value)||c?.followers,a=addPerson(w,[t,c?.bio||(about||chem).slice(0,80),c?.post||'Just joined. Say hi.',c?.trust,fol],chem);go('person',a);toast(t+' added · '+chem)};
 if(C().some(c=>c[0].toLowerCase()===t.toLowerCase()))return toast(t+' is already here');
 if(!aiOn)return add();if(busy)return toast('Waiting for a reply…');busy=true;toast('Adding '+t+'…');
 claude('character',{name:t,about,chemistry:chem,me:w.me,world:wd(w,relevant(w,t+' '+about,5))}).then(c=>{busy=false;add(c)});return}
if(f.id==='world'){
 if(!aiOn)return toast('Creating a world needs Claude replies');if(busy)return toast('Waiting for a reply…');busy=true;toast('Building your world…');
 claude('world',{setting:t,goal:$('#goal').value,me:s.me}).then(w=>{busy=false;if(!w)return;others.push(db);db={s:create(s.me,w)};s=db.s;stack=[];tab=0;go('home');toast('Welcome to '+w.name)});return}
let img=f.id==='publish'?shot:null;shot=null;
if(aiOn&&(f.id==='publish'||f.id==='dm')){
 if(busy)return toast('Waiting for a reply…');busy=true;const w=s,a=idx;
 if(f.id==='publish'){modal.close();toast('Posting…');claude('react',{text:t+(img?' [with a photo]':''),me:w.me,trust:w.trust,followers:w.followers,quests:w.quests.map(q=>q[0]),world:wd(w,relevant(w,t))}).then(ai=>{busy=false;db.undo=structuredClone(w);let p=publish(w,t,ai||undefined);if(img)p.img=img;tab=0;go('home');outcomeView(p.out)});return}
 f.querySelector('input').value='';$('.history').insertAdjacentHTML('beforeend','<div dir="auto" class="bubble mine">'+esc(t)+'</div>');toast(name(a)+' is typing…');
 claude('chat',{a,me:w.me,trust:w.trust[a],history:[...(w.chat[a]||[]),[-1,t]],posts:recent(w,12),facts:w.facts[a]||[],world:wd(w,[a,...relevant(w,t,5)])}).then(r=>{busy=false;message(w,a,t,r?.reply);if(r?.remember)(w.facts[a]??=[]).push(r.remember),w.facts[a]=w.facts[a].slice(-12);if(r)toast('');save();render();$('#dm input')?.focus()});
 return
}
if(f.id==='publish'){db.undo=structuredClone(s);let p=publish(s,t);if(img)p.img=img;modal.close();tab=0;go('home');outcomeView(p.out);return}
if(f.id==='dm')message(s,idx,t);
if(f.id==='reply'){let p=s.posts.find(p=>p.id===idx);
 if(aiOn&&p.a>=0&&p.a<1000){if(busy)return toast('Waiting for a reply…');busy=true;const w=s;f.querySelector('input').value='';toast(name(p.a)+' is typing…');
  claude('reply',{post:[p.a,p.text],thread:thread(w,p.replies),text:t,me:w.me,trust:w.trust,world:wd(w,[p.a,...relevant(w,t,6)])}).then(r=>{busy=false;comment(w,p.id,t,r?.replies);if(r)toast('');save();render()});return}
 comment(s,idx,t)}
save();render();f.id==='dm'?$('#dm input').focus():$('#reply input').scrollIntoView()
});
render();

