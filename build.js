const fs=require('node:fs'),http=require('node:http');
const read=f=>fs.readFileSync(f,'utf8');
fs.mkdirSync('dist',{recursive:true});
let html=read('index.html').replace('/*css*/',()=>read('style.css')).replace('/*js*/',()=>['art.js','engine.js','app.js'].map(read).join('\n'));
fs.writeFileSync('dist/ALTER.html',html);
if(process.argv.includes('--serve'))http.createServer((req,res)=>{
 res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(html)
}).listen(4317,'127.0.0.1',()=>console.log('ALTER  http://127.0.0.1:4317'));
