const fs=require('node:fs'),http=require('node:http');
const read=f=>fs.readFileSync(f,'utf8');
fs.mkdirSync('dist',{recursive:true});
let html=read('index.html').replace('/*css*/',()=>read('style.css')).replace('/*js*/',()=>['art.js','engine.js','app.js'].map(read).join('\n'));
fs.writeFileSync('dist/ALTER.html',html);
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
  res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html)
 }).listen(4317,'127.0.0.1',()=>console.log('ALTER  http://127.0.0.1:4317  -  '+(ai.ready()?'Claude replies on ('+ai.model+')':'no ANTHROPIC_API_KEY in .env, scripted replies')));
}
