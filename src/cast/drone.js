import * as T from 'three'

// An airborne camera operator. A shot is a small piece of data, so scenes can
// describe their own without touching the camera code:
//   {seconds, fov, rider:[[x,y,z],...], camera:[[x,y,z],...]|{side,up,back,swing}, look:[[x,y,z],...]|'rider'}
// Heights are absolute. Everything is held clear of the ground.
const {min,max,hypot,atan2,sin,cos,PI}=Math
const ease=t=>t*t*t*(t*(t*6-15)+10)
const V=p=>new T.Vector3(...p)
const track=points=>points.length>1?new T.CatmullRomCurve3(points.map(V),false,'centripetal'):null

export function defaultShots(sites,home,ground){
  const [a,,,,e]=sites
  // Fly level with the highest landing, so an island edge never lifts the lens.
  const deck=max(...[home,a,e].map(p=>ground(p.x,p.z)),0),h=(p,up)=>[p.x,deck+up,p.z]
  return [
    {seconds:9,fov:52,rider:[h(home,3),h({x:(home.x+a.x)/2+4,z:(home.z+a.z)/2},7),h(a,9),h({x:(a.x+e.x)/2,z:(a.z+e.z)/2},14)],camera:{side:4.4,up:1.2,back:2.6,swing:-8.2},look:'rider'},
    {seconds:9,fov:48,camera:[[home.x-26,ground(home.x,home.z)+19,home.z+20],[home.x+6,ground(home.x,home.z)+27,home.z+6],[home.x+30,ground(home.x,home.z)+21,home.z-14]],look:[h(a,2),h(e,5)]}
  ]
}
export function pilot(shots,ground,{still=false,mobile=false}={}){
  const prepare=shots=>shots.map(s=>({...s,ride:s.rider&&track(s.rider),dolly:Array.isArray(s.camera)?track(s.camera):null,aim:Array.isArray(s.look)?track(s.look)??V(s.look[0]):null}))
  const own=prepare(shots)
  let reel=own
  const eye=new T.Vector3(),to=new T.Vector3(),now=new T.Vector3(),ahead=new T.Vector3(),view=new T.Matrix4(),up=new T.Vector3(0,1,0)
  let index=0,age=0,on=false,left=0,heading=null
  const actor={air:true,flying:true,alt:0,vy:0,x:0,z:0,yaw:0,pitch:0,bob:0}
  // Look around as well as down. A cliff ahead raises the path gradually.
  const clear=(p,gap)=>{
    let floor=ground(p.x,p.z)
    for(let r=2;r<=34;r+=4)for(let i=0;i<8;i++){
      const a=i*PI/4+r
      floor=max(floor,ground(p.x+r*cos(a),p.z+r*sin(a))-r*1.15)
    }
    p.y=max(p.y,floor+gap);return p
  }
  // single: one shot, or the number of shots to show. A scene of the story can
  // bring a list: its own shots, or numbers from this land's reel.
  function start(single=false,i=0,list){
    reel=list?list.map(s=>typeof s==='number'?own[s]:prepare([s])[0]):own
    if(!reel.length||reel.includes(undefined))return false
    index=i%reel.length;age=0;on=true;left=single===false?Infinity:Number(single);heading=null;return true
  }
  function stop(){on=false;reel=own}
  // Lend the rider's path to the party before it is posed this frame.
  function rider(dt){
    if(!on)return null
    age+=still?0:dt
    if(age>=reel[index].seconds){
      if(--left<1){stop();return null}
      index=(index+1)%reel.length;age=0;heading=null
    }
    const shot=reel[index]
    if(!shot.ride)return null
    const t=.04+.92*age/shot.seconds
    shot.ride.getPointAt(t,now);shot.ride.getPointAt(min(1,t+.02),ahead)
    clear(now,1.1)
    Object.assign(actor,{x:now.x,z:now.z,alt:now.y-ground(now.x,now.z),yaw:atan2(ahead.x-now.x,-(ahead.z-now.z)),vy:(ahead.y-now.y)*2})
    // The operator eases round a bend that the rider takes sharply.
    heading=heading===null?actor.yaw:heading+atan2(sin(actor.yaw-heading),cos(actor.yaw-heading))*(1-Math.exp(-dt*1.5))
    return actor
  }
  function frame(camera){
    if(!on)return false
    const shot=reel[index],t=age/shot.seconds,e=ease(t)*.5+t*.5
    if(shot.ride){
      const {side=2,up:lift=1.4,back=6,swing=0}=shot.dolly?{}:shot.camera,yaw=heading,s=side+swing*e
      if(!shot.dolly)eye.set(now.x-sin(yaw)*back+cos(yaw)*s,now.y+lift,now.z+cos(yaw)*back+sin(yaw)*s)
    }
    if(shot.dolly)shot.dolly.getPoint(e,eye)
    clear(eye,1.25)
    if(shot.aim?.getPoint)shot.aim.getPoint(e,to)
    else if(shot.aim)to.copy(shot.aim)
    else to.set(now.x,now.y+1,now.z).addScaledVector(ahead.sub(now).normalize(),1.6)
    camera.position.copy(eye)
    camera.quaternion.setFromRotationMatrix(view.lookAt(eye,to,up))
    // Hold the horizontal framing on a tall window.
    const fov=(shot.fov??50)+max(0,1.5-camera.aspect)*18
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    // Fade between shots through a brief dip instead of a hard cut.
    return min(1,min(age,shot.seconds-age)/.45)
  }
  return {start,stop,rider,frame,active:()=>on,count:own.length,seek(i,t){index=i;age=t*reel[i].seconds;on=true;heading=null}}
}
