export const phase=e=>e.hp<=e.max/2?2:1
export function reload(e){
  if(phase(e)===2 && !e.second){
    e.second=true
    return 8
  }
  e.second=false
  return 56
}
