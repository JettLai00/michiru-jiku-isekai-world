// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {random} from '../route.js'
import {crags,dressed} from '../scenery/skysea.js'

const {sin,cos,PI,abs,min,max}=Math,tau=PI*2
export const look={exposure:.8,glow:.05,saturation:1.2,chroma:.97,shaft:[.03,.024,.016],gain:[1.02,1,1.01],lift:[0,.002,.01]}

// A young tidewing keeps this lane past the eastern gate. The falls hang on
// one side of it and the open cloud on the other.
const lane={x:98,y:56,z:-121,dx:-.777,dz:-.629}
const along=(s,off,y)=>[lane.x+lane.dx*s-lane.dz*off,y,lane.z+lane.dz*s+lane.dx*off]
export const shots=[
  {seconds:7.5,fov:50,camera:[[-36,33,92],[-29,43,93],[-17,53.5,87],[-6.2,52.6,78]],look:[[-2,40,72],[0,47,68],[2,49,52],[4,49,36]]},
  {seconds:10,fov:58,rider:[along(-88,0,64),along(-50,1,59),along(-8,0,56),along(34,-3,60)],camera:{side:-3.4,up:1.5,back:5.4,swing:-2.4},look:'rider'},
  {seconds:9,fov:54,rider:[[-70,48,44],[-38,50,45],[-6,51,48],[24,46,34],[50,42,18]],camera:{side:4.6,up:1.6,back:4.4,swing:-8},look:'rider'},
  {seconds:10,fov:50,camera:[[-58,33,48],[-53,41,60],[-44,53,74]],look:[[-4,33,-20],[-3,33,-18],[-2,32,-14]]}
]

export function enrich(world){
  const {scene,clock,ground,trail,block,mobile,tex}=world,roll=random(40417)
  const free=(x,z,r)=>trail(x,z)>r+.34
  const rock=crags(scene,'Fallen blocks and old pine',tex,true)
  const solid=(x,z,r,h)=>{if(free(x,z,r))block(x,z,r,h)}
  function stone(x,z,r,tall,n){
    if(!free(x,z,r+.3)||ground(x,z)<18)return
    let low=ground(x,z);for(let i=0;i<6;i++)low=min(low,ground(x+r*.7*sin(i),z+r*.7*cos(i)))
    rock.boulder(x,low-.1*r,z,r,tall,roll,n)
    if(r>.42)solid(x,z,r*.8,tall)
  }
  const needles=windPine(world,rock,10.2,64.4,roll)
  for(const [x,z,r,h] of [[11.7,66.2,.95,1.15],[8.9,62.6,.5,.5],[12,63.4,.42,.4],[-7.4,61.4,.8,.95],[-8.5,62.4,.48,.5],[-6.6,60.6,.3,.26],[-11.3,73.5,1.1,1.3],[-10.2,75,.5,.5]])stone(x,z,r,h,mobile?11:18)
  // Each landing keeps a few blocks near its edge, always off the path.
  for(const [k,p] of (world.sites||[]).entries())for(let i=0;i<4;i++){
    const a=k*1.9+i*2.4,d=9.2+roll()*2.2,x=p.x+d*sin(a),z=p.z+d*cos(a),r=.45+.75*roll()
    stone(x,z,r,r*(.8+.6*roll()),mobile?9:14);stone(x+r*1.35*cos(a),z-r*1.35*sin(a),r*.45,r*.4,mobile?7:10)
  }
  rock.finish()
  mooring(world,-4.9,62.3,solid)
  if(world.rims)fringe(world,roll)
  if(world.moorings?.length)lashings(world)
  const drift=petals(world,roll)
  return (time,camera)=>{
    needles.visible=camera.position.distanceToSquared(needles.userData.at)<150**2
    escort(scene,time,camera)
    drift(time)
  }
}

// Geometry with a colour per part, ready to merge into one mesh.
function kit(){
  const pos=[],nor=[],rgb=[],idx=[],c=new T.Color(),p=new T.Vector3(),n=new T.Vector3(),N=new T.Matrix3()
  const add=(g,colour,m)=>{
    const base=pos.length/3,P=g.attributes.position,Q=g.attributes.normal
    c.set(colour);N.getNormalMatrix(m)
    for(let i=0;i<P.count;i++){
      p.fromBufferAttribute(P,i).applyMatrix4(m);n.fromBufferAttribute(Q,i).applyMatrix3(N).normalize()
      pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);rgb.push(c.r,c.g,c.b)
    }
    if(g.index)for(const i of g.index.array)idx.push(base+i);else for(let i=0;i<P.count;i++)idx.push(base+i)
    g.dispose()
  }
  const geometry=()=>{
    const g=new T.BufferGeometry();g.setIndex(idx)
    for(const [k,a] of [['position',pos],['normal',nor],['color',rgb]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
    return g
  }
  return {add,geometry}
}
const turn=new T.Euler(),spin=new T.Quaternion()
const put=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(new T.Vector3(x,y,z),spin.setFromEuler(turn.set(rx,ry,rz,'YXZ')).clone(),new T.Vector3(sx,sy,sz))
class Wind extends T.Curve{
  constructor(f){super();this.f=f}
  getPoint(t,v=new T.Vector3()){return v.set(...this.f(t))}
}
const rope=(f,r,n,sides=5)=>new T.TubeGeometry(new Wind(f),n,r,sides)
const lathe=(rows,n)=>{const g=new T.LatheGeometry(rows.map(p=>new T.Vector2(...p)),n);return g}

// A pine that has leaned with the wind for longer than the bridges have stood.
function windPine({scene,ground,mobile,clock},rock,x,z,roll){
  const y=ground(x,z)-.15,at=(u,h,v)=>[x+u,y+h,z+v],pads=[]
  const bark=0x7a5842,sides=mobile?6:9
  const trunk=[[0,-.2,0],[-.12,.5,.05],[-.02,1.15,.12],[.34,1.8,.05],[.5,2.5,-.12],[.95,3.15,-.18],[1.7,3.6,-.05],[2.5,3.85,.1]]
  rock.tube(trunk.map(p=>at(...p)),t=>.3*(1-t)**.8+.05+.13*max(0,1-t*7),sides,bark)
  for(let i=0;i<6;i++){
    const a=i*1.05+.3,l=.8+.7*roll()
    rock.tube([0,.3,.65,1].map((t,k)=>{const u=cos(a)*l*t,v=sin(a)*l*t;return [x+u,(k?ground(x+u,z+v):y+.55)+[0,.1,.04,-.12][k],z+v]}),t=>.13*(1-t)+.03,5,bark)
  }
  for(const [from,to,w] of [[2,[-1.15,1.75,.6],.95],[3,[1.35,2.05,1.05],1],[4,[-.5,3.15,-.95],.95],[4,[1.6,2.75,-1.3],1.05],[5,[.6,4.05,.55],1.15],[6,[2.6,3.45,1.05],1.05],[7,[3.2,3.95,-.1],1.25],[6,[1.9,4.35,-.35],1.05]]){
    const a=trunk[from],b=to
    rock.tube([0,.4,.75,1].map(t=>at(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t**1.5,a[2]+(b[2]-a[2])*t)),t=>.09*(1-t)+.025,5,bark)
    pads.push([...b,w])
  }
  const k=kit(),needle=new T.BufferGeometry(),P=[],Q=[]
  for(let i=0;i<(mobile?10:16);i++){
    const a=i*2.4,l=.5+.5*(i%4)/3,s=sin(a),c=cos(a),w=mobile?.065:.042
    P.push(c*w,0,-s*w,-c*w,0,s*w,s*l*.75,l*.72,c*l*.75);for(let j=0;j<3;j++)Q.push(s*.4,1,c*.4)
  }
  needle.setAttribute('position',new T.Float32BufferAttribute(P,3));needle.setAttribute('normal',new T.Float32BufferAttribute(Q,3))
  k.add(needle,0xffffff,new T.Matrix4())
  const per=mobile?40:104,m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),leaf=new T.InstancedMesh(k.geometry(),m,pads.length*per)
  m.onBeforeCompile=s=>{s.uniforms.clock=clock;s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=position.y*(.1+.09*sin(clock*2.1+instanceMatrix[3].x*2.+instanceMatrix[3].y));')}
  leaf.name='Old pine needles';leaf.castShadow=leaf.receiveShadow=true
  const tint=new T.Color(),light=new T.Color(0x9dbb5b);let n=0
  for(const [u,h,v,w] of pads)for(let i=0;i<per;i++){
    const a=roll()*tau,d=roll()**.5,e=(1-d*d)*.36*w,top=roll()**.6
    leaf.setMatrixAt(n,put(x+u+w*d*cos(a),y+h+e*top-.05,z+v+w*.85*d*sin(a),sin(a)*d*.75,roll()*.4,-cos(a)*d*.75,.36+.16*roll()))
    leaf.setColorAt(n++,tint.set(0x365f3c).lerp(light,.15+.75*top*top*(.4+.6*roll())))
  }
  leaf.userData.at=new T.Vector3(x,y,z);leaf.frustumCulled=false
  scene.add(leaf);return leaf
}

// Where the bridge keeper leaves tomorrow's repairs: seasoned boards, a coil of
// line, pennants waiting for a windy day and a lamp for the walk home.
function mooring({scene,ground,tex,mobile},x,z,solid){
  const k=kit(),n=mobile?7:12,yaw=.5,c=cos(yaw),s=sin(yaw),roll=random(613)
  const at=(u,h,v,rx=0,ry=0,rz=0)=>{const X=x+c*u+s*v,Z=z-s*u+c*v;return put(X,ground(X,Z)+h,Z,rx,ry+yaw,rz)}
  const box=(w,h,d)=>new T.BoxGeometry(w,h,d),woods=[0xa87850,0xc09468,0x8c6242,0xb58860,0xd0a878]
  // Boards on bearers, seated on the lowest corner of the slope.
  const flat=ground(x,z),lift=max(...[[-1,-.4],[1,-.4],[-1,.4],[1,.4]].map(([u,v])=>ground(x+c*u+s*v,z-s*u+c*v)))-flat
  const set=(u,h,v,rx=0,ry=0,rz=0)=>put(x+c*u+s*v,flat+h,z-s*u+c*v,rx,ry+yaw,rz)
  for(const u of [-.75,.75])k.add(box(.16,.34+lift,.95),0x6d4c36,set(u,lift/2+.02,0))
  let row=0
  for(const count of [4,4,3,1]){
    for(let i=0;i<count;i++)k.add(box(2.35+.3*roll(),.062,.2),woods[roll()*5|0],set((roll()-.5)*.22,lift+.225+row*.068,(i-(count-1)/2)*.225+(roll()-.5)*.02,0,(roll()-.5)*.05,0))
    row++
  }
  // A mallet left on top.
  k.add(new T.CylinderGeometry(.075,.075,.24,n),0x7b5236,set(.42,lift+.53,.02,PI/2,.5,0));k.add(new T.CylinderGeometry(.017,.022,.52,5),0xc9a274,set(.2,lift+.53,.08,0,.55,PI/2))
  // Bollard with a working line made fast round its waist.
  const bx=1.95,bz=.35
  k.add(lathe([[.0,-.3],[.26,-.3],[.26,.08],[.2,.14],[.15,.3],[.14,.56],[.21,.62],[.23,.68],[.2,.74],[.1,.77],[0,.78]],n+4),0xb79c74,at(bx,0,bz))
  k.add(lathe([[.25,-.02],[.275,.0],[.275,.05],[.25,.07]],n+4),0xd9a441,at(bx,.02,bz))
  k.add(rope(t=>[cos(t*tau*5)*.175,.3+.24*t,sin(t*tau*5)*.175],.024,mobile?40:84),0xd3b27a,at(bx,0,bz))
  k.add(rope(t=>[.2+t*.75,.31*(1-t)**2+.04,.1+.35*sin(t*4)*t],.024,mobile?8:16),0xd3b27a,at(bx-.95,0,bz+.45,0,PI))
  // Coiled line, laid down turn by turn.
  k.add(rope(t=>[cos(t*tau*6)*(.37-.05*sin(t*PI*6)),.03+.2*t,sin(t*tau*6)*(.37-.05*sin(t*PI*6))],.03,mobile?64:140),0xcaa56a,at(-.35,.02,1.12))
  // Basket of rolled pennants.
  k.add(lathe([[0,.02],[.24,.02],[.27,.2],[.31,.46],[.33,.47],[.33,.51],[.29,.51],[.26,.3],[0,.28]],n+2),0xb98d56,at(-1.55,0,.55))
  for(let j=0;j<3;j++)k.add(new T.TorusGeometry(.262+.022*j,.016,4,n+2),0x8a6238,at(-1.55,.14+.13*j,.55,PI/2))
  ;[[0xe9dcc0,.1,.02,.3],[0x5b83a8,-.1,.08,-.22],[0xd8c49c,-.03,-.12,.12],[0xb8695a,.09,-.1,-.32]].forEach(([colour,u,v,tilt],i)=>{
    // Cloth wound on its pole, thicker in the middle, tied twice.
    const part=(g,c,h)=>k.add(g,c,at(-1.55+u,.18,.55+v,tilt,0,tilt*.8).multiply(new T.Matrix4().makeTranslation(0,h,0)))
    part(lathe([[.02,0],[.045,.03],[.06,.3],[.052,.6],[.066,.74],[.02,.78]],n),colour,.02+.06*i)
    part(new T.CylinderGeometry(.013,.015,1.3+.08*i,5),0x8a6238,.6);part(new T.SphereGeometry(.03,6,5),0xd9a441,1.26+.04*i)
    for(const h of [.24,.58])part(new T.TorusGeometry(.06,.012,4,8).rotateX(PI/2),0xcaa56a,h+.06*i)
  })
  // Crook and lantern.
  k.add(rope(t=>t<.72?[.02*sin(t*9),t/.72*2.05-.25,0]:[.24*(1-cos((t-.72)/.28*PI*1.15)),1.8+.24*sin((t-.72)/.28*PI*1.15),0],.032,mobile?14:26,6),0x4b4a55,at(-1.05,0,-.75))
  const lx=-.6,lz=-.75
  k.add(lathe([[0,.36],[.03,.36],[.05,.31],[.15,.25],[.16,.23],[.0,.23]],6),0x35579a,at(lx,1.34,lz));k.add(lathe([[0,-.03],[.13,-.03],[.14,.01],[0,.01]],6),0xd9a441,at(lx,1.34,lz))
  k.add(lathe([[.095,.01],[.115,.12],[.095,.23]],6),0xffe9a8,at(lx,1.34,lz))
  for(let j=0;j<3;j++)k.add(new T.TorusGeometry(.03,.007,4,7),0x4b4a55,at(lx,1.72+.055*j,lz,0,j%2*PI/2))
  const m=new T.Mesh(k.geometry(),dressed(tex,false));m.name='Bridge keeper’s stores';m.castShadow=m.receiveShadow=true;scene.add(m)
  solid(x,z,1,.7);solid(x+c*bx+s*bz,z-s*bx+c*bz,.3,.9)
}

// Long grass and creeper spill over every rim and hide the cut of the turf.
function fringe({scene,rims,ground,trail,mobile,clock},roll){
  const pos=[],nor=[],rgb=[],idx=[],r=random(97)
  for(let i=0;i<7;i++){
    const x=(i-3)*.13+(r()-.5)*.06,l=.5+.7*r(),w=.035+.03*r(),out=.1+.14*r(),side=(r()-.5)*.24,b=pos.length/3
    for(const [t,f] of [[0,.35],[.38,.95],[.72,.6],[1,0]]){
      const X=x+side*t,Y=-.03+.05*sin(t*PI)-l*t*t*1.05,Z=-.12+out*Math.sqrt(t)*1.9
      if(f)for(const e of [-1,1]){pos.push(X+e*w*f,Y,Z);nor.push(e*.3,.75,.6);const v=.62+.6*t;rgb.push(v,v,v)}
      else{pos.push(X,Y,Z);nor.push(0,.6,.8);rgb.push(1.25,1.25,1.1)}
    }
    idx.push(b,b+2,b+1,b+1,b+2,b+3,b+2,b+4,b+3,b+3,b+4,b+5,b+4,b+6,b+5)
  }
  const g=new T.BufferGeometry();g.setIndex(idx)
  for(const [k,a] of [['position',pos],['normal',nor],['color',rgb]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),spots=[]
  m.onBeforeCompile=s=>{s.uniforms.clock=clock;s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat gust=sin(clock*1.7-instanceMatrix[3].x*.5-instanceMatrix[3].z*.7);transformed.x+=position.y*position.y*.11*gust;transformed.z+=position.y*position.y*.05*(1.+gust);')}
  for(const rim of rims){
    const steps=mobile?84:230
    for(let i=0;i<steps;i++){
      const a=tau*(i+roll()*.8)/steps,d=rim.at(a),s=sin(a),c=cos(a),x=rim.x+d*s,z=rim.z+d*c
      if(trail(x,z)<2.75)continue
      spots.push([x+s*.3,ground(rim.x+(d-.6)*s,rim.z+(d-.6)*c)-.2-.14*roll(),z+c*.3,a,(mobile?1.35:.85)*(.7+.75*roll()**2)])
    }
  }
  const o=new T.InstancedMesh(g,m,spots.length),tint=new T.Color(),gold=new T.Color(0xb7b05a)
  o.name='Trailing grass on the rims';o.receiveShadow=true;o.frustumCulled=false
  spots.forEach(([x,y,z,a,h],i)=>{o.setMatrixAt(i,put(x,y,z,0,a,0,mobile?1.5:1.1,h*1.25,1));o.setColorAt(i,tint.set(0x4d7f38).lerp(gold,roll()**2*.7))})
  scene.add(o)
}

// Working rope at the posts a traveller can reach from the first crossing.
function lashings({scene,moorings,mobile}){
  const k=kit(),line=0xd6b67e
  k.add(rope(t=>[cos(t*tau*3)*.122,.69+.1*t,sin(t*tau*3)*.122],.017,mobile?18:34,4),line,new T.Matrix4())
  k.add(new T.IcosahedronGeometry(.045,0),0xc29c60,put(0,.74,-.14,.3,.2,.1,1.1,.8,.8))
  for(const e of [-1,1])k.add(rope(t=>[e*.05*t+e*.02*sin(t*6),.73-.3*t*t-.02*t,-.15-.03*sin(t*4)],.012,5,4),line,new T.Matrix4())
  const near=moorings.map(p=>[Math.hypot(p[0]-3,p[2]-46),p]).sort((a,b)=>a[0]-b[0]).slice(0,mobile?14:44)
  const o=new T.InstancedMesh(k.geometry(),new T.MeshLambertMaterial({vertexColors:true}),near.length)
  o.name='Rope lashings';o.castShadow=o.receiveShadow=true
  near.forEach(([,[x,y,z,a]],i)=>o.setMatrixAt(i,put(x,y,z,0,a,0)))
  o.computeBoundingSphere();scene.add(o)
}

// Petals travel with the same wind as the pennants and wrap round the viewer.
function petals({scene,mobile},roll){
  const count=mobile?50:120,g=new T.BufferGeometry(),time={value:0}
  g.setIndex([0,1,2,0,2,3]);g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,0,.09,-.32,.5,0,0,0,.09,.32],3))
  const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time},vertexShader:`
    uniform float time;varying vec3 tint;
    void main(){
      vec4 seed=instanceMatrix[3];float p=seed.x*7.;
      vec3 q=vec3(seed.x+time*1.5+sin(time*.7+p)*.8,seed.y+sin(time*.5+p*2.)*1.3-time*.16,seed.z+time*.42+cos(time*.6+p)*.7);
      vec3 box=vec3(34.,13.,34.),at=cameraPosition+mod(q-cameraPosition+box*.5,box)-box*.5;
      float a=time*(1.3+fract(p)*1.6)+p,b=time*.9+p*3.;
      vec3 v=position*.085;v.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.yz;v.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*v.xz;
      vec3 e=abs(at-cameraPosition)/box*2.;v*=1.-smoothstep(.75,1.,max(e.x,max(e.y,e.z)));v*=smoothstep(1.5,3.,length(at-cameraPosition));
      tint=mix(vec3(.98,.8,.72),fract(p*1.7)>.5?vec3(.68,.5,.95):vec3(1.,.95,.75),fract(p*2.3))*(.75+.35*sin(a));
      gl_Position=projectionMatrix*viewMatrix*vec4(at+v,1.);
    }`,fragmentShader:'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);\n#include <colorspace_fragment>\n}'})
  const o=new T.InstancedMesh(g,m,count);o.name='Petals on the wind';o.frustumCulled=false
  for(let i=0;i<count;i++)o.setMatrixAt(i,put(roll()*34,roll()*13,roll()*34))
  scene.add(o)
  return t=>{time.value=still?0:t}
}

// One juvenile of the migration falls in beside anyone who flies its lane.
// It is the same animal, so nothing is drawn twice.
const memory=new WeakMap()
function escort(scene,time,camera){
  let me=memory.get(scene)
  if(!me)memory.set(scene,me={ray:scene.getObjectByName('Tidewing 3'),near:0,last:time,x:0,z:0})
  if(!me.ray)return
  const p=camera.position,rx=p.x-lane.x,rz=p.z-lane.z,s=rx*lane.dx+rz*lane.dz,off=-rx*lane.dz+rz*lane.dx
  const inside=abs(s)<100&&abs(off)<20&&p.y>44&&p.y<84?1:0,dt=min(.2,max(0,time-me.last))
  // A cut to another shot is not a flight. Take the new place at once.
  me.near=Math.hypot(p.x-me.x,p.z-me.z)>25?inside:me.near+(inside-me.near)*(1-Math.exp(-dt*1.1))
  me.last=time;me.x=p.x;me.z=p.z
  if(me.near<.002)return
  const w=me.near*me.near*(3-2*me.near),o=me.ray,ahead=s+31+2*sin(time*.31),bank=.13*sin(time*.47)
  const [x,,z]=along(ahead,-3+1.6*sin(time*.4),0),y=p.y-3+1.6*sin(time*.53),yaw=Math.atan2(-lane.dx,-lane.dz)
  o.position.set(o.position.x+(x-o.position.x)*w,o.position.y+(y-o.position.y)*w,o.position.z+(z-o.position.z)*w)
  const swing=Math.atan2(sin(yaw-o.rotation.y),cos(yaw-o.rotation.y))
  o.rotation.set(o.rotation.x*(1-w)+.06*cos(time*.53)*w,o.rotation.y+swing*w,o.rotation.z*(1-w)+bank*w,'YXZ')
}
