// Original vector portraits and a procedurally drawn Dubai skyline.
const portraits=['#c495ff','#ffa783','#95bace','#ebb6c7','#87cfc1','#edc275','#9999df','#c0d19a'];
function face(n,size=44){
const i=n%8,skin=['#c98660','#ac6348','#e4a77d','#f5bb8c','#854836','#d68a60','#c98c75','#653d30'][i],hair=['#241b24','#251420','#261f23','#833927','#221b27','#28202b','#312133','#181822'][i],long=[1,3,5,6].includes(i);
return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 80 80" class="face"><rect width="80" height="80" fill="${portraits[i]}"/><circle cx="66" cy="23" r="29" fill="#fff" opacity=".16"/><path fill="${hair}" d="M19 39Q13 6 40 6T61 40L${long?'68 75H10':'55 43H20'}Z"/><path fill="${skin}" d="M32 49v12L9 74v10h62V74L48 61V49"/><path fill="${['#1a1e30','#faf0db','#303e4e','#461b39','#faf2df','#243635','#151521','#542946'][i]}" d="M3 83Q8 65 31 61Q40 ${long?79:70} 49 61Q72 65 77 83"/><path fill="#301224" opacity=".24" d="M32 51v10l16-4v-7"/><ellipse fill="${skin}" cx="40" cy="35" rx="18" ry="23"/><path fill="${hair}" d="${long?'M19 46Q9 7 40 6Q70 6 60 48Q56 22 46 17Q41 29 20 33':'M20 36L15 22L21 23Q18 14 25 10L29 12Q44 -1 59 12L65 10L60 18L63 22L57 35L53 22Q39 28 26 24Z'}"/>${i%4===0?'<path fill="#2a1c22" d="M22 36Q29 51 40 46Q52 50 58 36Q56 60 40 59Q23 56 22 36"/>':''}<g stroke="#291826" stroke-width="2" stroke-linecap="round" fill="none"><path d="M28 33l7 -1m10 0l7 1M32 37v1m16-1v1"/><path opacity=".4" d="M40 38l-1 5h2"/></g><path d="M36 48Q40 51 45 47" fill="none" stroke="${i%4===0?'#ecd0af':'#8b3d3c'}" stroke-width="1.6"/>${long?'<circle cx="22" cy="44" r="2" fill="#fff1bf"/>':''}${i===2||i===5?'<path fill="#201d2c" d="M23 33h34l-3 9H44l-4-6-4 6H26z"/>':''}</svg>`
}
const artCache={};
function skyline(seed=0){
if(artCache[seed])return artCache[seed];
let c=document.createElement('canvas');c.width=1000;c.height=1200;let g=c.getContext('2d'),s=577+seed,r=()=>((s=s*16807%2147483647)/2147483647),rect=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)},circle=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,7);g.fill()},grad=g.createLinearGradient(0,0,0,1200);
let colors=[['#100e2b','#4c3685','#bc649e','#ffac78','#413668'],['#0b1938','#224375','#567db0','#ffb6a1','#213e61'],['#100e28','#28215e','#653b92','#ce6689','#44346a']][seed%3];
[0,.32,.52,.66,1].forEach((k,i)=>grad.addColorStop(k,colors[i]));rect(0,0,1000,1200,grad);
for(let i=0;i<400;i++)circle(r()*1000,r()*550,r()*1.7,'#ffffff80');
let x=seed%2?305:710;for(let j=150;j>52;j--)circle(x,454,j,'#ffeac403');circle(x,454,54,'#ffefc8');
for(let i=0;i<40;i++)rect(r()*1000,480+r()*240,30+r()*260,r()*3,'#ffd8c62e');
function tower(x,y,w,f,k){
rect(x,y,w,896-y,f);rect(x,y,w*.25,896-y,'#f79dbe28');rect(x+w-2,y,2,896-y,'#ffbb8955');
for(let a=x+4;a<x+w-3;a+=6)for(let b=y+5;b<895;b+=9)if(r()<k)rect(a,b,2.6,3,r()>.5?'#fac39ab0':'#dfdfff75');
}
for(let j=0;j<3;j++){
for(let a=-10;a<1000;){let w=15+r()*68,y=805-r()*(190+j*64);let f=['#875280','#503766','#211e40'][j];tower(a,y,w,f,.43);if(r()>.45){rect(a+w*.25,y-14,w*.5,14,f);rect(a+w*.5,y-60,2,50,f)}a+=w+2}
if(j===1){let t=seed%2?635:463;rect(t,145,3,700,'#2b2347');for(let i=0;i<14;i++){let w=7+i*6; tower(t-w/2+(i%2?2:-2),245+i*37,w,'#2b2347',.7);rect(t-w/2,246+i*37,w,2,'#ffe1af')}circle(t+1,145,2,'#ff8782')}
}
rect(0,882,1000,6,'#ffc990');for(let j=0;j<312;j++){g.globalAlpha=.66;g.drawImage(c,0,880-j,1000,1,(r()-.5)*(6+j*.16),888+j,1000,1)}g.globalAlpha=1;
for(let j=0;j<1300;j++)rect(r()*1000,888+r()*312,r()*42,1+r()*2,r()>.55?'#ffa98b78':'#1816329a');
return artCache[seed]=c.toDataURL('image/jpeg',.91)
}
