import { CatmullRomCurve3, Vector3 } from 'three'

import {regions} from './regions.js'
import {vaultFloor} from './adventure/vault.js'
import {trainFloor} from './train-ground.js'
import {throneFloor} from './throne-ground.js'
import {palaceFloor,onPalace,palaceWay,mainland} from './palace-ground.js'
export let region=0,below=false,overland=null
export function useLandscape(field){overland=field}
// A room of its own under this land: 'vault', 'throne', 'train' or none.
export function cellar(room){below=room||false}
const aster = [
  {x:-12,z:40,name:"The Watcher’s Arch",by:"The watcher",line:"Somebody has cut three small notches in the stone.",note:''},
  {x:-64,z:3,name:"Violet Hollow",by:"The crystal",line:"The broken crystal hums the start of a song.",note:''},
  {x:55,z:34,name:"Five Seats",by:"The campers",line:"There are five places around a fire that is still warm.",note:''},
  {x:36,z:-24,name:"Moonwell Shore",by:"The well keeper",line:"The same blessing is written on both sides of the silver moon.",note:''},
  {x:-12,z:-51,name:"The First Meridian",by:"The star painters",line:"For one heartbeat, every ring turns toward me.",note:''}
]
const first={x:0,z:72,name:"Dawnrise Heights",by:"The journey begins",line:"The whole of Ardora lies below us.",note:''}
export let sites,home,locations,epilogue,roads
export const sitesFor=id=>regions[id].sites||aster
// The sixth local map entry is always the trailhead. The other five are echoes.
export const trailhead=5
export const canTravel=(id,index)=>Number.isInteger(id)&&id>=0&&id<regions.length&&
  index===trailhead
const ending="Five lights answer from across the water. The far gate of the city opens, and every window behind it catches the sun."
export function random(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
export const clamp=v=>Math.min(1,Math.max(0,v))
export function smooth(a,b,x){const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// Paths double as a connected graph for optional guided walks.
function road(i,j,...points){
  const a=locations[i],b=locations[j]
  const curve=new CatmullRomCurve3([[a.x,a.z],...points,[b.x,b.z]].map(([x,z])=>new Vector3(x,0,z)))
  return {i,j,points:curve.getSpacedPoints(Math.ceil(curve.getLength()*2))}
}
const stride=1041,pathField=new Float32Array(stride*stride)
export function setRegion(id){
  overland=null
  region=id
  const row=regions[id]
  sites=sitesFor(id)
  home=id?{x:0,z:72,name:row.subtitle,by:row.name,note:row.intro}:first
  locations=[...sites,home]
  epilogue=row.epilogue||ending
  roads=row.roads?row.roads.map(points=>road(...points)):id===5?[
    road(5,0,[-7,78],[-21,82],[-35,80]),
    road(0,1,[-53,79],[-73,81],[-85,74]),
    road(1,2,[-97,75],[-83,94],[-66,100]),
    road(2,3,[-44,112],[-26,107],[-6,101],[17,110]),
    road(3,4,[54,107],[76,98],[91,81]),
    road(4,5,[77,68],[59,79],[43,75],[21,83],[8,78]),
    road(0,2,[-41,92],[-48,99]),road(3,5,[27,96],[12,92],[2,81])
  ]:id===6?[
    road(5,0,[-8,68],[-16,56],[-22,48]),
    road(0,1,[-29,34],[-49,39],[-69,29],[-75,10]),
    road(1,2,[-74,-9],[-61,-23],[-44,-31]),
    road(2,3,[-24,-45],[-11,-34],[16,-25],[37,-37]),
    road(3,4,[69,-20],[66,2],[80,25]),
    road(4,5,[60,48],[38,60],[25,69],[8,69]),
    road(0,3,[-18,31],[-6,12],[13,8],[31,-8],[42,-14])
  ]:id===7?[
    road(5,0,[0,60],[0,51]),
    road(0,1,[-8,35],[-28,31],[-47,20]),
    road(1,2,[-68,19],[-80,36],[-72,55],[-83,70]),
    road(2,3,[-58,94],[-33,87],[-4,98],[25,91]),
    road(3,4,[65,91],[81,77],[74,52]),
    road(4,0,[66,24],[48,34],[31,23],[14,32]),
    road(5,2,[-8,75],[-24,69],[-44,74],[-65,69])
  ]:id===3?[
    road(5,0,[0,65],[3,54],[9,42]),
    road(0,1,[9,29],[-3,20],[-24,30],[-48,31],[-55,24]),
    road(0,2,[9,29],[21,17],[43,25],[61,21],[63,15]),
    road(1,3,[-55,12],[-60,-6],[-45,-19],[-41,-33]),
    road(3,4,[-41,-45],[-33,-60],[-7,-53],[13,-44],[21,-50]),
    road(2,4,[63,3],[52,-16],[29,-25],[21,-42],[21,-50]),
    road(0,4,[9,29],[2,8],[-8,-10],[2,-32],[20,-43],[21,-50])
  ]:id===4?[
    road(5,0,[-1,63],[-8,50],[-10,43]),
    road(0,1,[-10,31],[-29,20],[-49,23],[-64,17],[-68,10]),
    road(0,2,[-10,31],[3,24],[18,28],[38,39],[53,29]),
    road(1,4,[-68,-2],[-62,-20],[-48,-26],[-25,-38],[-24,-44]),
    road(2,3,[53,17],[44,0],[51,-17],[44,-29]),
    road(3,4,[44,-41],[31,-52],[7,-42],[-15,-36],[-24,-44]),
    road(0,4,[-10,31],[-4,9],[-16,-5],[-11,-24],[-24,-44])
  ]:id===1?[
    road(5,0,[.2,67],[-2,59],[6,47],[8,43]),
    road(0,1,[8,32],[-5,23],[-21,24],[-36,39],[-51,37],[-56,33]),
    road(1,3,[-56,21],[-68,3],[-58,-12],[-43,-24]),
    road(3,4,[-43,-38],[-27,-54],[-8,-48],[9,-45],[19,-50]),
    road(0,2,[8,32],[26,18],[48,21],[61,13],[63,9]),
    road(2,4,[63,-4],[52,-20],[29,-25],[18,-39],[19,-50]),
    road(0,4,[8,32],[0,18],[-10,2],[-1,-17],[17,-36],[19,-50])
  ]:id===2?[
    road(5,0,[-1,67],[-10,62],[-21,57],[-22,50]),
    road(0,1,[-22,38],[-32,26],[-55,23],[-73,7],[-74,-3]),
    road(1,4,[-74,-15],[-65,-29],[-45,-31],[-26,-41]),
    road(0,4,[-22,38],[-12,24],[-8,13],[-21,-6],[-27,-25],[-26,-40]),
    road(5,2,[22,67],[44,58],[47,49]),
    road(2,3,[47,36],[36,23],[47,5],[62,-9],[63,-17]),
    road(3,4,[63,-29],[43,-39],[21,-26],[-4,-32],[-26,-40])
  ]:[
    road(5,0,[.7,67],[.9,63],[-1.4,58],[-8.5,52],[-12,46]),
    road(0,1,[-12,34],[-19,27],[-38,26],[-53,17],[-64,10]),
    road(1,4,[-64,-4],[-58,-14],[-41,-22],[-36,-36],[-27,-44],[-12,-47]),
    road(0,4,[-12,34],[-5,26],[1,14],[-3,2],[-16,-12],[-19,-26],[-12,-42]),
    road(4,3,[-12,-47],[2,-38],[13,-34],[28,-32],[36,-28]),
    road(3,2,[36,-18],[32,-4],[38,11],[51,21],[55,28]),
    road(2,5,[55,40],[38,49],[20,50],[6,56],[.9,63],[.7,67])
  ]
  // Distance field at 25cm resolution. One mask keeps stones, grass, map and paint aligned.
  pathField.fill(12)
  const stamp=(x,z)=>{
    const u=(x+130)*4,v=(z+130)*4
    for(let j=Math.round(v)-36;j<=v+36;j++)for(let i=Math.round(u)-36;i<=u+36;i++){
      const k=j*stride+i
      pathField[k]=Math.min(pathField[k],Math.sqrt((u-i)**2+(v-j)**2)*.25)
    }
  }
  for(const {points} of roads)for(const {x,z} of points)stamp(x,z)
  // The walked sand to the palace. It is on the map and kept free, but no guided walk uses it.
  if(id===4)for(let t=0;t<=1;t+=.04)stamp(44+1.6*Math.sin(t*Math.PI),-41-8*t)
  for(const p of locations)p.y=land(p.x,p.z)
  // Keep each new artefact off the footpath, choosing the clearest face
  // near the center of the level patch. The guide looks at the same point.
  if(id>=5&&!row.height)for(const p of sites){
    let best=-Infinity
    for(let j=0;j<48;j++){
      const a=j*Math.PI/24,x=p.x+2.89*sin(a),z=p.z-2.89*cos(a)
      const score=trail(x,z)+.47*cos(a-.51)
      if(score>best){p.look={x,z};best=score}
    }
  }
  for(let j=0;j<=res;j++)for(let i=0;i<=res;i++)heights[j*(res+1)+i]=altitude((i/res-.5)*size,(j/res-.5)*size)
}
export function trail(x,z){
  if(Math.abs(x)>=130||Math.abs(z)>=130)return 12
  const i=(x+130)*4,j=(z+130)*4,a=i|0,b=j|0,k=b*stride+a,u=i-a,v=j-b
  return (pathField[k]*(1-u)+pathField[k+1]*u)*(1-v)+(pathField[k+stride]*(1-u)+pathField[k+stride+1]*u)*v
}
export function clearing(x,z){
  let r=200
  for(const p of sites)r=Math.min(r,(x-p.x)**2+(z-p.z)**2)
  return Math.sqrt(r)
}
const {sin,cos,exp,sqrt}=Math
function land(x,z){
  if(regions[region].height)return regions[region].height(x,z)
  let shore=1-smooth(.84,1.04,sqrt((x/119)**2+((z-26)/99)**2)+.03*sin(z*.13+x*.04)+.033*cos(x*.15+z*.06))
  const hill=(u,v,w,h)=>exp(-((x-u)**2/(w*w)+(z-v)**2/(h*h)))
  if(region===5){
    const edge=69.67-.00198*x*x+.51*sin(.67*x)+.8*sin(.18*x)
    const margin=Math.min(z-edge,120-Math.abs(x)+2*cos(.24*z),128-z+.9*sin(.53*x))
    const level=60.25+1.25*cos(.14*x)+1.48*sin(.155*(z-72))+5.7*hill(-64,93,26,16)-7*hill(52,81,24,15)+4.5*hill(78,52,24,16)
    return -3+(level+3)*smooth(-12,.22,margin)
  }
  if(region===6){
    const margin=Math.min(122-Math.abs(x),121-z,z+81+4*cos(x*.14))
    const y=10.8+.108*(z+44)+.036*x+1.46*sin(.13*x-.07*z)+1.18*sin(.131*z+.018*x)+
      1.42*cos(.19*x+.052*z)+11*hill(-61,42,19,23)+6*hill(65,6,34,24)+6*hill(-30,100,40,22)
    return -3+(y+3)*smooth(-8,9,margin)
  }
  if(region===7){
    const margin=Math.min(119-Math.abs(x),123-z,z-2+3*sin(x*.13))
    const plateau=59.8+2.06*sin(.12*x)+2.45*cos(.14*z+.054*x)-.226*Math.max(0,65-z)
      +8.4*hill(40,52,25,23)+7*hill(-66,77,23,32)-5*hill(-18,46,29,13)
    const camp=1-smooth(5.5,12,Math.hypot(x-2,z-60))
    const home=1-smooth(0,6,Math.hypot(x,z-72))
    const y=plateau*(1-camp)+60.7*camp
    return -3+(3+y*(1-home)+60*home)*smooth(-12,9,margin)
  }
  let y=3.2+31*smooth(-8,88,z)+4*hill(0,77,17,26)+9*hill(58,35,24,36)+9*hill(-74,20,28,35)+22*hill(36,91,21,38)+20*hill(-45,79,26,27)
  y+=1.45*sin(x*.1+z*.045)+1.22*cos(z*.14-x*.09)+.68*sin(x*.22+z*.18)+.17*cos(.48*x-.32*z)
  if(region===3){
    const d=trail(x,z)
    const island=locations.reduce((v,p)=>Math.min(v,Math.hypot(x-p.x,z-p.z)),1000)
    const edge=Math.min(smooth(2.4,4.1,d),smooth(13,18,island+sin(x*.43)+cos(z*.55)))
    const plateau=24+20*smooth(-40,72,z)+2*cos(x*.085)+4*hill(0,79,16,15)
    return plateau-edge*(plateau+3)
  }else if(region===4){
    y=5.6+10*smooth(-17,85,z)+8.3*hill(0,79,24,23)+9*hill(-76,15,21,27)+4*hill(36,-39,22,13)
    y+=1.75*sin(x*.083+z*.12)+1.6*cos(z*.118-x*.064)+.64*sin(x*.26+z*.184)
  }else if(region===1){
    const d=trail(x,z)
    let span=smooth(5.6,10.5,d+1.1*sin(z*.31+x*.25)+.5*cos(x*.66-z*.18))
    const island=locations.reduce((v,p)=>Math.max(v,hill(p.x,p.z,21,20)),0)
    shore=1-span*(1-smooth(.16,.55,island+.05*sin(x*.38)*sin(z*.32)))
    y=3.8*hill(0,81,24,16)+11+20*smooth(0,82,z)+4*sin(z*.111+x*.033)+4*cos(x*.12+z*.024)+12*hill(-48,-32,22,29)+8*hill(62,12,30,36)
  }else if(region===2){
    shore*=1-smooth(7,12,trail(x,z))*Math.max(hill(15,-8,27,30),hill(-48,4,18,19))*1.4
    y=4.8*hill(0,80,24,14)+1.9+23*smooth(-19,93,z)+8*hill(0,75,24,29)+7*hill(60,0,18,28)+5*hill(-40,-40,33,26)+.9*sin(x*.15-z*.12)+.82*cos(z*.21)
  }
  return (y+3)*shore-3
}
function altitude(x,z){
  if(region!==4)return shaped(x,z)
  // The sand levels out where the bridge to the palace sets off.
  const near=(1-smooth(3.8,8.5,Math.abs(x-44)))*smooth(-39.4,-43,z)*(1-smooth(-50,-54,z)),y=shaped(x,z)
  return y+(6.56+.26*Math.max(0,z+47)-y)*near
}
function shaped(x,z){
  const y=land(x,z)
  if(regions[region].height)return y
  for(const p of sites){
    const d=Math.hypot(x-p.x,z-p.z)
    if(d<=4.3)return p.y
    if(d<(region===1||region===3?14:25)){
      const f=1-4.3*(1-smooth(4.3,region===1||region===3?14:25,d))/d
      return land(p.x+(x-p.x)*f,p.z+(z-p.z)*f)
    }
  }
  return y
}
// Use the same diagonal as PlaneGeometry for walking and ground contact.
export const size=272,res=408
const heights=new Float32Array((res+1)**2)
setRegion(0)
export function ground(x,z){
  if(overland)return overland.ground(x,z)
  if(below)return below==='throne'?throneFloor(x,z):below==='train'?trainFloor(x,z):vaultFloor(x,z)
  if(region===4&&z<=-47){const y=palaceFloor(x,z);if(y!==null)return z>-56?Math.max(y,seabed(x,z)):y}
  return seabed(x,z)
}
// True on built stone, false on the bare rock around it, null everywhere else.
ground.stone=(x,z)=>region!==4||overland||below||palaceFloor(x,z)===null?null:onPalace(x,z)
// The bare land, without what is built above it.
export function seabed(x,z){
  if(Math.abs(x)>=size/2||Math.abs(z)>=size/2)return -3
  let u=(x/size+.5)*res,v=(z/size+.5)*res
  const i=u|0,j=v|0,s=res+1,k=i+j*s
  u-=i;v-=j
  return heights[k+1]*u+heights[k+s]*v+(u+v<1?heights[k]*(1-u-v): (heights[k+s+1]-heights[k+1]-heights[k+s])*(u+v-1))
}
export function planWalk(start,goal,obstacles){
  // From the palace she first finds her way out to the sand.
  if(region===4&&obstacles&&onPalace(start.x,start.z)){
    const out=palaceWay(start,ground,obstacles)
    if(out)return out.concat(planWalk(mainland,goal))
  }
  const n=locations.length,paths=[],cost=Array(n).fill(Infinity),seen=new Set()
  let best=Infinity,entry
  for(const r of roads)r.points.forEach((p,k)=>{
    const d=dist(start,p)
    if(d<best){best=d;entry={r,k}}
  })
  const {r,k}=entry
  paths[r.i]=r.points.slice(0,k+1).reverse()
  paths[r.j]=r.points.slice(k)
  cost[r.i]=paths[r.i].length;cost[r.j]=paths[r.j].length
  for(let step=0;step<n;step++){
    let a=-1
    for(let i=0;i<n;i++)if(!seen.has(i)&&(a<0||cost[a]>cost[i]))a=i
    if(a===goal)break
    seen.add(a)
    for(const link of roads){
      if(link.i!==a&&link.j!==a)continue
      const b=link.i===a?link.j:link.i
      if(cost[a]+link.points.length<cost[b]){
        paths[b]=paths[a].concat(a===link.i?link.points:link.points.slice().reverse())
        cost[b]=paths[b].length
      }
    }
  }
  return paths[goal]
}
