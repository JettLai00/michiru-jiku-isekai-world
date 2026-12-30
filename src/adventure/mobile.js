// Distances are fractions of the visible ring radius across both layouts.
// Use separate thresholds so a thumb near the run boundary can still steer.
const deadZone=.12,walkLimit=.65,runStart=.8

// Keep the scene in memory. A modal also blocks touches on the game or
// an already open menu until the phone is sideways again.
export function bindOrientation(prompt,release){
  const upright=matchMedia('(orientation: portrait)')
  const touch=matchMedia('(pointer: coarse)')
  // A phone with a paired mouse can report a fine primary pointer.
  const mobile=()=>touch.matches||globalThis.navigator?.maxTouchPoints>0&&Math.min(innerWidth,innerHeight)<=600
  function sync(){
    const blocked=upright.matches&&mobile()
    if(blocked===prompt.open)return
    release()
    if(blocked)prompt.showModal()
    else prompt.close()
  }
  function lock(){
    const orientation=globalThis.screen?.orientation
    if(!mobile()||!orientation?.lock)return
    // The frame or browser may deny orientation lock. The modal remains
    // the source of truth for whether gameplay can proceed.
    try{orientation.lock('landscape')?.catch(()=>{})}catch{}
  }
  prompt.addEventListener('cancel',e=>e.preventDefault())
  upright.addEventListener('change',sync)
  touch.addEventListener('change',sync)
  addEventListener('resize',sync)
  addEventListener('pageshow',sync)
  for(const event of ['fullscreenchange','webkitfullscreenchange']){
    document.addEventListener(event,()=>{
      if(document.fullscreenElement||document.webkitFullscreenElement)lock()
      sync()
    })
  }
  sync()
}

export function bindStick(pad,thumb,takeOver,canRun=true){
  let owner=null,cx=0,cy=0,radius=0
  const stick={x:0,y:0,running:false,begin,move,end,cancel:end,reset}
  function reset(){
    owner=null
    stick.x=stick.y=0
    stick.running=false
    pad.classList.remove('active')
    pad.classList.remove('running')
    thumb.style.transform=''
  }
  // The canvas owns the original touch, even when the finger crosses into
  // the camera half. Lifting that finger always ends movement.
  function begin(e){
    if(e.button!==0||!['touch','pen'].includes(e.pointerType)||e.clientX>=innerWidth/2)return false
    if(owner!==null)return true
    reset()
    takeOver()
    owner=e.pointerId
    cx=e.clientX;cy=e.clientY
    pad.style.setProperty('--stick-x',cx+'px')
    pad.style.setProperty('--stick-y',cy+'px')
    pad.classList.add('active')
    radius=pad.offsetWidth/2
    if(!radius)reset()
    return true
  }
  function move(e){
    if(e.pointerId!==owner)return
    const x=e.clientX-cx,y=e.clientY-cy
    const distance=Math.hypot(x,y),fraction=distance/radius
    const strength=Math.min(1,Math.max(0,(fraction-deadZone)/(walkLimit-deadZone)))
    const unitX=x/(distance||1),unitY=y/(distance||1)
    stick.x=unitX*strength
    stick.y=-unitY*strength
    stick.running=canRun&&fraction>=(stick.running?walkLimit:runStart)
    pad.classList.toggle('running',stick.running)
    const travel=(radius-thumb.offsetWidth/2)*Math.min(1,fraction/runStart)
    thumb.style.transform='translate('+unitX*travel+'px,'+unitY*travel+'px)'
  }
  function end(e){
    if(e.pointerId===owner)reset()
  }
  return stick
}

// A skill can be tapped by a third finger during a camera swipe, or dragged
// to aim with the steering thumb still on the stick. Only its owner can
// release the spell. Let the browser handle mouse and keyboard clicks.
export function bindSkills(buttons,cast,aim,hold){
  const cancels=buttons.map((button,id)=>{
    let press=null,lastEnd=-Infinity
    function cancel(e){
      if(!press||e&&press.id!==e.pointerId)return
      lastEnd=e?.timeStamp??performance.now()
      press=null
      if(id===0)hold?.(false)
      button.classList.remove('aiming')
    }
    function move(e){
      if(!press||press.id!==e.pointerId)return
      const dx=e.clientX-press.x,dy=e.clientY-press.y
      if(!press.dragging&&Math.hypot(dx,dy)<7)return
      press.dragging=true
      aim(dx,dy)
      press.x=e.clientX;press.y=e.clientY
    }
    button.onpointerdown=e=>{
      if(press||e.button!==0||e.pointerType==='mouse')return
      press={id:e.pointerId,x:e.clientX,y:e.clientY,dragging:false}
      if(id===0)hold?.(true)
      button.classList.add('aiming')
    }
    button.onpointermove=move
    button.onpointerup=e=>{
      if(!press||press.id!==e.pointerId)return
      move(e)
      cancel(e)
      if(id>0||!hold)cast(id)
    }
    button.onpointercancel=button.onlostpointercapture=cancel
    button.onclick=e=>{
      if(!press&&(e.detail===0||e.timeStamp-lastEnd>500))cast(id)
    }
    return cancel
  })
  return ()=>{for(const cancel of cancels)cancel()}
}

// Browsers only send a click for the first finger. While a thumb steers, a tap
// on any plain button is a second finger, so turn that tap into a click here.
// Buttons that follow their own pointer (skills, Jump, Up, Down) look after
// themselves.
export function bindTaps(page){
  const taps=new Map()
  let last=null,lastTime=-Infinity
  page.addEventListener('pointerdown',e=>{
    if(e.isPrimary!==false||e.pointerType==='mouse')return
    const button=e.target.closest?.('button')
    if(button&&!button.onpointerdown&&!button.disabled)taps.set(e.pointerId,{button,x:e.clientX,y:e.clientY})
  },true)
  page.addEventListener('pointerup',e=>{
    const tap=taps.get(e.pointerId);taps.delete(e.pointerId)
    if(!tap||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>24)return
    last=tap.button;lastTime=e.timeStamp
    tap.button.click()
  },true)
  page.addEventListener('pointercancel',e=>taps.delete(e.pointerId),true)
  // Should a browser send its own click as well, keep only the first.
  page.addEventListener('click',e=>{
    if(e.isTrusted&&last?.contains(e.target)&&e.timeStamp-lastTime<600){e.preventDefault();e.stopImmediatePropagation()}
  },true)
}

// A second touch need not produce a click. React to its own pointer and
// consume each press once, even if the browser sends a click afterwards.
// The feather jumps from the ground. In flight, hold it to rise.
export function bindFeather(button,hero,jump,aim){
  return hold(button,()=>{
    if(!hero.flying)jump()
    hero.climb=hero.flying
  },()=>{hero.climb=false},()=>{if(!hero.flying)jump()},aim)
}
// Hold to sink. She lands when her feet reach the ground.
export function bindDive(button,hero,tap,aim){
  return hold(button,()=>{hero.dive=hero.flying},()=>{hero.dive=false},tap,aim)
}
// A thumb that slides while it holds the button turns the view.
function hold(button,down,up,tap,aim){
  let owner=null,x=0,y=0,sliding=false,lastRelease=-Infinity
  function reset(){
    owner=null;up()
    button.classList.remove('pressed')
  }
  button.onpointerdown=e=>{
    if(owner!==null||e.button!==0)return
    owner=e.pointerId;x=e.clientX;y=e.clientY;sliding=false
    if(e.pointerType==='mouse')button.setPointerCapture(owner)
    button.classList.add('pressed')
    down()
  }
  button.onpointermove=e=>{
    if(e.pointerId!==owner||!aim||e.pointerType==='mouse')return
    const dx=e.clientX-x,dy=e.clientY-y
    if(!sliding&&Math.hypot(dx,dy)<9)return
    if(sliding)aim(dx,0)
    sliding=true;x=e.clientX;y=e.clientY
  }
  button.onpointerup=e=>{
    if(e.pointerId!==owner)return
    lastRelease=e.timeStamp
    reset()
  }
  button.onpointercancel=button.onlostpointercapture=e=>{
    if(e.pointerId===owner)reset()
  }
  // Accept keyboard, assistive and click-only taps. Some browsers send a
  // delayed mouse click with no pointer ID after an already handled tap.
  button.onclick=e=>{
    if(owner===null&&((!e.pointerType&&e.detail===0)||e.timeStamp-lastRelease>500))tap()
  }
  return reset
}
