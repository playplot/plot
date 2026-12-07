const vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs');
require('./build');
const code=fs.readFileSync('dist/ALTER.html','utf8').split('<script>')[1].split('</script>')[0];
test('offline bundle event handlers and reload in simulated DOM',()=>{
let storage={},el,actions;
function launch(){
 el={};actions={};const nop=()=>{},element=()=>({innerHTML:'',dataset:{},focus:nop,scrollIntoView:nop,querySelector:nop,showModal:nop,close:nop});
 let document={documentElement:element(),querySelector:q=>el[q]??=element(),querySelectorAll:()=>[],addEventListener:(k,f)=>actions[k]=f,createElement:()=>({toDataURL:()=> 'data:image/jpeg,stub',getContext:()=>({createLinearGradient:()=>({addColorStop:nop}),fillRect:nop,beginPath:nop,arc:nop,fill:nop,drawImage:nop})})};
 vm.runInNewContext(code,{document,structuredClone,localStorage:{setItem:(k,v)=>storage[k]=v,getItem:k=>storage[k]},window:{scrollTo:nop},scrollTo:nop,scrollY:0,clearTimeout:nop,setTimeout:nop});
}
function click(a){assert.ok((el['#app'].innerHTML+el['#modal'].innerHTML).includes('data-a="'+a+'"'),a);actions.click({target:{closest:()=>({dataset:{a}})}})}
function send(id,value){actions.submit({preventDefault(){},target:{id,querySelector:()=>({value})}})}
function check(t){assert.ok(el['#app'].innerHTML.includes(t),t)}
launch();check('Create your persona');el['#handle'].value='sam';el['#bio']={value:'Founder'};send('join','Sam');check('Choose your world');check('Pop Stars');assert.ok(!el['#app'].innerHTML.includes('Dubai After Hours'));assert.ok(!el['#app'].innerHTML.includes('Meridian'));
click('begin:0');check('Home');click('create');send('publish','Fake friends only love success <script>');assert.match(el['#modal'].innerHTML,/followers/);check('&lt;script&gt;');click('like:50');click('repost:50');click('save:50');click('post:50');send('reply','hello');check('hello');click('explore');click('person:0');click('chat:0');send('dm','Secret blue falcon');
launch();click('messages');click('chat:0');send('dm','remember?');check('You told me');click('explore');click('person:2');click('chat:2');send('dm','remember?');assert.ok(!el['#app'].innerHTML.includes('falcon'));click('profile');check('Founder');click('settings');click('theme');click('explore');check('Celebrities');check('Taylor Swift');click('star:53');assert.ok(JSON.parse(storage['alter.afterhours.1']).s.extra.some(([n])=>n==='Lionel Messi'));click('person:2');click('follow:2');assert.ok(JSON.parse(storage['alter.afterhours.1']).s.following.includes(2));click('home');click('notes');check('replied to you');click('home');click('drama');assert.match(el['#modal'].innerHTML,/Write my own response/);click('pick:0');assert.match(el['#modal'].innerHTML,/Undo this event/);click('drama');send('pick','No comment for now');assert.match(el['#modal'].innerHTML,/Undo this event/);click('notes');check('posted about you');click('progress');check('Side quests');check('Relationships');check('Skills');check('Milestones');click('time');click('worlds');check('NOW PLAYING');check('Football &amp; Sports');click('begin:0');check('Taylor Swift');click('time');click('worlds');check('Pop Stars');click('del:0');check('Tap again to delete');click('del:0');assert.ok(!el['#app'].innerHTML.includes('data-a="world:0"'));
});
