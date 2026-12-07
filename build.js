const fs=require('node:fs'),http=require('node:http');
const read=f=>fs.readFileSync(f,'utf8');
fs.mkdirSync('dist',{recursive:true});
const embeddedPhoto=file=>'data:image/jpeg;base64,'+fs.readFileSync('assets/'+file).toString('base64');
const npcPhotos=Object.fromEntries(['back','hair','lips','gym','nature'].map(k=>[k,embeddedPhoto('avatar-'+k+'.jpg')]));
const celebrityPhotos={'Cristiano Ronaldo':embeddedPhoto('ronaldo.jpg')};
for(const [name,file] of [['Lionel Messi','avatar-messi.jpg'],['Taylor Swift','avatar-taylor.jpg'],['Zendaya','avatar-zendaya.jpg']]){
 if(fs.existsSync('assets/'+file))celebrityPhotos[name]=embeddedPhoto(file);
}
const photoData='const celebrityPhotos='+JSON.stringify(celebrityPhotos)+',npcPhotos='+JSON.stringify(npcPhotos)+',alterCover='+JSON.stringify(embeddedPhoto('ronaldo-cover.jpg'))+';';
let html=read('index.html').replace('/*css*/',()=>read('style.css')).replace('/*js*/',()=>[photoData,...['celebs.js','engine.js','app.js'].map(read)].join('\n'));
fs.writeFileSync('dist/ALTER.html',html);
// Install as an app (served page only): manifest, icon and a service worker that keeps the last page for offline starts.
const icon='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#000"/><path fill="#fff" d="M96 448L224 64H288L160 448ZM272 224L312 160L416 448H240L272 384H320Z"/></svg>';
const manifest=JSON.stringify({name:'ALTER',short_name:'ALTER',start_url:'/',display:'standalone',background_color:'#000000',theme_color:'#000000',icons:[{src:'/icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]});
const sw="self.addEventListener('install',e=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(clients.claim()));self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;e.respondWith(fetch(e.request).then(r=>{let c=r.clone();caches.open('alter').then(k=>k.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});";
if(process.argv.includes('--serve')){
 try{process.loadEnvFile('.env')}catch{}
 const ai=require('./ai');
 http.createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  const json=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))};
  if(req.url==='/api/status')return json(200,{ai:ai.ready(),model:ai.model});
  if(req.method==='POST'&&['/api/chat','/api/react','/api/life','/api/world','/api/event','/api/reply','/api/resolve','/api/character','/api/suggest'].includes(req.url)){
   let body='';
   req.on('data',c=>{body+=c;if(body.length>100000)req.destroy()});
   req.on('end',async()=>{
    try{json(200,await ai[req.url.slice(5)](JSON.parse(body)))}
    catch(e){console.error('AI request failed:',e.message);json(502,{error:'ai unavailable'})}
   });
   return;
  }
  const file={'/manifest.webmanifest':['application/manifest+json',manifest],'/icon.svg':['image/svg+xml',icon],'/sw.js':['text/javascript',sw]}[req.url];
  if(file){res.setHeader('Content-Type',file[0]);return res.end(file[1])}
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(html.replace('</head>','<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg"></head>'))
 }).listen(4317,'127.0.0.1',()=>console.log('ALTER  http://127.0.0.1:4317  -  '+(ai.ready()?'Claude replies on ('+ai.model+')':'no ANTHROPIC_API_KEY in .env, scripted replies')));
}
