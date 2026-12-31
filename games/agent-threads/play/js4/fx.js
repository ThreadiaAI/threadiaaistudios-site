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
export function blood(g,e,d){
  if(kinds[e.character]?.machine)return sparks(g,e,d,18)
  if(!g.gore)return
  for(let i=0;i<19;i++){
    debris(g,e,'drop',d,110+i*3)
    const b=g.bits.at(-1)
    b.vz=i%11-3
    b.vx*=.4+i%7*.28
  }
  g.marks.push({x:e.x+62*d,y:e.y,wall:385-(g.tick%80)})
}
export function physics(g){
  for(const b of g.bits){
    b.x+=b.vx
    b.z+=b.vz
    b.vz-=b.kind==='smoke'?.02:.75
    b.age++
    b.turn+=b.vx*.045
    if(b.z<=0){
      b.z=0
      b.vz*=-.32
      b.vx*=.58
      if(b.kind==='drop'||b.kind==='spark') b.age=181
    }
  }
  g.bits=g.bits.filter(b=>b.age<(b.kind==='head'||b.kind==='arm'?1500:180))
}
