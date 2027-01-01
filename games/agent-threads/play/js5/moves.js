// Damage, reach, contact tick, duration, impact weight
export const moves = {
  jab:[5,100,3,13,3], cross:[6,108,3,13,3], hook:[8,107,4,15,4], elbow:[14,112,5,21,6],
  kick:[12,134,6,23,5], knee:[15,89,4,20,5], sweep:[11,141,6,24,5],
  flying:[18,162,5,24,6], throw:[20,87,8,30,7], spin:[13,78,0,16,3],
  light:[10,175,4,16,4], high:[16,175,6,23,6], low:[14,183,6,22,6], aerial:[21,180,5,25,7],
  disarm:[5,520,6,26,4], bind:[4,470,5,24,3], pull:[7,495,7,26,4],
  swing:[24,190,15,34,7], dragon:[42,188,5,34,8], thread:[13,560,12,36,6],
  seam:[22,310,6,31,7], spool:[23,235,7,30,7], garrote:[30,96,9,32,8]
}
export const blades = new Set(['light','high','low','aerial','seam','spin'])
export const wires = new Set(['disarm','bind','pull','swing','thread','spool','garrote'])
export const beat = ticks => ticks >= 16 && ticks <= 27
export function choose(p,key,x,y){
  if(key==='kick') return beat(p.spinAge)?'dragon':p.z?'flying':y>0?'sweep':y<0?'knee':'kick'
  if(key==='punch') return ['jab','cross','hook','elbow'][p.chain]
  if(key==='blade') return p.z?'aerial':y<0?'high':y>0?'low':['light','high','low'][p.cut]
  if(key==='wire') return p.z?'spool':y<0?'disarm':y>0?'thread':x?'pull':'bind'
  return key
}
