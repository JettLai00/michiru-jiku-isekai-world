import {friends} from './faded/friends.js'
import {trail} from '../route.js'
import {shade} from '../cast/shade.js'
const {sin,cos,min,max,hypot,atan2,PI}=Math
const wrap=a=>atan2(sin(a),cos(a))
// Foxes with ribbons and hares with lanterns. They mind their own business,
// come closer to somebody who stands still and skip away from running feet.
const coats=[0xf07a48,0xf2a93b,0x9d7bff,0xe8f0ff,0,0xd8894a,0xd8b45a,0x8d9bff,0,0xff6a3d,0xe8894a,0xdff2ff,0xff9fc0,0xc98b5a]
export function wild({scene,obstacles},{region,hero:h,ground,floor,small,reduce,sites,camps=[]}){
  const list=[],shadow=shade()
  if(!coats[region])return {tick(){},list,dispose(){}}
  const dry=(x,z)=>max(Math.abs(x),Math.abs(z))<104&&ground(x,z)>floor+.1&&!obstacles.some(o=>hypot(o.x-x,o.z-z)<o.r+.35)
  const wanted=small?['ribbonfox','lanternhare','lanternhare']:['ribbonfox','lanternhare','lanternhare','ribbonfox','lanternhare']
  wanted.forEach((kind,i)=>{
    // Around the start and then around the places along the trail.
    const c=i<2?{x:h.x,z:h.z}:sites[(i*2)%sites.length]
    for(let k=0;k<60;k++){
      const a=k*2.4+i*1.7+region,r=8+k*.22+i,x=c.x+sin(a)*r,z=c.z+cos(a)*r
      if(!dry(x,z)||trail(x,z)<1.2||camps.some(p=>hypot(p.x-x,p.z-z)<14)||Math.abs(ground(x+1,z)-ground(x,z))>.4)continue
      const body=friends(kind,{hue:kind==='ribbonfox'?coats[region]:undefined,small}),patch=shadow(.8,.8,.55)
      body.land?.(region);scene.add(body.root,patch)
      list.push({body,patch,kind,x,z,hx:x,hz:z,yaw:a,t:i*2,goal:null,move:0,alert:0,pose:{t:0,dt:0,move:0,alert:0,free:1}})
      break
    }
  })
  let calm=0,lx=h.x,lz=h.z
  function tick(dt,t){
    const far=hypot(h.x-lx,h.z-lz),run=far>2?0:far/max(dt,.001);lx=h.x;lz=h.z
    calm=run>.3?0:calm+dt
    for(const e of list){
      const d=hypot(h.x-e.x,h.z-e.z),{root}=e.body
      root.visible=e.patch.visible=d<58
      if(d>58)continue
      e.t+=dt
      let pace=0
      if(d<4&&run>3.4&&h.alt<3){const a=atan2(e.x-h.x,e.z-h.z);e.goal={x:e.x+sin(a)*6,z:e.z+cos(a)*6,fast:true};e.t=0}
      else if(calm>2.5&&d<9&&d>3.2&&!e.goal&&e.t>1){const side=e.hx+e.hz&1?1:-1,a=h.yaw+side*.62;e.goal={x:h.x+sin(a)*2.5,z:h.z-cos(a)*2.5};e.t=0}
      else if(!e.goal&&e.t>4+(e.hx&3)){const a=Math.random()*2*PI;e.goal={x:e.hx+sin(a)*5,z:e.hz+cos(a)*5};e.t=0}
      // Nobody sits between her and the camera.
      const back=-(e.x-h.x)*sin(h.yaw)+(e.z-h.z)*cos(h.yaw),aside=(e.x-h.x)*cos(h.yaw)+(e.z-h.z)*sin(h.yaw),near=back>.4&&back<8&&Math.abs(aside)<1.7
      if(near&&!e.goal?.fast){const s=aside<0?-1:1;e.goal={x:e.x+cos(h.yaw)*s*3,z:e.z+sin(h.yaw)*s*3,fast:true};e.t=0}
      if(near&&back>2.2&&Math.abs(aside)<1.2)root.visible=e.patch.visible=false
      if(e.goal){
        const a=atan2(e.goal.x-e.x,e.goal.z-e.z);pace=(e.body.pace||1.6)*(e.goal.fast?2:1)
        e.yaw+=wrap(a-e.yaw)*min(1,dt*6)
        const x=e.x+sin(e.yaw)*pace*dt,z=e.z+cos(e.yaw)*pace*dt
        if(dry(x,z)&&Math.abs(ground(x,z)-ground(e.x,e.z))<max(.04,pace*dt*1.4)){e.x=x;e.z=z}else{e.goal=null;e.t=0;pace=0}
        if(e.goal&&(hypot(e.goal.x-e.x,e.goal.z-e.z)<.3||e.t>6)){e.goal=null;e.t=0}
      }else if(d<7)e.yaw+=wrap(atan2(h.x-e.x,h.z-e.z)-e.yaw)*min(1,dt*2.4)
      const y=ground(e.x,e.z),p=e.pose
      root.position.set(e.x,y,e.z);root.rotation.y=e.yaw;e.patch.position.set(e.x,y+.03,e.z)
      p.t=t;p.dt=reduce&&!pace?0:dt*(e.goal?.fast?2:1);p.move=pace?1:0;p.alert=d<7?1:0
      if(d<40)e.body.pose(p)
    }
  }
  return {tick,list,dispose(){for(const e of list){e.body.root.removeFromParent();e.body.dispose();e.patch.removeFromParent();e.patch.geometry.dispose();e.patch.material.dispose()}}}
}
