// The way to the Dragon Palace: every path is open, no wall lets anybody in, and
// nobody can walk off the stone.
import assert from 'node:assert/strict'
import * as T from 'three'
import '../realms/install.js'
import {setRegion,ground,trail,sites,seabed,planWalk} from '../route.js'
import {stepBody,vertical,touchdown} from '../cast/stride.js'
import {palace,palaceFloor,onPalace,bridgeAt} from '../palace-ground.js'
import {buildPalace} from './palace.js'
import {gate} from './palace-door.js'

setRegion(4)
const X0=palace.x,obstacles=[],outside=new T.Scene()
const doors=buildPalace({scene:outside,clock:{value:0},ground,trail,mobile:false,sites,block(x,z,r,height=Infinity,over=r<1.5?7:14){
  const base=ground(x,z);assert([x,z,r,over].every(Number.isFinite),'a solid is broken');obstacles.push({x,z,r:r+.32,top:base+height,over:base+over})
}})
const body=(x,z)=>({x:x+X0,z,alt:0,flying:false})
function walk(name,x,z,stops){
  const h=body(x,z)
  for(const [X,b] of stops){
    const a=X+X0
    for(let n=0;Math.hypot(a-h.x,b-h.z)>.25;n++){
      assert(n<1500,`${name}: stuck on the way to ${X}, ${b} at ${(h.x-X0).toFixed(1)}, ${h.z.toFixed(1)}`)
      const l=Math.hypot(a-h.x,b-h.z);stepBody(h,(a-h.x)/l*.07,(b-h.z)/l*.07,ground,obstacles,.18)
    }
  }
}
for(const x of [-2.8,0,2.8])walk('bridge',x,-40,[[x,-79],[x,-40]])
walk('great arch',0,-79,[[0,-104]])
for(const s of [-1,1]){
  walk('side arch',0,-88,[[s*7,-94.5],[s*8.95,-96],[s*8.95,-102]])
  walk('side hall',0,-104,[[s*10,-106.2],[s*14,-106.2],[s*14,-100.8],[s*20.5,-100.8],[s*27,-100.9],[s*27,-111.5],[s*20.5,-111.6],[s*14,-111.5]])
  walk('garden',0,-104,[[s*10,-108],[s*12,-114.5],[s*24,-114.6],[s*28.8,-114.6],[s*28.8,-124],[s*27,-125.5],[s*27,-134]])
  walk('great hall',0,-108,[[0,-120.2],[s*8,-120],[s*18.5,-120.8],[s*19,-128],[s*19,-134.8],[0,-134.9]])
}
for(const [x,z,w,l] of [[0,-128.4,12.9,3.9],[-20.5,-106.2,3.6,2.7],[20.5,-106.2,3.3,2.4]])for(let k=0;k<240;k++){
  const a=k*Math.PI/120,h=body(x+Math.cos(a)*(w+5),z+Math.sin(a)*(l+2.6))
  if(ground(h.x,h.z)<8)continue
  for(let i=0;i<200;i++){const c=X0+x+Math.cos(a)*w*.5-h.x,e=z+Math.sin(a)*l*.3-h.z,q=Math.hypot(c,e);if(q<.1)break;stepBody(h,c/q*.07,e/q*.07,ground,obstacles,.18)}
  assert(Math.abs(h.x-X0-x)>=w||Math.abs(h.z-z)>=l,'walked through a wall at '+h.x.toFixed(1)+', '+h.z.toFixed(1))
}
for(const z of [-87.5,-115,-120.3])for(let k=0;k<360;k+=2){
  const a=k*Math.PI/180,h=body(0,z);for(let i=0;i<700;i++)stepBody(h,Math.cos(a)*.07,Math.sin(a)*.07,ground,obstacles,.18)
  assert(ground(h.x,h.z)>=7.6||h.z>-56,'walked off the edge at '+h.x.toFixed(1)+', '+h.z.toFixed(1))
}
// Nobody stands closer than a hand to a wall of a terrace, from either side.
const push=(x,z,dx,dz)=>{const h=body(x,z);for(let i=0;i<160;i++)stepBody(h,dx*.07,dz*.07,ground,obstacles,.18);return h}
for(const s of [-1,1]){
  for(let X=8.2;X<24;X+=.23)assert(push(s*X,-115.6,0,-1).z>-118.1,'inside the wall below the great hall at '+s*X)
  for(let z=-119.5;z>-135;z-=.31)assert(s*(push(s*27,z,-s,0).x-X0)>24.5,'inside the side of the upper terrace at '+z)
  for(let X=14;X<27.4;X+=.29)for(const [z,d] of [[-97.7,-1],[-114.6,1]]){const h=push(s*X,z,0,d);assert(d<0?h.z>-99.8:h.z<-112.6,'inside the terrace of a side hall at '+s*X)}
  for(let z=-47.6;z>-52;z-=.2){const h=push(s*7,z,-s,0);assert(s*(h.x-X0)>4.1||bridgeAt(h.z)-seabed(h.x,h.z)<.1,'inside the side of the bridge at '+z)}
}
// From the air she comes down on stone, on a rail or on a shell, never in a roof.
let landings=0
for(let X=-31;X<=31;X+=1.37)for(let z=-135.6;z<-48;z+=1.49){
  const floor=palaceFloor(X+X0,z);if(floor===null)continue
  for(const direct of [false,true]){
    const h=Object.assign(body(X,z),{alt:46-floor,flying:true,air:true,vy:0,landing:true})
    if(direct)touchdown(h,ground,obstacles)
    else for(let i=0;i<900&&h.air;i++)vertical(h,1/30,ground,obstacles,false,false,32)
    // A railing at the edge of a terrace counts from the terrace.
    const y=ground(h.x,h.z),at=`${X.toFixed(1)}, ${z.toFixed(1)}`
    assert(!h.flying,'never lands from '+at)
    const up=y+h.alt-Math.max(...[[0,0],[.9,0],[-.9,0],[0,.9],[0,-.9]].map(([a,b])=>ground(h.x+a,h.z+b)))
    assert(up<3.2,`lands ${up.toFixed(1)} m above ${(h.x-X0).toFixed(1)}, ${h.z.toFixed(1)} from ${at}`)
    assert(!obstacles.some(o=>y+h.alt<o.top-.05&&Math.hypot(o.x-h.x,o.z-h.z)<o.r-.05),'lands in a solid from '+at);landings++
  }
}
// Whoever comes up the stairs sees the whole door: no pillar, lamp or beam before it.
{
  outside.updateMatrixWorld(true);const near=[],a=new T.Vector3()
  // Everything built in front of the door, lanterns and pearls too, without the light itself.
  outside.traverse(o=>{
    if(!o.isMesh||/door|light behind/i.test(o.name)||o.name==='Lantern light')return
    const p=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:p.count,own=new T.Matrix4()
    for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
      if(o.isInstancedMesh){o.getMatrixAt(k,own);own.premultiply(o.matrixWorld)}else own.copy(o.matrixWorld)
      if(o.isInstancedMesh&&(Math.abs(own.elements[12]-X0)>10||own.elements[14]<-127||own.elements[14]>-90))continue
      for(let i=0;i<n;i+=3){const t=[0,1,2].map(q=>a.fromBufferAttribute(p,I?I.getX(i+q):i+q).applyMatrix4(own).toArray());if(t.some(q=>Math.abs(q[0]-X0)<9&&q[2]>-127&&q[2]<-90))near.push(...t.flat())}
    }
  })
  const all=new T.BufferGeometry();all.setAttribute('position',new T.Float32BufferAttribute(near,3));const walls=[new T.Mesh(all,new T.MeshBasicMaterial({side:T.DoubleSide}))]
  const ray=new T.Raycaster(),to=new T.Vector3(),eye=new T.Vector3();let looks=0
  for(const [X,z] of [[0,-100],[-3,-106],[3,-106],[0,-110],[-5,-113],[5,-113],[0,-117],[-3,-118],[3,-118]])for(const u of [-.92,-.5,0,.5,.92])for(const v of [.06,.35,.65,.92])for(const up of [2,3.4]){
    // The camera is behind her and a little higher.
    eye.set(X0+X*1.1,ground(X0+X,z)+up,z+5);to.set(X0+u*gate.half,gate.floor+v*gate.top,gate.wall+.45).sub(eye);const far=to.length()
    ray.set(eye,to.normalize());ray.far=far-.05;const hit=ray.intersectObjects(walls,false)[0]
    // Seen from below, the floor of the porch covers the threshold, and only that.
    assert(!hit||v<.1&&hit.point.y<gate.floor+.03,`something at ${hit?.point.toArray().map(q=>q.toFixed(1))} hides the door from ${X}, ${z} at ${u}, ${v}`);looks++
  }
  // It opens for whoever comes, shuts behind them, and never jumps.
  let t=0,was=doors.open;const run=(n,at)=>{for(let i=0;i<n*30;i++){doors.tick(t+=1/30,{x:X0,alt:0,...at});assert(Math.abs(doors.open-was)<.05,'the door jumps');was=doors.open}}
  run(1,{z:-60});assert.equal(doors.open,0);run(3,{z:-113});assert.equal(doors.open,1);run(4,{z:-90});assert.equal(doors.open,0);run(3,{z:-113,alt:20});assert.equal(doors.open,0)
  assert.equal(looks,360)
  // Over the whole swing each leaf keeps to its own half, inside the frame and before the back wall.
  const p=new T.Vector3();let steps=0
  for(let i=0;i<60;i++){
    doors.tick(t+=1/30,{x:X0,z:-113,alt:0});steps+=doors.open>0&&doors.open<1
    for(const [k,leaf] of doors.leaves.entries()){leaf.updateMatrixWorld(true);const q=leaf.geometry.attributes.position;for(let j=0;j<q.count;j++){
      p.fromBufferAttribute(q,j).applyMatrix4(leaf.matrixWorld);const side=(p.x-X0)*(k?-1:1)
      assert(side>0&&side<gate.half+.1&&p.z<gate.wall+.2&&p.z>gate.wall-gate.deep+.05,`leaf ${k} at ${p.toArray().map(n=>n.toFixed(2))}, ${doors.open.toFixed(2)} open`)}}
  }
  assert(steps>20&&doors.open===1)
}
// Over the ridges the water is free.
for(const [X,y] of [[-20.5,25.2],[20.5,22.6],[0,40]]){
  const h=Object.assign(body(X,-90),{flying:true,air:true})
  for(let i=0;i<620;i++){stepBody(h,0,-.07,ground,obstacles,.18);h.alt=y-ground(h.x,h.z)}
  assert(h.z<-130,'an invisible wall over the hall at '+X+', '+h.z)
}
// Who is set down close to a rail or a wall stays near, and on the stone.
for(let X=-29.9;X<30;X+=.77)for(let z=-135.4;z<-48;z+=.83){
  if(!onPalace(X+X0,z)||!obstacles.some(o=>Math.abs(Math.hypot(o.x-X-X0,o.z-z)-o.r)<.05)||obstacles.some(o=>Math.hypot(o.x-X-X0,o.z-z)<o.r-.05))continue
  const h=body(X,z);touchdown(h,ground,obstacles)
  assert(onPalace(h.x,h.z),'set down on the bare rock from '+X+', '+z);assert(Math.hypot(h.x-X-X0,h.z-z)<4.6,'set down far from '+X+', '+z)
}
// A guided walk home starts from anywhere on the stone.
let walks=0
for(let X=-29;X<=29;X+=4.1)for(let z=-135;z<-47;z+=4.7){
  if(!onPalace(X+X0,z)||obstacles.some(o=>Math.hypot(o.x-X-X0,o.z-z)<o.r))continue
  const h=body(X,z),way=planWalk(h,2,obstacles).slice(0,400);let k=0
  for(let i=0;i<9000&&h.z<-42;i++){
    while(k<way.length-1&&Math.hypot(way[k].x-h.x,way[k].z-h.z)<.56)k++
    const dx=way[k].x-h.x,dz=way[k].z-h.z,l=Math.hypot(dx,dz)||1;stepBody(h,dx/l*.07,dz/l*.07,ground,obstacles,.18)
  }
  assert(h.z>=-42,`the way home from ${X.toFixed(1)}, ${z.toFixed(1)} ends at ${(h.x-X0).toFixed(1)}, ${h.z.toFixed(1)}`);walks++
}
// Only this land has it, and the sand ends where the map ends.
assert.equal(seabed(400,0),-3);assert.notEqual(palaceFloor(X0,-87),null)
setRegion(0);assert.equal(ground(X0,-87),seabed(X0,-87))
console.log('The Dragon Palace: every way is open, '+obstacles.length+' solids hold, '+landings+' landings and '+walks+' walks home end well.')
