const $=q=>document.querySelector(q),app=$('#app'),modal=$('#modal'),key='alter.afterhours.1';
let db={},page='home',idx=-1,tab=0,avatar=0,theme='dark',timer,volatile=false;
try{db=JSON.parse(localStorage.getItem(key))||{};theme=localStorage.getItem('alter.theme')||'dark'}catch{volatile=true}
let s=db.s,others=[];
try{others=JSON.parse(localStorage.getItem('alter.worlds'))||[]}catch{}
const C=()=>castOf(s);
// Claude only hears about the people a request is about: keep = cast indices, sent as [index, name, bio].
const wd=(w,keep)=>{let c=castOf(w);return {name:w.name,setting:w.setting,goal:w.goal,cast:[...new Set(keep||c.map((_,i)=>i))].filter(i=>c[i]).slice(0,12).map(i=>[i,c[i][0],c[i][1]+(w.chem?.[i]?' · the player\'s '+w.chem[i].toLowerCase():'')+(w.blocked?.includes(i)?' · has blocked the player':'')])}};
// The n people most likely to care: named in the text first, then news pages, strong feelings, chemistry, chats, follows and recent posters.
function relevant(w,text='',n=10){const tags=new Set(addressed(w,text));let words=new Set(String(text).toLowerCase().split(/[^\p{L}\p{N}]+/u));
 return castOf(w).map(([nm,bio],i)=>{let full=nm.toLowerCase(),first=full.split(' ')[0];
  return [(tags.has(i)?200:0)+(String(text).toLowerCase().includes(full)||first.length>2&&words.has(first)?100:0)+(/^News/.test(bio)?15:0)+Math.abs((w.trust[i]??36)-36)/2+(w.chem?.[i]?20:0)+(w.chat[i]?10:0)+(w.following.includes(i)?5:0)+(w.posts.slice(0,12).some(p=>p.a===i)?8:0),i]}).sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>x[1])}
// Real photos come from Wikimedia Commons (free licences) and only load when the player allows it.
let photos=localStorage.getItem('alter.photos')??'on',lang=localStorage.getItem('alter.lang')||'en';
const commons=(f,width=250)=>'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(f.replaceAll(' ','_'))+'?width='+width,credit=f=>'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(f.replaceAll(' ','_'));
const starOf=a=>a>=0&&a<1000&&star(who(s,a)?.[0]);
// Posts for Claude: outside accounts go as -2 with their name in the text.
const recent=(w,n)=>w.posts.slice(0,n).map(p=>p.a>=1000?[-2,w.crowd[p.a-1000]+': '+p.text]:[p.a,p.text]),thread=(w,r)=>r.map(([a,t])=>a>=1000?[-2,w.crowd[a-1000]+': '+t]:[a,t]);
let pending=null;
let searchQuery='', category='', profileTab=0, storyScroll=0, noteFilter='', pendingChat=null;
const recentSearches=[];
const drafts=new Map(), chatScroll=new Map();
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths={home:'M3 10L12 3L21 10V21H15V14H9V21H3Z',explore:'M21 21L16 16 M18 10A8 8 0 1 1 2 10A8 8 0 0 1 18 10',create:'M12 4V20M4 12H20',messages:'M21 4H3V18H7V22L13 18H21Z M7 9H17M7 13H13',profile:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7 M4 21Q4 14 12 14T20 21',notes:'M5 10C5 0 19 0 19 10L21 17H3ZM10 20Q12 23 14 20',time:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7V12L16 14',back:'M20 12H4M11 5L4 12L11 19',arrow:'M4 12H20M13 5L20 12L13 19',close:'M6 6L18 18M18 6L6 18',like:'M12 21L4 13C-3 5 7 0 12 7C17 0 27 5 20 13Z',repost:'M3 12V7H19L15 3M21 12V17H5L9 21',save:'M6 3H18V21L12 17L6 21Z',theme:'M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z',event:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7',rewind:'M4 4V10H10M4 10A9 9 0 1 1 5 17',send:'M2 10L22 2L14 22L11 13ZM11 13L22 2',edit:'M4 20L5 15L17 3L21 7L9 19Z',progress:'M12 3L14.5 9H21L16 13L18 20L12 16L6 20L8 13L3 9H9.5Z',check:'M5 12L10 17L19 7',image:'M3 5H21V19H3Z M3 16L9 11L14 15L17 12L21 16 M15 8.5A1.5 1.5 0 1 1 18 8.5A1.5 1.5 0 0 1 15 8.5',views:'M4 20V12M10 20V6M16 20V10M22 20V3'};
const icon=(n,w=21)=>`<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${paths[n]}"/></svg>`;
const btn=(act,txt,cl='',label='')=>`<button type="button" data-a="${act}" class="${cl}" ${label?'aria-label="'+label+'" title="'+label+'"':''}>${txt}</button>`;
const codeLogo='<div class="logo"><svg aria-hidden="true" width="31" height="29" viewBox="0 0 32 30"><path fill="currentColor" d="M0 28L14 2H20L7 28ZM17 13L21 6L32 28H14L17 22H22Z"/></svg>ALTER</div>';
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
function compose(){
 shot=null;
 pop('New post','<div class="chips">'+s.quests.map(([q],k)=>btn('hint:'+k,icon('edit',14)+esc(q),'chip')).join('')+'</div><form id="publish"><div class="compose-entry">'+pic(-1,40)+'<textarea required maxlength="500" dir="auto" placeholder="What’s happening?" aria-label="Post text"></textarea></div><img id="preview" alt="Attachment preview" hidden>'+btn('removePhoto','Remove photo','option').replace('<button ','<button hidden ')+'<div class="compose-actions"><label class="attach">'+icon('image',20)+' Photo<input type="file" accept="image/*" id="pimg"></label><span id="post-length">0 / 500</span><button class="primary">Publish</button></div></form>');
 const box=$('#publish textarea');
 box.oninput=()=>{$('#post-length').textContent=box.value.length+' / 500'};
 box.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))$('#publish').requestSubmit()};
 const file=$('#pimg');file.onchange=()=>attach(file);
}
function attach(input){let f=input.files[0];if(!f)return;let img=new Image();img.onload=()=>{let k=Math.min(1,720/img.width),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);shot=c.toDataURL('image/jpeg',.72);let p=$('#preview');if(!p||!modal.open){shot=null;return}p.src=shot;p.hidden=false;$('[data-a="removePhoto"]').hidden=false};img.onerror=()=>toast('That file is not an image');img.src=URL.createObjectURL(f)}
// Keep the original save photo until the player confirms a crop.
function upload(input){
 const file=input.files[0];if(!file)return;
 const a=Number(input.dataset.pic),cover=input.dataset.cover==='true',world=s;
 const url=URL.createObjectURL(file),img=new Image();
 img.onerror=()=>{URL.revokeObjectURL(url);toast('That file is not an image')};
 img.onload=()=>{
  URL.revokeObjectURL(url);
  if(s!==world)return;
  pop(cover?'Position cover':'Position profile photo','<form id="crop"><canvas id="crop-view" width="'+(cover?600:160)+'" height="'+(cover?200:160)+'" aria-label="Photo crop preview"></canvas><label for="crop-x">Horizontal position</label><input id="crop-x" type="range" min="0" max="100" value="50"><label for="crop-y">Vertical position</label><input id="crop-y" type="range" min="0" max="100" value="50"><label for="crop-zoom">Zoom</label><input id="crop-zoom" type="range" min="100" max="220" value="100"><button class="primary full">Save photo</button></form>');
  const canvas=$('#crop-view'),ctx=canvas.getContext('2d'),form=$('#crop');
  function crop(){
   const scale=Math.max(canvas.width/img.width,canvas.height/img.height)*Number($('#crop-zoom').value)/100;
   const width=img.width*scale,height=img.height*scale;
   ctx.clearRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(img,(canvas.width-width)*Number($('#crop-x').value)/100,(canvas.height-height)*Number($('#crop-y').value)/100,width,height);
  }
  form.oninput=crop;crop();
  form.onsubmit=e=>{
   e.preventDefault();e.stopPropagation();
   if(s!==world)return;
   (cover?s.covers:s.pics)[a]=canvas.toDataURL('image/jpeg',.82);
   save();modal.close();render();toast('Photo saved');
  };
 };
 img.src=url;
}
// Step two of joining, and "New world" later: ready-made worlds, Dubai, or your own with the stars you pick.
function chooser(){
 const face4=gs=>celebs.filter(c=>gs.includes(c[2])).slice(0,4).map(c=>ava(c[0],catalogPhoto(c),34)).join('');
 return '<div class="worldgrid">'+presets.map(([n,set,goal,f,gs],k)=>btn('begin:'+k,'<span class="stack">'+face4(gs)+'</span><b>'+esc(n)+'</b><small>'+esc(set)+'</small><small class="goal">Goal · '+esc(goal)+'</small>','worldcard')).join('')+'</div><form id="own" class="pad"><h3>Make my own</h3><label for="setting">World setting</label><textarea id="setting" maxlength="1600" dir="auto" placeholder="Where and when it happens, who is in it, what is going on, and who you are there"></textarea><label for="goal">Main goal</label><input id="goal" maxlength="140" dir="auto" placeholder="e.g. Become the biggest artist in London" autocomplete="off"><label for="starq">Who is in your world</label><input id="starq" placeholder="Search 100+ stars" autocomplete="off"><div class="star-picker" id="starlist">'+starPicks('')+'</div><small id="star-count" aria-live="polite">0 selected</small><button class="primary full">Create my world</button><small>'+(aiOn?'Claude builds the rest of the cast around your setting (about a minute).':'Offline: your stars plus a best friend, a rival and a news page. Run npm run dev for Claude-built worlds.')+'</small></form>'}
function starPicks(query,selection=new Set()){
 return celebs.map((c,k)=>{
  if(!matches(query,c[0],c[1],groups[c[2]],slug(c[0])))return '';
  return '<label class="star-pick">'+ava(c[0],catalogPhoto(c),48)+'<span class="grow"><b>'+esc(c[0])+'</b><small>'+esc(groups[c[2]])+'</small></span><input type="checkbox" value="'+k+'"'+(selection.has(k)?' checked':'')+'></label>';
 }).join('')||'<p class="empty">No celebrities found.</p>';
}
// Everyone in the catalog, by group: add them to your world like following someone.
const catalogPerson=c=>C().findIndex(x=>x[0].trim().toLowerCase()===c[0].trim().toLowerCase());
const matches=(q,...terms)=>q.trim().replace(/^@/,'').toLowerCase().split(/\s+/).every(word=>terms.join(' ').toLowerCase().includes(word));
const badgePath=(()=>{let d='';for(let i=0;i<16;i++){const r=i%2?9.6:11.4,t=i*Math.PI/8-Math.PI/2;d+=(i?'L':'M')+(12+r*Math.cos(t)).toFixed(2)+' '+(12+r*Math.sin(t)).toFixed(2)}return d+'Z'})();
const publicBadge=(gold=false)=>'<svg class="verified'+(gold?' gold':'')+'" viewBox="0 0 24 24" width="18" height="18" role="img" aria-label="'+(gold?'Verified organisation':'Verified account')+'"><path d="'+badgePath+'" stroke-width="2.4" stroke-linejoin="round"/><path d="M7.6 12.4l3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function identity(action,avatar,label,user,bio,followers,badge,follow){
 return '<div class="account">'+btn(action,avatar+'<span class="grow"><b>'+label+(badge?publicBadge():'')+'</b><small>@'+user+' · '+num(followers)+' followers</small><span class="account-bio" dir="auto">'+bio+'</span></span>','row')+follow+'</div>';
}
function followButton(a){
 const on=s.following.includes(a);
 return btn('follow:'+a,on?'Following':'Follow','follow'+(on?' on':'' )).replace('<button ','<button aria-pressed="'+on+'" ');
}
function stars(q=''){
 const rows=Object.entries(groups).map(([g,label])=>{
  const list=celebs.map((c,k)=>[c,k]).filter(([c])=>c[2]===g&&(!category||category===g)&&matches(q,c[0],c[1],label,slug(c[0])));
  return list.length?'<h3 class="pad group">'+esc(label)+'</h3>'+list.map(([c,k])=>{
   const i=catalogPerson(c);
   return identity(i<0?'directory:'+k:'person:'+i,i<0?ava(c[0],catalogPhoto(c),45,k):pic(i,45),esc(c[0]),slug(c[0]),esc(c[1]),i<0?c[3]:fans(s,i),true,i<0?btn('star:'+k,'Follow','follow'):followButton(i));
  }).join(''):'';
 }).join('');
 return rows||'<p class="empty">No celebrities found.</p>';
}
// Begin world k (presets, then Dubai) or one built from the "Make my own" form.
function begin(w){if(s)others.push(db);db={s:w};s=w;resetNavigation();tab=0;go('home');toast('Welcome to '+(s.name||'your world'))}
// Saves leave the browser only as a file the player downloads.
function exportSave(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({db,others})],{type:'application/json'}));a.download='alter-save-day'+today(s)+'.json';a.click();URL.revokeObjectURL(a.href);toast('Save downloaded')}
function importSave(input){let f=input.files[0];if(!f)return;f.text().then(t=>{let j=JSON.parse(t);if(!j?.db?.s?.me)throw 0;others.push(j.db,...(j.others||[]).filter(d=>d?.s?.me));save();go('worlds');toast('Imported · '+(1+(j.others||[]).length)+' world(s) added')}).catch(()=>toast('That file is not an ALTER save'))}
// Arabic interface: translates the app's own words after each render; player and character text is never touched.
// ponytail: exact-match dictionary over text nodes; a proper string table if the interface grows much more.
const ar={'Home':'الرئيسية','Explore':'استكشف','Messages':'الرسائل','Profile':'الملف','Progress':'التقدم','Notifications':'الإشعارات','Worlds':'العوالم','Post':'منشور','Conversation':'محادثة','For you':'لك','Following':'المتابَعون','Saved':'المحفوظات','What’s happening?':'ماذا يحدث؟','Publish':'انشر','Message':'رسالة','Follow':'تابع','Add':'أضف','In your world':'في عالمك','Advance time':'قدّم الوقت','Start an event':'ابدأ حدثاً','Plan something':'خطط لشيء','Outcome':'النتيجة','Side quests':'المهام الجانبية','Skills':'المهارات','Relationships':'العلاقات','Write a reply':'اكتب رداً','Write a message':'اكتب رسالة','Your timeline':'خطك الزمني','Add someone':'أضف شخصاً','Add to my world':'أضف إلى عالمي','Create my world':'أنشئ عالمي','Make my own':'اصنع عالمي','Choose your world':'اختر عالمك','Create your persona':'أنشئ شخصيتك','Display name':'الاسم','Username':'اسم المستخدم','Bio':'نبذة','Continue':'متابعة','Respond':'رد','Something else':'شيء آخر','Write my own response':'اكتب ردي الخاص','Upload a photo':'ارفع صورة','Your chemistry':'علاقتكما','Name':'الاسم','Who they are':'من هم','Chemistry':'العلاقة','Followers (optional)':'المتابعون (اختياري)','World setting':'وصف العالم','Main goal':'الهدف الرئيسي','Who is in your world':'من في عالمك','Add to schedule':'أضف إلى الجدول','Who is coming':'من سيأتي','When':'متى','What are you planning?':'ماذا تخطط؟','Download save':'نزّل الحفظ','Import a save':'استورد حفظاً','Real photos':'صور حقيقية','Language':'اللغة','Celebrities':'المشاهير','People in your world':'الناس في عالمك','NOW PLAYING':'تلعب الآن','New world':'عالم جديد','Delete':'احذف','Tap again to delete':'اضغط مجدداً للحذف','Yesterday':'أمس','views':'مشاهدة','followers':'متابع','Reply':'رد','Undo this post':'تراجع عن المنشور','Undo this event':'تراجع عن الحدث','Undo this plan':'تراجع عن الخطة'};
Object.assign(ar,{'Settings':'الإعدادات','Bookmarks':'الإشارات المرجعية','New post':'منشور جديد','Navigation':'التنقل','Posts':'المنشورات','Replies':'الردود','Media':'الوسائط','All':'الكل','Mentions':'الإشارات','Likes':'الإعجابات','Reposts':'إعادات النشر','Followers':'المتابعون','Stories':'القصص','Events':'الأحداث','People':'الأشخاص','News':'الأخبار','Sports':'الرياضة','Pause':'إيقاف مؤقت','Resume':'استئناف','Latest messages':'أحدث الرسائل','Search people':'ابحث عن أشخاص','Search conversations':'ابحث في المحادثات','Search people or interests':'ابحث عن أشخاص أو اهتمامات','Recent searches':'عمليات البحث الأخيرة','Fictional simulation':'محاكاة خيالية','Active conversations':'محادثات نشطة','Trending in your world':'الرائج في عالمك','Send':'أرسل','Close':'أغلق','Back':'رجوع','Open navigation':'افتح التنقل','Remove photo':'أزل الصورة'});
function translate(root){if(lang!=='ar'||!root?.querySelectorAll)return;document.documentElement.dir='rtl';document.documentElement.lang='ar';
 let walk=document.createTreeWalker(root,4),n;while(n=walk.nextNode()){let t=n.nodeValue.trim();if(ar[t]&&!n.parentElement?.closest('[dir="auto"], .bubble, .copy'))n.nodeValue=n.nodeValue.replace(t,ar[t])}
 for(const attr of ['placeholder','aria-label','title'])root.querySelectorAll('['+attr+']').forEach(e=>{const text=e.getAttribute(attr);if(ar[text])e.setAttribute(attr,ar[text])})}
function save(){let m=s&&s.stats&&milestone(s);if(m?.length)setTimeout(()=>toast('Milestone · '+m.map(x=>x[0]).join(', ')+' · +'+m.reduce((n,x)=>n+x[1],0)+' XP'),400);try{localStorage.setItem(key,JSON.stringify(db));localStorage.setItem('alter.worlds',JSON.stringify(others));localStorage.setItem('alter.theme',theme);localStorage.setItem('alter.photos',photos);localStorage.setItem('alter.lang',lang);volatile=false}catch{volatile=true;toast('Storage unavailable. Keep this tab open.')}}
const name=a=>a===-1?esc(s.me.name):esc(who(s,a)[0]);
const slug=accountSlug;
const handle=a=>esc(accountHandle(s,a));
function mentionText(text){
 const mentions=resolvedMentions(s,text);
 let result='',offset=0;
 for(const match of mentionTokens(text)){
  const a=mentions.get(match.index);if(a===undefined)continue;
  result+=esc(text.slice(offset,match.index))+btn('person:'+a,esc(match[0]),'mention');
  offset=match.index+match[0].length;
 }
 return result+esc(text.slice(offset));
}
const safePhoto=src=>typeof src==='string'&&/^data:image\/(?:jpeg|png|webp|gif);base64,[a-z\d+/=]+$/i.test(src)?src:'';
const useCommons=()=>photos==='on'&&typeof location!=='undefined'&&/^https?:$/.test(location.protocol);
function catalogPhoto(c){
 if(!c||photos!=='on')return '';
 return (typeof celebrityPhotos!=='undefined'&&Object.hasOwn(celebrityPhotos,c[0])&&celebrityPhotos[c[0]])||(useCommons()?commons(c[4]):'');
}
const starField=c=>({pop:'music',hiphop:'music',kpop:'music',arab:'music',sport:'sport',creators:'creators'})[c[2]]||'city';
function catalogCover(c){
 if(!c||photos!=='on')return '';
 if(c[0]==='Cristiano Ronaldo'&&typeof alterCover!=='undefined')return alterCover;
 const l=starCovers[starField(c)];return useCommons()&&l?.length?commons(l[celebs.indexOf(c)%l.length],900):'';
}
function starStoryPhoto(c){if(!useCommons())return '';if(starStory[c[0]])return commons(starStory[c[0]],640);const l=starCovers[starField(c)];return commons(l[(celebs.indexOf(c)+1)%l.length],640)}
// Made-up people get a faceless free-licence Wikimedia Commons photo matching their bio (offline: one of the bundled Unsplash photos). Never AI art.
const npcPool={"back":["Woman with mid-back length black hair from behind (20 March 2024).jpg","Woman with mid-back length black hair from behind.jpg","Behind his back (Unsplash).jpg"],"gym":["Woman lifting dumbbells in a modern gym during a workout session focused on strength training and fitness.jpg","Strength training and fitness workout in a home gym setting with dumbbells and exercise gear.jpg","Strength training session in a gym focusing on leg workouts with dumbbells closeup.jpg","Fitness enthusiast lifts vibrant dumbbell during home workout.jpg","Gym Dumbbells For Working Out (193383405).jpeg","Barbell and Dumbbells in a local health club.jpg","Dumbbells in a local Gym.jpg","Close-up Hand holding dumbbell in gym.jpg","Gym, Katowice (LRM 20240811 093821).jpg","Colorful pile of dumbbells at the gym.jpg","Kinchostadium1008081.JPG","Kinchostadium1008082.JPG","Kinchostadium1008083.JPG","Kinchostadium1008084.JPG","2011-06-07 Basketball in hoop still shot.jpg","Basketball court amidst HDB flats in Chinatown, Singapore - 20130209.jpg"],"nature":["Mountains in snow, Mountain lake, Chola Valley, Nepal, Himalayas.jpg","Zagedan Lakes, Mountain cirque, Caucasus Mountains.jpg","Ergaki, Mountain lake Skazka, Rock formations, Sayan Mountains, Russia.jpg","Peyto Lake in winter.jpg","Landscape Arnisee-region.JPG","Frosty Raftsundet landscape with Trolltindan in morning, 2012 October.JPG","Mountain Peak, Alaska (1999).jpg","Landscape in Peyriac-de-Mer, february 2018 (05).jpg","Lamarckia aurea20150524 3247.jpg","Indoor plants at Kolkata airport 01.jpg","Indoor plants at Kolkata airport 02.jpg","Ponytail Palm Houseplant.jpg","Houseplant Calathea orbifolia.jpg","Large majesty palm houseplant outdoors.jpg","P1170085 Coenonympha glycerion.jpg","Bananenfalter, Caligo atreus dionysos 1.JPG","Peacock butterfly (Aglais io) 2.jpg","Gold rim swallowtail (Battus polydamas jamaicensis) underside worn 2.JPG","Common brimstone butterfly (Gonepteryx rhamni) male.jpg","Autumn leaf (Doleschallia bisaltide) Bali I.jpg","Bouquet of Flowers (Bouquet de Fleurs).jpg","Flower Bouquet-2.jpg","Poppies bouquet 2017 G1.jpg"],"beach":["Sunset patenga sea beach.JPG","Sailing boat at sunset, Ionian Sea, Albania.jpg","Leigh-on-Sea beach sunset (Unsplash).jpg","Raised beach western Crete.jpg","Kizhunna beach Sea waves 2.JPG","Kizhunna beach Sea waves 1.JPG","Kizhunna beach Sea waves 3.JPG","Long Spit Sea of Azov2.jpg","Underwater mcmurdo sound.jpg","Underwater world.jpg","Ocean underwater fish.jpg","Common lionfish at Shaab El Erg reef.JPG","Aegires gardineri Papua New Guinea by Nick Hobgood-001.jpg","MarsSunset.jpg","Sunset clouds and crepuscular rays over pacific edit.jpg","Cumulonimbus sunset panorama, Albury NSW Australia.jpg","Colorful sky with orange clouds reflecting in the water of a paddy field, at sunset, Vang Vieng, Laos.jpg","Water reflection of a wooden hut with colorful sky and karst mountains in a paddy field at sunset Vang Vieng Laos.jpg"],"city":["New York City at night HDR.jpg","Québec city at night, view from Lévis city.jpg","New York Midtown Skyline at night - Jan 2006 edit1.jpg","Kansas City, MO skyline at night.jpg","Manhattan from Weehawken, NJ.jpg","Hong Kong skyscrapers in a night of typhoon.jpg","Lower Manhattan from Jersey City November 2014 panorama 3.jpg","Neon.JPG","Wrocławskie ZOO neon fot BMaliszewska.jpg","Night in Shinjuku 3.JPG","Dülmen, Viktorkirmes auf dem Overbergplatz -- 2014 -- 3738 (2).jpg","NEON in Wrocław (Breslau).jpg"],"coffee":["Latte and dark coffee.jpg","Cup of coffee with latte art 2016.jpg","Cappuccino with latte art on Coffee Right in Brno, Brno-City District.jpg","Making of Latte art of cappuccino on Coffee Right in Brno, Brno-City District.jpg","HK Coffee latte art practice and practice Aug-2013.JPG","HK Coffee latte art sweet milk Aug-2013.JPG","Latte art at Balzac's.jpg","Latte art in a Starbucks Coffe Shop.jpg","Pizza on plate.jpg","Pizza (28098723117).jpg","Pizza (42039182355).jpg","Pizza (25569355408).jpg","Pizza Delicious, Piety Street, New Orleans Slices.jpg","L&B Spumoni Gardens pizza (41436).jpg"],"anime":["DFC 4147 Colorful anime figurines on display at a bustling convention table each character full of personality and detail.jpg","DFC 6089 A cozy display of colorful anime figures and a beckoning maneki-neko lit warmly against a dim background.jpg","Akihabara August 2014 09.JPG","Manga bookshop in Hanoi, Vietnam.jpg","Aokomoriuta's bookshelves with books and mangas 20090215.jpg","International Manga Museum.jpg","Used manga at B Street Books, San Mateo.JPG","Big Bad Wolf Books Jakarta 2017 Manga and Comic section.jpg"],"music":["Studio Headphones.jpg","Headphones 1.jpg","Guitarra eléctrica.JPG","Electric Guitar Store.jpg","Monarch electric guitar body.jpg","0 Rockinger electric guitar 1980s vintage.jpg","0 Rockinger electric guitar body 1980s vintage.jpg","Isonez Stratocaster Type electric guitar body.jpg","12in-Vinyl-LP-Record-Angle.jpg","Groove and needle in close embrace from beginning to end.jpg","DJ Setup Vinyl Records.jpg","Record cabinet designed to showcase vinyl.jpg","Record cabinet designed to play more vinyl.jpg","Bose QuietComfort 25 Acoustic Noise Cancelling Headphones with Carry Case.jpg","Headphones on wood in black and white (Unsplash).jpg","Headphones on desk.jpg","Headphones 3.jpg"],"car":["Porsche 911, 70 Years Porsche Sports Car, Berlin (1X7A3904).jpg","Chevrolet Corvette C5 sports car, Rostov-on-Don, Russia.jpg","20170624 Schneeberglandrallye DSC 7444.jpg","Porsche 356 No. 1 Roadster, 70 Years Porsche Sports Car, Berlin (1X7A3875).jpg","Porsche Mission E, 70 Years Porsche Sports Car, Berlin (1X7A3885).jpg","Porsche 911 No 1000000, 70 Years Porsche Sports Car, Berlin (1X7A3888).jpg","Porsche Panamera Turbo S Sport Turismo e-hybrid, 70 Years Porsche Sports Car, Berlin (1X7A3892).jpg"],"cat":["Felis catus-cat on snow.jpg","Calico cat, - Assisi, Italy.jpg","Tabby cat with blue eyes-3336579.jpg","Close-up of a cat-CN.jpg","Silver Tabby Cat Portrait in Texas.jpg","Kali the Calico Cat (close up).jpg","Black cat close-up (8385441616).jpg","Naro, blue-eyed cross-siamese cat, at Josselin 04.jpg","Portrait of a Dog (4760643633).jpg","White horse portrait.jpg","Piebald horse in the Cotswolds.jpg","Horse December 2014-1.jpg"],"sneakers":["Vans sneakers and socks.jpg","Street dance sneakers (Fuego).jpg","Houston sneakers (Unsplash).jpg","Haxby Collective (24185585463).jpg","North Star sneakers (1).jpg","North Star sneakers (2).jpg","SkateBoard 2429.jpg","Skateboarders skate at Tompkins Square Park.jpg","Nash Vintage 60's Wooden Deck Shark Skateboard.jpg"],"any":["HK 長洲公共圖書館 Cheung Chau Public Library 名偵探柯南 bookbacks Dec-2013.JPG","Summer Reading (Unsplash).jpg","Candle light reading.jpg","Vintage Kodak Brownie 8mm Movie Camera, Turret f-1.9 (12160983035).jpg","Vintage Kodak Brownie 8mm Movie Camera, Turret f-1.9 (12161761246).jpg","Group of Vintage Minature Novelty Cameras- HIT Camera, Minetta Camera & Kent Camera (8453592003).jpg","Vintage Camera (Unsplash).jpg","Space Shuttle Discovery under a full moon, 03-11-09.jpg","FullMoon2010.jpg","Full moon over Gullmarn fjord at Holma Marina 1.jpg","Full moon over Gullmarn fjord at Holma Marina 2.jpg","Full moon on night sky.jpg","Rain window (7988700965).jpg","Rain on glass from below.jpg","Floodlight through rain on a window - 2.jpg"]};
const hashOf=label=>[...label].reduce((total,char)=>total+char.codePointAt(0),0);
function npcFile(a){if(a<0||starOf(a)||safePhoto(s.pics?.[a])||!useCommons())return '';const files=(s.avatarFile??={});if(files[a])return files[a];
 const [n,bio]=who(s,a),used=new Set(Object.values(files)),list=npcPool[npcAvatar(bio,n)]||[],all=[...new Set(Object.values(npcPool).flat())];
 return files[a]=list.find(f=>!used.has(f))||all.find(f=>!used.has(f))||all[hashOf(n)%all.length]}
function npcAvatar(bio,label){
 if(/\b(anime|manga|cosplay|otaku)\b|أنمي|مانغا/i.test(bio))return 'anime';
 if(/\b(gym|coach|athlet\w*|workout|fitness|train\w*|teammate|football\w*|boxer|weightlift\w*)\b|رياضة|نادي|تمارين/i.test(bio))return 'gym';
 if(/\b(nature|hiking|outdoors|plants|forest|travel\w*|surfer|climb\w*|wildlife|garden\w*)\b|طبيعة|سفر/i.test(bio))return 'nature';
 if(/\b(makeup|make-up|lipstick|beauty|cosmetic\w*|fashion\w*)\b|مكياج|موضة/i.test(bio))return 'lips';
 if(/\b(singer|rapper|producer|dj|music\w*|songwriter|band)\b/i.test(bio))return 'music';
 if(/\b(barista|cafe|café|chef|food\w*|baker)\b/i.test(bio))return 'coffee';
 if(/\b(cars?|driver|racing|racer|mechanic)\b/i.test(bio))return 'car';
 if(/\b(cats?|pets?|vet)\b/i.test(bio))return 'cat';
 if(/\b(surf\w*|beach|sailor|island)\b/i.test(bio))return 'beach';
 if(/\b(news|journalist|reporter|gossip|founder|investor|ceo|business|agent|manager)\b/i.test(bio))return 'city';
 if(/\b(stan|fan|sneaker\w*|dancer|street)\b/i.test(bio))return 'sneakers';
 return hashOf(label)%2?'hair':'back';
}
function pic(a,w){
 const label=a===-1?s.me.name:who(s,a)[0];
 const upload=safePhoto(s.pics?.[a]),personStar=starOf(a);
 const kind=a>=0&&!upload&&!personStar?npcAvatar(who(s,a)[1],label):'';
 const file=kind?npcFile(a):'',art=file?commons(file):'';
 return ava(label,upload||catalogPhoto(personStar)||art,w,a,art?kind:'');
}
const person=(a,w=44)=>btn('person:'+a,pic(a,w),'portrait','View '+(a===-1?'your profile':name(a)));
const row=(a,t,action='person:'+a,extra='')=>btn(action,pic(a,45)+'<span class="grow"><b>'+name(a)+'</b><small dir="auto">'+esc(t)+'</small></span>'+extra,'row');
const clock=()=>{let t=s.time+1080;return 'Day '+(1+Math.floor(t/1440))+' · '+(Math.floor(t/60)%12||12)+':'+String(t%60).padStart(2,'0')+(t%1440>=720?' PM':' AM')};
// No drawn or generated art: real photos (uploads or Wikimedia Commons) or a plain letter, like X's default avatar.
const ava=(n,src,w,k=0,kind='')=>'<span class="face mono"'+(kind?' data-avatar="'+kind+'"':'')+' style="width:'+w+'px;height:'+w+'px;font-size:'+Math.round(w*.42)+'px;background:var(--avatar)">'+esc(([...(n||'?')][0]||'?').toUpperCase())+(src?'<img src="'+src+'" alt="" loading="lazy" onerror="this.remove()">':'')+'</span>',
 mosaic=files=>useCommons()&&files.length?'<div class="mosaic" aria-hidden="true">'+files.slice(0,8).map(x=>'<img src="'+commons(x)+'" alt="" loading="lazy" onerror="this.remove()">').join('')+'</div>':'';
let newMe=null;
function welcome(){if(newMe){app.innerHTML='<div class="pick-world">'+codeLogo+'<h2>Choose your world</h2><p>Hi '+esc(newMe.name)+'. Pick a ready-made world or make your own.</p>'+chooser()+'</div>';wire();translate(app);return}
app.innerHTML=`<div class="welcome"><section class="cover">${mosaic(celebs.filter((c,k)=>k%9===0).map(c=>c[4]))}${codeLogo}<div><h1>Live another<br>life.</h1><p>Post, DM and make choices while 100+ stars, rivals and news pages react, remember and change their minds about you.</p></div></section><section class="entry"><form id="join"><div class="eyebrow">ALTER &nbsp; / &nbsp; LIVE ANOTHER LIFE</div><h2>Create your persona</h2><p>Then choose the world you enter.</p><label for="name">Display name</label><input id="name" maxlength="28" placeholder="Your name" required autocomplete="off" dir="auto"><label for="handle">Username</label><input id="handle" maxlength="22" pattern="[A-Za-z0-9_.]{1,22}" placeholder="your.handle" required autocomplete="off"><label for="bio">Bio</label><input id="bio" maxlength="110" placeholder="Who you are, in a line" dir="auto"><button class="primary full">Continue ${icon('arrow')}</button><small class="center">Your persona and worlds are saved in this browser.</small></form></section></div>`;
$('#name').oninput=e=>{if(!$('#handle').dataset.edited)$('#handle').value=e.target.value.toLowerCase().trim().replace(/\s+/g,'.').replace(/[^a-z0-9_.]/g,'').slice(0,22)};
$('#handle').oninput=e=>e.target.dataset.edited='yes'
}
function pop(title,body,kind=''){modal.className=kind;modal.innerHTML='<header><h3 id="dialog-title">'+title+'</h3>'+btn('close',icon('close'),'','Close')+'</header>'+body;if(!modal.open)modal.showModal();translate(modal);modal.querySelector('textarea')?.focus()}
function timeView(){pop('Your timeline','<p>'+clock()+' · '+esc(s.name||'Your world')+'</p>'+btn('plan',icon('event',18)+' Plan something'+(s.plans.length?' · '+s.plans.length+' coming up':''),'option')+[1,3,24].map(h=>btn('advance:'+h,'Advance '+(h===24?'one day':h+' hour'+(h>1?'s':''))+icon('arrow',17),'option')).join('')+btn('worlds','Worlds · '+esc(s.name||'Dubai After Hours')+icon('arrow',17),'option')+btn('theme',icon('theme')+' Use '+(theme==='dark'?'light':'dark')+' mode','option')+btn('photos','Real photos · '+(photos==='on'?'On (Wikimedia Commons)':'Off'),'option')+btn('lang','Language · '+(lang==='ar'?'العربية':'English'),'option')+btn('export','Download save','option')+'<label class="option">Import a save<input type="file" accept="application/json,.json" id="importf" hidden></label><small>'+(volatile?'Storage unavailable':'Autosaved in this browser')+' · '+(aiOn?'Claude replies':'Local simulation')+'</small>');$('#importf').onchange=e=>importSave(e.target)}
function ago(p){let m=s.time-p.time;return m<1?'now':m<60?m+'m':m<1440?Math.floor(m/60)+'h':Math.floor(m/1440)+'d'}
// One post, laid out like X: avatar on the left, everything else in a column beside it.
const postActionKeys={like:'liked',repost:'shared',save:'saved'};
function postControl(p,action){
 const on=!!p[postActionKeys[action]];
 const count=action==='like'?p.likes:p.shares;
 const label={save:'Bookmark',like:'Like',repost:'Repost'}[action];
 const cls=action==='save'?'bookmark':on?(action==='like'?'heart':'on'):'';
 return btn(action+':'+p.id,icon(action,18)+(action==='save'?'':num(count+Number(on))),cls,label).replace('<button ','<button aria-pressed="'+on+'" ');
}
function post(p,open=false){
 if(!p)return '<p class="empty">This post is unavailable.</p>';
 const a=p.a,k=':'+p.id,big=a>=0&&(starOf(a)||/^News/.test(who(s,a)?.[1]||''));
 const aboutMe=a!==-1&&(p.text.includes('@'+s.me.handle)||p.text.includes(s.me.name));
 const copy='<div class="copy" dir="auto"'+(open?'':' data-post-body="'+p.id+'"')+'>'+mentionText(p.text)+'</div>';
 const img=safePhoto(p.img);
 return '<article class="'+(open?'open':'')+(aboutMe?' about-me':'')+'" data-post="'+p.id+'">'+person(a,40)+'<div class="body">'+
 (p.shared?'<small class="re">'+icon('repost',14)+' You reposted</small>':'')+
 '<div class="by">'+btn('person:'+a,'<b>'+name(a)+'</b>'+(big?publicBadge(!starOf(a)):'')+'<small>@'+handle(a)+' · '+ago(p)+'</small>','who')+(a===-1?btn('more'+k,'<span aria-hidden="true">···</span>','more','More options'):'')+postControl(p,'save')+'</div>'+
 copy+(img?'<img class="photo" src="'+img+'" alt="Photo in the post" loading="lazy">':'')+
 '<div class="actions">'+btn('post'+k,icon('messages',18)+num(Math.max(p.replies.length,p.talk||0)),'reply','Replies')+postControl(p,'repost')+postControl(p,'like')+
 '<span class="views" aria-label="'+num(views(p))+' views">'+icon('views',16)+num(views(p))+'</span></div></div>'+
 (open&&p.out?'<details class="wide-out"><summary>Post outcome</summary>'+outcomeHtml(p.out)+'</details>':'')+
 (open?'<div class="thread">'+p.replies.map(([i,t])=>'<div class="comment">'+person(i,36)+'<div>'+btn('person:'+i,'<b>'+name(i)+'</b>'+(i>=0&&i<1000&&starOf(i)?publicBadge():''))+' <small>@'+handle(i)+'</small><div dir="auto">'+mentionText(t)+'</div>'+(i===-1?'':btn('replyto:'+i,icon('messages',14)+' Reply','replyto','Reply to '+name(i)))+'</div></div>').join('')+'</div>':'')+'</article>';
}
function updatePostControl(p,action){
 for(const el of document.querySelectorAll('[data-a="'+action+':'+p.id+'"]')){
  const tmpl=document.createElement('template');
  tmpl.innerHTML=postControl(p,action);
  const updated=tmpl.content.firstElementChild;
  el.innerHTML=updated.innerHTML;
  el.className=updated.className;
  el.setAttribute('aria-pressed',updated.getAttribute('aria-pressed'));
  if(p[postActionKeys[action]]&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)el.querySelector('svg')?.animate?.([{transform:'scale(.8)'},{transform:'scale(1.2)',offset:.55},{transform:'scale(1)'}],{duration:220});
 }
 if(action==='save'&&!p.saved&&(page==='bookmarks'||page==='home'&&tab===2))document.querySelector('[data-post="'+p.id+'"]')?.remove();
}
const num=n=>Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(n),views=p=>Math.round(p.likes*(25+p.id*7%35))+p.replies.length*140+p.id*97%500+40;
const bar=n=>'<div class="bar"><i style="width:'+n+'%"></i></div>',signed=v=>'<span class="'+(v<0?'down':'up')+'">'+(v>0?'+':'')+v+'</span>';
// What a post did: followers, XP, who changed their mind about you and why, quests finished.
function outcomeHtml(o){return '<div class="outcome"><p><b>'+signed(o.f)+' followers</b> · <b>+'+o.xp+' XP</b></p><p>'+esc(o.story)+'</p>'+(o.stats&&Object.keys(o.stats).length?'<p class="skills">'+Object.entries(o.stats).map(([k,v])=>k+' '+signed(v)).join(' · ')+'</p>':'')+o.changes.map(([a,v,r])=>row(a,r,'person:'+a,signed(v))).join('')+o.done.map(([t,x])=>'<p class="quest">✓ '+esc(t)+' <b>+'+x+' XP</b></p>').join('')+'</div>'}
let lastMoment=null;
function outcomeView(o,what='post'){const mine=s.posts.find(p=>p.a===-1);lastMoment={kind:what,text:what==='post'?mine?.text||'':(o.title?o.title+'. ':'')+(o.story||''),heat:what==='post'?mine?.heat:7};pop('Outcome',outcomeHtml(o)+btn('nextday','See tomorrow’s reactions '+icon('arrow',18),'primary full nextday')+(db.undo?btn('undo',icon('rewind')+' Undo this '+what,'option'):''))}
// The next morning: a day card, then the new posts drop in with a pill like X.
function revealDay(n){pop('','<div class="daycard"><small>A new day</small><h2>Day '+today(s)+'</h2><p>'+clock().split(' · ')[1]+' · '+n+' new posts</p></div>'+btn('close','See what people said','primary full'),'sheet daycard-sheet');if(n)$('.main header')?.insertAdjacentHTML('afterend',btn('newposts',icon('arrow',14)+' '+n+' new posts','newpill','Show new posts').replace('<button','<button id="newpill"'))}
// Notifications about the same thing are grouped: "Omar, Layla and 2 others replied to your post".
const noteFilters=[['','All'],['replied','Replies'],['mention','Mentions'],['liked','Likes'],['repost','Reposts'],['followed','Followers'],['message','Messages'],['story','Stories'],['event','Events'],['relationship','Relationships']];
function inbox(){
 const grouped=new Map();
 for(const [a,t,d,i] of s.notes){
  if(noteFilter&&!t.toLowerCase().includes(noteFilter))continue;
  const key=t+'|'+d+'|'+i;
  if(!grouped.has(key))grouped.set(key,{who:[],t,d,i});
  const group=grouped.get(key);
  if(!group.who.includes(a))group.who.push(a);
 }
 const rows=[...grouped.values()].map(({who,t,d,i})=>'<div class="notice"><span class="stack">'+who.slice(0,3).map(a=>person(a,35)).join('')+'</span>'+btn(d+':'+i,'<span class="grow"><b>'+(who.length<3?who.map(name).join(' and '):name(who[0])+', '+name(who[1])+' and '+(who.length-2)+' others')+'</b><small>'+esc(t)+'</small></span>','row')+'</div>').join('');
 return '<div class="filters pad" aria-label="Notification filters">'+noteFilters.map(([key,label])=>btn('noteFilter:'+key,label,key===noteFilter?'chosen':'')).join('')+'</div><div id="notes-results">'+(rows||'<p class="empty">No matching activity.</p>')+'</div>';
}
function progress(){let known=[...new Set([...Object.keys(s.chat),...Object.keys(s.why)].map(Number))].sort((a,b)=>s.trust[b]-s.trust[a]);
return '<div class="pad progress"><small>MAIN GOAL · LEVEL '+level(s)+'</small><h2>'+esc(s.goal||goal)+'</h2>'+bar(goalPct(s))+'<p>'+goalPct(s)+'% · '+s.xp%100+' / 100 XP to level '+(level(s)+1)+'</p><h3>Side quests</h3>'+s.quests.map(([t,x])=>'<p class="quest">'+esc(t)+' <b>+'+x+' XP</b></p>').join('')+'<h3>Skills</h3>'+stats.map(k=>'<p class="stat"><span>'+k+'</span><b>'+s.stats[k]+'</b></p>'+bar(s.stats[k])).join('')+'<h3>Milestones ('+s.miles.length+'/'+milestones.length+')</h3>'+milestones.map(([t,,x])=>'<p class="quest'+(s.miles.includes(t)?' got':'')+'">'+(s.miles.includes(t)?'✓ ':'')+esc(t)+' <b>+'+x+' XP</b></p>').join('')+'<h3>Relationships ('+known.length+')</h3></div>'+known.map(a=>row(a,s.why[a]?.[1]||C()[a][1],'person:'+a,'<span class="trust">'+s.trust[a]+'%'+(s.why[a]?' '+signed(s.why[a][0]):'')+'</span>')).join('')}
// Your saved worlds and a form to make a new one with Claude.
let armed=-1;
function worlds(){return '<div class="pad"><small>NOW PLAYING</small><h2>'+esc(s.name||'Dubai After Hours (old save)')+'</h2><p>Day '+today(s)+' · '+s.followers.toLocaleString()+' followers</p>'+others.map((d,k)=>'<div class="saved">'+btn('world:'+k,'<span class="grow"><b>'+esc(d.s.name||'Dubai After Hours')+'</b><small>Day '+today(d.s)+' · '+d.s.followers.toLocaleString()+' followers</small></span>'+icon('arrow',17),'option')+btn('del:'+k,armed===k?'Tap again to delete':'Delete','danger','Delete '+esc(d.s.name||'Dubai After Hours'))+'</div>').join('')+'<h3>New world</h3></div>'+chooser()+'<form id="world" class="pad" hidden><h3>New world</h3><label for="setting">World setting</label><textarea id="setting" required maxlength="1600" dir="auto" placeholder="Where and when it happens, who is in it, what is going on, and who you are there"></textarea><label for="goal">Main goal</label><input id="goal" maxlength="140" dir="auto" placeholder="e.g. Become the biggest artist in London" autocomplete="off"><button class="primary full">Create with Claude</button><small>'+(aiOn?'Takes about a minute. Your current world stays saved.':'Needs Claude replies: run npm run dev with a key in .env.')+'</small></form>'}
function feed(ps){let last=today(s);return ps.map(p=>{let d=1+Math.floor((p.time+1080)/1440),h=d<last?'<p class="day">'+(today(s)-d===1?'Yesterday':'Day '+d)+'</p>':'';last=Math.min(last,d);return h+post(p)}).join('')||'<p class="empty">Nothing here yet.</p>'}
function inputForm(id,ph,value=''){return '<form class="send" id="'+id+'"><input required maxlength="400" dir="auto" autocomplete="off" value="'+esc(value)+'" placeholder="'+ph+'" aria-label="'+ph+'"><button class="primary" aria-label="Send">'+icon('send')+'</button></form>'}
const storyLines={gym:['Leg day. Do not talk to me.','PR today. Still shaking.'],nature:['Phone off, head clear.','Found my quiet place.'],beach:['Salt hair, no plans.','Sunset therapy.'],city:['City still awake. Me too.','Late meeting, later dinner.'],coffee:['Third coffee. Still not human.','Best spot in town, not telling you where.'],anime:['New figure arrived. The shelf is full.','Rewatching it for the 4th time, no shame.'],music:['Headphones on, world off.','Wrote something tonight. Not ready.'],car:['Took the long way home.','She sounds better at night.'],cat:['The real boss of this house.','He sat on my laptop. Meeting cancelled.'],sneakers:['New pair, no regrets.','Wore them once and they are already famous.'],back:['Not ready for my close-up.','Mood today.'],hair:['Hair day. Rare.','Do not ask how long this took.'],star:['Behind the scenes today.','Nobody saw this part.','Quiet day for once. Feels strange.','You only see the highlights.']};
function storyOf(a){
 const n=who(s,a)[0],c=starOf(a),own=(s.stories||[]).find(x=>x[0]===a);
 const kind=c?'star':npcAvatar(who(s,a)[1],n),k=hashOf(n)+((s.time/1440)|0);
 let img=safePhoto(s.pics?.[a])||'';
 if(c)img=starStoryPhoto(c)||catalogPhoto(c)||img;
 else if(!img){const list=npcPool[kind]||npcPool.any,local=typeof npcPhotos!=='undefined'?npcPhotos:{};img=useCommons()?commons(list[(k+1)%list.length],640):local[kind]||local.back||''}
 const lines=storyLines[kind]||storyLines.back;
 return {img,text:own?own[1]:lines[k%lines.length],time:own?own[2]:null};
}
function storyPeople(){return [...new Set([...(s.stories||[]).map(x=>x[0]),...s.posts.map(p=>p.a)].filter(a=>a>=0&&a<1000&&s.following.includes(a)&&starOf(a)))].slice(0,12)}
function home(){
 const people=storyPeople();
 const stories=people.length?'<div class="story-tray">'+btn('tray:-1',icon('back',16),'','Previous stories')+'<div class="stories">'+people.map(a=>btn('story:'+a,'<span>'+pic(a,53)+'</span>'+name(a).split(' ')[0],s.viewed.includes(a)?'viewed':'','View story by '+name(a))).join('')+'</div>'+btn('tray:1',icon('arrow',16),'','More stories')+'</div>':'';
 return stories+'<div class="quick">'+person(-1,39)+btn('create','What’s happening?','grow')+btn('drama',icon('event',19),'','Start an event')+btn('create',icon('edit',19),'','Write a post')+'</div><div class="tabs">'+['For you','Following','Saved'].map((t,i)=>btn('tab:'+i,t,tab===i?'active':'')).join('')+'</div><div id="feed">'+homeFeed()+'</div>';
}
function homeFeed(){return feed(s.posts.filter(p=>!tab||(tab===1?p.a===-1||s.following.includes(p.a):p.saved)))}
let storyId=-1,storyFrame=0;
function storyStep(n){
 const list=storyPeople(),next=list[list.indexOf(storyId)+n];
 if(next===undefined){if(n>0)modal.close();return}
 showStory(next);
}
function showStory(a){
 if(!storyPeople().includes(a))return;
 storyId=a;
 if(!s.viewed.includes(a)){s.viewed.push(a);save()}
 document.querySelector('[data-a="story:'+a+'"]')?.classList?.add('viewed');
 const st=storyOf(a),img=st.img;
 pop(name(a),'<div class="story-tools">'+btn('storyStep:-1',icon('back',18),'','Previous story')+btn('pauseStory','Pause')+btn('storyStep:1',icon('arrow',18),'','Next story')+'</div><progress class="story-progress" max="8000" value="0" aria-label="Story progress"></progress><div class="story">'+person(a,64)+(img?'<img class="storyimg" src="'+img+'" alt="Story attachment">':'')+'<strong dir="auto">'+esc(st.text)+'</strong><small>'+(st.time!=null?ago({time:st.time}):'Story')+'</small></div>'+(s.blocked.includes(a)?'':'<form class="send" id="sreply" data-to="'+a+'"><input required maxlength="300" dir="auto" autocomplete="off" placeholder="Write a reply" aria-label="Reply to story"><button class="primary" aria-label="Send">'+icon('send')+'</button></form>'),'story-viewer');
 const progress=$('.story-progress'), area=$('.story');
 let startX=0;
 area.ontouchstart=e=>{startX=e.changedTouches[0].clientX};
 area.ontouchend=e=>{const delta=e.changedTouches[0].clientX-startX;if(Math.abs(delta)>45)storyStep((delta<0?1:-1)*(lang==='ar'?-1:1))};
 cancelAnimationFrame(storyFrame);
 function tick(t){
  const step=t-(progress.lastTick||t);
  progress.lastTick=t;
  if(!modal.open||progress!==$('.story-progress'))return;
  if(!progress.paused&&!$('#sreply input')?.matches(':focus'))progress.value+=step;
  if(progress.value>=progress.max)storyStep(1);
  else storyFrame=requestAnimationFrame(tick);
 }
 storyFrame=requestAnimationFrame(tick);
}
const photo=(a,cover=false)=>'<label class="option upload">'+(cover?'Change cover':'Upload a photo')+'<input type="file" accept="image/*" data-pic="'+a+'" data-cover="'+cover+'"></label>';
function editProfile(){
 pop('Edit profile','<form id="edit-profile"><label for="edit-name">Display name</label><input id="edit-name" required maxlength="28" value="'+esc(s.me.name)+'"><label for="edit-handle">Username</label><input id="edit-handle" required maxlength="22" pattern="[A-Za-z0-9_.]{1,22}" value="'+esc(s.me.handle)+'"><label for="edit-bio">Bio</label><textarea id="edit-bio" maxlength="110" dir="auto">'+esc(s.me.bio)+'</textarea><button class="primary full">Save profile</button></form>');
}
function profile(a,entry){
 const player=a===-1, active=!entry, c=entry||starOf(a);
 const n=entry?esc(c[0]):name(a), user=entry?slug(c[0]):handle(a);
 const bio=entry?c[1]:player?s.me.bio:who(s,a)[1];
 const posts=active?s.posts.filter(p=>p.a===a||player&&p.shared):[];
 const replies=active?s.posts.filter(p=>p.replies.some(([id])=>id===a)):[];
 const category=c?groups[c[2]]:player?'':bio.split(' · ')[0];
 const file=c&&useCommons()?c[4]:active&&!player&&a<1000?npcFile(a):'';
 const actions=entry?btn('star:'+idx,'Follow','follow')+btn('starChat:'+idx,'Message','secondary'):player?btn('settings','Settings','secondary'):followButton(a)+(s.blocked.includes(a)?'':btn('chat:'+a,'Message','secondary'));
 const avatar=active?pic(a,94):ava(c[0],catalogPhoto(c),94,idx);
 const cover=(active&&safePhoto(s.covers[a]))||catalogCover(c);
 const controls=active&&!c?photo(a)+photo(a,true)+(s.pics[a]?btn('restorePic:'+a,'Restore default picture','option'):'')+(s.covers[a]?btn('restoreCover:'+a,'Restore default cover','option'):'')+(player?btn('editProfile','Edit profile','option'):''):'';
 const details=active&&!player&&a<1000?'<label for="chem">Your chemistry</label><select id="chem" data-chem="'+a+'"><option value="">None</option>'+Object.keys(chemistry).map(k=>'<option'+(s.chem?.[a]===k?' selected':'')+'>'+k+'</option>').join('')+'</select><p>'+(s.blocked.includes(a)?'Blocked you · ':'')+'Trust '+s.trust[a]+' / 100'+(s.why[a]?' · '+signed(s.why[a][0])+' '+esc(s.why[a][1]):'')+'</p>'+(s.facts[a]?.length?'<h3>What '+n.split(' ')[0]+' remembers</h3>'+s.facts[a].map(f=>'<small>'+esc(f)+'</small>').join(''):''):'';
 return '<div class="profile"><div class="profile-cover">'+(cover?'<img src="'+cover+'" alt="" onerror="this.remove()">':'')+'<span>'+esc(category)+'</span></div><div class="profile-top">'+avatar+'<div class="profile-actions">'+actions+'</div></div><h2>'+n+(c?publicBadge():'')+'</h2><small dir="ltr">@'+user+'</small><p class="profile-bio" dir="auto">'+esc(bio)+'</p><div class="profile-counts"><span><b>'+num(entry?c[3]:player?s.followers:fans(s,a))+'</b> followers</span>'+(player?'<span><b>'+s.following.length+'</b> following</span>':'')+'<span><b>'+posts.length+'</b> posts</span></div>'+
  (c?.[0]==='Cristiano Ronaldo'&&photos==='on'?'<small>Photos by Anna Nessi · <a href="'+credit('Cristiano Ronaldo 2018.jpg')+'" target="_blank" rel="noopener">Portrait</a> · <a href="'+credit('Rui Patrício & Cristiano Ronaldo.jpg')+'" target="_blank" rel="noopener">Cover</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a></small>':file?'<small><a href="'+credit(file)+'" target="_blank" rel="noopener">Photo: Wikimedia Commons</a></small>':'')+
  '<small class="simulation-note">Fictional simulation</small>'+
  (active?'<details><summary>'+(player?'Edit photo':'Account details')+'</summary>'+controls+details+'</details>':'')+
  '</div><div class="tabs">'+(player?['Posts','Replies','Media','Likes']:['Posts','Replies','Media']).map((t,i)=>btn('profileTab:'+i,t,profileTab===i?'active':'')).join('')+'</div>'+
  (entry&&profileTab===0?'<section class="preview-post"><strong>'+n+'</strong><small>Sample post</small><p dir="auto">'+esc(c[5])+'</p></section>':feed([posts,replies,posts.filter(p=>safePhoto(p.img)),s.posts.filter(p=>p.liked)][profileTab]));
}
function find(q=''){
 const ids=[-1,...C().map((_,i)=>i),...s.crowd.map((_,i)=>1000+i)];
 const bio=a=>a<0?s.me.bio:who(s,a)[1];
 return ids.filter(a=>category!=='News'||a>=1000||/^News/.test(bio(a))).filter(a=>matches(q,name(a),handle(a),bio(a))).map(a=>identity('person:'+a,pic(a,45),name(a),handle(a),esc(bio(a)),fans(s,a),!!starOf(a),a<0?'':followButton(a))).join('')||'<p class="empty">No people found.</p>';
}
function exploreResults(){
 return (!searchQuery&&!category&&recentSearches.length?'<div class="pad"><h3>Recent searches</h3><div class="chips">'+recentSearches.map((q,i)=>btn('recent:'+i,esc(q),'chip')).join('')+'</div></div>':'')+(!searchQuery&&!category?trending():'')+(!category||category==='People'||category==='News'?'<h3 class="pad group">People in your world</h3><div id="people">'+find(searchQuery)+'</div>':'')+
  (category!=='People'&&category!=='News'?'<h3 class="pad">Celebrities</h3><div id="stars">'+stars(searchQuery)+'</div>':'');
}
function bubble(a,text,received=false){return '<div dir="auto" class="bubble '+(a===-1?'mine':received?'received':'')+'">'+mentionText(text)+'</div>'}
function conversations(previews=true){
 const ids=Object.keys(s.chat).map(Number).sort((a,b)=>Number(s.unread.includes(b))-Number(s.unread.includes(a)));
 return '<div class="conversation-search"><input type="search" placeholder="Search conversations" aria-label="Search conversations"></div><div class="conversation-results">'+(ids.length?ids.map(a=>row(a,previews?s.chat[a].at(-1)[1]:'@'+handle(a),'chat:'+a,s.unread.includes(a)?'<i aria-label="Unread"></i>':'')).join(''):'<p class="empty">Open a profile to start a conversation.</p>')+'</div>';
}
function isNearBottom(history){return history.scrollHeight-history.scrollTop-history.clientHeight<60}
function appendMessages(values){
 const history=$('.history');
 if(!history?.insertAdjacentHTML)return render();
 const latest=isNearBottom(history);
 history.insertAdjacentHTML('beforeend',values.map(([a,t])=>bubble(a,t,true)).join(''));
 if(latest)history.scrollTop=history.scrollHeight;
 $('[data-a="latest"]').hidden=isNearBottom(history);
}
function content(){
switch(page){
case 'home':return home();
case 'explore':return '<div class="discover pad"><input id="search" type="search" value="'+esc(searchQuery)+'" placeholder="Search people or interests" aria-label="Search people"><div class="filters">'+[['','For you'],['People','People'],['News','News'],...Object.entries(groups)].map(([g,label])=>btn('category:'+g,esc(label),g===category?'chosen':'')).join('')+'</div></div><div id="results">'+exploreResults()+'</div>'+'<form id="addp" class="pad"><h3>Add someone</h3><label for="pname">Name</label><input id="pname" required maxlength="40" dir="auto" autocomplete="off" placeholder="Anyone, real or made up"><label for="pabout">Who they are</label><input id="pabout" maxlength="300" dir="auto" autocomplete="off" placeholder="e.g. Pop star, my old classmate"><label for="pfol">Followers (optional)</label><input id="pfol" type="number" min="0" max="1000000000" inputmode="numeric" placeholder="e.g. 2500000"><label for="pchem">Chemistry</label><select id="pchem">'+Object.keys(chemistry).map(k=>'<option>'+k+'</option>').join('')+'</select><button class="primary full">Add to my world</button></form>';
case 'profile':case 'person':return profile(idx);
case 'directory':return profile(null,celebs[idx]);
case 'bookmarks':return feed(s.posts.filter(p=>p.saved));
case 'messages':return conversations();
case 'chat':return '<div class="chat-split"><section class="conversation-list">'+conversations(false)+'</section><div class="chat">'+row(idx,'Private simulation')+'<div class="history" data-chat="'+idx+'" aria-label="Messages">'+(s.chat[idx]||[]).map(([a,t])=>bubble(a,t)).join('')+(pendingChat?.world===s&&pendingChat.id===idx?bubble(-1,pendingChat.text):'')+'</div>'+btn('latest','Latest messages','latest').replace('<button ','<button hidden ')+'<span class="typing" role="status">'+(pendingChat?.world===s&&pendingChat.id===idx?name(idx)+' is typing…':'')+'</span>'+inputForm('dm','Write a message',drafts.get(idx)||'')+'</div></div>';
case 'progress':return progress();
case 'worlds':return worlds();
case 'notes':return inbox();
case 'post':return post(s.posts.find(p=>p.id===idx),true)+inputForm('reply','Write a reply')
}}
const pages={home:'Home',explore:'Explore',create:'New post',messages:'Messages',profile:'Profile',chat:'Conversation',post:'Post',person:'Profile',directory:'Profile',notes:'Notifications',progress:'Progress',worlds:'Worlds',bookmarks:'Bookmarks',settings:'Settings'};
const navIcons={worlds:'explore',bookmarks:'save',settings:'time'};
const mainLinks=['home','explore','notes','messages','bookmarks','progress','worlds','profile','settings'];
const mobileLinks=['home','explore','create','notes','messages'];
function navLink(n,mobile=false){
 const selected=page===n||(n==='messages'&&page==='chat');
 const count=n==='notes'?s.seen:n==='messages'?s.unread.length:0;
 const badge=count?'<i aria-hidden="true"></i>':'';
 const classes=[selected?'selected':'',n,!mobile&&!mobileLinks.includes(n)?'desktop-only':''].join(' ');
 return btn(n,icon(navIcons[n]||n,22)+'<span>'+pages[n]+'</span>'+badge,classes,pages[n]+(count?' ('+count+' unread)':'')).replace('<button ',selected?'<button aria-current="page" ':'<button ');
}
let lastView='',deleted=null;
// Phone drawer: your profile on top, slides in from the side, swipe or tap outside to close.
function openDrawer(){pop('',btn('profile',pic(-1,44)+'<span class="grow"><b>'+esc(s.me.name)+'</b><small>@'+esc(s.me.handle)+'</small><small><b>'+num(s.followers)+'</b> followers · <b>'+s.following.length+'</b> following</small></span>','row drawer-me')+mainLinks.map(n=>btn(n,icon(navIcons[n]||n,20)+pages[n],'option')).join(''),'drawer');let x0=0;modal.ontouchstart=e=>{x0=e.changedTouches[0].clientX};modal.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x0;if((lang==='ar'?dx:-dx)>50)modal.close()};modal.onclick=e=>{if(e.target===modal)modal.close()}}
function toggleNav(force){const m=force??(document.documentElement.dataset.nav==='mini'?'':'mini');document.documentElement.dataset.nav=m;try{localStorage.setItem('alter.nav',m)}catch{}}
function render(){
 document.documentElement.dataset.theme=theme;
 document.documentElement.dir=lang==='ar'?'rtl':'ltr';
 document.documentElement.lang=lang;
 if(!s)return welcome();
 upgrade(s);
 const tray=$('.stories');
 if(tray?.querySelectorAll)storyScroll=tray.scrollLeft;
 const currentChat=$('.history');
 if(currentChat?.dataset?.chat&&currentChat.dataset.chat===String(idx))chatScroll.set(idx,currentChat.scrollTop);
 const desktop=mainLinks.map(n=>navLink(n)).join('')+navLink('create');
 const mobile=mobileLinks.map(n=>navLink(n,true)).join('');
 const back=stack.length&&['chat','post','person','directory','notes'].includes(page);
 const worldName=esc(s.name||'Dubai After Hours (old save)');
 try{document.documentElement.dataset.nav=localStorage.getItem('alter.nav')||''}catch{}
 const entering=page+':'+idx!==lastView;lastView=page+':'+idx;
 app.innerHTML='<div class="shell"><aside>'+btn('navmini',codeLogo,'logo-toggle','Collapse or expand the sidebar')+'<nav class="desktop-nav" aria-label="Main navigation">'+desktop+'</nav><nav class="mobile-nav" aria-label="Mobile navigation">'+mobile+'</nav><div class="bottom">'+row(-1,'@'+s.me.handle,'profile')+'</div></aside><section class="main'+(entering?' enter':'')+'"><header>'+
 (back?btn('back',icon('back'),'','Back'):btn('drawer',pic(-1,33),'mobile-only','Open navigation'))+
 '<h3>'+(['person','profile'].includes(page)?name(idx):page==='directory'?esc(celebs[idx][0]):pages[page])+'</h3>'+btn('time',icon('time',16)+clock(),'clock','Timeline')+'</header>'+content()+
 '</section><section class="rail" aria-label="Current world">'+btn('explore',icon('explore',18)+' Search ALTER','rail-search')+
 '<div class="world">'+mosaic(C().map(c=>star(c[0])?.[4]).filter(Boolean))+'<small>'+clock()+'</small><h2>'+worldName+'</h2></div>'+
 '<div class="rail-actions">'+btn('time',icon('time',16)+'Advance time')+btn('drama',icon('event',16)+'Start an event')+'</div>'+trending()+
 '<h3>In your circle</h3>'+(close(s).filter(a=>s.trust[a]>=30).slice(0,4).map(a=>row(a,C()[a][1].split(' · ')[0])).join('')||'<p class="empty-hint">Nobody yet. Follow, reply and DM people to build your circle.</p>')+
 '<small>'+(aiOn?'Claude replies':'Local simulation')+' · '+(volatile?'Session only':'Autosaved')+'</small></section></div>';
 if(page==='home'&&$('.stories')?.querySelectorAll)$('.stories').scrollLeft=storyScroll;
 if(page==='chat'){
  const history=$('.history');
  history.scrollTop=chatScroll.get(idx)===Infinity||!chatScroll.has(idx)?history.scrollHeight:chatScroll.get(idx);
  history.onscroll=()=>{$('[data-a="latest"]').hidden=isNearBottom(history)};
  if(history.querySelectorAll)history.onscroll();
 }
 if(page==='messages'||page==='chat'){
  const field=$('.conversation-search input');
  field.oninput=()=>{for(const item of document.querySelectorAll('.conversation-results .row'))item.hidden=!matches(field.value,item.textContent)};
 }
if(page==='person'||page==='profile'){for(const p of document.querySelectorAll('[data-pic]'))p.onchange=()=>upload(p);let c=$('[data-chem]');if(c)c.onchange=()=>{let a=Number(c.dataset.chem);if(c.value)s.chem[a]=c.value;else delete s.chem[a];save();toast(c.value?name(a)+' · '+c.value:'Chemistry cleared')}}
if(page==='explore')$('#search').oninput=e=>{searchQuery=e.target.value;$('#results').innerHTML=exploreResults();translate($('#results'))}
if(page==='worlds')wire();translate(app)
}
function wire(){
 const query=$('#starq');if(!query?.addEventListener)return;
 const form=query.closest('form'),results=$('#starlist'),count=$('#star-count');
 const selection=form.starSelection=new Set();
 const track=()=>{
  for(const input of results.querySelectorAll('input[type=checkbox]')){
   const id=Number(input.value);
   if(input.checked)selection.add(id);else selection.delete(id);
  }
  count.textContent=selection.size+' selected';
 };
 query.oninput=()=>{track();results.innerHTML=starPicks(query.value,selection)};
 results.onchange=track;
}
let stack=[];
function rememberView(){
 const tray=$('.stories');
 if(page==='home'&&tray?.querySelectorAll)storyScroll=tray.scrollLeft;
 if(page==='chat'&&$('.history')?.querySelectorAll){
  const history=$('.history');
  chatScroll.set(idx,history.scrollHeight-history.scrollTop-history.clientHeight<60?Infinity:history.scrollTop);
  drafts.set(idx,$('#dm input').value);
 }
}
function resetNavigation(){
 stack=[];page='worlds';idx=-1;profileTab=0;storyScroll=0;searchQuery='';category='';drafts.clear();chatScroll.clear();
}
function go(p,i=-1){
 rememberView();
 if(['post','chat','person','directory','notes'].includes(p)&&(p!==page||i!==idx))stack.push([page,idx,scrollY,profileTab]);
 else if(!['post','chat','person','directory','notes'].includes(p))stack=[];
 if(p==='person'||p==='profile'||p==='directory')profileTab=0;
 page=p;idx=i;
 if(p==='chat')s.unread=s.unread.filter(a=>a!==i);
 if(p==='notes')s.seen=0;
 save();render();window.scrollTo(0,0);
}
function settings(){
 const toggle=(act,text)=>btn(act,text,'option');
 pop('Settings','<h4>Account</h4>'+toggle('profile','Profile')+
 '<h4>Appearance & accessibility</h4>'+toggle('theme','Switch theme')+'<small>Uses your device’s reduced motion preference.</small>'+
 '<h4>Language & photos</h4>'+toggle('lang','Language · '+(lang==='ar'?'العربية':'English'))+toggle('photos','Real photos · '+(photos==='on'?'On':'Off'))+
 '<h4>Gameplay</h4>'+toggle('worlds','Worlds')+toggle('time','Your timeline')+'<small>'+(aiOn?'Claude replies':'Local simulation')+'</small>'+
 '<h4>Save management</h4>'+toggle('export','Download save')+'<label class="option">Import a save<input type="file" accept="application/json,.json" id="importf"></label>'+
 '<h4>About ALTER</h4><small>Live another life. Posts and conversations are fictional simulations.</small>','settings');
 $('#importf').onchange=e=>importSave(e.target);
}
function trending(){
 const tags=new Map();
 for(const p of s.posts.slice(0,30))for(const tag of p.text.match(/#[\p{L}\p{N}_]+/gu)||[])tags.set(tag,(tags.get(tag)||0)+1);
 const recentPosts=s.posts.slice(0,20);
 if(!tags.size&&recentPosts.length)return '<h3>Active conversations</h3>'+[...recentPosts].sort((a,b)=>b.replies.length-a.replies.length).slice(0,2).map(p=>row(p.a,p.text,'post:'+p.id)).join('');
 return tags.size?'<h3>Trending in your world</h3>'+[...tags].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([tag])=>btn('trend:'+esc(tag),esc(tag),'option')).join(''):'';
}
document.addEventListener('click',e=>{
let b=e.target.closest('[data-a]');
if(!b){
 const body=e.target.closest('[data-post-body]');
 if(body&&!window.getSelection()?.toString())go('post',Number(body.dataset.postBody));
 return;
}
let [a,n]=b.dataset.a.split(':'),i=Number(n);if(a==='pickMention')return pickMention(i);
if(a==='hint')return hint(i);if(!['removePhoto','storyStep','pauseStory'].includes(a))modal.close();if(a!=='undo')db.undo=null;if(a!=='del')armed=-1;
if(a==='close')return;
if(a==='back'){rememberView();let [p,k,y,t]=stack.pop()||['home',-1,0,0];page=p;idx=k;profileTab=t;render();scrollTo(0,y);return}
if(a==='replyto'){const f=$('#reply input');if(!f)return;f.value='@'+handle(i)+' ';f.focus();f.setSelectionRange(f.value.length,f.value.length);f.closest('form').dataset.replyTo=i;f.scrollIntoView({block:'center',behavior:'smooth'});return}
if(a==='more')return pop('Post',btn('delpost:'+i,icon('close',18)+' Delete','option danger'),'sheet');
if(a==='delpost')return pop('Delete post?','<p>This can’t be undone and it will be removed from your profile, the timeline of any accounts that follow you, and from search results.</p>'+btn('confirmDel:'+i,'Delete','primary danger full')+btn('close','Cancel','secondary full'),'sheet');
if(a==='confirmDel'){const k=s.posts.findIndex(p=>p.id===i&&p.a===-1);if(k<0)return;deleted=[s.posts.splice(k,1)[0],k,s.notes.filter(n=>n[2]==='post'&&n[3]===i)];s.notes=s.notes.filter(n=>!(n[2]==='post'&&n[3]===i));save();modal.close();if(page==='post'&&idx===i)go('home');else render();clearTimeout(timer);$('#toast').innerHTML='Your post was deleted '+btn('undoDel','Undo','undo');timer=setTimeout(()=>{$('#toast').textContent='';deleted=null},5000);return}
if(a==='undoDel'){if(!deleted)return;const [p,k,ns]=deleted;s.posts.splice(k,0,p);s.notes.push(...ns);deleted=null;save();render();toast('Post restored');return}
if(a==='drawer')return openDrawer();
if(a==='settings')return settings();
if(a==='editProfile')return editProfile();
if(a==='restorePic'||a==='restoreCover'){
 delete (a==='restorePic'?s.pics:s.covers)[i];save();return render();
}
if(a==='trend'){searchQuery='';category='';return pop(esc(n),feed(s.posts.filter(p=>p.text.includes(n))))}
if(a==='create')return compose();
if(a==='removePhoto'){shot=null;$('#preview').hidden=true;$('#pimg').value='';b.hidden=true;return}
if(a==='latest'){const history=$('.history');history.scrollTop=history.scrollHeight;return}
if(a==='time')return timeView();
if(a==='plan')return planView();
if(a==='navmini'){if(matchMedia('(min-width:1131px)').matches)toggleNav();else go('home');return}
if(a==='story')return showStory(i);
if(a==='storyStep')return storyStep(i);
if(a==='pauseStory'){const progress=$('.story-progress');progress.paused=!progress.paused;b.textContent=progress.paused?'Resume':'Pause';return}
if(a==='tray'){const tray=$('.stories');tray?.scrollBy({left:i*240*(lang==='ar'?-1:1),behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return}
if(a==='begin'){let me=newMe||s.me;newMe=null;return begin(i<presets.length?preset(me,i):start(me))}
if(a==='del'){if(armed!==i){armed=i;return render()}armed=-1;others.splice(i,1);save();render();toast('World deleted');return}
if(a==='noteFilter'){noteFilter=n;return render()}
if(a==='category'){category=n;return render()}
if(a==='recent'){searchQuery=recentSearches[i]||'';return render()}
if(page==='explore'&&['person','directory','star','starChat'].includes(a)&&searchQuery.trim()){const q=searchQuery.trim();const j=recentSearches.indexOf(q);if(j>=0)recentSearches.splice(j,1);recentSearches.unshift(q);recentSearches.splice(5)}
if(a==='profileTab'){profileTab=i;return render()}
if(a==='directory'){let c=celebs[i];if(!c)return;let existing=catalogPerson(c);return existing<0?go(a,i):go('person',existing)}
if(a==='star'||a==='starChat'){
 const c=celebs[i];if(!c)return;let id=catalogPerson(c);
 if(id<0)id=addPerson(s,[c[0],c[1],c[5],0,c[3]],'');
 if(a==='starChat')return go('chat',id);
 if(!s.following.includes(id))s.following.push(id);
 if(page==='directory'){page='person';idx=id}
 save();render();toast(c[0]+' is In your world');return;
}
if(a==='photos'){photos=photos==='on'?'off':'on';save();render();return settings()}
if(a==='lang'){lang=lang==='ar'?'en':'ar';save();return location.reload()}
if(a==='export')return exportSave();
if(a==='world'){let d=others.splice(i,1)[0];if(!d)return;others.push(db);db=d;s=db.s;resetNavigation();tab=0;go('home');toast(s.name||'Dubai After Hours (old save)');return}
if(a==='drama'){
 const w=s,show=e=>{pending=e||incident(w);save();situation()};
 if(!aiOn)return show();if(busy)return toast('Waiting for a reply…');busy=true;toast('Something is happening…');
 claude('event',{me:w.me,trust:w.trust,followers:w.followers,posts:recent(w,20),world:wd(w,relevant(w))}).then(e=>{busy=false;show(e)});return}
if(a==='pick')return answer(pending?.choices[i],i);
if(a==='undo'){if(db.undo){db.s=s=db.undo;db.undo=null;tab=0;go('home');toast('Post undone')}return}
if(a==='nextday'){modal.close();const m=(s.time+1080)%1440;return advanceBy(((540-m+1440)%1440||1440)/60,lastMoment)}
if(a==='newposts'){$('#newpill')?.remove();window.scrollTo({top:0,behavior:'smooth'});return}
if(a==='advance')return advanceBy(i);
function advanceBy(i,about){
 const step=(world,dms)=>{const before=s.posts.length;advance(w,i,world,dms,about);tab=0;lastView='';go('home');if(about)revealDay(s.posts.length-before);else if(!runPlans(w))toast(clock())},w=s;
 if(!aiOn)return step();
 if(busy)return toast('Waiting for a reply…');busy=true;toast('Time passes…');
 claude('life',{hours:i,count:about?10:postsFor(i),about:about||undefined,clock:clock(),me:w.me,trust:w.trust,posts:recent(w,20),world:wd(w,[...relevant(w,'',6),...castOf(w).map((_,i)=>i).filter(i=>(i+w.seq)%7===0)])}).then(r=>{busy=false;if(Array.isArray(r?.stories)&&r.stories.length){(w.stories??=[]).unshift(...r.stories.map(([a,x])=>[a,String(x).slice(0,120),w.time]));w.stories.length=Math.min(w.stories.length,30)}step(r?.posts,r?.dms)});return}
if(a==='theme'){theme=theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme;save();return}
else if(a==='tab'){
 tab=i;const target=$('#feed');
 if(!target?.querySelectorAll)return render();
 target.innerHTML=homeFeed();translate(target);
 for(const control of document.querySelectorAll('[data-a^="tab:"]'))control.classList.toggle('active',control.dataset.a==='tab:'+i);
 return;
}
else if(a==='follow'||a==='unfollow'){
 const following=s.following.includes(i);
 if(a==='follow'&&following)return pop('Unfollow '+name(i)+'?','<p>Their posts will leave your Following feed.</p>'+btn('unfollow:'+i,'Unfollow','primary')+btn('close','Cancel','secondary'));
 s.following=following?s.following.filter(x=>x!==i):[...s.following,i];
 save();
 for(const control of document.querySelectorAll('[data-a="follow:'+i+'"]')){
  const on=s.following.includes(i);
  control.textContent=lang==='ar'?ar[on?'Following':'Follow']:on?'Following':'Follow';
  control.classList.toggle('on',on);
  control.setAttribute('aria-pressed',on);
 }
 return;
}
else if(Object.hasOwn(postActionKeys,a)){
 const p=s.posts.find(p=>p.id===i);if(!p)return;
 const k=postActionKeys[a];p[k]=!p[k];
 if(a!=='save')bond(s,p.a,p[k]?1:-1);
 save();updatePostControl(p,a);
 if(p[k])document.querySelectorAll('[data-a="'+a+':'+i+'"]').forEach(x=>{x.classList.remove('burst');void x.offsetWidth;x.classList.add('burst')});
 if(a!=='like')toast(p[k]?(a==='save'?'Bookmarked':'Reposted to profile'):'Removed');
 return;
}
else return go(a,Number.isFinite(i)?i:-1);
save();render()
});
let mentionField=null, mentionStart=0;
document.addEventListener('input',e=>{
 const field=e.target;
 if(!field.matches('#publish textarea,#reply input,#dm input'))return;
 field.parentElement.querySelector('.mention-options')?.remove();
 const before=field.value.slice(0,field.selectionStart);
 const match=before.match(/(?:^|\s)@([\p{L}\p{N}_.]*)$/u);
 if(!match)return;
 const query=match[1].toLowerCase();
 const ids=C().map((_,i)=>i).filter(a=>accountHandle(s,a).startsWith(query)||name(a).toLowerCase().startsWith(query)).slice(0,5);
 if(!ids.length)return;
 mentionField=field;mentionStart=before.lastIndexOf('@');
 field.insertAdjacentHTML('afterend','<div class="mention-options" aria-label="Mention someone">'+ids.map(a=>btn('pickMention:'+a,name(a)+' <small>@'+handle(a)+'</small>','mention-choice')).join('')+'</div>');
});
function pickMention(a){
 const field=mentionField;
 if(!field?.isConnected)return;
 field.setRangeText('@'+accountHandle(s,a)+' ',mentionStart,field.selectionStart,'end');
 field.parentElement.querySelector('.mention-options')?.remove();
 field.focus();
 if(field.oninput)field.oninput();
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&e.target===mentionField&&e.target.parentElement.querySelector('.mention-options')){e.target.parentElement.querySelector('.mention-options').remove();e.preventDefault();return}
 if(!modal.open||modal.className!=='story-viewer'||e.target.matches('input,textarea'))return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();storyStep((e.key==='ArrowRight'?1:-1)*(lang==='ar'?-1:1))}
});
modal.addEventListener?.('close',()=>{if(storyFrame){cancelAnimationFrame(storyFrame);storyFrame=0}});
document.addEventListener('submit',e=>{
e.preventDefault();let f=e.target,t=f.querySelector('textarea,input').value.trim();if(!t&&f.id!=='own')return toast('Enter some text first');
if(f.id==='edit-profile'){
 Object.assign(s.me,{name:t,handle:$('#edit-handle').value,bio:$('#edit-bio').value});save();modal.close();return render();
}
if(f.id==='join'){newMe={name:t,avatar,handle:$('#handle').value,bio:$('#bio').value||'New here'};render();window.scrollTo(0,0);return}
if(f.id==='own'){let me=newMe||s.me,setting=$('#setting').value.trim(),goal=$('#goal').value.trim()||'Become famous',selected=new Set(f.starSelection||[]),visible=[...f.querySelectorAll('#starlist input')];
 for(const input of visible){
  const id=Number(input.value);
  if(input.checked)selected.add(id);else selected.delete(id);
 }
 let picked=[...selected].map(id=>celebs[id]);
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
 pendingChat={world:w,id:a,text:t};f.querySelector('input').value='';drafts.delete(a);appendMessages([[-1,t]]);$('.typing').textContent=name(a)+' is typing…';
 claude('chat',{a,me:w.me,trust:w.trust[a],history:[...(w.chat[a]||[]),[-1,t]],posts:recent(w,12),facts:w.facts[a]||[],world:wd(w,[a,...relevant(w,t,5)])}).then(r=>{busy=false;pendingChat=null;message(w,a,t,r?.reply);if(r?.remember)(w.facts[a]??=[]).push(r.remember),w.facts[a]=w.facts[a].slice(-12);if(r)toast('');save();if(s===w&&page==='chat'&&idx===a){$('.typing').textContent='';appendMessages(w.chat[a].slice(-1))}});
 return
}
if(f.id==='publish'){db.undo=structuredClone(s);let p=publish(s,t);if(img)p.img=img;modal.close();tab=0;go('home');outcomeView(p.out);return}
if(f.id==='dm'){message(s,idx,t);drafts.delete(idx);f.querySelector('input').value='';save();appendMessages(s.chat[idx].slice(-2));return}
if(f.id==='reply'){let p=s.posts.find(p=>p.id===idx);
 if(aiOn&&(p.a===-1||p.a>=0&&p.a<1000)){if(busy)return toast('Waiting for a reply…');busy=true;const w=s;f.querySelector('input').value='';toast(name(p.a)+' is typing…');
  claude('reply',{post:[p.a,p.text],thread:thread(w,p.replies),text:t,me:w.me,trust:w.trust,world:wd(w,p.a>=0?[p.a,...relevant(w,t,6)]:[...addressed(w,t),...p.replies.map(([x])=>x).filter(x=>x>=0&&x<1000).slice(-2),...relevant(w,t,5)])}).then(r=>{busy=false;comment(w,p.id,t,r?.replies);if(r)toast('');save();render()});return}
 comment(s,idx,t)}
save();render();f.id==='dm'?$('#dm input').focus():$('#reply input').scrollIntoView()
});
{let x0=null;document.addEventListener('pointerdown',e=>{x0=e.target.closest?.('aside')?e.clientX:null});document.addEventListener('pointerup',e=>{if(x0==null)return;const dx=(e.clientX-x0)*(lang==='ar'?-1:1);x0=null;if(Math.abs(dx)>60)toggleNav(dx<0?'mini':'')})}
try{if(!sessionStorage.getItem('alter.intro')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){sessionStorage.setItem('alter.intro','1');document.body.insertAdjacentHTML('beforeend','<div class="intro" aria-hidden="true">'+codeLogo+'</div>');setTimeout(()=>document.querySelector('.intro')?.remove(),1200)}}catch{}
render();

