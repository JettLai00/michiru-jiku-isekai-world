// Radians per metre. Bake the foot tracks and advance both the rig and
// camera bob with the same stride so a slower run still plants each foot.
export const walkRate=4.15,runRate=2.25
export const gaitRate=speed=>speed>3.5?runRate:walkRate

// Where a push on the keys or the stick leads, seen from the camera of this very
// moment: turning the view while running steers her. push is 0 to 1.
export function steer(side,forward,yaw){
  const size=Math.hypot(side,forward),s=Math.sin(yaw),c=Math.cos(yaw)
  if(!size)return {dx:0,dz:0,push:0}
  return {dx:(side*c+forward*s)/size,dz:(side*s-forward*c)/size,push:Math.min(1,size)}
}
// She jogs by default. A light touch of the stick walks. Shift, or the stick
// pushed all the way, sprints.
export const footPace=(push,running,thumb)=>!push?0:running?thumb?5.4:6.6:thumb&&push<.7?1.7:4.2

// Collide in short intervals. Test both axes after a failed diagonal so a
// rejected slope or the next wall cannot leave the player inside a solid.
export function stepBody(hero,dx,dz,ground,obstacles,floor){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.085))
  for(let k=0;k<steps;k++){
    const {x,z}=hero,y=ground(x,z),feet=y+hero.alt,open=hero.flying&&!hero.indoor
    let u=x+dx/steps,v=z+dz/steps
    function test(a,b){
      if(hero.bounds&&(Math.abs(a)>=hero.bounds.width/2-2||Math.abs(b)>=hero.bounds.depth/2-2))return false
      const h=ground(a,b)
      // On the roofs of the train (hero.leaps) a jump leads over the edge and over the gap, and
      // she still gets up where her feet are a little too low. On foot the edge holds her.
      if(hero.leaps&&hero.air){
        if(h>feet+.5||obstacles.some(o=>feet<=o.top&&(a-o.x)**2+(b-o.z)**2<o.r**2&&(a-o.x)**2+(b-o.z)**2<(x-o.x)**2+(z-o.z)**2-1e-10))return false
        hero.x=a;hero.z=b;hero.alt=Math.max(0,feet-h);return true
      }
      const overGap=h<=floor
      if(overGap&&(!hero.flying||hero.indoor||!hero.bounds&&Math.max(Math.abs(a),Math.abs(b))>=121))return false
      if(Math.abs(h-y)>Math.max(.038,1.5*Math.hypot(a-x,b-z))&&(!hero.flying||h>feet-.35))return false
      for(const o of obstacles){
        if(Math.abs(a-o.x)>=o.r||Math.abs(b-o.z)>=o.r||feet>o.top||open&&feet>o.over)continue
        const d=(a-o.x)**2+(b-o.z)**2
        if(d<o.r**2-1e-7&&d<(x-o.x)**2+(z-o.z)**2-1e-10)return false
      }
      if(overGap&&!hero.returnTo)hero.returnTo={x,z}
      if(!overGap)hero.returnTo=null
      hero.x=a;hero.z=b
      if(hero.alt>0)hero.alt=Math.max(0,feet-h)
      return true
    }
    for(const o of obstacles){
      if(Math.abs(u-o.x)>=o.r||Math.abs(v-o.z)>=o.r||feet>o.top||open&&feet>o.over)continue
      const d=Math.hypot(u-o.x,v-o.z)
      if(d>=o.r||d<1e-7)continue
      const push=Math.min(o.r-d,Math.hypot(dx,dz)/steps)/d
      u+=(u-o.x)*push;v+=(v-o.z)*push
    }
    if(!test(u,v)&&!test(u,z))test(x,v)
  }
}
// On foot she looks two paces ahead and takes the smallest turn that is free, so a
// rail, its posts or the edge of a bank lead her along instead of holding her.
// Straight at something both ways round are equally far: she stops there.
const turns=[.17,.35,.52,.7,.87,1.05,1.22,1.4,1.57,1.75]
export function veer(hero,dx,dz,ground,obstacles,floor,reach=1.7){
  const size=Math.hypot(dx,dz)
  if(!size)return {dx,dz}
  const {x,z}=hero,y0=ground(x,z),near=obstacles.filter(o=>Math.hypot(o.x-x,o.z-z)<o.r+reach&&y0+hero.alt<=o.top),step=reach/14
  const free=(sx,sz)=>{
    let px=x,pz=z,y=y0
    for(let i=1;i<=14;i++){
      const a=x+sx*step*i,b=z+sz*step*i,h=ground(a,b)
      if(h<=floor||Math.abs(h-y)>Math.max(.038,1.5*step))return false
      for(const o of near){const d=Math.hypot(a-o.x,b-o.z);if(d<o.r&&d<Math.hypot(px-o.x,pz-o.z)-1e-6)return false}
      px=a;pz=b;y=h
    }
    return true
  }
  const ux=dx/size,uz=dz/size
  if(free(ux,uz))return {dx,dz}
  const turned=(t,side)=>{const s=Math.sin(t*side),c=Math.cos(t);return [ux*c-uz*s,ux*s+uz*c]}
  const least=side=>turns.find(t=>free(...turned(t,side)))??9
  const right=least(1),left=least(-1),t=Math.min(right,left)
  // Boxed in that far ahead: a shorter look may still find the way out.
  if(t===9&&reach>1)return veer(hero,dx,dz,ground,obstacles,floor,.7)
  if(t===9||Math.abs(right-left)<.5)return {dx,dz}
  const [sx,sz]=turned(t,right<left?1:-1),pace=size*Math.max(.45,Math.cos(t))
  return {dx:sx*pace,dz:sz*pace}
}
// Seconds left of the moment her feet take her weight again.
export function settle(h,dt){h.touch=Math.max(0,(h.touch||0)-dt)}
export function land(h){
  Object.assign(h,{alt:0,vy:0,flying:false,air:false,climb:false,dive:false,fall:false,rising:false,landing:false,bob:0,returnTo:null,aside:null,missed:null,support:false,hopped:false})
}
// Jump, then ride. In flight the same press asks for a gentle landing, or
// calls one off.
export function leap(h){
  // Up on the train the wind is too strong to fly. Jiku pulls her up once more instead.
  if(h.leaps&&h.air&&!h.support){if(!h.hopped)Object.assign(h,{hopped:true,vy:6.9});return}
  if(h.flying)h.landing=!h.landing
  else if(!h.air||h.support)Object.assign(h,{air:true,vy:7.9,fall:false,support:false,hopped:false})
  else if(!h.fall){h.flying=h.rising=true;h.landing=false;h.vy=Math.max(6.8,h.vy)}
}
// Metres per second to climb from the angle of the view. A calm band around
// level flight lets the player look about without losing height.
// A thumb has less room than a mouse, so its band is narrow and it levels
// out again by itself (see restPitch).
export const restPitch=-.17
export function glide(pitch,firstPerson,thumb=false){
  const [low,high]=firstPerson?[-.2,.14]:thumb?[restPitch-.11,restPitch+.11]:[-.42,.06],k=thumb?1.35:1
  return pitch>high?Math.min(1,(pitch-high)*1.5*k):pitch<low?Math.max(-1,(pitch-low)*1.7*k):0
}
// Can she stand at x, z and walk on from there? Not on the face of a cliff, and not on
// a ledge with no way off it: nearly level under her feet, with some 13 square metres
// around that her steps can reach.
export function steady(x,z,ground,obstacles,floor,bounds){
  const y=ground(x,z),stone=ground.stone?.(x,z)??null
  if(stone===false||y<=floor+.12)return false
  // What is built has room enough and its own rails.
  if(stone)return obstacles.every(o=>o.top<=y+.3||(x-o.x)**2+(z-o.z)**2>=(o.r+.05)**2)
  if(bounds?Math.abs(x)>bounds.width/2-2.3||Math.abs(z)>bounds.depth/2-2.3:Math.max(Math.abs(x),Math.abs(z))>119)return false
  for(let k=0;k<8;k++)if(Math.abs(ground(x+Math.sin(k*Math.PI/4)*.6,z+Math.cos(k*Math.PI/4)*.6)-y)>.45)return false
  const near=obstacles.filter(o=>o.top>y+.3&&Math.hypot(o.x-x,o.z-z)<o.r+5.7),shut=(a,b)=>near.some(o=>(a-o.x)**2+(b-o.z)**2<(o.r+.12)**2)
  if(shut(x,z))return false
  const seen=new Set([84]),todo=[[0,0,y]];let n=0
  while(todo.length){
    const [i,j,h]=todo.pop();if(++n>=20)return true
    for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
      const key=(a+6)*13+b+6;if(a*a+b*b>36||seen.has(key))continue
      const u=x+a*.8,v=z+b*.8,g=ground(u,v)
      if(g<=floor+.12||Math.abs(g-h)>.8||shut(u,v))continue
      seen.add(key);todo.push([a,b,g])
    }
  }
  return false
}
// The nearest such place. Up is further than along: she would have to climb first.
function refuge(h,ground,obstacles,floor,missed){
  const feet=ground(h.x,h.z)+h.alt;let best=null,least=Infinity
  for(let d=.8;d<70&&d<least;d+=Math.max(.8,d*.07)){
    const n=Math.max(16,Math.ceil(d*4))
    for(let k=0;k<n;k++){
      const a=k*2*Math.PI/n,x=h.x+Math.sin(a)*d,z=h.z+Math.cos(a)*d,cost=d+Math.max(0,ground(x,z)+1-feet)*2
      if(cost<least&&!missed?.some(m=>Math.hypot(m.x-x,m.z-z)<=4)&&steady(x,z,ground,obstacles,floor,h.bounds)){least=cost;best={x,z}}
    }
  }
  return best
}
// The nearest open ground beside a solid that cannot be stood on.
function clearing(h,ground,obstacles,floor){
  for(let d=.6;d<34;d+=.6)for(let k=0;k<20;k++){
    const x=h.x+Math.sin(k*Math.PI/10)*d,z=h.z+Math.cos(k*Math.PI/10)*d,y=ground(x,z)
    // Stone that is built is good ground wherever it stands. The rock around it is not.
    const stone=ground.stone?.(x,z)??null
    if(stone===false||y<=floor+.12||!stone&&Math.max(Math.abs(x),Math.abs(z))>119&&!h.bounds)continue
    if(Math.abs(ground(x+.5,z)-y)>.7||Math.abs(ground(x,z+.5)-y)>.7)continue
    if(obstacles.every(o=>(x-o.x)**2+(z-o.z)**2>(o.r+.12)**2))return {x,z}
  }
  return {x:0,z:72}
}
// Put her down at once, on the shore she left or on open ground beside
// whatever is below her.
export function touchdown(h,ground,obstacles,floor=.18){
  if(h.returnTo)Object.assign(h,{x:h.returnTo.x,z:h.returnTo.z})
  if(ground(h.x,h.z)<=floor||obstacles.some(o=>(h.x-o.x)**2+(h.z-o.z)**2<(o.r+.05)**2))Object.assign(h,clearing(h,ground,obstacles,floor))
  if(!steady(h.x,h.z,ground,obstacles,floor,h.bounds))Object.assign(h,refuge({...h,alt:Math.max(h.alt||0,30)},ground,obstacles,floor))
  land(h)
}
// aim: climb rate asked for by steering. floor: water or cloud under a gap.
export function vertical(h,dt,ground,obstacles,ascend,descend,limit,{aim=0,floor=.18}={}){
  if(!h.air)return
  const base=ground(h.x,h.z)
  let min=0
  // A jump can clear a low object. Never drop through it when landing.
  for(const b of obstacles){
    if(Number.isFinite(b.top)&&base+h.alt>=b.top-.04&&(h.x-b.x)**2+(h.z-b.z)**2<b.r*b.r-.000001)min=Math.max(min,b.top-base+.015)
  }
  h.support=false
  let touch=true
  if(h.flying){
    const gap=!!h.returnTo
    // Over water or cloud she can sink until her toes skim the surface.
    if(gap){min=Math.max(min,floor+1.1-base);limit+=ground(h.returnTo.x,h.returnTo.z)-base}
    if(ascend)h.landing=false
    // Tall solids can be crossed high up, below a roof or with no top at all. Slide
    // to open ground beside them first, then come down.
    const over=(h.landing||descend)&&!gap?obstacles.reduce((m,b)=>base+h.alt<b.top-.04&&base+h.alt>=b.over-.3&&(h.x-b.x)**2+(h.z-b.z)**2<b.r*b.r?Math.max(m,b.over):m,-Infinity):-Infinity
    if(over>-Infinity){min=Math.max(min,over-base+.25);h.aside??=clearing(h,ground,obstacles,floor)}
    else if(gap||!(h.landing||descend)){
      // On the way to better ground she may cross water. Then that is the shore she makes for.
      if(gap&&h.aside?.steep&&(h.landing||descend))h.returnTo={x:h.aside.x,z:h.aside.z}
      else h.aside=null
    }else if((h.landing||h.alt-min<3.5)&&min===0&&!h.indoor){
      // Nobody lands on a cliff: she glides to the nearest place where she can stand and walk.
      const a=h.aside,off=a?.steep?Math.hypot(a.x-h.x,a.z-h.z):0
      if(a?.steep&&off>a.near+1.5||!a&&!(h.sure&&Math.hypot(h.sure.x-h.x,h.sure.z-h.z)<.05)){
        const to=steady(h.x,h.z,ground,obstacles,floor,h.bounds)?null:refuge(h,ground,obstacles,floor,h.missed)
        h.asideTime=0;h.aside=to&&{...to,steep:true,near:Math.hypot(to.x-h.x,to.z-h.z)}
        h.sure=to?null:{x:h.x,z:h.z}
      }else if(a?.steep)a.near=Math.min(a.near,off)
    }
    // Beside a solid she looks once more where she is before her feet come down.
    const aside=!!h.aside&&!h.aside.steep
    if(h.aside){
      const x=h.aside.x-h.x,z=h.aside.z-h.z,d=Math.hypot(x,z),steep=h.aside.steep,close=steep?.02:.12
      if(steep)h.asideTime+=dt
      const go=Math.min(d,dt*Math.min(steep?11:8,1.5+d*2,steep?1.5+h.asideTime*7:8))
      const from={x:h.x,z:h.z}
      if(d>close)stepBody(h,x/d*go,z/d*go,ground,obstacles,floor)
      // A taller neighbour in the way is crossed from above.
      const held=d>close&&Math.hypot(h.x-from.x,h.z-from.z)<go*.3,lift=held?Math.max(h.alt,Math.min(limit,h.alt+dt*4)):0
      // No way through, not even from above: she tries another place, and after the third
      // the one below her has to do.
      if(steep){const a=h.aside;if(d<(a.best??Infinity)-.3){a.best=d;a.held=0}else a.held+=(h.alt>=limit-.01?4:1)*dt}
      if(steep&&d<=close){h.x=h.aside.x;h.z=h.aside.z}
      if(d<=close||h.aside.held>4||!steep&&over===-Infinity&&(h.asideTime=(h.asideTime||0)+dt)>1.2){if(steep&&d>close&&(h.missed??=[]).push(h.aside)<3)h.sure=null;else if(steep){h.sure={x:h.x,z:h.z};h.missed=null}h.aside=null;h.asideTime=0}
      else min=Math.max(min,lift,Math.min(h.alt,over>-Infinity?over-base+.25:h.alt))
    }
    // Over a gap a landing waits until she is back above solid ground.
    const settling=h.landing&&!gap,down=descend||settling,room=h.alt-min
    if(down||room>2.4)h.rising=false
    let target=ascend?8:settling&&!descend?-10:down?-8:aim
    if(h.rising)target=Math.max(target,5)
    if(target<0)target=Math.max(target,settling&&!descend?-.95-room*1.55:-1.2-room*2.6)
    // Without a request to land, keep a hand's breadth above rising ground.
    if(!down&&room<.9)target=Math.max(target,(.9-room)*6)
    h.vy+=(target-h.vy)*(1-Math.exp(-7*dt))
    // The ceiling only ever pushes down. It must never slow a landing.
    if(h.alt>limit+1e-6)h.vy=Math.min(h.vy,Math.max(-6,(limit-h.alt)*8))
    touch=down&&!gap&&!h.aside&&!aside
  }else h.vy-=18*dt
  h.alt+=h.vy*dt
  if(h.alt>=limit&&h.vy>0){h.vy=0;h.alt=limit}
  if(h.alt<=min){
    if(h.flying&&!touch){h.alt=min;h.vy=Math.max(0,h.vy)}
    else if(min===0){const flew=h.flying;land(h);h.touch=flew?1:0}
    else{if(h.flying)h.touch=1;Object.assign(h,{alt:min,vy:0,support:true,aside:null,flying:false,landing:false,rising:false,dive:false,climb:false})}
  }
}
