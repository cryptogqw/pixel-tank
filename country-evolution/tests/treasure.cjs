const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const file=name=>fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8')
const {chestSpot}=require('../dist/treasure')
const {countries}=require('../dist/atlas')
const {knight}=vm.runInNewContext(file('knights')+';({knight})')
for(const c of countries){
 for(const red of [true,false]){
  const html=knight(c,countries.indexOf(c)%6,red)
  assert(html.includes('flags/'+c.iso+'.png'))
  assert(html.includes(red?'#rimRed':'#rimBlue'))
  assert(html.includes('class="cast"'))
  assert(!/NaN|undefined/.test(html))
 }
}
const noop=()=>{},el={classList:{add:noop,remove:noop,toggle:noop},style:{},addEventListener:noop}
const arena=file('arena')
const {positions}=vm.runInNewContext(arena.slice(0,arena.lastIndexOf('\nloadGame()'))+`
 function positions(slots){
  foes=slots.map(()=>({}))
  const item=([x,y],red)=>({x,y,red})
  return slots.map(i=>item(allyPos(i),false)).concat(foes.map((u,i)=>item(redPos(i),true)))
 }
 ;({positions})
 `,{soundscape:{init:noop},document:{getElementById:()=>el},defs:noop,options:noop,glyph:noop,countries,gameRules:require('../dist/field-rules')})
// Test edge variants for all 32,767 nonempty formation masks.
for(let bits=1;bits<32768;bits++){
 const pieces=positions(Array.from({length:15},(_,i)=>i).filter(i=>bits&(1<<i)))
 for(const roll of [0,.9999]){
  const spot=chestSpot(pieces,false,null,()=>roll)
  assert(spot)
  assert(spot.y>=13&&spot.y<=80)
  for(const p of pieces){
   const small=p.red&&pieces.length>20
   assert(Math.abs(p.x-spot.x)>(small?7.25:9)+6||Math.abs(p.y-spot.y)>(small?4.85:6.3)+3.66)
  }
  assert.deepEqual(chestSpot(pieces,false,spot,()=>1-roll),spot)
 }
}
const full=positions(Array.from({length:15},(_,i)=>i))
assert.equal(chestSpot(full,false).y,42.3)
const gameRules=require('../dist/field-rules'),G=gameRules(countries)
const odds={25:0,50:0,100:0,flag:0}
for(let i=0;i<1000;i++){
 const prize=G.treasure(1,()=>i/1000)
 odds[prize.points||'flag']++
}
assert.deepEqual(odds,{25:300,50:300,100:150,flag:250})
for(const round of [1,3,19,44,45,99,1000]){
 const [lo,hi]=G.range(round)
 for(let i=0;i<21;i++){
  const random=[.85,(i+.5)/21]
  const prize=G.treasure(round,()=>random.shift())
  assert.equal(prize.n,lo+i)
  assert(prize.n<=hi&&prize.n<G.N)
 }
}
// Run the real state and event handlers together. Provide a visual sink
// so the economy checks are independent of CSS timing.
let step,now=0,writes=0,cache,shown=[],rolls=0,roll={points:25}
const chest={...el,hidden:true,setAttribute:noop}
const fake={...el,open:false}
const element=name=>name==='treasure'?chest:fake
const context=vm.createContext({
 document:{hidden:false,getElementById:element},localStorage:{setItem(key,data){writes++;cache=data},getItem(){return cache}},
 location:{search:''},URLSearchParams,defs:noop,options:noop,glyph:noop,countries,gameRules,
 L:(a,b)=>b,performance:{now:()=>now},setInterval(f){step=f},soundscape:{init:noop},
 rng:()=>{rolls++;return roll},present:(prize,where)=>shown.push([prize,where]),assert
})
const run=s=>vm.runInContext(s,context)
run(arena.slice(0,arena.lastIndexOf('\nloadGame()'))+`
 var lang='en',quiet=false,musicOn=true,localize=()=>{}
 render=()=>{deployArrival();save()}
 G.treasure=rng
 loadGame()
 const makeUnit=unit;unit=(...args)=>({...makeUnit(...args),el:{hidden:true}});team.forEach(u=>u.el={hidden:true})
 `+file('treasure')+';showTreasure=present;')
const advance=()=>{for(let i=0;i<50;i++){now+=150;step()}}
for(const field of ['sheet.open','document.hidden','paused','drag']){
 run(field+'=true');advance();assert.equal(chest.hidden,true);run(field+'=false')
}
function collect(){
 const before=writes,previous=rolls
 assert(!chest.hidden)
 chest.onclick();chest.onclick();advance()
 assert.equal(writes,before+1);assert.equal(rolls,previous+1)
 assert.equal(chest.hidden,true)
}
advance();collect()
assert.equal(run('coins'),225);assert.equal(shown.at(-1)[1],'points')
run('loadGame();setupChest()');advance();assert(chest.hidden)
assert.equal(run('coins'),225)
for(const points of [50,100]){
 run('round++');roll={points};advance();collect()
}
assert.equal(run('coins'),375)
// Country zero is a valid recruit. Reload during the animation must not lose it.
run('round++');roll={n:0};advance();collect()
assert.equal(shown.at(-1)[1],'squad')
assert.equal(JSON.parse(cache).arriving,0)
run('loadGame();loadGame()')
assert.equal(run('team.length'),6);assert.equal(run('team.at(-1).n'),0)
assert.equal(run('arriving'),null)
run("round++;fighting=true;phase='ready'");roll={n:19};advance();collect()
assert.equal(shown.at(-1)[1],'next')
assert.equal(run('team.length'),6);assert.equal(run('seen.has(19)'),true)
run('fighting=false;render();render()')
assert.equal(run('team.length'),6);assert.equal(run('bench.at(-1)'),19)
assert.equal(run('new Set(team.map(u=>u.slot)).size'),6)
run('round++;team=Array.from({length:15},(_,i)=>unit(i,i))')
roll={n:18};advance();collect()
assert.equal(shown.at(-1)[1],'bench')
run('loadGame()')
assert.equal(run('bench.at(-1)'),18);assert.equal(run('team.length'),15)
assert.equal(run('coins'),375)
console.log('Both teams, 197 flags, 32767 formations, chest timing, awards, duplicate taps, reload, reserves and combat passed.',odds)
