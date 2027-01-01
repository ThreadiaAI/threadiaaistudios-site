import {wires,blades,moves} from './moves.js'
import {kinds} from './kinds.js'
import {gifts} from './gifts.js'
import {FLY,BURN} from './fire.js'
const v='?v='+new URL(import.meta.url).pathname.split('/').at(-2)   // each release has its own folder name, so no browser mixes old lists with new code
let atlas={}
const pics={}
async function picture(src){
  const image=new Image()
  image.src=src+v
  await image.decode()
  return image
}
export async function loadArt(done=()=>{}){
  atlas=await (await fetch('atlas.json'+v)).json()
  await Promise.all([
    ...Object.values(atlas).map(async a=>{a.image=await picture(a.src);done()}),
    get('title_at').then(done)
  ])
}
const asked={}
const get=n=>asked[n]||=picture('art/'+n+'.webp').then(p=>pics[n]=p).catch(e=>{delete asked[n];throw e})
// Only the stage about to be played has to be here. The others come in quietly behind it.
export const ready=d=>!!(pics[d.bg]&&pics[d.door])
export const loadStage=d=>Promise.all([get(d.bg),get(d.door),get('title_'+d.boss)])
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
function oval(c,color,x,y,w,h){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
}
function line(c,color,w,...pts){
  c.beginPath();c.strokeStyle=color;c.lineWidth=w
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.stroke()
}
export function label(c,s,x,y,size,color='#f6edda',align='left'){
  c.fillStyle=color;c.font=size>=22?size+'px Anton, Impact, sans-serif':'700 '+size+'px "Inter Tight", Arial, sans-serif';c.textAlign=align;c.fillText(s,x,y)
}
const dark='#10131c', red='#ff3544', gold='#ffc568'
// The painted car is 1536 by 1024. Every second copy is mirrored so the seams meet.
const Z=.82, TOP=-127, TILE=1536*Z
const panes=[[72,220],[376,223],[671,238],[986,220],[1283,215]]
function train(c,g){
  rect(c,'#0a0f18',-20,-20,1320,760)
  const plate=g.data.bg||'bg',riding=plate==='bg'
  const sway=riding?Math.sin(g.tick*.045)*1.5:0
  if(pics[plate])for(let i=Math.floor(g.camera/TILE);i*TILE-g.camera<1300;i++){
    c.save()
    c.translate(i*TILE-g.camera,TOP+sway)
    if(i%2){c.translate(TILE,0);c.scale(-1,1)}
    c.scale(Z,Z)
    c.drawImage(pics[plate],0,0)
    c.globalCompositeOperation='lighter'
    if(riding)for(const [n,[x,w]] of panes.entries()){
      c.save();c.beginPath();c.rect(x,300,w,158);c.clip()
      for(let k=0;k<5;k++){
        const speed=(i%2?-1:1)*(9+k*5),span=900+k*170
        const at=(((n*310+k*270-g.tick*speed)%span)+span)%span-200
        rect(c,k%2?'#ff9a4a30':'#7fb4ff26',x+at,318+k*27,120+k*50,2+k%3)
      }
      c.restore()
    }
    c.restore()
  }
  if(g.gate&&pics[g.data.door])door(c,g)
  if(plate==='bg3')rect(c,'#ff1830'+Math.round(10+10*Math.sin(g.tick*.06)).toString(16).padStart(2,'0'),-20,-20,1320,760)
  if(g.data.sky==='ember')for(let i=0;i<46;i++){
    const x=(((i*173+g.tick*(.6+i%4*.4)-g.camera*.5)%1340)+1340)%1340-20,y=((i*97-g.tick*(1+i%3*.7))%700+700)%700
    oval(c,i%3?'#ff8a3acc':'#ffd27acc',x+Math.sin(g.tick*.05+i)*9,y,1.5+i%3,1.5+i%3)
  }
  if(g.data.sky==='ember')rect(c,'#ff3a10'+Math.round(12+8*Math.sin(g.tick*.13)+5*Math.sin(g.tick*.31)).toString(16).padStart(2,'0'),-20,-20,1320,760)
  if(['gold','dust','moon'].includes(g.data.sky))for(let i=0;i<26;i++)oval(c,'#ffd98a'+(i%2?'55':'88'),(i*197+g.tick*(.3+i%3*.2)-g.camera*.3)%1320+(((i*197+g.tick*(.3+i%3*.2)-g.camera*.3)%1320)<0?1320:0)-20,(i*83+Math.sin(g.tick*.02+i)*22)%430,1.6+i%2,1.6+i%2)
  const shade=c.createLinearGradient(0,0,0,110)
  shade.addColorStop(0,'#05070ed8');shade.addColorStop(1,'#05070e00')
  rect(c,shade,-20,-20,1320,130)
  const low=c.createLinearGradient(0,640,0,720)
  low.addColorStop(0,'#05070e00');low.addColorStop(1,'#05070ee0')
  rect(c,low,-20,640,1320,100)
}
function door(c,g){
  const x=g.gate.x-g.camera-165,y=128,w=330,h=328,pic=pics[g.data.door],o=g.gate.open
  if(x>1300||x<-360)return
  c.drawImage(pic,x,y,w,h)
  if(!o)return
  const ix=x+w*.13,iy=y+h*.155,iw=w*.74,ih=h*.815,half=iw/2,sx=pic.width/w,sy=pic.height/h
  const deep=c.createLinearGradient(0,iy,0,iy+ih)
  deep.addColorStop(0,'#030409');deep.addColorStop(1,'#1b1420')
  c.save();c.beginPath();c.rect(ix,iy,iw,ih);c.clip()
  rect(c,deep,ix,iy,iw,ih)
  for(const side of [0,1]){
    const from=ix+side*half,shift=(side?1:-1)*half*o*.86
    c.drawImage(pic,(from-x)*sx,(iy-y)*sy,half*sx,ih*sy,from+shift,iy,half,ih)
  }
  c.restore()
}
function heroPose(a){
  if(a.stun)return 'hurt'
  const m=a.move
  if(m){
    const [, ,contact,end]=moves[m],t=a.age
    if(m==='spin')return 'spin'
    if(m==='dragon')return t<4?'spin':t>end-5?'idle':'dragon'
    if(m==='throw')return t<contact?'pull':t>end-6?'idle':'throw'
    if(['disarm','pull','thread'].includes(m))return t<contact+3?'wire':t>end-4?'idle':'pull'
    if(wires.has(m))return m==='bind'?'wire':m
    if(blades.has(m))return t<contact-1?(m==='aerial'?m:'cock'):t>end-3&&m!=='aerial'?'ready':t>contact+7&&m!=='aerial'&&m!=='seam'?'after':m   // wind up, cut, follow through
    return t<contact-2||t>end-4?'idle':m==='flying'?'dragon':m
  }
  if(a.guard||a.split||a.flash)return a.draw||a.split?'parry':'guard'
  if(a.z)return 'jump'
  if(a.draw&&(a.dash||a.walk))return a.run||a.dash?'runs':'ready'
  if(a.dash)return 'run'
  if(a.walk)return a.run?(a.clock%16<8?'run':'w1'):'w'+(1+Math.floor(a.clock/6)%4)
  if(a.rage>445)return 'rage'
  return a.draw?'ready':'idle'
}
function foePose(a,frames){
  const k=kinds[a.character],bare=frames.bare?'bare':'bound'
  if(a.dead){
    if(a.headless)return a.dead<44?'kneel_headless':'down_headless'
    return a.dead<12?'hurt':a.dead<24?'kneel':'down'
  }
  if(a.stun)return a.bound&&frames.bound?'bound':'hurt'
  if(a.rush)return frames.special?'special':a.rush%10<5?'strike':'windup'
  if(!k.gun||(k.lob&&!a.melee)){
    if(a.wind)return a.armed?'windup':bare
    if(a.fire)return a.special?'special':a.armed?'strike':bare
  }else{
    if(a.wind)return !a.melee?'aim':a.wind<9?'strike':'idle'
    if(a.fire)return a.melee?'strike':'aim'
  }
  if(!a.armed)return bare
  if(a.character==='boss' && a.cool>38)return 'reload'
  return a.walk && a.clock%24<12?'walk1':'idle'
}
function thread(c,color,pts){
  line(c,color+'44',9,...pts);line(c,color,3,...pts);line(c,'#fff8e6',1,...pts)
}
export function drawActor(ctx,actor){
  const c=ctx,a=actor,hero=a.character==='at',set=atlas[a.character],s=set.scale
  let pose=hero?heroPose(a):foePose(a,set.frames),lean=0
  if(!set.frames[pose]){
    if(a.character==='boss'){pose='reload';lean=-.16}   // the boss has no painted hurt pose
    else pose={kneel:'hurt',strike:'aim',special:'strike',windup:'aim',bound:'hurt'}[pose]
    if(!set.frames[pose])pose='idle'
  }
  const [x,y,w,h,ax,ay,hx,hy]=set.frames[pose]
  const [, ,contact,end]=moves[a.move]||[0,0,0,1]
  const fallen=pose.startsWith('down')
  c.save()
  c.translate(a.x,a.y)
  if(a.enter)c.globalAlpha=Math.min(1,(78-a.enter)/30)
  const fly=kinds[a.character]?.fly
  if(fallen && a.gore && !kinds[a.character]?.machine){
    const r=Math.min(1,(a.dead-20)/90)
    splat(c,'pool',a.headless?-60*a.dir:0,4,(a.headless?.34+.72*r:.24+.5*r),a.dir,.95,.42)
  }else oval(c,'#02040a88',0,0,fallen?110:72,12)
  const lift=a.move==='dragon'&&pose==='dragon'?52:a.move==='flying'?18:0
  const step=a.walk&&!a.move?Math.abs(Math.sin(a.clock*Math.PI/(a.run?8:11)))*5:0
  c.translate(0,-a.z-lift-step)
  c.scale(pose==='spin'&&a.age%8>=4?-a.dir:a.dir,1)
  if(a.move && a.move!=='spin' && !wires.has(a.move))c.translate(14*Math.sin(Math.min(1,a.age/end)*Math.PI),0)
  if(a.stun && !a.dead)c.translate(Math.sin(a.stun*2.4)*3,0)
  if(lean)c.rotate(lean)
  if(!a.dead && !a.move && !a.walk)c.scale(1,1+.011*Math.sin(a.clock*.08+a.max))
  if(hero && a.rage){c.shadowColor=red;c.shadowBlur=26}
  if(a.character==='vex'){c.shadowColor='#e8efff';c.shadowBlur=9}   // a cold edge so the black blade reads in the dark
  const wet=!hero&&a.gore&&!kinds[a.character]?.machine&&(a.dead||a.hp<=a.max*.55)
  c.drawImage(wet?bloodied(a.character):set.image,x,y,w,h,-ax*s,-ay*s,w*s,h*s)
  c.shadowBlur=0
  if(a.headless&&a.gore&&set.neck?.[pose]&&a.dead<120)fountain(c,a,set.neck[pose],ax,ay,s,fallen)
  if(hero&&a.stain&&a.gore!==false&&set.blades?.[pose])wetBlade(c,a,set.blades[pose],ax,ay,s)
  if(hero && a.rage)for(const [wx,wy] of set.wrists[pose]||[]){
    const bx=(wx-ax)*s,by=(wy-ay)*s
    oval(c,'#ff203066',bx,by,13,13);oval(c,'#ff2a3c',bx,by,7,6);oval(c,'#ffd0c8',bx,by-1,3.4,2)
  }
  if(hx!==undefined && wires.has(a.move)){
    const px=(hx-ax)*s,py=(hy-ay)*s,color=a.rage?red:gold
    if(a.move==='swing')thread(c,color,[px,py,(a.anchor-a.x)*a.dir,72-a.y+a.z])
    else{
      const pts=[px,py]
      for(const e of a.links||[])pts.push((e.x-a.x)*a.dir,e.y-a.y+a.z-(a.move==='garrote'?168:kinds[e.character].fly?0:kinds[e.character].low?60:120)-e.z)
      if(pts.length===2)pts.push(px+Math.min(260,moves[a.move][1])*Math.min(1,a.age/contact),py)
      thread(c,color,pts)
    }
  }
  if(a.move==='spin'){   // the blade sweeps a full circle around her
    const turn=a.age*.95,hot=a.rage?'#ff5a66':'#fff6e4'
    for(let i=0;i<9;i++){
      c.globalAlpha=.75*(1-i/9)
      c.beginPath();c.ellipse(0,-112,170,44,-.08,turn-i*.3-.32,turn-i*.3);c.strokeStyle=hot;c.lineWidth=15-i*1.5;c.stroke()
    }
    c.globalAlpha=1
  }
  if(a.dash)for(let i=0;i<7;i++)line(c,(a.rage?red:gold)+'88',2+i%3,-40-i*9,-196+i*27,-150-i*37%90,-196+i*27)
  if(blades.has(a.move) && a.move!=='spin' && a.age>=contact-1 && a.age<contact+6){
    const k=(a.age-contact+1)/7,m=a.move,r=m==='seam'?235:190
    const turn={light:0,high:-.35,low:.45,aerial:.9,seam:-.6}[m]
    c.globalAlpha=1-k;c.translate(34,m==='low'?-70:-125);c.rotate(turn)
    c.beginPath();c.ellipse(0,0,r,r*.5,0,-1.1,1.1);c.ellipse(-10,0,r,r*.44,0,1.1,-1.1,true)
    c.fillStyle=a.rage?'#ff5a66':'#fff6e4';c.fill();c.globalAlpha=1
  }
  const own=kinds[a.character]
  if(own?.whip && a.fire && !a.stun && !a.dead){   // the chain at full stretch, ball and all
    const x0=(w-ax)*s-8,y0=-own.muzzle,x1=Math.max(x0+20,own.reach*(a.fire>7?.75:1)),n=15
    for(let i=0;i<=n;i++){
      const q=i/n,px=x0+(x1-x0)*q,py=y0+Math.sin(q*Math.PI)*(a.fire<5?16:-9)+q*26
      c.beginPath();c.ellipse(px,py,7,i%2?3:5,.15,0,Math.PI*2);c.strokeStyle='#0c0e14';c.lineWidth=5;c.stroke();c.strokeStyle='#c3cad6';c.lineWidth=2.4;c.stroke()
    }
    const by=y0+26
    for(let i=0;i<8;i++){const q=i/8*Math.PI*2+.2;line(c,'#0c0e14',6,x1,by,x1+Math.cos(q)*27,by+Math.sin(q)*27);line(c,'#aab2c0',3,x1,by,x1+Math.cos(q)*25,by+Math.sin(q)*25)}
    oval(c,'#0c0e14',x1,by,18,18);oval(c,'#4b5260',x1,by,15,15);oval(c,'#8d96a6',x1-4,by-5,5,4)
  }
  if(pose==='aim' && a.fire>5){
    const mx=(w-ax)*s,my=-(kinds[a.character].muzzle||0)
    oval(c,'#ff9a3caa',mx+18,my,a.character==='boss'?46:28,a.character==='boss'?22:13)
    oval(c,'#fff3c4',mx+10,my,a.character==='boss'?26:15,a.character==='boss'?11:7)
  }
  if(a.bound && !a.dead)for(let i=0;i<4;i++)thread(c,hero?'#dfe6f2':gold,fly||own?.low?[-40,-52+i*12,40,-46+i*12]:[-34,-150+i*17,34,-140+i*17])
  if(hero && a.edge && blades.has(a.move)){c.globalAlpha=.3;oval(c,'#dff0ff',60,-120,90,60);c.globalAlpha=1}
  c.restore()
}
function piece(c,b){
  const set=atlas[b.who]?.frames[b.kind]?atlas[b.who]:atlas.guard,[x,y,w,h]=set.frames[b.kind],s=set.scale
  c.drawImage(set.image,x,y,w,h,-w*s/2,-h*s/2,w*s,h*s)
}
// One painted piece of blood, centred. flat squashes it onto the floor.
function splat(c,kind,x,y,size,dir,alpha,flat){
  const set=atlas.gore,f=set?.frames[kind]
  if(!f)return
  c.save();c.translate(x,y);c.scale(size*dir,size*flat);c.globalAlpha*=alpha
  c.drawImage(set.image,f[0],f[1],f[2],f[3],-f[2]/2,-f[3]/2,f[2],f[3]);c.restore()
}
// The same man after he has been cut: blood worked into his clothes. Made once, the first time he bleeds.
const soaked={}
function bloodied(who){
  if(soaked[who])return soaked[who]
  const set=atlas[who],src=set.image,o=document.createElement('canvas');o.width=src.width;o.height=src.height
  const c=o.getContext('2d');c.drawImage(src,0,0);c.globalCompositeOperation='source-atop'
  for(const [n,[x,y,w,h,ax]] of Object.entries(set.frames)){
    if(n==='head'||n==='arm')continue
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
    const down=n.startsWith('down'),cx=x+(down?w*.36:ax),cy=y+(down?h*.45:h*(n.startsWith('kneel')?.42:.3))
    c.translate(cx,cy);splat(c,'splash',4,6,.36,1,.86,1);splat(c,'spatter',-6,34,.5,1,.95,1.5)
    if(!down){c.rotate(1.35);splat(c,'streak',46,2,.4,1,.82,1)}
    c.restore()
  }
  return soaked[who]=o
}
// The neck after the cut: it pumps, then it only runs.
function fountain(c,a,[nx,ny],ax,ay,s,fallen){
  const t=a.dead-(fallen?44:12),life=fallen?76:32,beat=.5+.5*Math.sin(a.dead*.55),k=Math.max(0,1-t/life)*(fallen?.42:1)
  const f=atlas.gore?.frames.jet
  if(!f||t<0||k<=.03)return
  c.save();c.translate((nx-ax)*s,(ny-ay)*s)
  for(const [turn,side,m] of fallen?[[-1.25,-1,1]]:[[-.45,1,1],[-.2,-1,.8],[-.75,1,.62]]){
    c.save();c.rotate(turn*side+Math.sin(a.dead*.9+m*9)*.09);const z=(.3+.38*beat)*k*m+.1;c.scale(z*side,z*1.15)
    c.drawImage(atlas.gore.image,f[0],f[1],f[2],f[3],-f[2]*.1,-f[3],f[2],f[3]);c.restore()
  }
  c.restore()
}
// Blood on NEEDLE, from the guard to the tip, and the drip at the end.
function wetBlade(c,a,[gx,gy,tx,ty],ax,ay,s){
  const x0=(gx-ax)*s,y0=(gy-ay)*s,x1=(tx-ax)*s,y1=(ty-ay)*s,at=k=>[x0+(x1-x0)*k,y0+(y1-y0)*k]
  c.save();c.lineCap='round'
  for(let i=0;i<11;i++){
    const k=.22+i*.07,[px,py]=at(k),[qx,qy]=at(Math.min(.98,k+.05+i%3*.03))
    c.globalAlpha=.55+i%3*.17;line(c,i%2?'#8e0a15':'#b5121f',1.6+i%3*1.1,px,py+i%2,qx,qy+i%2)
  }
  const t=a.clock%34,[dx,dy]=at(.9);c.globalAlpha=1-t/34;oval(c,'#9a0c18',dx,dy+4+t*t*.09,2.2,3.6)
  c.restore()
}
export function render(c,g){
  c.save()
  c.translate(Math.sin(g.tick*7)*g.shake,Math.cos(g.tick*5)*g.shake)
  train(c,g)
  c.translate(-g.camera,0)
  if(g.gore)for(const m of g.marks){
    if(m.x<g.camera-200||m.x>g.camera+1480)continue
    splat(c,m.kind||'puddle',m.x,m.y,m.size||.5,m.dir||1,.9,.55)
    if(m.wall){c.save();c.translate(m.x+30*(m.dir||1),m.wall);c.rotate(m.x%6);splat(c,m.x%2>1?'splash':'spray',0,0,.34,1,.8,1);c.restore()}
  }
  const p=g.p
  for(const f of g.fires||[])if(f.t<FLY)landing(c,f);else flames(c,f,g.tick,0)
  for(const s of g.ghosts||[])if(s.age>=0){   // where she was, all the way across
    c.save();c.globalAlpha=.55*(1-s.age/16)
    drawActor(c,{...p,x:s.x,y:s.y,dir:s.dir,z:0,move:null,stun:0,walk:true,run:true,rage:300,clock:s.age,guard:0,draw:0,split:0,flash:0,dash:0,bound:0})
    c.restore()
  }
  for(const a of [...(g.bodies||[]).filter(b=>Math.abs(b.x-g.camera-640)<900),...g.foes,p].sort((a,b)=>!!b.dead-!!a.dead||a.y-b.y)){
    const top=a===p?0:kinds[a.character].top
    if(a.wind&&!a.stun){
      if(!a.melee && kinds[a.character].gun && !kinds[a.character].lob)line(c,'#ff495c77',2,a.x+a.dir*95,a.y-kinds[a.character].muzzle,a.x+a.dir*1100,a.y-kinds[a.character].muzzle)
      label(c,'!',a.x,a.y-top-10,38,gold,'center')
    }
    drawActor(c,{...a,clock:g.tick,gore:g.gore})
    if(a!==p&&!a.dead&&!kinds[a.character].boss){
      const w=76+a.max*.36,x=a.x-w/2   // the tougher the man, the longer his bar
      rect(c,dark,x-2,a.y-top-3,w+4,13)
      rect(c,'#4a1620',x,a.y-top-1,w,9);rect(c,red,x,a.y-top-1,w*a.hp/a.max,9)
      for(let i=1;i<a.max/25;i++)rect(c,dark,x+w*i*25/a.max,a.y-top-1,2,9)
    }
  }
  for(const f of g.fires||[])if(f.t<FLY)bottle(c,f);else flames(c,f,g.tick,1)
  for(const s of g.shots){
    const y=s.y-kinds[s.owner.character].muzzle
    if(s.hold)thread(c,'#cfd6e4',[s.owner.x+Math.sign(s.v)*40,s.owner.y-150,s.x,y])
    if(s.blade){
      c.save();c.translate(s.x,y);c.rotate(g.tick*.7);c.beginPath();c.ellipse(0,0,24,13,0,0,Math.PI);c.ellipse(0,-3,20,7,0,Math.PI,0,true)
      c.fillStyle='#eef2f8';c.fill();c.strokeStyle='#30343f';c.lineWidth=2;c.stroke();c.restore();continue
    }
    if(Math.abs(s.x-s.owner.x)>95)line(c,'#ffb54a66',10,s.x,y,s.x-s.v*3,y),line(c,'#fff0c2',4,s.x,y,s.x-s.v*2,y)
  }
  for(const b of g.bits){
    if(!g.gore && !['gun','half','spark','smoke'].includes(b.kind))continue
    c.save();c.translate(b.x,b.y-b.z)
    if(b.kind==='drop'){const n=(b.size||4)*.55,v=Math.min(3.4,1.2+Math.hypot(b.vx,b.vz)*.22);c.rotate(Math.atan2(-b.vz,b.vx||.01));oval(c,'#7d0711',0,0,n*v,n*.75);oval(c,'#b8141f',-n*.3,-n*.15,n*v*.5,n*.3)}
    else if(b.kind==='meat'){if(!b.z)splat(c,'puddle',0,5,.16,1,.9,.5);c.rotate(b.turn||0);splat(c,'meat'+b.piece,0,0,b.size,1,1,1)}
    else if(b.kind==='spark')line(c,b.age%2?'#ffd98a':'#ff9a3c',3,0,0,-b.vx*2,b.vz*1.6)
    else if(b.kind==='smoke'){c.globalAlpha=Math.max(0,(180-b.age)/80);oval(c,'#8b93a3',0,0,34+(b.age-120)*.7,26+(b.age-120)*.6);c.globalAlpha=1}
    else{
      if(['head','arm'].includes(b.kind)&&!b.z)splat(c,'pool',0,16,Math.min(.42,.1+b.age*.003),1,.95,.42)
      c.rotate(b.turn||0)
      if(['head','arm'].includes(b.kind))piece(c,b)
      else rect(c,b.kind==='half'?gold:b.who==='pipe'?'#7d6a5c':'#1b202b',-8,-4,b.kind==='half'?13:b.who==='pipe'?72:38,b.kind==='half'?5:9)
    }
    c.restore()
  }
  for(const s of g.gore?g.gushes||[]:[]){
    const k=s.age/16,grow=s.size*(.45+.75*Math.min(1,s.age/5))
    c.save();c.translate(s.x+s.d*(s.kind==='splash'?10:95*grow+s.age*5),s.y-s.z+k*k*46);splat(c,s.kind,0,0,grow,s.d,1-k*k,1);c.restore()
  }
  for(const s of g.items||[])s.kind&&s.kind!=='health'?gift(c,s,g.tick):spool(c,s,g.tick)
  for(const s of g.darts||[]){
    if(s.burst){
      const y=s.y-132-s.h,n=Math.hypot(s.v,s.vh-s.vy)||1,ux=s.v/n,uy=(s.vy-s.vh)/n
      line(c,'#ffc56866',9,s.x-ux*95,y-uy*95,s.x,y);line(c,'#fff3c8',4,s.x-ux*44,y-uy*44,s.x+ux*16,y+uy*16)
      continue
    }
    const y=s.y-132,w=Math.sign(s.v)
    line(c,'#ffc56855',7,s.x-w*70,y,s.x,y);line(c,'#fff3c8',3,s.x-w*30,y,s.x+w*14,y)
  }
  for(const s of g.pops||[]){
    c.globalAlpha=Math.min(1,(54-s.age)/18)
    c.lineWidth=6;c.strokeStyle='#07090fd0';c.lineJoin='round';c.textAlign='center'
    c.font=(30+Math.max(0,8-s.age)*3)+'px Anton, Impact, sans-serif'
    c.strokeText(s.text,s.x,s.y-s.age*.9);c.fillStyle=s.color;c.fillText(s.text,s.x,s.y-s.age*.9)
    c.globalAlpha=1
  }
  const hit=g.hit,age=hit?g.tick-hit.tick:9
  if(age<7){
    c.save();c.translate(hit.x,hit.y);c.globalAlpha=1-age/7
    const r=(hit.weight>5?74:44)*(.6+age/10),glow=c.createRadialGradient(0,0,0,0,0,r)   // a hard white flash and a few sparks
    glow.addColorStop(0,'#fffaf0');glow.addColorStop(.25,'#ffe2a8cc');glow.addColorStop(1,'#ff9a3c00')
    oval(c,glow,0,0,r,r)
    for(let i=0;i<7;i++){const q=i*.9+hit.x*.7;line(c,'#fff3d8',1.6,Math.cos(q)*r*.4,Math.sin(q)*r*.4,Math.cos(q)*r*(.8+i%3*.25),Math.sin(q)*r*(.8+i%3*.25))}
    c.restore()
  }
  c.restore()
  const sky=g.data.sky
  if(g.watch){   // her silver watch: the room goes cold and slow
    const cold=c.createRadialGradient(640,360,260,640,360,780)
    cold.addColorStop(0,'#4aa0ff08');cold.addColorStop(1,'#4aa0ff'+(g.watch<90&&g.watch%20<10?'18':'4a'));rect(c,cold,0,0,1280,720)
  }
  if(sky==='storm'||sky==='bolt'){
    const t=g.tick%620,flash=t<5?.3:t>9&&t<13?.2:0
    if(flash)rect(c,`rgba(214,228,255,${flash})`,0,0,1280,720)
  }
  if(sky==='rain'||sky==='storm'){
    c.strokeStyle='#bcd2ff3a';c.lineWidth=1.6;c.beginPath()
    for(let i=0;i<150;i++){
      const x=((i*211-g.tick*5-g.camera*.8)%1400+1400)%1400-60,y=(i*137+g.tick*(19+i%5))%780-40
      c.moveTo(x,y);c.lineTo(x-7,y+26)
    }
    c.stroke()
    const pass=g.tick%1100   // a train goes over the alley
    if(g.data.bg==='bg2'&&pass>900){rect(c,'#ffd9942a',0,0,1280,720*(pass%9<5?1:.2));for(let i=0;i<9;i++)line(c,'#ffe0a0',2,(i*173+pass*13)%1280,70,(i*173+pass*13)%1280-14,96+i%4*14)}
  }
  if(p.rage){
    const glow=c.createRadialGradient(640,360,300,640,360,760)
    glow.addColorStop(0,'#ff102800');glow.addColorStop(1,'#ff102834')
    rect(c,glow,0,0,1280,720)
  }
  if(g.flash){
    const k=g.flash/16,x=p.x-g.camera,y=p.y
    const beam=c.createLinearGradient(x-90,0,x+90,0)
    beam.addColorStop(0,'#fff6dc00');beam.addColorStop(.5,'#fff6dc');beam.addColorStop(1,'#fff6dc00')
    c.globalAlpha=k;rect(c,beam,x-90,0,180,y)
    line(c,'#ffc568',3+10*k,0,y-132,1280,y-132)
    c.globalAlpha=k*k*.6;rect(c,'#fff4e0',0,0,1280,720);c.globalAlpha=1
  }
  if(g.slow){rect(c,'#000',0,0,1280,46);rect(c,'#000',0,674,1280,46)}
}
// Firebombs: a ring where it will land, the bottle in the air, then a burning floor.
function landing(c,f){
  const k=f.t/FLY
  c.beginPath();c.ellipse(f.x,f.y,92,40,0,0,Math.PI*2);c.fillStyle='#ff5a2a2e';c.fill();c.strokeStyle='#ff7a3a';c.lineWidth=3;c.stroke()
  c.beginPath();c.ellipse(f.x,f.y,92*(1-k)+4,40*(1-k)+2,0,0,Math.PI*2);c.strokeStyle='#ffd27a';c.stroke()
}
function bottle(c,f){
  const k=f.t/FLY,x=f.from+(f.x-f.from)*k,y=f.at-170+(f.y-f.at+170)*k-Math.sin(k*Math.PI)*190
  for(let i=1;i<6;i++){const q=Math.max(0,k-i*.022);oval(c,i<3?'#ffb04acc':'#ff6a2a88',f.from+(f.x-f.from)*q,f.at-170+(f.y-f.at+170)*q-Math.sin(q*Math.PI)*190,13-i*2,13-i*2)}
  c.save();c.translate(x,y);c.rotate(f.t*.42)
  rect(c,'#12141c',-8,-13,16,28);rect(c,'#5f8f6a',-6,-11,12,24);rect(c,'#12141c',-4,-23,8,11);oval(c,'#ffd27a',0,-27,7,10);c.restore()
}
function flames(c,f,tick,front){
  const age=f.t-FLY,k=Math.min(1,(BURN-age)/30)
  if(!front){oval(c,'#1a0a06b0',f.x,f.y,96,42);oval(c,'#ff6a2a66',f.x,f.y,92*k,38*k)}
  if(age<9&&front){oval(c,'#ffdf9a'+Math.round(220*(1-age/9)).toString(16).padStart(2,'0'),f.x,f.y-40,60+age*13,50+age*10)}
  for(let i=0;i<13;i++){
    const q=i*2.4,dy=Math.sin(q)*30
    if((dy>6)!==!!front)continue
    const x=f.x+Math.cos(q)*78*(.4+i%4*.2),h=(34+i%4*13)*k*(.75+.3*Math.sin(tick*.35+i*1.9)),y=f.y+dy,lean=Math.sin(tick*.2+i)*6
    for(const [color,m] of [['#e8431fcc',1],['#ff9a3cdd',.66],['#ffe9a8ee',.34]]){
      c.beginPath();c.moveTo(x-13*m,y);c.quadraticCurveTo(x-15*m,y-h*m*.5,x+lean*m,y-h*m);c.quadraticCurveTo(x+15*m,y-h*m*.5,x+13*m,y);c.closePath();c.fillStyle=color;c.fill()
    }
  }
}
// The health pickup: a glowing spool of her gold thread.
function spool(c,s,tick){
  const y=s.y-26-Math.abs(Math.sin(tick*.06))*10-Math.max(0,14-s.age)*6
  oval(c,'#02040a88',s.x,s.y,30,7)
  const glow=c.createRadialGradient(s.x,y,4,s.x,y,70)
  glow.addColorStop(0,'#ffcf6a90');glow.addColorStop(1,'#ffcf6a00');rect(c,glow,s.x-70,y-70,140,140)
  rect(c,'#d08a24',s.x-15,y-17,30,34)
  for(let i=0;i<7;i++)rect(c,i%2?'#ffe29a':'#f4b545',s.x-17,y-16+i*4.7,34,3.6)
  rect(c,'#5a1420',s.x-22,y-25,44,9);rect(c,'#8c2233',s.x-22,y-25,44,3)
  rect(c,'#5a1420',s.x-22,y+16,44,9);rect(c,'#8c2233',s.x-22,y+16,44,3)
  line(c,'#ffe29a',2,s.x+16,y+8,s.x+30,y+16,s.x+26,y+30,s.x+42,y+32)
}
// Any other pickup: its painted icon, floating in its own light.
function gift(c,s,tick){
  const y=s.y-40-Math.abs(Math.sin(tick*.06))*10-Math.max(0,14-s.age)*6,color=gifts[s.kind].color
  oval(c,'#02040a88',s.x,s.y,30,7)
  const glow=c.createRadialGradient(s.x,y,4,s.x,y,76)
  glow.addColorStop(0,color+'80');glow.addColorStop(1,color+'00');rect(c,glow,s.x-76,y-76,152,152)
  icon(c,s.kind,s.x,y,72)
}
export function icon(c,kind,x,y,size){
  const f=atlas.items?.frames[kind]
  if(!f)return oval(c,gifts[kind].color,x,y,size/3,size/3)
  const k=size/Math.max(f[2],f[3])
  c.drawImage(atlas.items.image,f[0],f[1],f[2],f[3],x-f[2]*k/2,y-f[3]*k/2,f[2]*k,f[3]*k)
}
export function faceoff(c,who,t=1){
  const slide=(1-t)*(1-t)*700
  c.drawImage(pics.title_at,-20-slide,150,540*pics.title_at.width/pics.title_at.height,540)
  const pic=pics['title_'+who]
  if(!pic)return
  const h=who==='hive'?330:['vex','chairman'].includes(who)?590:who==='brick'?560:530,w=h*pic.width/pic.height
  c.drawImage(pic,1300-w+slide,(who==='hive'?560:692)-h,w,h)
}
