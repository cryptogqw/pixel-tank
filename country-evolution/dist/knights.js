// All armour, weapons and controls are drawn in local coordinates.
const icons={
book:'<path fill="#d87935" d="M3 9L23 11 29 10 45 9V41L29 42Q24 47 19 42L3 41Z"/><path fill="#fff4b5" d="M5 6Q17 4 24 10Q32 4 43 6V37Q32 35 24 40Q15 35 5 37Z"/><path fill="none" d="M24 10V39M10 14L18 15M10 20L18 21M10 26L18 27"/><path fill="#ef5345" d="M29 5H37V24L33 20 29 24Z"/>',
cog:'<path fill="white" d="M20 3H28L30 9 35 11 40 9 45 16 41 21V27L45 32 40 39 34 37 30 39 28 45H20L18 39 12 37 7 39 3 32 7 27V21L3 16 7 9 13 11 18 9Z"/><circle fill="#56aee2" cx="24" cy="24" r="8"/>',
coin:'<circle cx="24" cy="24" r="21" fill="#e7900b"/><circle cx="23" cy="22" r="18.5" fill="#ffe641" stroke="#ffbb17"/><circle cx="23" cy="22" r="13" fill="#ffbd17" stroke="#df840b"/><path fill="#ffed66" stroke="#fff5a6" d="M23 12L26 19 33 20 28 25 29 32 23 28 16 32 17 25 12 20 20 19Z"/>',
swords:'<defs><g id="sw"><path d="M4 3L14 6 37 30 30 37 6 14Z" fill="#f9feff"/><path d="M4 3L34 34 30 37 6 14Z" fill="#8dcce2" stroke="none"/><path d="M31 36L36 31 46 41 41 46Z" fill="#ca742e"/><path d="M24 37L37 24 41 28 28 41Z" fill="#ffd641"/></g></defs><use href="#sw" transform="translate(48 0) scale(-1 1)"/><use href="#sw"/>',
heart:'<path d="M24 43C-12 19 9 -6 24 12C39 -6 60 19 24 43" fill="#fb5045"/><path d="M10 18Q11 12 16 13" stroke="white" stroke-width="4"/>',
sword:'<path d="M44 4L40 18 19 37 11 29 30 8Z" fill="#deffff"/><path d="M44 4L15 33 20 36 40 18Z" fill="#82c5d7" stroke="none"/><path d="M13 30L18 35 8 46 2 40Z" fill="#af5b2e"/><path d="M8 24L24 40" stroke="#895017" stroke-width="8"/><path d="M8 24L24 40" stroke="#ffcb21" stroke-width="5"/>',
back:'<path fill="#fff6da" d="M22 6L3 23 22 41V31Q37 31 44 41Q45 19 22 16Z"/>',
x:'<path stroke="#fff" stroke-width="8" d="M12 12L36 36M12 36L36 12"/>',
play:'<path fill="white" d="M12 7L41 24 12 41Z"/>',
pause:'<rect x="9" y="7" width="11" height="34" rx="2" fill="white"/><rect x="28" y="7" width="11" height="34" rx="2" fill="white"/>'
}
function glyph(k){return `<svg viewBox="0 0 48 48" class="ico" aria-hidden="true" stroke="#54291e" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${icons[k]}</svg>`}
const flag=c=>`<img alt="" src="flags/${c.iso}.png">`;
const styles=['剑士','角盔卫士','游侠','重甲骑士','武士','近卫军'];
const kits=[
['#289ff0','#07539d','#86efff'],['#15b7aa','#106271','#99f9da'],['#7251cc','#392f81','#cdaaff'],['#3978ca','#233964','#76cfff'],['#424090','#211c4f','#998ce7'],['#1573ce','#14307e','#80d7ff'],
['#f94234','#921a21','#ffab56'],['#ef7e22','#9b321a','#ffcd67'],['#cb2846','#751835','#ff8074'],['#ae3b3c','#62212f','#ff7f57'],['#89293e','#4c1025','#f8574b'],['#e84229','#86122b','#ff9352']
];
// The metal and cloth layers use the same upper-left light source on each kit.
function defs(){
 const shades={
  gold:['fffde3','ffe886','ffbd2e','e88314','ad4518'],
  steel:['ffffff','dcfaff','97c6e0','6884ac','354065'],
  iron:['9caccd','6f85ac','46547c','333961','171e37'],
  skin:['ffebc2','ffdda0','ffcd84','faab66','ce6b43'],
  bronze:['ffeca2','e69f53','96512b','642c24','3e1c22'],
  hide:['a15c39','794831','4e2d2c','321f28'],
  silk:['ffffff90','ffffff00','2f08403d','19093895']
 }
 const gradients=Object.entries(shades).map(([id,stops])=>`<linearGradient id="${id}" x1=".38" y1="0" x2=".68" y2="1">${stops.map((c,i)=>`<stop offset="${i/(stops.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`).join('')
 document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${gradients}
 <radialGradient id="cast"><stop stop-color="#32172a" stop-opacity=".65"/><stop offset=".57" stop-color="#502134" stop-opacity=".42"/><stop offset="1" stop-color="#642a24" stop-opacity="0"/></radialGradient>
 <linearGradient id="rimBlue" x2=".18" y2="1"><stop stop-color="var(--ally-hi,#21baff)"/><stop offset=".42" stop-color="var(--ally-main,#007dff)"/><stop offset="1" stop-color="var(--ally-mid,#004cf5)"/></linearGradient>
 <linearGradient id="rimRed" x2=".18" y2="1"><stop stop-color="var(--rival-hi,#ff6045)"/><stop offset=".42" stop-color="var(--rival-main,#ff2117)"/><stop offset="1" stop-color="var(--rival-mid,#e90024)"/></linearGradient>
 </defs></svg>`)
}
// Keep the hoist tied to the pole, including square and double-pennant flags.
// All outlines sit behind the original flag artwork.
function standard(iso,red){
 const x=({VA:19,CH:19,BE:15,NE:15,MC:13,CD:11,DK:11,GA:11,PG:11,SM:11,NP:23})[iso]||5
 const star=iso==='MOON'||iso==='EARTH'
 const line=star?'<circle cx="68" cy="64" r="60"/>':iso==='NP'?'<path d="M23 24C57 23 83 66 112 61Q94 78 57 62Q88 97 108 105C88 117 57 94 23 111Z"/>':
 `<path transform="translate(68 64) scale(${(68-x)/63} ${iso==='QA'?.81:1}) translate(-68 -64)" d="M5 25C44 3 92 38 131 17V103C92 124 43 89 5 111Z"/>`
 return `<g class="standard">
 <path stroke-width="8" d="M12 10L19 135"/><path stroke="url(#bronze)" stroke-width="4" d="M12 10L19 135"/><path stroke="#ffcf6a" stroke-width="1.7" d="M11 10L17.5 131"/>
 <path fill="url(#gold)" stroke-width="2" d="M7 9L12 0 17 9 12 15ZM9 34L18 34 18 39 10 40ZM15 129H23L22 136 18 138 15 135Z"/>
 <g transform="${star?'translate(17 0) scale(.34)':`translate(${19-x*.43} -2.7) scale(.43 .397)`}">
 <g class="banner"><g fill="#fff" stroke="${red?'var(--rival-lo,#740d21)':'var(--ally-lo,#072873)'}" stroke-width="32">${line}</g>
 <g fill="#fff" stroke="url(#rim${red?'Red':'Blue'})" stroke-width="26">${line}</g>
 <g fill="#fff" stroke="#ffffef" stroke-width="6">${line}</g>
 <image width="136" height="128" href="flags/${iso}.png"/></g></g></g>`
}
const studs=(...points)=>points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.85" fill="#fff2a6" stroke="#6d3d32" stroke-width="1"/>`).join('')
const inset=`<path fill="url(#gold)" stroke-width="2.1" d="M52 69L60 60 68 69 60 78Z"/><path fill="var(--a)" stroke="var(--b)" stroke-width="1.5" d="M56 69L60 64 64 69 60 74Z"/><path stroke="#fff" stroke-width="1.7" d="M58 69L60 66"/>`
const helmets=[
 // Scout
 `<path fill="url(#steel)" d="M27 81Q23 52 52 48Q82 45 87 72L92 78 87 81 79 77 50 78 46 96 32 98Z"/>
 <path fill="#304478" opacity=".48" stroke="none" d="M69 52Q81 55 86 72L67 71ZM28 76L39 74 34 96Z"/>
 <path d="M33 68Q34 58 47 54M40 65L43 61" stroke="#fff" stroke-width="3"/>
 <path fill="url(#gold)" stroke-width="2.5" d="M45 50L55 39 65 49 62 52Z"/>
 <path fill="url(#steel)" stroke-width="2" d="M51 50L61 49Q67 55 67 72L56 70Q56 53 51 50Z"/>
 <path fill="var(--a)" d="M25 71Q55 63 87 70L90 78Q54 73 26 82Z"/>
 <path stroke="var(--c)" stroke-width="2" d="M28 73Q44 69 55 70"/>
 ${studs([35,75],[47,73],[74,72])}
 <path fill="url(#iron)" stroke-width="2.4" d="M28 82L43 79 46 93 39 100 30 96Z"/><path stroke="#a6dfff" stroke-width="2" d="M33 85L39 84 40 91"/>`,
 // Horned sentinel
 `<path fill="url(#iron)" d="M24 79Q23 50 53 48Q83 46 86 74L87 79 44 78 43 94 35 99 25 95Z"/>
 <path stroke="#cae8ff" stroke-width="3" d="M37 60L45 55M31 85L32 91"/>
 <path fill="#fff2bd" d="M38 62Q21 57 22 43Q5 61 28 78ZM74 60Q90 57 92 41Q107 64 84 75Z"/>
 <path stroke="none" fill="#dc9b51" d="M17 54Q17 63 33 66L29 74Q15 66 17 54ZM96 51Q99 62 85 72L79 65Q92 62 96 51Z"/>
 <path fill="url(#gold)" stroke-width="2.4" d="M22 74L33 58 41 61 31 78ZM71 59L80 56 90 71 82 75ZM51 49L62 48Q68 55 67 74H55Q57 57 51 49Z"/>
 <path fill="var(--a)" d="M23 71Q56 65 86 71V79Q53 74 23 82Z"/>
 ${studs([33,76],[43,74],[77,73])}<g transform="translate(0 3)">${inset}</g>`,
 // Ranger
 `<path fill="var(--b)" d="M29 99Q10 68 37 52L74 42 70 49Q90 56 88 76Q59 64 45 83L51 98Z"/>
 <path fill="var(--a)" stroke="none" d="M26 88Q18 60 67 46L60 53Q77 54 84 70Q47 53 26 88Z"/>
 <path stroke="var(--c)" stroke-width="3.4" d="M29 72Q32 61 47 55L42 61"/>
 <path fill="none" stroke="#ffc95b" stroke-width="2.1" d="M36 90Q39 56 84 72"/>
 <path fill="var(--a)" d="M36 85Q59 94 83 87L79 101 60 109 35 104Z"/>
 <path d="M38 91L64 101 77 99 60 107 39 102Z" fill="var(--b)" stroke="none"/>
 <path stroke="var(--c)" stroke-width="2.3" d="M47 91Q63 96 73 93"/>${inset}`,
 // Plate knight
 `<path fill="var(--a)" d="M47 56Q38 45 21 57Q28 30 55 40L66 47 57 55Z"/>
 <path fill="var(--b)" stroke="none" d="M26 52Q38 38 60 48L49 55Q43 45 26 52Z"/><path d="M32 45Q40 39 50 42" stroke="var(--c)" stroke-width="2.5"/>
 <path fill="url(#steel)" d="M24 73Q26 48 55 49Q90 49 87 78L80 99 60 106 32 98Z"/>
 <path fill="url(#iron)" d="M34 71L89 69 84 85 39 89Z"/>
 <path stroke="#91fffc" stroke-width="4" d="M51 76L62 80M73 79L81 75"/>
 <path d="M41 86L67 83 86 85 80 99 61 107 39 100Z" fill="url(#steel)"/>
 <path fill="#334e81" opacity=".55" stroke="none" d="M68 85L85 86 78 98 62 105Z"/>
 <path d="M48 89L64 86M37 61L48 56" stroke="#fff"/>
 <path stroke-width="2.9" d="M54 92V98M62 91V100M70 90V98M77 91V95"/>
 <path fill="url(#gold)" d="M32 68L87 64 91 70 32 75Z"/>
 <circle cx="34" cy="73" r="7" fill="url(#steel)"/><circle cx="34" cy="73" r="2.7" fill="#263b67" stroke="none"/>${studs([33,85],[34,93],[76,68])}`,
 // Samurai
 `<path fill="var(--b)" d="M28 73Q30 49 57 48Q83 48 86 74L45 79 48 99 16 97 24 86 18 84Z"/>
 <path d="M24 87L42 88M27 80L41 81M23 93L43 94" stroke="var(--c)" stroke-width="2.7"/>
 <path fill="var(--a)" d="M28 72Q54 63 94 71L89 78 32 80Z"/>
 <path stroke="#ffeb9b" stroke-width="1.9" d="M36 74L86 73"/>
 <path fill="url(#gold)" d="M31 40Q59 78 88 37Q85 64 60 73Q31 65 31 40Z"/>
 <path d="M38 51Q48 61 58 62L57 67Q47 64 38 51Z" stroke="none" fill="#fff7ac"/>
 ${inset}${studs([30,85],[39,86],[29,91],[39,92])}`,
 // Royal guard
 `<path fill="var(--a)" d="M20 60Q32 31 77 40L72 56Q50 51 35 66Z"/>
 <path stroke="var(--b)" d="M31 47L37 56M42 42L45 53M53 40L54 51M66 40L64 49"/>
 <path stroke="var(--c)" fill="none" stroke-width="2.7" d="M34 47Q47 39 71 43"/>
 <path fill="url(#gold)" d="M24 81Q24 49 56 50Q88 50 86 75L78 76 80 98 73 101 72 78 49 78 51 101 28 98Z"/>
 <path fill="url(#bronze)" stroke-width="2" d="M31 77L42 76 45 95 33 93Z"/>
 <path stroke="#fffcca" stroke-width="3.4" d="M36 61L45 56"/>
 <path fill="var(--a)" d="M26 67Q53 59 86 67L88 74Q54 69 25 76Z"/>
 <path fill="url(#gold)" stroke-width="2" d="M56 52H64L68 85 58 78Z"/>${studs([36,70],[47,69],[77,69],[37,84])}`
]
const arms=[
 `<path fill="url(#steel)" d="M84 100L93 62 104 47 108 67 95 103Z"/>
 <path d="M90 99L103 54 105 66 95 99Z" fill="#fff" stroke="none"/>
 <path d="M89 96L98 66" stroke="#3773ad" stroke-width="2"/>
 <path fill="url(#gold)" d="M77 92L89 97 104 96 106 104 91 103 76 101Z"/>`,
 `<path fill="url(#bronze)" d="M83 123L96 54 101 55 91 123Z"/>
 <path fill="url(#iron)" d="M79 59L100 63 113 55Q127 73 107 89L99 76 76 72Z"/>
 <path fill="url(#steel)" stroke-width="2.4" d="M108 60Q116 70 103 83L108 89Q126 73 113 55Z"/>
 <path stroke="#fff" stroke-width="2.4" d="M113 63Q115 71 110 77"/>
 <path fill="url(#gold)" stroke-width="2.2" d="M91 57L101 59 98 79 88 77ZM84 93L95 95 94 102 83 100Z"/>${studs([95,67])}`,
 `<path fill="url(#steel)" d="M82 100Q100 91 110 52Q119 94 92 109Z"/>
 <path d="M110 67Q110 89 93 102" stroke="#edfeff" stroke-width="3.5" fill="none"/>
 <path fill="url(#gold)" d="M79 93L101 106 98 113 76 100Z"/>`,
 `<path fill="url(#steel)" d="M80 99L90 63 103 47 109 68 96 103Z"/>
 <path stroke="none" d="M103 55L105 69 95 98 88 97Z" fill="#fff"/>
 <path stroke="#4280ac" stroke-width="2.2" d="M88 93L99 63"/>
 <path fill="url(#gold)" d="M73 92L87 94 93 89 99 97 108 98 110 108 71 101Z"/>`,
 `<path fill="url(#steel)" d="M83 102Q101 71 101 45Q114 60 93 105Z"/>
 <path stroke="#fff" stroke-width="2.6" d="M103 60Q102 76 93 98"/>
 <path fill="url(#gold)" d="M78 93L104 101 102 107 77 100Z"/>`,
 `<path fill="url(#bronze)" d="M81 132L96 67 102 68 88 132Z"/>
 <path fill="url(#steel)" d="M89 66L105 38 110 69 98 78Z"/>
 <path d="M104 47L105 67 99 75Z" stroke="#fff" stroke-width="2" fill="#fff"/>
 <path fill="var(--a)" d="M94 75L105 77 114 91 96 84Z"/>
 <path fill="url(#gold)" stroke-width="2" d="M92 71L104 74 103 81 91 78ZM87 93L99 95 97 102 86 100Z"/>`
]
function face(k){
 if(k===3)return ''
 const eyes=k===2||k===4?'M51 78L61 83M72 82L80 78':'M51 80L61 83M72 82L79 79'
 return `<path fill="url(#skin)" d="M35 73Q51 50 80 68Q91 102 63 103Q32 102 35 73Z"/>
 <path fill="#9b3e30" opacity=".36" stroke="none" d="M37 71L80 70 82 81Q57 73 51 82Q48 94 62 101L43 95Z"/>
 <path stroke="#f38f55" stroke-width="3" d="M50 92L55 93M77 92H79"/>
 <path d="${eyes}" stroke-width="4.5" fill="none"/>
 <g fill="#221323" stroke="none"><ellipse cx="58" cy="86" rx="3.4" ry="5.2"/><ellipse cx="75" cy="85" rx="3.2" ry="5"/></g>
 <path d="M57 84V85M74 83V84" stroke="white" stroke-width="1.8"/>
 <path stroke-width="2.5" d="M62 96Q66 94 70 95" fill="none"/>`
}
function glove(x,y){
 return `<g transform="translate(${x} ${y})">
 <path d="M-10 -1Q-10 -10 -2 -10L5 -9Q10 -8 10 -2V4L6 9H-4Q-11 8 -10 -1Z" fill="url(#steel)"/>
 <path d="M-8 0L4 -1M-7 5H3M4 -7L3 -3" stroke-width="2" stroke="#38456b"/>
 <path d="M-6 -4L-1 -6" stroke="#fff" stroke-width="2.8"/></g>`
}
function armour(k){
 const plated=k===3||k===5
 return `<path fill="var(--b)" d="M40 90L73 104 58 130 31 134 6 125Q22 121 27 96Z"/>
 <path fill="var(--a)" d="M35 98Q30 116 13 124L23 127Z" stroke="none"/>
 <path d="M13 124L30 130 39 128" stroke="url(#gold)" stroke-width="2.5" fill="none"/>
 <g class="foot"><path fill="url(#hide)" d="M29 118H50V136H21Q17 129 29 125Z"/>
 <path d="M24 132H47M31 124L44 125" stroke="#b97647" stroke-width="2.3"/></g>
 <g class="foot right"><path fill="url(#hide)" d="M59 118H76V124Q89 125 85 136H57Z"/>
 <path d="M61 132H82M66 124L74 124" stroke="#b97647" stroke-width="2.3"/></g>
 <path fill="var(--b)" d="M34 90H74L83 126 60 129 55 123 51 129 26 126Z"/>
 <path fill="var(--a)" stroke-width="2" d="M37 115H74L78 124 60 126 54 121 48 126 34 124Z"/>
 <path d="M40 117L39 124M48 118L47 126M63 117L65 125M70 117L72 124" stroke="var(--b)" stroke-width="2.3"/>
 <path fill="${plated?'url(#steel)':'var(--a)'}" d="M34 91L76 93 74 111 55 118 34 110Z"/>
 <path fill="url(#silk)" stroke="none" d="M34 91L76 93 74 111 55 118 34 110Z"/>
 <path fill="#240936" opacity=".52" stroke="none" d="M34 92L77 95 75 105Q57 113 34 103Z"/>
 <path fill="none" stroke="${plated?'#fff7c4':'var(--c)'}" stroke-width="2.7" d="M40 104L55 110 70 105"/>
 <path fill="url(#hide)" stroke-width="2.1" d="M32 111Q54 116 77 111V119Q55 123 30 119Z"/>
 <rect fill="url(#gold)" stroke-width="2" x="49" y="111" width="15" height="12" rx="2"/>
 <path fill="var(--b)" stroke="none" d="M53 115H60V119H53Z"/>
 <path fill="url(#steel)" d="M21 106Q24 89 41 95L45 105 35 110ZM71 104L74 95Q85 91 89 106L80 109Z"/>
 <path fill="var(--a)" stroke-width="2" d="M24 104L43 102 42 109 29 112Z"/>
 <path stroke="#fff" stroke-width="2.4" d="M29 99L35 97"/>${studs([36,106],[80,102])}`
}
function knight(c,k,red=false){
 const [a,b,d]=kits[k+(red?6:0)]
 const side=red?'rival':'ally'
 return `<svg class="man" viewBox="0 0 120 150" style="--a:var(--${side}-main,${a});--b:var(--${side}-lo,${b});--c:var(--${side}-hi,${d})" aria-hidden="true">
 <g class="cast">
 <ellipse cx="64" cy="137" rx="59" ry="13.5" fill="url(#cast)"/>
 <path d="M16 135Q38 126 74 129L112 135Q111 143 75 143L42 141Z" fill="#421b2b" opacity=".22"/>
 <ellipse cx="52" cy="136" rx="39" ry="5.4" fill="url(#cast)"/></g>
 <g stroke="#21172c" stroke-width="3.45" stroke-linejoin="round" stroke-linecap="round">
 <g class="body">
 ${armour(k)}${face(k)}${helmets[k]}
 ${standard(c.iso,red)}${glove(19,107)}
 <g class="arm">
 <path fill="url(#hide)" d="M77 120L89 95 97 99 85 125Z"/>
 <path d="M75 122L84 126 87 120 79 116Z" fill="url(#gold)" stroke-width="2.5"/>
 ${arms[k]}
 ${k===5||k===1?'':'<circle cx="91" cy="100" r="4.6" fill="var(--c)" stroke-width="2.3"/>'}
 ${glove(87,109)}
 </g></g></g></svg>`
}

// The two guardians use the same armor rig as the flag bearers. Their
// spherical helmets and moving weapons have separate silhouettes.
function bossKnight(c){
 const earth=c.iso==='EARTH'
 const enamel=earth?'#41ffdb':'#ebc7ff',trim=earth?'gold':'steel'
 const weapon=earth?`<path fill="url(#gold)" d="M91 91L99 54 94 45 97 27 104 41 103 48 109 51 114 30 111 25 122 7 125 28 120 33 115 52 123 52 126 46 136 35 131 55 111 62 103 94Z"/>
 <path stroke="#ffffb2" stroke-width="2.6" d="M101 84L109 56 119 20"/>
 <path fill="#12efd7" d="M101 54L112 46 119 57 108 65Z"/>`:
 `<path fill="url(#gold)" d="M83 118L105 45 113 48 94 122Z"/>
 <path fill="url(#steel)" d="M117 14Q92 20 96 48Q99 72 133 69Q116 61 112 49Q105 32 117 14Z"/>
 <path fill="#d8b5ff" d="M126 32L132 42 124 53 117 42Z"/>`
 return `<svg class="man sovereign" viewBox="-14 -2 158 150" style="--a:var(--rival-main);--b:var(--rival-lo);--c:${enamel}" aria-hidden="true">
 <ellipse cx="55" cy="137" rx="76" ry="10" fill="url(#cast)"/>
 <g stroke="#191531" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
 <g class="body">
 <path fill="var(--b)" d="M34 72Q10 105 -8 126L16 125 14 132Q57 124 80 132L107 126Q82 104 79 76Z"/>
 <path fill="var(--a)" d="M21 69L2 49Q-12 83 24 97L42 85ZM84 74L103 55Q109 82 86 95L70 84Z"/>
 <path d="M4 63L22 87M94 74L88 86" stroke="${enamel}"/>
 ${armour(5)}
 <circle cx="55" cy="60" r="40" fill="url(#${trim})"/>
 <circle cx="55" cy="60" r="36" fill="#151132"/>
 <image href="flags/${c.iso}.png" x="16" y="21" width="78" height="78"/>
 <path fill="#211737" d="M23 51L54 62 87 51 81 73 56 80 29 74Z"/>
 <path d="M31 60L48 67L35 69ZM79 60L62 67L76 69Z" stroke="${enamel}" fill="white" stroke-width="2.6"/>
 <path d="M34 49Q39 39 48 38" stroke="#fff" fill="none" stroke-width="2.8" opacity=".76"/>
 <path fill="url(#${trim})" d="M27 79L50 86 56 80 63 86 84 77 71 99 56 107 37 98Z"/>
 <path fill="var(--a)" d="M46 94L56 85 65 94 56 103Z"/>
 ${earth?`<path fill="url(#gold)" d="M19 15L42 25 55 3 69 25 91 15 83 38Q54 29 26 38Z"/>
 <path fill="#10fde6" d="M47 24L55 13 64 24 55 34Z"/>
 <circle cx="19" cy="14" r="4" fill="#fff386"/><circle cx="92" cy="14" r="4" fill="#fff386"/>`:
 `<path fill="url(#steel)" d="M17 11Q15 31 45 31L55 16 65 31Q94 31 94 11Q105 46 68 44L55 49 43 44Q6 46 17 11Z"/>
 <path fill="#aa75ff" d="M47 34L55 23 64 34 55 45Z"/>`}
 ${glove(21,104)}
 <g class="arm">${weapon}${glove(94,99)}</g></g></g>
 </svg>`
}
