'use strict'
const $=id=>document.getElementById(id),root=$('stage'),units=$('troops'),grid=$('grid'),sheet=$('sheet'),effects=$('effects')
defs()
const G=gameRules(countries),C=i=>countries[i],idx=iso=>countries.findIndex(c=>c.iso===iso)
const all=()=>[...team,...foes],kit=n=>n%6,ids=a=>a.map(u=>u.n)
let team=[],foes=[],redRound=0,bench=[],coins=G.START,round=1,previousPower=0,campaignCycle=0,wonArea=0,chestRound=0,arriving=null,seen=new Set(),dial=[]
let paused=false,fighting=false,spinning=false,drag=null,timer,speed=1,epoch=0,runTime=0,prev=0,nextStrike=0,strike=0,phase=''
const storage='flag-area-3', modeCaption=()=>L('第 '+round+' 战','Battle '+round)
const defaultName='XIAXIA'
let username=defaultName,teamColor='blue',completed=false
const cleanName=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,16).replace(/[\ud800-\udbff]$/,''):''
// Captain labels can also appear in generated matchup cards. Only inject escaped text.
function captain(){
 return (username||L('我方','You')).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
}
function unit(n,slot,red=false,k=kit(n)){
 const boss=red&&((round===G.moonRound&&n===G.N)||(round===G.earthRound&&n===G.N+1))
 if(boss){
  const {atk,max}=G.bossStats(n,previousPower)
  return {n,slot,k,red,boss,max,hp:max,atk}
 }
 const {atk,max:base}=G.stat(n)
 // Past the maximum all-country formation, increase armor, not flag attack.
 const max=red&&previousPower>=G.ceiling?Math.ceil(base*((previousPower*1.02+1)/G.ceiling)**2):base
 return {n,slot,k,red,max,hp:max,atk}
}
const initialSquad=()=>[0,2,5,8,12].map((n,i)=>unit(n,[0,2,4,6,8][i],false,[0,4,1,2,3][i]))
const armyPower=army=>Math.round(army.reduce((sum,u)=>sum+Math.sqrt(u.atk*u.max),0)/Math.sqrt(3))
function save(){
 // The array order is the red formation. Never persist transient combat state.
 const red=redRound===round?{round,roster:foes.map(u=>[u.n,u.k])}:null
 try{localStorage.setItem(storage,JSON.stringify({version:3,lang,username,teamColor,preferences:4,musicOn,quiet,round,red,previousPower,coins,wonArea,chestRound,arriving,seen:[...seen],dial,bench,team:team.map(u=>[u.n,u.slot,u.k])}))}catch{}
}
function loadGame(){
 let s=null
 try{s=JSON.parse(localStorage.getItem(storage)||'null')}catch{}
 redRound=0;foes=[]
 const valid=n=>Number.isInteger(n)&&n>=0&&n<countries.length
 if(s?.version===3&&Array.isArray(s.team)&&s.team.length>0&&s.team.length<=G.CAP&&s.team.every(([n,i])=>valid(n)&&Number.isInteger(i)&&i>=0&&i<G.CAP)&&new Set(s.team.map(a=>a[1])).size===s.team.length){
  username=cleanName(s.username)||defaultName
  teamColor=typeof s.teamColor==='string'?s.teamColor:'blue'
  round=s.round;previousPower=round>1&&Number.isSafeInteger(s.previousPower)&&s.previousPower>0?s.previousPower:0;coins=s.coins;wonArea=s.wonArea;chestRound=s.chestRound===round?round:0;quiet=!!s.quiet;musicOn=s.musicOn!==false;lang=s.preferences===4&&s.lang==='zh'?'zh':'en'
  const saved=s.red?.roster
  if(s.red?.round===round&&Array.isArray(saved)&&saved.length>0&&saved.length<=G.CAP&&
     saved.every(row=>Array.isArray(row)&&valid(row[0])&&Number.isInteger(row[1])&&row[1]>=0&&row[1]<6)){
   foes=saved.map(([n,k],i)=>unit(n,i,true,k))
   redRound=round
  }
  arriving=valid(s.arriving)&&s.arriving<G.N?s.arriving:null
  seen=new Set(s.seen);bench=s.bench;dial=s.dial;team=s.team.map(([n,i,k])=>unit(n,i,false,k))
 }else{
  team=initialSquad()
  try{const old=JSON.parse(localStorage.getItem('knight-arena-v1'));if(old?.seen)seen=new Set(old.seen.filter(valid))}catch{}
 }
 const [min,max]=G.range(round)
 if(dial.length!==10||new Set(dial).size!==10||dial.some(i=>!valid(i)||i<min||i>max))dial=G.wheel(round)
 const requested=new URLSearchParams(location.search).get('lang')
 if(['zh','en'].includes(requested))lang=requested
 team.forEach(u=>seen.add(u.n));localize();render()
}
function say(text){
 clearTimeout(timer);$('notice').textContent=text;$('notice').classList.add('on');timer=setTimeout(()=>$('notice').classList.remove('on'),2900)
}
function close(){
 if(spinning)return
 cancelDial();if(sheet.open)sheet.close();if(fighting)prev=performance.now()
}
function card(title,body,back){
 cancelDial();$('notice').classList.remove('on')
 sheet.className='';sheet.innerHTML=`<div class="head">${back?'<button class="prev gold" aria-label="'+L('返回','Back')+'">'+glyph('back')+'</button>':''}<strong>${title}</strong><button class="red" id="exit" aria-label="${L('关闭','Close')}">${glyph('x')}</button></div><div class="inner">${body}</div>`
 if(!sheet.open)sheet.showModal()
 $('exit').onclick=close
 if(back)sheet.querySelector('.prev').onclick=back
 sheet.scrollTop=0
}
sheet.oncancel=e=>{e.preventDefault();close()}
sheet.onclick=e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}
function place(u,x,y){
 u.x=x;u.y=y;u.el.style.left=x+'%';u.el.style.top=y+'%';u.el.style.zIndex=Math.floor(y/5)+1
}
const allyPos=i=>[14+(i%5)*18,53.9+Math.floor(i/5)*12.6]
function redPos(i){
 const count=foes.length
 if(foes[i]?.boss)return [50,26.8]
 if(count<=5)return [[32,15.75],[68,15.75],[14,30.05],[50,30.05],[86,30.05]][i]
 const rows=Math.ceil(count/5),back=count%5||5
 const x=i<back?50+(i-(back-1)/2)*18:14+(i-back)%5*18
 const y=i<back?0:1+Math.floor((i-back)/5)
 return [x,rows===3?13.5+y*9.65:15.75+y*14.3]
}
const bossTitle=n=>n===G.N?L('小首领 · 月球','Mini-boss · Moon'):L('大首领 · 地球','Final boss · Earth')
function displayBar(){
 const boss=foes.find(u=>u.boss)
 $('bossTitle').hidden=$('bossSky').hidden=!boss
 root.classList.toggle('bossRound',!!boss)
 root.classList.toggle('planetRound',!!boss&&boss.n===G.N+1)
 if(boss){
  $('bossTitle').innerHTML=`<b>${bossTitle(boss.n)}</b><span>${L('我方伤害 ×3','Squad damage ×3')}</span>`
 }
 $('mode').textContent=modeCaption()
 $('mode').setAttribute('aria-label',modeCaption()+' · '+L('战况','Matchup'))
 $('purse').innerHTML=glyph('coin')+'<b>'+fmt(coins)+'</b>'
 $('purse').setAttribute('aria-label',L(coins+' 积分',coins+' points'))
}
function tileLabel(u){
 if(u.boss)return bossTitle(u.n)+L(' · 查看首领',' · Boss details')
 return (u.red?L('对手','Rival '):L('我方','Your '))+nm(u.n)+L('旗手 · 查看合并路径',' · Merge paths')
}
function drawTile(u){
 const e=u.el=document.createElement('button')
 e.className='fighter'+(u.red?' enemy facingLeft':'')+(u.boss?' titan':'');e.style.setProperty('--delay',-u.slot*.37+'s')
 e.setAttribute('aria-label',tileLabel(u))
 e.innerHTML=(u.boss?bossKnight(C(u.n)):knight(C(u.n),u.k,u.red))+`<span class="meter"><b>${u.atk}</b><i><em style="width:100%"></em></i></span>`
 u.bar=e.querySelector('em');units.appendChild(e);place(u,...(u.red?redPos(u.slot):allyPos(u.slot)))
 e.onpointerdown=ev=>pick(ev,u);e.onclick=ev=>{if(ev.detail===0)info(u)}
}
// A chest is settled before the reveal. A reinforcement cannot change
// the size, target list or outcome of a fight that is already under way.
function giveTreasure(prize){
 if(chestRound===round)return null
 chestRound=round
 let destination='points'
 if(prize.n==null)coins+=prize.points
 else{
  seen.add(prize.n)
  if(fighting||team.length>=G.CAP){bench.push(prize.n);destination=fighting?'next':'bench'}
  else{arriving=prize.n;destination='squad'}
 }
 save()
 return destination
}
function deployArrival(){
 if(arriving===null||fighting)return null
 const n=arriving,slot=G.freeSlot(team)
 arriving=null
 if(slot===undefined){bench.push(n);return null}
 const u=unit(n,slot)
 team.push(u)
 return u
}
function matchOnce(){
 if(redRound===round)return
 foes=(G.finale(round)||G.rivals(ids(team),round,previousPower)).map((n,i)=>unit(n,i,true,(n+i)%6))
 redRound=round
}
function render(resetField=false){
 deployArrival()
 matchOnce()
 grid.innerHTML=Array.from({length:15},(_,i)=>`<button class="tile" data-slot="${i}" aria-label="${L('位置','Square')} ${i+1}"></button>`).join('')
 // While Blue edits its formation, keep the same red pieces and idle animations.
 if(resetField||!foes[0].el?.isConnected)units.replaceChildren()
 else units.querySelectorAll('.fighter:not(.enemy)').forEach(e=>e.remove())
 root.classList.toggle('large',foes.length>10)
 for(const u of team){u.hp=u.max;drawTile(u)}
 for(const u of foes){
  if(u.el?.isConnected)u.el.setAttribute('aria-label',tileLabel(u))
  else{u.hp=u.max;drawTile(u)}
 }
 displayBar()
 $('middle').innerHTML=`<button id="myPower" class="strength"><small dir="auto">${captain()}</small>${armyPower(team)}</button><button id="battle" class="red">${glyph('swords')}${L('开战','Battle')}</button><button class="strength rival" id="theirPower"><small>${foes[0].boss?nm(foes[0].n):L('对手','Rival')}</small>${armyPower(foes)}</button>`
 $('battle').onclick=fight;$('myPower').onclick=$('theirPower').onclick=matchup
 $('store').innerHTML=`<button class="sky footBtn" id="language"><strong>${L('EN','中')}</strong><span>${L('English','中文')}</span></button>
 <button class="recruit" id="shop"><i class="tinyWheel"></i><span><b>${L('转盘招募','Recruit')}</b><small>${glyph('coin')} 100 ${L('分 / 次','points')}</small></span></button>
 <button id="guide" class="green footBtn">${ruleIcon()}<span>${L('规则','Rules')}</span></button>`
 $('language').onclick=()=>{setLang(L('en','zh'));say(L('已切换到中文','English selected'))}
 $('shop').onclick=()=>wheelScreen()
 $('guide').onclick=options
 save()
}
function matchup(){
 const [lo,hi]=G.range(round)
 const msg=foes[0].boss?bossHelp(foes[0]):L('本战对手已固定。合并、招募或调整我方阵容都不会改变对手。每过一关，对手的总战力都会提高。','The rival squad is set for this battle. Merge, recruit or rearrange your squad without changing your opponent. Rival power rises with each win.')
 const cardSide=(name,army)=>`<b>${name} · ${armyPower(army)}<small>${army.length} ${L('名旗手',army.length===1?'soldier':'soldiers')}</small></b>`
 card(modeCaption(),`<div class="duel">${cardSide(captain(),team)}${cardSide(foes[0].boss?nm(foes[0].n):L('对手','Rival'),foes)}</div>
 <h3>${L('本战招募范围','Recruitment range')}</h3>
 <div class="limits">${flag(C(lo))}${fmt(C(lo).area)} – ${fmt(C(hi).area)} km² ${flag(C(hi))}</div>
 <p class="tips">${msg}</p><p class="line">${L('战力由攻击力和生命值估算。','Power combines attack and health.')}</p>
 <div class="acts"><button class="green" id="goBack">${L('明白了','Got it')}</button></div>`)
 $('goBack').onclick=close
}
$('book').innerHTML=glyph('book');$('options').innerHTML=glyph('cog')
$('book').onclick=()=>catalog()
$('mode').onclick=matchup;$('options').onclick=options
$('purse').onclick=()=>fighting?matchup():wheelScreen()
function pop(u){u.el.animate([{scale:.2,opacity:.4},{scale:1.27,offset:.6},{scale:1}],{duration:350});sparks(u.x,u.y)}
function mark(u){
 for(const a of team)grid.children[a.slot].classList.toggle('match',!!u&&a!==u&&G.equation(u.n,a.n).out!=null)
}
function drop(u,i){
 if(fighting||spinning||!team.includes(u))return
 if(i===u.slot||i<0){render();return}
 const v=team.find(o=>o.slot===i)
 if(v){render();fusion(u,v);return}
 u.slot=i;render();fx()
}
function slotAt(x,y){
 const p=grid.getBoundingClientRect()
 if(x<p.left||x>=p.right||y<p.top||y>=p.bottom)return -1
 return Math.floor((x-p.left)/p.width*5)+5*Math.floor((y-p.top)/p.height*3)
}
function pick(e,u){
 if(!e.isPrimary||e.button!==0||drag||spinning)return
 e.preventDefault();u.el.setPointerCapture(e.pointerId)
 drag={u,id:e.pointerId,x:e.clientX,y:e.clientY,move:false}
}
root.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId||drag.u.red||fighting)return
 const {u,x,y}=drag
 if(!drag.move&&Math.hypot(e.clientX-x,e.clientY-y)<7)return
 if(!drag.move){drag.move=true;mark(u);u.el.classList.add('grab');u.el.style.zIndex=32}
 const p=root.getBoundingClientRect()
 u.el.style.left=e.clientX-p.left+'px';u.el.style.top=e.clientY-p.top+'px'
 const i=slotAt(e.clientX,e.clientY)
 Array.from(grid.children).forEach((el,j)=>el.classList.toggle('hot',i===j))
}
root.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const {u,move}=drag;drag=null
 if(move)drop(u,slotAt(e.clientX,e.clientY));else if(u.el.isConnected&&u.hp){fx(480,.09,785,'triangle',.085);info(u)}
}
root.onpointercancel=()=>{if(drag?.move&&!fighting)render();drag=null}


let activeWheel=null
function cancelDial(){
 if(!activeWheel)return
 cancelAnimationFrame(activeWheel.frame)
 activeWheel=null
}
function wheelScreen(target=null){
 if(fighting||spinning)return
 if(!dial.includes(target))target=null
 const low=coins<G.COST,full=team.length>=G.CAP
 const hint=full?L('阵地已满，先合并或让一名旗手候补。','Board full. Merge or bench a soldier first.'):low?L('积分不足，胜利可获得 150 分。','Win a battle for 150 points.'):L('按下即停，招募顶部指针下的旗手。','Press to stop. Get the flag at the top pointer.')
 const color=['#ef5545','#2a9bd9','#ffb438','#25b398','#9262cd']
 let pieces='',bulbs=''
 for(let i=0;i<10;i++){
  const n=dial[i],a=i*Math.PI/5,deg=36*i
  const goal=n===target
  pieces+=`<path class="slice${goal?' goal':''}" d="M150 150L103.65 7.34A150 150 0 0 1 196.35 7.34Z" fill="${goal?'#fff24d':color[i%5]}" stroke="#fff3b9" stroke-width="1.6" transform="rotate(${deg} 150 150)"/>
  <g transform="translate(${150+102*Math.sin(a)} ${150-102*Math.cos(a)})"><g class="face">${goal?'<circle cx="0" cy="0" r="31" fill="#ffed3e" stroke="#943900" stroke-width="3"/>':''}<image href="flags/${C(n).iso}.png" x="-26" y="-28" width="52" height="47"/><text x="0" y="25" text-anchor="middle" stroke="#462418" stroke-width="2.7" paint-order="stroke" fill="white" font-size="12" font-weight="900">${goal?'★ ':''}${C(n).iso}</text></g></g>`
 }
 for(let i=0;i<30;i++)bulbs+=`<circle cx="150" cy="-6" r="3.1" transform="rotate(${12*i} 150 150)" fill="${i%2?'#fff8a6':'#fff'}" stroke="#ef9f20" stroke-width=".65"/>`
 card(L('国旗大转盘','Flag wheel'),`<div class="wheelTop"><span>${modeCaption()}</span><b id="balance">${glyph('coin')} ${fmt(coins)} ${L('积分','points')}</b></div>
 <div class="wheelBox">
 <svg viewBox="-20 -20 340 340" class="disc" role="img" aria-label="${dial.map(nm).join(', ')}">
 <circle cx="150" cy="150" r="163" fill="url(#gold)" stroke="#692d15" stroke-width="4"/>
 <circle cx="150" cy="150" r="150" stroke="#743414" stroke-width="6"/>
 <g id="rotor">${pieces}</g>${bulbs}
 <circle cx="150" cy="150" r="148.8" stroke="#8b380f" stroke-width="2.4" fill="none"/>
 <circle cx="150" cy="150" r="44" fill="url(#gold)" stroke="#683417" stroke-width="3"/>
 <circle cx="150" cy="150" r="37.5" fill="#c13e25" stroke="#fff8a9" stroke-width="2"/>
 <path d="M150 -18L167 -13 150 20 133 -13Z" stroke="#822812" stroke-width="3" fill="#ff5030" stroke-linejoin="round"/><circle cx="150" cy="-8" r="5" fill="#ffd851" stroke="#a52d1a" stroke-width="2"/>
 </svg>
 <button id="spinCenter" ${low||full?'disabled':''} aria-label="${L('停下并招募，100 分','Stop and recruit for 100 points')}">${L('停','STOP')}</button>
 </div>
 <div id="wheelResult" aria-live="polite">
 ${target===null?`<b>${L('看准顶部指针！','Watch the pointer!')}</b>`:`<b class="targetFlag">${L('目标','Target')} ${flag(C(target))} ${nm(target)}</b>`}
 <small>${hint}</small></div>
 <div class="acts" id="wheelActs"><button class="green" id="spin" ${full||low?'disabled':''}>${L('招募','Recruit')} · ${glyph('coin')} 100</button></div>
 <div class="line" id="wheelHint">${L('只看免费。按停后无法撤销或重选。','Free to watch. Each stop is final.')}</div>`)
 const rotor=$('rotor'),faces=[...rotor.querySelectorAll('.face')],slices=[...rotor.querySelectorAll('.slice')]
 const cycle=1800,started=performance.now()
 const run=activeWheel={frame:0,degrees:0,index:-1}
 // Keep the exact last frame the player saw. The press never draws another flag.
 function animate(t){
   if(activeWheel!==run||!sheet.open||!rotor.isConnected)return
   const angle=run.degrees=(Math.max(0,t-started)%cycle)*360/cycle
   rotor.setAttribute('transform','rotate('+angle+' 150 150)')
   for(const icon of faces)icon.setAttribute('transform','rotate('+(-angle)+')')
   const idx=G.sectorAt(angle)
   if(run.index!==idx){
     if(run.index>=0){slices[run.index].classList.remove('lit');fx(840,.034,400,'triangle',.048)}
     slices[idx].classList.add('lit')
     run.index=idx
   }
   run.frame=requestAnimationFrame(animate)
 }
 animate(started)
 function stopNow(){
   if(activeWheel!==run||spinning||fighting||!sheet.open)return
   const r=G.spin({points:coins,board:team,wheel:dial,round},run.degrees)
   if(!r)return
   cancelDial()
   spinning=true
   const fresh=unit(r.n,r.slot)
   coins=r.points;team.push(fresh);seen.add(r.n);dial=r.next
   render()
   spinning=false
   slices[r.index].classList.add('winner')
   $('balance').innerHTML=glyph('coin')+' '+fmt(coins)+' '+L('积分','points')
   $('spinCenter').disabled=true
   $('spinCenter').innerHTML=flag(C(r.n))
   $('spinCenter').classList.add('picked')
   $('spinCenter').setAttribute('aria-label',nm(r.n))
   $('wheelResult').innerHTML=`<b>${flag(C(r.n))} ${nm(r.n)}</b><small>${fmt(C(r.n).area)} km² · ${L('攻击力','Attack')} ${fresh.atk}</small>`
   // The selected soldier and charge have already been saved by render().
   // This wheel is spent. The only remaining action returns to the field.
   $('exit').hidden=true
   $('wheelActs').innerHTML=`<button id="board" class="green">${L('回到阵地','To the field')}</button>`
   $('wheelHint').innerHTML=`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10V7a6 6 0 0 1 12 0v3" stroke="currentColor" stroke-width="3" fill="none"/><rect x="3" y="9" width="18" height="14" rx="3" fill="currentColor"/><path d="M9 15l2 2 4-4" stroke="#fffac6" fill="none" stroke-width="2.4"/></svg> ${target===r.n?L('正中目标！','On target! '):''}${L('已加入我方，结果锁定。','Recruited! Choice locked in.')}`
   $('wheelHint').classList.add('lockedIn')
   soundscape.sample('knock',.21,1.33);fx(485,.32,1350,'triangle',.13)
   const done=()=>{close();pop(fresh);mark(fresh)}
   $('board').onclick=done
   $('board').focus({preventScroll:true})
 }
 for(const el of [$('spin'),$('spinCenter')]){
   el.onpointerdown=e=>{if(e.isPrimary&&e.button===0&&!el.disabled){e.preventDefault();stopNow()}}
   el.onclick=stopNow
 }
}

function outline(n,tone='a'){
 if(n>=G.N)return '<div class="land globe">'+flag(C(n))+'</div>'
 const [main,other,thin]=outlines[C(n).iso]
 return `<svg aria-hidden="true" class="land ${tone} ${thin?'atoll':''}" viewBox="0 0 200 200"><g fill-rule="evenodd" stroke-linejoin="round" stroke-linecap="round"><path class="mainland" d="${main}"/><path class="islets" d="${other}"/></g></svg>`
}
function terrain(n,tone){
 return `<div class="region ${tone}"><div class="geo">${outline(n,tone)}${flag(C(n))}</div><b>${nm(n)}</b><small>${fmt(C(n).area)} km²</small></div>`
}
function reason(q){
 if(q.why==='star')return L('月球和地球是特别旗手，不能合并。','Moon and Earth are special soldiers and cannot merge.')
 if(q.why==='same')return L('最接近的仍是'+nm(q.nearest)+'，没有变大。','The nearest match is still '+nm(q.nearest)+'. No size increase.')
 if(q.why==='far'&&q.error<5.005)return L('最接近的'+nm(q.nearest)+'也相差略多于 5%。','Even the closest country, '+nm(q.nearest)+', is just over 5% away.')
 if(q.why==='far')return L('最接近的'+nm(q.nearest)+'也相差 '+fmt(q.error)+'%，超过 5%。','Even '+nm(q.nearest)+', the nearest match, differs by '+fmt(q.error)+'%. The limit is 5%.')
 if(q.error>0&&q.error<.005)return L('和'+nm(q.out)+'的面积相差不到 0.01%。','The difference from '+nm(q.out)+' is under 0.01%.')
 return L('和'+nm(q.out)+'的面积相差 '+fmt(q.error)+'%。','The difference from '+nm(q.out)+' is '+fmt(q.error)+'%.')
}
function trace(path){
 const len=path.getTotalLength()
 return Array.from({length:140},(_,i)=>path.getPointAtLength(i*len/140))
}
function morphMaps(panel,ok,run){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const outcome=panel.querySelector('.outcome')
 const paths=Array.from(panel.querySelectorAll('.sourceMaps .mainland'))
 const target=outcome.querySelector('.mainland')
 const from=ok?paths.map(trace):[],to=ok?trace(target):[]
 const start=performance.now(),intro=reduce?800:2150,duration=reduce?60:960
 const slider=panel.querySelector('.sourceMaps')
 const maps=Array.from(slider.querySelectorAll('.land'))
 const plus=slider.querySelector('.plus')
 function frame(t){
  if(!panel.isConnected||!sheet.open||run!==panel.run)return
  let f=Math.max(0,Math.min(1,(t-start-intro)/duration))
  if(!f){requestAnimationFrame(frame);return}
  if(!ok){panel.classList.add('rejected');fx(200,.28,72,'triangle',.16);return}
  const e=f*f*(3-2*f)
  if(!reduce){
   paths.forEach((path,i)=>{
    const d=from[i].map((p,j)=>(p.x*(1-e)+to[j].x*e).toFixed(1)+','+(p.y*(1-e)+to[j].y*e).toFixed(1))
    path.setAttribute('d','M'+d.join(' ')+'Z')
    const parent=slider.getBoundingClientRect()
    const shift=(i===0?1:-1)*parent.width*.278
    maps[i].style.transform='translate('+shift*e+'px,'+parent.height*.17*e+'px) scale('+(1+.16*e)+')'
    maps[i].querySelector('.islets').style.opacity=1-e
   })
  }
  plus.style.opacity=1-e
  slider.style.opacity=Math.max(0,Math.min(1,4*(1-e)))
  if(f<1)requestAnimationFrame(frame)
  else{panel.classList.add('revealed');fx(390,.35,1280,'triangle',.19)}
 }
 requestAnimationFrame(frame)
}
function fusion(u,v,demo=false){
 if(fighting||spinning||u===v||(!demo&&(!team.includes(u)||!team.includes(v))))return
 const q=G.equation(u.n,v.n),ok=q.out!=null
 const prior=team.slice(),collected=seen.has(q.out)
 const w=ok?unit(q.out,v.slot):null
 if(ok&&!demo){
   team=team.filter(o=>o!==u&&o!==v);team.push(w);seen.add(w.n);render()
 }
 card(demo?L('合并演示','Merge demo'):L('面积合并','Area merge'),`<section id="fusion" class="${ok?'success':'failure'}">
 <div class="mapstage">
 <div class="sourceMaps">${terrain(u.n,'a')}<strong class="plus">+</strong>${terrain(v.n,'b')}</div>
 <div class="outcome">${ok?terrain(w.n,'c'):'<div class="crossMark"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="43" fill="#fff5d6" stroke="#cb1e21" stroke-width="5"/><path d="M28 28L68 68M68 28L28 68" fill="none" stroke="#e12529" stroke-width="14" stroke-linecap="round"/></svg></div>'}</div>
 </div>
 <div class="arithmetic"><div class="operands"><div>${flag(C(u.n))} ${nm(u.n)}<br>${fmt(C(u.n).area)}</div><span>+</span><div>${flag(C(v.n))} ${nm(v.n)}<br>${fmt(C(v.n).area)}</div></div><b>= ${fmt(q.sum)} km²</b></div>
 <div class="response"><strong>${ok?L('合并成功','Merged!'):L('无法合并','Cannot merge')}</strong><span>${reason(q)}</span></div>
 <div class="line">${L('轮廓各自缩放 · 按面积数字计算','Outlines resized separately · Areas in km²')}</div>
 <div class="acts"><button class="gold" id="reverse">${ok?L('撤销','Undo'):L('只换位置','Swap only')}</button><button class="green" id="accept">${ok?L('上阵','Deploy'):L('保留原位','Keep places')}</button></div>
 </section>`)
 const panel=$('fusion'),maps=panel.querySelector('.mapstage'),sourceHTML=maps.innerHTML
 panel.run=0
 function play(){
  if(panel.run)maps.innerHTML=sourceHTML
  panel.classList.remove('revealed','rejected')
  morphMaps(panel,ok,++panel.run)
 }
 play()
 const replay=play
 if(demo){
  $('reverse').textContent=L('再看一次','Replay')
  $('accept').textContent=L('回到战场','To the field')
  $('reverse').onclick=replay
  $('accept').onclick=close
  return
 }
 sheet.querySelector('.head').insertAdjacentHTML('afterbegin',`<button class="prev gold" id="replay" aria-label="${L('重播合并动画','Replay the animation')}"><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15a12.5 12.5 0 1 1 2 11M5 5v11h10"/></svg></button>`)
 $('replay').onclick=replay
 $('accept').onclick=()=>{close();if(w)pop(w)}
 $('reverse').onclick=()=>{
   if(ok){team=prior;if(!collected)seen.delete(q.out)}
   else [u.slot,v.slot]=[v.slot,u.slot]
   close();render();say(ok?L('合并已撤销','Merge undone'):L('已交换位置','Positions swapped'))
 }
}
const styleName=k=>L(styles[k],['Swordsman','Viking','Ranger','Knight','Samurai','Guard'][k])
function identity(u){
 const n=u.n
 return `<div class="bio partnerBio">${knight(C(n),u.k,u.red)}<div>
 <h2>${nm(n)}</h2><small>${all().includes(u)?(u.red?L('对手','Rival'):L('我方','Your team'))+' · ':''}${styleName(u.k)}</small>
 <p>${fmt(C(n).area)} km²</p>
 <div class="stats">${glyph('heart')} ${u.hp} ${glyph('sword')} ${L('攻击','ATK')} ${u.atk}</div></div>
 <div class="portraitMap">${outline(n,u.red?'b':'a')}</div></div>`
}
function bossHelp(u){
 return L('首领拥有额外生命值，全队对首领造成 3 倍伤害。最多 5 名旗手同时围攻。'+(u.n===G.N?'击败月球后，可以补兵再挑战地球。':'击败地球，就能通关！'),'Bosses have extra health. Your squad deals triple damage. Up to five soldiers attack at once. '+(u.n===G.N?'Beat the Moon, then recruit before facing Earth.':'Defeat Earth to finish the game!'))
}
function info(u,back=null,tab=null,scroll=0){
 if(u.boss){
  card(bossTitle(u.n),`<div class="bossPortrait">${bossKnight(C(u.n))}</div>
   <h3>${nm(u.n)} · ${fmt(C(u.n).area)} km²</h3><div class="stats bossStats">${glyph('heart')} ${fmt(u.hp)} / ${fmt(u.max)} ${glyph('sword')} ${L('攻击','ATK')} ${u.atk}</div>
   <p class="tips">${bossHelp(u)}</p><button class="green wide" id="ok">${L('回到战场','Back to the field')}</button>`)
  $('ok').onclick=close;return
 }
 const n=u.n,can=team.includes(u)&&!fighting
 const field=G.matches(n,team.filter(v=>v!==u))
 const pool=G.matches(n,dial.map(n=>({n})))
 const any=G.matches(n,countries.slice(0,G.N).map((_,n)=>({n})))
 const tabs=[field,pool,any],names=[L('已上阵','Squad'),L('转盘','Wheel'),L('全图鉴','All')]
 if(tab===null)tab=field.length?0:pool.length?1:2
 const rows=tabs[tab]
 const special=n>=G.N,has=any.length>0
 const noPairs=special?L('特别旗手可以战斗，不能参与合并。','Special soldiers can fight but cannot merge.'):L('没有符合 5% 规则且能变大的合并搭档。','No pairing produces a larger country within 5% of the sum.')
 const fallback=can&&!has?team.find(t=>t!==u&&G.matches(t.n,team.filter(v=>v!==t)).length):null
 const row=(p,i)=>{
  const a=p.q.b,b=p.q.out
  return `<button class="pairRow" data-pair="${i}"><span>${flag(C(a))}<span><b>${nm(a)}</b><small>${fmt(C(a).area)} km²</small></span></span>
  <strong aria-hidden="true">✦</strong><span>${flag(C(b))}<span><b>${nm(b)}</b><small>${fmt(C(b).area)} km²</small></span></span></button>`
 }
 const prompt=!can?L('仅供预览。只有已上阵的我方旗手可以合并。','Preview only. Merge soldiers on your side of the field.'):tab===0?L('点一组看地图，确认后再合并。','Pick a pair to preview the merge.'):tab===1?L('点一组预览，可在转盘上标记目标。','Pick a pair to mark a target on the wheel.'):L('所有可行搭档，含尚未招募的国家。','All possible partners, including future recruits.')
 card(L('合并搭档','Merge partners'),`${identity(u)}
 ${has?`<div class="partnerTabs">${names.map((t,i)=>`<button data-tab="${i}" aria-pressed="${tab===i}">${t} <b>${tabs[i].length}</b></button>`).join('')}</div>
 <div class="pairHead"><span>${L('搭档','Partner')}</span><span>${L('合并结果','Result')}</span></div>
 <div class="pairList">${rows.map(row).join('')||`<p>${tab===0?L('上阵队友中没有合适搭档。','No matches in your squad.'):L('本次转盘没有合适搭档。','No matches on this wheel.')}</p>`}</div>
 <div class="line">${!field.length&&tab!==0&&can?L('暂无上阵搭档。','No squad match. '):''}${prompt}</div>`:
 `<div class="noMatch"><b>${L('暂无合并搭档','No merge partners')}</b><p>${noPairs}</p>
 ${fallback?`<button id="another">${flag(C(fallback.n))} ${L('查看'+nm(fallback.n)+'的搭档','Find partners for '+nm(fallback.n))}</button>`:''}</div>`}
 <div class="acts"><button class="sky" id="allRoutes">${L('图鉴','Atlas')}</button>
 ${can&&team.length>1?`<button class="gold" id="benchOut">${L('候补','Bench')}</button>`:''}
 <button class="green" id="ok">${L('返回','Done')}</button></div>`,back)
 const list=sheet.querySelector('.pairList')
 if(list)list.scrollTop=scroll
 const offset=list=>list?.scrollTop||0
 let lastScroll=offset(list)
 if(list)list.onscroll=()=>{lastScroll=offset(list)}
 const restore=()=>info(u,back,tab,lastScroll)
 sheet.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>info(u,back,+b.dataset.tab))
 sheet.querySelectorAll('[data-pair]').forEach(b=>b.onclick=()=>{
   const {v,q}=rows[+b.dataset.pair]
   const partner=tab===0?v:team.find(t=>t!==u&&t.n===v.n)
   const merge=can&&!!partner&&tab!==1,aim=can&&!merge&&dial.includes(q.b)
   const note=merge?L('双方都已上阵。','Both soldiers are ready.'):aim?L('标记后，看准这面国旗按停。','Mark this flag, then time your stop.'):can?L('先招募这名搭档，或从候补席上阵。','Recruit this partner first or bring them off the bench.'):L('预览模式，只可合并己方上阵的旗手。','Preview only. Merge soldiers on your side of the field.')
   card(L('合并预览','Merge preview'),`<div class="previewBox">
   <div class="formula">${terrain(n,'a')}<strong>+</strong>${terrain(q.b,'b')}<strong>≈</strong>${terrain(q.out,'c')}</div>
   <div class="previewSum">${fmt(C(n).area)} + ${fmt(C(q.b).area)} = ${fmt(q.sum)} km²</div>
   <div class="line">${reason(q)}</div>
   <div class="newStats">${knight(C(q.out),kit(q.out),false)}<div>${nm(q.out)}<div class="stats">${glyph('heart')} ${G.stat(q.out).max} ${glyph('sword')} ${L('攻击','ATK')} ${G.stat(q.out).atk}</div></div></div>
   <div class="line">${note}</div>
   <div class="acts"><button class="gold" id="pairsBack">${L('搭档列表','Partners')}</button>
   ${merge||aim?`<button class="green" id="act">${merge?L('合并','Merge'):L('标记目标','Mark target')}</button>`:''}</div></div>`,restore)
   $('pairsBack').onclick=restore
   if($('act'))$('act').onclick=()=>merge?fusion(u,partner):wheelScreen(q.b)
 })
 if($('another'))$('another').onclick=()=>info(fallback,restore)
 $('ok').onclick=close
 $('allRoutes').onclick=()=>catalog(n,restore)
 if($('benchOut'))$('benchOut').onclick=()=>{bench.push(u.n);team=team.filter(t=>t!==u);close();render();say(L(nm(n)+' 已候补，点图鉴可召回。',nm(n)+' benched. Recall from Atlas.'))}
}

function catalog(n=0,back=null){
 const target=wonArea<C(G.N).area*100?G.N:G.N+1
 const progress=Math.min(100,wonArea/C(target).area)
 card(L('旗手图鉴','Flag atlas'),`<div class="atlasRow"><b>${L('已收集','Collected')} ${seen.size} / 197</b><button class="sky" id="camp">${L('候补席','Bench')} · ${bench.length}</button></div>
 <div class="journey">${flag(C(target))}<div><span>${L('胜利累计面积','Area from wins')} · ${nm(target)} ${fmt(progress)}%</span><div><i style="width:${progress}%"></i></div></div></div>
 <div class="tabs">${[0,88,134,191,194].map(i=>`<button data-go="${i}">${nm(i)}</button>`).join('')}</div>
 <div class="catalog">${countries.map((c,i)=>`<button data-n="${i}" class="${n===i?'active':''}"><small>${seen.has(i)?'★ ':''}${i+1}</small>${flag(c)}<b>${nm(i)}</b></button>`).join('')}</div>
 <div class="line">${L('从小到大排列 · 点国旗试算','Sorted by area · Tap a flag to try a sum')}</div>
 <details class="credit"><summary>${L('地图与面积说明','Maps and figures')}</summary>${L('国家面积沿用联合国统计等资料，月球和地球采用 NASA 表面积。国土轮廓由 Natural Earth 和 geoBoundaries 数据简化，单独缩放，部分远离本土的岛屿和海外区域未显示。轮廓只供辨认，面积不从轮廓计算。','Country areas use UN data and supplemental sources. NASA supplies surface areas. Outlines simplified from Natural Earth and geoBoundaries are individually scaled and may omit remote islands and overseas territories. Figures are independent of these illustrations.')}<br><a href="map-credits.txt" target="_blank" rel="noopener">${L("地图来源","Map credits")}</a></details>`,back)
 const area=sheet.querySelector('.catalog')
 const go=i=>{area.scrollTop=area.children[i].offsetTop-area.offsetTop-area.clientHeight*.35}
 area.onclick=e=>{const b=e.target.closest('button');if(b){const i=+b.dataset.n;info(unit(i,-1),()=>catalog(i,back))}}
 sheet.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go))
 $('camp').onclick=()=>showBench(()=>catalog(n,back))
 go(n)
}
function showBench(back){
 const available=team.length<G.CAP&&!fighting
 const hint=fighting?L('战斗结束后可以调整阵容。','Change your squad after battle.'):!available?L('阵地已满，先合并或换下一名队员。','Board full. Merge or bench a soldier first.'):bench.length?L('点一面旗帜，让旗手重新上场。','Tap a flag to deploy a soldier.'):L('点我方旗手，再点候补，可腾出一个位置。','Tap one of your soldiers and choose Bench to make space.')
 card(L('候补席','Bench'),`<div class="line">${hint}</div><div class="picks reserves">${bench.map((n,i)=>`<button data-i="${i}" ${available?'':'disabled'}>${flag(C(n))}<small>${nm(n)}</small></button>`).join('')}</div>`,back)
 sheet.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{
  if(!available)return
  const slot=G.freeSlot(team)
  const u=unit(bench.splice(+b.dataset.i,1)[0],slot);team.push(u);close();render();pop(u);say(L(nm(u.n)+' 重新上阵',nm(u.n)+' deployed'))
 })
}

function sparks(x,y){
 for(let i=0;i<12;i++){
 const a=2*Math.PI*i/12,d=root.offsetWidth*(.052+.112*Math.random())
 const e=document.createElement('i');e.style.cssText=`left:${x}%;top:${y}%;background:${i%2?'#ffbf12':'#fffce3'}`
 effects.append(e);e.animate([{opacity:1,transform:'scale(1.4)'},{opacity:0,transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) scale(.35) rotate(250deg)`}],{duration:390/speed}).onfinish=()=>e.remove()
 }
}
function totals(){
 for(const [arr,k] of [[team,'blue'],[foes,'red']]){
 let hp=arr.reduce((v,u)=>v+u.hp,0)
 $(k+'bar').style.width=100*hp/arr.reduce((v,u)=>v+u.max,0)+'%'
 $(k+'hp').textContent=(k==='blue'?L('我方 ','You '):(foes[0].boss?nm(foes[0].n)+' ':L('对手 ','Rival ')))+hp
 }
}
function swing(u,v){
 const a=u.el.querySelector('.arm')
 const flip=v.x<u.x
 u.el.classList.toggle('facingLeft',flip)
 const p=flip?-1:1
 u.el.animate([{transform:'none'},{transform:`translateX(${-7*p}%) rotate(${-12*p}deg)`,offset:.26},{transform:`translateX(${18*p}%) rotate(${14*p}deg)`,offset:.57},{transform:'none'}],{duration:490/speed})
 a.animate([{transform:'rotate(0deg)'},{transform:'rotate(-82deg)',offset:.25},{transform:'rotate(115deg)',offset:.61},{transform:'rotate(82deg)',offset:.74},{transform:'rotate(0deg)'}],{duration:480/speed})
 const trail=document.createElement('div');trail.className='slash'
 trail.style.cssText=`left:${(u.x+v.x)/2}%;top:${(u.y+v.y)/2}%;scale:${p} 1;`
 trail.innerHTML=`<svg viewBox="0 0 110 100"><path d="M9 17Q116 10 87 94Q91 39 9 17" fill="${u.red?'var(--rival-main)':'var(--ally-main)'}"/><path d="M7 10Q109 8 87 93Q86 29 7 10" fill="#fffef0"/><path d="M20 6Q101 1 95 76Q102 0 20 6" fill="white"/></svg>`
 effects.append(trail)
 trail.animate([{opacity:0,transform:'rotate(-90deg)'},{opacity:1,offset:.34},{opacity:.95,offset:.65},{opacity:0,transform:'rotate(55deg)'}],{duration:300/speed,delay:110/speed,fill:'both'}).onfinish=()=>trail.remove()
}
function impact(u,dmg){
 u.hp=Math.max(0,u.hp-dmg);u.bar.style.width=100*u.hp/u.max+'%'
 const e=document.createElement('span');e.className='damage';e.textContent='−'+dmg;e.style.left=u.x+'%';e.style.top=(u.y-4)+'%';effects.append(e)
 e.animate([{scale:.4},{scale:1.08,offset:.24},{opacity:1,offset:.7},{translate:'-50% -160%',opacity:0,scale:.88}],{duration:610/speed}).onfinish=()=>e.remove()
 sparks(u.x,u.y+1)
 u.el.animate([{filter:'brightness(2)'},{filter:'brightness(1)'}],{duration:200/speed})
 if(!u.hp){
 u.el.disabled=true
 u.el.style.pointerEvents='none'
 u.el.animate([{transform:'none'},{transform:`translateY(-22%) rotate(${u.red?30:-30}deg)`,offset:.36},{opacity:0,transform:`translateY(12%) rotate(${u.red?95:-95}deg) scale(.48)`}],{duration:560/speed,fill:'forwards'})
 }
}
function controls(){
 $('retreat').textContent=L('撤回布阵','Retreat')
 $('pause').innerHTML=glyph(paused?'play':'pause')+(paused?L('继续','Resume'):L('暂停','Pause'))
 $('speed').textContent=speed+L('× 速度','× Speed')+' '
}
function fight(){
 if(fighting||drag||spinning||sheet.open)return
 $('notice').classList.remove('on')
  mark(null);fighting=true;phase='run';paused=false;runTime=0;prev=performance.now();strike=0
 root.classList.add('fighting');$('combat').hidden=false
 $('combat').innerHTML=`<span id="reinforcements"></span><div class="totals"><div><i id="bluebar"></i><span id="bluehp"></span></div><div><i id="redbar"></i><span id="redhp"></span></div></div><div class="buttons"><button id="retreat" class="gold"></button><button id="pause" class="sky"></button><button id="speed" class="green"></button></div>`
 $('pause').onclick=()=>{paused=!paused;controls()}
 $('retreat').onclick=retreat
 $('speed').onclick=()=>{speed=3-speed;controls()}
 controls();totals();fx(170,.44,500,'triangle',.25)
 const id=++epoch;plan(true)
 function step(t){
 if(id!==epoch||!fighting)return
 const dt=Math.min(50,t-prev);prev=t
 if(!paused&&!sheet.open)tick(dt*speed)
 if(fighting&&epoch===id&&phase!=='end')requestAnimationFrame(step)
 }
 requestAnimationFrame(step)
}

let pairs=[],startTime,span,blows=[]
function plan(first){
 const front=(arr,sign)=>arr.filter(u=>u.hp>0).sort((a,b)=>sign*(a.y-b.y)).slice(0,5)
 const blue=front(team,1),red=front(foes,-1)
 const deployed=[...blue,...red]
 all().forEach(u=>{if(u.hp)u.el.hidden=!deployed.includes(u)})
 const reserves=team.filter(u=>u.hp).length-blue.length,others=foes.filter(u=>u.hp).length-red.length
 $('reinforcements').textContent=reserves||others?L('待上阵 · 我方 '+reserves+'　对手 '+others,'Reserves · You '+reserves+'   Rival '+others):''
 pairs=[]
 const distance=(u,v)=>Math.abs(u.x-v.x)+1.1*Math.abs(u.y-v.y)
 const available=red.slice()
 blue.sort((a,b)=>a.y-b.y).forEach(u=>{
 const target=(available.length?available:red.slice()).sort((a,b)=>distance(a,u)-distance(b,u))[0]
 if(available.length)available.shift()
 let p=pairs.find(p=>p.r===target)
 if(!p){p={r:target,a:[],key:(target.x+u.x)*.5};pairs.push(p)}
 p.a.push(u)
 })
 available.forEach(r=>{let p=pairs.slice().sort((a,b)=>distance(a.a[0],r)-distance(b.a[0],r))[0];(p.reserve??=[]).push(r)})
 pairs.sort((a,b)=>a.key-b.key)
 const spots=[[],[[43,46]],[[26,46],[71,46]],[[24,27],[73,37],[32,64]],[[26,29],[73,29],[26,62],[73,62]],[[24,23],[76,23],[50,45],[24,66],[76,66]]][pairs.length]
 const extra=[]
 const taken=[]
 function dest(u,x,y){taken.push([x,y]);u.sx=u.x;u.sy=u.y;u.tx=x;u.ty=y;u.el.classList.add('run')}
 for(const [i,p] of pairs.entries()){
 if(p.r.boss){
  dest(p.r,50,35.8)
  const formation=[[50,55],[23,45],[77,45],[22,26],[78,26]]
  p.a.forEach((u,j)=>dest(u,...formation[j]))
  continue
 }
 const [x,y]=spots[i]
 dest(p.r,x+8,y-2)
 dest(p.a[0],x-8,y+2)
 p.a.slice(1).forEach(u=>extra.push([u,p.r]))
 p.reserve?.forEach(u=>extra.push([u,p.a[0]]))
 }
 for(const [u,v] of extra){
   const around=[]
   for(let y=17;y<=78;y+=2)for(let x=11;x<=89;x+=2){
    if(taken.some(([a,b])=>((x-a)/17)**2+((y-b)/14)**2<1))continue
    const cost=Math.hypot(x-v.tx,(y-v.ty)*1.56)+.13*Math.hypot(x-u.x,y-u.y)
    around.push({x,y,cost})
   }
   const best=around.sort((a,b)=>a.cost-b.cost)[0]
   dest(u,best.x,best.y)
 }
 startTime=runTime;span=first?1180:580;phase='run'
}
function tick(dt){
 runTime+=dt
 if(phase==='run'){
 const f=Math.min(1,(runTime-startTime)/span)
 all().filter(u=>u.hp&&!u.el.hidden).forEach(u=>{place(u,u.sx+(u.tx-u.sx)*f,u.sy+(u.ty-u.sy)*f);if(f===1)u.el.classList.remove('run')})
 if(f===1){phase='ready';nextStrike=runTime+150}
 return
 }
 if(runTime<nextStrike)return
 if(phase==='ready'){
 blows=[]
 for(const p of pairs){
 const b=p.a[0],r=p.r
 if((strike+(round>3&&round%3===0?1:0))%2===0){p.a.forEach(u=>{swing(u,r);blows.push([r,u.atk*(r.boss?3:1)])})}
 else [r,...p.reserve||[]].forEach(u=>{swing(u,b);blows.push([b,u.atk])})
 }
 fx(515,.21,78,'triangle',.085);nextStrike=runTime+245;phase='hit'
 }else if(phase==='hit'){
 const damage=new Map()
 blows.forEach(([u,d])=>damage.set(u,(damage.get(u)||0)+d))
 damage.forEach((d,u)=>impact(u,d));totals();if(!soundscape.sample('clash',.24,.93+(strike%3)*.08))fx(1100,.18,280,'triangle',.075);soundscape.sample('knock',.26,.9+(strike%4)*.06);fx(122,.22,40,'triangle',.14)
 // Settle on the final hit. Retreat, a refresh or a chest cannot undo a wipe.
 if(!team.some(u=>u.hp)||!foes.some(u=>u.hp)){finish();return}
 strike++;phase=Array.from(damage.keys()).some(u=>!u.hp)?'reroute':'ready';nextStrike=runTime+(phase==='ready'?400:740)
 }else if(phase==='reroute'){
 if(!team.some(u=>u.hp)||!foes.some(u=>u.hp)){finish();return}
 plan(false)
 }
}
function retreat(){epoch++;fighting=false;paused=false;effects.innerHTML='';root.classList.remove('fighting');$('combat').hidden=true;close();render(true)}

function goHome(reset){
 // End the old frame loop even if it was paused or a strike was in flight.
 epoch++;fighting=false;paused=false;completed=false;phase='';drag=null;speed=1
 pairs=[];blows=[];runTime=0;strike=0;nextStrike=0
 effects.innerHTML='';$('combat').hidden=true;$('combat').innerHTML=''
 $('treasure').hidden=true;root.classList.remove('fighting','sideRoom')
 close()
 if(reset)resetCampaign()
 render(true)
 openWelcome(()=>{})
}
function resetCampaign(){
 campaignCycle++
 round=1;previousPower=0;redRound=0;coins=G.START;wonArea=0
 chestRound=0;arriving=null;bench=[];dial=G.wheel(1)
 team=initialSquad()
 team.forEach(u=>seen.add(u.n))
}
function finish(){
 if(phase==='end')return
 phase='end';nextStrike=Infinity
 const played=round,entered=team.length,alive=team.filter(u=>u.hp>0)
 const won=alive.length>0,prior=armyPower(foes),boss=foes[0].boss?foes[0].n:null
 completed=won&&boss===G.N+1
 if(won&&boss!==null)seen.add(boss)
 const award=G.award(won,foes,wonArea)
 if(won&&!completed){
  // Save only the units that survived, with their original slots and kits.
  // HP is replenished when render() deploys them on the next field.
  team=alive
  previousPower=prior
  // A legacy save beyond country 45 keeps its current rivals, then sees both bosses.
  round=boss===G.N?G.earthRound:Math.min(round+1,G.moonRound)
  redRound=0
  coins+=award.points;wonArea=award.total;dial=G.wheel(round)
  award.bonuses.forEach(n=>{bench.push(n);seen.add(n)})
 }else resetCampaign()
 matchOnce()
 save()
 if(won)soundscape.sample('clash',.17,1.6)
 fx(won?440:230,.4,won?910:88,'triangle',.16)
 const count=`<div class="rollCall${won?'':' wiped'}">
 <div>${L('第 '+played+' 战','Battle '+played)} · ${L('我方幸存','Survivors')}</div>
 <strong>${alive.length}<span> / ${entered}</span></strong>
 ${won?`<div class="rollFlags">${alive.map(u=>flag(C(u.n))).join('')}</div>`:''}</div>`
 if(completed){
  showEnding(count)
  return
 }
 if(!won){
  card(L('战役失败','Campaign failed'),`<div class="report">
   <div class="brokenShield"><svg viewBox="0 0 128 106" aria-hidden="true"><g stroke="#33192c" stroke-width="4" stroke-linejoin="round">
   <path fill="var(--ally-main)" d="M7 20L55 5L44 38L59 43L38 66L49 70L44 94Q9 76 7 20Z"/>
   <path fill="var(--ally-mid)" d="M75 5L121 20Q118 78 57 101L69 66L57 60L82 33L67 30Z"/>
   <path d="M17 27L36 21M85 19L108 27Q104 57 87 69" stroke="#ffe078" fill="none" stroke-linecap="round" stroke-width="6"/></g></svg></div>
   ${count}<p>${L('我方全军阵亡。重新从第 1 战出发，带上 5 名初始旗手和 200 积分。','Your squad fell in battle. Start again at Battle 1 with five soldiers and 200 points.')}</p>
   <div class="line">${L('保留图鉴收藏和玩家设置。','Your atlas collection and player settings stay.')}</div>
   <div class="acts"><button class="green" id="restart">${L('从头开始','Start over')}</button></div></div>`)
  $('exit').onclick=$('restart').onclick=retreat
  return
 }
 const bonus=award.bonuses.map(n=>L(nm(n)+'旗手已加入候补席！',nm(n)+' joined the bench!')).join(' ')
 const canHire=team.length<G.CAP
 const columns=alive.length<=6?alive.length:Math.ceil(alive.length/2)
 const size=Math.min(alive.length<=6?20.5:14.8,80/columns)
 const onward=L('这 '+alive.length+' 名旗手将满血进入第 '+round+' 战。',alive.length===1?'Your survivor starts Battle '+round+' at full health.':'All '+alive.length+' survivors start Battle '+round+' at full health.')
 card(boss===G.N?L('击败月球！','Moon defeated!'):L('你赢了！','Victory!'),`<div class="report">
 ${username?`<div class="winCaptain" dir="auto">${captain()}</div>`:''}
 <div class="trophy" style="--figure:${size}cqw;max-width:${size*columns+.5}cqw">${alive.map(u=>knight(C(u.n),u.k,false)).join('')}</div>
 ${count}<p>${onward}</p>
 <div class="reward">${glyph('coin')} +${award.points} ${L('分','points')}</div>
 <div class="line">${L('现有积分','Balance')} · ${fmt(coins)} ${bonus}</div>
 ${foes[0].boss?`<div class="approach">${flag(C(foes[0].n))} ${bossTitle(foes[0].n)}</div>`:''}
 <div class="upNext">${L('下一关敌方战力','Next rival power')} <b>${prior} → ${armyPower(foes)}</b></div>
 <div class="acts"><button class="green" id="next">${L('进入第 '+round+' 战','Battle '+round)}</button>${canHire?`<button class="gold" id="more">${L('先招募','Recruit')}</button>`:''}</div></div>`)
 $('exit').onclick=$('next').onclick=retreat
 if(canHire)$('more').onclick=()=>{retreat();wheelScreen()}
}
function showEnding(count){
 // The clean campaign is already saved, so refreshing never creates a Battle 48.
 const trophy=`<svg viewBox="0 0 120 112" aria-hidden="true"><g fill="url(#gold)" stroke="#5f2813" stroke-width="4" stroke-linejoin="round"><path fill="none" stroke="#ffbe21" stroke-width="10" d="M38 23H10Q8 56 45 56M82 23H110Q112 56 75 56"/>
 <path d="M53 56H67Q63 83 83 86V99H37V86Q57 83 53 56Z"/><path d="M26 13H94Q94 68 60 69Q26 68 26 13Z"/><rect x="21" y="7" width="78" height="12" rx="5"/><rect x="31" y="92" width="58" height="13" rx="4"/>
 <path d="M60 23L65 34L78 35L68 43L70 56L60 50L50 56L52 43L42 35L55 34Z" fill="#fff8bb" stroke="#c16a14" stroke-width="2.5"/></g></svg>`
 card(L('通关成功！','Game complete!'),`<div class="report ending">
  <div class="champion">${flag(C(G.N))}${trophy}${flag(C(G.N+1))}</div>
  <div class="winCaptain" dir="auto">${captain()}</div>
  <p>${L('你战胜了月球和地球，完成全部 47 战！','You defeated the Moon and Earth. All 47 battles cleared!')}</p>
  ${count}
  <div class="line">${L('下一局从第 1 战开始，图鉴和玩家设置已保留。','Start again at Battle 1. Your atlas and settings stay.')}</div>
  <div class="acts"><button class="green" id="playAgain">${L('从头再来','Play again')}</button></div></div>`)
 $('exit').onclick=$('playAgain').onclick=()=>goHome(false)
 fx(660,.5,1250,'triangle',.09)
}
sheet.addEventListener('close',()=>{if(!sheet.open)cancelDial();if(fighting&&phase==='end'&&!sheet.open){if(completed)goHome(false);else retreat()}})
soundscape.init()
loadGame()
openWelcome(()=>{
 const params=new URLSearchParams(location.search),focusName=params.get('path')
 if(focusName&&idx(focusName)>=0)info(team.find(u=>u.n===idx(focusName))||unit(idx(focusName),-1))
 else if(params.get('view')==='partners')info(team.find(t=>G.matches(t.n,team.filter(v=>v!==t)).length)||team[0])
 else if(params.get('view')==='merge')fusion(unit(idx('LI'),-1),unit(idx('BB'),-1),true)
 else if(params.get('view')==='miss')fusion(unit(idx('NR'),-1),unit(idx('TV'),-1),true)
 else if(params.get('view')==='battle')fight()
 else if(params.get('view')==='wheel')wheelScreen()
 else if(params.get('view')==='rules')options()
})
