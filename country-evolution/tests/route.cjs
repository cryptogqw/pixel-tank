const assert=require('node:assert/strict');
Object.assign(global,require('../dist/atlas.js'))
const {COST,tracks,mission,action,ready,friendlyHint,lanePower}=require('../dist/engine.js')
const fs=require('fs'), path=require('path');
assert.equal(countries.length,197);assert.equal(new Set(countries.map(c=>c.iso)).size,197)
assert.equal(countries[0].iso,'VA');assert.equal(countries[194].iso,'RU')
for (const c of countries) assert(fs.statSync(path.join(__dirname,'../dist/flags/',c.iso+'.png')).size>100);
const funds=s=>s.credit+s.board.reduce((a,b)=>a+(COST[b]||0),0);
for(const [id,track] of Object.entries(tracks)){
 let total=0,merges=0;const counts=[];
 assert(track.list.every((c,i)=>i===0||c.area>track.list[i-1].area));
 assert.equal(track.list[track.ends.at(-1)].iso,'EARTH')
 for(let i=0;i<track.ends.length;i++){
  const m=mission(id,i);let s=m.initial;assert([1,2].includes(m.limit));let moves=0
  while(!ready(m,s)&&moves<40){
   const act=friendlyHint(m,s);
   if(!act) break;
   const next=action(m,s,...act);assert(next);assert.equal(funds(next),funds(s));
   if(act[0]==='move'&&s.board[act[1]]===s.board[act[2]])merges++;
   moves++;s=next;
  }
  assert(ready(m,s),JSON.stringify([id,i,s,m.hp,friendlyHint(m,s)]));counts.push(moves);total+=moves
 }
 console.log(id,counts.length,'levels solved; moves',total,'merges',merges,'min/max moves',Math.min(...counts),Math.max(...counts));
}
