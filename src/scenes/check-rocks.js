// The rocks of Dragonfall are solid where they are seen: hardly any stone stands out of
// the circles that stop her, no path is narrower for it, and she still gets everywhere.
import assert from 'node:assert/strict'
import * as T from 'three'
import '../realms/install.js'
import {setRegion,ground,trail,sites,locations} from '../route.js'
import {build,round} from '../realms/nest.js'
import {vents} from '../realms/fumaroles.js'
import {stepBody} from '../cast/stride.js'

const {hypot,abs,sin,cos,PI,max,min,ceil,floor}=Math
{
  const [x,z,r]=round([[1,0],[-1,0],[0,1],[.2,.3],[0,-1]]);assert(hypot(x,z)<.06&&abs(r-1)<.06,'the smallest circle')
  const [u,w,q]=round([[5,5],[9,5]]);assert(hypot(u-7,w-5)<.06&&q>1.99&&q<2.07)
}
// Enough of a page for the painted crater.
globalThis.document??={createElement:()=>({getContext:()=>new Proxy({},{get:(t,k)=>k in t?t[k]:()=>({data:new Uint8ClampedArray(4*1024*1024),addColorStop(){}}),set:(t,k,v)=>(t[k]=v,true)}),width:0,height:0}),getElementById:()=>null}
setRegion(9)
let first
for(const mobile of [false,true]){
  const solid=[],scene=new T.Scene()
  build({scene,ground,trail,block(x,z,r,h=Infinity){assert([x,z,r].every(Number.isFinite)&&r>.1&&r<6,'a broken circle');const y=ground(x,z);solid.push({x,z,r:r+.32,top:y+h,over:y+(r<1.5?7:14)})},sites,tex:new T.Texture(),clock:{value:0},mobile,look:{},sun:new T.DirectionalLight(),party:null,real:true})
  // A phone and a laptop stop her at the same places.
  if(first){assert.deepEqual(solid,first);continue}
  first=solid
  assert(solid.length>700&&solid.length<1100,'too many circles for a phone, or some are missing: '+solid.length)
  for(const o of solid)assert(trail(o.x,o.z)-o.r>1.15,'a rock narrows the path at '+o.x.toFixed(1)+', '+o.z.toFixed(1))
  // Everything between her waist and her shoulders, cut out of the stone itself.
  const g=scene.getObjectByName('Basalt columns and rookeries').geometry,p=g.attributes.position,at=g.index.array,high=Float32Array.from({length:p.count},(_,i)=>p.getY(i)-ground(p.getX(i),p.getZ(i)))
  const grid=new Map(),key=(x,z)=>floor(x/8)+','+floor(z/8)
  for(const o of solid)for(let a=floor((o.x-o.r-1)/8);a<=floor((o.x+o.r+1)/8);a++)for(let b=floor((o.z-o.r-1)/8);b<=floor((o.z+o.r+1)/8);b++){const k=a+','+b;grid.get(k)?.push(o)??grid.set(k,[o])}
  let all=0,out=0,far=0
  for(let i=0;i<at.length;i+=3)for(const h of [1,1.5])for(let k=0;k<3;k++){
    const a=at[i+k],b=at[i+(k+1)%3],s=high[a]-h,t=high[b]-h;if(s*t>=0)continue
    const f=s/(s-t),x=p.getX(a)+(p.getX(b)-p.getX(a))*f,z=p.getZ(a)+(p.getZ(b)-p.getZ(a))*f
    if(max(abs(x),abs(z))>110||ground(x,z)<.2)continue
    const d=(grid.get(key(x,z))??[]).reduce((m,o)=>min(m,hypot(x-o.x,z-o.z)-o.r),9);all++;if(d>-.12)out++;if(d>.32)far++
  }
  assert(all>50000);assert(out/all<.045&&far/all<.03,'stone stands out of its circle: '+(out/all*100).toFixed(1)+'%, far '+(far/all*100).toFixed(1)+'%')
  // From the start to every place and every vent, on a grid with her step.
  const N=560,S=.4,to=i=>i*S-112,seen=new Uint8Array(N*N),free=new Uint8Array(N*N),land=new Float32Array(N*N)
  for(let k=0;k<N*N;k++){land[k]=ground(to(k%N),to(k/N|0));free[k]=+(land[k]>.18)}
  for(const o of solid)for(let j=max(0,ceil((o.z-o.r+112)/S));j<N&&to(j)<o.z+o.r;j++)for(let i=max(0,ceil((o.x-o.r+112)/S));i<N&&to(i)<o.x+o.r;i++)if(hypot(to(i)-o.x,to(j)-o.z)<o.r)free[j*N+i]=0
  const todo=[(184/S|0)*N+280];seen[todo[0]]=1
  while(todo.length){const k=todo.pop();for(const d of [1,-1,N,-N]){const n=k+d;if(n>=0&&n<N*N&&free[n]&&!seen[n]&&abs(land[n]-land[k])<=1.5*S){seen[n]=1;todo.push(n)}}}
  const near=(x,z,r)=>{for(let j=floor((z-r+112)/S);j<=(z+r+112)/S;j++)for(let i=floor((x-r+112)/S);i<=(x+r+112)/S;i++)if(seen[j*N+i]&&hypot(to(i)-x,to(j)-z)<r)return true}
  for(const l of [...locations,...sites])assert(near(l.x,l.z,1),'nobody can walk to '+l.name)
  for(const l of vents(ground,trail,sites))assert(near(l.x,l.z,1),'a vent is walled in')
  // Down the bank to the lava from all sides, and she must never be shut in there.
  const go=(h,a,way)=>{const x=h.x,z=h.z;for(let i=0;i<way/.1;i++){const u=h.x,w=h.z;stepBody(h,sin(a)*.1,cos(a)*.1,ground,solid,.18);if(hypot(h.x-u,h.z-w)<.002)break}return hypot(h.x-x,h.z-z)}
  let walks=0,shut=[]
  for(let k=0;k<720;k++)for(const R of [50,54]){
    const a=k*PI/360,h={x:cos(a)*R,z:sin(a)*R-17,alt:0,flying:false}
    if(ground(h.x,h.z)<.3||solid.some(o=>hypot(o.x-h.x,o.z-h.z)<o.r))continue
    go(h,Math.atan2(-h.x,-17-h.z),20);walks++
    let best=0;for(let j=0;j<24&&best<4;j++)best=max(best,go({...h},j*PI/12,6))
    if(best<4)shut.push([+h.x.toFixed(1),+h.z.toFixed(1),+best.toFixed(1)])
  }
  assert(walks>800);assert.equal(shut.length,0,'shut in at the lake: '+JSON.stringify(shut.slice(0,6))+' '+shut.length+' of '+walks)
  const open=seen.reduce((a,b)=>a+b,0)*S*S;assert(open>22000,'too little ground is left: '+open)
  console.log('PASS '+solid.length+' circles hold '+(100-out/all*100).toFixed(1)+'% of the stone, '+(open|0)+' m2 are open')
}
