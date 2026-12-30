// The throne hall: every way inside is open, nobody walks through a wall or off the
// floor, nothing hangs in the way of a rider, and the doors lead in and out again.
import assert from 'node:assert/strict'
import * as T from 'three'
import '../realms/install.js'
import {setRegion,ground,cellar} from '../route.js'
import {stepBody,vertical,touchdown} from '../cast/stride.js'
import {throne,throneFloor,throneCeiling,throneRoof,nearPearl} from '../throne-ground.js'
import {orbit} from '../cast/orbit.js'
import {palace,palaceFloor} from '../palace-ground.js'
import {throneHall} from './throne.js'

setRegion(4);cellar('throne')
assert.equal(ground(0,0),throne.floor)
const rooms=[false,true].map(mobile=>{
  const obstacles=[],scene=new T.Scene(),tick=throneHall({scene,clock:{value:0},ground,mobile,block(x,z,r,height=Infinity,over=r<1.5?7:14){
    const base=ground(x,z);assert([x,z,r].every(Number.isFinite),'a solid is broken');obstacles.push({x,z,r:r+.32,top:base+height,over:base+over})}})
  let tris=0,meshes=0,lights=0
  scene.traverse(o=>{
    if(o.isPointLight)lights++
    if(!o.isMesh&&!o.isPoints)return
    assert(o.name,'a part has no name');meshes++
    const g=o.geometry,p=g.attributes.position.array;for(let i=0;i<p.length;i++)assert(Number.isFinite(p[i]),'a broken point in '+o.name)
    if(o.isMesh)tris+=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)
  })
  assert(tris<=(mobile?80000:260000)&&meshes<=(mobile?20:26),`too much to draw: ${tris} in ${meshes}`);assert(lights<=(mobile?1:4))
  assert.equal(typeof tick,'function');return {obstacles,tris,scene}
})
const {obstacles}=rooms[0];assert.equal(obstacles.length,rooms[1].obstacles.length,'a phone has the same walls')
const {max}=Math,body=(x,z,alt=0)=>({x,z,alt,vy:0,flying:alt>0,air:alt>0,indoor:true})
function walk(name,x,z,stops){
  const h=body(x,z)
  for(const [a,b] of stops)for(let n=0;Math.hypot(a-h.x,b-h.z)>.25;n++){
    assert(n<1500,`${name}: stuck on the way to ${a}, ${b} at ${h.x.toFixed(1)}, ${h.z.toFixed(1)}`)
    const l=Math.hypot(a-h.x,b-h.z);stepBody(h,(a-h.x)/l*.07,(b-h.z)/l*.07,ground,obstacles,.18)
  }
  return h
}
const {enter}=throne
assert(nearPearl(walk('the way to the throne',enter.x,enter.z,[[0,-10],[0,-13.4]])),'the pearl is out of reach')
walk('the way out',0,-13.4,[[0,-10],[0,20.4]])
for(const s of [-1,1]){
  walk('side aisle',enter.x,enter.z,[[s*4,12],[s*12,12],[s*12.1,-10],[s*12.1,-22],[s*9.5,-20.5],[s*12.1,-19],[s*12.1,19.5],[s*4,19.8]])
  for(const z of [12,4,-4,-11.6])walk('between the pillars',0,max(z,-9),[[s*5,max(z,-10)],[s*12.4,z]])
}
// Push outward from many places, on foot and in the air.
let pushes=0
for(const alt of [0,.8,2.4,4.5,7])for(let x=-13;x<=13;x+=2.6)for(let z=-22;z<=20;z+=2.8){
  if(alt>throneCeiling(x,z)||throneFloor(x,z)<8||obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+.01&&throneFloor(x,z)+alt<=o.top))continue
  for(let k=0;k<12;k++){
    const h=body(x,z,alt),a=k*Math.PI/6+.07;for(let i=0;i<420;i++)stepBody(h,Math.cos(a)*.1,Math.sin(a)*.1,ground,obstacles,.18);pushes++
    assert(ground(h.x,h.z)>=throne.floor&&Math.abs(h.x)<throne.half-.2&&h.z<throne.door-.2&&h.z>throne.back+.2,`out through a wall at ${h.x.toFixed(1)}, ${h.z.toFixed(1)}, ${alt} m up`)
  }
}
// A rider under the ceiling keeps clear of the great pearl.
const {pearl}=throne;for(let x=-7;x<=7;x+=.5)for(let z=-20;z<20;z+=.5)assert(throneFloor(x,z)+throneCeiling(x,z)+1.9<pearl.y-pearl.r+.05,'a hat touches the pearl')
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0),at=new T.Vector3(),parts=names=>rooms[0].scene.children.filter(m=>names.includes(m.name))
rooms[0].scene.updateMatrixWorld(true)
// Coming down from as high as she can fly, she stands on something that is there.
const things=parts(['Floor of green jade','Stone of the hall','Gold of the hall','The shell throne','Coral of the hall']);let falls=0
for(let x=-12.8;x<=13;x+=1.5)for(let z=-22;z<=20;z+=1.3){
  const high=throneCeiling(x,z),g=throneFloor(x,z);if(obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r&&g+high<=o.top))continue
  const h={...body(x,z,high),landing:true,returnTo:null};for(let i=0;i<900&&h.air&&!h.support;i++)vertical(h,1/60,ground,obstacles,false,false,throneCeiling(h.x,h.z),{aim:0,floor:.18})
  const y=ground(h.x,h.z)+h.alt;falls++
  // Something under her, or a rail within the width of her body.
  const held=h.alt<.05||[[0,0],[.6,0],[-.6,0],[0,.6],[0,-.6],[.43,.43],[-.43,.43],[.43,-.43],[-.43,-.43]].some(([a,b])=>{ray.set(at.set(h.x+a,y+.4,h.z+b),down);const hit=ray.intersectObjects(things,false)[0];return hit&&y-hit.point.y<.75})
  assert(held,`she lands on thin air at ${h.x.toFixed(1)}, ${h.z.toFixed(1)}, ${h.alt.toFixed(1)} m up`)
}
// The lens stays below the painted ceiling, however she flies and looks.
const heaven=parts(['Painted night']);let views=0
for(let x=-13;x<=13;x+=1.3)for(let z=-23;z<=21;z+=1.1){
  ray.set(at.set(x,throne.floor+8,z),up);const hit=ray.intersectObjects(heaven,false)[0];if(hit)assert(throneRoof(x,z)<hit.point.y-.2,`the lens may leave through the ceiling at ${x.toFixed(1)}, ${z.toFixed(1)}`)
}
for(const range of [1,1.8])for(const pitch of [-.2,-.5,-.8,-1.2])for(let x=-12;x<=12;x+=3)for(let z=-22;z<=20;z+=3)for(const share of [0,.5,1]){
  if(throneFloor(x,z)<8)continue
  const alt=throneCeiling(x,z)*share,feet=ground(x,z)+alt;if(obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r&&feet<=o.top))continue
  for(let k=0;k<6;k++){const c=orbit()({x,z,feet,pivot:feet+2.02,yaw:k*Math.PI/3+.1,pitch,full:4.7*range+1.5,side:.35,ground,obstacles,dt:0,cut:true,roof:throneRoof});views++;assert(c.y<throneRoof(c.x,c.z)+.25,`the lens is above the ceiling at ${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)}`)}
}
// Behind her there is never a post, a pillar or the throne around the lens.
const stuck=[],inside=[[0,throne.shell.z+.55,3.3,.86+1.2]];for(const s of [-1,1]){for(const z of throne.pillars)inside.push([s*throne.aisle,z,.9,12]);for(const z of [20,12,4,-4,-12,-20])inside.push([s*(throne.half-.05),z,.52,12])}
for(let x=-13.2;x<=13.2;x+=.4)for(let z=-22.6;z<=20.6;z+=.4){
  if(throneFloor(x,z)<8||obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r))continue
  const feet=ground(x,z);for(let k=0;k<12;k++)for(const pitch of [.1,-.4]){const c=orbit()({x,z,feet,pivot:feet+1.72,yaw:k*Math.PI/6,pitch,full:4.7,side:0,ground,obstacles,dt:0,cut:true,roof:throneRoof});views++
    for(const [u,v,r,h] of inside)if(Math.hypot(c.x-u,c.z-v)<r&&c.y<throne.floor+h)stuck.push([x,z,k*30,u,v].map(n=>+n.toFixed(1)).join(' '))}
}
assert.equal(stuck.length,0,'the lens is inside a post, a pillar or the throne: '+stuck.slice(0,5).join(' | '))
// And it glides there: a slow turn at any height never makes it leap.
let worst=0
for(const [x,z] of [[0,-9],[0,4],[4,12],[-4,-4],[11.5,4],[-11.5,-12]])for(const share of [.5,1])for(const pitch of [-.3,-.6,-.9]){
  const alt=throneCeiling(x,z)*share,feet=ground(x,z)+alt,lens=orbit();let was=null
  for(let i=0;i<400;i++){const c=lens({x,z,feet,pivot:feet+2.02,yaw:i*Math.PI/200,pitch,full:5.3,side:.35,ground,obstacles,dt:1/60,cut:!i,roof:throneRoof});if(was)worst=Math.max(worst,Math.hypot(c.x-was.x,c.y-was.y,c.z-was.z));was=c}
}
assert(worst<.5,'the lens leaps '+worst.toFixed(2)+' m in one frame')
let lands=0
for(let x=-13.4;x<=13.4;x+=.8)for(let z=-23;z<=21;z+=.8){
  const h=body(x,z,2.5);touchdown(h,ground,obstacles,.18);lands++
  assert(ground(h.x,h.z)>=throne.floor&&!obstacles.some(o=>Math.hypot(o.x-h.x,o.z-h.z)<o.r-.06&&ground(h.x,h.z)+.05<o.top),`a bad landing at ${h.x.toFixed(1)}, ${h.z.toFixed(1)} from ${x.toFixed(1)}, ${z.toFixed(1)}`)
}
cellar(false)
assert(ground(palace.x,palace.porch.front-.4)>palace.high-.1&&palaceFloor(palace.x,palace.porch.front-.4)!==null,'the way out ends beside the porch')
console.log(`The throne hall: every way is open, ${obstacles.length} solids hold against ${pushes} pushes, ${lands} landings and ${falls} flights end well, ${views} views stay under the ceiling and the lens never moves more than ${worst.toFixed(2)} m a frame. ${Math.round(rooms[0].tris/1000)}k triangles, ${Math.round(rooms[1].tris/1000)}k on a phone.`)
