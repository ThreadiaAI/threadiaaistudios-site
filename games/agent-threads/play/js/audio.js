const clips=new Map(),songs=['music','music2','music3','music4'],loaded=new Map()
let ctx,out,song,level,want=0,now=-1,off=false
export async function loadAudio(done=()=>{}){
  const names=await (await fetch('sfx/index.json')).json()
  open()
  const files={}
  for(const f of new Set(Object.values(names)))if(!f.startsWith('music'))files[f]=get('sfx/'+f).then(b=>{done();return b})
  for(const [name,f] of Object.entries(names))if(files[f])clips.set(name,await files[f])
  clips.set('heal',clips.get('go'))
  document.addEventListener('visibilitychange',()=>{
    beat=-1;still=0
    if(document.hidden)ctx.suspend().catch(()=>{})
    else if(started)ctx.resume().catch(()=>{})
  })
  // Headphones, speakers or a Bluetooth pad coming and going can leave the old output silent.
  navigator.mediaDevices?.addEventListener?.('devicechange',()=>{clearTimeout(moved);moved=setTimeout(rebuild,700)})
  setInterval(watch,1000)
  for(const e of ['touchend','pointerup','keydown'])window.addEventListener(e,wake)
}
let beat=-1,still=0,moved
function open(){
  ctx=new (window.AudioContext||window.webkitAudioContext)()
  out=ctx.createGain();out.gain.value=off?0:1;out.connect(ctx.destination)
}
// A fresh output with the same clips. The song starts again on it.
function rebuild(){
  if(!started)return
  const old=ctx
  open()
  song=level=undefined;now=-1;beat=-1;still=0
  old.close().catch(()=>{})
  if(document.hidden)ctx.suspend().catch(()=>{})
  else ctx.resume().catch(()=>{})
  swap()
}
// Once a second: wake the sound if the browser paused it, and rebuild it if its clock has stopped.
function watch(){
  if(!started||document.hidden)return
  if(ctx.state==='closed')return rebuild()
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
  still=ctx.currentTime===beat?still+1:0
  beat=ctx.currentTime
  if(still>=3)rebuild()
  else if(now!==want)swap()
}
const get=src=>fetch(src).then(r=>{if(!r.ok)throw Error(src);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b))
let started=false
// Browsers hold all sound until the player presses something, so the first press starts the theme.
export function wake(){
  if(!ctx)return
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
  started=true
  swap()
}
export function music(n){want=n;if(started)swap()}
async function swap(){
  if(want===now)return
  const n=now=want,name=songs[n],home=ctx
  if(!loaded.has(name))loaded.set(name,get('sfx/'+name+'.mp3'))
  let buffer
  try{buffer=await loaded.get(name)}catch{loaded.delete(name);if(now===n)now=-1;return}
  if(n!==want||n!==now||ctx!==home)return
  const t=ctx.currentTime
  if(song){const s=song;level.gain.setTargetAtTime(0,t,.25);s.stop(t+1.4)}
  song=ctx.createBufferSource();song.buffer=buffer;song.loop=true
  // mp3 files carry a sliver of silence at each end, so the loop skips it
  song.loopStart=.06;song.loopEnd=buffer.duration-.06
  level=ctx.createGain();level.gain.value=0;level.gain.setTargetAtTime(.3,t,.3)
  song.connect(level).connect(out);song.start()
}
export function mute(){off=!off;out.gain.value=off?0:1;return off}
export function play(name){
  const clip=clips.get(name)
  if(!clip)return
  const s=ctx.createBufferSource(),g=ctx.createGain()
  s.buffer=clip;s.playbackRate.value=.94+Math.random()*.12;g.gain.value=.75
  s.connect(g).connect(out);s.start()
}
