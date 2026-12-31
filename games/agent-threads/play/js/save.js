// Everything here stays on the player's own device. Private windows may refuse to store it, so every call is allowed to fail.
const KEY='agent-threads-game'
let data={}
try{data=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
data={adult:false,open:1,easy:false,gore:true,best:{},grade:{},at:null,...data}
export const save=data
export function store(change){
  Object.assign(data,change)
  try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}
}
