'use strict'
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const file=name=>fs.readFileSync(__dirname+'/../dist/'+name+'.js','utf8')
const {countries}=require('../dist/atlas')
const nodes={},paint={},saved={}
const noop=()=>{}
function node(id){
 return nodes[id]??={classList:{add:noop,remove:noop,toggle:noop},style:{},setAttribute:noop,addEventListener:noop,querySelectorAll:()=>[],replaceChildren:noop}
}
const context=vm.createContext({
 document:{getElementById:node,documentElement:{style:{setProperty:(k,v)=>paint[k]=v}}},
 location:{search:''},URLSearchParams,assert,countries,gameRules:require('../dist/field-rules'),
 localStorage:{getItem:k=>saved[k],setItem:(k,v)=>saved[k]=v},
 defs:noop,options:noop,glyph:noop,flag:noop,knight:noop,localize:noop,ruleIcon:noop,
 soundscape:{init:noop,sample:noop},L:(cn,en)=>en,nm:n=>countries[n].name,
 lang:'en',musicOn:true,quiet:false,fx:noop,fmt:n=>String(n)
})
const run=s=>vm.runInContext(s,context)
const script=file('arena')
run(file('welcome'))
for(const color of run('Object.keys(liveries)')){
 assert.equal(run('paintTeams("'+color+'")'),color)
 for(const tint of ['hi','main','mid','lo']){
  assert.match(paint['--ally-'+tint],/^#[a-f0-9]{6}$/)
  assert.notEqual(paint['--ally-'+tint],paint['--rival-'+tint])
 }
}
assert.equal(run("paintTeams('__proto__')"),'blue')
run(script.slice(0,script.lastIndexOf('\nloadGame()'))+`
let head='',report=''
card=(a,b)=>{head=a;report=b}
drawTile=u=>{
 u.el={isConnected:true,style:{},classList:root.classList,setAttribute:()=>{}}
 place(u,...(u.red?redPos(u.slot):allyPos(u.slot)))
}
swing=totals=()=>{}
impact=(u,d)=>{u.hp=Math.max(0,u.hp-d)}
function simulate(){
 fighting=true;phase='run';strike=0;runTime=0;plan(true)
 while(phase!=='end'&&runTime<180000)tick(48)
 assert.equal(phase,'end')
}
const state=()=>JSON.parse(localStorage.getItem(storage))
const formation=()=>JSON.stringify(state().red)
loadGame()
assert.equal(team.length,5);assert.equal(round,1);assert.equal(coins,200)
assert.equal(username,'XIAXIA')
// Deliberately list the stronger back row first. The five front slots still start.
{
 const original=team,opponents=foes
 foes=foes.map(u=>unit(u.n,u.slot,true,u.k))
 foes.forEach(drawTile)
 const visible=()=>team.filter(u=>u.hp>0&&!u.el.hidden)
 const line=()=>visible().map(u=>u.slot).sort((a,b)=>a-b).join(',')
 team=[5,6,7,8,9,0,1,2,3,4].map(i=>unit(i<5?i:180+i,i))
 team.forEach(drawTile)
 plan(true)
 assert.equal(line(),'0,1,2,3,4')
 tick(1180)
 visible()[1].hp=0
 plan(false)
 assert.equal(visible().length,5)
 // The field has moved. More than one soldier may rotate in after a loss.
 const waiting=team.filter(u=>u.hp&&u.el.hidden)
 assert.equal(waiting.length,4)
 assert(visible().some(u=>u.slot>=5))
 assert(Math.max(...visible().map(u=>u.y))<=Math.min(...waiting.map(u=>u.y)))
 foes.forEach(drawTile)
 // If only three slots in front are filled, deploy two from the next row.
 team=team.filter(u=>u.slot!==1&&u.slot!==3)
 team.forEach(drawTile)
 plan(true)
 assert.equal(visible().filter(u=>u.slot<5).length,3)
 assert.equal(visible().filter(u=>u.slot>=5).length,2)
 // Moving the strongest soldier to the front makes them a starter.
 team.find(u=>u.slot===9).slot=1
 team.find(u=>u.slot===8).slot=3
 team.forEach(drawTile)
 plan(true)
 assert.equal(line(),'0,1,2,3,4')
 assert(visible().some(u=>u.n===189))
 team=original;foes=opponents
 render(true)
}
username='';save();loadGame();assert.equal(username,'XIAXIA')
teamColor='red';username=cleanName('  夏< & >  ');lang='zh';quiet=true;musicOn=false
assert.equal(captain(),'夏&lt; &amp; &gt;')
simulate()
assert.equal(head,'Victory!');assert.equal(round,2);assert.equal(team.length,5);assert.equal(coins,350)
const strength=armyPower(foes)
assert(strength>previousPower)
retreat()
const initial=state().team
simulate();assert.equal(head,'Victory!');assert.equal(round,3)
assert(report.includes('<strong>3<span> / 5</span>'))
assert.equal(team.length,3);assert.equal(coins,500);assert.equal(previousPower,strength)
assert(armyPower(foes)>strength)
assert.deepEqual(state().team,[initial[1],initial[2],initial[4]])
const afterWin=formation()
finish();assert.equal(coins,500);assert.equal(round,3)
retreat();loadGame()
assert.equal(formation(),afterWin);assert.equal(team.length,3)
assert(team.every(u=>u.hp===u.max))
const beforeRecruit=localStorage.getItem(storage)
const spin=G.spin({points:coins,wheel:dial,board:team,round},0)
team.push(unit(spin.n,spin.slot));coins=spin.points;dial=spin.next;render()
assert.equal(team.length,4);assert.equal(coins,400);assert.equal(formation(),afterWin)
localStorage.setItem(storage,beforeRecruit);loadGame()
bench.push(12);seen.add(37);chestRound=round
simulate()
assert.equal(head,'Campaign failed');assert(report.includes('<strong>0<span> / 3</span>'))
assert.equal(round,1);assert.equal(coins,200);assert.equal(team.length,5);assert.equal(bench.length,0)
assert.equal(wonArea,0);assert.equal(arriving,null);assert.equal(chestRound,0)
assert.equal(formation(),JSON.stringify({round:1,roster:foes.map(u=>[u.n,u.k])}))
assert.equal(previousPower,0)
retreat();loadGame()
assert.equal(teamColor,'red');assert.equal(username,'夏< & >');assert.equal(lang,'zh')
assert(quiet&&!musicOn);assert(seen.has(37))
assert.deepEqual(state().team,initial);assert.equal(coins,200)
phase='ready';fighting=true
const guest=giveTreasure({n:19})
assert.equal(guest,'next');assert.equal(bench.length,1)
team.forEach((u,i)=>u.hp=i===3?1:0)
finish();retreat();loadGame()
assert.equal(team.length,1);assert.equal(team[0].n,8);assert.equal(team[0].hp,team[0].max)
assert.equal(bench[0],19);assert.equal(arriving,null)
assert.equal(G.lastCountry,45);assert.equal(G.moonRound,46);assert.equal(G.earthRound,47)
let big=new Set()
while(round<G.earthRound){
 const value=armyPower(foes)
 phase='ready';fighting=true;finish()
 assert(armyPower(foes)>value,'power fell in battle '+round)
 if(round>=42&&round<=45)for(const x of foes)big.add(x.n)
 const frozen=formation()
 retreat();loadGame()
 assert.equal(formation(),frozen);assert(armyPower(foes)>value)
 assert.equal(team.length,1)
 if(round>=46){assert.equal(foes.length,1);assert(foes[0].boss);assert.equal(foes[0].n,G.N+(round-46))}
}
assert.equal(big.size,21);assert.equal(Math.min(...big),G.N-21)
assert.equal(Math.max(...big),G.N-1)
simulate();assert.equal(head,'Campaign failed');assert.equal(round,1);retreat()
function prepare(num){
 round=num;redRound=0;previousPower=1953
 team=Array.from({length:12},(_,i)=>unit(194-i,i));coins=200;render(true)
}
prepare(46)
assert.equal(foes[0].max,30000)
const moonPower=armyPower(foes)
const moonFormation=formation()
const old=team.shift();render()
assert.equal(formation(),moonFormation)
team.push(old);render()
simulate();assert.equal(head,'Moon defeated!');assert.equal(round,47)
assert(team.length>0&&team.length<12);assert.equal(coins,350)
assert.equal(foes.length,1);assert(armyPower(foes)>moonPower)
const survivors=state().team
retreat();loadGame()
assert.equal(foes[0].n,G.N+1);assert.deepEqual(state().team,survivors)
simulate()
assert.equal(head,'Game complete!');assert.equal(completed,true)
assert.equal(state().round,1);assert.equal(state().coins,200)
assert.equal(state().team.length,5);assert.equal(state().red.round,1)
assert(seen.has(G.N)&&seen.has(G.N+1))
assert(!report.includes('Battle 48'))
let home=0
openWelcome=()=>home++
goHome(false)
assert.equal(home,1);assert(!fighting&&!completed)
prepare(46);paused=fighting=true;phase='hit';speed=2;bench.push(55)
const then=epoch
goHome(true);assert(epoch>then)
assert.equal(home,2);assert(!fighting&&!paused);assert.equal(phase,'')
assert.equal(team.length,5);assert.equal(round,1);assert.equal(coins,200)
assert.equal(state().username,'夏< & >');assert.equal(teamColor,'red')
assert.equal(speed,1);assert.equal(bench.length,0);assert.equal(wonArea,0)
assert.equal(previousPower,0);assert.equal(seen.has(37),true)
loadGame();assert.equal(round,1);assert.equal(armyPower(foes),156)
prepare(46);team=[unit(0,0)];render();simulate()
assert.equal(head,'Campaign failed');assert.equal(round,1);assert(!completed)
`)
console.log('Survivors, recruits, profiles, 21 large countries, all 47 stages, boss wins, wipes, reload and exit passed.')
