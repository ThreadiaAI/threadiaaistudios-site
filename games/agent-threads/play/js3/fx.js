export function debris(g,e,kind,d,h=125){
  g.bits.push({kind,who:e.character,turn:0,x:e.x,y:e.y,z:h+e.z,vx:d*(3+g.bits.length%6),vz:kind==='head'?12:7,age:0})
}
export function blood(g,e,d){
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
    b.vz-=.75
    b.age++
    b.turn+=b.vx*.045
    if(b.z<=0){
      b.z=0
      b.vz*=-.32
      b.vx*=.58
      if(b.kind==='drop') b.age=181
    }
  }
  g.bits=g.bits.filter(b=>b.age<(b.kind==='head'||b.kind==='arm'?1500:180))
}
