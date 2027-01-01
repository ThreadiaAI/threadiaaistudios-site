import {faceoff,label,render,icon} from './render.js'
import {beat} from './moves.js'
import {LIFE} from './combat.js'
import {kinds} from './kinds.js'
import {gifts} from './gifts.js'
const cream='#fff2db',gold='#ffc675',red='#ef334b',grey='#adb2bd'
const guide=[
 'Move, sprint|WASD, hold Ctrl|Stick, hold LT','Rush|Forward, twice|Forward, twice','Jump|Space|A','Blade spin|Shift|B',
 'Punch combo|J, four times|X','Kick|K|Y','Knee, sweep|Up or down + K|Up or down + Y','Flying kick|Space, then K|A, then Y',
 'DRAGON KICK|Shift, then K on cue|B, then Y on cue','Blade combo|U, U, U|RT','Take the head|Up + U|Up + RT','Seamripper|I|LT + RT',
 'Guard|Hold Q|LB','Parry|Tap Q as it lands|Tap LB','The Split|Parry a shot, blade out|Same','Bind|E|RB',
 'Pull in|Direction + E|Direction + RB','Disarm|Up + E|Up + RB','Red Thread|Down + E|Down + RB','Spool Drop|Jump, then E|Jump, then RB',
 'Throw|F|L3','Rail kick|O|LT + A','Garrote|G, from behind|R3','CRASHOUT|Any two attacks|Any two attacks','TELEPORT|W, W, S in CRASHOUT|Up, up, down'
]
const story=[
 ['LOOM put her on a moving train for one grey case.','A car full of guards. One man with a shotgun.','She promised herself it was the last one.'],
 ['Somebody followed her home.','Down in the rain, steel knuckles scrape a wall.','Brick laughs at pain. Make him stop.'],
 ['Silk trained beside her, and lost to her.','Now Silk works for the other side,','with two knives built to cut her wire.'],
 ['There was never an auction. It was bait.','Vex knows every move LOOM ever taught her.','He is waiting on the top floor, smiling.'],
 ['A garage in the rain. The lights go out one by one.','Silk brought new friends with two blades each.','She does not plan to lose twice.'],
 ['One red lens on an unfinished roof.','Echo never speaks. He only waits for you to stand still.','So do not stand still.'],
 ['Brick called. He wants a rematch.','Warehouse nine, down by the river.','His crew brought shields. Hit them hard, or from behind.'],
 ['Forty two men in a white marble lobby.','The lights are about to go out.','Something with six rotors is warming up behind the doors.'],
 ['The old mill is burning, and Vex is still inside.','He says he knows every move you have.','Show him one he has never seen.'],
 ['The hand behind every order she ever got.','He took the ninth shuttle, and he wears it on his cane.','Cut the last thread.']
]
// Shown while stage one is being learned: keyboard, controller, touch.
const hints=[
 ['J  PUNCH     K  KICK     WASD  MOVE     FORWARD TWICE  RUSH','X  PUNCH     Y  KICK     STICK  MOVE     FORWARD TWICE  RUSH','FIST and KICK on the right, move on the left'],
 ['U  DRAWS HER BLADE     UP + U  TAKES THE HEAD','RT  DRAWS HER BLADE     UP + RT  TAKES THE HEAD','BLADE to cut. Hold up + BLADE takes the head'],
 ['TAP Q JUST BEFORE A HIT LANDS TO PARRY','TAP LB JUST BEFORE A HIT LANDS TO PARRY','Tap GUARD just before a hit lands to parry'],
 ['E  BINDS THEM IN GOLD THREAD     DOWN + E  CATCHES THREE','RB  BINDS THEM IN GOLD THREAD     DOWN + RB  CATCHES THREE','WIRE binds them. Hold down + WIRE catches three'],
 ['SHIFT SPINS HER BLADE THROUGH THEM, THEN K ON KICK NOW','B SPINS HER BLADE THROUGH THEM, THEN Y ON KICK NOW','SPIN, then KICK when it says KICK NOW'],
 ['CRASHOUT IS FULL!  PRESS ANY TWO ATTACKS TOGETHER, LIKE J + K','CRASHOUT IS FULL!  PRESS ANY TWO ATTACKS TOGETHER, LIKE X + Y','CRASHOUT is full! Hit any two attacks together']
]
const names={jab:'',cross:'',hook:'',elbow:'ELBOW',kick:'',knee:'KNEE',sweep:'SWEEP',flying:'FLYING KICK',throw:'THROW',spin:'',light:'',high:'HIGH CUT',low:'LOW CUT',
 aerial:'AIR CUT',disarm:'DISARM',bind:'BIND',pull:'PULL',swing:'RAIL KICK',dragon:'DRAGON KICK',thread:'RED THREAD',seam:'SEAMRIPPER',spool:'SPOOL DROP',garrote:'GARROTE'}
const rows=[['punch',150,612,480],['kick',650,612,480],['wire',150,654,480],['blade',650,654,480]]
// Which button a tap or click lands on.
export function hot(mode,x,y){
  if(mode==='play')return ''
  if(mode==='controls'||mode==='story')return 'ok'
  if(x>400&&x<880&&y>440&&y<545)return 'ok'
  if(mode==='title'&&y>290&&y<415)return x<640?'prev':'next'
  if(['title','pause'].includes(mode))for(const [key,bx,by,w] of rows)if(x>bx&&x<bx+w&&y>by-28&&y<by+12)return key
  return ''
}
const score=n=>String(Math.round(n)).padStart(6,'0')
export function screen(c,g,mode,{pad,touch,stage=0,count=1,locked=false,wave=0,save={best:{},grade:{}},result,testing,since=99}={}){
  const d=g.data,num=n=>String(n).padStart(2,'0'),way=touch?2:pad?1:0
  render(c,g)
  const p=g.p
  if(mode==='play'){
    label(c,'A.T.',44,57,30)
    c.fillStyle='#07090fb0';c.fillRect(110,24,LIFE*3.14+12,28);c.fillRect(110,52,326,22)
    for(const [i,n] of [p.hp,p.rage?p.rage/4.8:p.meter].entries()){
      c.fillStyle='#353e4e';c.fillRect(116,30+i*22,i?314:LIFE*3.14,i?12:16)
      c.fillStyle=i?(p.meter===100||p.rage?(g.tick%16<8?'#ff7a88':red):red):p.hp<30?(g.tick%24<12?red:'#ff8a6a'):cream
      c.fillRect(116,30+i*22,n*3.14,i?12:16)
    }
    label(c,p.rage?'CRASHOUT  '+Math.ceil(p.rage/60)+(touch?'     HIT CRASH TO TELEPORT':pad?'     UP, UP, DOWN  TO TELEPORT':'     W, W, S  TO TELEPORT'):p.meter===100?(touch?'CRASHOUT READY, HIT ANY TWO':'CRASHOUT READY, ANY TWO ATTACKS'):'CRASHOUT',446,64,17,gold)
    label(c,score(g.score),1236,56,32,cream,'right')
    label(c,d.title+'   '+(g.wave+1)+' / '+d.waves.length,1236,80,16,gold,'right')
    if(g.god)label(c,'INVINCIBLE',574,42,16,gold)
    if(p.plate){c.fillStyle='#cfd6e4';c.fillRect(116,24,p.plate/60*LIFE*3.14,4)}
    // What she is carrying, and how much of it is left.
    const have=[['armor',p.plate/60,p.plate],['needles',Math.min(1,p.needles/14),p.needles],['edge',p.edge/780,Math.ceil(p.edge/60)],['watch',g.watch/480,Math.ceil(g.watch/60)],['heart',+!!p.second,'']].filter(h=>h[1])
    have.forEach(([kind,left,n],i)=>{
      const x=70+i*62,y=112
      c.fillStyle='#07090fc0';c.fillRect(x-27,y-27,54,54);c.fillStyle=gifts[kind].color;c.fillRect(x-27,y+24,54*left,3)
      icon(c,kind,x,y-3,44);if(n!=='')label(c,String(n),x+24,y+20,17,cream,'right')
    })
    if(g.hits>1){
      const kick=Math.max(0,(g.combo-120)/10)
      label(c,String(g.hits),60,236,64+kick*22,g.hits>=15?red:gold)
      label(c,'HITS',62,260,20,cream)
      c.fillStyle=gold;c.fillRect(62,270,g.combo*.7,4)
    }
    const big=g.foes.find(e=>kinds[e.character].boss && e.hp)
    if(big && !g.banner){
      label(c,d.name||'BOSS',640,662,24,cream,'center')
      c.fillStyle='#10131ce0';c.fillRect(338,670,604,18);c.fillStyle=red;c.fillRect(340,672,600*big.hp/big.max,14)
    }
    if(g.banner&&g.foes.some(e=>e.hp)){
      const slide=Math.max(0,g.banner-130)*40+Math.max(0,18-g.banner)*-50
      c.fillStyle='#07090fd8';c.fillRect(0,572,1280,104);c.fillStyle=red;c.fillRect(0,572,1280,4);c.fillRect(0,672,1280,4)
      label(c,d.banner||d.name||'BOSS',640+slide,652,72,cream,'center')
    }else if(g.go){
      if(g.tick%40<28)label(c,'GO  ➜',1180,330,58,gold,'right')
    }else{
      const now=beat(p.spinAge)?'KICK NOW':names[p.move]||''
      if(now)label(c,now,640,150,now==='KICK NOW'?54:40,gold,'center')
    }
    if(stage===0 && !g.banner && !p.rage && g.wave<hints.length){
      const s=hints[p.meter===100?5:Math.min(4,g.wave)][way]
      c.fillStyle='#07090fc8';c.fillRect(300,big?604:664,680,36);label(c,s,640,(big?604:664)+25,19,cream,'center')
    }
    if(stage===count-1 && g.wave===d.waves.length-1 && g.foes.every(e=>!e.hp)){   // the Chairman is down
      const t=Math.min(1,Math.max(...g.foes.map(e=>e.dead))/14)
      c.fillStyle='#07090fb8';c.fillRect(0,250,1280,210);c.fillStyle=gold;c.fillRect(0,250,1280*t,4);c.fillRect(1280-1280*t,456,1280*t,4)
      label(c,'YOU WON',640,420,Math.round(250-90*t),gold,'center')
    }
    if(!touch)label(c,pad?'START  Pause':'ESC  Pause',44,705,16,grey)
    return
  }
  c.fillStyle=mode==='gate'?'#080b15fa':mode==='story'?'#05070ef0':'#070a14dc';c.fillRect(0,0,1280,720)
  const center=(s,y,size,color=cream)=>label(c,s,640,y,size,color,'center')
  if(mode==='controls'){
    center('MOVES',74,46,gold)
    if(!touch)for(const x of [60,670]){label(c,'KEYBOARD',x+176,112,14,grey);label(c,'CONTROLLER',x+402,112,14,grey)}
    guide.forEach((s,i)=>{
      const [name,key,button]=s.split('|'),x=i<13?60:670,y=140+i%13*41
      label(c,name,x,y,19,name===name.toUpperCase()?red:gold)
      label(c,touch?key.replace(/\bU\b/g,'Blade').replace(/\bE\b/g,'Wire').replace(/\bK\b/g,'Kick').replace(/\bJ\b/g,'Fist').replace(/\bQ\b/g,'Guard').replace('Shift','Spin').replace('Space','Jump').replace('WASD, hold Ctrl','Left pad, push far').replace(/^I$/,'Cut').replace(/^O$/,'Rail').replace(/^F$/,'Throw').replace(/^G,/,'Neck,').replace(/^W, W, S.*/,'Crash, then Crash again'):key,x+176,y,19)
      if(!touch)label(c,button,x+402,y,19)
    })
    center(touch?'TAP TO GO BACK':pad?'A   BACK':'ENTER   BACK          M   SOUND',690,20,gold)
    return
  }
  if(mode==='story'){
    faceoff(c,d.boss,Math.min(1,since/26))
    center('STAGE '+num(stage+1),150,26,gold);center(d.title,226,d.title.length>18?64:76)
    story[stage].forEach((s,i)=>{const a=Math.max(0,Math.min(1,(since-24-i*34)/24));c.globalAlpha=a;center(s,330+i*46,27);c.globalAlpha=1})
    if(since%60<42)center(touch?'TAP TO FIGHT':pad?'A   FIGHT':'ENTER   FIGHT',620,26,gold)
    return
  }
  if(mode==='title')faceoff(c,d.boss)
  for(let i=0;i<16;i++){
    c.beginPath();c.moveTo(0,550+i*8);c.bezierCurveTo(250,520-i*21,945,120+i*20,1280,70+i*9)
    c.strokeStyle='#cf213643';c.lineWidth=1.5;c.stroke()
  }
  if(mode==='victory'){   // gold needles come down like rain
    const sun=c.createRadialGradient(640,170,20,640,170,620);sun.addColorStop(0,'#ffc56859');sun.addColorStop(1,'#ffc56800');c.fillStyle=sun;c.fillRect(0,0,1280,720)
    for(let i=0;i<70;i++){const x=(i*197+since*.5)%1320-20,y=(i*131+since*(3+i%5))%780-30;c.beginPath();c.moveTo(x,y);c.lineTo(x-4,y+26);c.strokeStyle=i%4?'#ffc56899':'#ef334b99';c.lineWidth=1.5+i%3;c.stroke()}
  }
  if(mode!=='pause')center('A G E N T     T H R E A D S',mode==='victory'?66:120,mode==='victory'?28:34,gold)
  const id=d.title,best=save.best[id]
  const [title,sub,action]={
    gate:['18+','Graphic violence, blood and decapitation','I AM 18 OR OLDER'],
    title:[d.title,'◄     STAGE '+num(stage+1)+' OF '+num(count)+'   ·   '+d.place+'     ►',locked?'LOCKED':wave?'CONTINUE, ROUND '+(wave+1):'FIGHT'],
    clear:[d.name+' IS DOWN','STAGE CLEARED','NEXT STAGE'],
    pause:['PAUSED',d.title+'   ·   ROUND '+(g.wave+1)+' OF '+d.waves.length,'RESUME'],
    death:['FALLEN','Back to round '+(g.wave+1)+' with full health','GET UP'],
    victory:['YOU WON','ALL TEN STAGES CLEARED     “Last job. I’m done.”','BACK TO TITLE']
  }[mode]
  const ends=mode==='clear'||mode==='victory'
  center(title,ends?216:322,mode==='victory'?118+Math.max(0,20-since)*5:mode==='gate'?156:title.length>18?64:title.length>14?72:86,mode==='death'?red:mode==='victory'?gold:cream)
  if(ends && result){
    if(sub)center(sub,258,24,gold)
    const shown=Math.min(1,since/50)
    label(c,result.grade,300,408,168,result.grade==='S'?gold:result.grade==='C'?grey:red,'center')
    ;[['SCORE',score(g.score*shown)],['BEST COMBO',g.best+' HITS'],['CLEAN CUTS',g.heads],['FALLS',g.falls],['TIME',Math.floor(g.time/3600)+':'+num(Math.floor(g.time/60)%60)]].forEach(([a,b],i)=>{label(c,a,470,300+i*31,21,gold);label(c,String(b),880,300+i*31,24,cream,'right')})
    if(result.record&&since>50)label(c,'NEW BEST',900,300,20,red)
  }else center(sub,393,24)
  if(mode==='title'){
    if(best)center('BEST  '+score(best)+'     GRADE  '+(save.grade[id]||'C'),426,20,gold)
    else if(locked)center('Beat stage '+num(stage)+' to open this one',426,20,grey)
  }
  c.fillStyle=locked&&mode==='title'?'#3a3f4b':red;c.fillRect(400,457,480,73)
  center(action,508,34)
  center(touch?'TAP':pad?'A':'ENTER',560,16,grey)
  if(mode==='pause'){   // what every pickup does
    const list=Object.entries(gifts).filter(([k,v])=>v.line&&k!=='file')
    list.forEach(([k,v],i)=>{
      const x=92+i%4*290,y=48+Math.floor(i/4)*66
      c.fillStyle='#0a0e18e6';c.fillRect(x-34,y-30,280,60);icon(c,k,x,y,44)
      label(c,v.words,x+32,y-6,16,v.color)
      const w=v.line.split(' ');let row='',n=0
      for(const s of w){if((row+s).length>31){label(c,row,x+32,y+11+n++*15,14,cream);row=''}row+=s+' '}
      label(c,row,x+32,y+11+n*15,14,cream)
    })
  }
  if(['title','pause'].includes(mode)){
    const say=(key,words)=>touch?words:(pad?{punch:'X',kick:'Y',wire:'RB',blade:'RT'}:{punch:'C',kick:'V',wire:'E',blade:'U'})[key]+'    '+words
    const text={punch:'Moves and controls',kick:'Blood and gore:  '+(g.gore?'ON':'OFF'),wire:'Difficulty:  '+(g.easy?'EASY':'NORMAL'),blade:mode==='pause'?'Quit to title':wave?'Start this stage over':''}
    for(const [key,x,y,w] of rows)if(text[key]){
      c.fillStyle='#0a0e18cc';c.fillRect(x,y-27,w,36);label(c,say(key,text[key]),x+w/2,y-2,20,gold,'center')
    }
    if(testing)center('SHIFT / B   Invincible   '+(g.god?'ON':'OFF'),700,18,gold)
  }
  if(mode==='gate')center('If you are under 18, close this page.',632,20,grey)
}
