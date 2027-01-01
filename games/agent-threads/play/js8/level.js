import {clamp,LIFE} from './combat.js'
import {enemy,bullets} from './enemies.js'
import {player} from './player.js'
import {physics} from './fx.js'
import {pop} from './score.js'
import {kinds} from './kinds.js'
import {give,items,darts} from './gifts.js'
import {fires} from './fire.js'

function actor(character,x,y,hp,dir){
  return {character,x,y,hp,max:hp,dir,vx:0,z:0,vz:0,stun:0,wind:0,fire:0,age:0}
}
const camera=g=>g.camera
const life=type=>kinds[type].life||1   // some are built to last
function spawn(g,second){
  const w=g.data.waves[g.wave]
  const list=second?w.more:w.foes||w.positions.map(([x,y])=>[w.type,x,y])
  g.more=!!w.more && !second
  const up=second?g.foes.filter(e=>e.hp):[]
  g.bodies.push(...g.foes.filter(e=>!up.includes(e)))
  g.foes=[...up,...list.map(([type,x,y],i)=>{
    const e={...actor(type,w.start+x,y,Math.round(w.hp*(w.gate?1:life(type))*(g.easy?.6:1)),-1),armed:true,cool:g.easy?30+i*30:12+i*18,flank:i%2===1}
    if(w.gate)Object.assign(e,{x:w.start+w.gate,y:436,enter:78})
    return e
  })]
  if(w.gate)g.banner=150
  g.go=false
  if(!second){g.shots=[];g.fires=[]}
  if(second&&g.gift)give(g,g.gift,camera(g)+640,540)
  g.gift=(second?w.gift2:w.gift)||null   // the first one down in this squad drops it
}
export function create(data,wave=0,gore=true,{easy=false,god=false}={}){
  const camera=data.waves[wave].start,end=data.waves.at(-1)
  const p={...actor('at',camera+210,540,LIFE,1),plate:0,needles:0,edge:0,meter:0,rage:0,guard:0,draw:0,chain:0,cut:0,spinAge:99}
  const g={p,data,wave,gore,easy,god,camera,mode:'play',tick:0,stop:0,shake:0,slow:0,banner:0,bits:[],marks:[],foes:[],bodies:[],items:[],darts:[],fires:[],ghosts:[],flash:0,wish:0,pops:[],watch:0,files:0,score:0,hits:0,best:0,heads:0,falls:0,time:0,taken:0}
  if(end.gate)g.gate={x:end.start+end.gate,open:0}
  spawn(g)
  return g
}
export function retry(g){
  const n=create(g.data,g.wave,g.gore,g)
  for(const k of ['best','heads','time','taken','files'])n[k]=g[k]
  n.score=Math.round(g.score*.7)   // a fall costs points, never progress
  n.falls=g.falls+1
  return n
}
// A gold spool rolls out when a round is cleared. The one before the boss heals the most.
function drop(g){
  if(!g.foes.length)return
  const last=g.foes.reduce((a,b)=>a.dead<b.dead?a:b),boss=g.wave===g.data.waves.length-2
  give(g,'health',last.x,last.y,boss?80:g.easy?50:36)
}
// The first man down in a squad drops its gift. A boss at half his life drops health and calls for help.
function loot(g){
  const down=g.gift&&g.foes.find(e=>e.dead===1||e.dead===2)
  if(down){give(g,g.gift,down.x,down.y);g.gift=null}
  const w=g.data.waves[g.wave],big=w.gate&&g.foes[0]
  if(big&&big.hp&&!big.half&&big.hp<=big.max/2){
    big.half=true
    give(g,'health',big.x+160*big.dir,big.y,g.easy?60:45)
    if(w.half)give(g,w.half,big.x-160*big.dir,big.y+40)
    for(const [i,type] of (w.call||[]).entries()){
      g.foes.push({...actor(type,g.camera+(i%2?1370:-90),i%2?490:600,Math.round((w.help||60)*life(type)*(g.easy?.6:1)),1),armed:true,cool:30+i*20,flank:i%2===1})
    }
    if(w.call)pop(g,g.camera+640,250,'HE CALLS FOR HELP','#ff8a6a')
  }
}
function motion(g,a){
  if(a.stun)a.stun--
  a.x+=a.vx
  a.vx*=.85
  const high=kinds[a.character]?.fly
  if(high && a.hp){   // machines hang in the air, dip when hit and dive when they charge
    a.z+=((a.rush?high*.3:a.stun?high*.7:high)+Math.sin(g.tick*.07+a.max)*7-a.z)*.15;a.vz=0
  }else{
    a.z=Math.max(0,a.z+a.vz)
    a.vz=a.z?a.vz-.8:0
  }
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
// Up, up, down, inside about half a second.
function code(g,y=0){
  const t=g.code||={y:0,now:0,seq:[]}
  t.now++
  if(y && y!==t.y){
    t.seq=[...t.seq,[y,t.now]].slice(-3)
    if(t.seq.length===3 && t.seq[0][0]<0 && t.seq[1][0]<0 && y>0 && t.now-t.seq[0][1]<=42){g.wish=20;t.seq=[]}
  }
  t.y=y
}
export function step(g,input={}){
  if(g.mode!=='play')return
  g.sound=null
  tap(g,input.x)
  code(g,input.y)
  if(input.both && g.p.meter===100)input={...input,key:'rage'}   // any two attacks together
  if(input.key && g.buffer?.key!=='rage')g.buffer={x:0,y:0,...input,left:input.key==='rage'?40:8}
  if(g.stop){g.stop--;return}
  if(g.slow && --g.slow%3)return
  g.tick++;g.time++
  if(g.combo && !--g.combo)g.hits=0
  if(g.shake)g.shake--
  if(g.flash)g.flash--
  for(const s of g.ghosts)s.age++
  g.ghosts=g.ghosts.filter(s=>s.age<16)
  if(g.banner)g.banner--
  if(g.gate && g.wave===g.data.waves.length-1)g.gate.open=Math.min(1,g.gate.open+.03)
  motion(g,g.p)
  player(g,input)
  const next=g.data.waves[g.wave+1]
  g.p.x=clamp(g.p.x,g.camera+48,g.camera+1232)
  g.p.y=clamp(g.p.y,...g.data.floor)
  for(const e of g.bodies)e.dead++
  if(g.watch)g.watch--
  if(!g.watch||g.tick%2){   // the silver watch: everyone but her at half speed
    for(const e of g.foes){motion(g,e);enemy(g,e)}
    bullets(g)
    fires(g)
  }
  darts(g)
  loot(g)
  physics(g)
  items(g)
  if(!g.p.hp && g.p.second){   // the gold heart
    Object.assign(g.p,{second:false,hp:Math.round(LIFE*.6),safe:110,stun:0,bound:0,meter:100})
    for(const e of g.foes)if(e.hp&&!e.enter){e.wind=e.rush=0;e.stun=Math.max(e.stun,60);e.vx=Math.sign(e.x-g.p.x)*14}
    g.shots=[];g.shake=12;g.sound='rage'
    pop(g,g.p.x,g.p.y-250,'SECOND CHANCE','#ffc568')
  }
  if(!g.p.hp){g.mode='death';return}
  // The second squad does not wait for the first to finish.
  if(g.more && g.foes.filter(e=>e.hp).length<=(g.easy?0:2) && g.foes.some(e=>e.dead>20)){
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
