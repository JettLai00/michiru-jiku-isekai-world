// The great dragon asleep on the Dragon Palace, one eye open. He breathes, his whiskers
// drift, and his head follows whoever comes over the bridge.
import * as T from 'three'
import {palace} from '../palace-ground.js'
import {dragon} from '../adventure/dragon/dragon.js'
import {line} from '../adventure/dragon/line.js'
import {roost} from '../adventure/dragon/roost.js'
const {sin,min,max,hypot,atan2,exp}=Math,clamp=(x,a,b)=>min(b,max(a,x))
// How each leg rests on the tiles: thigh x, y, z, then shin x, z. Searched so that nothing
// goes through the roof or through himself; new when the roof or his path changes.
const paws={L0:[-.23,-.24,.66,.55,-.69],R0:[-.28,-.49,-.83,.52,1.19],L1:[.72,-.17,1.25,-.19,.18],R1:[.08,.21,.10,.55,0]}
export function roofDragon(world){
  const D=dragon({small:world.mobile}),way=line(roost),still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches,neck=new T.Vector3()
  D.root.name='The dragon on the roof';D.root.position.x=palace.x;D.land(4,.8);world.scene.add(D.root)
  // The neck rises a little where it ends. His look starts from there.
  const back=new T.Vector3();way(.8,back);way(-.8,neck);const lift=atan2(neck.y-back.y,hypot(neck.x-back.x,neck.z-back.z))
  way(0,neck);neck.x+=palace.x
  let yaw=0,pitch=.24+lift,eyes=.05,turn=0,nod=0,then=null,n=0
  // His claws hold on to the tiles.
  const plant=(i,q,k,leg,shin)=>{const p=paws[q+i];leg.rotation.set(p[0],p[1],p[2]);shin.rotation.set(p[3],0,p[4])}
  const draw=t=>D.pose(way,{t:still?2:t,yaw,pitch,power:eyes,rest:1,plant})
  draw(0)
  return {root:D.root,dispose:D.dispose,get triangles(){return D.triangles},ready:D.ready,head:()=>({yaw,pitch}),
    tick(time,hero){
      const dt=then===null?0:clamp(time-then,0,.1);then=time
      const dx=hero.x-neck.x,dz=hero.z-neck.z,far=hypot(dx,dz),near=far<95
      // From far away every third picture is enough.
      if(far>150&&++n%3)return
      const y=world.ground(hero.x,hero.z)+(hero.alt||0)+1.2
      const a=near?clamp(atan2(dx,dz),-.85,.85):.10*sin(time*.13),b=(near?clamp(atan2(neck.y-y,far),-.35,.95):.26)+lift,k=still?1:1-exp(-dt*.9)
      // So large a head never turns fast, and it starts and stops gently.
      const go=(from,to,v)=>{const want=clamp((to-from)*.8,-.24,.24);return v+(want-v)*(1-exp(-dt*1.6))}
      if(still){yaw=a;pitch=b}else{turn=go(yaw,a,turn);nod=go(pitch,b,nod);yaw+=turn*dt;pitch+=nod*dt}
      eyes+=((near?.34:.05)-eyes)*k
      draw(time)
    }}
}
