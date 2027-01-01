import {choose,moves,blades,wires} from './moves.js'
import {strike,targetsFor} from './combat.js'
import {crash,warp} from './warp.js'
const near=(p,e)=>e.hp>0 && !e.enter && Math.abs(e.y-p.y)<=50 && Math.abs(e.x-p.x)<=118
const stepping=new Set(['jab','cross','hook','elbow','kick','knee','sweep','light','high','low'])
export function player(g,{x=0,y=0,guard=false,run=false}){
  const p=g.p
  p.spinAge++
  p.run=run
  for(const k of ['rage','safe','flash','split','combo','draw','dash','edge','bound','spent','warp'])if(p[k])p[k]--
  if(!p.draw)p.stain=false
  if(!p.combo)p.chain=p.cut=0
  // Up, up, down in a CRASHOUT, or with the bar full: gone, and behind them. It gets her out of a hit too.
  if(g.wish){
    g.wish--
    if((p.rage||p.meter===100) && !p.warp){g.wish=0;if(!p.rage)crash(g);warp(g);return}
  }
  const buffered=g.buffer
  if(buffered && --buffered.left<0)g.buffer=null
  if(p.stun){p.walk=false;p.guard=p.dash=0;return}
  let key=g.buffer?.key
  if(key==='rage' && (p.rage||p.meter===100)){
    if(p.rage)g.wish=20   // the same button again is the teleport
    else crash(g)
    g.buffer=null
    key=null
  }
  if(p.move){
    const [, ,contact,end]=moves[p.move]
    const cancel=p.age>=contact+4 && ['jab','cross','hook','light','high','low'].includes(p.move)
    if(p.age>=end || (cancel && (key||guard)))p.move=null
  }
  p.guard=guard && !p.move && key!=='throw'?p.guard+1:0
  if(p.guard){
    p.walk=false;p.dash=0
    if(p.draw)p.draw=90
    return
  }
  if(!p.move){
    if(x)p.dir=Math.sign(x)
    if(key){
      const {x:ax,y:ay}=g.buffer
      g.buffer=null
      if(key==='jump' && !p.z)p.vz=15
      const m=choose(p,key,ax,ay)
      if(moves[m] && !(p.z && ['spin','throw','swing','garrote'].includes(m))){
        p.move=m
        p.age=0
        if(ax)p.dir=Math.sign(ax)
        if(key==='punch')p.chain=(p.chain+1)%4
        if(key==='blade')p.cut=(p.cut+1)%3
        if(blades.has(m))p.draw=105
        if(wires.has(m))p.links=targetsFor(g,m)
        if(m==='throw'||m==='garrote'){
          const victim=targetsFor(g,m)[0]
          if(victim){
            victim.wind=0
            victim.stun=Math.max(victim.stun,18)
            victim.vx=0
            if(m==='throw')p.caught=victim
          }
        }
        if(m==='spin'){p.spinAge=0;p.safe=17;p.cuts=[]}
        if(m==='dragon'){
          p.spinAge=99
          if(!targetsFor(g,m).length){p.dir*=-1;if(!targetsFor(g,m).length)p.dir*=-1}   // she spun through him, so she turns to finish him
        }
        if(m==='swing')p.anchor=p.x+p.dir*145
        p.combo=42
        g.sound='swoosh'
      }
    }
  }
  p.walk=!p.move && !!(x||y||p.dash)
  if(p.dash){p.run=true;p.x+=p.dir*(p.move?9:19)}
  if(!p.move){
    const speed=(run?7:4)*(p.rage?1.45:1)
    if(!p.dash)p.x+=x*speed
    p.y+=y*speed*.7
    return
  }
  const m=p.move, before=p.age
  p.age+=p.rage && m!=='spin'?1.4:1
  if(m==='spin'){   // the blade is out: she goes straight through them and cuts every man once
    p.x+=p.dir*12
    const cut=g.foes.filter(e=>near(p,e) && !p.cuts.includes(e))
    if(cut.length){p.cuts.push(...cut);strike(g,m,cut)}
  }
  // holding a direction while striking steps in, so she never gets pinned to one spot
  if(stepping.has(m) && !p.z){
    const close=g.foes.some(e=>e.hp && Math.abs(e.y-p.y)<40 && (e.x-p.x)*p.dir>0 && (e.x-p.x)*p.dir<78)
    if(Math.sign(x)===p.dir && !close)p.x+=p.dir*(run?4.6:3)
    p.y+=y*1.6
  }
  if(m==='throw' && p.caught){
    p.caught.x=p.x+p.dir*49
    p.caught.y=p.y
    p.caught.z=p.age*7
  }
  if(m==='flying')p.x+=p.dir*4
  if(m==='swing'){
    const angle=Math.min(1,p.age/34)*Math.PI
    p.x=p.anchor-p.dir*145*Math.cos(angle)
    p.z=100*Math.sin(angle)
    p.vz=0
  }
  const contact=moves[m][2]
  if(before<contact && p.age>=contact)strike(g,m)
}
