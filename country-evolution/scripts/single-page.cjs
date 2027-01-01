'use strict'
// Build a self-contained version of the arena from the same scripts as the site.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict')
const out=process.argv[2]
if(!out||!out.endsWith('.html'))throw Error('Usage: node scripts/single-page.cjs /path/to/Country_Evolution.html')
const dir=path.join(__dirname,'..','dist')
const read=(file,encoding='utf8')=>fs.readFileSync(path.join(dir,file),encoding)
const png=file=>'data:image/png;base64,'+read(file,'base64')
const {countries}=require('../dist/atlas.js')
const images=Object.fromEntries(countries.map(({iso})=>[iso,png('flags/'+iso+'.png')]))
assert.equal(Object.keys(images).length,197)
const sound=Object.fromEntries(['parade.mp3','clash.wav','knock.wav'].map(f=>[f,read('audio/'+f,'base64')]))
const credits=(read('map-credits.txt')+'\n\nNoto Color Emoji\n'+read('flags/LICENSE.txt'))
 .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const assets='const flagData='+JSON.stringify(images)+',soundData='+JSON.stringify(sound)+',creditText='+JSON.stringify(credits)+';'
// A 2.5 MB data URI exceeds the custom-property expansion limit in some
// browsers. Use a single, literal background-image rule for both surfaces.
const css=read('arena.css').replaceAll('url(meadow.png)','none')+
 '\n#stage,body:before{background-image:url("'+png('meadow.png')+'")}body:before{opacity:.68}'+
 '\n.creditsOffline{white-space:pre-wrap;overflow-wrap:anywhere;max-height:53cqw;overflow:auto;text-align:left;font-size:3.6cqw;font-family:inherit;background:#fff6cd;padding:2cqw;user-select:text}'
function inline(file){
 let src=read(file)
 src=src.replace(/flags\/\$\{([^}]+)\}\.png/g,(_,expression)=>'${flagData['+expression+']}')
 src=src.replace(/<a href="map-credits.txt"[^>]*>(.*?)<\/a>/g,
  (_,caption)=>'<details><summary>'+caption+'</summary><pre class="creditsOffline">${creditText}</pre></details>')
 src=src.replace(/<a href="https:\/\/www.geoboundaries.org\/"[^>]*>geoBoundaries<\/a>/g,'geoBoundaries')
 if(file==='sound.js'){
   src=src.replace(/const r=await fetch[^]*?await ctx\.decodeAudioData\(await r\.arrayBuffer\(\)\)/,
    'const raw=atob(soundData[file])\n   const bytes=new Uint8Array(raw.length)\n   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)\n   bank[name]=await ctx.decodeAudioData(bytes.buffer)')
 }
 // Preserve separate script boundaries and execute only once the markup exists.
 new vm.Script(src,{filename:file})
 return src
}
const scripts=[assets]
let html=read('index.html')
 .replace(/<script defer src="([\w-]+\.js)(?:\?[^"]*)?"><\/script>\s*/g,(_,file)=>{scripts.push(inline(file));return ''})
 .replace(/<link rel="stylesheet" href="arena\.css[^"]*">/,()=>'<style>\n'+css+'\n</style>')
 .replace('href="flags/EARTH.png"',()=> 'href="'+images.EARTH+'"')
 // Home-screen icons travel inside the page. The manifest and the offline cache worker sit next to the packaged page,
 // one level above dist, so their paths lose the leading "../".
 .replace(/href="(icons\/[\w-]+\.png)"/g,(_,file)=>'href="'+png(file)+'"')
 .replace('href="../manifest.webmanifest"','href="manifest.webmanifest"')
 .replace("register('../sw.js')","register('sw.js')")
 .replace('</body>',()=>scripts.map(src=>'<script>\n'+src+'\n</script>').join('\n')+'\n</body>')
assert.equal(scripts.length,11)
assert(!/fetch\s*\(|<script\s+src|<link rel="stylesheet"|url\(meadow|(?:href|src)="(?:https?:|flags\/|icons\/|\.\.\/|map-credits)/.test(html))
assert(html.includes('rel="apple-touch-icon" href="data:image/png;base64,')&&html.includes("register('sw.js')")&&html.includes('href="manifest.webmanifest"'))
assert.equal([...html.matchAll(/<script>/g)].length,[...html.matchAll(/<\/script>/g)].length)
fs.writeFileSync(out,html)
console.log(path.basename(out),fs.statSync(out).size,'bytes, all graphics, maps, credits and audio inlined.')
