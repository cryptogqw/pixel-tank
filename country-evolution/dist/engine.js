/* The rank is a promotion within a sortie, independent of the area attribute. */
const POWER=[1,3,8];
const COST=[1,2,4];
const quickEnds=Array.from({length:14},(_,i)=>i*2+1);
const longEnds=[1,...Array.from({length:98},(_,i)=>2*(i+1))];
const tracks={
 quick:{name:'星际快线',list:tour,ends:quickEnds},
 world:{name:'环球远征',list:countries,ends:longEnds},
 space:{name:'登月演练',list:tour.slice(-3),ends:[2]}
};
const formations=[
 [0,3,0],[0,8,0],[8,0,1],[1,8,1],[0,3,8],[3,1,8],[0,11,0],
 [8,1,3],[3,8,3],[8,0,8],[1,11,1],[1,8,8],[8,3,8],[3,16,3]
];
const blocks={0:[],1:[0],3:[1],8:[2],11:[2,1],16:[2,2]};
function mission(track,no){
 const {list,ends}=tracks[track], start=no?ends[no-1]:0,end=ends[no],limit=end-start;
 let index=no;
 if(track==='world') index=no<2?0:no===98?13:no<14?no-1:3+((no*7+Math.floor(no/11))%11);
 if(track==='space')index=3;
 let hp=[...formations[index]];
 if(track==='world'&&no>0&&no!==98){
    const r=(no===1?1:Math.floor(no/3))%3;
    hp=[...hp.slice(r),...hp.slice(0,r)];
 }
 const amount=hp.flatMap(h=>blocks[h]).reduce((s,t)=>s+COST[t],0);
 const board=Array(6).fill(-1);
 board[0]=board[1]=0;
 const credit=amount-2;
 return {track,no,hp,limit,begin:start,final:no===ends.length-1,formation:index,flags:list.slice(start,end+1),initial:{board,credit,top:0}};
}
const lanePower=(board,i)=>[board[i],board[i+3]].reduce((s,t)=>s+(POWER[t]||0),0);
const ready=(m,s)=>s.top>=m.limit && m.hp.every((v,i)=>lanePower(s.board,i)>=v);
const clone=s=>({board:s.board.slice(),credit:s.credit,top:s.top});
function action(m,s,kind,a,b){
 const next=clone(s),g=next.board;
 if(kind==='recruit'){
   const order=[0,1,2,3,4,5].filter(i=>g[i]===-1);
   if(next.credit<=0 || !order.length)return null;
   for(let i=0;i<2&&next.credit&&order.length;i++){g[order.shift()]=0;next.credit--}
 }else if(kind==='split'){
   if(!(g[a]>0)||!g.includes(-1))return null;
   const dst=[(a+3)%6,0,1,2,3,4,5].find(i=>g[i]<0);
   g[dst]=--g[a];
 }else if(kind==='move'){
   if(g[a]===undefined || g[b]===undefined || g[a]<0 || a===b)return null;
   if(g[a]===g[b]){
     if(g[a]>=m.limit)return null;
     g[a]=-1;g[b]++;next.top=Math.max(next.top,g[b]);
   } else {[g[a],g[b]]=[g[b],g[a]]}
 }else return null;
 return next;
}
function friendlyHint(m,s){
 const g=s.board;
 for(let t=0;t<m.limit;t++){
   const same=g.map((v,i)=>v===t?i:-1).filter(i=>i>=0);
   if(s.top<m.limit && same.length>=2) return ['move',same[0],same[1]];
 }
 if(s.credit>0 && g.includes(-1))return ['recruit'];
 const need=m.hp.flatMap(v=>blocks[v]);
 const tally=(arr,t)=>arr.filter(v=>v===t).length;
 for(let t=m.limit;t>=1;t--){
   if(tally(g,t)>tally(need,t)&&g.includes(-1))return ['split',g.indexOf(t)];
   if(tally(g,t)<tally(need,t)){
    for(let sub=t-1;sub>=0;sub--){
      const pair=g.map((v,i)=>v===sub?i:-1).filter(i=>i>=0);
      if(pair.length>1) return ['move',pair[0],pair[1]];
    }
   }
 }
 if(s.credit>0||!g.includes(-1)){
  for(let t=0;t<m.limit;t++){
   const pair=g.map((v,i)=>v===t?i:-1).filter(i=>i>=0);
   if(pair.length>=2 && (s.credit>0||tally(g,t)>tally(need,t)))return ['move',pair[0],pair[1]];
  }
 }
 for(let t=m.limit;t>=0;t--){
  const missing=m.hp.findIndex((v,i)=>tally(blocks[v],t)>tally([g[i],g[i+3]],t));
  const spare=m.hp.findIndex((v,i)=>tally(blocks[v],t)<tally([g[i],g[i+3]],t));
  if(missing!==-1&&spare!==-1){
    const dst=[missing,missing+3].find(i=>g[i]===-1 || tally([g[missing],g[missing+3]],g[i])>tally(blocks[m.hp[missing]],g[i]));
    const src=g[spare]===t?spare:spare+3;
    if(dst!==undefined&&g[dst]!==g[src])return ['move',src,dst];
  }
 }
 return null;
}
if(typeof module!=='undefined') module.exports={POWER,COST,tracks,mission,action,ready,friendlyHint,lanePower,blocks};
