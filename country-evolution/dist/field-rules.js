'use strict'
// Areas stored in hundredths of a square kilometre to make the boundary exact.
function gameRules(atlas) {
 const N=atlas.findIndex(c=>c.iso==='MOON')
 const sizes=atlas.map(c=>Math.round(c.area*100))
 const COST=100, START=200, CAP=15, TOL=5, WIN=150, LOSS=0
 const stat=n=>{
   const atk=21+n+Math.floor(Math.sqrt(atlas[n].area)/30)
   return {atk,max:40+3*atk}
 }
 function equation(a,b){
   const sum=sizes[a]+sizes[b]
   let low=0,high=N-1
   while(low<high){
     const m=(low+high)>>1
     if(sizes[m]<sum)low=m+1
     else high=m
   }
   const nearest=low>0&&Math.abs(sizes[low-1]-sum)<Math.abs(sizes[low]-sum)?low-1:low
   const diff=Math.abs(sizes[nearest]-sum)
   const why=Math.max(a,b)>=N?'star':diff*100>TOL*sum?'far':nearest<=Math.max(a,b)?'same':''
   return {a,b,sum:sum/100,nearest,error:100*diff/sum,why,out:why?null:nearest}
 }
 // Uniform partial Fisher-Yates sample. The player times the stop under a fixed pointer.
 // Advance by four places after each completed battle. No premium or fixed sectors.
 function range(round){
   const first=Math.max(0,Math.min(N-21,4*(round-1)))
   return [first, first+20]
 }
 function wheel(round,rng=Math.random){
   const [lo,hi]=range(round)
   const pool=Array.from({length:hi-lo+1},(_,i)=>lo+i)
   for(let i=0;i<10;i++){
     const j=i+Math.floor(rng()*(pool.length-i))
     ;[pool[i],pool[j]]=[pool[j],pool[i]]
   }
   return pool.slice(0,10)
 }
 const rating=Array.from(atlas,(_,n)=>Math.sqrt(stat(n).atk*stat(n).max))
 const power=ids=>Math.round(ids.reduce((s,i)=>s+rating[i],0)/Math.sqrt(3))
 const ceiling=power(Array(CAP).fill(N-1))
 function rivals(army,round,previousPower=0){
   // Keep the same draw while rearranging. Search for equally sized squads
   // near the deployed team's actual strength, with a small early handicap.
   const ids=army.slice().sort((a,b)=>a-b)
   let seed=ids.reduce((s,i)=>(Math.imul(s,31)+i+1)>>>0,(round*1103515245)>>>0)
   function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
   const [lo,hi]=range(round)
   if(round>1&&previousPower>0)return nextWave(ids,previousPower,lo,rng,round)
   const target=power(ids)*(1-Math.max(0,5-round)*.014)
   let group,score=Infinity
   for(let pass=0;pass<80;pass++){
     const taken=new Set(ids),result=[]
     for(const n of ids){
       const scale=pass<48?0.15:0
       const centre=Math.min(N-1,n*(1-scale)+(lo+hi)/2*scale)
       let v=Math.max(0,Math.min(Math.max(hi,Math.min(n+6,N-1)),Math.round(centre+(rng()-.5)*(pass<60?16:6))))
       if(taken.has(v)){
         const sign=rng()<.5?1:-1
         for(let radius=1;radius<N;radius++){
           const x=[v+radius*sign,v-radius*sign].find(j=>j>=0&&j<=Math.max(hi,Math.min(n+6,N-1))&&!taken.has(j))
           if(x!==undefined){v=x;break}
         }
       }
       taken.add(v);result.push(v)
     }
     const value=Math.abs(power(result)-target)
     if(value<score){group=result;score=value}
   }
   // Extreme formations (e.g. fifteen of one flag, or a single Earth) may
   // not admit a fair all-distinct rival. Keep the balance constraint first.
   if(Math.abs(power(group)/power(ids)-1)>.095){
     group=ids.map((n,i)=>{
       const want=Math.min(n+((i%2)?1:-1),N-1)
       return n>=N?n:Math.max(0,want)
     })
   }
   for(let i=group.length-1;i>0;i--){
     const j=Math.floor(rng()*(i+1));[group[i],group[j]]=[group[j],group[i]]
   }
   return group
 }
 // The next lineup depends on the last opponents, never on subsequent
 // recruits or rearrangements. Growth has a floor even after heavy losses.
 function nextWave(ids,previous,low,rng,round){
   const avg=power([low+5])
   const floor=previous+Math.max(1,Math.ceil(previous*.02))
   const budget=Math.max(floor,Math.round(Math.min(previous*1.13,avg*(5+round/30),Math.max(power(ids)*.94,avg*3.45))))
   const limit=ceiling
   const target=Math.min(budget,limit)
   const count=Math.min(CAP,Math.max(Math.ceil(target/power([N-1])),Math.round(target/avg)))
   let best=null,bestScore=Infinity
   const value=n=>rating[n]/Math.sqrt(3)
   // Fit a varied set of countries to the budget and reserve the last
   // place for the closest possible fit. Never round down past the floor.
   for(let attempt=0;attempt<42;attempt++){
     const list=[],used=new Set()
     let sum=0
     for(let i=0;i<count;i++){
       const left=count-i,ideal=(target-sum)/left
       const desired=ideal*(left===1||attempt===41?1:1+.32*(rng()-.5))
       const min=Math.min(floor,limit)-.49-sum-(left-1)*value(N-1)
       let pick=N-1,score=Infinity
       for(let n=0;n<N;n++){
         const v=value(n)
         if(v<min)continue
         const cost=Math.abs(v-desired)+(used.has(n)?6:0)
         if(cost<score){score=cost;pick=n}
       }
       list.push(pick);used.add(pick);sum+=value(pick)
     }
     const score=Math.abs(power(list)-target)+(count-used.size)*5
     if(score<bestScore){bestScore=score;best=list}
     if(score===0)break
   }
   return best
 }
 // Four country finales put every top-21 flag on the field before the bosses.
 // Russia stands at the back of the last formation and enters as reinforcement.
 const lastCountry=Math.ceil((N-21)/4)+1, moonRound=lastCountry+1, earthRound=lastCountry+2
 function finale(round){
   if(round===moonRound)return [N]
   if(round===earthRound)return [N+1]
   const offset=round-(lastCountry-3)
   if(offset<0||offset>3)return null
   const end=[N-16,N-10,N-4,N-1][offset]
   return Array.from({length:6},(_,i)=>end-i)
 }
 function bossStats(n,prior){
   const {atk}=stat(n)
   const base=n===N?30000:36000
   return {atk,max:Math.max(base,Math.ceil(3*(prior+1)**2/atk))}
 }
 // Wheel sector zero is centered at twelve o’clock.
 const sectorAt=degrees=>Math.floor((((18-degrees)%360)+360)%360/36)
 function matches(n,options){
   return options.map(v=>({v,q:equation(n,v.n)})).filter(p=>p.q.out!=null)
     .sort((a,b)=>a.q.error-b.q.error||a.v.n-b.v.n)
 }
 function freeSlot(board){
   return Array.from({length:CAP},(_,i)=>i).find(i=>board.every(v=>v.slot!==i))
 }
 // One roll per chest. A recruit comes from the same tier as this battle's
 // wheel, without consuming or changing any of its ten sectors.
 function treasure(round,rng=Math.random){
   const r=rng()
   if(r<.75)return {points:r<.30?25:r<.60?50:100}
   const [lo,hi]=range(round)
   return {n:lo+Math.floor(rng()*(hi-lo+1))}
 }
 function spin(state,degrees,rng=Math.random){
   if(!Number.isFinite(degrees))return null
   if(state.points<COST||state.board.length>=CAP)return null
   const index=sectorAt(degrees),n=state.wheel[index]
   const slot=freeSlot(state.board)
   return {n,slot,index,degrees,points:state.points-COST,next:wheel(state.round,rng)}
 }
 function award(won,red,former){
   const size=red.reduce((s,v)=>s+sizes[v.n],0)
   const total=former+(won?size:0)
   const bonuses=[N,N+1].filter(i=>former<sizes[i]&&total>=sizes[i])
   return {points:won?WIN:LOSS,total,bonuses}
 }
 return {COST,START,CAP,WIN,LOSS,TOL,N,ceiling,finale,lastCountry,moonRound,earthRound,bossStats,stat,equation,range,power,rivals,wheel,sectorAt,matches,spin,award,freeSlot,treasure}
}
if(typeof module!=='undefined')module.exports=gameRules

