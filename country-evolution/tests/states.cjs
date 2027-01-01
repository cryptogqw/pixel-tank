const assert=require('node:assert/strict');
Object.assign(global,require('../dist/atlas.js'));
const {COST,tracks,mission,action,ready,friendlyHint}=require('../dist/engine.js');
const funds=s=>s.credit+s.board.reduce((a,b)=>a+(COST[b]||0),0);
const key=s=>s.board.map(a=>a+1).join('')+'_'+s.top;
let patterns=new Set(),states=0,missed=0;
for(const [id,track] of Object.entries(tracks))for(let n=0;n<track.ends.length;n++){
 const m=mission(id,n),type=m.hp.join('-');
 if(patterns.has(type))continue;patterns.add(type);
 let count=0,err=0;
 const initial=m.initial;
 let moves=[['recruit']];for(let i=0;i<6;i++){moves.push(['split',i]);for(let j=0;j<6;j++)if(i!==j)moves.push(['move',i,j])}
 const visited=new Map([[key(initial),initial]]);
 for(let [k,s] of visited){
   for(const a of moves){
     const t=action(m,s,...a); if(!t)continue;
     const kk=key(t);
     if(!visited.has(kk)){assert.equal(funds(t),funds(initial));visited.set(kk,t)}
   }
   let p=s,loops=new Set();
   while(!ready(m,p)){
    let hint=friendlyHint(m,p);
    if(!hint||loops.has(key(p))){if(missed<5)console.log('fail',type,p,hint);err++;missed++;break}
    loops.add(key(p));p=action(m,p,...hint);assert.ok(p);
   }
   states++;count++;
 }
}
console.log({patterns:patterns.size,states,missed});assert.equal(missed,0)
