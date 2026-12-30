// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {random} from '../route.js'
import {bench} from '../adventure/kit.js'
import {tracks,gates} from '../adventure/network.js'
import {fieldOf,fieldstone,crafted,fuse} from '../adventure/road-forest.js'
import {crane,plumed,joints} from '../cast/plumage.js'

export const look={exposure:.79,glow:.08,saturation:1.04,chroma:.95}
// Four districts, one flight each. The arrival reveal does not play here.
export const shots=[
  // Out of Sunreach, down the amber avenue to Lake Aster.
  {seconds:11,fov:52,rider:[[-246,8,-50],[-218,11,-39],[-188,13,-31],[-159,14,-25],[-134,17,-23]],camera:{side:2.8,up:1.2,back:6.2,swing:-6},look:'rider'},
  // Past the armillary, out of the green country and into the Hollow Castle's dusk.
  {seconds:16,fov:50,camera:[[-152,23,-14],[-95,25,-20],[-20,28,-30],[45,28,-50],[84,25,-70]],look:[[-60,12,-40],[30,12,-62],[108,20,-100],[116,29,-107]]},
  // Under the northern lights toward Aurorafall, with the lens ahead of her.
  {seconds:12,fov:50,rider:[[246,9,-210],[215,9,-207],[184,11,-208],[154,11,-212],[126,12,-218]],camera:{side:3.2,up:.5,back:-5.4,swing:-6.4},look:'rider'},
  // Through the Hanamori orchards, then up until the bay opens.
  {seconds:12,fov:54,rider:[[-267,8,73],[-237,8,65],[-208,10,55],[-180,14,42],[-150,21,26]],camera:{side:-3.6,up:2.2,back:7,swing:6.6},look:'rider'}
]

const {sin,cos,PI,atan2,hypot,floor}=Math
const oak=0x6d5743,grey=0x8b7f6e,dark=0x4b3c31,iron=0x3a3640

// Weathered timber, cut a little unevenly.
function board(a,r,c,p,w,h,d,turn=[0,0,0]){
  a.box(new T.Color(c).multiplyScalar(.82+r()*.32),p,w,h,d,turn.map(v=>v+(r()-.5)*.03))
}
function fence(r){
  const a=bench(new T.Group())
  a.rod(oak,[0,-.4,0],[.02,1.08,0],.085,.065,false,7);a.rod(grey,[.02,1.06,0],[.02,1.12,0],.066,.03,false,7)
  for(const [y,z] of [[.46,.05],[.86,-.05]])for(const s of [0,1])a.rod(s?grey:oak,[-.12,y+(r()-.5)*.05,z],[2.62,y+(r()-.5)*.1,z*(1-2*s*.3)],.045,.034,false,5)
  return fuse(a.finish())
}
function milestone(){
  const a=bench(new T.Group()),shape=new T.Shape()
  shape.moveTo(-.24,-.35);shape.lineTo(.24,-.35);shape.lineTo(.22,.62);shape.absarc(0,.62,.22,0,PI);shape.closePath()
  a.put(new T.ExtrudeGeometry(shape,{depth:.16,bevelSize:.025,bevelThickness:.03,bevelSegments:2,curveSegments:9}),0x9a9284,[0,0,-.08],[.04,0,.05])
  a.box(0x7f7668,[0,-.05,0],.78,.2,.42,[0,.15,0])
  for(const z of [-.125,.125]){a.hoop(0x6d6457,[.02,.6,z],.12,.012);for(let i=0;i<4;i++)a.gem(0xa88a4c,[.02,.6,z],i%2?.03:.1,i%2?.1:.03,.012,[0,0,i>1?PI/4:0])}
  return fuse(a.finish())
}
function signpost(r){
  const a=bench(new T.Group())
  a.rod(oak,[0,-.5,0],[.03,2.75,0],.085,.06,false,8);a.gem(0xb98a45,[.03,2.86,0],.07,.13,.07)
  for(const [y,yaw,s] of [[2.42,.25,1],[2.1,-.9,-1],[1.8,1.3,1]]){
    const u=cos(yaw),v=-sin(yaw),c=[.03+u*.42*s,y,v*.42*s]
    board(a,r,0x8a7052,c,1.02,.2,.045,[0,yaw,.03*s])
    a.box(0x5c4835,[c[0]+u*.52*s,y,c[2]+v*.52*s],.143,.143,.046,[0,yaw,PI/4])
    a.box(0xc9b48a,[c[0],y,c[2]],.6,.03,.052,[0,yaw,.03*s])
  }
  for(let i=0;i<6;i++){const t=i*2.4;a.gem(0x857c6d,[.17*cos(t),.02,.17*sin(t)],.13,.1,.11,[0,t,0])}
  return fuse(a.finish())
}
function wheel(a,x,y,z,tilt=[0,0,0]){
  const q=new T.Euler(...tilt),at=(u,v,w)=>new T.Vector3(u,v,w).applyEuler(q).add(new T.Vector3(x,y,z)).toArray()
  a.put(new T.TorusGeometry(.62,.052,6,30),oak,[x,y,z],tilt);a.put(new T.TorusGeometry(.675,.017,5,30),iron,[x,y,z],tilt)
  a.rod(dark,at(0,0,-.13),at(0,0,.13),.11,.11,false,9)
  for(let i=0;i<10;i++){const t=i*PI/5;a.rod(grey,at(.09*cos(t),.09*sin(t),0),at(.6*cos(t),.6*sin(t),0),.028,.022,false,5)}
}
// A carter's load, set down where an axle gave way.
function cart(r){
  const a=bench(new T.Group()),lean=.17
  for(let i=0;i<7;i++)board(a,r,i%3?grey:oak,[-.9+i*.3,.66,0],.28,.055,1.36,[lean,0,0])
  for(const s of [-1,1])for(let j=0;j<3;j++)board(a,r,j%2?oak:grey,[0,.79+j*.17-s*lean*.66,s*.7],2.14,.15,.045,[lean,0,0])
  for(const s of [-1,0,1])for(const e of [-1,1])board(a,r,dark,[s*.95,.85-e*lean*.7,e*.75],.07,.66,.06,[lean,0,0])
  a.rod(dark,[0,.7,-.95],[0,.38,.98],.05,.05,false,7)
  wheel(a,0,.7,-.92,[lean*.6,0,0]);wheel(a,-.35,.13,1.75,[PI/2-.17,0,.5])
  for(const s of [-1,1])a.rod(oak,[1.05,.62,s*.42],[2.75,.05,s*.34],.045,.034,false,6)
  // Sacks, a barrel and a crate that slid to the low side.
  for(const [x,y,z,s] of [[-.55,.9,.2,.3],[-.1,.88,.32,.27],[-.4,1.13,.12,.24],[.3,.13,1.35,.3]]){a.orb(0xb39c72,[x,y,z],s,s*.78,s*.86,[.2,x,0]);a.rod(0x8d6f45,[x,y+s*.62,z],[x+.03,y+s*1.02,z],.05,.09,false,7)}
  const profile=[[0,-.42],[.24,-.42],[.31,-.14],[.31,.14],[.24,.42],[0,.42]].map(([x,y])=>new T.Vector2(x,y))
  a.put(new T.LatheGeometry(profile,14),oak,[1.35,.3,1.15],[PI/2,0,.6])
  for(const h of [-.22,.22])a.put(new T.TorusGeometry(.3,.018,5,20),iron,[1.35+h*-.565,.3,1.15+h*.825],[0,-.6,0])
  board(a,r,0x7d6448,[.55,.95,.05],.5,.42,.46,[lean,.3,0])
  for(const s of [-1,1])board(a,r,dark,[.55,.95+s*.17,.05],.54,.06,.5,[lean,.3,0])
  return fuse(a.finish())
}
// Red-crowned cranes on slow circles, nine to a skein, beating in turn.
export function flock(clock,places,small){
  const mesh=new T.InstancedMesh(crane(!small),plumed('crane',{wing:joints.crane,whole:true,glow:.2,uniforms:{gale:clock},head:'uniform float gale;',move:`
      // Each matrix holds the circle, then the beat and the place in the skein.
      vec4 orbit=instanceMatrix[0];vec2 rank=instanceMatrix[1].xy;
      float a=gale*7./orbit.w+rank.x*.02+orbit.x,ph=gale*5.2+rank.x,pace=smoothstep(-.75,-.1,sin(gale*.37+rank.x*1.3));
      beatWing(at,lean,stroke(ph,pace*.8,.10));
      at.y-=.06*sin(ph)*pace;
      at=at*.62+vec3(rank.y*1.25,.25*sin(gale*.8+rank.x),-abs(rank.y)*1.05);
      vec3 out_=vec3(cos(a),0.,sin(a)),ahead=vec3(-sin(a),0.,cos(a));
      at=orbit.xyz+out_*(orbit.w+at.x)+vec3(0.,at.y+at.x*.22+3.*sin(a*2.),0.)+ahead*at.z;
      lean=out_*(lean.x-.22*lean.y)+vec3(0.,lean.y,0.)+ahead*lean.z;`}),places.length*9),m=new T.Matrix4()
  places.forEach((p,k)=>{for(let i=0;i<9;i++){m.elements.splice(0,6,...p,k*2.1+i*.7,Math.ceil(i/2)*(i%2?1:-1));mesh.setMatrixAt(k*9+i,m)}})
  mesh.name='High Road birds';mesh.frustumCulled=false
  return mesh
}

export function enrich(world){
  const {scene,ground,overland:f,mobile,clock,block}=world,field=fieldOf(world),r=random(60217),wood=crafted()
  const shade=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}),kind=(name,g,reach,solid=true)=>field.kind('Road '+name,{lods:[[[g,wood]]],reach,caster:solid?[g,shade]:null})
  const stones=[2,1,0].map(d=>[[fieldstone(131,d),world.stone]])
  const wall=field.kind('Road drystone',{lods:mobile?stones.slice(1):stones,at:mobile?[8]:[16,62],reach:mobile?115:210,caster:[fieldstone(131,0),shade]})
  const rail=kind('fence',fence(r),mobile?110:180),mile=kind('milestone',milestone(),mobile?80:130),sign=kind('signpost',signpost(r),mobile?110:170),load=kind('cart',cart(r),mobile?120:200)
  const tone=new T.Color(),free=(x,z,gap)=>f.way(x,z)>gap&&ground(x,z)>1.4&&!world.obstacles.some(b=>(b.x-x)**2+(b.z-z)**2<(b.r+.55)**2)
  const along=(points,i)=>{const p=points[i],q=points[Math.min(points.length-1,i+1)]??p,o=points[Math.max(0,i-1)],l=hypot(q.x-o.x,q.z-o.z)||1;return [p,(q.x-o.x)/l,(q.z-o.z)/l]}

  // Old field walls: two uneven faces, a cap of tilted slabs, gaps where they fell.
  function drystone(points,from,to,side){
    const solid=[]
    for(let i=from;i<to;i++){
      const [p,dx,dz]=along(points,i),fall=sin(i*.9+from)*.5+sin(i*.37+from*2)*.5,rows=fall>.62?1:fall>.25?2:3
      const d=side*(4.9+.25*sin(i*.21)),x=p.x-dz*d,z=p.z+dx*d
      if(!free(x,z,3.7))continue
      const yaw=atan2(-dz,dx),id=f.biome[f.cell(x,z)]
      for(let row=0;row<rows;row++)for(let k=0;k<2;k++){
        const t=(k+.5*(row%2)+(r()-.5)*.16)*.52-.26,u=x+dx*t+(r()-.5)*.08,v=z+dz*t+(r()-.5)*.08,cap=row===rows-1&&rows===3
        tone.set(id===11?0xa4b0ba:id===8||id===9?0x6f6266:id===1?0xa8957d:0x99948a).multiplyScalar(.72+r()*.42)
        field.add(wall,{x:u,y:ground(u,v)+.1+row*.235,z:v,size:cap?.2+r()*.05:.255+r()*.035,tall:cap?.17:.118,deep:cap?.25:.23+r()*.05,yaw:yaw+(r()-.5)*.12,lean:(r()-.5)*.1,roll:(r()-.5)*(cap?.3:.07),color:tone})
      }
      if(fall>.25&&r()<.6){const e=side*(.5+r()*.5),u=x-dz*e,v=z+dx*e;if(f.way(u,v)>3)field.add(wall,{x:u,y:ground(u,v)+.07,z:v,size:.25,tall:.13,deep:.2,yaw:r()*6,roll:.3,color:tone})}
      if(rows>1)solid.push([x,z])
    }
    for(const [x,z] of solid)block(x,z,.36,.85)
  }
  function fenced(points,from,to,side){
    for(let i=from;i<to;i++){
      if((i-from)%2.5>=1&&(i-from)%5!==0&&(i-from)%5!==2)continue
      const s=floor((i-from)/2.5)*2.5+from,[p,dx,dz]=along(points,floor(s)),d=side*4.7
      const x=p.x-dz*d,z=p.z+dx*d,X=x+dx*2.5,Z=z+dz*2.5
      if(!free(x,z,3.6)||f.way(X,Z)<3.6||r()<.13)continue
      field.add(rail,{x,y:ground(x,z),z,yaw:atan2(-dz,dx),roll:atan2(ground(X,Z)-ground(x,z),2.5)*.95,color:tone.setScalar(.8+r()*.35)})
      block(x,z,.12,1.1)
    }
  }
  tracks.forEach(({points,mode},n)=>{
    const m=points.length
    for(let i=26+n%3*7,k=0;i<m-34;i+=38+floor(r()*26),k++){
      const length=10+floor(r()*13),side=(k+n)%2?1:-1
      if((n+k)%3===1)fenced(points,i,i+length,side);else if(mode!=='sea'&&mode!=='rail'||k%2)drystone(points,i,i+length,side)
    }
    for(let i=20;i<m-18;i+=62){
      const [p,dx,dz]=along(points,i),d=(n%2?1:-1)*2.75,x=p.x-dz*d,z=p.z+dx*d
      if(!free(x,z,2.3))continue
      field.add(mile,{x,y:ground(x,z),z,yaw:atan2(dx,dz)+(r()-.5)*.3,roll:(r()-.5)*.16,color:tone.setScalar(.85+r()*.2)});block(x,z,.26,.8)
    }
  })
  for(const g of gates)for(let j=0;j<40;j++){
    const a=j*2.4+g.id,d=4.6+j*.12,x=g.x+cos(a)*d,z=g.z+sin(a)*d
    if(!free(x,z,2.5)||f.way(x,z)>4.2)continue
    field.add(sign,{x,y:ground(x,z),z,yaw:a});block(x,z,.14,2.8);break
  }
  // The carter rests beside the road out of Sunreach, and at three more bends.
  const lane=(a,b)=>tracks.find(t=>t.a===a&&t.b===b).points
  for(const [points,i,side] of [[lane(1,0),21,1],[lane(0,10),70,-1],[lane(8,6),66,1],[lane(10,13),50,-1]])for(let j=0;j<24;j++){
    const [p,dx,dz]=along(points,i+floor(j/2)*2),d=(j%2?-side:side)*5.3,x=p.x-dz*d,z=p.z+dx*d
    if(!free(x,z,4.6)||!free(x+1,z+1,4)||f.steep(x,z)>.3)continue
    const s=.7,yaw=atan2(-dz,dx)+(d>0?.35:PI+.35)
    field.add(load,{x,y:ground(x,z)-.05,z,yaw,lean:0,roll:0});block(x,z,1.15,1.2);break
  }
  scene.add(flock(clock,[[-215,27,-52,24],[-60,34,-10,38],[60,38,-20,46],[235,30,20,30],[-250,26,60,26],[110,34,90,34]],mobile))
  return (time,camera)=>world.arrive(time,camera)
}
