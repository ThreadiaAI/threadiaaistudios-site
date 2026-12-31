import {clamp,defend,gain} from './combat.js'
import {reload,phase} from './boss.js'
import {blood,debris} from './fx.js'
import {pop} from './score.js'
import {kinds} from './kinds.js'
export function enemy(g,e){
  e.walk=false
  if(!e.hp){
    e.dead++
    if(e.headless && e.dead<42 && e.dead%2){debris(g,e,'drop',e.dir,128);g.bits.at(-1).vz=9-e.dead*.12;g.bits.at(-1).vx=Math.sin(e.dead)*2.4}
    return
  }
  if(e.enter){   // a boss steps out of the door at the end of the stage
    e.enter--
    if(e.enter<42){e.y+=1.6;e.walk=true}
    return
  }
  if(e.stun){e.rush=0;return}
  e.bound=0
  const p=g.p,k=kinds[e.character],dx=p.x-e.x,dy=p.y-e.y,far=Math.abs(dx),slow=g.easy?1.6:1
  const visible=e.x>=g.camera+45 && e.x<=g.camera+1235
  if(e.rush){
    e.rush--
    e.x+=e.dir*k.rush
    if(!e.struck && far<82 && Math.abs(dy)<43){e.struck=true;defend(g,e,k.hit,false)}
    if(!e.rush){e.cool=Math.round(70*slow);e.special=false}
    return
  }
  if(e.wind){
    if(e.melee && k.lunge && e.wind<7)e.x+=e.dir*k.lunge*(far>70?1:0)
    if(--e.wind)return
    if(e.special && k.rush){e.rush=k.rushFor;e.struck=false;g.sound='swoosh';return}
    if(e.special || (!e.melee && visible && e.armed)){
      g.shots.push({x:e.x,y:e.y,v:e.dir*k.v,owner:e,damage:k.dmg,blade:!k.gun})
      e.cool=Math.round((e.character==='boss'?reload(e):k.cool)*slow)
      g.sound=!k.gun?'swoosh':k.boss?'shotgun':k.quiet?'silenced':'pistol'
    }else{
      const reach=e.armed?k.reach:108
      if(e.melee && Math.abs(p.x-e.x)<reach && Math.abs(dy)<43)defend(g,e,e.armed||k.gun?k.hit:7,false)
      else g.sound='swoosh'
      if(k.hop)e.vx=-e.dir*k.hop
      e.cool=Math.round((k.gun?38:k.cool*(k.boss&&phase(e)===2?.6:1))*slow)
    }
    e.fire=9
    return
  }
  e.dir=Math.sign(dx)||e.dir
  if(e.fire){if(!--e.fire)e.special=false;return}
  if(e.cool)e.cool--
  const shoots=k.gun && e.armed
  const close=!shoots || (e.character==='boss' && e.cool>10 && !e.second)
  const stop=!close?420:k.gun||!e.armed?65:k.reach-30
  e.walk=Math.abs(dy)>12 || far>stop || !visible
  if(Math.abs(dy)>12)e.y+=Math.sign(dy)*2
  if(far>stop||!visible)e.x+=e.dir*k.speed*(g.easy?.85:1)
  const mate=g.foes.find(o=>o!==e && o.hp && Math.abs(o.x-e.x)<55 && Math.abs(o.y-e.y)<20)
  if(mate)e.y+=e.y>mate.y||(e.y===mate.y&&e.x>mate.x)?1.5:-1.5
  if(e.cool || !visible || Math.abs(dy)>=(mate?40:24))return
  if(g.foes.filter(o=>o.hp&&(o.wind||o.rush)).length>=(g.easy?1:2))return
  if(k.min && far>k.min){e.special=true;e.melee=false;e.wind=Math.round(k.wind*1.5*slow);return}
  // He holds fire while a friend on his feet is in the way. A friend she has tied up is fair game.
  if(shoots && far>=90 && g.foes.some(o=>o!==e && o.hp && !o.stun && Math.abs(o.y-e.y)<30 && (o.x-e.x)*e.dir>0 && (o.x-e.x)*e.dir<far))return
  if(shoots || far<(k.gun||!e.armed?80:k.reach-12)){
    e.melee=!shoots||far<90
    e.special=false
    e.wind=Math.round((k.gun?(e.melee?k.close:e.character==='boss'&&phase(e)===2?22:k.wind):e.armed?k.wind:19)*slow)
  }
}
// She moved, his friend did not.
function crossfire(g,s,e){
  const d=Math.sign(s.v)
  e.hp=kinds[e.character].boss?Math.max(0,e.hp-40):0
  e.wind=e.rush=0
  e.stun=Math.max(e.stun,24)
  e.vx=d*8
  blood(g,e,d)
  g.hit={x:e.x-d*14,y:e.y-140,tick:g.tick,weight:6}
  g.stop=g.shake=5
  g.sound='heavy'
  g.score=(g.score||0)+400
  gain(g.p,15)
  pop(g,clamp(e.x,g.camera+140,g.camera+1140),e.y-250,'CROSSFIRE','#ffc568')
  if(!e.hp)e.dead=1
}
export function bullets(g){
  g.shots=g.shots.filter(s=>{
    s.x+=s.v
    const p=g.p
    // Spinning or in the air she is out of the way, so the shot flies on.
    if(Math.abs(s.x-p.x)<22 && Math.abs(s.y-p.y)<30 && !(p.z>65 || p.move==='spin')){
      defend(g,s.owner,s.damage,true)
      return false
    }
    const mate=g.foes.find(e=>e!==s.owner && e.hp && !e.enter && Math.abs(s.x-e.x)<24 && Math.abs(s.y-e.y)<30)
    if(mate){crossfire(g,s,mate);return false}
    return s.x>g.camera && s.x<g.camera+1280
  })
}
