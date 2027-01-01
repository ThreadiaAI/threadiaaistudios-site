import {clamp,LIFE} from './combat.js'
import {kinds} from './kinds.js'
import {pop} from './score.js'
import {wound} from './combat.js'
// Everything she can pick up. words: what pops up. line: what the pause screen says.
export const gifts={
  health:{words:'HEALTH',color:'#ffc568'},
  rage:{words:'FULL CRASHOUT',color:'#ff5a66',line:'Fills the CRASHOUT bar',take(g,p){if(p.rage)p.rage=480;else p.meter=100}},
  armor:{words:'ARMOR',color:'#cfd6e4',line:'Takes the next 60 damage for her',take(g,p){p.plate=60}},
  needles:{words:'GOLD NEEDLES',color:'#ffd873',line:'Your next 14 punches also throw a needle',take(g,p){p.needles=Math.min(28,(p.needles||0)+14)}},
  bomb:{words:'THREAD BOMB',color:'#ffd873',line:'Hurts and ties up everyone on the screen',take(g){
    for(const e of [...g.foes])if(e.hp&&!e.enter&&e.x>g.camera&&e.x<g.camera+1280){
      wound(g,e,kinds[e.character].boss?35:25,Math.sign(e.x-g.p.x)||1)
      if(e.hp){e.stun=Math.max(e.stun,kinds[e.character].boss?100:230);e.bound=e.stun;e.wind=e.rush=0}
    }
    g.shake=12;g.stop=6;g.sound='finish'}},
  watch:{words:'SLOW TIME',color:'#9fd4ff',line:'Everyone but her moves at half speed',take(g){g.watch=480}},
  edge:{words:'RAZOR EDGE',color:'#eef3fb',line:'Her blade cuts twice as deep',take(g,p){p.edge=780}},
  heart:{words:'SECOND CHANCE',color:'#ffc568',line:'If she falls, she gets right back up',take(g,p){p.second=true}},
  file:{words:'LOOM FILE  +2500',color:'#ffc568',line:'Points',take(g){g.score+=2500;g.files=(g.files||0)+1}}
}
export function give(g,kind,x,y,heal=0){
  g.items.push({kind,x:clamp(x,g.camera+140,g.camera+1140),y:clamp(y,...g.data.floor),heal,age:0})
}
export function items(g){
  g.items=g.items.filter(s=>{
    s.age++
    if(s.age<14 || Math.abs(s.x-g.p.x)>62 || Math.abs(s.y-g.p.y)>46)return true
    const it=gifts[s.kind]
    if(s.kind==='health'){
      const got=Math.min(LIFE-g.p.hp,s.heal)
      g.p.hp+=got
      if(!got)g.score+=250
      pop(g,s.x,s.y-120,got?'+'+got+' HEALTH':'+250',it.color)
      g.sound='heal'
    }else{
      g.sound='heal'
      it.take(g,g.p)
      pop(g,s.x,s.y-120,it.words,it.color)
      g.taken_gifts=(g.taken_gifts||0)+1
    }
    return false
  })
  for(const s of g.pops)s.age++
  g.pops=g.pops.filter(s=>s.age<54)
}
// Her gold needles fly straight and stop in the first man they meet.
export function darts(g){
  g.darts=g.darts.filter(s=>{
    s.x+=s.v
    if(s.burst){   // from the teleport: every direction, through everybody
      s.y+=s.vy;s.h+=s.vh;s.age++
      for(const e of g.foes){
        const top=kinds[e.character].low?10:120
        if(!e.hp||e.enter||Math.abs(s.x-e.x)>34||s.h-e.z>top||s.h-e.z<-125||s.hit?.includes(e))continue
        if(e.burst!==s.burst){e.burst=s.burst;e.pins=0}
        if(e.pins>1)continue
        e.pins++;(s.hit||=[]).push(e)
        wound(g,e,14,Math.sign(s.v)||1)
      }
      return s.age<60&&s.x>g.camera-40&&s.x<g.camera+1320&&s.h<620&&s.h>-150
    }
    const e=g.foes.find(e=>e.hp&&!e.enter&&Math.abs(s.x-e.x)<30&&Math.abs(s.y-e.y)<40)
    if(e){wound(g,e,14,Math.sign(s.v));e.stun=Math.max(e.stun,8);return false}
    return s.x>g.camera&&s.x<g.camera+1280
  })
}
