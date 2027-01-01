'use strict'
// Light, enamel, shade and outline. The same pigments are used in the
// preview, the armory, the battlefield and the scoreboard.
const liveries={
 blue:  ['蓝色','Blue','#72e7ff','#1396ff','#085fd1','#103773'],
 red:   ['红色','Red','#ff9c73','#fa4038','#c61e34','#791530'],
 green: ['绿色','Green','#98ffba','#15c580','#04845a','#075239'],
 gold:  ['金色','Gold','#fff786','#ffb200','#cb6905','#873606'],
 violet:['紫色','Purple','#f0baff','#a868ff','#7331cb','#422176'],
 pink:  ['粉色','Pink','#ffd6f2','#ff64b1','#ce2275','#821355']
}
function paintTeams(key){
 if(!Object.hasOwn(liveries,key))key='blue'
 const opposite=['red','pink','gold'].includes(key)?'blue':'red'
 for(const [side,palette] of [['ally',liveries[key]],['rival',liveries[opposite]]]){
  ;['hi','main','mid','lo'].forEach((step,i)=>document.documentElement.style.setProperty('--'+side+'-'+step,palette[i+2]))
 }
 return key
}
// Letter paths preserve the same chunky display lettering offline in both languages.
function gameLogo(){
 const alphabet={
  C:'M40 7Q33 0 21 0Q0 0 0 27T21 54Q34 54 41 45L33 34Q28 39 23 39Q16 39 16 27Q16 14 23 14Q28 14 32 19Z',
  O:'M22 0Q0 0 0 27T22 54Q44 54 44 27T22 0ZM22 14Q28 14 28 27T22 40Q16 40 16 27T22 14Z',
  U:'M0 1H16V33Q16 40 22 40T28 33V1H44V34Q44 54 22 54Q0 54 0 34Z',
  N:'M1 1H16L30 26 29 1H44V53H29L15 28 16 53H1Z',
  T:'M0 1H42V15H29V53H13V15H0Z',
  R:'M1 1H25Q43 1 43 18Q43 29 35 33L45 53H28L20 37H17V53H1ZM17 14V25H21Q28 25 28 19Q28 14 21 14Z',
  Y:'M-1 1H16L23 19 30 1H47L31 35V53H15V35Z',
  E:'M1 1H39V14H17V20H36V33H17V40H39V53H1Z',
  V:'M0 1H17L24 34 30 1H47L33 53H14Z',
  L:'M1 1H17V39H38V53H1Z',
  I:'M1 1H17V53H1Z'
 }
 const row=(word,id,x,y,width,scale)=>{
  let offset=0
  const paths=Array.from(word,(s,i)=>{
   const w=({C:41,Y:46,T:42,R:45,E:39,V:47,L:38,I:18})[s]||44
   const dx=offset;offset+=w+5
   const f=i/(word.length-1)-.5
   return `<path transform="translate(${dx} ${Math.round(f*f*22)}) rotate(${f*8} ${w/2} 27)" d="${alphabet[s]}"/>`
  }).join('')
  return `<g transform="translate(${x} ${y}) scale(${width/(offset-5)} ${scale})" fill-rule="evenodd">
   <defs><g id="${id}Letters">${paths}</g></defs>
   <use href="#${id}Letters" y="6" fill="#522626" stroke="#311a29" stroke-width="10"/>
   <use href="#${id}Letters" fill="#7d3411" stroke="#351925" stroke-width="9"/>
   <use href="#${id}Letters" y="3.7" fill="#bf5712" stroke="#54201a" stroke-width="3"/>
   <use href="#${id}Letters" fill="url(#${id})" stroke="#813710" stroke-width="2"/>
   <use href="#${id}Letters" y="-.3" fill="none" stroke="#fffeac" stroke-width=".9"/>
   </g>`
 }
 return `<svg viewBox="0 0 480 155" aria-hidden="true" stroke-linejoin="round" overflow="visible">
 <defs>
  <linearGradient id="vanilla" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".53" stop-color="#fffde3"/><stop offset=".54" stop-color="#ffeab1"/><stop offset="1" stop-color="#ffcd65"/></linearGradient>
  <linearGradient id="honey" x2="0" y2="1"><stop stop-color="#ffff8f"/><stop offset=".5" stop-color="#ffe343"/><stop offset=".51" stop-color="#ffc318"/><stop offset="1" stop-color="#ff9c0b"/></linearGradient>
  <g id="ceStar"><path d="M0 -19L6 -6 20 -5 10 5 12 19 0 12 -13 19 -10 5 -20 -5 -6 -7Z" fill="url(#honey)" stroke="#451e14" stroke-width="4"/><path d="M0 -15L0 2 -14 -4 -4 -5Z" fill="#fffee5"/></g>
 </defs>
 <use href="#ceStar" transform="translate(37 50) rotate(-19) scale(.92)"/>
 <use href="#ceStar" transform="translate(443 50) rotate(19) scale(.92)"/>
 ${row('COUNTRY','vanilla',64,6,352,1.11)}
 ${row('EVOLUTION','honey',13,70,454,1.19)}
 </svg>`
}
function crest(){
 return `<svg viewBox="0 0 56 62" fill="none" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
 <path d="M28 3L52 10L51 33Q49 48 28 59Q7 49 5 33L4 10Z" fill="var(--ink)" stroke="#552b19" stroke-width="4"/>
 <path d="M28 3L52 10L50 30Q48 45 28 55Q8 46 6 30L4 10Z" fill="var(--swatch)" stroke="var(--ink)" stroke-width="2"/>
 <path d="M28 7L48 13L46 30Q43 43 28 50Z" fill="var(--shade)" opacity=".56"/>
 <path d="M10 26L9 14L28 8L46 13" stroke="var(--gloss)" stroke-width="4"/>
 <path d="M12 31Q14 41 27 48" stroke="#fff" opacity=".28" stroke-width="2"/>
 <g class="tick"><path d="M15 28L24 37 41 19" stroke="var(--ink)" stroke-width="10"/><path d="M15 28L24 37 41 19" stroke="#fff" stroke-width="6"/></g></svg>`
}
function openWelcome(onStart){
 if(fighting||spinning)return
 const profile=$('profile'),box=$('playerName')
 let shade=paintTeams(teamColor)
 root.classList.add('intro')
 $('notice').classList.remove('on')
 $('welcome').hidden=false
 if(!$('valley').firstChild){
  $('valley').innerHTML=kingdom()
  $('gameName').innerHTML=gameLogo()
  $('vanguard').innerHTML=[['JP',2],['BR',1],['EARTH',5]].map(([iso,k],i)=>
   `<div class="hero${i===1?' facingLeft':''}" style="--delay:${-i*.58}s">${knight(C(idx(iso)),k)}</div>`).join('')
  $('colors').innerHTML=Object.entries(liveries).map(([key,[,,gloss,swatch,mid,lo]])=>
    `<button type="button" data-paint="${key}" style="--ink:${lo};--gloss:${gloss};--swatch:${swatch};--shade:${mid}">${crest()}</button>`).join('')
 }
 box.value=username||defaultName
 const buttons=Array.from($('colors').children)
 function paint(){
  for(const btn of buttons){
   const k=btn.dataset.paint
   btn.setAttribute('aria-pressed',String(k===shade))
   btn.setAttribute('aria-label',L(...liveries[k]))
  }
  $('chosen').textContent=L(...liveries[shade])
 }
 function translate(choice){
  lang=choice
  document.documentElement.lang=L('zh-CN','en')
  $('startEn').setAttribute('aria-pressed',String(lang==='en'))
  $('startZh').setAttribute('aria-pressed',String(lang==='zh'))
  $('langCaption').textContent=L('语言','Language')
  $('nameCaption').textContent=L('用户名','Username')
  $('colorCaption').textContent=L('队伍主色','Team color')
  box.placeholder=L('输入你的名字（可选）','Enter a name (optional)')
  $('playText').textContent=!onStart?L('保存并返回','Save & return'):round===1?L('开始游戏','Play'):L('继续 · 第 '+round+' 战','Continue · Battle '+round)
  paint()
 }
 $('startEn').onclick=()=>translate('en')
 $('startZh').onclick=()=>translate('zh')
 for(const btn of buttons)btn.onclick=()=>{
  shade=paintTeams(btn.dataset.paint);paint()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   Array.from($('vanguard').children).forEach((hero,i)=>hero.animate([{translate:'0 0'},{translate:'0 -1.65cqw',offset:.43},{translate:'0 0'}],{duration:325,delay:i*52}))
  }
 }
 translate(lang)
 let done=false
 profile.onsubmit=e=>{
  e.preventDefault()
  if(done)return
  done=true
  username=cleanName(box.value)||defaultName
  teamColor=shade
  box.blur()
  $('welcome').hidden=true;root.classList.remove('intro')
  localize();render()
  fx(356,.19,764,'triangle',.085)
  onStart?.()
 }
}

// The valley is drawn in layers so the two distant castle flags can
// change in sync with the selectable heraldry.
function kingdom(){
 const place=(ref,x,y,s=1,flip=1)=>`<use href="#ce-${ref}" transform="translate(${x} ${y}) scale(${s*flip} ${s})"/>`
 const ridge=(x,y,scale,flip)=>`<g transform="translate(${x} ${y}) scale(${scale*flip} ${scale})">
   <path fill="#8cbd4e" d="M-30 -4Q15 -20 64 -7Q140 0 206 86H-30Z"/>
   <path fill="#57996d" d="M-8 6Q55 -2 97 21L161 75H-8Z"/>
   ${place('tower',65,-13,.58)}
   <path d="M0 0V-42H12V-34H21V-42H31V-34H40V-42H49V-34H58V-42H68V-8Z" stroke="#657691" fill="#fff2ce" stroke-width="2.8"/>
   <path d="M1 -26H66V-19H1Z" fill="#e1ab75"/>
   ${place('tower',23,0,1)}
   ${[[-10,35,.89],[44,28,.53],[96,45,.62],[115,66,.66],[3,63,1.08]].map(a=>place('bush',...a)).join('')}
 </g>`
 return `<svg viewBox="0 0 500 900" preserveAspectRatio="none">
 <defs>
  <linearGradient id="ce-sky" x2="0" y2="1"><stop stop-color="#2caefa"/><stop offset=".48" stop-color="#80e7ff"/><stop offset="1" stop-color="#fffecd"/></linearGradient>
  <linearGradient id="ce-meadow" x2="0" y2="1"><stop stop-color="#d4ed54"/><stop offset=".2" stop-color="#94d52b"/><stop offset=".73" stop-color="#54ab25"/><stop offset="1" stop-color="#227748"/></linearGradient>
  <linearGradient id="ce-sand" x2=".15" y2="1"><stop stop-color="#fff39a"/><stop offset=".28" stop-color="#ffce68"/><stop offset="1" stop-color="#b9652a"/></linearGradient>
  <radialGradient id="ce-halo"><stop stop-color="#fffef9"/><stop offset="1" stop-color="#fff49a" stop-opacity="0"/></radialGradient>
  <g id="ce-cloud">
   <path fill="#dcfaff" d="M0 60Q1 31 30 31Q47 -15 93 7Q103 11 112 32Q141 27 146 48Q175 49 187 64Z"/>
   <path fill="#fff" d="M6 51Q9 33 33 34Q47 -12 91 9Q101 12 108 36Q133 30 141 49Q104 38 73 52Q39 40 6 51Z"/>
  </g>
  <g id="ce-tower" stroke-linejoin="round" stroke="#63678b" stroke-width="3">
    <path d="M-18 0V-66H19L20 0Z" fill="#ffefc1"/>
    <path d="M3 -63H18L19 0H4Z" fill="#deac87" stroke="none"/>
    <path d="M-18 -46H-7M-17 -13H-10M4 -21H16M12 -43H17" stroke="#ce956c" stroke-width="4"/>
    <path fill="#4e5079" d="M-5 -31V-39A4 5 0 0 1 3 -39V-31Z"/>
    <path d="M0 -99V-134" stroke-width="3"/>
    <path d="M1 -132Q19 -137 39 -120L3 -115Z" fill="var(--ally-main)" stroke="var(--ally-lo)" stroke-width="2.4"/>
    <path fill="#fffcad" d="M-3 -135L0 -141 3 -135 0 -131Z" stroke="#b87023" stroke-width="1.8"/>
    <path fill="#ff8f4e" d="M-25 -62L0 -109 26 -62Z"/>
    <path fill="#cb4c40" stroke="none" d="M3 -100L22 -65H3Z"/>
    <path fill="#f9d88b" d="M-24 -63H25V-54L15 -50H-14L-24 -54Z"/>
  </g>
  <g id="ce-bush">
   <path fill="#277751" stroke="#317449" stroke-width="2" d="M-51 2Q-72 -17 -52 -33Q-56 -55 -31 -55Q-23 -88 8 -76Q30 -83 35 -56Q62 -54 53 -29Q75 -7 55 4Z"/>
   <path fill="#65b837" d="M-55 -17Q-64 -32 -44 -37Q-52 -56 -25 -50Q-22 -79 5 -71Q26 -79 29 -52Q55 -53 46 -30Q59 -23 54 -12Q38 -23 26 -11Q14 -28 -5 -10Q-18 -27 -36 -13Z"/>
   <path fill="#a3da29" d="M-46 -38Q-44 -53 -26 -48Q-19 -74 1 -69Q17 -74 23 -56Q12 -65 3 -57Q-13 -61 -21 -41Q-38 -47 -46 -38Z"/>
   <path stroke="#ade245" stroke-width="6" stroke-linecap="round" d="M13 -49L18 -46M-31 -32L-35 -28M-4 -36L-5 -34"/>
  </g>
  <g id="ce-blade" fill="#4c9f29"><path d="M0 0L-13 -15 2 -6 9 -22 10 -5 24 -10 15 0Z"/></g>
  <g id="ce-daisy" stroke="#f2ad36" stroke-width="1.1">
   ${Array.from({length:6},(_,i)=>`<ellipse cx="0" cy="-6" rx="4.3" ry="6.3" transform="rotate(${60*i})" fill="#fffadf"/>`).join('')}
   <circle r="5" fill="#ffca15"/>
  </g>
  <path id="ce-shine" d="M0 -15L3 -4 12 0 3 4 0 15 -3 4 -12 0 -3 -4Z" fill="#fffed6"/>
 </defs>
 <rect width="500" height="425" fill="url(#ce-sky)"/>
 <circle cx="250" cy="231" r="235" fill="url(#ce-halo)"/>
 <g opacity=".21" fill="#ffffc3">${Array.from({length:19},(_,i)=>`<path d="M250 288L222 -200H302Z" transform="rotate(${19*i} 250 288)"/>`).join('')}</g>
 ${place('cloud',-74,17,.89)}${place('cloud',580,65,1.05,-1)}
 ${place('cloud',-96,148,1.3)}${place('cloud',520,169,1.15,-1)}
 <path fill="#88cfe0" d="M0 340L119 223L167 273L214 210L286 279L358 207L500 339Z"/>
 <path fill="#f1ffff" d="M88 253L119 223L143 248L122 243L114 249ZM190 242L214 210L235 232L212 227L209 239ZM329 236L358 207L389 236L358 228L349 238Z"/>
 <path fill="#5bafb9" d="M0 340L139 253L175 276L276 239L316 272L410 239L500 315V400H0Z"/>
 <path fill="#66bf75" d="M0 289Q132 268 266 325Q409 266 500 281V400H0Z"/>
 ${ridge(0,319,.84,1)}${ridge(500,311,.76,-1)}
 <g fill="#54a147">${Array.from({length:20},(_,i)=>`<circle r="${18+i%3*3}" cx="${i*27}" cy="${369-Math.abs(10-i)*3-i%2*5}"/>`).join('')}</g>
 <path fill="url(#ce-meadow)" d="M0 376Q240 332 500 372V900H0Z"/>
 <path fill="#65af2f" d="M0 434Q95 410 179 422L334 407L500 420V498H0Z"/>
 <path fill="url(#ce-sand)" d="M0 388Q94 377 171 382Q259 366 315 383Q445 384 500 393V416L452 427 479 430 404 444 425 457 318 471 442 900H51L162 501 47 450 72 443 10 436 43 424 0 424Z"/>
 <path d="M15 401L94 400M177 425H237M48 413H63M422 409H475M386 433H404" stroke="#efa954" stroke-width="5" stroke-linecap="round"/>
 ${[[0,407,.86],[508,398,.79],[-28,502,.74],[522,535,.68],[512,746,.67],[-20,681,.76],[12,927,1.6],[451,926,.98],[526,907,1.7],[120,962,1.4]].map(a=>place('bush',...a)).join('')}
 ${Array.from({length:22},(_,i)=>place('blade',i%2?491-i%4*6:8+i%5*4,437+i*21,.58+((i*7)%5)*.11,i%2?-1:1)).join('')}
 ${[[19,395,.86],[37,405,.47],[491,392,.9],[476,429,.69],[9,528,.82],[486,592,.58],[22,762,.67],[50,870,1.1],[71,879,.6],[449,879,.87],[487,803,.82]].map(a=>place('daisy',...a)).join('')}
 <g class="twinkles">${[[55,35,.73],[432,18,.48],[457,55,.71],[111,178,.58],[355,209,.5],[146,273,.84],[335,274,.56],[57,171,.41]].map(a=>place('shine',...a)).join('')}</g>
 </svg>`
}
