import * as T from 'three'
import {tracks} from './network.js'
import {crafted,fuse} from './road-forest.js'
import {bench,iron,ivory,azure,gold,teal} from './kit.js'

// Tied to the two endpoints, independent of which way the player travels.
// These are small finds on the road, separate from regional echo progress.
const entries={
  '2-3':['Root and sky',''],
  '1-3':['The last light',''],
  '0-1':['Two shadows',''],
  '1-12':['A paper sail',''],
  '4-12':['A warm current',''],
  '0-12':['Spring mail',''],
  '4-5':['The drowned platform',''],
  '0-5':['The long whistle',''],
  '0-2':['The listening wood',''],
  '2-8':['An old truce',''],
  '0-8':['The fourth notch',''],
  '7-8':['The watch',''],
  '6-7':['A small constellation',''],
  '6-8':['Crown of clover',''],
  '0-10':['The bread road',''],
  '6-10':['The lamplighter',''],
  '6-9':['First flight',''],
  '5-10':['Late train',''],
  '9-10':['The glassblower',''],
  '2-11':['Winter leaves',''],
  '7-11':['Northern lights',''],
  '8-11':['The red scarf',''],
  '5-13':['Pressed ticket',''],
  '9-13':['Ash and ink',''],
  '10-13':['The borrowed book',''],
  '3-4':['Above and below','']
}
export const bells=tracks.map(({a,b,points})=>{
  const i=Math.floor(points.length/2),p=points[i],q=points[i+1]
  const [title,note]=entries[[Math.min(a,b),Math.max(a,b)].join('-')]
  // At a fork, put the frame on the side facing away from the next track.
  const side=(a===12&&b===4)?-1:1
  return {x:p.x-side*3.35*(q.z-p.z),z:p.z+side*3.35*(q.x-p.x),
    yaw:Math.atan2(p.z-q.z,q.x-p.x),title,note,key:'waybell-'+Math.min(a,b)+'-'+Math.max(a,b)}
})

export function roadsideBells({scene,ground,block}){
  // Share the geometry across every marker and render only nearby ones.
  const b=bench(scene)
  for(const s of [-1,1]){
    const x=.71*s
    b.rod(iron,[x,-.9,0],[x,2.81,0],.116,.085)
    b.box(0x8c8474,[x,.02,0],.52,.44,.5,[0,s*.12,0])
    b.box(0x9d9583,[x,.28,0],.36,.18,.36,[0,-s*.2,0])
    for(const y of [.42,1.86,2.42])b.rod(gold,[x,y,0],[x,y+.084,0],.15)
    b.box(teal,[x,1.47,0],.34,1.35,.045)
    b.gem(azure,[x,1.53,0],.107,.29,.055,null,true)
    b.box(iron,[s*.45,2.55,0],1.3,.19,.7,[0,0,-s*.35])
    b.box(gold,[s*.45,2.7,0],1.42,.07,.76,[0,0,-s*.35])
  }
  for(const s of [-1,1]){
    b.rod(iron,[.7*s,1.94,0],[.29*s,2.5,0],.048)
    b.rod(gold,[.97*s,2.35,0],[.97*s,1.98,0],.012)
    b.gem(ivory,[.97*s,1.88,0],.045,.15,.045,null,true)
    for(let i=0;i<4;i++)b.rod(teal,[.03*s,2.86,-.24+i*.16],[1.08*s,2.47,-.24+i*.16],.067)
  }
  b.rod(gold,[0,2.16,0],[0,2.68,0],.028)
  b.hoop(iron,[0,2.14,0],.09,.022)
  b.hoop(gold,[0,3.24,0],.43,.045)
  b.gem(azure,[0,3.24,0],.14,.33,.14,null,true)
  const post=b.finish(),swing=bench(new T.Group(),0,2.14,0)
  swing.rod(gold,[0,-.56,0],[0,-.04,0],.31,.14,false,20)
  swing.rod(ivory,[0,-.61,0],[0,-.56,0],.36,.36,true,20)
  swing.rod(iron,[0,-.61,0],[0,-.78,0],.016)
  for(const y of [-.48,-.21]){
    swing.hoop(iron,[0,y,0],y===-.48?.289:.202,.017,[Math.PI/2,0,0])
  }
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5
    swing.gem(azure,[Math.cos(a)*.242,-.36,Math.sin(a)*.242],.027,.074,.027,null,true)
  }
  swing.gem(azure,[0,-.87,0],.096,.27,.096,null,true)
  const matter=crafted(),frame=fuse(post),bell=fuse(swing.finish());scene.remove(post)
  const nodes=bells.map(({x,z,yaw})=>{
    const node=new T.Group(),pivot=new T.Group(),a=new T.Mesh(frame,matter),c=new T.Mesh(bell,matter)
    node.name='Windbell';a.name='Windbell frame';c.name='Windbell bell'
    a.castShadow=c.castShadow=a.receiveShadow=true
    pivot.position.y=2.14;pivot.add(c);node.add(a,pivot);scene.add(node)
    node.position.set(x,ground(x,z),z);node.rotation.y=yaw
    block(x,z,.77,2.8)
    return node
  })
  let rung=-1,start=-10
  return {
    ring(bell,t){rung=bells.indexOf(bell);start=t},
    // Far bells are smaller than a pixel in the haze.
    near(eye){nodes.forEach(({position:p},i)=>{nodes[i].visible=(p.x-eye.x)**2+(p.z-eye.z)**2<150**2})},
    update(time){
      if(rung<0)return
      const age=time-start
      const pivot=nodes[rung].children.at(-1)
      pivot.rotation.z=Math.sin(age*9)*.45*Math.exp(-age*1.25)
      if(age>4){pivot.rotation.z=0;rung=-1}
    }
  }
}
