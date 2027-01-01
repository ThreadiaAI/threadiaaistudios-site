const keys={
  KeyC:'punch',KeyV:'kick',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',ArrowLeft:'left',ArrowRight:'right',
  ArrowUp:'up',ArrowDown:'down',KeyJ:'punch',KeyK:'kick',KeyE:'wire',KeyU:'blade',
  KeyQ:'guard',ShiftLeft:'spin',ShiftRight:'spin',Space:'jump',KeyF:'throw',KeyR:'rage',
  KeyI:'seam',KeyO:'swing',KeyG:'garrote',ControlLeft:'run',Enter:'ok',Escape:'pause',KeyM:'mute'
}
const pad=['jump','spin','punch','kick','guard','wire','run','blade','rage','pause','throw','garrote','up','down','left','right']
const attacks=new Set(['punch','kick','blade','wire','throw','seam','swing','garrote'])
export function controls(pause){
  const held=new Map(), queue=[], struck=new Map()
  let connected=false,both=false
  function press(id,k){
    if(!k||held.has(id))return
    held.set(id,k)
    if(attacks.has(k)){   // two different attacks within a tenth of a second or so count as together
      const t=performance.now()
      for(const [o,at] of struck)if(o!==k && t-at<130)both=true
      struck.set(k,t)
    }
    if(!['guard','run','left','right','up','down'].includes(k))queue.push(k)
  }
  window.addEventListener('keydown',e=>{
    if(keys[e.code]){e.preventDefault();if(!e.repeat)press(e.code,keys[e.code])}
  })
  window.addEventListener('keyup',e=>held.delete(e.code))
  window.addEventListener('blur',()=>{held.clear();queue.length=0;pause()})
  window.addEventListener('contextmenu',e=>e.preventDefault())
  window.addEventListener('gamepaddisconnected',()=>{connected=false;pause()})
  window.addEventListener('gamepadconnected',()=>connected=true)
  // Phones: one thumb steers on the left, the other strikes on the right.
  const pads=document.querySelector('#touch'),stick=document.createElement('div'),knob=document.createElement('i')
  stick.id='stick';stick.append(knob);pads.append(stick)
  const lean={x:0,y:0,run:false,id:null}
  const steer=e=>{
    const r=stick.getBoundingClientRect(),half=r.width/2,dx=(e.clientX-r.left-half)/half,dy=(e.clientY-r.top-half)/half,far=Math.hypot(dx,dy)
    lean.x=Math.abs(dx)>.3?Math.sign(dx):0;lean.y=Math.abs(dy)>.34?Math.sign(dy):0;lean.run=far>.95
    const k=Math.min(1,.8/(far||1))
    knob.style.transform=`translate(${dx*k*half*.7}px,${dy*k*half*.7}px)`
  }
  const rest=()=>{Object.assign(lean,{x:0,y:0,run:false,id:null});knob.style.transform=''}
  stick.onpointerdown=e=>{e.preventDefault();stick.setPointerCapture(e.pointerId);lean.id=e.pointerId;steer(e)}
  stick.onpointermove=e=>{if(e.pointerId===lean.id)steer(e)}
  stick.onlostpointercapture=rest
  window.addEventListener('blur',rest)
  for(const [k,label] of Object.entries({punch:'Fist',kick:'Kick',blade:'Blade',wire:'Wire',jump:'Jump',spin:'Spin',guard:'Guard',throw:'Throw',seam:'Cut',swing:'Rail',garrote:'Neck',rage:'Crash',pause:'Ⅱ'})){
    const b=document.createElement('button')
    b.textContent=label;b.className='b-'+k
    if(k==='pause')b.setAttribute('aria-label','Pause')
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,k)}
    b.onlostpointercapture=e=>held.delete(e.pointerId)
    pads.append(b)
  }
  return ()=>{
    const gp=Array.from(navigator.getGamepads?.()||[]).find(Boolean)
    if(!gp && connected)pause()
    connected=!!gp
    pad.forEach((key,i)=>{
      if(gp?.buttons[i]?.pressed)press(i,key)
      else held.delete(i)
    })
    const down=k=>Array.from(held.values()).includes(k)
    const axis=i=>Math.abs(gp?.axes[i])>.32?Math.sign(gp.axes[i]):0
    const x=down('right')-down('left')||lean.x||axis(0),y=down('down')-down('up')||lean.y||axis(1)
    let key=queue.shift()
    if(down('run') && key==='blade')key='seam'
    if(down('run') && key==='jump')key='swing'
    if(down('guard') && key==='punch')key='throw'
    const pair=both;both=false
    return {x,y,key,both:pair,guard:down('guard'),run:down('run')||lean.run,connected}
  }
}
