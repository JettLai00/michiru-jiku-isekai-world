import * as T from 'three'
import {random,region} from '../route.js'
import {bench,iron,ivory,azure,gold,teal} from './kit.js'
import {width,depth,tracks,gates,exitGate} from './network.js'
import {embellish} from './road-pass.js'
import {understory} from './road-understory.js'
import {roadWeather,roadSky} from './weather.js'
import {roadForest,rocks,fieldOf,crafted,fuse} from './road-forest.js'
import {noise} from '../scenery/horizon.js'
import {roadShores} from './road-shores.js'
import {roadVistas} from './road-vistas.js'
import {bells,roadsideBells} from './bells.js'
import {palettes} from '../cast/toon.js'

const {sin,cos,PI,min,max,floor}=Math
const moods=[0xb9d9ea,0xf0b98c,0x4b4a86,0xb7d8ec,0xa3d6de,0xb6d6e6,0xcfdfe6,0x3f4585,0xb8717c,0xd98f68,0xf0c795,0x4377a0,0xefc4c0,0x4d7a93].map(c=>new T.Color(c))
const cool=palettes.map(([c])=>new T.Color(c)),warm=palettes.map(([,c])=>new T.Color(c))

// Rotate each lintel so neither foot is on a path through the junction.
function opening(p){
  if(p===exitGate)return 0
  const nearby=tracks.filter(t=>t.a===p.id||t.b===p.id)
    .flatMap(t=>t.a===p.id?t.points.slice(0,6):t.points.slice(-6))
  let best=-1,yaw=0
  for(let j=0;j<72;j++){
    const a=j*PI/72
    let gap=Infinity
    for(const s of [-2.65,2.65])for(const q of nearby)
      gap=min(gap,Math.hypot(q.x-p.x-s*cos(a),q.z-p.z+s*sin(a)))
    if(gap>best){best=gap;yaw=a}
  }
  return yaw
}

export function arch({scene,ground,block},p=exitGate){
  const {x,z}=p,a=bench(scene,x,ground(x,z),z),yaw=opening(p)
  for(const s of [-1,1]){
    const u=s*2.65
    a.rod(iron,[u,-1,0],[u,4.6,0],.39,.24)
    // Rough footing blocks, set a little askew by a century of frost.
    a.box(0x8a8373,[u,-.76,0],1.06,1.68,1.02,[0,.05*s,.012])
    a.box(0x9b9382,[u+.01,.17,0],.92,.22,.9,[0,-.07*s,0])
    a.rod(teal,[u,.58,0],[u,3.65,0],.391,.313)
    for(const y of [.5,3.6,4.3])a.box(gold,[u,y,0],.84,.16,.84)
    for(let j=0;j<8;j++){
      const dx=cos(j*PI/4),dz=sin(j*PI/4)
      a.rod(gold,[u+.39*dx,.58,.39*dz],[u+.315*dx,3.6,.315*dz],.019)
    }
    a.rod(gold,[u,3.46,0],[s*1.32,4.74,0],.13)
    a.box(iron,[u*.61,4.83,0],3.37,.28,.56,[0,0,-s*.18])
    a.box(gold,[u*.61,5.01,0],3.48,.07,.62,[0,0,-s*.18])
    a.rod(gold,[u,4.36,0],[u,5.76,0],.14,0)
    for(const side of [-1,1]){
      a.gem(gold,[u,2.22,side*.36],.155,.53,.072)
      a.gem(azure,[u,2.22,side*.418],.079,.32,.04,null,true)
      for(let j=0;j<6;j++)a.gem(ivory,[s*(.83+.43*j),5.12-.079*j,.31*side],.05,.082,.02,null,true)
    }
    a.gem(azure,[u*.72,3.55,0],.145,.39,.145,null,true)
    a.rod(gold,[u*.72,3.9,0],[u*.72,4.68,0],.026)
    block(x+u*cos(yaw),z-u*sin(yaw),.34,5.65)
  }
  a.hoop(gold,[0,4.76,0],.72,.08)
  a.hoop(azure,[0,4.76,0],.58,.026,null,true)
  a.gem(azure,[0,4.76,0],.19,.53,.26,null,true)
  a.gem(ivory,[0,4.76,0],.5,.089,.09,null,true)
  // The inlay follows the actual surface even on sloping roads.
  const root=a.finish(),holder=new T.Group()
  root.rotation.y=yaw
  embellish(p===exitGate?gates[region]:p,root)
  holder.name='Trail arch';holder.position.copy(root.position);scene.add(holder);holder.attach(root)
  const ring=bench(scene,x,ground(x,z),z)
  for(let i=0;i<36;i++){
    const t=i*PI/18,u=sin(t)*1.73,v=cos(t)*1.73,h=ground(x+u,z+v)-holder.position.y
    ring.gem(i%3?azure:ivory,[u,h+.068,v],.055,.039,i%3?.122:.202,[0,t,0],true)
  }
  holder.attach(ring.finish())
  // One mesh for the whole gate.
  const gate=new T.Mesh(fuse(holder,false),crafted())
  gate.name='Trail arch';gate.position.copy(holder.position);gate.receiveShadow=gate.castShadow=true
  scene.remove(holder);scene.add(gate)
  return gate
}

// A wayside lantern: a stone foot, an iron post with a scrolled arm, and an
// enamel lamp that hangs clear of the post.
function lantern(hot,simple=false){
  const a=bench(new T.Group()),c=hot?0x7a3040:0x1f6a78,n=simple?4:8
  a.box(0x8a8375,[0,-.12,0],.5,.46,.5,[0,.2,0]);a.box(0x9c9484,[0,.17,0],.36,.16,.36,[0,-.12,0])
  a.rod(0x35303c,[0,.2,0],[0,2.62,0],.062,.042,false,n)
  if(!simple){
    for(const h of [.3,1.1,2.5])a.rod(gold,[0,h-.03,0],[0,h+.03,0],.085,.085,false,n)
    a.gem(gold,[0,2.74,0],.06,.14,.06)
  }
  let last=[0,2.3,0]
  for(let i=1,m=simple?2:7;i<=m;i++){const t=i/m,q=[.56*sin(t*PI*.62)+.02*t,2.3+.34*sin(t*PI*.86),0];a.rod(0x35303c,last,q,.026,.022,false,simple?3:5);last=q}
  const [x,y]=last
  a.rod(0x35303c,[x,y,0],[x,y-.14,0],.01,.01,false,3)
  a.rod(c,[x,y-.34,0],[x,y-.13,0],.24,.035,false,n)
  a.rod(hot?0xff9a58:0xffdf9a,[x,y-.72,0],[x,y-.35,0],.105,.13,true,simple?4:8)
  a.rod(c,[x,y-.79,0],[x,y-.71,0],.09,.15,false,n)
  if(!simple){
    a.rod(gold,[x,y-.35,0],[x,y-.325,0],.25,.25,false,n);a.gem(gold,[x,y-.86,0],.04,.09,.04)
    for(let i=0;i<4;i++){const u=sin(i*PI/2+.785),v=cos(i*PI/2+.785);a.rod(0x35303c,[x+u*.12,y-.73,v*.12],[x+u*.155,y-.34,v*.155],.011,.011,false,4)}
  }
  return fuse(a.finish())
}
export function roadside(world){
  const {block,ground,overland:f,mobile}=world,field=fieldOf(world)
  const rand=random(4953),trees=[],bushes=[],taken=new Map()
  const clear=(x,z,r)=>f.road[f.cell(x,z)]>r&&ground(x,z)>1&&
    !world.plinths?.some(b=>(b.x-x)**2+(b.z-z)**2<(b.r+3)**2)
  // Leave a sightline from each approach to its monument. Keep short
  // trees in the foreground instead of clearing an entire hillside.
  const views=tracks.flatMap(t=>[t.a,t.b].map(id=>{
    const p=t.points[id===t.a?32:t.points.length-33],q=f.monuments[id]
    const dx=q.x-p.x,dz=q.z-p.z
    return {p,dx,dz,n:dx*dx+dz*dz,start:ground(p.x,p.z)+2,end:q.y+6}
  }))
  // Trunks keep their distance, so every crown has room for its own shape.
  function room(x,z,r){
    const u=floor(x/6),v=floor(z/6)
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [a,b,s] of taken.get((u+i)+','+(v+j))??[])if((a-x)**2+(b-z)**2<max(r,s)**2)return false
    return true
  }
  const take=(x,z,r)=>{const k=floor(x/6)+','+floor(z/6);if(!taken.has(k))taken.set(k,[]);taken.get(k).push([x,z,r])}
  function tree(x,z,id,h){
    const y=ground(x,z)
    for(const {p,dx,dz,n,start,end} of views){
      if(Math.abs(x-p.x)>78||Math.abs(z-p.z)>78)continue
      const t=((x-p.x)*dx+(z-p.z)*dz)/n
      if(t<=0||t>=1)continue
      const gap=Math.hypot(x-p.x-t*dx,z-p.z-t*dz)
      if(gap<1.7+.36*h)h=min(h,start+(end-start)*t-y-.45)
    }
    if(!room(x,z,.3*h))return
    if(h<2.6){if(h>1)bushes.push({x,y,z,id,h:min(h,1.4)});return}
    trees.push({x,y,z,id,h});take(x,z,.3*h)
    block(x,z,h*.04,h*.85)
    // Young growth and brush gather at the foot of a grove.
    // Phones draw fewer, from the same dice, so both share one layout.
    for(let k=0;k<2;k++){
      const a=rand()*6.283,d=1.4+rand()*h*.32,u=x+cos(a)*d,v=z+sin(a)*d,keep=rand()<.62,s=.5+rand()*.85
      if(keep&&!(mobile&&k)&&f.way(u,v)>3.4&&ground(u,v)>1.6)bushes.push({x:u,y:ground(u,v),z:v,id,h:s})
    }
  }
  // Groves and open meadows, instead of an even scatter.
  const grove=(x,z)=>noise(x*.021+11,z*.021+7)*.68+noise(x*.06+3,z*.06+19)*.32
  for(let i=0;i<5200;i++){
    const x=(rand()-.5)*(width-22),z=(rand()-.5)*(depth-22),g=grove(x,z),dense=rand()
    if(dense>max(.05,(g-.4)*4.2)||!clear(x,z,6.5))continue
    const id=f.biome[f.cell(x,z)]
    tree(x,z,id,(id===8||id===9?5.5:6.5)+rand()*4+rand()**3*7)
  }
  const {kinds,pebble}=rocks(world),pigment=[0x9a968c,0xb39a80,0x8c8799,0x97a0a4,0x9aa49c,0x9a9a94,0xa09d90,0x82879a,0x6b5b63,0x65544f,0xa39a88,0xa9b8c4,0xa79a96,0x8a9488]
  function rock(x,z,h,solid=true){
    const id=f.biome[f.cell(x,z)],kind=rand()<.45?0:rand()<.62?1:2,wide=h*(kind===2?.7:1.08)
    const tones=(rand()-.5)*.14+.96
    field.add(kinds[kind],{x,y:ground(x,z)+h*(kind===1?.12:.2),z,size:wide,tall:h*(kind===2?1.05:1),deep:wide*(.78+rand()*.3),yaw:rand()*6.28,lean:(rand()-.5)*.24,roll:(rand()-.5)*.24,color:new T.Color(pigment[id]).multiplyScalar(tones)})
    if(solid)block(x,z,.85*h,h)
  }
  function outcrop(x,z,h){
    if(!room(x,z,h*1.2))return
    rock(x,z,h);take(x,z,h*1.3)
    // Broken pieces lie below the parent rock.
    for(let k=0,n=2+floor(rand()*4);k<n;k++){
      const a=rand()*6.283,d=h*(.85+rand()*.9),u=x+cos(a)*d,v=z+sin(a)*d
      if(f.way(u,v)>3&&ground(u,v)>.4)rock(u,v,h*(.14+rand()*.26),false)
    }
  }
  for(let i=0;i<900;i++){
    const x=(rand()-.5)*(width-22),z=(rand()-.5)*(depth-22)
    if(!clear(x,z,9)||rand()>.25+f.steep(x,z)*1.4)continue
    outcrop(x,z,.62+rand()**2*3)
  }
  // Tumbled stone hides the join between each monument and its hill.
  for(const q of f.monuments)for(let k=0;k<9;k++){
    const a=k*2.4+rand()*.5,d=6.7+rand()*1.6,x=q.x+cos(a)*d,z=q.z+sin(a)*d
    if(f.way(x,z)>2.8&&ground(x,z)>.6)rock(x,z,.3+rand()**2*.9,false)
  }
  const matter=crafted(),lamps=[false,true].map(hot=>field.kind('Road lantern '+(hot?'ember':'gold'),{at:[mobile?26:48],reach:330,
    lods:[[[lantern(hot),matter]],[[lantern(hot,true),matter]]],caster:[lantern(hot,true),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})]}))
  for(const {points,mode} of tracks){
    for(let i=12;i<points.length-11;i+=2){
      const p=points[i],q=points[i+1],dx=q.x-p.x,dz=q.z-p.z
      const sign=rand()<.5?-1:1
      const at=(d,t=0)=>[p.x-dz*d+dx*t,p.z+dx*d+dz*t]
      const [x,z]=at(sign*(3.3+rand()*.9)),y=ground(x,z),id=f.biome[f.cell(x,z)]
      // Stones thrown clear of the ruts line both edges.
      for(let k=0;k<4;k++){
        const [a,b]=at((rand()<.5?-1:1)*(1.5+rand()**1.6*2.2),rand()*2),s=.05+rand()**3*.2,yaw=rand()*6.28,light=.8+rand()*.35
        if(ground(a,b)>.5&&!(mobile&&k>1))field.add(pebble,{x:a,y:ground(a,b)+s*.12,z:b,size:s*1.15,tall:s*.72,deep:s,yaw,color:new T.Color(pigment[f.biome[f.cell(a,b)]]).multiplyScalar(light)})
      }
      if(!clear(x,z,2.1)||bells.some(b=>(b.x-x)**2+(b.z-z)**2<7))continue
      if(i%20===12){
        const h=mode==='sea'?.86:1
        // The lamp hangs over the road.
        field.add(lamps[+(id===8||id===9)],{x,y,z,size:h,yaw:Math.atan2(-(p.z-z),p.x-x)})
        block(x,z,.17,h*2.6)
      }else{
        const [u,v]=at(sign*(6.6+rand()*3.6))
        if(i%8===2&&clear(u,v,5.4))tree(u,v,id,6+rand()*4.6)
        else if(i%6===0&&clear(u,v,4)&&rand()<.7)bushes.push({x:u,y:ground(u,v),z:v,id,h:.5+rand()*.8})
        else if(rand()<.06&&clear(u,v,4.4))outcrop(u,v,.45+rand()*.8)
      }
    }
  }
  for(let i=bushes.length;i--;){const b=bushes[i];if(f.way(b.x,b.z)<2.6+b.h*.8||ground(b.x,b.z)<1.4)bushes.splice(i,1)}
  roadForest(world,trees,bushes)
  world.counts={trees:trees.length,bushes:bushes.length}
  return (time,hero,camera)=>field.update(camera?.position??hero,camera)
}

export function highroad(world){
  const {scene,sun,overland:f,mobile,renderer}=world
  f.weather=new T.Vector4()
  const coast=roadShores(world)
  const weather=roadWeather(world),vistas=roadVistas(world)
  roadSky(world)
  world.plinths=world.obstacles.slice()
  const forest=roadside(world)
  understory(world)
  world.bells=roadsideBells(world)
  const arches=gates.map(g=>arch(world,g))
  scene.fog.density=mobile?.0046:.0041
  sun.position.multiplyScalar(3.1)
  const field=fieldOf(world),light=new T.Vector3(),centre={x:1e9,z:1e9},reach=mobile?105:150
  // The sun follows the traveller in long strides, so shadows stay crisp.
  function shine(eye){
    if((eye.x-centre.x)**2+(eye.z-centre.z)**2<38**2)return
    centre.x=eye.x;centre.z=eye.z
    const c=sun.shadow.camera
    sun.shadow.radius=1.1
    c.position.copy(sun.position);c.lookAt(0,0,0);c.updateMatrixWorld()
    light.set(eye.x,f.ground(eye.x,eye.z),eye.z).applyMatrix4(c.matrixWorldInverse)
    const step=reach*2/sun.shadow.mapSize.x,u=Math.round(light.x/step)*step,v=Math.round(light.y/step)*step
    Object.assign(c,{left:u-reach,right:u+reach,top:v+reach,bottom:v-reach,near:-light.z-reach*1.3-40,far:-light.z+reach*1.3})
    c.updateProjectionMatrix();field.cast(eye.x,eye.z,reach*1.12);renderer.shadowMap.needsUpdate=true
  }
  let settled=false
  // Runs after the final camera is known, so a drone sees its own district.
  world.arrive=(time,camera)=>{
    // Planting made by the art layer is seated in the same shade.
    if(!settled){settled=true;f.settle(world.obstacles)}
    camera.updateMatrixWorld()
    const eye=camera.position,share=weather(eye),{shadowDye,rimDye}=world.pigments
    shine(eye);forest(time,eye,camera);coast(time,eye,camera);vistas(time,eye)
    world.bells.near(eye)
    for(const g of arches)g.visible=(g.position.x-eye.x)**2+(g.position.z-eye.z)**2<330**2
    for(const [to,from] of [[scene.fog.color,moods],[shadowDye.value,cool],[rimDye.value,warm]]){
      to.setRGB(0,0,0);for(let i=0;i<share.length;i++)to.r+=from[i].r*share[i],to.g+=from[i].g*share[i],to.b+=from[i].b*share[i]
    }
  }
  return time=>world.bells.update(time)
}
