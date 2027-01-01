import {kinds} from './kinds.js'
export function debris(g,e,kind,d,h=125){
  g.bits.push({kind,who:e.character,turn:0,x:e.x,y:e.y,z:h+e.z,vx:d*(3+g.bits.length%6),vz:kind==='head'?12:7,age:0})
}
// A knock on metal, or a machine coming apart.
export function sparks(g,e,d,n=12){
  const h=kinds[e.character]?.fly?10:130
  for(let i=0;i<n;i++){
    debris(g,e,'spark',d,h+i%4*5)
    const b=g.bits.at(-1)
    b.vz=i%9-1;b.vx*=.5+i%5*.4;b.age=130+i%4*6
  }
}
export function smoke(g,e){
  for(let i=0;i<14;i++){
    debris(g,e,'smoke',i%2?1:-1,20+i*13)
    Object.assign(g.bits.at(-1),{vx:Math.sin(i*2.3)*3,vz:1.4+i%3,age:126+i%5*3})
  }
}
export function blood(g,e,d,power=1){
  if(kinds[e.character]?.machine)return sparks(g,e,d,18)
  if(!g.gore)return
  const low=kinds[e.character]?.low,h=low?55:135
  for(let i=0;i<20+power*9;i++){
    debris(g,e,'drop',d,(low?30:100)+i%20*3)
    const b=g.bits.at(-1)
    b.vz=i%13-3
    b.vx*=.3+i%9*.3
    b.size=2+i*7%5
  }
  const q=g.tick+e.x|0
  gush(g,e,power>=2?'burst':power>1?'spray':'splash',d,h,power>=2?.95:power>1?.8:.38)
  if(power>=2)gush(g,e,'spray',d,h+24,1.05)
  mark(g,{x:e.x+(50+q%50)*d,y:e.y+q%14-7,kind:['puddle','spatter','streak'][q%3],size:.32+power*.2,dir:d,wall:power>1?300+q%110:0})
}
// A painted burst of blood in the air.
export function gush(g,e,kind,d,h,size){
  (g.gushes||=[]).push({kind,x:e.x+d*12,y:e.y,z:h+e.z,d,size,age:0})
}
// What is left on the floor and the wall. The oldest fades out of the list so a long stage stays fast.
export function mark(g,m){
  g.marks.push(m)
  if(g.marks.length>70)g.marks.shift()
}
// Wet pieces, for a blade that goes all the way through.
export function meat(g,e,d,n){
  if(!g.gore||kinds[e.character]?.machine)return
  for(let i=0;i<n;i++){
    debris(g,e,'meat',d,120+i*9)
    Object.assign(g.bits.at(-1),{vx:d*(1.5+i*1.7)*(i%3?1:-.6),vz:5+i*3%7,piece:i%5,size:.55+i%3*.22,turn:i})
  }
}
export function physics(g){
  for(const s of g.gushes||[])s.age++
  if(g.gushes)g.gushes=g.gushes.filter(s=>s.age<16)
  for(const b of g.bits){
    b.x+=b.vx
    b.z+=b.vz
    b.vz-=b.kind==='smoke'?.02:.75
    b.age++
    b.turn+=b.vx*.045
    if(g.gore&&['head','arm'].includes(b.kind)){   // it bleeds the whole way
      if(b.z>6&&b.age%2)g.bits.push({kind:'drop',who:b.who,turn:0,x:b.x,y:b.y,z:b.z,vx:b.vx*.45,vz:b.vz*.3,age:60,size:3+b.age%3})
      else if(b.z<=6&&b.age%6===0&&Math.abs(b.vx)>.7)mark(g,{x:b.x,y:b.y+12,kind:'spatter',size:.34,dir:1,wall:0})
    }
    if(b.z<=0){
      b.z=0
      b.vz*=-.32
      b.vx*=.58
      if(b.kind==='drop'||b.kind==='spark') b.age=181
    }
  }
  g.bits=g.bits.filter(b=>b.age<(b.kind==='head'||b.kind==='arm'?1500:b.kind==='meat'?900:180))
}
