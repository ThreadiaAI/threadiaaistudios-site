import {defend,wound} from './combat.js'
import {kinds} from './kinds.js'
export const FLY=50,BURN=120   // ticks a firebomb is in the air, and ticks the floor burns
export const inside=(f,a)=>((a.x-f.x)/92)**2+((a.y-f.y)/46)**2<1
export function fires(g){
  g.fires=g.fires.filter(f=>{
    f.t++
    const p=g.p
    if(f.t<FLY)return true
    if(f.t===FLY){
      g.shake=7;g.sound='boom'
      if(inside(f,p))defend(g,f.owner,kinds[f.owner.character].dmg,false)
      for(const e of g.foes)if(e!==f.owner&&e.hp&&!e.enter&&inside(f,e)){wound(g,e,22,Math.sign(e.x-f.x)||1);e.stun=Math.max(e.stun,24);e.wind=e.rush=0}
    }else if(inside(f,p)&&!p.guard&&!p.z)defend(g,f.owner,5,false)
    return f.t<FLY+BURN
  })
}
