'use strict'
// Keep one audio context alive across the arena, wheel and dialog changes.
let musicOn=true,quiet=false
const soundscape=(()=>{
 let ctx,master,music,effects,track
 const bank={},pending=new Set()
 function gain(to,volume){
  const n=ctx.createGain();n.gain.value=volume;n.connect(to);return n
 }
 function adjust(){
  if(!ctx)return
  const t=ctx.currentTime
  music.gain.setTargetAtTime(musicOn ? .34 : 0,t,.038)
  effects.gain.setTargetAtTime(quiet?0:1,t,.012)
  master.gain.setTargetAtTime(document.hidden?0:1,t,.02)
 }
 async function load(name,file){
  if(bank[name]||pending.has(name))return
  pending.add(name)
  try{
   const r=await fetch('audio/'+file)
   if(!r.ok)throw Error('audio')
   bank[name]=await ctx.decodeAudioData(await r.arrayBuffer())
   if(name==='music'&&!track){
    track=ctx.createBufferSource()
    track.buffer=bank.music
    track.loop=true;track.connect(music);track.start()
   }
  }catch{}finally{pending.delete(name)}
 }
 function start(){
  if(!musicOn&&quiet&&!ctx)return
  try{
   if(!ctx){
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    master=gain(ctx.destination,1);music=gain(master,0);effects=gain(master,1)
    adjust()
   }
   if(ctx.state!=='running'&&!document.hidden)ctx.resume().catch(()=>{})
   if(musicOn)load('music','parade.mp3')
   if(!quiet){load('clash','clash.wav');load('knock','knock.wav')}
  }catch{}
 }
 function effect(f,d,end,kind,volume){
  if(!ctx||quiet||document.hidden||ctx.state!=='running')return
  const t=ctx.currentTime,o=ctx.createOscillator(),g=gain(effects,0)
  o.type=kind;o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+d)
  g.gain.linearRampToValueAtTime(volume,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(g);o.start();o.stop(t+d+.005);o.onended=()=>g.disconnect()
 }
 function sample(key,level=.32,rate=1){
  if(!ctx||quiet||document.hidden||!bank[key]||ctx.state!=='running')return false
  const src=ctx.createBufferSource(),g=gain(effects,level)
  src.buffer=bank[key];src.playbackRate.value=rate;src.connect(g)
  src.onended=()=>g.disconnect();src.start();return true
 }
 function init(){
  for(const event of ['pointerdown','pointerup','touchend','keydown','click']){
   document.addEventListener(event,start,{capture:true,passive:true})
  }
  document.addEventListener('click',e=>{
   if(e.target.closest('button:not(:disabled)')&&!e.target.closest('#spin,#spinCenter,#sound'))effect(510,.066,246,'triangle',.055)
  },true)
  document.addEventListener('visibilitychange',()=>{
   if(!ctx)return
   adjust()
   if(document.hidden)ctx.suspend().catch(()=>{})
   else start()
  })
  window.addEventListener('pagehide',()=>ctx?.suspend().catch(()=>{}))
  window.addEventListener('pageshow',()=>{if(ctx)start()})
 }
 return {init,effect,sample,update(){start();adjust()}}
})()
function fx(freq=450,d=.09,finish=250,kind='sine',v=.08){
 soundscape.effect(freq,d,finish,kind,v)
}
