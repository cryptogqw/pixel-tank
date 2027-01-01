'use strict';
const $=id=>document.getElementById(id);
const fmt=x=>x.toLocaleString('zh-CN',{maximumFractionDigits:2});
const desc=c=>(c.iso.length>2?'表面积 ':'面积约 ')+fmt(c.area)+' km²';
const icon=c=>`<img src="flags/${c.iso}.png" alt="">`;
let regions;
try{regions=new Intl.DisplayNames(['en'],{type:'region'})}catch{}
const english=c=>({VA:'Vatican City',EARTH:'Earth',MOON:'Moon',CG:'Republic of the Congo',CD:'Democratic Republic of the Congo',PS:'Palestine'}[c.iso]||regions?.of(c.iso)||c.name);
const ratio=(a,b)=>{
 const [little,big]=a.area<b.area?[a,b]:[b,a],q=big.area/little.area;
 const rounded=q<1.001?Number(q.toFixed(6)):q<1.1?Number(q.toFixed(4)):q<100?Number(q.toFixed(2)):Math.round(q);
 return `${big.name}${big.iso.length>2?'表面积':'面积'}约为${little.name}的 ${rounded.toLocaleString('zh-CN',{maximumFractionDigits:6})} 倍`;
};
const palette=['#25d5b9','#ffb126','#eb80f2'];
const unit=(c,t,css='unit')=>`<svg class="${css}" aria-hidden="true" viewBox="0 0 140 124" style="color:${palette[t]}"><use href="#cadet" width="140" height="124"/><image href="flags/${c.iso}.png" x="63" y="-2" width="79" height="73"/></svg>`;
const storageKey='cadets-1.0';
let saved={};try{saved=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
let mode=tracks[saved.mode]?saved.mode:'quick';
const book=new Set(Array.isArray(saved.book)?saved.book:['VA']);
const positions={quick:0,world:0,space:0,...saved.positions};
const finish=saved.finish||{};
const histories=saved.histories||{};
let s,m,hist=[],selected=-1,drag=null,playing=false,shown=false,solved=false,tempTimer,guideTimer,revealTimer;
let audioState=saved.audio==='off'?'off':'on',ac;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const safeN=(key,n)=>Number.isInteger(n)&&n>=0&&n<tracks[key].ends.length?n:0;
function save(){
 if(m)histories[m.track]={no:m.no,state:s};
 try{localStorage.setItem(storageKey,JSON.stringify({mode,positions,book:[...book],finish,histories,audio:audioState}))}catch{}
}
function unlockSound(){
 if(audioState==='off')return;
 try{
  if(!ac)ac=new(window.AudioContext||window.webkitAudioContext)();
  if(ac.state==='suspended')ac.resume().catch(()=>{});
 }catch{}
}
function sound(kind){
 if(audioState==='off')return;
 unlockSound();if(!ac)return;
 const [f,g,d,v,w]=({tap:[330,185,.08,.045,'sine'],join:[290,950,.19,.06,'sine'],zap:[515,125,.12,.05,'triangle'],boom:[129,36,.25,.09,'triangle'],win:[300,1300,.39,.058,'sine'],split:[790,220,.19,.05,'sine']})[kind];
 const a=ac.createOscillator(),b=ac.createGain(),now=ac.currentTime;a.type=w;
 a.frequency.setValueAtTime(f,now);a.frequency.exponentialRampToValueAtTime(g,now+d);
 b.gain.setValueAtTime(.001,now);b.gain.linearRampToValueAtTime(v,now+.012);b.gain.exponentialRampToValueAtTime(.001,now+d);
 a.connect(b);b.connect(ac.destination);a.start(now);a.stop(now+d+.02)
}
function audioUI(){
 $('audio').innerHTML=audioState==='off'?'<svg viewBox="0 0 26 24"><path d="M2 9h5l6-5v16l-6-5H2zM17 9l6 6m0-6-6 6"/></svg>':`<svg viewBox="0 0 24 24"><path d="M2 9h5l6-5v16l-6-5H2zM17 8q4 4 0 8m3-11q6 7 0 14"/></svg>`;
 $('audio').setAttribute('aria-label',audioState==='off'?'开启音效':'关闭音效');
}
$('audio').onclick=()=>{
 audioState=audioState==='off'?'on':'off';audioUI();save();
 sound('tap');msg(audioState==='off'?'已静音':'音效已开启')
};
document.addEventListener('pointerdown',unlockSound,{passive:true});
for(let i=0;i<93;i++){
 const e=document.createElement('i'),q=i%6===5?6+i%8:1+(i%3)*.8;
 e.style.cssText=`top:${(i*34.3+i*i*6.6)%100}%;left:${(57.19*i+2)%100}%;width:${q}px;height:${q}px;opacity:${.36+(i*13%17)/28}`;
 $('stars').append(e)
}
function start(key=mode,fresh=false){
 clearTips();clearTimeout(revealTimer);$('reveal').textContent='';
 mode=key;let no=positions[mode]=safeN(mode,positions[mode]);
 m=mission(mode,no);
 const old=histories[mode];
 s=!fresh&&old?.no===no&&old.state?.board?.length===6?clone(old.state):clone(m.initial);
 hist=[];selected=-1;drag=null;solved=false;playing=false;
 if(mode!=='space')book.add(m.flags[0].iso);
 save();render();
}
function renderRoute(){
 $('trip').innerHTML=`<button class="travel" aria-label="切换航线"><small>${tracks[mode].name}</small><b>${m.no+1} / ${tracks[mode].ends.length}</b></button>
 <div class="route">${m.flags.map((c,t)=>`<button class="mark ${t<=s.top?'done':''} ${t===m.limit?'new':''}" aria-label="查看${c.name}面积" data-t="${t}">${icon(c)}<span>${c.name}</span></button>`).join('<i></i>')}</div>`;
 $('trip').querySelector('.travel').onclick=openMenu;
 $('trip').querySelectorAll('.mark').forEach((b,t)=>b.onclick=()=>{if(playing)return;openBook(m.flags[Math.max(0,t-1)],m.flags[t||1])});
}
function renderFoes(){
 $('foes').innerHTML=m.hp.map((p,i)=>`<div class="group ${p>=11?'elite':''}" id="foe${i}">${p?`<svg class="rock" style="--sz:${p>=11?112:p>=8?98:p>=3?82:62}%" viewBox="0 0 140 165"><use href="#foe" width="140" height="165"/></svg><div class="health"><i style="width:100%"></i></div>`:''}</div>`).join('');
}
function renderBoard(){
 $('lanes').innerHTML=m.hp.map((n,i)=>{
 const v=lanePower(s.board,i),ok=v>=n;
 return `<div class="meter ${!n?'free':ok?'ok':''}" aria-label="${['左','中','右'][i]}路火力${v}，需要${n}"><b class="bolt"></b>${v}<span class="of">/ ${n||'–'}</span> ${!n?'':ok?'✓':'!'}</div>`;
 }).join('');
 $('pad').innerHTML=s.board.map((t,i)=>`<button class="cell ${t<0?'empty':'occupied'}" data-cell="${i}" aria-label="${i<3?'前排':'后排'}${['左','中','右'][i%3]}，${t<0?'空位':m.flags[t].name+'，火力'+POWER[t]}">${t===-1?'':unit(m.flags[t],t)+`<span class="power">${POWER[t]}</span>`}</button>`).join('');
}
const cell=n=>$('pad').children[n];
function controls(){
 for(const id of ['split','recruit','attack','undo','menu','collection','tipbtn'])$(id).disabled=playing;
 $('undo').disabled=playing||!hist.length;
 $('split').disabled=playing||!s.board.some(v=>v>0)||!s.board.includes(-1);
 $('recruit').innerHTML=icon(m.flags[0])+'招募<span class="count">'+s.credit+'</span>';
 $('recruit').disabled=playing||s.credit===0||!s.board.includes(-1);
 $('recruit').setAttribute('aria-label','招募'+m.flags[0].name+'，剩余'+s.credit+'名');
 $('attack').classList.toggle('glow',!playing&&ready(m,s));
 $('tipbtn').disabled=playing||ready(m,s);
}
function clearTips(){
 clearTimeout(tempTimer);clearTimeout(guideTimer);
 $('app').querySelectorAll('.guidehand').forEach(el=>el.remove());
 $('app').querySelectorAll('.marked').forEach(el=>el.classList.remove('marked'));
 shown=false;
}
function tell(t,happy=false){$('tip').classList.toggle('good',happy);$('tip').textContent=t}
function msg(t){
 clearTimeout(tempTimer);tell(t);
 if(!playing)tempTimer=setTimeout(instruct,2200)
}
function instruct(){
 if(playing||$('sheet').open)return;
 clearTips();
 if(ready(m,s)){tell('火力到齐，出击！',true);return}
 if(selected!==-1){
  const v=s.board[selected];
  tell(m.flags[v].name+' · '+(v?'可换位或分队':'再点一格就能移动'));
  return;
 }
 const hint=friendlyHint(m,s);
 if(hint?.[0]==='recruit')tell('点招募，叫来更多旗手');
 else if(hint?.[0]==='split')tell('需要分头守！点旗手，再点分队');
 else if(hint&&s.board[hint[1]]===s.board[hint[2]])tell('把两面相同的旗拖到一起');
 else if(hint)tell('把旗手放到陨石正下方');
 else tell('点亮各路的绿色对勾');
 if(hint)guideTimer=setTimeout(showHint,m.no===0&&mode!=='space'?550:5200)
}
function rel(el,x=.5,y=.5){
 const r=el.getBoundingClientRect(),p=$('app').getBoundingClientRect();
 return [r.left+x*r.width-p.left,r.top+y*r.height-p.top]
}
function guide(a,b){
 const [x,y]=rel(a,.5,.63),[xx,yy]=rel(b,.5,.63),finger=document.createElement('span');
 finger.className='guidehand';finger.textContent='👆';finger.style.cssText=`left:${x}px;top:${y}px;--dx:${xx-x}px;--dy:${yy-y}px`;
 if(!reduce)$('fx').append(finger);
 a.classList.add('marked');b.classList.add('marked');
}
function showHint(){
 if(playing||drag||$('sheet').open||ready(m,s))return;
 clearTips();selected=-1;selectCells();
 const h=friendlyHint(m,s);if(!h)return;shown=true;
 const [what,a,b]=h;
 if(what==='recruit'){$('recruit').classList.add('marked');tell('点黄色的招募按钮')}
 else if(what==='split'){selected=a;selectCells();$('split').classList.add('marked');tell('已选中旗手，点分队守两路')}
 else{guide(cell(a),cell(b));tell(s.board[a]===s.board[b]?'把两面相同的旗拖到一起':'跟着手指，把旗手移过去')}
}
function render(){
 clearTips();renderRoute();renderFoes();renderBoard();controls();selectCells();instruct()
}
function selectCells(){
 [...$('pad').children].forEach((e,i)=>{
 e.classList.toggle('selected',i===selected);e.setAttribute('aria-pressed',String(i===selected));
 e.classList.toggle('marked',selected>=0&&selected!==i&&s.board[i]===s.board[selected]&&s.board[i]<m.limit);
 });
}
function burst(place,n=18){
 if(reduce)return;
 const [x,y]=rel(place);for(let i=0;i<n;i++){
 const ang=Math.PI*2*i/n,len=25+Math.random()*53,sz=4+Math.random()*5,el=document.createElement('i');
 el.className='spark';el.style.cssText=`width:${sz}px;height:${sz}px;left:${x}px;top:${y}px;background:${['#ffdd66','#ffffff','#41fcdf','#ff8e6b'][i%4]}`;
 $('fx').append(el);
 el.animate([{transform:'scale(.65)',opacity:1},{transform:`translate(${Math.cos(ang)*len}px,${Math.sin(ang)*len}px) scale(1.1)`,offset:.66,opacity:.92},{transform:`translate(${Math.cos(ang)*len*1.25}px,${Math.sin(ang)*len*1.15+22}px) scale(.5)`,opacity:0}],{duration:420+Math.random()*280,easing:'ease-out'}).onfinish=()=>el.remove()
 }}
function reveal(c,t){
 clearTimeout(revealTimer);$('reveal').innerHTML=`<strong>${c.name}</strong> · ${english(c)}<small>${desc(c)}</small>`;
 if(!reduce)$('reveal').animate([{scale:.72,opacity:0},{scale:1.04,opacity:1},{scale:1,opacity:1}],{duration:300});
 revealTimer=setTimeout(()=>$('reveal').textContent='',1650);
}
function playMove(kind,a,b){
 if(playing)return;
 const next=action(m,s,kind,a,b);
 if(!next){selected=-1;selectCells();instruct();if(kind==='move'&&a!==b)msg('本关最高级啦，试试换位置');return}
 const prev=s;hist.push(prev);if(hist.length>80)hist.shift();
 const merge=kind==='move'&&prev.board[a]===prev.board[b];
 s=next;selected=-1;
 if(merge&&mode!=='space')book.add(m.flags[s.board[b]].iso);
 save();render();
 if(merge){
 const t=s.board[b],c=m.flags[t];sound('join');burst(cell(b));reveal(c,t);cell(b).classList.add('incoming');
 }else{
 sound(kind==='split'?'split':'tap');
 s.board.forEach((t,i)=>{if(t>=0&&t!==prev.board[i])cell(i).classList.add('incoming')});
 }
}
function tapCell(i){
 if(playing||i<0)return;
 clearTips();
 if(selected!==-1){
  if(selected===i){selected=-1;selectCells();instruct();return}
  playMove('move',selected,i);return;
 }
 if(s.board[i]===-1){instruct();return}
 selected=i;sound('tap');selectCells();instruct()
}
function where(x,y){
 const el=document.elementFromPoint(x,y)?.closest('[data-cell]');return el?Number(el.dataset.cell):-1
}
function stopDrag(){
 if(drag){drag.el?.remove();drag=null}
 $('pad').querySelectorAll('.ghosted,.over').forEach(e=>e.classList.remove('ghosted','over'))
}
const pad=$('pad');
pad.onpointerdown=e=>{
 if(playing||!e.isPrimary||e.button!==0)return;
 const b=e.target.closest('[data-cell]');if(!b)return;
 clearTips();drag={i:Number(b.dataset.cell),x:e.clientX,y:e.clientY,id:e.pointerId};pad.setPointerCapture(e.pointerId)
};
pad.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId||s.board[drag.i]<0)return;
 if(!drag.el&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){
  const box=cell(drag.i);selected=drag.i;selectCells();box.classList.add('ghosted');
  drag.el=document.createElement('div');drag.el.className='drag';drag.el.innerHTML=box.innerHTML;
  drag.el.style.width=box.clientWidth+'px';drag.el.style.height=box.clientHeight+'px';document.body.append(drag.el)
 }
 if(drag.el){
  drag.el.style.left=e.clientX+'px';drag.el.style.top=e.clientY+'px';
  const n=where(e.clientX,e.clientY);[...pad.children].forEach((b,i)=>b.classList.toggle('over',n===i&&drag.i!==i))
 }
};
pad.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const d=drag,to=where(e.clientX,e.clientY);stopDrag();
 if(d.el){
  if(to!==-1&&to!==d.i)playMove('move',d.i,to);
  else{selected=-1;selectCells();instruct()}
 }else if(to===d.i)tapCell(d.i);else instruct();
};
pad.onpointercancel=()=>{stopDrag();selected=-1;selectCells();instruct()};
pad.onclick=e=>{if(e.detail===0){const b=e.target.closest('[data-cell]');if(b)tapCell(+b.dataset.cell)}};
$('undo').onclick=()=>{
 if(!hist.length||playing)return;
 s=hist.pop();selected=-1;clearTimeout(revealTimer);$('reveal').textContent='';sound('tap');save();render();
};
$('recruit').onclick=()=>playMove('recruit');
$('split').onclick=()=>{
 let a=selected;if(a<0){const h=friendlyHint(m,s);a=h?.[0]==='split'?h[1]:s.board.findIndex(v=>v>0)}
 if(s.board[a]<=0){msg('选一名升级过的旗手再分队');return}
 playMove('split',a)
};
$('tipbtn').onclick=showHint;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function laser(i,target){
 if(reduce)return;
 const [x,y]=rel(cell(i),.48,.37),[dx,dy]=rel(target,.5,.64);
 const el=document.createElement('i');el.className='ray';
 el.style.left=x-4+'px';el.style.top=y-15+'px';$('fx').append(el);
 el.animate([{transform:'translate(0,0)'},{transform:`translate(${dx-x}px,${dy-y}px)`}],{duration:230,easing:'linear'}).onfinish=()=>el.remove()
}
async function fight(){
 if(playing||drag)return;
 if(!m.hp.some((p,i)=>p&&lanePower(s.board,i)>0)){showHint();msg('把旗手移到有陨石的路上');return}
 clearTips();clearTimeout(revealTimer);$('reveal').textContent='';selected=-1;selectCells();playing=true;controls();
 tell('守住阵地！');const left=m.hp.map(h=>h*4);
 for(let pulse=0;pulse<4;pulse++){
   if(!left.some(h=>h>0))break;
   sound('zap');
   s.board.forEach((v,i)=>{
    if(v<0||left[i%3]===0)return;
    const b=cell(i);b.classList.add('firing');laser(i,$('foe'+(i%3)).querySelector('.rock'));
   });
   await delay(238);sound('boom');
   left.forEach((hp,i)=>{
    if(hp<=0)return;
    const power=lanePower(s.board,i),el=$('foe'+i),rock=el.querySelector('.rock');
    left[i]=Math.max(0,hp-power);
    el.querySelector('.health i').style.width=100*left[i]/(m.hp[i]*4)+'%';
    rock.style.bottom=(17-pulse*3)+'%';
    if(power){
      burst(rock,left[i]?6:22);
      el.classList.add(left[i]?'hit':'gone')
    }
   });
   await delay(420);
   [...pad.children].forEach(b=>b.classList.remove('firing'));
   for(let i=0;i<3;i++)$('foe'+i).classList.remove('hit')
 }
 await delay(180);playing=false;controls();
 if(ready(m,s))victory();
 else{
  const i=left.findIndex(v=>v>0);renderFoes();
  showHint();
  if(i>=0)msg(['左','中','右'][i]+'路还差 '+(m.hp[i]-lanePower(s.board,i))+' 点火力，再试一次');
  else msg('再合出本关的目标旗手');
 }
}
$('attack').onclick=fight;
const sheet=$('sheet');
function card(html,sticky=false){
 clearTips();sheet.innerHTML=html;
 sheet.oncancel=e=>{if(sticky)e.preventDefault()};
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=0;
}
function closeSheet(){sheet.close();instruct()}
sheet.addEventListener('close',()=>{if(solved){advance();return}instruct()});
function topline(title){return `<div class="head"><h2>${title}</h2><button aria-label="关闭" class="x" id="close">×</button></div>`}
function compare(a,b,graph=true){
 const max=Math.max(a.area,b.area);
 return `<div class="comparison">${[a,b].map(c=>{
 const side=66*Math.sqrt(c.area/max);
 return `<div class="comp">${graph?`<div class="sq"><i style="width:${side}px;height:${side}px"></i></div>`:''}${icon(c)}<b>${c.name}</b><span>${english(c)}</span><span>${fmt(c.area)} km²</span></div>`
 }).join('')}</div><div class="comparetext">${ratio(a,b)}</div>`;
}
function victory(){
 solved=true;const end=m.final,a=m.flags.at(-2),b=m.flags.at(-1);
 if(mode!=='space')m.flags.forEach(c=>book.add(c.iso));
 if(!end)positions[mode]=m.no+1;else finish[mode]=true;
 save();sound('win');
 card(`<div class="win"><div class="shout">✦ ${end?'地球点亮啦！':'守住啦！'} ✦</div>
 ${unit(b,m.limit,'big')}<div class="paneltitle">${b.name} · ${english(b)}</div>
 <div class="subline">${end?(mode==='space'?'登月演练完成':'整条航线完成 · '+tracks[mode].list.length+' 站'):'下一关可以直接招募'+b.name+'旗手'}</div>
 ${compare(a,b,true)}
 <div class="subline">方块按真实面积缩放 · 合并次数只用来晋级</div>
 <div class="acts"><button class="modalbtn alt" id="rest">${end?'选航线':'先休息'}</button><button class="modalbtn" id="advance">${end?(mode==='space'?'回到快线':'看图鉴'):'下一关'}</button></div></div>`,true);
 $('advance').onclick=()=>advance(end?'book':'next');
 $('rest').onclick=()=>advance(end?'menu':'rest')
}
function advance(what='next'){
 solved=false;const end=m.final,key=mode;
 if(end)delete histories[key];
 if(sheet.open)sheet.close();
 if(end&&key==='space'&&what==='book'){start('quick');return}
 start(key,true);
 if(what==='menu')openMenu();
 if(what==='book')openBook(tour.at(-2),tour.at(-1));
 if(what==='rest'){
  card(`<div class="win">${icon(m.flags[0]).replace('<img','<img style="width:78px;margin:auto"')}<h2>这一站完成了</h2><p>下次从${m.flags[0].name}出发。</p><div class="acts"><button class="modalbtn" id="resume">继续游戏</button></div></div>`);
  $('resume').onclick=closeSheet
 }
}
function openMenu(){
 if(playing)return;
 card(`${topline('选择航线')}
 ${Object.entries(tracks).map(([id,t],i)=>`<button data-mode="${id}" class="mode ${id===mode?'active':''}">${icon([tour[0],tour[14],tour[26]][i])}<div><b>${t.name}</b><span class="subline">${['26 国、月球和地球 · 14 关','195 国、月球和地球 · 99 关','俄罗斯出发 · 不改主线进度'][i]}</span></div><span>${finish[id]?'已完成':id==='space'?'试玩':'第 '+(safeN(id,positions[id])+1)+' 关'}</span></button>`).join('')}
 <h3>怎么玩</h3>
 <div class="cardhelp">把两名举同一面旗的士兵拖到一起，或依次点他们。<br>每一列守一路，前后两格火力相加。<br>两路来袭时，点升级过的旗手再点<b>分队</b>。<br>绿色对勾表示这一列火力够了。点<b>出击</b>。<br>灯泡会指路，弯箭头可以退一步。</div>
 <details><summary>给家长的说明</summary>
 <p>每关从上关点亮的旗帜出发。旗帜按所选航线的面积排列。两人换一名新旗手，表示接力晋级。国家面积没有相加，国旗也不代表真实军力。</p>
 <p>本关火力为 1、3、8。每路齐射四次，陨石耐久是目标火力的四倍。每关有固定补给，失利不扣旗手。点扬声器开关音效。进度存在本浏览器内，隐私模式可能不保留。</p>
 <p>面积按联合国《人口统计年鉴》2025 表 3（国土及内陆水域，依表中注释），梵蒂冈取其政府公布值，苏丹用世界银行补充。月球和地球用 NASA 的全球表面积，含背面，地球也含海洋。小国数据存在取整，排序取本表口径。</p></details>
 <div class="acts"><button class="modalbtn alt" id="redo">本关重排</button><button class="modalbtn" id="resume">接着玩</button></div>
 ${finish[mode]&&mode!=='space'?'<div class="acts"><button id="again" class="modalbtn alt">从第一关再玩 · 保留图鉴</button></div>':''}`);
 $('close').onclick=$('resume').onclick=closeSheet;
 $('redo').onclick=()=>{closeSheet();start(mode,true)};
 if($('again'))$('again').onclick=()=>{positions[mode]=0;closeSheet();start(mode,true)};
 sheet.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
  const id=b.dataset.mode;closeSheet();if(id!==mode||id==='space')start(id,id==='space')
 })
}
function openBook(a,b){
 if(playing)return;
 const here=a!==undefined;
 if(!here){a=m.flags[Math.max(0,s.top-1)];b=m.flags[s.top||1]}
 let which=0;
 card(`${topline('旗手图鉴')}<div class="subline">已点亮 ${book.size} / 197 · 金色底表示已收集</div>
 <div id="compared"></div>
 <div class="subline" id="both"></div>
 <div class="gridbook">${countries.map((c,k)=>`<button data-n="${k}" class="${book.has(c.iso)?'unlocked':''}" aria-label="${c.name}">${icon(c).replace('<img','<img loading="lazy"')}${c.name}</button>`).join('')}</div>
 <div class="acts"><button id="astro" class="modalbtn alt">月球和地球</button><button id="back" class="modalbtn">回到阵地</button></div>`);
 function redraw(){
  $('compared').innerHTML=compare(a,b);
  $('both').textContent='方块比面积 · 点旗换'+(which?'右':'左')+'边，太小的方块可能看不见';
  sheet.querySelectorAll('[data-n]').forEach(btn=>btn.classList.toggle('chosen',[a,b].includes(countries[+btn.dataset.n])))
 }
 sheet.querySelectorAll('[data-n]').forEach(btn=>btn.onclick=()=>{
  const c=countries[+btn.dataset.n];
  if(c===a){which=1}else if(c===b){which=0}else{if(which)b=c;else a=c;which=1-which}
  redraw()
 });
 $('close').onclick=$('back').onclick=closeSheet;
 $('astro').onclick=()=>{a=countries.at(-2);b=countries.at(-1);which=0;redraw()};
 redraw();
 const grid=sheet.querySelector('.gridbook'),at=grid.querySelector('.chosen');
 if(at)grid.scrollTop=at.offsetTop-grid.offsetTop;
}
$('menu').onclick=openMenu;
$('collection').onclick=()=>openBook();
window.addEventListener('resize',()=>{if(shown&&!playing&&!drag)showHint()});
audioUI();start();

