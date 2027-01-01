import {moves,blades,wires} from './moves.js'
import {blood,debris,gush,meat,sparks} from './fx.js'
import {kinds} from './kinds.js'
import {pop,scored} from './score.js'
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const inRange=(p,e,r,lane=44)=>e.hp>0 && !e.enter && Math.abs(e.y-p.y)<=lane &&
  (e.x-p.x)*p.dir>=-16 && (e.x-p.x)*p.dir<=r
export const sever=(name,hp,damage)=>hp<=15 && damage>=hp &&
  (blades.has(name)||wires.has(name)||name==='dragon')
// Her full health. Every bar and heal reads it from here.
export const LIFE=140
const fists=new Set(['jab','cross','hook','elbow'])
// How long her thread holds a man, in ticks. Sixty is one second. Bosses tear loose sooner.
const hold={bind:260,thread:200,spool:150,garrote:120,pull:130,disarm:110}
export function gain(p,n){
  if(!p.rage)p.meter=Math.min(100,p.meter+(p.spent?n*.15:n))   // right after a rage it fills slowly, then as fast as ever
}
// Damage that does not come from her hands: needles, bombs.
export function wound(g,e,damage,d){
  e.hp=Math.max(0,e.hp-damage)
  blood(g,e,d)
  gain(g.p,3)
  scored(g,e,damage,'needle',false)
  g.hit={x:e.x-d*14,y:e.y-(e.z||(kinds[e.character].low?70:140)),tick:g.tick,weight:4}
  if(!e.hp)e.dead=1
}
export function defend(g,e,damage,bullet,hold=0){
  const p=g.p
  if(p.safe || p.z>65)return
  if(p.guard && p.guard<=6){
    gain(p,25)
    g.score=(g.score||0)+150
    pop(g,p.x,p.y-250,bullet&&p.draw?'THE SPLIT':'PARRY','#ffc568')
    e.stun=32
    g.sound='parry'
    g.stop=4
    p.flash=14
    if(bullet && p.draw){
      g.sound='split'
      p.split=20
      for(const d of [-1,1]){
        debris(g,p,'half',p.dir,120)
        g.bits.at(-1).vz=d*6
      }
    }
    return
  }
  if(g.god){   // invincible, for testing: the blow lands as a spark and costs nothing
    p.safe=20
    g.hit={x:p.x,y:p.y-130,tick:g.tick,weight:3}
    return
  }
  let lost=p.guard?2:Math.ceil(damage*(g.easy?.55:g.data.hurt||1))
  if(p.plate){   // the armor she picked up takes it first
    const took=Math.min(p.plate,lost)
    p.plate-=took;lost-=took
    sparks(g,p,Math.sign(p.x-e.x)||1)
    if(!p.plate)pop(g,p.x,p.y-250,'ARMOR GONE','#cfd6e4')
  }
  p.hp=Math.max(0,p.hp-lost)
  g.taken=(g.taken||0)+lost
  if(!p.guard){g.hits=g.combo=0;gain(p,8)}
  p.safe=28
  p.stun=p.guard?0:hold||10
  if(hold&&!p.guard)p.bound=hold
  p.vx=Math.sign(p.x-e.x)*6
  g.shake=5
  g.sound='hurt'
  if(!p.guard&&lost)blood(g,p,Math.sign(p.x-e.x))
}
export function targetsFor(g,name){
  const p=g.p, r=moves[name][1], d=p.dir
  return g.foes.filter(e=>inRange(p,e,r,blades.has(name)?58:44) && (name!=='garrote'||e.dir===d))
    .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))
    .slice(0,name==='thread'?3:blades.has(name)||name==='swing'?Infinity:1)
}
export function strike(g,name,only){
  const p=g.p, [base,,,,weight]=moves[name], d=p.dir
  const targets=only||(p.caught && name==='throw'?[p.caught]:targetsFor(g,name))
  p.caught=null
  if(fists.has(name)&&p.needles&&!only){
    p.needles--
    g.darts?.push({x:p.x+d*60,y:p.y,v:d*24})
  }
  if(wires.has(name))p.links=targets
  for(const e of targets){
    const k=kinds[e.character]
    if(k.parry && !g.easy && !e.stun && !e.wind && name!=='dragon' && !wires.has(name) && (e.block=(e.block||0)+1)%3===0){
      g.sound='parry';g.stop=5;e.cool=0
      g.hit={x:e.x-d*30,y:e.y-150,tick:g.tick,weight:4}
      continue
    }
    // A shield stops light blows from the front. Heavy ones, wire, rage, the spin and the back all get through.
    if(k.shield && e.dir===-d && !e.stun && !e.wind && weight<6 && !p.rage && !wires.has(name) && name!=='spin'){
      sparks(g,e,-d);gain(p,4)
      g.sound='parry';g.stop=2;e.cool=Math.min(e.cool,8)
      g.hit={x:e.x-d*40,y:e.y-130,tick:g.tick,weight:3}
      if(!e.told){e.told=true;pop(g,e.x,e.y-250,'BLOCKED! GO HEAVY','#cfd6e4')}
      continue
    }
    let damage=Math.round(base*(p.rage?1.5:1)*(p.edge&&blades.has(name)?2:1))
    if(p.rage && name==='elbow' && !k.boss)damage=Math.max(damage,e.hp)   // the last punch of a rage combo always finishes him
    const head=g.gore && !k.machine && (sever(name,e.hp,damage) || (p.rage>0 && fists.has(name) && damage>=e.hp))
    e.hp=Math.max(0,e.hp-damage)
    gain(p,e.hp?13:20)
    if(p.rage)p.hp=Math.min(LIFE,p.hp+Math.ceil(damage*(g.easy?.15:.06)))
    // Six blows in a row and he shoves her off and swings back, unless her thread has him.
    e.beat=(e.beat||0)+1
    const fed=!g.easy && e.hp && !e.bound && !k.fly && !p.rage && e.beat>=6 && weight<8
    if(fed){
      e.beat=0;e.stun=0;e.grit=30;e.cool=0;e.vx=d*5
      pop(g,e.x,e.y-k.top-24,'BREAKS FREE','#ff8a6a')
    }
    // The last instant of his swing cannot be stopped by a light blow: guard, parry, spin or move.
    const sure=!g.easy && e.wind>0 && e.wind<=9 && weight<6 && e.hp && !p.rage && !wires.has(name)
    const shrug=k.tough && weight<5 || e.grit>0 || sure
    if(!shrug){
      e.wind=0
      const held=(hold[name]||0)*(k.boss?.6:1)
      e.stun=Math.max(e.stun,held,name==='sweep'?42:k.boss?(name==='dragon'?30:7):16)   // a blow never frees a man her thread is holding
      if(held)e.bound=e.stun
      e.vx=d*(weight>=6?9:2)
    }
    if(['throw','high','dragon','swing'].includes(name)&&!k.fly)e.vz=10
    if(name==='disarm' && e.armed && !k.keep){
      e.armed=false
      debris(g,e,'gun',-d)
    }
    if(name==='throw')e.vx=d*21
    if(['thread','pull'].includes(name))e.vx=(p.x+d*60-e.x)*.15
    if(name==='spool')p.z=p.vz=0
    if(blades.has(name)&&g.gore)p.stain=true
    blood(g,e,d,blades.has(name)?(weight>=6||!e.hp?2:1.5):weight>=6?1:.6)
    scored(g,e,damage,name,head)
    g.stop=g.shake=weight
    g.hit={x:e.x-d*14,y:e.y-e.z-(k.low?70:name==='low'||name==='sweep'?50:140),tick:g.tick,weight}
    g.sound=name
    if(!e.hp){
      if(head)e.vz=0
      e.headless=head
      e.lost=g.gore && !k.machine && blades.has(name) && weight>=6
      if(e.lost)debris(g,e,'arm',d)
      if(blades.has(name))meat(g,e,d,head?7:weight>=6?5:3)
      if(head){
        debris(g,e,'head',d,172)
        g.bits.at(-1).vx=d*10
        if(!k.machine){gush(g,e,'splash',d,176,.9);gush(g,e,'burst',d,182,1.1)}
        g.slow=32
        g.sound='finish'
      }
      e.dead=1
    }
  }
  if(name==='seam')p.x+=d*265
}
