export const pop=(g,x,y,text,color='#fff2db')=>g.pops?.push({x,y,text,color,age:0})
export function scored(g,e,damage,name,head){
  g.hits=(g.hits||0)+1
  g.combo=130
  g.best=Math.max(g.best||0,g.hits)
  let n=damage*10*(1+Math.min(20,g.hits-1)*.1)
  if(!e.hp)n+=e.max*8
  if(head){n+=500;g.heads=(g.heads||0)+1;pop(g,e.x,e.y-250,'CLEAN CUT','#ff5a66')}
  else if(name==='dragon')pop(g,e.x,e.y-250,'DRAGON KICK','#ffc568')
  g.score=Math.round((g.score||0)+n)
}
// S asks for a clean run: no falls and most of her health kept.
export function grade(g){
  const n=g.falls*2+(g.taken>110)+(g.taken>220)+(g.taken>340)+(g.best<10)
  return ['S','A','B','C'][Math.min(3,n)]
}
