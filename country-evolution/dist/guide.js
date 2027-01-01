'use strict'
let lang='en'
const L=(cn,en)=>lang==='en'?en:cn
const nm=n=>L(countries[n].name,englishNames[countries[n].iso])
const fmt=n=>n.toLocaleString(lang==='en'?'en-US':'zh-CN',{maximumFractionDigits:2})
const rules=[
 ['谁先出战？','Who fights first?','每队最多同时出战 5 人。开战时从前排往后选，不看攻击力，也不抽签。前排只有 3 人，就从下一排补 2 人。想让谁先上，就把他放在最靠近对手的一排。','Up to 5 soldiers per side fight at once. The front row goes first. Attack power and luck don’t decide who starts. If 3 are in front, 2 join from the next row. Put your first 5 closest to the enemy.'],
 ['后排怎么补位？','How do reserves join?','排好 10 人，5 人先打，5 人待命。有人倒下时，双方按当时的站位重新选人，后排自动补位。胜利后，所有幸存旗手都能过关，包括一直待命的旗手。','With 10 on the grid, 5 fight and 5 wait. When someone falls, both teams regroup by current position. Reserves step in automatically. After a win, all survivors move on, even those who waited.'],
 ['初始积分','Starting points','新游戏有 200 分，足够招募两次。右上角显示剩余积分。','Start with 200 points, enough for two recruits. Check your balance at the top right.'],
 ['看旗边分队','Team colors','我方旗边和盔甲用你选的颜色，对手用另一种颜色。国旗图案代表国家。点「玩家设置」可以改名、换色。','Your flag borders and armor wear your team color. Rivals have a contrasting color. Each flag shows a country. Use Player settings to change your name or color.'],
 ['最后的国家','The last countries','第 42 至 45 战，面积最大的 21 个国家都会出场。击败俄罗斯所在的最后一队，挑战两位首领。','Meet all 21 largest countries in Battles 42–45. Defeat the final squad with Russia to reach the bosses.'],
 ['月球和地球','Moon and Earth','第 46 战挑战月球小首领，第 47 战挑战地球大首领。首领战中我方造成 3 倍伤害。两战之间可招募。击败地球即通关，再从第 1 战开始。','Face the Moon mini-boss in Battle 46 and the Earth final boss in Battle 47. Your squad deals triple damage. Recruit between battles. Beat Earth to complete the game and start again.'],
 ['回到主屏幕','Main menu','在设置里点「回到主屏幕」并确认，会结束当前战役。再次出发时从第 1 战开始，保留图鉴收藏和玩家设置。','Choose Main menu and confirm to end this campaign and return to the title screen. Play starts at Battle 1. Your atlas collection and player settings stay.'],
 ['寻找宝箱','Find the treasure','每战有一个宝箱。布阵或交战时找找场边，点开可能得到 25、50、100 分，或一名本战招募范围内的随机旗手。','Look along the edge of the field before or during battle. Each battle has one chest. Open it for 25, 50 or 100 points, or a random soldier from this battle’s recruitment range.'],
 ['宝箱旗手','Treasure recruits','布阵时开出的旗手免费上阵。阵地已满或正在交战时，旗手会去图鉴的候补席。战后可手动调入。','Chest recruits join for free. If you are fighting or the field is full, they wait on the Atlas bench until you deploy them.'],
 ['看准时机招募','Time your stop','十面随机国旗会自动旋转。看准顶部指针，按招募或中央停键，花 100 分得到指针下的旗手。按停后不能撤销或重选。只看免费。招下一名须回到阵地，另花 100 分。','Ten random flags spin automatically. Press Recruit or STOP to take the flag at the top pointer for 100 points. Each stop is final. Watching is free. To recruit another soldier, return to the field and spend another 100 points.'],
 ['从小国启程','Start small','第一战从最小的二十一个国家抽取。每过一关，范围向后移动四位，直到最大的二十一个国家。','Start with the smallest twenty-one countries. The range shifts up four places after each win until it reaches the largest twenty-one.'],
 ['越来越强的对手','Stronger rivals','对手每关只匹配一次。每次获胜，下一关的敌方总战力都会增加。对手出场后，合并、招募、换位或撤回都不会改变他们的阵容。','Rival power rises with every win. Once you see the rival squad, it stays fixed for that battle, even if you merge, recruit, move or retreat.'],
 ['寻找合并搭档','Find partners','点我方旗手，查看能合并的队友、转盘上的目标和所有可能的搭档。点一行预览面积，再点合并。需要招募时，可在转盘上标记目标。拖到空格可以移动旗手。','Tap one of your soldiers to see matches in your squad, on the wheel or across all countries. Pick a row to preview the areas, then tap Merge. You can mark a target on the wheel. Drag to an empty square to move.'],
 ['面积相加','Add the areas','两面旗可以相同，也可以不同。把两名我方旗手拖到一起，先看两国面积的和，再找面积最接近的国家。','Two flags may be the same or different. Drag one of your soldiers onto another. Add their areas and find the closest country by area.'],
 ['差多少能合并？','How close is close?','相差不能超过总和的百分之五，新国家还要比原来两个都大。否则不能合并，两人都保留。','The difference must be at most five percent of the sum. The new country must be larger than both. Otherwise both soldiers stay.'],
 ['确认或换位','Merge or swap','拖到队友身上就会试合，成功后可以撤销。红叉表示失败，可以只换位置。合并免费。十五格满了，先合并，或把一名旗手送到候补席。','Drag to merge for free. You can undo a merge. A red cross means no match. You can still swap places. If all fifteen squares are full, merge or move a soldier to the bench.'],
 ['谁的攻击更强？','Attack power','旗手的国家面积越大，每次攻击伤害越高。旗旁数字是攻击力，血条表示剩余生命。首领战中，我方旗手的攻击伤害变为 3 倍。','Larger countries hit harder. The number by each flag is attack power. The bar shows remaining health. Your soldiers deal triple damage in boss battles.'],
 ['开战和撤回','Battle controls','点开战自动交锋。可以暂停或加速。胜负揭晓前可撤回，重新布阵，不得积分。','Tap Battle to fight automatically. Pause or speed up anytime. Retreat before the final hit to restore your formation without a battle reward.'],
 ['带着幸存者过关','Take survivors forward','打倒全部对手后，获得 150 积分。只有幸存旗手能满血进入下一关。阵亡旗手不会回来，空位可用转盘或候补补充。','Defeat all rivals to earn 150 points. Only survivors go on to the next battle, at full health. Fill empty slots from the wheel or bench.'],
 ['战役失败','Campaign failed','上阵旗手全部阵亡，战役就结束。从第 1 战重新开始，有 5 名初始旗手和 200 分。候补席和胜利累计面积清零，保留图鉴收藏和玩家设置。','If no soldier on the field survives, restart at Battle 1 with five original soldiers and 200 points. Your bench and area from wins reset. Your atlas collection and settings stay.'],
 ['图鉴和候补席','Atlas and bench','点左上角的书看图鉴和候补席。候补不参战，有空位就能回来。进度保存在这个浏览器。','Tap the book for your atlas and bench. Benched soldiers sit out until you bring them back to an empty slot. Progress saves in this browser.'],
 ['特别旗手','Special soldiers','累计胜利面积达到月球或地球表面积时，可在候补席找到对应的特别旗手。他们能参战，不能合并。获得特别旗手不会跳过首领战。','Accumulate the surface area of the Moon or Earth from victories to earn a special soldier on the bench. They can fight but cannot merge. You still need to beat both bosses.']

]
const ruleIcon=()=>'<svg viewBox="0 0 36 36" class="ico" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="#fff8d5" stroke="#10603f" stroke-width="2"/><path d="M12 13C12 5 26 6 24 14C23 18 18 17 18 21M18 26v.1" stroke="#136949" stroke-linecap="round" stroke-width="4" fill="none"/></svg>'
const soundIcon=isMusic=>isMusic?'<svg class="ico" aria-hidden="true" viewBox="0 0 28 28" fill="currentColor"><path d="M9 6L25 3V20A4.8 4.1 0 1 1 22 16V9L12 11V22A4.8 4.1 0 1 1 9 18Z"/></svg>':'<svg class="ico" aria-hidden="true" viewBox="0 0 28 28"><path fill="currentColor" d="M2 10H7L14 4V24L7 18H2Z"/><path d="M18 10Q22 14 18 18M21 6Q29 14 21 22" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.6"/></svg>'
function localize(){
 document.documentElement.lang=L('zh-CN','en')
 document.title='Country Evolution'
 $('book').setAttribute('aria-label',L('图鉴和候补','Atlas and bench'))
 $('options').setAttribute('aria-label',L('设置和玩法','Settings and rules'))
}
function setLang(to){
 lang=to;localize();save()
 if(!fighting)render()
 else{displayBar();totals();controls()}
}
function options(){
 card(L('规则和设置','Rules & settings'),`<div class="pref">
 <button id="switch" class="sky">${L('English','中文')}</button>
 <button id="music"></button><button id="sound"></button></div>
 <div class="menuRow">
 <button class="gold" id="toMenu"><svg class="ico" viewBox="0 0 28 28" aria-hidden="true"><path d="M1 13L14 2L27 13L24 16L22 14V25H16V18H12V25H6V14L4 16Z" fill="#fffde6" stroke="#773413" stroke-width="1.5" stroke-linejoin="round"/></svg>${L('回到主屏幕','Main menu')}</button>
 ${fighting?'':`<button id="editPlayer" class="violet">${L('玩家设置','Player settings')}</button>`}</div>
 <div class="ruleLead"><b>${L('玩法说明','How to play')}</b></div>
 <div class="lessons">${rules.map(([cn,en,body,enBody])=>`<div class="lesson"><b>${L(cn,en)}</b><span>${L(body,enBody)}</span></div>`).join('')}</div>
 <div class="sampleRow"><button class="sky" id="demoGood">${L('看成功演示','Watch a merge')}</button><button class="gold" id="demoBad">${L('看失败演示','Watch a miss')}</button></div>
 <div class="credit">${L('轮廓资料','Maps')} · Natural Earth · ©swisstopo · <a href="https://www.geoboundaries.org/" rel="noopener" target="_blank">geoBoundaries</a> · <a href="map-credits.txt" target="_blank" rel="noopener">${L('来源','Credits')}</a></div>
 <button class="green wide" id="ok">${L('回到战场','Back to the field')}</button>`)
 function labels(){
  for(const [id,on,label] of [['music',musicOn,L('音乐','Music')],['sound',!quiet,L('音效','FX')]]){
    const el=$(id);el.className=on?'green':'gold';el.setAttribute('aria-pressed',String(on))
    el.innerHTML=soundIcon(id==='music')+label+' '+(on?L('开','on'):L('关','off'))
  }
 }
 labels()
 $('toMenu').onclick=confirmMenu
 if(!fighting)$('editPlayer').onclick=()=>{close();openWelcome()}
 $('switch').onclick=()=>{setLang(L('en','zh'));options()}
 $('music').onclick=()=>{musicOn=!musicOn;labels();save();soundscape.update()}
 $('sound').onclick=()=>{quiet=!quiet;labels();save();soundscape.update();fx(540,.15,1020,'triangle',.1)}
 $('demoGood').onclick=()=>fusion(unit(idx('LI'),-1),unit(idx('BB'),-1),true)
 $('demoBad').onclick=()=>fusion(unit(idx('NR'),-1),unit(idx('TV'),-1),true)
 if(fighting)sheet.querySelector('.sampleRow').hidden=true
 $('ok').onclick=close
}

function confirmMenu(){
 card(L('回到主屏幕？','Return to main menu?'),`<div class="homeConfirm">
 <b>${modeCaption()}</b>
 <p>${L('结束当前战役？再玩会从第 1 战开始，带上 5 名初始旗手和 200 积分。','End this campaign? Your next game starts at Battle 1 with five soldiers and 200 points.')}</p>
 <div class="line">${L('保留名字、队色、语言、声音设置和图鉴收藏。','Your name, team color, language, sound settings and atlas collection stay.')}</div>
 <div class="acts"><button class="sky" id="stayHere">${L('取消','Cancel')}</button><button class="red" id="resetHome">${L('回到主屏幕','Main menu')}</button></div></div>`,options)
 $('stayHere').onclick=options
 $('resetHome').onclick=()=>goHome(true)
 $('stayHere').focus({preventScroll:true})
}
