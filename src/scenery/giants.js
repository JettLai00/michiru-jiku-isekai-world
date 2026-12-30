import * as T from 'three'
import {volumeNoise} from '../real/volume.js'

const {sin,cos,PI,pow,abs,exp,max,min,sqrt,floor}=Math,tau=2*PI
const rock=0xbeb9a9,lime=0xd6cdb6,hollow=0x645f5a,crease=0x494644,ivory=0xfff2ce
const moss=0x839444,pine=0x35492c
const vec=p=>new T.Vector3(...p),up=new T.Vector3(0,1,0)
const clamp=t=>min(1,max(0,t))
const soft=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const bell=x=>exp(-x*x)
function seeded(s){return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
function strata(x,y,z){
  return .55*sin(x*.222+y*.104)*cos(y*.155-z*.169)+.33*cos(x*.453+z*.286)*sin(y*.49)+.227*sin(x*.756+y*.583-z*.747)+.129*cos(1.61*x-1.49*z+y)
}
// A closed succession of sections. The same vertices are used for rest,
// silhouettes and deformation, including the grooves around the trunk.
function loft(rows,cols,point,flip=false){
  const p=[],idx=[],g=new T.BufferGeometry()
  for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++){
    p.push(...point(i/rows,j*tau/cols))
    if(i===0)continue
    const a=i*cols+j,b=i*cols+(j+1)%cols
    if(flip)idx.push(a-cols,a,b-cols,b-cols,a,b)
    else idx.push(a-cols,b-cols,a,b-cols,b,a)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.userData.grid=[rows,cols,flip]
  return g
}
function spline(points){
  const end=points.length-1
  return t=>{
    const h=t*end,i=min(end-1,floor(h)),u=h-i,v=1-u
    const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(end,i+2)]
    return b.map((x,k)=>x+(c[k]-x)*u*u*(3-2*u)+.5*u*v*(v*(c[k]-a[k])-u*(d[k]-x)))
  }
}

// One buffer per giant. Every corner knows which joints carry it, so the
// whole animal is a single draw. `far` lists every second corner of each
// loft: the same silhouette for a quarter of the triangles.
const ROOT=22,BODY=0,HEAD=1,EAR=2,TAIL=4,TRUNK=5,LINKS=16
function quarry(){
  const p=[],n=[],c=[],e=[],far=[],near=[],tint=new T.Color()
  const k={fine:false,at:[0,0,0],joint:()=>[BODY,BODY,0],rock:1}
  k.push=(x,y,z,u,v,w,r,g,b,extra)=>{p.push(x,y,z);n.push(u,v,w);c.push(r,g,b);e.push(...extra)}
  k.add=(type,color,g,x=0,y=0,z=0,rz=0,ry=0,rx=0)=>{
    if(rx)g.rotateX(rx)
    if(rz)g.rotateZ(rz)
    if(ry)g.rotateY(ry)
    const start=p.length/3,q=g.attributes.position,m=g.attributes.normal
    tint.set(color)
    for(let i=0;i<q.count;i++)k.push(x+q.getX(i),y+q.getY(i),z+q.getZ(i),m.getX(i),m.getY(i),m.getZ(i),tint.r,tint.g,tint.b,k.extra(type,g,i))
    const idx=g.index?g.index.array:Array.from({length:q.count},(_,i)=>i)
    for(const i of idx){if(!k.fine||k.both)far.push(start+i);if(k.fine||k.both)near.push(start+i)}
  }
  k.box=(t,c,w,h,d,...at)=>k.add(t,c,new T.BoxGeometry(w,h,d),...at)
  k.gem=(t,c,w,h,d,...at)=>k.add(t,c,new T.OctahedronGeometry(1).scale(w,h,d),...at)
  k.wire=(t,c,points,r,sides=6,segments=points.length*3)=>k.add(t,c,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)),segments,r,sides))
  k.rod=(t,c,a,b,r,top=r,sides=12)=>{
    const from=vec(a),to=vec(b),dir=to.clone().sub(from),g=new T.CylinderGeometry(top,r,dir.length(),sides)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
    k.add(t,c,g,...from.lerp(to,.5).toArray())
  }
  k.count=()=>p.length/3
  k.lists={far,near}
  k.finish=(name,extra,material)=>{
    const g=new T.BufferGeometry()
    for(const [key,list,size] of [['position',p,3],['normal',n,3],['color',c,3],[extra,e,4]])g.setAttribute(key,new T.Float32BufferAttribute(list,size))
    // A plain push, since a spread of this many numbers can overflow the stack.
    const all=far.slice();for(const i of near)all.push(i)
    g.setIndex(all)
    g.userData.far=far.length;g.userData.all=all.length
    g.boundingSphere=new T.Sphere(new T.Vector3(0,118,20),200)
    const mesh=new T.Mesh(g,material);mesh.name=name
    return mesh
  }
  return k
}
function carve(k,g,base,relief=1,green=0,shade=1){
  const {position:p,normal:n}=g.attributes
  const stone=new T.Color(base),grass=new T.Color(moss),c=new T.Color(),colors=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=strata(x,y,z)
    const lichen=soft(.39,.74,s*.468+n.getY(i)*.361+.26*sin(x*.193-z*.11)+.311*green)
    const amount=typeof relief==='function'?relief(x,y,z):relief
    const d=s*amount
    p.setXYZ(i,x+n.getX(i)*d,y+n.getY(i)*d,z+n.getZ(i)*d)
    const occlusion=typeof shade==='function'?shade(x,y,z):shade
    c.copy(stone).lerp(grass,.45*green*lichen).multiplyScalar((.964+.12*s)*occlusion)
    colors.push([c.r,c.g,c.b])
  }
  if(relief)g.computeVertexNormals()
  const start=k.count(),[ox,oy,oz]=k.at
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)+ox,y=p.getY(i)+oy,z=p.getZ(i)+oz
    k.push(x,y,z,n.getX(i),n.getY(i),n.getZ(i),...colors[i],[...k.joint(x,y,z,i),k.rock])
  }
  const {far,near}=k.lists,idx=g.index.array
  for(const i of idx)near.push(start+i)
  const ball=g.type==='SphereGeometry'&&g.parameters
  const [rows,cols,flip]=g.userData.grid||(ball?[ball.heightSegments,ball.widthSegments,false]:[1,1])
  if(rows%2||cols%2){for(const i of idx)far.push(start+i);return}
  for(let i=2;i<=rows;i+=2)for(let j=0;j<cols;j+=2){
    const w=ball?cols+1:cols,a=start+i*w+j,b=start+i*w+(ball?j+2:(j+2)%cols),u=a-2*w,v=b-2*w
    if(flip)far.push(u,a,v,v,a,b)
    else if(ball){if(i>2)far.push(v,u,b);if(i<rows)far.push(u,a,b)}
    else far.push(u,v,a,v,b,a)
  }
}

function surface(n,m,sections,detail){
  const sample=spline(sections)
  return loft(n,m,(u,a)=>{
    const [x,y,z,rx,rz]=sample(u)
    const pt=[x+rx*sin(a),y,z+rz*cos(a)]
    return detail?detail(pt,u,a):pt
  })
}
function sweep(points,rad,n,m,warp){
  const path=new T.CatmullRomCurve3(points.map(vec))
  const sides=[],out=[],centers=[]
  for(let i=0;i<=n;i++){
    const u=i/n,t=path.getTangentAt(u)
    centers.push(path.getPointAt(u))
    const y=(i?sides[i-1]:new T.Vector3(1,0,0)).clone()
    y.addScaledVector(t,-t.dot(y)).normalize()
    sides.push(y)
    out.push(y.clone().cross(t).normalize())
  }
  const g=loft(n,m,(t,a)=>{
    const i=Math.round(t*n)
    const [x,y]=warp?warp(t,a,rad(t)):[rad(t)*sin(a),rad(t)*cos(a)]
    return centers[i].clone().addScaledVector(sides[i],x).addScaledVector(out[i],y).toArray()
  })
  return {g,centers,sides,out,tangent:path.getTangentAt(1)}
}

function torso(k,d){
  k.joint=()=>[BODY,BODY,0]
  const shape=[[0,47.5,-5,.01,.01],[0,50,-4,22,52],[0,62,1,38,76],[0,80,4,50,87],[0,103,3,54,92],[0,124,2,48,83],[0,143,1,31,61],[0,150,4,.01,.01]]
  carve(k,surface(d?64:36,d?104:64,shape,([x,y,z],u,a)=>{
    const seam=sin(1.17*y+.111*z+sin(.101*z))
    const groove=bell((y-87+.46*z+3*sin(a*4))*.194)
    const rib=1+.016*sin(12*a+u*6)*sin(PI*u)+.006*seam-.025*groove
    return [x*rib,y,z*rib]
  }),rock,1.59,.96,(x,y,z)=>(.543+.471*soft(52,96,y))*(1-.27*soft(51,88,z)))
  const neck=[[0,58,70,.01,.01],[0,68,74,22,29],[0,89,78,32,40],[0,111,73,35,41],[0,134,70,24,31],[0,141,67,.01,.01]]
  carve(k,surface(d?44:28,44,neck,([x,y,z],t,a)=>{
    const v=1-.041*pow(.5+.5*sin(y*.858+sin(a*4)),4)
    return [x*v,y,75+(z-75)*v]
  }),rock,.868,.6,.71)
}
function legs(k,large){
  // Feet stay planted. Weight shifts are taken up above the knee.
  k.joint=(x,y)=>[ROOT,BODY,soft(24,91,y)]
  for(const s of [-1,1])for(const front of [false,true]){
    const x=s*(front?27:26.4),z=front?51:-64
    const sections=front?
      [[0,-.53,1,19,20],[0,3,1,19,20],[0,8,.5,17.9,18.5],[0,14,-1,16.1,16.8],[0,22,-.8,15.3,16.4],[0,30,-1,15.7,17.4],[0,45,-3,17.5,18.7],[0,59,-4,19.3,19.6],[0,74,0,22,22.1],[0,89,2,26.1,26.5],[0,105,1,22.4,23.6],[-6*s,120,-3,.01,.01]]:
      [[0,-.53,1,18,20],[0,4,0,18.2,20.2],[0,8,0,16.8,17.4],[0,16,1,15.6,15.4],[0,25,3,15.2,15.6],[0,35,5,16.2,17.5],[0,46,10,17.9,21],[0,59,14,22.3,28],[0,72,9,24.6,30.6],[0,88,8,26.4,30.2],[-3*s,108,13,20,22],[-8*s,121,15,.01,.01]]
    carve(k,surface(large?48:36,large?44:28,sections,([u,y,v],t,a)=>{
      const groove=.058*bell((y-16)/10)*pow(.5+.5*sin(1.175*y+sin(4*a)),2)
      const l=1-groove-.033*bell((y-34)/7)*sin(a*5)
      return [x+u*l,y,z+v*l]
    }),rock,(x,y)=>soft(1,12,y)*1.18,.669,(x,y)=>.725+.306*soft(13,49,abs(x))-.248*soft(72,107,y))
    for(let i=-2;i<=2;i++){
      const a=i*.476
      const toe=new T.SphereGeometry(1,large?14:8,large?10:6)
        .scale(4.087,7.941,3.599).rotateY(a).translate(x+16.151*sin(a),.39,z+18.87*cos(a))
      const p=toe.attributes.position
      for(let j=0;j<p.count;j++)if(p.getY(j)<0)p.setY(j,-.34)
      carve(k,toe,lime,.18,0,.986)
    }
  }
}

const earRoot=s=>[s*24,122,88]
function ear(k,s,large){
  const anchor=earRoot(s)
  k.at=anchor;k.joint=()=>[EAR+(s>0),HEAD,0]
  const edge=[[26,138,92],[41,149,82],[49,148,72],[61,138,53],[70,124,34],[69,117,36],[66,109,42],[60,103,55],[50,96,66],[38,91,76],[30,92,85],[27,104,89],[25,116,92],[24,128,92]]
  const rim=new T.CatmullRomCurve3(edge.map(vec),true)
  const side=(r,a,back)=>{
    const p=rim.getPoint(a/tau)
    const fold=sin(a*14+1.42*r)+.34*sin(a*26)-.63*pow(.5+.5*cos(a*23+2.18*r),3)
    const scallop=1+.017*fold*soft(.74,1,r)
    const x=s*(42+(p.x-42)*r*scallop)
    const y=119+(p.y-119)*r*scallop
    const z=64+(p.z-64)*r+4.17*bell((r-.879)/.12)+r*r*1.457*fold-(back?6.42:0)*sqrt(max(0,1-r**6))
    return [x-anchor[0],y-anchor[1],z-anchor[2]]
  }
  for(const back of [false,true]){
    const g=loft(large?26:16,large?84:52,(u,a)=>side(u,a,back),s<0?!back:back)
    carve(k,g,rock,(x,y)=>.316+.188*sin(.27*y),.773,(x,y,z)=>.658+.313*soft(-30,-1,z))
  }
  k.at=[0,0,0]
}

// The captains' regalia are anchored to the articulated head. Brass bands
// follow the actual carved tusk sections even on the smaller members.
function regalia(k,tusk,side,id){
  const gold=0xe9b65f,bronze=0x995330,dark=0x323042,trim=id%2?0x236476:0x983731
  const n=tusk.centers.length-1
  const at=f=>{
    const u=n*f,j=floor(u)
    return tusk.centers[j].clone().lerp(tusk.centers[j+1],u-j).toArray()
  }
  for(const [u,v,r,tint] of [[.25,.4,.46,dark],[.25,.29,.84,gold],[.36,.4,.84,gold]]){
    const width=f=>5.23*pow(1-f,.685)+r
    k.rod('stone',tint,at(u),at(v),width(u),width(v),14)
  }
  const [x,y,z]=at(.325)
  const pin=(w,h,d)=>[x+side*w,y+h,z+d]
  k.gem('stone',gold,1.75,2.02,1.63,...pin(4.13,0,0))
  k.gem('stone',trim,1.24,1.38,1.12,...pin(4.95,0,0))
  if(id>2)return
  // Two narrow straps support the flared bell and its little clapper.
  for(const s of [-1,1])k.rod('stone',bronze,pin(s*3,-2,0),pin(0,-8,0),.37,.37,5)
  for(const [h1,h2,w1,w2,c] of [[-7,-9,.69,1.83,gold],[-9,-12,1.83,2.24,trim],
    [-12,-13,2.24,3.37,bronze],[-13,-13.53,3.37,3.43,gold]])
    k.rod('stone',c,pin(0,h1,0),pin(0,h2,0),w1,w2,10)
  k.gem('stone',gold,1.13,2.08,1.13,...pin(0,-13.17,0))
  const arch=[[0,145,127],[11,141,122],[21,137,116],[26,135,108],[27,133,98]]
  const curve=h=>arch.map(([a,b,c])=>[a*side,b+h,c])
  k.wire('stone',trim,curve(0),2.16,7,11)
  for(const h of [-1.63,1.63])k.wire('stone',gold,curve(h),.69,6,12)
  for(const [a,b,c] of arch.slice(1,-1))k.gem('stone',gold,2.32,2.74,2.38,side*(a+1.04),b,c+.69)
  if(side<0)return
  k.gem('stone',gold,6.7,8,5.7,0,145,125)
  k.gem('stone',0x185267,4.91,6.24,4.51,0,145,127.6)
  k.gem('dark',0x96edef,1.13,2.35,1.19,-1.1,146,130.64)
}

function brow(k,id,large){
  k.joint=()=>[HEAD,HEAD,0]
  const face=[[0,83,100,.01,.01],[0,88,101,13,12],[0,96,104,21,20],[0,110,105,27,24],[0,121,105,29,26],[0,131,101,29,26],[0,142,100,24,21],[0,151,98,13,15],[0,154,97,.01,.01]]
  carve(k,surface(large?56:32,large?76:48,face,([x,y,z],t,a)=>{
    const dx=abs(x)-18.6,dy=y-121.4
    const socket=bell(dx/6)*bell(dy/5.66)*soft(112,124,z)
    const wrinkle=.55*sin(1.061*y+1.94*sin(a*4))*bell((y-118)/13)
    return [x*(1-.055*socket),y,z-2.7*socket+wrinkle]
  }),lime,.593,.8,(x,y,z)=>.636+.39*soft(90,122,y)-.247*bell((abs(x)-19)/6)*bell((y-121)/6))
  const eyes=k;k.both=true
  for(const s of [-1,1]){
    const x=s*18.89,y=121.534,z=123.26
    const lid=(u,v,w)=>[x+s*(u*.79+w*.616),y+v,z+w*.79-u*.616]
    eyes.add('stone',crease,new T.SphereGeometry(1,16,10).scale(3.147,2.28,1.96),x,y,z,0,s*.672)
    eyes.add('stone',0xb09050,new T.SphereGeometry(1,16,10).scale(1.61,1.53,.71),...lid(0,0,1.671),0,s*.672)
    eyes.add('stone',0x12171b,new T.SphereGeometry(1,12,8).scale(1.04,1.146,.44),...lid(0,0,2.011),0,s*.672)
    eyes.gem('dark',0xfffce4,.314,.312,.267,...lid(-.361,.491,2.391))
    for(let j=0;j<3;j++){
      const r=1+j*.29
      const arch=[[-4,-1.73],[-2.16,1.143],[.24,1.961],[2.721,.978],[4.571,-.569]]
      const lower=[[-3.95,-1.751],[-1.43,-2.316],[.851,-2.179],[3.193,-1.06],[4.316,-.431]]
      for(const row of [arch,lower]){
        const points=row.map(([u,v])=>lid(u*r,v*r+(row===arch?j*.643:-j*.423),1.306-j*.812-.087*u*u))
        eyes.wire('stone',j===0?hollow:rock,points,j===0?.764:j===1?1.148:1.61,6,10)
      }
    }
    const boss=new T.SphereGeometry(1,22,18)
    boss.scale(8.62,8.593,15.731).rotateX(.652).translate(17.28*s,103.48,121.19)
    carve(k,boss,rock,.558,.382)
    const tusk=sweep([[17*s,102,123],[19*s,96,130],[23*s,90,141],[30*s,86,155],[38*s,87,168],[45*s,92.3,178]],u=>5.231*pow(1-u,.685)+.089,large?32:20,large?18:14)
    regalia(eyes,tusk,s,id)
    k.rock=.22
    carve(k,tusk.g,ivory,.072,0,(x,y,z)=>.614+.386*soft(124,139,z))
    k.rock=1
  }
  carve(k,new T.SphereGeometry(1,20,14).scale(12.36,7.42,17.89).rotateX(.523).translate(0,90.62,108.02),rock,.584,.077,.764)
}
const trunkPath=[[0,133,109],[0,131,123],[0,121,131],[0,106,136],[0,89,139],[0,71,141],[0,56,141],[0,41,139],[-1,29,134],[-4,24,126],[-10,26,119],[-15,33,118],[-16,39,121]]
const steps=LINKS*3
function proboscis(k,large){
  const n=large?128:88,m=large?36:28
  const rad=t=>3.806+12.741*pow(1-t,1.395)+1.043*bell((t-.269)/.182)+.712*soft(.924,1,t)
  const shape=sweep(trunkPath,rad,n,m,(t,a,r)=>{
    const phase=(14.8*t+7.2*t*t)*tau+.268*sin(4*a+21*t)
    const size=r*(1-.089*pow(.5+.5*cos(phase),3.93))
    return [size*sin(a),size*cos(a)*(1+.061*cos(2*a))]
  })
  // Each ring hangs between two links of the chain that bends the trunk.
  k.joint=(x,y,z,i)=>{
    const s=floor(i/m)/n*LINKS,j=min(LINKS-1,floor(s))
    return [TRUNK+j,TRUNK+j+1,s-j]
  }
  carve(k,shape.g,lime,.331,.263,(x,y,z)=>.847+.153*soft(99,131,y))
  const end=TRUNK+LINKS,last=vec(trunkPath.at(-1)),turn=new T.Quaternion().setFromUnitVectors(up,shape.tangent)
  k.joint=()=>[end,end,0]
  const tip=(type,color,g,x=0,y=0,z=0)=>k.add(type,color,g.translate(x,y,z).applyQuaternion(turn),...last.toArray())
  tip('stone',rock,new T.SphereGeometry(1,16,8).scale(4.373,1.192,4.398))
  for(const s of [-1,1]){
    tip('stone',crease,new T.SphereGeometry(1,8,6).scale(1.153,1.096,2.196),s*1.762,.544,0)
    tip('stone',lime,new T.OctahedronGeometry(1).scale(1.263,1.041,.936),s*1.682,.771,-3.42)
  }
}
const tailRoot=[0,121,-72]
function tail(k){
  k.at=tailRoot;k.joint=()=>[TAIL,TAIL,0]
  const tail=sweep([[0,0,0],[1,-9,-11],[1,-19,-17],[0,-36,-22],[0,-56,-24],[-1,-77,-25]],u=>1.382+16*pow(1-u,2.67),44,20,(t,a,r)=>{
    const d=r*soft(-.04,.12,t)*(1-.15*pow(.5+.5*cos(t*PI*32),3))
    return [d*sin(a),d*cos(a)]
  })
  carve(k,tail.g,rock,.36,.514)
  for(let i=0;i<5;i++){
    const a=i*tau/5
    const root=[-1,-74,-25]
    const bristle=sweep([root,[-1+2*cos(a),-80,-25+2*sin(a)],[-1+3*cos(a),-86,-25+3*sin(a)],[-1,-95+sin(a)*4,-25]],u=>.062+1.717*sin(u*PI),12,6)
    carve(k,bristle.g,hollow,.19)
  }
  k.at=[0,0,0]
}

export function createColossus(id=0,material,{small=false,clock={value:0},rough={value:null},masonry,bare=false}={}){
  const root=new T.Group(),body=new T.Group(),large=id===0&&!small
  root.add(body)
  const k=quarry()
  k.extra=type=>[...k.joint(0,0,0,0),type==='dark'?-1:0]
  torso(k,large)
  legs(k,large)
  brow(k,id,large)
  for(const s of [-1,1])ear(k,s,large)
  proboscis(k,large)
  tail(k)
  const bones={value:new Float32Array((ROOT+1)*12)}
  const hide=k.finish('Keeper '+id+' • living stone','keep',material||weatheredStone(bones))
  root.add(hide)
  const city=bare?null:fort(id,small,masonry||cityStone(clock,rough))
  if(city)body.add(city)
  root.userData.rig={body,hide,city,bones:hide.material.bones||bones}
  return root
}

// Interrupted curtain walls follow the slope, with the old path still
// visible beneath the trees. The upper gate is cut into each facade.
function fort(id,small,material){
  const large=id===0
  const k=quarry(),rng=seeded(30431+19339*id)
  k.weave=null
  k.extra=(type,g,i)=>{const u=k.weave&&g.attributes.uv;return u?[3,u.getX(i),u.getY(i),k.weave]:[trade[type]??2,0,0,0]}
  const detail=draw=>{if(small&&!large)return;k.fine=true;draw();k.fine=false}
  const keepOut=[]
  const growth=seeded(31127+801*id)
  const wall=0xd6c9aa,dark=0x3c3935,cap=0xf0dfbb
  function tower(x,z,w,d,top,h){
    const bottom=top-h
    k.box('stone',wall,w,h,d,x,bottom+h/2,z)
    k.box('stone',cap,w+.562,.83,d+.562,x,top-.656,z)
    keepOut.push([x,z,w*.5,d*.5])
    const outer=x+w*.5,rich=large&&top>=164
    if(rich&&x>0)banner(k,outer+.798,top-11.207,z,d*.361,min(14.681,h-12),x===14?0:1)
    if(rich)detail(()=>{
      const radius=.124*d,hh=min(h*.34,radius*3.32)
      frame(k,outer,top-hh-1.934,z,2*radius,hh,true)
      const rows=min(5,floor((h-17)/6))
      for(let j=0;j<rows;j++){
        const y=top-17-j*6.16
        if(y<145)break
        k.box('stone',lime,w+.621,.386,d+.617,x,y-.665,z)
        for(const side of [-1,1]){
          const p=z+side*d*.296
          k.box('stone',dark,.261,2.143,1.111,outer,y+1.071,p)
          k.add('stone',dark,new T.CylinderGeometry(.566,.566,.254,12),outer,y+2.143,p,PI/2)
          frame(k,outer,y,p,1.119,2.719,false)
          k.box('stone',dark,.943,2.772,.211,x+side*w*.312,y+1.386,z+d/2)
          k.box('stone',cap,1.366,.353,.443,x+side*w*.312,y,z+d/2)
        }
      }
      for(let j=-2;j<=2;j++){
        k.box('stone',cap,.894,.845,.828,outer+.157,top-1.089,z+j*d*.198)
        if(j%2)k.box('stone',wall,1.372,1.292,1.115,outer-.83,top+.355,z+j*d*.235)
      }
      ivyCurtain(k,growth,outer+.297,top-.29,z-d*.438,3)
      ivyCurtain(k,growth,outer+.281,top-11.522,z+d*.279,2)
      if(x>0){
        const w=d*.361
        k.rod('tree',0x5e4e40,[outer+.756,top-11.16,z-w*.659],[outer+.756,top-11.16,z+w*.659],.177)
        for(const f of [-1,1])k.box('tree',0x936c37,1.157,.41,.347,outer+.319,top-11.2,z+f*w*.54)
      }
      // Banded gallery under the roof and corbels under the projecting parapet.
      for(let j=-2;j<=2;j++){
        k.box('stone',cap,1.04,.873,.827,x+j*w*.192,top-1.167,z+d/2+.11)
        k.box('stone',rock,.747,.459,.586,x+j*w*.192,top-1.837,z+d/2+.06)
      }
      const length=w*.124
      const ay=top-1.934-min(h*.34,length*3.32)
      k.box('lamp',0xd98d3c,length*.74,top-ay-2.371,.167,x,ay+(top-ay-2.371)*.5,z+d/2+.045)
      k.box('stone',cap,.275,top-ay-1.914,.47,x,ay+(top-ay-1.914)*.5,z+d/2+.114)
      k.box('stone',cap,length*2.389,.469,.486,x,ay-.152,z+d/2+.126)
      for(const f of [-1,1])k.box('stone',cap,.416,top-ay-2.735,.469,x+f*length,ay+(top-ay-2.735)*.5,z+d/2+.139)
    })
    if(large&&top>=164&&x<0){
      banner(k,x-w*.5-.9,top-13,z,d*.34,min(17,h-12),z>0?0:1,true)
      detail(()=>{for(let j=0;j<7;j++){
        const y=top-19-j*6.4;if(y<150)break
        k.box('stone',lime,w+.6,.4,d+.6,x,y-.8,z)
        for(const q of [-.31,.31]){
          k.box(j%3===1&&q>0?'lamp':'tree',j%3===1&&q>0?0xd98d3c:dark,.3,2.9,1.3,x-w*.5-.02,y+1.6,z+q*d)
          for(const e of [-1,1])k.box('stone',cap,.5,3.3,.34,x-w*.5-.1,y+1.6,z+q*d+e*.8)
          k.box('stone',cap,.62,.5,2.3,x-w*.5-.14,y+3.4,z+q*d);k.box('stone',cap,.74,.36,2.4,x-w*.5-.2,y-.1,z+q*d)
        }
      }})
    }
    for(const s of [-1,1]){
      for(const v of [-1,1]){
        k.box('stone',lime,1.313,h+.49,1.314,x+s*(w*.5-.431),top-h*.5,z+v*(d*.5-.43))
      }
      for(let i=-1;i<=1;i++){
        k.box('stone',wall,w*.181,1.913,d*.156,x+i*w*.394,top+.749,z+s*d*.42)
        if(!i)k.box('stone',lime,w*.16,1.973,d*.217,x+s*w*.413,top+.771,z+i*d*.413)
      }
      for(const east of [true,false]){
        const span=east?d:w
        const ww=.124*span,hh=min(h*.34,ww*3.32)
        const outline=[[-ww,0],[ww,0],[ww,hh-ww]]
        for(let j=1;j<=8;j++)outline.push([ww*cos(j*PI/8),hh-ww+ww*sin(j*PI/8)])
        plaque(k,'tree',dark,outline,.214,0,x+(east?s*w/2:0),top-hh-1.934,z+(east?0:s*d/2),0,east?PI/2:0)
        if(h>21)detail(()=>{
          k.box('stone',cap,east?.3:span*.34,.603,east?span*.34:.31,x+(east?s*w/2:0),top-hh-2.146,z+(east?0:s*d/2))
          for(const delta of [-1,1])k.box('stone',dark,east?.22:.77,2.716,east?.77:.21,x+(east?s*w/2:delta*span*.213),top-hh-6.158,z+(east?delta*span*.213:s*d/2))
        })
      }
    }
  }
  const height=(id===0?214:id===2?223:204-rng()*9)
  tower(14,3,21,18,height,74)
  tower(-11,-19,16,16,height-6,71)
  tower(-11,15,16,15,height-13,61)
  if(large){
    tower(29,45,13,13,184,49)
    detail(()=>{for(let n=0;n<5;n++){
      const yy=height-25.47-5.53*n
      k.box('stone',cap,1.111,.381,15.731,12.21,yy,-12.472)
      for(let i=-1;i<=1;i++){
        const z=-13+i*4.286
        k.box('stone',dark,.229,2.62,1.452,12.024,yy+2.18,z)
        k.add('stone',dark,new T.CylinderGeometry(.727,.727,.247,12),12.028,yy+3.489,z,PI/2)
        frame(k,12.018,yy+.862,z,1.41,3.322,false)
      }
    }
    for(let j=0;j<3;j++){
      const zz=-18+j*5.876
      ivyCurtain(k,growth,12.501,height-20.531,zz,3)
    }})
    crownTowers(k,0,29,184,45,4.37,198.419)
    crownTowers(k,0,-11,height-6,-19,5.529,height+13.944)
    for(const s of [-1,1])for(const v of [-1,1]){
      crownTowers(k,0,14+s*9.25,height+.72,3+v*7.72,1.661,height+6.39)
    }
    arcade(k,detail)
  }else{
    const spires=[[14,3,height,6.941,22],[-11,-19,height-6,5.684,13],[-11,15,height-13,5.78,14]]
    for(const i of [[],[0,1,2],[1],[1,2],[0],[2]][id]){
      const [x,z,y,r,h]=spires[i]
      crownTowers(k,id,x,y,z,r,y+h)
    }
    if(id===2||id===5)for(const side of [-1,1]){
      k.rod('stone',wall,[side*17,161,-12],[side*17,height-7,-12],5.737,4.526,12)
      crownTowers(k,id,side*17,height-7,-12,4.571,height+2.07)
    }
    banner(k,24.8,height-11.4,3,6.2,14.5,id)
  }
  k.box('stone',wall,26,height-157,32,-1,136+(height-157)/2,-4)
  k.box('stone',cap,26.876,1.271,32.818,-1,height-21.15,-4)
  for(const s of [-1,1]){
    tower(s*29,3,12,14,height-32,height-161)
    tower(s*40,-26,10,13,152,44)
    tower(s*46,14,9,11,139,29)
    tower(s*35,44,9,11,144,37)
    for(let i=0;i<9;i++){
      const u=i/8
      const z=-47+u*93,x=(41+7*sin(PI*u))*s,y=129+6*cos(u*6.12)-2*rng()
      k.box('stone',wall,5,22,13,x,y-11,z,0,.1*s*(1-2*u))
      k.box('stone',cap,5.33,.612,13.48,x,y-.463,z)
      for(const d of [-1,1])k.box('tree',dark,5.16,2.682,.951,x,y-4.116,z+d*3.052)
      for(let j=-1;j<=1;j++)k.box('stone',rock,3.89,1.579,2.486,x+s*.67,y+.604,z+3.9*j)
    }
  }
  keepOut.push([2.5,-2.5,24,27])
  garden(k,id,{small,large,detail,keepOut,growth})
  const city=k.finish('Keeper '+id+' • city','kit',material)
  return city
}


// The skeleton is a list of 3x4 matrices. The trunk is a chain with fixed
// link lengths, so it keeps its length and its wrinkles through a lift.
function animateGiant(root,id){
  const {body,bones}=root.userData.rig,out=bones.value
  const rest=sweep(trunkPath,()=>1,steps,4),chain=[]
  for(let i=0;i<=steps;i++){
    const tangent=rest.out[i].clone().cross(rest.sides[i]),d=i?rest.centers[i].clone().sub(rest.centers[i-1]):tangent
    const frame=new T.Matrix4().makeBasis(rest.sides[i],rest.out[i],tangent).setPosition(rest.centers[i]).invert()
    chain.push([d.length(),Math.atan2(d.y,d.z),Math.asin(d.x/d.length()),frame])
  }
  const m=new T.Matrix4(),head=new T.Matrix4(),torso=new T.Matrix4(),turn=new T.Matrix4(),local=new T.Matrix4(),angle=new T.Euler()
  const c=new T.Vector3(),side=new T.Vector3(),cross=new T.Vector3(),tan=new T.Vector3(),pivot=[0,111,89]
  const write=(slot,{elements:e})=>{for(let r=0;r<3;r++)for(let q=0;q<4;q++)out[slot*12+r*4+q]=e[q*4+r]}
  // Turn about a point that is fixed in the parent.
  const hinge=(target,parent,[x,y,z],rx,ry,rz)=>{
    turn.makeRotationFromEuler(angle.set(rx,ry,rz)).setPosition(x,y,z)
    return target.multiplyMatrices(parent,turn).multiply(local.makeTranslation(-x,-y,-z))
  }
  write(ROOT,m.identity())
  return time=>{
    const t=time+id*8.311
    body.position.set(.93*sin(t*.362),.525*sin(t*.536),.717*cos(t*.362))
    write(BODY,torso.makeTranslation(body.position.x,body.position.y,body.position.z))
    write(HEAD,hinge(head,torso,pivot,(id===0?-.133:.001)+.028*sin(t*.35),.05*sin(t*.21),-.014*cos(t*.357)))
    for(const s of [-1,1])write(EAR+(s>0),hinge(m,head,earRoot(s),0,s*(.033+.127*sin(.541*t+s*.45)),s*.018*sin(t*.77)))
    write(TAIL,hinge(m,torso,tailRoot,0,0,.193*sin(.47*t)+.064*sin(t*.864)))
    c.copy(rest.centers[0]);side.set(1,0,0)
    const wave=sin(t*.327+id*1.179),lift=id===0?1:0
    for(let i=0;i<=steps;i++){
      const a=i/steps,[len,pitch,drift,frame]=chain[i]
      const arc=-.377-.251*bell((a-.275)/.193)+2.388*soft(.345,1.024,a)
      const d=arc+.169*wave*a+.117*sin(t*.59-a*4.67)*a
      const bend=pitch*(1-lift)+d*lift+.087*a*sin(t*.447+id-a*3.7)-.164*id*.188*bell((a-.524)/.36)
      const w=drift*(1-lift)+.071*sin(t*.307+id-a*5.4)*a
      tan.set(sin(w),cos(w)*sin(bend),cos(w)*cos(bend))
      if(i)c.addScaledVector(tan,len)
      side.addScaledVector(tan,-side.dot(tan)).normalize()
      if(i%3===0){
        cross.crossVectors(side,tan)
        write(TRUNK+i/3,m.makeBasis(side,cross,tan).setPosition(c).multiply(frame).premultiply(head))
      }
    }
  }
}

// The same animal, hewn at the size of a shrine and standing still.
export function shrineKeeper(){
  const {hide,bones}=createColossus(3,null,{small:true,bare:true}).userData.rig
  for(let i=0;i<=ROOT;i++)bones.value.set([1,0,0,0,0,1,0,0,0,0,1,0],i*12)
  hide.removeFromParent()
  const g=hide.geometry,far=g.userData.far
  g.setIndex(Array.from(g.index.array.slice(0,far)))
  return hide
}

export const herd=[
  [-18,-304,1.046,-.723],
  [118,-190,.654,-.714],
  [409,-538,1.64,-.416],
  [-263,-398,.825,-.981],
  [-42,-129,.326,-.79],
  [229,-205,.475,-1.132]
]
export function buildGiants({scene,tex,mobile,clock}){
  const rough={value:tex},masonry=cityStone(clock,rough),giants=herd.map(([x,z,size,yaw],i)=>{
    const root=createColossus(i,null,{small:!!mobile,clock,rough,masonry})
    root.name='The Walking Citadels '+i
    root.position.set(x,0,z);root.rotation.y=yaw;root.scale.setScalar(size)
    scene.add(root)
    const tick=animateGiant(root,i),{hide,city}=root.userData.rig
    tick(0)
    return {tick,hide:hide.geometry,city:city.geometry,x,y:110*size,z,size,close:null}
  })
  const reach=mobile?165:300
  const [x,z,size,yaw]=herd[0]
  const from=new T.Vector3(),aim=new T.Vector3()
  const toValley=p=>p.multiplyScalar(size).applyAxisAngle(up,yaw).add(origin)
  const origin=new T.Vector3(x,0,z)
  return (time,camera,ride)=>{
    if(ride?.deck){
      const t=time-ride.since
      const a=.102*t
      from.set(125+24*cos(.88*a+.81),192+16*sin(.827*a+.611),45+83*sin(a+.18))
      aim.set(17,171+6*cos(a*1.16),36+9*cos(a))
      camera.position.copy(toValley(from))
      camera.lookAt(toValley(aim))
      camera.rotation.y-=ride.turn||0
      camera.rotation.x-=.84*((ride.lift??.52)-.52)
    }
    for(const g of giants){
      g.tick(time)
      // Distance in units of the animal itself, so a calf thins out sooner.
      const p=camera.position,d=Math.hypot(p.x-g.x,p.y-g.y,p.z-g.z)/g.size
      const close=d<reach*(g.close?1.1:1)
      if(close===g.close)continue
      g.close=close
      const {far,all}=g.hide.userData
      if(close)g.hide.setDrawRange(far,all-far);else g.hide.setDrawRange(0,far)
      // The city keeps its broad masses and only adds small work up close.
      g.city.setDrawRange(0,close?g.city.userData.all:g.city.userData.far)
    }
  }
}

const relief=`
  vec3 bumped(vec3 n,float h){
    vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r=cross(b,n),q=cross(n,a);float d=dot(a,r);
    vec3 v=abs(d)*n-sign(d)*(dFdx(h)*r+dFdy(h)*q);return dot(v,v)>0.?normalize(v):n;
  }
`
function weatheredStone(bones){
  const stone=new T.MeshLambertMaterial({vertexColors:true})
  stone.bones=bones
  // The beds and cracks below are the relief. Leave a little shared grain.
  stone.userData.bump=.35
  stone.customProgramCacheKey=()=>'keeper-stone'
  stone.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{vol:{value:volumeNoise()},bones})
    s.vertexShader='attribute vec4 keep;varying vec3 crag,rise;varying float hard,reach;uniform vec4 bones['+(ROOT+1)*3+'];\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      int ka=int(keep.x+.5)*3,kb=int(keep.y+.5)*3;
      vec4 k0=mix(bones[ka],bones[kb],keep.z),k1=mix(bones[ka+1],bones[kb+1],keep.z),k2=mix(bones[ka+2],bones[kb+2],keep.z);
      crag=position;rise=normal;hard=keep.w;reach=length(modelMatrix[0].xyz);
      objectNormal=vec3(dot(k0.xyz,normal),dot(k1.xyz,normal),dot(k2.xyz,normal));`)
      .replace('#include <begin_vertex>','vec4 kp=vec4(position,1.);vec3 transformed=vec3(dot(k0,kp),dot(k1,kp),dot(k2,kp));')
    s.fragmentShader='precision highp sampler3D;uniform sampler3D vol;varying vec3 crag,rise;varying float hard,reach;float craft=0.;vec4 V(vec3 p){return texture(vol,p);}\n'+s.fragmentShader
      .replace('void main() {',relief+'void main() {')
      .replace('#include <color_fragment>',`#include <color_fragment>
      {
        vec3 q=crag;
        float px=length(fwidth(q)),fine=1.-smoothstep(.35,1.6,px),mid=1.-smoothstep(1.2,5.,px);
        float up=normalize(rise).y,rk=clamp(hard,0.,1.);
        // Sediment lies in beds that sag and fold with the animal's weight.
        float broad=V(q*.0051).r,lay=q.y+.12*q.z+.05*q.x+34.*(broad-.5);
        float bed=V(vec3(q.x*.0011,lay*.0062,q.z*.0011)).r;
        float thin=V(vec3(q.x*.0037,lay*.029,q.z*.0037)+.31).r;
        // Hard and soft beds weather apart into ledges.
        float st=bed*7.+thin*.9,cut_=fract(st),step_=floor(st)+smoothstep(.52,.98,cut_);
        float shade_=fract(sin(floor(st+.24)*12.99)*43.7);
        float pit=V(q*.027+.11).g,grit=mix(.5,V(q*.12).a,fine);
        float worn=smoothstep(.4,.62,V(q*.0083+.6).r);
        float crack=(1.-smoothstep(.0,.016+.004*px,abs(V(vec3(q.x*.0086,lay*.0052,q.z*.0086)+.17+.05*(pit-.5)).r-.5)))*(.12+.88*worn);
        float groove=(1.-smoothstep(.0,.06,abs(V(vec3(q.x*.0086,lay*.0052,q.z*.0086)+.17+.05*(pit-.5)).r-.5)))*(.12+.88*worn);
        float hair=(1.-smoothstep(.0,.026,abs(V(vec3(q.x*.012,lay*.024,q.z*.012)+vec3(.7,.2,.4)).r-.52)))*smoothstep(.62,.42,worn)*mid;
        vec3 tone=mix(vec3(.7,.71,.77),vec3(1.22,1.13,.96),shade_*.72+bed*.36);
        tone*=(.8+.42*pit)*(.84+.32*grit)*(.88+.24*thin);
        tone*=1.-.3*smoothstep(.5,.74,cut_)*(1.-smoothstep(.8,.99,cut_));
        tone*=1.-.6*crack;tone*=1.-.22*hair;
        // Rain leaves dark curtains below every ledge.
        float drip=smoothstep(.53,.7,V(vec3(q.x*.017,q.y*.0016,q.z*.017)).r)*(1.-smoothstep(.2,.75,up));
        tone*=mix(vec3(1.),vec3(.56,.55,.58),drip*.6);
        // Pale rosettes of lichen, then moss wherever water can rest.
        float spot=smoothstep(.56,.68,V(q*.036+.45).g)*smoothstep(.46,.6,V(q*.0107+.3).r);
        tone=mix(tone,vec3(1.22,1.24,1.02)*(.8+.4*grit),spot*.55*mid);
        float rust=smoothstep(.56,.72,V(q*.0121+.83).r);
        tone=mix(tone,vec3(1.2,.86,.5)*(.75+.5*pit),rust*.34);
        float damp=up*.44+.6*V(q*.0094+.21).r+.2*pit+.12*crack;
        float mossy=smoothstep(.62,.76,damp+.1*(grit-.5));
        vec3 green=mix(vec3(.095,.135,.025),vec3(.29,.35,.07),pit*.7+grit*.5);
        diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(1.),tone,rk),green,mossy*rk*step(.5,hard)*.9);
        craft=rk*step(.5,hard)*(step_*.8+pit*.5*mid+grit*.1*fine-groove*.9-crack*.25-hair*.14+mossy*(.4+.3*grit))*(1.-.55*smoothstep(1.,4.,px));
        craft+=rk*(1.-step(.5,hard))*.1*grit*fine;
        if(hard<-.1)totalEmissiveRadiance+=diffuseColor.rgb;
      }`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=bumped(normal,craft*reach);')
  }
  return stone
}

// Every part of a city is one mesh. `kit.x` names the trade that made it:
// 0 ashlar, 1 leaf, 2 plain, 3 cloth, 4 tile, 5 cobble, 6 turf, 7 lamplight.
const trade={stone:0,leaf:1,tree:2,cloth:3,tile:4,road:5,turf:6,lamp:7}
function cityStone(clock,rough){
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.userData.bump=.4
  m.customProgramCacheKey=()=>'keeper-city'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{time:clock,rough})
    s.vertexShader='attribute vec4 kit;varying vec4 vKit;varying vec3 facade,axis;varying float reach;uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      facade=position;axis=normal;vKit=kit;reach=length(modelMatrix[0].xyz);
      if(abs(kit.x-3.)<.5){
        // Cloth is fixed along one seam. The wave grows with distance from it.
        float ph=time*2.3+abs(kit.w)*6.283,f=kit.z,lee=kit.w<0.?-1.:1.;
        float sway=sin(ph-f*4.6+kit.y*1.3)*.62+sin(ph*.47-f*2.1)*.55+.3*sin(ph*1.7-f*9.);
        transformed.x+=lee*f*(1.15+sway);transformed.y+=f*f*.34*sin(ph*.8);transformed.z+=f*.32*sin(ph*.61+1.);
        vKit.w=sway*f;
      }`)
    s.fragmentShader='varying vec4 vKit;varying vec3 facade,axis;varying float reach;uniform sampler2D rough;uniform float time;float craft=0.;\n'+s.fragmentShader
      .replace('void main() {',relief+'void main() {')
      .replace('#include <color_fragment>',`#include <color_fragment>
      {
        vec3 n=normalize(axis),w=abs(n);float px=length(fwidth(facade)),near=1.-smoothstep(.12,.7,px);
        vec2 wall=vec2(w.x>w.z?facade.z:facade.x,w.y>.78?facade.z:facade.y);
        float r0=texture2D(rough,wall*.021).r,r1=texture2D(rough,wall*.13).r;
        int job=int(vKit.x+.5);vec3 c=diffuseColor.rgb;
        if(job==0){
          vec2 st=wall*vec2(.46,1.19);st.x+=.5*mod(floor(st.y),2.);
          vec2 uv=fract(st),aa=max(fwidth(st),vec2(.0001));
          float v=fract(sin(dot(floor(st),vec2(67.812,35.69)))*43149.171);
          vec2 edge=1.-smoothstep(vec2(.003),aa+.022,min(uv,1.-uv));
          float ink=max(edge.x,edge.y)*(1.-smoothstep(.12,.6,aa.y));
          float run=smoothstep(.52,.74,texture2D(rough,vec2(wall.x*.05,wall.y*.006)).r)*(1.-w.y);
          c*=(.84+.13*v*(1.-smoothstep(.2,.9,aa.y))+.28*(r0-.4)+.2*(r1-.5)*near)*(1.-ink*.17);
          c*=mix(vec3(1.),vec3(.56,.55,.56),run*.6);
          // Moss climbs out of the gardens and rests on the string courses.
          float damp=smoothstep(.56,.76,r0*.8+.22*smoothstep(166.,138.,facade.y)+.24*n.y);
          c=mix(c,vec3(.2,.25,.07)*(.6+.8*r1),damp*.62);
          craft=(v*.09-ink*.16+r1*.08)*near;
        }else if(job==1){
          vec2 l=w.y>.62?facade.xz:wall;l+=vec2(.31,.17)*(facade.x+facade.z-facade.y);
          float leaf=texture2D(rough,l*.085).r,twig=mix(.48,texture2D(rough,l*.31).r,near);
          float rim=dot(normalize(vNormal),normalize(vViewPosition));
          // Break the outline into sprays of leaves while they can be seen.
          if(rim<(1.-smoothstep(.25,.9,px))*.62*smoothstep(.4,.62,leaf*.55+twig*.5))discard;
          c*=(.42+.72*leaf+.55*twig)*mix(vec3(.62,.72,.86),vec3(1.2,1.12,.82),smoothstep(-.5,.9,n.y));
          craft=(leaf*1.3+twig*.5)*(1.-smoothstep(.5,2.,px));
        }else if(job==3){
          if(vKit.x>3.2){
            // The star of the old kingdom, a ring and a stitched hem.
            float a=abs(vKit.y),b=abs(vKit.z-.36)*2.3,e=max(fwidth(vKit.y),.004);
            float star=max(smoothstep(e,-e,a+b*.6+a*b*11.-.25),smoothstep(e,-e,abs(length(vec2(a,b))-.32)-.022));
            star=max(star,max(smoothstep(-e,e,a-.42),max(smoothstep(-.01,.01,vKit.z-.94),smoothstep(.01,-.01,vKit.z-.05))));
            c=mix(c,vec3(.95,.66,.17),star);
          }
          c*=(.9+.2*r1)*(1.+.2*vKit.w);
        }else if(job==4){
          float row=facade.y*1.55,k=fract(row),col=fract((w.x>w.z?facade.z:facade.x)*1.1+.5*mod(floor(row),2.));
          float aa=fwidth(row),far=1.-smoothstep(.3,.9,aa),id=fract(sin(floor(row)*37.1)*91.7);
          c*=(.76+.24*id+.36*(r1-.4))*(1.-far*(.42*smoothstep(.72,1.,k)+.2*smoothstep(.1,.0,min(col,1.-col))));
          c=mix(c,vec3(.23,.26,.09),smoothstep(.62,.78,r0*.7+r1*.35)*.55);
          craft=(1.-k)*.12*far;
        }else if(job==5){
          vec2 g=facade.xz*1.35;g.x+=.5*mod(floor(g.y),2.);vec2 u=fract(g);
          float v=fract(sin(dot(floor(g),vec2(12.98,78.23)))*4375.5),e=1.-smoothstep(.02,.16,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));
          c*=(.82+.24*v+.3*(r0-.4))*(1.-.36*e*near);
          c=mix(c,vec3(.27,.29,.11),smoothstep(.55,.75,r1)*.24*near);craft=-e*.1*near;
        }else if(job==6){
          float g0=texture2D(rough,facade.xz*.03).r,g1=texture2D(rough,facade.xz*.21).r;
          c=mix(vec3(.1,.155,.03),vec3(.3,.36,.09),g0*.7+g1*.5-.1);
          float bank=smoothstep(.74,.5,n.y+.3*(g0-.5)+.2*(g1-.5)),bed=texture2D(rough,vec2((facade.x+facade.z)*.006,facade.y*.05)).r;
          c=mix(c,mix(vec3(.24,.21,.17),vec3(.56,.5,.4),bed*.8+g1*.4)*(.75+.4*r1),bank);craft=(g1*.4+bank*bed*.8)*near;
        }else if(job==7){
          totalEmissiveRadiance+=c*(1.1+.16*sin(time*3.1+facade.z*4.));
        }else c*=.84+.32*r1;
        diffuseColor.rgb=c;
      }`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(craft!=0.)normal=bumped(normal,craft*reach);')
  }
  return m
}

const standardColors=[0xbd2e2d,0x226d92,0x8a3149,0x294773,0xce6c1d,0x185d51]
function plaque(k,type,color,outline,depth,bevel,...at){
  const [x,y,z,rz=0,ry=0]=at
  for(const s of [0,PI])k.add(type,color,new T.ShapeGeometry(new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))).translate(0,0,depth/2),x,y,z,rz,ry+s)
}
// Hangings share the city's mesh. Both faces are drawn, and the shader lifts
// them away from the seam. `uv.y` counts from that seam to the free edge.
function hang(k,phase,rows,cols,point,color,kind=3){
  const tint=new T.Color()
  for(const face of [1,-1]){
    const g=new T.PlaneGeometry(1,1,cols,rows),p=g.attributes.position,uv=g.attributes.uv,shades=[]
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i)-.5,v=1-uv.getY(i)
      p.setXYZ(i,...point(u,v));uv.setXY(i,u,v);shades.push(color(u,v))
      g.attributes.normal.setXYZ(i,face,0,0)
    }
    if(face<0){const a=g.index.array;for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]]}
    const start=k.count(),list=k.fine?k.lists.near:k.lists.far
    for(let i=0;i<p.count;i++){
      tint.setHex(shades[i])
      k.push(p.getX(i),p.getY(i),p.getZ(i),face,0,0,tint.r,tint.g,tint.b,[kind,uv.getX(i),uv.getY(i),phase])
    }
    for(const i of g.index.array)list.push(start+i)
  }
}
function banner(k,x,y,z,w,h,id,west=false){
  hang(k,((x*.37+z*.11+9)%1+.01)*(west?-1:1),9,4,(u,v)=>[x,y-h*v*(1-abs(u)*.394),z-u*w],()=>standardColors[id],3.3)
}
function pennon(k,x,y,z,id){
  hang(k,(x*.13+z*.29+id*.17)%1,7,1,(u,v)=>[x,y+u*2.6*(1-v*.86),z-v*8.5],(u,v)=>v<.16?0xffd070:standardColors[id])
}

// A leafy clump. Shared corners and round normals, so twenty triangles
// already read as a soft crown and the shader cuts the leaves.
const clumps={}
function clump(level,sx,sy,sz){
  const [p,idx]=clumps[level]??=(()=>{
    const g=new T.IcosahedronGeometry(1,level).attributes.position,at=new Map(),p=[],idx=[]
    for(let i=0;i<g.count;i++){
      const v=[g.getX(i),g.getY(i),g.getZ(i)],key=v.map(q=>q.toFixed(3)).join()
      if(!at.has(key)){at.set(key,p.length/3);p.push(...v)}
      idx.push(at.get(key))
    }
    return [p,idx]
  })()
  const g=new T.BufferGeometry(),q=[],n=[]
  for(let i=0;i<p.length;i+=3){
    const [x,y,z]=[p[i],p[i+1],p[i+2]],r=1+.16*sin(x*5.1+sx*7+z*3.7)*cos(y*4.3+sz*5)
    q.push(x*r*sx,y*r*sy,z*r*sz)
    const l=Math.hypot(x/sx,y/sy,z/sz);n.push(x/sx/l,y/sy/l,z/sz/l)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(q,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setIndex(idx.slice());return g
}

// The hill on the animal's back: turf, a paved road that winds from the
// shoulder gate up to the keep, houses along it, and trees in between.
const hill=(x,z)=>153-17*min(1.25,(x/43)**2+(z/66)**2)
const lane=[[43.5,33],[39.6,27],[38.5,14],[38.2,2],[36.2,-10],[32.4,-22],[27.5,-36],[15,-52],[-6,-57],[-25,-44],[-32.5,-25],[-37.3,-7],[-37.5,8],[-33,24],[-21,38],[-6,43],[1.5,35],[2,24]]
function garden(k,id,{small,large,detail,keepOut,growth}){
  const curve=new T.CatmullRomCurve3(lane.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal')
  const n=small?54:84,path=curve.getSpacedPoints(n).map(p=>vec([p.x,hill(p.x,p.z)+.5,p.z]))
  for(let pass=0;pass<4;pass++)for(let i=1;i<n;i++)path[i].y=(path[i-1].y+path[i].y*2+path[i+1].y)/4
  const toRoad=(x,z)=>{let d=1e9,y=0;for(const p of path){const e=(p.x-x)**2+(p.z-z)**2;if(e<d){d=e;y=p.y}}return [sqrt(d),y]}
  const land=(x,z)=>{const [d,y]=toRoad(x,z);return y-.5+(hill(x,z)-y+.5)*soft(2.4,7,d)}
  const free=(x,z,r)=>keepOut.every(([u,v,a,b])=>abs(x-u)>a+r||abs(z-v)>b+r)
  // Turf. The skirt falls behind the outer wall.
  const rings=large?16:10,spokes=large&&!small?64:40,ground=new T.BufferGeometry(),p=[],idx=[]
  for(let i=0;i<=rings;i++)for(let j=0;j<spokes;j++){
    const a=j*tau/spokes,f=i/rings*1.16,x=43*f*sin(a),z=min(66,66*f*abs(cos(a)))*Math.sign(cos(a))
    p.push(x,land(x,z)-40*max(0,f-.98)**1.2,z)
    if(i){const u=(i-1)*spokes+j,v=(i-1)*spokes+(j+1)%spokes,w=u+spokes,q=v+spokes;idx.push(u,w,v,v,w,q)}
  }
  ground.setAttribute('position',new T.Float32BufferAttribute(p,3));ground.setIndex(idx);ground.computeVertexNormals()
  k.add('turf',0x7e9440,ground)
  // Paving with a kerb and a retaining wall on both sides.
  const strip=(type,color,offsets)=>{
    const g=new T.BufferGeometry(),q=[],t=[]
    path.forEach((c,i)=>{
      const f=path[min(n,i+1)].clone().sub(path[max(0,i-1)]).setY(0).normalize()
      for(const [o,h] of offsets)q.push(c.x-f.z*o,c.y+h,c.z+f.x*o)
      if(i)for(let j=1;j<offsets.length;j++){
        const a=(i-1)*offsets.length+j-1,b=a+1,d=a+offsets.length,e=d+1
        t.push(a,b,d,b,e,d)
      }
    })
    g.setAttribute('position',new T.Float32BufferAttribute(q,3));g.setIndex(t)
    const flat=g.toNonIndexed();flat.computeVertexNormals();k.add(type,color,flat)
  }
  strip('road',0xdcc7a0,[[-2.1,.1],[2.1,.1]])
  for(const s of [-1,1])strip('stone',0xe6d8b8,(s<0?[[-2.75,-4],[-2.75,.75],[-2.1,.75],[-2.1,.1]]:[[2.1,.1],[2.1,.75],[2.75,.75],[2.75,-4]]))
  // The shoulder gate, facing the plain.
  for(const s of [-1,1])k.box('stone',0xd6c9aa,4.4,13,2.6,44,137.5,33+s*4.1)
  k.box('stone',0xf0dfbb,4.8,2.2,11.4,44,144.6,33)
  for(let j=-2;j<=2;j++)k.box('stone',0xd6c9aa,4.4,1.5,1.2,44,146.3,33+j*2.4)
  const roofs=[[0x9d4b35,0x86402f,0xa9613f],[0x3d5f86,0x35527a,0x55708a],[0xa04a35,0x8b3f38,0xb0673f],[0x5a7045,0x6d7a49,0x4c6340],[0x93513a,0x7c4636,0xa8694a],[0x2f6b72,0x3d7a7c,0x2b5a68]][id]
  const plaster=[0xf0e2c4,0xe9d5b0,0xf4ead6,0xdcc7a4],homes=[]
  function house(x,z,yaw,w,l,h,seed){
    const y=land(x,z),c=cos(yaw),q=sin(yaw),to=(a,b,d)=>[x+a*c+d*q,y+b,z-a*q+d*c]
    const put=(type,color,a,b,d,u,v,m,tilt=0)=>k.box(type,color,a,b,d,...to(u,v,m),tilt,yaw)
    put('stone',0xb9ad94,w+.3,7,l+.3,0,-2.4,0)
    put('tree',plaster[seed%4],w,h,l,0,h/2+1,0)
    const e=.75,up_=w*.62,r=new T.BufferGeometry(),W=w/2+e,L=l/2+e,b=-e*1.24
    const A=[-W,b,-L],B=[W,b,-L],C=[W,b,L],D=[-W,b,L],E=[0,up_,-L],F=[0,up_,L]
    r.setAttribute('position',new T.Float32BufferAttribute([D,C,F,B,A,E,C,B,F,B,E,F,A,D,E,D,F,E].flat(),3));r.computeVertexNormals()
    k.add('tile',roofs[seed%3],r,x,y+h+1,z,0,yaw)
    put('stone',0xa79b86,.95,3.4,.95,w*.2,h+up_*.8+1.6,l*.24)
    // Lamplight behind the panes on the two long walls and the gable.
    for(const s of [-1,1])for(const m of [-.26,.26])put('lamp',s*m>0?0xc98238:0x4f5a63,.12,1.5,1.05,s*(w/2+.02),h*.55+1,m*l)
    put('tree',0x5a3b27,1.5,2.7,.14,0,2.3,l/2+.03);put('lamp',0xd08c40,1.1,1.1,.12,0,h+1.3,l/2+.02)
    if(!small||large)detail(()=>{
      for(const s of [-1,1]){
        for(const m of [-.5,-.02,.5])put('tree',0x6b4a30,.2,h,.34,s*(w/2+.03),h/2+1,m*(l-.3))
        put('tree',0x6b4a30,.2,.34,l,s*(w/2+.04),h+.75,0)
        for(const m of [-.26,.26])put('tree',0x7a5233,.24,.2,1.5,s*(w/2+.09),h*.55+.18,m*l)
      }
      for(const m of [-1,1])put('tree',0x6b4a30,.34,w*.72,.2,m*w*.24,h+up_*.33,l/2+.06,m*.72)
      put('tree',0x6b4a30,w,.36,.2,0,h+.8,l/2+.06)
    })
    homes.push([x,z])
  }
  const every=large?3:4.2
  for(let i=4,seed=id*5;i<n-3;i+=every*n/84,seed++){
    const c=path[floor(i)],f=path[floor(i)+1].clone().sub(c).setY(0).normalize()
    for(const s of [-1,1]){
      const w=4.3+growth()*1.5,l=4.6+growth()*2,o=2.9+l/2+.5+growth()*.7,x=c.x-f.z*o*s,z=c.z+f.x*o*s
      if(growth()<.16||!free(x,z,l*.55)||(x/43)**2+(z/64)**2>1.06||homes.some(([u,v])=>Math.hypot(u-x,v-z)<6.6))continue
      if(toRoad(x,z)[0]<2.7+l/2)continue
      // The gable and the door face the road.
      house(x,z,Math.atan2(f.z*s,-f.x*s),w,l,4.2+growth()*3.2,seed+(s>0))
    }
  }
  // Lamps along the kerb and strings of small flags over the lower street.
  for(let i=3;i<n-1;i+=small?9:5){
    const c=path[i],f=path[i+1].clone().sub(c).setY(0).normalize(),x=c.x+f.z*2.4,z=c.z-f.x*2.4
    k.rod('tree',0x4a4038,[x,c.y,z],[x,c.y+3.1,z],.13,.1,4);k.gem('lamp',0xffc26b,.34,.5,.34,x,c.y+3.4,z)
  }
  detail(()=>{
    for(let i=5;i<n-6;i+=7){
      const a=path[i],b=path[i+4],y=a.y+6.4
      const f=b.clone().sub(a)
      for(let j=0;j<7;j++){
        const u=(j+.5)/7,x=a.x+f.x*u,z=a.z+f.z*u,h=y+(b.y-a.y)*u-1.3*sin(PI*u)
        hang(k,(j*.13+i*.07)%1,2,1,(q,v)=>[x,h-v*1.35,z+q*(1-v)*1.1],()=>[0xe0b23f,0xb8392f,0x2f6f93,0xf2e6c8][(i+j)%4])
      }
      k.wire('tree',0x51453a,[0,.25,.5,.75,1].map(u=>[a.x+f.x*u,y+(b.y-a.y)*u-1.3*sin(PI*u),a.z+f.z*u]),.05,3,6)
      for(const c of [a,b])k.rod('tree',0x51453a,[c.x,c.y-.5,c.z],[c.x,y+(c===b?b.y-a.y:0),c.z],.12,.1,4)
    }
  })
  const palette=[0x748738,0x557934,0x738b3a,0x8b9d3c,0x476335],spots=[]
  const pineTree=(x,y,z,h)=>{
    k.rod('tree',0x4a3a2c,[x,y-3,z],[x,y+h*.5,z],h*.05,h*.021,5)
    for(let i=0;i<4;i++)k.rod('leaf',[pine,0x3f5f33,0x4d7038,0x66853b][i],[x,y+h*(.14+.17*i),z],[x+h*.012*sin(i*2+x),y+h*(.5+.17*i),z],h*(.23-.043*i),.03,7)
  }
  const tree=(x,y,z,r,c,tall)=>{
    if(tall)k.rod('tree',0x5b4632,[x,y-3,z],[x+.4,y+tall,z],r*.13,r*.08,5)
    const h=y+tall
    k.add('leaf',c,clump(small?0:1,r*1.1,r*.82,r*1.14),x,h,z,0,x*3)
    k.add('leaf',0x9ba849,clump(0,r*.72,r*.5,r*.68),x-r*.2,h+r*.55,z+r*.1,0,z*2)
    if(large)detail(()=>{
      for(let i=0;i<5;i++){
        const a=i*2.4+x,q=r*(.34+.16*growth()),e=r*.86
        k.add('leaf',[0x5d7a31,0x6d8a35,0x83993c,0x97a945,0x4f6b2f][i],clump(small?0:1,q*1.25,q*.8,q),x+e*cos(a),h+r*(.05*i-.06),z+e*sin(a),0,a)
      }
    })
  }
  const total=large?(small?210:330):small?100:150
  for(let j=0;j<total;j++){
    const a=j*2.396,dist=sqrt(growth()),x=43*dist*sin(a),z=64*dist*cos(a),big=j%7===0,r=2.7+growth()*3.6
    if(toRoad(x,z)[0]<r*.7+2.5||!free(x,z,r*.1)||homes.some(([u,v])=>Math.hypot(u-x,v-z)<r*.6+3.2))continue
    const y=land(x,z);spots.push([x,z])
    if(big)pineTree(x,y,z,11+growth()*11)
    else tree(x,y+r*.36,z,r,palette[floor(growth()*5)],j%3?0:r*1.1)
  }
  // Scrub spills over the outer wall and hides where turf meets rock.
  for(const s of [-1,1])for(let j=0;j<(large&&!small?58:30);j++){
    const z=growth()*95-50,u=(z+47)/93,x=s*(42+7.44*sin(PI*u)-growth()*4),r=2.5+growth()*3
    if(s>0&&abs(z-33)<7)continue
    k.add('leaf',palette[j%5],clump(0,r*1.15,r*.8,r*1.1),x,130+6*cos(u*6.12)+growth(),z,0,j)
    if(j%3===0)detail(()=>{for(let i=0;i<4;i++)k.add('leaf',palette[(i+j)%5],clump(0,r*.5,r*.7,r*.45),x+s*(2.2+i*.5),127+6*cos(u*6.12)-i*1.9,z+sin(i*3+j)*1.4,0,i)})
  }
}

// Curved voussoirs frame the eastern lancets. The darker reveal is
// slightly narrower than the opening to keep its edges under the arch.
function frame(k,x,y,z,w,h,rich){
  const r=w/2,c=0xe9dbb9
  for(const s of [-1,1])k.box('stone',c,.438,h-r,.406,x+.153,y+(h-r)/2,z+s*(r+.172))
  for(let j=0;j<9;j++){
    const a=(j+.5)*PI/9
    k.box('stone',j===4?ivory:c,.485,j===4?.736:.493,(r+.218)*PI/9-.014,x+.162,y+h-r+(r+.184)*sin(a),z+(r+.184)*cos(a),0,0,PI/2-a)
  }
  k.box('stone',c,.819,.505,w+1.024,x+.266,y-.194,z)
  if(!rich)return
  for(const s of [-1,1]){
    k.box('stone',rock,.386,h-r,.153,x+.139,y+(h-r)*.5,z+s*r*.371)
    k.box('stone',rock,.376,.164,w-.34,x+.119,y+h-r,z)
    k.box('lamp',0xe89a45,.22,h-r-.28,w*.176,x+.068,y+(h-r)*.5,z+s*r*.635)
  }
  k.add('stone',ivory,new T.TorusGeometry(r*.356,.113,5,16),x+.107,y+h-r*.58,z,0,PI/2)
}
function ivyCurtain(k,rnd,x,y,z,n){
  const tones=[0x456623,0x638132,0x798f37,0x99ad42]
  for(let i=0;i<n;i++){
    const end=2.734+6.881*rnd()
    const path=Array.from({length:6},(_,j)=>[x+.24+.132*cos(i+j),y-end*j*.2,z+i*.688+.233*sin(i+j)])
    k.wire('tree',0x585329,path,.052,3,5)
    for(let j=0;j<11;j++){
      const u=j/11,p=path[floor(u*5)],sz=.43*(1-u*.661)
      k.add('leaf',tones[floor(rnd()*4)],new T.OctahedronGeometry(sz).scale(.692,1.64,1),p[0],y-u*end,p[2]+sin(j*3.21)*.28,0,.6*sin(j),cos(j*2.923))
    }
  }
}

// The stair and span descend from the captain's tower to the outer
// gatehouse, passing high over the crowns around the shoulder.
function arcade(k,detail){
  const limestone=0xd5cbb1,trim=0xf7eac7,slate=0x6a6864
  const x=29,deck=174
  for(let i=0;i<3;i++){
    const z=14.85+i*9.48
    for(let j=0;j<11;j++){
      const a=(j+.5)*PI/11
      k.box('stone',j%2?limestone:trim,5.816,1.115,1.174,x,deck-5.54+4.151*sin(a),z+4.151*cos(a),0,0,PI/2-a)
    }
    k.box('stone',limestone,5.22,1.494,9.441,x,deck-.792,z)
    for(const side of [-1,1]){
      k.box('stone',slate,.519,1.281,9.439,x+side*2.551,deck+.521,z)
      k.box('stone',trim,.683,.313,9.449,x+side*2.551,deck+1.244,z)
    }
  }
  for(let j=0;j<=3;j++){
    const z=10.12+j*9.48
    k.box('stone',limestone,5.677,22.41,2.128,x,deck-16.606,z)
    k.box('stone',trim,6.382,1.066,2.657,x,deck-5.633,z)
    for(const s of [-1,1]){
      k.box('stone',limestone,.913,2.131,.94,x+2.554*s,deck+.879,z)
      k.gem('lamp',0xffbd62,.611,.896,.611,x+2.554*s,deck+2.014,z)
    }
  }
  // A descending stair cut into the hillside alongside the parapet.
  k.box('stone',trim,4.417,.647,2.531,33.528,deck-.315,38.091)
  k.box('stone',limestone,4.109,15.677,1.412,33.574,deck-8.175,38.191)
  k.box('stone',trim,4.073,.707,5.136,33.619,deck-12.998,11.932)
  k.box('stone',limestone,3.598,11.2,2.241,33.54,deck-18.74,12.14)
  for(let j=0;j<32;j++){
    const y=deck-.392*j,z=37.295-j*.755
    k.box('stone',j%2?rock:limestone,3.325,1.031,.756,34.053,y-.516,z)
    if(j%4===0)k.box('stone',trim,.476,2.337,.476,35.584,y+.418,z)
  }
  for(const x of [32.662,35.48]){
    k.rod('tree',slate,[x,175.442,37.78],[x,162.946,13.652],.146)
    k.rod('stone',limestone,[x,173.153,37.344],[x,160.977,14.036],.412)
  }
  for(const j of [1,2,3]){
    const z=37.294-j*6.033
    k.box('stone',rock,2.606,19,1.811,34.084,deck-10.352-j*3.091,z)
  }
}

function crownTowers(k,id,x,y,z,r,peak){
  const tile=[0x245567,0x244783,0x9e4436,0x586140,0x714937,0x306775][id]
  k.rod('stone',rock,[x,y,z],[x,y+2,z],r,r*1.051,12)
  k.rod('tile',tile,[x,y+1.966,z],[x,peak,z],r*1.339,.047,16)
  if(peak>200||id)pennon(k,x,peak+3.2,z,id)
  k.rod('tree',0xd6a147,[x,peak-.86,z],[x,peak+3.56,z],.172,.084,8)
  k.gem('tree',0xffda74,.489,1.081,.489,x,peak+.142,z)
  for(let j=0;j<8&&r>4;j++){
    const a=j*PI/4
    k.rod('tree',0xdbaf63,[x+r*1.305*sin(a),y+2.211,z+r*1.305*cos(a)],[x,peak,z],.117,.053,3)
  }
}

