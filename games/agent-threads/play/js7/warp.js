import {pop} from './score.js'
import {kinds} from './kinds.js'
export const WAIT=75   // ticks between two teleports
export function crash(g){
  const p=g.p
  p.rage=480
  p.spent=480+(g.easy?240:600)
  p.meter=0
  p.move=p.caught=null
  g.buffer=null
  g.sound='rage'
  pop(g,p.x,p.y-270,'CRASHOUT','#ff5a66')
}
// Gold needles burst out all around a point. One burst can hit the same man twice at most.
function burst(g,x,y,id,aim=[]){
  for(let i=0;i<20;i++){
    const a=i/20*Math.PI*2
    g.darts.push({x,y,h:0,v:Math.cos(a)*25,vh:Math.sin(a)*25,vy:0,burst:id,age:0})
  }
  for(const e of aim){   // and one straight at everybody on the screen
    const dx=e.x-x,t=Math.max(1,Math.abs(dx)/30)
    g.darts.push({x,y,h:0,v:Math.sign(dx||1)*30,vh:((e.z||0)+(kinds[e.character].low?-60:0))/t,vy:(e.y-y)/t,burst:id,age:0})
  }
}
// She vanishes, and steps out at the far edge of the screen behind them.
export function warp(g){
  const p=g.p,left=g.camera+84,right=g.camera+1196
  const live=g.foes.filter(e=>e.hp&&!e.enter&&e.x>g.camera&&e.x<g.camera+1280)
  const ahead=live.filter(e=>e.x>p.x).length,after=live.length-ahead
  const to=ahead===after?(live.length?p.dir>0:p.x-g.camera<640)?right:left:ahead>after?right:left
  const from=p.x,id=g.tick+g.camera*1e6
  g.ghosts=[]
  for(let i=0;i<7;i++)g.ghosts.push({x:from+(to-from)*i/7,y:p.y,dir:Math.sign(to-from)||1,age:-i})
  Object.assign(p,{x:to,dir:to===right?-1:1,z:0,vz:0,vx:0,stun:0,bound:0,move:null,caught:null,dash:0,guard:0,safe:45,warp:WAIT})
  for(const e of live){
    if(to===right)e.x=Math.min(e.x,to-100);else e.x=Math.max(e.x,to+100)   // nobody is left behind her
    e.wind=e.rush=0
    e.stun=Math.max(e.stun,kinds[e.character].boss?12:30)
  }
  burst(g,from,p.y,id)
  burst(g,to,p.y,id,live)
  g.warps=(g.warps||0)+1
  g.flash=16;g.shake=8;g.stop=3;g.buffer=null;g.sound='warp'
}
