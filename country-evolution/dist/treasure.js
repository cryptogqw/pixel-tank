'use strict'
// Coordinates are percentages of the playfield. Use the largest possible
// chest height (stage width / height <= .61), so resizing stays safe.
function chestSpot(pieces,battle,current,random=Math.random){
 const rows=battle?[13.4,22,32,43,54,66,78.5]:[15.75,30.05,53.9,66.5,79.1]
 const both=y=>[7,93].map(x=>({x,y}))
 const smallRed=!battle&&pieces.filter(p=>p.red).length>10
 const free=({x,y})=>pieces.every(p=>{
  const compact=p.red&&smallRed
  const w=battle?19:compact?14.5:17.95,h=battle?13.35:compact?9.7:12.55
  return Math.abs(x-p.x)>w/2+6.45||Math.abs(y-p.y)>h/2+4
 })
 let places=rows.flatMap(both).filter(free)
 // A full board leaves the two ends of the center strip free.
 if(!battle&&!places.length)places=both(42.3).filter(free)
 return places.find(p=>current?.x===p.x&&current.y===p.y)||places[Math.floor(random()*places.length)]
}
function setupChest(){
 const chest=$('treasure')
 let at,last,which=0,cycle=0,delay=0,layout='',opening=false
 chest.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true">
 <ellipse cx="53" cy="86" rx="49" ry="11" fill="url(#cast)"/>
 <g class="coffer" stroke="#501e11" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
 <g class="lid">
 <path fill="#e7451d" d="M7 53V40Q8 18 25 18H75Q92 18 93 40V53Z"/>
 <path d="M14 38Q14 25 29 25H74Q83 25 85 38" fill="none" stroke="#ff9860" stroke-width="5"/>
 <path fill="#a12215" d="M9 40H91V52H9Z" stroke-width="2"/>
 <path fill="url(#gold)" d="M7 53V39Q9 18 23 18H33Q21 24 21 41V53ZM93 53V39Q91 18 77 18H67Q79 24 79 41V53Z"/>
 <path d="M23 22L18 27M74 22L79 27" stroke="#fffac3" stroke-width="3"/>
 <path fill="url(#gold)" d="M5 45H95V55H5Z"/>
 </g>
 <g class="stash" fill="url(#gold)" stroke="#97401c" stroke-width="2">
 <ellipse cx="50" cy="54" rx="41" ry="8" fill="#502030"/>
 <circle cx="29" cy="50" r="12"/><circle cx="72" cy="50" r="11"/>
 <circle cx="45" cy="48" r="13"/><circle cx="60" cy="52" r="12"/>
 <path d="M37 40L44 36 50 39" stroke="#fff8c9" stroke-width="3" fill="none"/>
 </g>
 <path fill="#bf311d" d="M8 54H92L89 84H11Z"/>
 <path fill="#f4511c" d="M14 60H85V67H14Z" stroke="none"/>
 <path d="M10 71H88" stroke="#91281b" stroke-width="3"/>
 <path fill="url(#gold)" d="M9 53H22L24 78H76L78 53H91L89 86H11Z"/>
 <path fill="url(#gold)" d="M6 51H94V59H6Z"/>
 <path fill="url(#gold)" d="M38 45H62L65 51 62 67 50 73 38 67 35 51Z"/>
 <path stroke="#fffb9a" stroke-width="2.5" d="M41 50H58"/>
 <path fill="#451b23" stroke="none" d="M47 59a5 5 0 1 1 6 0L55 65H45Z"/>
 <path d="M17 65V68M83 65V68" stroke="#ffe894" stroke-width="5"/>
 </g>
 <g fill="#fffde2" stroke="#ffce43" stroke-width="2.5" stroke-linejoin="round">
 <path class="glint" d="M20 0L24 12 36 16 24 20 20 33 16 20 4 16 16 12Z"/>
 <path class="glint" d="M90 17L93 25 101 28 93 31 90 39 87 31 79 28 87 25Z"/>
 <path class="glint" d="M68 68L71 77 81 81 71 84 68 94 65 84 55 81 65 77Z"/></g></svg>`
 const hide=()=>{
  chest.hidden=true;root.classList.remove('sideRoom')
  at=null;layout=''
 }
 function step(){
  const time=performance.now(),dt=Math.min(250,time-(last||time))
  last=time
  if(round!==which||cycle!==campaignCycle){
   cycle=campaignCycle
   which=round;delay=3000+Math.random()*3000;hide();opening=false
  }
  if(document.hidden||(fighting&&phase==='end')||root.classList.contains?.('intro')||sheet.open||drag||opening||chestRound===round||paused)return
  delay-=dt
  if(delay>0)return
  if(fighting&&phase==='run'){layout='';return}
  const signature=lang+':'+fighting+':'+team.map(u=>u.slot).join(',')
  if(layout===signature)return
  const spot=chestSpot(all().filter(u=>!u.el.hidden&&u.hp),fighting,at)
  if(!spot){hide();return}
  at=spot;layout=signature
  root.classList.toggle('sideRoom',!fighting&&at.y===42.3)
  chest.style.left=at.x+'%';chest.style.top=at.y+'%'
  chest.setAttribute('aria-label',L('打开惊喜宝箱','Open surprise chest'))
  chest.hidden=false
 }
 chest.onclick=()=>{
  if(!at||chest.hidden||which!==round||chestRound===round||sheet.open||drag||opening||phase==='end'&&fighting)return
  opening=true
  const prize=G.treasure(round)
  const where=giveTreasure(prize)
  const origin=at
  hide()
  if(where)showTreasure(prize,where,origin,chest.innerHTML)
 }
 setInterval(step,150);step()
}
// The same lid, trim and lock appear at field scale and in the reveal.
function treasureRibbon(text){
 return `<div class="prizeRibbon">
 <svg viewBox="0 0 400 100" aria-hidden="true" stroke-linejoin="round" stroke="#511923" stroke-width="4">
 <path d="M9 34L58 28 73 91 5 96 25 64ZM391 34L342 28 327 91 395 96 375 64Z" fill="#a02027"/>
 <path d="M47 72L73 91 81 64ZM353 72L327 91 319 64Z" fill="#740e21"/>
 <path d="M42 17Q200 -8 358 17L353 73Q200 54 47 73Z" fill="#e63827"/>
 <path d="M45 28Q200 5 355 28L355 40Q200 21 45 40Z" fill="#ff5937" stroke="none"/>
 <path d="M47 21Q200 -2 353 21M51 68Q200 50 349 68" fill="none" stroke="#ffd675" stroke-width="4"/>
 <path fill="url(#gold)" stroke-width="2.5" d="M45 22L51 35 66 37 55 47 58 61 45 54 32 61 35 47 24 37 39 35ZM355 22L361 35 376 37 365 47 368 61 355 54 342 61 345 47 334 37 349 35Z"/>
 </svg><strong>${text}</strong></div>`
}
function treasureGold(){
 return `<div class="coinStack" aria-hidden="true">${glyph('coin')}${glyph('coin')}${glyph('coin')}
 <svg viewBox="0 0 100 100" class="goldSpark"><path d="M78 3L82 17 96 21 82 25 78 39 74 25 60 21 74 17ZM17 55L20 64 29 67 20 70 17 79 14 70 5 67 14 64Z" fill="white" stroke="#ffcf25" stroke-width="1.3"/></svg></div>`
}
function treasureBurst(host,hasFlag){
 const size=root.clientWidth/100
 const colors=hasFlag?['#5debff','#ffdf44','#67a2ff','#fffce3','#f67b3f']:['#ffe66d','#ff8f37','#ffd129','#fff9cb','#f44b4e']
 for(let i=0;i<38;i++){
  const flake=document.createElement('i')
  flake.className=i%5===0?'sprayCoin':i%3?'paper':'prizeStar'
  if(i%5===0)flake.innerHTML=glyph('coin')
  flake.style.color=colors[i%colors.length]
  host.append(flake)
  const direction=i%2?1:-1
  const vx=direction*size*(14+Math.random()*41)
  const height=(22+Math.random()*38)*size
  const wobble=direction*(180+Math.random()*380)
  const frames=Array.from({length:17},(_,k)=>{
   const t=k/16
   const x=vx*t*1.4,y=height*(4.7*t*t-4.25*t)
   return {transform:`translate(${x}px,${y}px) rotate(${wobble*t}deg) scale(${.6+Math.sin(t*Math.PI)*.72})`,opacity:Math.min(1,5*t,4*(1-t))}
  })
  flake.animate(frames,{delay:(i%7)*33,duration:900+Math.random()*600,fill:'both'}).onfinish=()=>flake.remove()
 }
}
function sendCoins(from){
 const dest=$('purse').getBoundingClientRect(),stage=root.getBoundingClientRect()
 const x=from.left+from.width*.5-stage.left,y=from.top+from.height*.5-stage.top
 const dx=dest.left-stage.left+stage.width*.05-x,dy=dest.top+dest.height*.5-stage.top-y
 for(let i=0;i<6;i++){
  const coin=document.createElement('div')
  coin.className='loot';coin.innerHTML=glyph('coin')
  coin.style.left=x+'px';coin.style.top=y+'px';effects.append(coin)
  coin.animate([{opacity:0,transform:'scale(.7)'},{opacity:1,offset:.24,transform:`translate(${(i-2)*stage.width*.05}px,${-stage.width*.16}px) scale(1.12)`},{opacity:.95,transform:`translate(${dx}px,${dy}px) scale(.65)`}],{duration:510,delay:48*i,easing:'ease-in-out',fill:'both'}).onfinish=()=>coin.remove()
 }
}
function showTreasure(prize,where,origin,chestSVG){
 const soldier=prize.n!=null,n=prize.n
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const title=soldier?L('新旗手！','New recruit!'):prize.points===100?L('满满一箱！','Big treasure!'):L('发现宝藏！','Treasure!')
 const label=soldier?nm(n):'+'+fmt(prize.points)+' '+L('积分','points')
 const destination=where==='squad'?L('已加入我方','Joined your squad'):where==='next'?L('已加入候补席，战后可调入','On the bench. Deploy after battle.'):L('阵地已满，已加入候补席','Board full. Joined the bench.')
 const description=soldier?destination:L('当前积分','Balance')+' · '+fmt(coins)
 const cx=(origin.x-50)*root.clientWidth/100,cy=(origin.y-50)*root.clientHeight/100
 const stars=Array.from({length:16},(_,i)=>{
  const a=i*Math.PI/8,dist=29+Math.random()*15
  return `<i class="prizeStar" style="left:${50+Math.cos(a)*dist}%;top:${45+Math.sin(a)*dist*.74}cqw;animation-delay:-${(i*.31).toFixed(2)}s"></i>`
 }).join('')
 $('notice').classList.remove('on')
 sheet.className='surprise'
 sheet.setAttribute('aria-label',L('惊喜宝箱','Surprise chest'))
 sheet.innerHTML=`<div class="showcase" style="--fromX:${cx}px;--fromY:${cy}px">
 <div class="jackBox">${chestSVG}</div><div class="charge" aria-hidden="true"></div>
 <div class="unboxing" hidden>
  <div class="rays" aria-hidden="true"></div><div class="wishing" aria-hidden="true">${stars}</div>
  <div class="flashRing" aria-hidden="true"></div><div class="explosion" aria-hidden="true"></div>
  ${treasureRibbon(title)}
  <div class="lootArt">${soldier?knight(C(n),kit(n)):treasureGold()}</div>
  <div class="lootLabel" role="status" aria-live="polite">
  <strong class="${label.length>18?'longName':''}">${label}</strong>
  ${soldier?`<div class="rewardStats">${fmt(C(n).area)} km² <span>${glyph('sword')} ${L('攻击','ATK')} ${G.stat(n).atk}</span></div>`:''}
  <div class="rewardNote">${description}</div>
  </div>
  <button class="green" id="great">${fighting?L('回到战斗','Back to battle'):L('回到阵地','To the field')}</button>
 </div></div>`
 sheet.showModal()
 sheet.scrollTop=0
 const scene=sheet.firstElementChild,box=scene.querySelector('.jackBox'),stage=scene.querySelector('.unboxing')
 let settled=false
 function settle(){
  if(settled)return
  settled=true
  if(where==='squad')render()
  else if(where==='points')displayBar()
 }
 const timers=[]
 const later=(ms,fn)=>timers.push(setTimeout(()=>{if(sheet.open&&scene.isConnected)fn()},ms))
 const reveal=()=>{
  scene.classList.add('unsealed')
  stage.hidden=false
  if(!reduce)treasureBurst(scene.querySelector('.explosion'),soldier)
  soundscape.sample('knock',.26,1.55)
  fx(soldier?380:580,.32,soldier?1480:1160,'sine',.12)
  later(175,()=>fx(1120,.19,1650,'sine',.075))
  later(420,()=>fx(1680,.21,2020,'sine',.05))
  settle()
  $('great').onclick=close
  $('great').focus({preventScroll:true})
 }
 const cleanup=()=>{
  timers.forEach(clearTimeout)
  settle()
  sheet.removeAttribute('aria-label')
  if(!sheet.open&&scene.isConnected){
   if(!reduce&&where==='points'&&box.place)sendCoins(box.place)
   if(!reduce&&where==='squad'){
    const fresh=team.at(-1)
    if(fresh?.n===n&&fresh.el.isConnected)pop(fresh)
   }
   sheet.innerHTML='';sheet.className=''
  }
 }
 sheet.addEventListener('close',cleanup,{once:true})
 soundscape.sample('knock',.35,.9)
 if(reduce)reveal()
 else{
  later(350,()=>soundscape.sample('knock',.18,1.18))
  later(570,()=>{soundscape.sample('knock',.22,1.36);fx(155,.37,780,'triangle',.082)})
  later(940,reveal)
  later(1470,()=>{box.place=box.getBoundingClientRect()})
 }
}
if(typeof module!=='undefined'&&module.exports)module.exports={chestSpot,setupChest}
else setupChest()
