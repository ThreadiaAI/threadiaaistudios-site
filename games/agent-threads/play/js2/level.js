import {clamp,LIFE} from './combat.js'
import {enemy,bullets} from './enemies.js'
import {player} from './player.js'
import {physics} from './fx.js'
import {pop} from './score.js'

function actor(character,x,y,hp,dir){
  return {character,x,y,hp,max:hp,dir,vx:0,z:0,vz:0,stun:0,wind:0,fire:0,age:0}
}
function spawn(g,second){
  const w=g.data.waves[g.wave]
  const list=second?w.more:w.foes||w.positions.map(([x,y])=>[w.type,x,y])
  g.more=!!w.more && !second
  g.bodies.push(...g.foes)
  g.foes=list.map(([type,x,y],i)=>{
    const e={...actor(type,w.start+x,y,Math.round(w.hp*(g.easy?.6:1)),-1),armed:true,cool:32+i*38}
    if(w.gate)Object.assign(e,{x:w.start+w.gate,y:436,enter:78})
    return e
  })
  if(w.gate)g.banner=150
  g.go=false
  g.shots=[]
}
export function create(data,wave=0,gore=true,{easy=false,god=false}={}){
  const camera=data.waves[wave].start,end=data.waves.at(-1)
  const p={...actor('at',camera+210,540,LIFE,1),meter:0,rage:0,guard:0,draw:0,chain:0,cut:0,spinAge:99}
  const g={p,data,wave,gore,easy,god,camera,mode:'play',tick:0,stop:0,shake:0,slow:0,banner:0,bits:[],marks:[],foes:[],bodies:[],items:[],pops:[],score:0,hits:0,best:0,heads:0,falls:0,time:0,taken:0}
  if(end.gate)g.gate={x:end.start+end.gate,open:0}
  spawn(g)
  return g
}
export function retry(g){
  const n=create(g.data,g.wave,g.gore,g)
  for(const k of ['best','heads','time','taken'])n[k]=g[k]
  n.score=Math.round(g.score*.7)   // a fall costs points, never progress
  n.falls=g.falls+1
  return n
}
// A gold spool rolls out when a round is cleared. The one before the boss heals the most.
function drop(g){
  if(!g.foes.length)return
  const last=g.foes.reduce((a,b)=>a.dead<b.dead?a:b),boss=g.wave===g.data.waves.length-2
  g.items.push({x:clamp(last.x,g.camera+140,g.camera+1140),y:clamp(last.y,...g.data.floor),heal:boss?60:g.easy?45:30,age:0})
}
function items(g){
  g.items=g.items.filter(s=>{
    s.age++
    if(s.age<14 || Math.abs(s.x-g.p.x)>62 || Math.abs(s.y-g.p.y)>46)return true
    const got=Math.min(LIFE-g.p.hp,s.heal)
    g.p.hp+=got
    if(!got)g.score+=250
    pop(g,s.x,s.y-120,got?'+'+got+' HEALTH':'+250','#ffc568')
    g.sound='heal'
    return false
  })
  for(const s of g.pops)s.age++
  g.pops=g.pops.filter(s=>s.age<54)
}
function motion(g,a){
  if(a.stun)a.stun--
  a.x+=a.vx
  a.vx*=.85
  a.z=Math.max(0,a.z+a.vz)
  a.vz=a.z?a.vz-.8:0
  if(a.enter)return
  a.y=clamp(a.y,...g.data.floor)
  if(a.x>g.camera+48 && a.x<g.camera+1232)a.seen=true   // new arrivals may walk in from off screen
  // The dead stay where they fell once the screen moves on.
  if(a===g.p||(a.seen&&(a.hp||!g.go)))a.x=clamp(a.x,g.camera+48,g.camera+1232)
}
// The same way pressed twice, quickly: she rushes.
function tap(g,x=0){
  const p=g.p,t=g.tap||={x:0,way:0,at:-99,now:0}
  t.now++
  if(x && x!==t.x){
    if(x===t.way && t.now-t.at<=17){
      if(!p.stun && !p.z && !p.guard && !p.move){p.dir=x;p.dash=13;g.sound='swoosh'}
      t.at=-99
    }else t.at=t.now
    t.way=x
  }
  t.x=x
}
export function step(g,input={}){
  if(g.mode!=='play')return
  g.sound=null
  tap(g,input.x)
  if(input.both && g.p.meter===100)input={...input,key:'rage'}   // any two attacks together
  if(input.key && g.buffer?.key!=='rage')g.buffer={x:0,y:0,...input,left:input.key==='rage'?40:8}
  if(g.stop){g.stop--;return}
  if(g.slow && --g.slow%3)return
  g.tick++;g.time++
  if(g.combo && !--g.combo)g.hits=0
  if(g.shake)g.shake--
  if(g.banner)g.banner--
  if(g.gate && g.wave===g.data.waves.length-1)g.gate.open=Math.min(1,g.gate.open+.03)
  motion(g,g.p)
  player(g,input)
  const next=g.data.waves[g.wave+1]
  g.p.x=clamp(g.p.x,g.camera+48,g.camera+1232)
  g.p.y=clamp(g.p.y,...g.data.floor)
  for(const e of g.bodies)e.dead++
  for(const e of g.foes){motion(g,e);enemy(g,e)}
  bullets(g)
  physics(g)
  items(g)
  if(!g.p.hp){g.mode='death';return}
  if(g.more && g.foes.every(e=>e.dead>20)){
    spawn(g,true)
    g.sound='go'
    return
  }
  if(g.foes.every(e=>e.dead>34)){
    if(!next){g.mode='victory';return}
    if(!g.go)drop(g)
    g.go=true
    g.camera+=Math.min(18,clamp(g.p.x-210,g.camera,next.start)-g.camera)
    if(g.p.x>=next.start+210 && g.camera>=next.start){
      g.wave++
      g.camera=next.start
      spawn(g)
    }
  }
}
