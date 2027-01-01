const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs')
const file=name=>fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8')
const {countries}=require('../dist/atlas'),rules=require('../dist/field-rules')(countries)
assert.equal(rules.N,195)
const {outlines,englishNames}=vm.runInNewContext(file('outlines')+file('names')+';({outlines,englishNames})')
let matches=0,combos=0
for(const [i,c] of countries.entries()){
 assert(englishNames[c.iso])
 if(i)assert(rules.stat(i).atk>rules.stat(i-1).atk)
 if(i<195)assert(outlines[c.iso]?.[0].startsWith('M')&&!/NaN/.test(outlines[c.iso][0]))
 for(let j=i;j<195;j++){
   const p=rules.equation(i,j),q=rules.equation(j,i)
   assert.equal(p.out,q.out);combos++
   const error=Math.min(...countries.slice(0,195).map(x=>Math.abs(x.area-p.sum)))
   assert(Math.abs(Math.abs(countries[p.nearest].area-p.sum)-error)<0.00001)
   assert.equal(p.out!=null,p.nearest>j&&error/p.sum<=.050000000001)
   if(p.out!=null)matches++
 }
}
console.log({combos,matches})
assert.equal(rules.equation(2,5).out,6)
assert.equal(rules.equation(0,0).why,'far')
assert.equal(rules.equation(0,5).why,'same')
assert.equal(rules.equation(1,195).why,'star')
assert.equal(rules.award(true,[{n:3}],0).points,150)
assert.equal(rules.award(false,[{n:3}],0).points,0)
assert.deepEqual(rules.award(true,[{n:2}],3793669478).bonuses,[195])
assert.deepEqual(rules.award(true,[{n:2}],51006447199).bonuses,[196])
let seed=439
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let board=[],points=rules.START,round=1,wheel=rules.wheel(round,rng)
for(let i=0;i<2;i++){
 const s=rules.spin({round,wheel,board,points},-i*36,rng);board.push({n:s.n,slot:s.slot});points=s.points
 assert.equal((s.degrees+s.index*36)%360,0);assert.equal(wheel[s.index],s.n)
 wheel=s.next
}
assert.equal(points,0)
assert.equal(rules.spin({board,points,round,wheel},0),null)
assert.equal(rules.spin({board:Array(15),points:200,round,wheel},0),null)
const noop=()=>{}
const tag={classList:{add:noop,remove:noop,toggle:noop},style:{},addEventListener:noop}
const ctx={soundscape:{init:noop,sample:noop},document:{getElementById:()=>tag},defs:noop,options:noop,glyph:noop,assert,countries,gameRules:require('../dist/field-rules'),L:a=>a}
const client=file('arena')
vm.runInNewContext(client.slice(0,client.lastIndexOf('\nloadGame()'))+`
swing=totals=fx=sparks=()=>{}
impact=(u,d)=>{u.hp=Math.max(0,u.hp-d)}
finish=()=>{phase='end'}
function simulate(ids,num,redIds){
 round=num
 team=ids.map((n,i)=>unit(n,i))
 foes=(redIds||G.rivals(ids,num)).map((n,i)=>unit(n,i,true))
 for(const u of all()){
  u.el={style:{},classList:root.classList}
  place(u,...(u.red?redPos(u.slot):allyPos(u.slot)))
 }
 phase='run';strike=0;runTime=0;plan(true)
 while(phase!=='end'&&runTime<180000)tick(48)
 assert.equal(phase,'end')
 return team.some(u=>u.hp>0)
}
`,ctx)
let wins=0,runs=0,worst=0
for(round=1;round<=55;round++){
 const [low,high]=rules.range(round)
 assert.equal(low,Math.min(174,4*(round-1)))
 for(let size=1;size<=15;size++){
   const pick=rules.wheel(round,rng)
   assert.equal(new Set(pick).size,10)
   assert(pick.every(i=>i>=low&&i<=high))
   const ids=pick.concat(rules.wheel(round,rng)).slice(0,size)
   const red=rules.rivals(ids,round)
   assert.equal(red.length,ids.length)
   const diff=Math.abs(rules.power(red)/rules.power(ids)-1)
   worst=Math.max(worst,diff)
   assert(diff<=.10)
   if(size===5||size===8||size===15){runs++;wins+=Number(ctx.simulate(ids,round))}
 }
}
console.log({runs,wins,worst,firstBattle:ctx.simulate([0,2,5,8,12],1)})

assert.equal(rules.equation(5,12).out,17)
assert.equal(rules.equation(2,3).why,'far')
assert.equal(rules.equation(8,12).out,20)
assert.equal(rules.equation(194,194).out,null)
assert.equal(rules.equation(194,195).why,'star')
assert.equal(rules.award(false,[{n:194}],0).total,0)
assert.equal(rules.award(true,[{n:5},{n:12}],0).total,59100)
for(const id of ['LI','NR','TV','BB','LC','VA']){
 assert((outlines[id][0]+outlines[id][1]).length>100,id)
}

// All ten sectors rotate clockwise. A full turn is 1800 ms. The stored
// stop angle must match the drawn pointer even if the next dial changes.
const dial=[8,7,9,11,3,2,4,20,16,15]
const base={points:200,wheel:dial,board:[{n:2,slot:0}],round:1}
for(let i=0;i<10;i++){
 for(const offset of [-17.999,0,17.999]){
   const deg=(360-i*36+offset)%360
   assert.equal(rules.sectorAt(deg),i)
   const p=rules.spin(base,deg,()=>.28),q=rules.spin(base,deg,()=>.83)
   assert.equal(p.n,dial[i]);assert.equal(q.n,p.n);assert.equal(p.points,100);assert.equal(p.degrees,deg)
 }
}
const counts=Array(10).fill(0)
for(let ms=0;ms<1800;ms++)counts[rules.sectorAt(ms/5)]++
assert.deepEqual(counts,Array(10).fill(180))
assert.equal(rules.spin(base,undefined),null)
assert.equal(rules.spin({...base,points:99},20),null)
const initial=[0,2,5,8,12].map((n,slot)=>({n,slot}))
const avail=rules.matches(2,initial.filter(v=>v.n!==2))
assert.equal(avail.length,3)
assert.equal(avail[0].q.out,6)
assert.equal(rules.matches(0,initial).length,0)
const inventory=Array.from({length:195},(_,n)=>({n}))
for(let n=0;n<197;n++){
 const m=rules.matches(n,inventory)
 assert.equal(m.length,inventory.filter(x=>rules.equation(n,x.n).out!==null).length)
 assert(m.every(({v,q},j)=>v===inventory[q.b]&&q.a===n&&q.out>Math.max(n,q.b)&&(!j||m[j-1].q.error<=q.error)))
}
console.log({counts,starterMatches:avail.length})

// Most battles used to start with equal team sizes. Both directions now
// need coverage, including the largest possible reserve differences.
for(let b=1;b<=15;b++)for(let r=1;r<=15;r++){
 const start=Array.from({length:r},(_,i)=>i+10)
 ctx.simulate(Array.from({length:b},(_,i)=>i+6),3,rules.rivals(start,3))
}
console.log('All 225 blue/red size combinations reached a result.')
