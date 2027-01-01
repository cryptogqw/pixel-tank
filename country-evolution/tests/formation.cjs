'use strict'
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const game=fs.readFileSync(__dirname+'/../dist/arena.js','utf8')
const {countries}=require('../dist/atlas')
const noop=()=>{}
let data,matched=0
const elements={}
const getElementById=id=>elements[id]??={classList:{add:noop,remove:noop,toggle:noop},style:{},setAttribute:noop,addEventListener:noop,querySelectorAll:()=>[],replaceChildren:noop}
const script=vm.createContext({
 assert,countries,gameRules:require('../dist/field-rules'),
 document:{getElementById},location:{search:''},URLSearchParams,
 localStorage:{getItem:()=>data,setItem(k,v){data=v}},defs:noop,options:noop,ruleIcon:noop,
 soundscape:{init:noop,sample:noop},glyph:noop,flag:noop,knight:noop,localize:noop,L:(a,b)=>b,
 quiet:false,musicOn:true,lang:'en',nm:n=>countries[n].name,fmt:x=>x,fx:noop,count:()=>++matched
})
const run=source=>vm.runInContext(source,script)
run(game.slice(0,game.lastIndexOf('\nloadGame()'))+`
 const original=G.rivals
 G.rivals=(...args)=>{count();return original(...args)}
 drawTile=u=>{
  u.el={isConnected:true,style:{},setAttribute:()=>{}}
  place(u,...(u.red?redPos(u.slot):allyPos(u.slot)))
 }
 units.replaceChildren=()=>{for(const u of all())if(u.el)u.el.isConnected=false}
 const signature=()=>JSON.stringify(foes.map(u=>[u.n,u.k,u.slot,u.atk,u.max,u.x,u.y]))
 loadGame()
 const first=signature(),redPieces=foes.map(u=>u.el),prior=team.slice()
 const same=()=>{
  assert.equal(signature(),first)
  assert(foes.every((u,i)=>redPieces[i]===u.el))
 }
 const blue=G.equation(team[1].n,team[2].n)
 assert(blue.out!=null)
 team.splice(1,2,unit(blue.out,2));render();same()
 assert.equal(team.length,4);assert.equal(foes.length,5)
 team=prior.slice();render();same()
 const recruit=G.spin({points:coins,wheel:dial,board:team,round},0)
 team.push(unit(recruit.n,recruit.slot));coins=recruit.points;render();same()
 team[0].slot=12;render();same()
 const reserve=team.pop();bench.push(reserve.n);render();same()
 team.push(unit(bench.pop(),reserve.slot));render();same()
 giveTreasure({n:4});render();same()
 lang='zh';render();same()
 assert.equal(team.length,7);assert.equal(foes.length,5)
 loadGame();assert.equal(signature(),first)
 fighting=true;foes[0].hp=0;foes[1].x=84;foes[1].y=65;save()
 retreat();assert.equal(signature(),first)
 assert(foes.every(u=>u.hp===u.max))
 loadGame();assert.equal(signature(),first)
`)
assert.equal(matched,1)
assert.equal(JSON.parse(data).red.roster.length,5)
run("card=()=>{};phase='ready';fighting=true;finish()")
assert.equal(JSON.parse(data).red.round,2)
assert.equal(matched,2)
run('retreat();assert(armyPower(foes)>previousPower);render();loadGame()')
assert.equal(matched,2)
const legacy=JSON.parse(data)
delete legacy.red
data=JSON.stringify(legacy)
run('loadGame();loadGame()')
assert.equal(matched,3)
const bad=JSON.parse(data)
bad.red.roster[0]=[99999,13]
data=JSON.stringify(bad)
run('loadGame();assert.equal(round,2);assert.equal(team.length,7);loadGame()')
assert.equal(matched,4)
console.log('Formation lock, redraws, saved games, retreat, next round, migration and invalid saves passed.')
