const v='?v='+new URL(import.meta.url).pathname.split('/').at(-2)   // each release has its own folder name, so no browser mixes old lists with new code
const clips=new Map(),loaded=new Map()
let ctx,out,tone,bed,songs={},song,want={name:'title'},now=null,part='a',mood='',off=false
export async function loadAudio(done=()=>{}){
  const names=await (await fetch('sfx/index.json'+v)).json()
  songs=await (await fetch('sfx/songs.json'+v)).json()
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
  tone=ctx.createBiquadFilter();tone.frequency.value=19000;tone.Q.value=.4
  bed=ctx.createGain();bed.gain.value=0
  tone.connect(bed).connect(out)
  mood=''
}
// A fresh output with the same clips. The song starts again on it.
function rebuild(){
  if(!started)return
  const old=ctx
  open()
  song=now=null;beat=-1;still=0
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
  else swap()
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
// What should be playing: a song, and how the moment feels.
// calm: between fights, muffled. dread: the walk to the boss, nearly gone. hot: the heavy half of the song. rage: louder.
export function music(name,feel={}){
  want={name,...feel}
  if(started)swap()
}
function mix(){
  const feel=want.dread?'dread':want.calm?'calm':want.rage?'rage':'open'
  if(feel===mood)return
  const [hz,loud,slow]={dread:[210,.075,.5],calm:[430,.21,.3],open:[19000,.36,.08],rage:[19000,.45,.08]}[feel],t=ctx.currentTime
  tone.frequency.setTargetAtTime(hz,t,slow)
  bed.gain.setTargetAtTime(loud,t,mood?slow:.3)
  mood=feel
}
// Each song loops over whole bars, a for the first half of a stage or boss and b for the heavy half.
function start(at,buffer,info,p){
  const src=ctx.createBufferSource(),g=ctx.createGain(),[from,to]=info[p]||info.a
  src.buffer=buffer;src.loop=true;src.loopStart=from;src.loopEnd=to
  g.gain.value=0;g.gain.setTargetAtTime(1,at,.006)
  src.connect(g).connect(tone);src.start(at,from)
  part=p
  return {src,g,at,buffer,info,from,to}
}
// When the next bar falls. A song that speeds up lists its own bars in grid.
function nextBar({at,info,from,to},t){
  if(!info.grid)return at+Math.max(1,Math.ceil((t-at)/info.bar))*info.bar
  const lap=Math.max(0,Math.floor((t-at)/(to-from)))*(to-from),spot=from+Math.max(0,t-at-lap)
  return at+lap+(info.grid.find(b=>b>=spot&&b>from&&b<to)??to)-from
}
function stop(s,at,fade){s.g.gain.setTargetAtTime(0,at,fade);s.src.stop(at+fade*6)}
async function swap(){
  mix()
  const p=want.hot?'b':'a'
  if(want.name===now){
    if(song && p!==part && song.info.b){   // change halves exactly on the next bar, so the beat never trips
      const old=song,at=nextBar(song,ctx.currentTime+.04)
      song=start(at,old.buffer,old.info,p)
      stop(old,at,.01)
    }
    return
  }
  const name=now=want.name,home=ctx,info=songs[name]
  let buffer
  try{buffer=await fetchSong(name)}catch{loaded.delete(name);if(now===name)now=null;return}
  if(name!==want.name||name!==now||ctx!==home)return
  const t=ctx.currentTime+.02
  if(song)stop(song,t,.12)
  song=start(t,buffer,info,want.hot?'b':'a')
  // Have this stage's boss ready, and let go of songs from other stages.
  const pair=/^s\d/.test(name)?'b'+name.slice(1):/^b\d/.test(name)?'s'+name.slice(1):name
  for(const k of loaded.keys())if(k!==name&&k!==pair&&k!=='title')loaded.delete(k)
  if(songs[pair])fetchSong(pair).catch(()=>loaded.delete(pair))
}
function fetchSong(name){
  if(!loaded.has(name))loaded.set(name,get('sfx/'+songs[name].file))
  return loaded.get(name)
}
export function mute(){off=!off;out.gain.value=off?0:1;return off}
export function play(name){
  const clip=clips.get(name)
  if(!clip)return
  const s=ctx.createBufferSource(),g=ctx.createGain()
  s.buffer=clip;s.playbackRate.value=.94+Math.random()*.12;g.gain.value=.75
  s.connect(g).connect(out);s.start()
}
