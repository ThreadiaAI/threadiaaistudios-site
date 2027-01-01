import {create,retry,step} from './level.js'
import {loadArt,loadStage,ready} from './render.js'
import {controls} from './input.js'
import {screen,hot} from './ui.js'
import {loadAudio,play,wake,mute,music} from './audio.js'
import {grade} from './score.js'
import {save,store} from './save.js'
const v='?v='+new URL(import.meta.url).pathname.split('/').at(-2)   // each release has its own folder name, so no browser mixes old lists with new code
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const touch=matchMedia('(pointer:coarse)').matches,k=touch?1:1.5   // phones draw 1280 by 720, computers draw sharper
canvas.width=1280*k;canvas.height=720*k;ctx.scale(k,k)
const testing=new URLSearchParams(location.search).has('test')   // all stages open and the invincible switch shown
const cover=document.querySelector('#loading'),bar=document.querySelector('#bar')
let done=0
const total=45,tick1=()=>{bar.style.width=Math.min(100,++done/total*100)+'%'}
let stages
try{
  stages=await (await fetch('data/stages.json'+v)).json()
  await Promise.all([loadArt(tick1),loadAudio(tick1),document.fonts.load('40px Anton')])
}catch(e){
  document.querySelector('#loadtext').textContent='The game did not finish loading. Check your connection and refresh the page.'
  throw e
}
if(save.grade['THE GALA'])store({open:Math.max(save.open,5)})   // anyone who already beat Vex starts with the garage open
const first=save.adult?Math.min(save.at?.stage??save.open-1,stages.length-1):0
await loadStage(stages[first]).catch(()=>{})
cover.hidden=true
;(async()=>{for(const s of [...stages.slice(first),...stages.slice(0,first)])await loadStage(s).catch(()=>{})})()
canvas.focus?.()
const options={god:testing,easy:save.easy}
const open=()=>testing?stages.length:save.open
let stage=testing?0:Math.min(save.at?.stage??open()-1,stages.length-1),held=0
const waveAt=()=>save.at?.stage===stage?save.at.wave:0
let g=create(stages[stage],0,save.gore,options),mode=save.adult?'title':'gate',back,pad=false,since=0,result
const read=controls(()=>{if(mode==='play')go('pause')})
function go(m){mode=m;since=0;score()}
// The music follows the fight: open while they swing, muffled between rounds, almost gone on the walk to the
// boss, then his own song, which turns heavier at half his health.
function score(){
  if(['gate','title','victory'].includes(mode)||(mode==='controls'&&back==='title'))return music('title')
  const n=stage+1,end=g.data.waves.length-1,boss=g.wave===end,big=boss&&g.foes[0]
  music((boss?'b':'s')+n,{
    calm:mode!=='play'||g.go,dread:mode==='play'&&g.go&&g.wave===end-1,
    hot:boss?big.hp<=big.max/2:g.wave>=5,rage:g.p.rage>0
  })
}
async function begin(wave){
  if(!ready(stages[stage])){
    cover.hidden=false
    try{await loadStage(stages[stage])}catch{document.querySelector('#loadtext').textContent='The stage did not load. Check your connection and try again.';setTimeout(()=>cover.hidden=true,2500);return}
    cover.hidden=true
  }
  g=create(stages[stage],wave,g.gore,options)
  store({at:{stage,wave}})
  go(wave?'play':'story')
}
function menu(key){
  if(key)wake()
  if(mode==='play'){
    if(key==='pause')go('pause')
    return
  }
  if(since<14)return   // a mashed button must not skip a screen that just appeared
  if(mode==='title'||mode==='pause'){
    if(key==='punch'){back=mode;go('controls');return}
    if(key==='wire'||(key==='spin'&&testing)){
      const o=key==='spin'?'god':'easy'
      options[o]=g[o]=!g[o]
      if(o==='easy')store({easy:g.easy})
      play('ok')
      return
    }
    if(key==='kick'){
      g.gore=!g.gore
      store({gore:g.gore})
      if(!g.gore){
        g.marks=[]
        g.bits=g.bits.filter(b=>['gun','half','spark','smoke'].includes(b.kind))
        g.p.stain=false
        for(const e of [...g.foes,...g.bodies])e.lost=e.headless=false
      }
      return
    }
    if(key==='blade'){   // the quiet button: start over from the title, quit from the pause screen
      if(mode==='pause')go('title')
      else if(waveAt())begin(0)
      return
    }
  }
  if(key!=='ok' && key!=='jump' && !(key==='pause' && ['controls','pause'].includes(mode)))return
  play('ok')
  if(mode==='controls')go(back)
  else if(mode==='gate'){store({adult:true});go('title')}
  else if(mode==='victory'){stage=0;g=create(stages[0],0,g.gore,options);go('title')}
  else if(mode==='pause'||mode==='story')go('play')
  else if(mode==='clear'){stage++;begin(0)}
  else if(mode==='title'){if(stage<open())begin(waveAt());else play('parry')}
  else if(mode==='death'){g=retry(g);go('play')}
}
canvas.onpointerdown=e=>{
  wake()
  const r=canvas.getBoundingClientRect()
  const key=hot(mode,(e.clientX-r.left)*1280/r.width,(e.clientY-r.top)*720/r.height)
  if(key==='prev'||key==='next')pick(key==='prev'?-1:1)
  else if(key)menu(key)
}
document.querySelector('#full').onclick=e=>{
  e.currentTarget.blur()
  const box=document.querySelector('main')
  if(document.fullscreenElement)document.exitFullscreen()
  else box.requestFullscreen?.().then(()=>screen_lock()).catch(()=>{})
}
const screen_lock=()=>window.screen.orientation?.lock?.('landscape').catch(()=>{})
if(!document.documentElement.requestFullscreen)document.querySelector('#full').hidden=true
const sound=document.querySelector('#sound')
const flip=()=>{const off=mute();sound.textContent=off?'Sound off':'Sound on';sound.setAttribute('aria-pressed',!off)}
sound.onclick=()=>{wake();flip();sound.blur()}
function pick(d){
  stage=(stage+d+stages.length)%stages.length
  g=create(stages[stage],0,g.gore,options)
  play('swoosh')
}
function rumble(force){
  if(!pad)return
  const p=Array.from(navigator.getGamepads?.()||[]).find(Boolean)
  p?.vibrationActuator?.playEffect?.('dual-rumble',{duration:force>6?170:70,strongMagnitude:force>6?.8:.3,weakMagnitude:.4})?.catch?.(()=>{})
}
function finish(){
  const last=stage===stages.length-1,id=stages[stage].title,was=save.best[id]||0
  result={grade:grade(g),record:g.score>was,old:was}
  if(!g.god){
    store({best:{...save.best,[id]:Math.max(was,g.score)},grade:{...save.grade,[id]:[save.grade[id]||'C',result.grade].sort((a,b)=>'SABC'.indexOf(a)-'SABC'.indexOf(b))[0]},
      open:Math.max(save.open,Math.min(stages.length,stage+2)),at:last?null:{stage:stage+1,wave:0}})
  }
  go(last?'victory':'clear')
  if(last)play('won')
}
function tick(){
  const i=read()
  since++
  pad=i.connected
  if(i.key==='mute'){flip();return}
  if(mode!=='play'||i.key==='pause'){
    if(mode==='title' && i.x && !held)pick(i.x)
    held=i.x
    menu(i.key)
    return
  }
  const went=g.go,wave=g.wave,shook=g.stop
  step(g,i)
  if(g.sound)play(g.sound)
  if(g.stop>shook)rumble(g.stop)
  if(g.go&&!went)play('go')
  if(g.banner===149)play('rage')
  if(g.wave!==wave)store({at:{stage,wave:g.wave}})
  score()
  if(g.mode==='victory')finish()
  else if(g.mode==='death')go('death')
}
let last=performance.now(),acc=0
function frame(now){
  acc+=Math.min(100,now-last)
  last=now
  while(acc>=1000/60){tick();acc-=1000/60}
  document.querySelector('#touch').hidden=mode!=='play'
  document.body.classList.toggle('playing',mode==='play')
  screen(ctx,g,mode,{pad,touch:touch&&!pad,stage,count:stages.length,locked:stage>=open(),wave:waveAt(),save,result,testing,since})
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
