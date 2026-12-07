const fs=require('node:fs');
const http=require('node:http');
require('./build');

async function smoke(){
 const out=document.querySelector('pre'),frame=document.querySelector('iframe');
 const widths=[320,360,375,390,393,412,430,768,1024,1280,1440,1920];
 const source=document.querySelector('template').innerHTML;
 let count=0, scope;
 const check=(value,label)=>{
  if(!value)throw Error(label);
  out.textContent+=++count+' OK '+label+'\n';
 };
 const get=selector=>frame.contentDocument.querySelector(selector);
 const click=action=>{
  const control=get('[data-a="'+action+'"]');
  if(!control)throw Error('Missing '+action);
  control.click();
 };
 const first=action=>{
  const control=get('[data-a^="'+action+':"]');
  if(!control)throw Error('Missing '+action);
  control.click();
 };
 const send=(form,text)=>{
  get('#'+form+' input, #'+form+' textarea').value=text;
  get('#'+form).requestSubmit();
 };
 const search=text=>{
  const field=get('#search');
  field.value=text;
  field.dispatchEvent(new Event('input',{bubbles:true}));
 };
 const fit=width=>frame.contentDocument.documentElement.scrollWidth<=width;
 const saved=()=>JSON.parse(localStorage.getItem(scope+'afterhours.1'))?.s;
 const load=()=>new Promise(resolve=>{
  frame.onload=resolve;
  frame.srcdoc=source.replaceAll('alter.qa.',scope);
 });
 const waitFor=async predicate=>{
  for(let i=0;i<100;i++){if(predicate())return;await new Promise(resolve=>setTimeout(resolve,25))}
  throw Error('Timed out waiting for asynchronous update');
 };
 const clean=()=>{for(const key of ['afterhours.1','worlds','theme','photos','lang'])localStorage.removeItem(scope+key)};
 try{
  for(const width of widths){
   scope='alter.qa.'+width+'.';
   clean();
   frame.width=width;
   frame.height=840;
   localStorage.setItem(scope+'photos','off');
   await load();
   check(fit(width)&&!!get('#join'),width+' onboarding');
   get('#name').value='Sam Test';
   get('#handle').value='sam.test';
   get('#bio').value='A fictional sports writer';
   get('#join').requestSubmit();
   check(fit(width)&&!!get('[data-a="begin:2"]'),width+' world picker');
   click('begin:2');
   check(fit(width)&&!!get('article'),width+' football world');
   click('explore');
   search('cristiano ronaldo');
   get('#people .row').click();
   check(fit(width)&&get('.profile h2').textContent.includes('Cristiano Ronaldo'),width+' football profile');
   click('settings');
   click('theme');
   check(fit(width)&&frame.contentDocument.documentElement.dataset.theme==='light',width+' light mode');
   localStorage.setItem(scope+'lang','ar');
   await load();
   check(fit(width)&&frame.contentDocument.documentElement.dir==='rtl',width+' Arabic reload');
   clean();
  }
  scope='alter.qa.journey.';
  clean();
  frame.width=390;
  localStorage.setItem(scope+'photos','off');
  await load();
  get('#name').value='Sam Test';
  get('#handle').value='sam.test';
  get('#join').requestSubmit();
  click('begin:2');
  click('explore');
  search('cristiano ronaldo');
  const result=get('#people .row');
  const action=result.dataset.a;
  const id=Number(action.split(':')[1]);
  frame.contentWindow.eval('photos="on"');
  result.click();
  check(get('.profile-bio').textContent.includes('Footballer'),'Ronaldo identity and bio');
  await Promise.all([get('.profile-top img').decode(),get('.profile-cover img').decode()]);
  check(get('.profile-top img').naturalWidth>=200&&get('.profile-cover img').naturalWidth>=600,'Licensed portrait and cover decode offline');
  get('.profile-top img').dispatchEvent(new Event('error'));
  check(!get('.profile-top img')&&get('.profile-top .face').textContent.trim()==='C','Failed portrait uses an identity fallback');
  const follow='follow:'+id;
  if(saved().following.includes(id)){click(follow);click('unfollow:'+id)}
  const profile=get('.profile');
  click(follow);
  check(saved().following.includes(id)&&get('.profile')===profile,'Follow updates in place');
  click(follow);
  click('unfollow:'+id);
  check(!saved().following.includes(id),'Unfollow persists');
  let calls=0;
  const win=frame.contentWindow;
  win.fetch=async(url,options)=>{
   if(url!=='/api/chat')throw Error('Unexpected mocked API route');
   const body=JSON.parse(options.body);
   if(body.world.cast.length>12)throw Error('Oversized cast');
   calls++;
   if(calls===1)return {ok:true,json:async()=>({reply:'A mocked reply',remember:'A test memory'})};
   return {ok:false,status:502};
  };
  win.eval('aiOn=true');
  click('chat:'+id);
  send('dm','secret blue falcon');
  await waitFor(()=>get('.history').textContent.includes('A mocked reply'));
  check(saved().facts[id][0]==='A test memory'&&calls===1,'Mocked DM stores private memory once');
  send('dm','remember?');
  await waitFor(()=>get('.history').textContent.includes('You told me'));
  check(calls===2,'Failed API falls back to scripted recall');
  win.eval('aiOn=false');
  const draft=get('#dm input');
  draft.value='An unsent draft';
  click(action);
  click('back');
  check(get('#dm input').value==='An unsent draft','DM draft survives profile round trip');
  click('explore');
  search('Lionel Messi');
  get('#people .row').click();
  first('chat');
  send('dm','remember?');
  check(!get('.history').textContent.includes('falcon'),'No cross-chat memory leakage');
  click('explore');
  search('taylor swift');
  const preview=get('#stars [data-a^="directory:"]').dataset.a;
  const before=JSON.stringify(saved());
  click(preview);
  check(get('.profile h2').textContent.includes('Taylor Swift')&&JSON.stringify(saved())===before,'Read-only celebrity preview');
  click('back');
  check(get('#search').value==='taylor swift','Search survives profile round trip');
  click(preview);
  click('star:'+preview.split(':')[1]);
  check(saved().extra.filter(([name])=>name==='Taylor Swift').length===1,'Following adds one stable identity');
  click('home');
  const pane=frame.contentWindow;
  pane.scrollTo(0,900);
  const position=pane.scrollY;
  first('post');
  click('back');
  check(pane.scrollY===position,'Thread restores scroll position');
  let article=get('article');
  first('like');
  first('repost');
  first('save');
  check(article===get('article'),'Feed reactions retain the same post element');
  first('post');
  send('reply','A test reply');
  check(get('.thread').textContent.includes('A test reply'),'Thread reply');
  click('bookmarks');
  check(!!get('article'),'Bookmark is visible');
  click('home');
  click('create');
  const composer=get('#publish textarea');
  composer.value='@Crist';
  composer.dispatchEvent(new Event('input',{bubbles:true}));
  get('.mention-choice').click();
  check(composer.value==='@cristiano.ronaldo ','Composer suggests the canonical mention');
  send('publish',composer.value+'did you see the training session?');
  const newest=saved().posts[0];
  check(newest.replies.some(([a,t])=>a===id&&t.includes('training session')),'Tagged character answers the post topic');
  check(get('article .mention').dataset.a===action,'Published mention links to the right profile');
  click('close');
  click('notes');
  click('noteFilter:mention');
  check(get('.notice').textContent.includes('mentioned you'),'Offline character mentions appear in Notifications');
  click('noteFilter:');
  const notice=get('.notice .portrait');
  notice.click();
  check(!!get('.profile'),'Notification avatar opens the correct profile');
  click('home');
  first('story');
  check(get('.story-progress')&&get('.story'),'Story viewer');
  click('pauseStory');
  click('storyStep:1');
  click('close');
  click('time');
  click('advance:24');
  check(saved().time===1440,'Time advances offline');
  click('worlds');
  click('begin:6');
  click('worlds');
  click('world:0');
  check(saved().time===1440,'World switch preserves progress');
  await load();
  check(saved().time===1440&&saved().extra.some(([name])=>name==='Taylor Swift'),'Reload restores the correct world');
  clean();
  out.textContent+='PASS';
  frame.remove();
 }catch(e){out.textContent+='FAIL '+e.stack}
}

const standalone=fs.readFileSync('dist/ALTER.html','utf8');
const isolated=standalone.replace(/alter\.(afterhours\.1|worlds|theme|photos|lang)/g,'alter.qa.$1');
fs.writeFileSync('dist/check.html','<!doctype html><meta charset="utf-8"><pre>Running checks\n</pre><iframe></iframe><template>'+isolated+'</template><script>('+smoke.toString()+')()</script>');
if(process.argv.includes('--check')){
 const port=Number(process.env.ALTER_CHECK_PORT||4321);
 http.createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.url==='/api/status'){
   res.setHeader('Content-Type','application/json');
   return res.end('{"ai":false}');
  }
  if(req.url!=='/check'&&req.url!=='/'){
   res.writeHead(404);
   return res.end();
  }
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(fs.readFileSync(req.url==='/check'?'dist/check.html':'dist/ALTER.html'));
 }).listen(port,'127.0.0.1',()=>console.log('ALTER preview http://127.0.0.1:'+port+' · check at /check · scripted replies only'));
}

