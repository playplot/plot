const fs=require('node:fs');require('./build');
async function smoke(){
const out=document.querySelector('pre'),frame=document.querySelector('iframe');
let count=0;
function check(val,what){if(!val)throw Error(what);out.textContent+=++count+' OK '+what+'\n'}
try{
for(const width of [320,390,430,768,1440]){
localStorage.removeItem('alter.test.theme');frame.width=width;frame.height=840;
let load=()=>new Promise(resolve=>{frame.onload=resolve;frame.srcdoc=document.querySelector('template').innerHTML.replace('alter.afterhours.1','alter.test.'+width)});
localStorage.removeItem('alter.test.'+width);
await load();let doc=()=>frame.contentDocument,q=x=>doc().querySelector(x),click=x=>{let el=q('[data-a="'+x+'"]');if(!el)throw Error('Missing '+x);el.click()},put=(k,v)=>q(k).value=v,send=(k,t)=>{put('#'+k+' input',t);q('#'+k).requestSubmit()},fits=()=>doc().documentElement.scrollWidth<=width;
check(fits(),width+' onboarding');check(!q('svg.face')&&!doc().body.innerHTML.includes('data:image/jpeg'),'no drawn art');put('#name','Sam');put('#handle','s.am');q('#join').requestSubmit();check(fits()&&q('[data-a="begin:0"]'),width+' world picker');click('begin:0');check(fits()&&q('article'),width+' feed');
let first=p=>{let el=q('[data-a^="'+p+':"]');if(!el)throw Error('Missing '+p);el.click()};click('create');put('textarea','Fake friends only love success');q('#publish').requestSubmit();check(q('.copy').textContent.includes('Fake'),'published');
first('like');first('repost');first('save');first('post');send('reply','really?');check(doc().body.innerText.includes('really?'),'reply');
click('messages');click('chat:0');send('dm','secret blue falcon');click('explore');check(fits()&&q('[data-a^="star:"]'),width+' explore');first('star');check(doc().body.innerText.includes('In your world'),'add a star');
await load();click('messages');click('chat:0');send('dm','remember?');check([...doc().querySelectorAll('.bubble')].some(b=>b.innerText.includes('falcon')),'reload and recall');click('explore');click('person:2');click('chat:2');send('dm','remember?');check(!q('.history').innerText.includes('falcon'),'private');click('worlds');check(fits(),width+' worlds');click('profile');click('theme');check(fits()&&doc().documentElement.dataset.theme==='light','profile');
localStorage.removeItem('alter.test.'+width)
}
out.textContent+='PASS';frame.remove()
}catch(e){out.textContent+='FAIL '+e.stack}
}
let html=fs.readFileSync('dist/ALTER.html','utf8').replaceAll('alter.theme','alter.test.theme');
fs.writeFileSync('dist/check.html','<!doctype html><meta charset="utf-8"><pre>Running checks\n</pre><iframe></iframe><template>'+html+'</template><script>('+smoke.toString()+')()</script>');
if(process.argv.includes('--check'))require('http').createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fs.readFileSync(req.url==='/check'?'dist/check.html':'dist/ALTER.html'))}).listen(4321,'127.0.0.1');

