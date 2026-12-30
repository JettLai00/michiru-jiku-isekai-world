// Lake Aster: a bright morning on the pilgrims' road. This layer adds the
// worn kerb of the arrival path, the millers' fields, the reed beds and the
// ferry landing. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {random,clearing,roads,region} from '../route.js'
import {noise} from '../scenery/horizon.js'

export const look={exposure:.75,glow:.075,saturation:1.07,chroma:.94,cel:.84,shaft:[.05,.04,.026],gain:[1.025,1.0,.972]}
// The citadel stands at (-62,-215) and its water gate at (-40,-148). The
// bridge runs along z -205 with an open arch every 25 metres from x -2.5.
export const shots=[
  {seconds:7.5,fov:50,camera:[[1.6,39.2,79],[.2,40.4,71],[-2.4,42.4,60]],look:[[-14,33,20],[-26,27,-60],[-34,24,-120]]},
  {seconds:9,fov:50,rider:[[52,12,-66],[30,7,-90],[4,4.2,-114],[-26,5.2,-126],[-52,9,-126]],camera:{side:-3.4,up:1.1,back:4.6,swing:1.2},look:'rider'},
  {seconds:9,fov:54,rider:[[20.5,11.5,-226],[22.5,9.6,-210],[21,12.6,-182],[8,13.5,-134],[-3,17,-86]],camera:{side:1.8,up:.9,back:-5,swing:-3.4},look:'rider'},
  {seconds:9,fov:46,camera:[[36,40,46],[19,34,38],[-3,29,22]],look:[[8,17,16],[0,12,-10],[-22,14,-90]]}
]

const {sin,cos,PI,abs,min,max,hypot,floor,ceil,sqrt}=Math,tau=PI*2
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>min(1,max(0,x))
const dice=seed=>{const r=random(seed);return (a=0,b=1)=>a+(b-a)*r()}
const tone=(hex,k=1)=>new T.Color(hex).multiplyScalar(k)

// Collects coloured triangles for one static mesh.
function kit(){
  const pos=[],rgb=[],idx=[]
  const add=(p,c)=>(pos.push(p.x,p.y,p.z),rgb.push(c.r,c.g,c.b),pos.length/3-1)
  const face=(c,...points)=>{const k=points.map(p=>add(p,c));for(let i=2;i<k.length;i++)idx.push(k[0],k[i-1],k[i])}
  function tube(path,radius,sides,colour,caps=true){
    const base=pos.length/3,n=path.length
    let u=V(.13,.07,1)
    path.forEach((p,i)=>{
      const axis=(path[i+1]||p).clone().sub(path[i-1]||p).normalize()
      if(abs(axis.dot(u))>.97)u.set(axis.y,axis.z,axis.x)
      const v=axis.clone().cross(u).normalize();u=v.clone().cross(axis).normalize()
      const r=typeof radius==='function'?radius(i/(n-1)):radius,c=typeof colour==='function'?colour(i/(n-1)):colour
      for(let j=0;j<sides;j++){
        const a=tau*j/sides
        add(p.clone().addScaledVector(u,cos(a)*r).addScaledVector(v,sin(a)*r),c)
        if(i){const k=base+i*sides,m=(j+1)%sides;idx.push(k+j-sides,k+m,k+j,k+j-sides,k+m-sides,k+m)}
      }
    })
    if(caps)for(const [p,s,flip] of [[path[0],base,1],[path[n-1],base+(n-1)*sides,0]]){
      const c=(typeof colour==='function'?colour(flip?0:1):colour).clone().multiplyScalar(1.12),k=[]
      for(let j=0;j<sides;j++)k.push(add(V(pos[3*(s+j)],pos[3*(s+j)+1],pos[3*(s+j)+2]),c))
      for(let j=2;j<sides;j++)flip?idx.push(k[0],k[j],k[j-1]):idx.push(k[0],k[j-1],k[j])
    }
  }
  // An axis-aligned timber in the frame of `at`, a function (u,h,v) => point.
  function box(at,u,h,v,w,t,d,c){
    const q=(i,j,k)=>at(u+i*w/2,h+j*t/2,v+k*d/2),top=c.clone().multiplyScalar(1.1),low=c.clone().multiplyScalar(.62)
    face(top,q(-1,1,1),q(1,1,1),q(1,1,-1),q(-1,1,-1));face(low,q(-1,-1,-1),q(1,-1,-1),q(1,-1,1),q(-1,-1,1))
    face(c,q(-1,-1,1),q(1,-1,1),q(1,1,1),q(-1,1,1));face(c,q(1,-1,-1),q(-1,-1,-1),q(-1,1,-1),q(1,1,-1))
    face(c,q(1,-1,1),q(1,-1,-1),q(1,1,-1),q(1,1,1));face(c,q(-1,-1,-1),q(-1,-1,1),q(-1,1,1),q(-1,1,-1))
  }
  function grid(n,m,point,colour){
    const b=pos.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      add(point(i/n,j/m),colour(i/n,j/m))
      if(i&&j){const k=b+i*(m+1)+j;idx.push(k-m-2,k-1,k,k-m-2,k,k-m-1)}
    }
  }
  function done(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(idx);g.computeVertexNormals();return g
  }
  return {add,face,tube,box,grid,done,idx}
}

// Field stone: mottled, mossy where it faces the sky, dark where it is wet.
function stoneMaterial(tex,{moss=1,wet=0}={}){
  const m=new T.MeshLambertMaterial({color:0xffffff})
  m.onBeforeCompile=s=>{
    s.uniforms.speck={value:tex??null}
    s.vertexShader='varying vec3 sP,sN;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec4 sW=vec4(position,1.);vec3 sD=normal;
      #ifdef USE_INSTANCING
        sW=instanceMatrix*sW;sD=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2]))));
      #endif
      sP=sW.xyz;sN=sD;`)
    s.fragmentShader='varying vec3 sP,sN;uniform sampler2D speck;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {
        vec2 q=sP.xz+sP.y*vec2(.71,-.63);
        float a=texture2D(speck,q*.19).r,b=texture2D(speck,q*1.3).r,d=texture2D(speck,q*3.9).r;
        vec3 c=diffuseColor.rgb*(.55+.55*b+.35*d);
        c=mix(c,c*vec3(1.12,.95,.72),smoothstep(.5,.7,a));
        c=mix(c,vec3(.5,.5,.4)*(.5+d),smoothstep(.62,.7,b)*.35);
        c=mix(c,vec3(.075,.125,.026)*(.5+1.1*d),smoothstep(.35,.85,normalize(sN).y+.9*(a-.5))*smoothstep(.42,.6,a+.35*(b-.5))*${moss.toFixed(2)});
        ${wet?`float line=sP.y+.5*(a-.5);c=mix(c*vec3(.36,.4,.42),c,smoothstep(.12,.62,line));
        c=mix(vec3(.028,.045,.022)*(.6+b),c,smoothstep(-.35,.1,line));`:''}
        diffuseColor.rgb=c;
      }`)
  }
  m.customProgramCacheKey=()=>'aster-stone'+moss+wet
  return m
}
// Plants light as a soft mass and lean with the same breeze as the meadow.
function plantMaterial(clock,name,options,sway,height){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,...options})
  m.userData.bump=0
  m.onBeforeCompile=s=>{
    s.uniforms.time=clock
    s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {
        vec3 root=instanceMatrix[3].xyz;float up=max(0.,position.y)/${height.toFixed(2)};
        float breeze=sin(time*1.57-root.x*.38-root.z*.23)*.7+.3*sin(time*2.9+root.z*1.4+position.x*4.);
        vec3 push=vec3(breeze,0.,breeze*.36)*up*up*${sway.toFixed(3)};
        mat3 im=mat3(instanceMatrix);transformed+=push*im/dot(im[0],im[0]);
      }`)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  m.customProgramCacheKey=()=>'aster-'+name
  return m
}
const pose=new T.Object3D()
function scatter(root,name,geometry,material,items,shadow=true){
  if(!items.length)return null
  const mesh=new T.InstancedMesh(geometry,material,items.length)
  items.forEach(({p,s,r,c},i)=>{
    pose.position.copy(p);pose.rotation.set(r?.[0]??0,r?.[1]??0,r?.[2]??0,'YXZ')
    Array.isArray(s)?pose.scale.set(...s):pose.scale.setScalar(s)
    pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);mesh.setColorAt(i,c)
  })
  mesh.name=name;mesh.castShadow=shadow;mesh.receiveShadow=true
  mesh.computeBoundingSphere();root.add(mesh)
  return mesh
}
// A quarried block with knocked corners, one metre across.
function blockGeometry(mobile){
  const g=new T.BoxGeometry(1,1,1,2,mobile?1:2,mobile?1:2),p=g.attributes.position,q=V()
  for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i);const k=(q.x**4+q.y**4+q.z**4)**.25
    q.multiplyScalar(mix(1,.5/k,.72)).multiplyScalar(1+.17*(noise(q.x*3.1+q.y*2+9,q.z*3.3-q.y+5)-.5))
    p.setXYZ(i,q.x,q.y,q.z)
  }
  g.computeVertexNormals();return g
}
function cobbleGeometry(sides,rows,rough,seed){
  const g=new T.SphereGeometry(1,sides,rows),p=g.attributes.position,q=V()
  for(let i=0;i<p.count;i++){
    q.fromBufferAttribute(p,i)
    const k=1+rough*(noise(q.x*1.5+seed,q.z*1.5+q.y*1.2+seed)-.5)*2+rough*.5*(noise(q.x*4+seed,q.z*4-q.y*3+seed)-.5)
    // Flatten a few sides, the way a river stone wears.
    p.setXYZ(i,max(-.82,q.x*k),q.y*k*.72,min(.86,q.z*k))
  }
  g.computeVertexNormals();return g
}
// A spray of small leaves for low shrubs, painted once in neutral grey.
function leafSpray(){
  if(typeof document==='undefined')return null
  const el=document.createElement('canvas');el.width=el.height=256
  const g=el.getContext('2d'),r=dice(3307)
  g.lineCap='round'
  for(let i=0;i<150;i++){
    const t=i/150,a=r(0,tau),d=sqrt(r())*(104-t*16),x=128+cos(a)*d,y=134+sin(a)*d*.9,b=mix(70,235,t)*r(.8,1.08),w=r(5,8.5),h=r(11,19)
    g.save();g.translate(x,y);g.rotate(a+PI/2+r(-.8,.8));g.fillStyle=`rgb(${b|0},${b|0},${b*.92|0})`
    g.beginPath();g.moveTo(0,h);g.quadraticCurveTo(w*1.2,h*.2,0,-h);g.quadraticCurveTo(-w*1.2,h*.2,0,h);g.fill()
    g.strokeStyle='rgba(255,255,240,.32)';g.lineWidth=1.2;g.beginPath();g.moveTo(0,h);g.lineTo(0,-h*.8);g.stroke();g.restore()
  }
  const map=new T.CanvasTexture(el);map.anisotropy=4;return map
}
function shrubGeometry(cards){
  const pos=[],uv=[],nor=[],rgb=[],idx=[],r=dice(811)
  for(let i=0;i<cards;i++){
    // Cards lie on a dome and overlap, so the outline is leaves from any side.
    const h=1-(i+.5)/cards*1.05,a=i*2.39996,w=sqrt(max(0,1-h*h)),n=V(cos(a)*w,h,sin(a)*w).normalize()
    const c=V(n.x*.56,.16+n.y*.52,n.z*.56),tilt=n.clone().add(V(r(-.5,.5),r(.1,.7),r(-.5,.5))).normalize()
    const u=V(-tilt.z,0,tilt.x).normalize().applyAxisAngle(tilt,r(-.6,.6)),v=tilt.clone().cross(u),s=r(.5,.68),k=pos.length/3
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const p=c.clone().addScaledVector(u,x*s).addScaledVector(v,y*s)
      pos.push(p.x,p.y,p.z);uv.push(x*.5+.5,y*.5+.5);const l=n.clone().lerp(p.clone().sub(V(0,.1,0)).normalize(),.6).add(V(0,.35,0)).normalize();nor.push(l.x,l.y,l.z)
      const b=mix(.42,1.12,clamp(p.y*.85+.15));rgb.push(b,b,b)
    }
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  const g=new T.BufferGeometry()
  for(const [key,list,n] of [['position',pos,3],['normal',nor,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(list,n))
  g.setIndex(idx);return g
}
// Blades rise from one root and bow outward. `ears` adds seed heads.
function tuftGeometry({blades,height,width,spread,bow,low,high,ears=0,ear,segments=3,seed}){
  const pos=[],nor=[],rgb=[],idx=[],r=dice(seed),a0=tone(low),a1=tone(high),a2=ear&&tone(ear),c=new T.Color()
  const put=(p,n,col)=>(pos.push(p.x,p.y,p.z),nor.push(n.x,n.y,n.z),rgb.push(col.r,col.g,col.b),pos.length/3-1)
  for(let i=0;i<blades+ears;i++){
    const head=i>=blades,a=i*2.39996+r(-.3,.3),out=V(cos(a),0,sin(a)),side=V(-out.z,0,out.x),h=height*(head?r(.92,1.12):r(.62,1.05)),lean=(head?.35:1)*r(.4,1)*bow
    const at=t=>out.clone().multiplyScalar(spread*r.k+lean*t*t).setY(h*t*(1-.12*lean*t))
    r.k=.25+.75*((i*.618)%1)
    const n=out.clone().multiplyScalar(.45).setY(.9).normalize(),w=width*(head?.5:r(.7,1.2))
    let last
    for(let k=0;k<=segments;k++){
      const t=k/segments,p=at(t),q=w*(head?1:(1-t)**.7*(.55+.9*min(1,t*3)))
      c.copy(a0).lerp(a1,t).multiplyScalar(.5+.6*t)
      if(k===segments&&!head){const tip=put(p,n,c);idx.push(last,last+1,tip);break}
      const b=put(p.clone().addScaledVector(side,-q),n,c);put(p.clone().addScaledVector(side,q),n,c)
      if(k)idx.push(last,last+1,b,last+1,b+1,b);last=b
    }
    if(head){
      const p=at(1),fat=width*(ear?1:1)*2.1,long=height*.13
      for(const s of [side,out]){
        const k=put(p.clone().add(V(0,-long*.2,0)),n,a2),l=put(p.clone().addScaledVector(s,-fat).add(V(0,long*.35,0)),n,a2),m=put(p.clone().addScaledVector(s,fat).add(V(0,long*.35,0)),n,a2),t=put(p.clone().add(V(0,long*1.15,0)),n,a2.clone().multiplyScalar(1.15))
        idx.push(k,m,l,l,m,t)
      }
    }
  }
  const g=new T.BufferGeometry()
  for(const [key,list] of [['position',pos],['normal',nor],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(list,3))
  g.setIndex(idx);return g
}

// [centre x, centre z, half width, half depth, turn, share already harvested]
const fields=[[6.8,26.6,5.4,6.6,.12,0],[25,11.5,7,5.6,-.3,.55],[-31,37,7,5,.1,0],[66,9,6,7.5,.2,.3]]
const inField=(x,z,grow=0)=>fields.some(([u,v,w,d,a])=>{const p=x-u,q=z-v;return abs(p*cos(a)+q*sin(a))<w+grow&&abs(q*cos(a)-p*sin(a))<d+grow})

export function enrich(world){
  const {scene,clock,ground,trail,block,mobile,tex,trees=[],obstacles=[]}=world
  if(region!==0)return null
  const root=new T.Group();root.name='Lake Aster • art';scene.add(root)
  const existing=obstacles.slice()
  const free=(x,z,r)=>!existing.some(o=>hypot(o.x-x,o.z-z)<o.r+r)
  const seat=(x,z,up=0)=>V(x,ground(x,z)+up,z)
  const slope=(x,z)=>hypot(ground(x+.5,z)-ground(x-.5,z),ground(x,z+.5)-ground(x,z-.5))
  // Tilt that lays a flat stone on the hillside, in the frame of its turn.
  const lay=(x,z,a)=>{
    const gx=ground(x+.25,z)-ground(x-.25,z),gz=ground(x,z+.25)-ground(x,z-.25),k=2
    return [Math.atan((gx*sin(a)+gz*cos(a))*-k),a,Math.atan((gx*cos(a)-gz*sin(a))*k)]
  }
  const stones=[],pebbles=[],boulders=[]
  const greys=[0x9b9384,0x8a8577,0xaaa08c,0x7d7b74,0xa39378]

  // ---- Arrival path: a worn kerb with gaps, and a runnel on the uphill side.
  {
    const r=dice(9071),path=roads[0].points
    for(const side of [-1,1]){
      let s=0,next=0
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],step=a.distanceTo(b),dx=(b.x-a.x)/step,dz=(b.z-a.z)/step
        s+=step
        if(s<next||s<2.2||s>path.length*.5-7)continue
        const long=r(.42,.86),off=side*r(1.66,1.8);next=s+long*.96+r(.01,.07)
        const x=a.x-dz*off,z=a.z+dx*off
        // Carts have knocked some stones out, more of them further on.
        if(r()<.05+.2*noise(s*.3,side*4+9)||trail(x,z)<1.5||!free(x,z,.1))continue
        const turn=Math.atan2(-dz,dx)+r(-.09,.09),l=lay(x,z,turn)
        stones.push({p:seat(x,z,r(-.03,.06)),s:[long,r(.3,.42),r(.28,.4)],r:[l[0]+r(-.1,.1),turn,l[2]+r(-.05,.05)],c:tone(greys[floor(r()*5)],r(.72,1.06))})
      }
    }
  }
  const runnel=kit()
  {
    // Two rows of setts hold a thread of spring water beside the kerb.
    const r=dice(515),path=roads[0].points,rows=[]
    for(let i=8;i<path.length-14;i+=mobile?2:1){
      const a=path[i-1],b=path[i+1],l=a.distanceTo(b),x=path[i].x+(b.z-a.z)/l*2.2,z=path[i].z-(b.x-a.x)/l*2.2
      if(trail(x,z)>1.95&&free(x,z,.3))rows.push([x,z,(b.z-a.z)/l,-(b.x-a.x)/l]);else rows.push(null)
    }
    // The ends of each surviving stretch dip under the turf.
    rows.forEach((R,i)=>{if(R)R[4]=rows[i-1]&&rows[i+1]?0:-.17})
    const profile=[[-.3,-.12,.7],[-.27,.075,1],[-.15,.085,1.05],[-.11,.03,.45],[.11,.03,.4],[.15,.085,1],[.27,.07,.95],[.3,-.12,.7]]
    for(let i=1;i<rows.length;i++){
      const A=rows[i-1],B=rows[i];if(!A||!B)continue
      const shade=r(.7,1.05),at=(R,k)=>seat(R[0]+R[2]*profile[k][0],R[1]+R[3]*profile[k][0],profile[k][1]+R[4])
      for(let k=1;k<profile.length;k++){
        const wet=k===4,c=wet?tone(0x3e6f78,.8):tone(greys[(i*3+k)%5],shade*profile[k][2]*r(.85,1.1)*.92)
        runnel.face(c,at(A,k-1),at(A,k),at(B,k),at(B,k-1))
      }
    }
  }

  // ---- The millers' fields: ripe wheat in drills, stubble, stooks, dry walls.
  const wheat=[],stooks=[],soil=kit()
  {
    const r=dice(6203)
    for(const [u,v,w,d,a,cut] of fields){
      const at=(p,q)=>[u+p*cos(a)-q*sin(a),v+p*sin(a)+q*cos(a)]
      const open=(x,z,m=0)=>trail(x,z)>2.5+m&&clearing(x,z)>5.5+m&&free(x,z,.25+m*.3)&&!trees.some(t=>hypot(t[0]-x,t[1]-z)<1.6+m)
      const n=ceil(w*(mobile?1.6:3)),m=ceil(d*(mobile?1.6:3))
      soil.grid(n,m,(i,j)=>{
        const p=(i*2-1)*w*1.03,q=(j*2-1)*d*1.03,[x,z]=at(p,q),edge=min(w*1.03-abs(p),d*1.03-abs(q))
        const y=open(x,z,-.5)?mix(-.2,.055,clamp(edge*1.6-.3+.7*noise(x*.9,z*.9))):-.25
        return seat(x,z,y)
      },(i,j)=>{
        const [x,z]=at((i*2-1)*w,(j*2-1)*d);return tone((i<cut)?0xb39556:0x8c6f3a,.62+.5*noise(x*.8+4,z*2.1))
      })
      const row=mobile?.86:.52,gap=mobile?.62:.4
      for(let p=-w+.3;p<w-.2;p+=row)for(let q=-d+.3;q<d-.2;q+=gap){
        const [x,z]=at(p+r(-.07,.07),q+r(-.14,.14)),harvest=(p/w+1)/2<cut
        if(harvest||!open(x,z)||noise(x*.55+30,z*.55)<.16)continue
        const ripe=noise(x*.23+9,z*.23)
        wheat.push({p:seat(x,z,-.03),s:[r(.95,1.2)*(mobile?1.5:1),r(.82,1.1),r(.95,1.2)*(mobile?1.5:1)],r:[0,r(0,tau),0],c:tone(0xffffff,.8+.32*r()).lerp(tone(0xc8d070),.45*(1-ripe))})
      }
      if(cut)for(let k=0;k<9;k++){
        const p=mix(-w+1.2,-w+2*w*cut-1,(k%3)/2),q=mix(-d+1.3,d-1.3,floor(k/3)/2),[x,z]=at(p+r(-.3,.3),q+r(-.3,.3))
        if(!open(x,z,.3))continue
        stooks.push({p:seat(x,z,-.04),s:r(.9,1.12),r:[r(-.05,.05),r(0,tau),r(-.05,.05)],c:tone(0xffffff,r(.85,1.05))})
        if(trail(x,z)>1.2)block(x,z,.5)
      }
    }
    // Dry-stone walls step down the terraces. Each course breaks the joint below.
    const lines=[
      [[.9,33.5],[.6,28],[1.4,21.5],[5,18.6],[9.2,18.8]],[[17.2,8.5],[19.6,5],[25,4.4],[31,6.6]],[[-39,42.4],[-33,43.2],[-26.5,42.6]],[[-39.2,31.2],[-33,31],[-27,31.4]],
      [[58.5,17.5],[60,8],[61.5,1]],[[-44,-6],[-37,-9.5],[-31,-9]],[[8,-20],[13.5,-23],[19,-22.5]],[[-52,33],[-47,37.5],[-46,44]]]
    const course=mobile?.3:.2,rows=mobile?2:3
    for(const line of lines){
      const curve=new T.CatmullRomCurve3(line.map(([x,z])=>V(x,0,z))),length=curve.getLength()
      for(let k=0;k<rows;k++){
        for(let s=k%2*.25;s<length;){
          const long=r(.34,.66)*(mobile?1.9:1),p=curve.getPointAt(min(1,(s+long/2)/length)),g=curve.getTangentAt(min(1,(s+long/2)/length)),turn=Math.atan2(-g.z,g.x)
          s+=long*.95
          const fallen=noise(p.x*.42+3,p.z*.42),end=min(s,length-s)
          if(trail(p.x,p.z)<2.1||!free(p.x,p.z,.3)||clearing(p.x,p.z)<5.5||k*.16>fallen*1.1||end<k*.5)continue
          const l=lay(p.x,p.z,turn),top=k===rows-1
          stones.push({p:seat(p.x+r(-.04,.04),p.z+r(-.04,.04),.06+k*course),s:[long*(top?1.05:1),course*r(1.12,1.4),(top?.52:.46)*r(.85,1.1)],r:[r(-.05,.05),turn+r(-.08,.08),l[2]+r(-.05,.05)],c:tone(greys[floor(r()*5)],r(.72,1.1))})
          if(!k)block(p.x,p.z,.24,.75)
          if(!k&&r()<.12){const q=r(.5,.95)*(r()<.5?-1:1),x=p.x-g.z*q,z=p.z+g.x*q;if(trail(x,z)>1.9)stones.push({p:seat(x,z,.02),s:[r(.25,.45),r(.18,.28),r(.24,.36)],r:[r(-.3,.3),r(0,tau),r(-.3,.3)],c:tone(greys[floor(r()*5)],r(.75,1))})}
        }
      }
    }
  }

  // ---- Shrubs: heather, bracken and gorse gather in the hollows.
  const shrubs=[]
  {
    const r=dice(1187),want=mobile?180:620,tints=[0x7da043,0x6d9440,0x93a848,0xa9ad4a,0xbd7434,0xd08c45,0xa0789c,0xcfa643]
    for(let k=0;k<3000&&shrubs.length<want;k++){
      const cx=r(-108,108),cz=r(-62,100),n=noise(cx*.071+60,cz*.071+20)
      if(n<.45)continue
      // A thicket is one kind, tallest in the middle, with a few outliers.
      const kind=noise(cx*.045+7,cz*.045+80),wide=r(.8,3.4)*(.5+n),count=1+floor(wide*wide*.9)+floor(r()*2)
      for(let j=0;j<count;j++){
        const d=sqrt((j+.3*r())/count)*wide*1.15,a=j*2.39996+k,x=cx+cos(a)*d*1.3,z=cz+sin(a)*d,y=ground(x,z)
        if(y<.9||trail(x,z)<2.7||clearing(x,z)<6||abs(x)<8&&z>52||inField(x,z,.9)||!free(x,z,.5))continue
        const i=r()<.14?3:kind<.44?floor(r()*3):kind<.55?floor(r(2,4)):kind<.68?floor(r(4,6)):r()<.6?6:7,s=mix(1.25,.5,d/(wide*1.15+.4))*r(.75,1.15)
        shrubs.push({p:seat(x,z,-.12*s),s:[s*r(.95,1.35),s*r(.7,1.05),s*r(.95,1.35)],r:[0,r(0,tau),0],c:tone(tints[i],r(1.05,1.6))})
      }
    }
    // The citadel leaves the seats of its own shrubs, already in world space.
    const crag=scene.getObjectByName?.('Cloudcourt • island')
    for(const [x,y,z,s,c] of crag?.userData.shrubs??[])shrubs.push({p:V(x,y-s*.2,z),s:[s*1.35,s*1.25,s*1.35],r:[0,x*3.7,0],c:tone(c,1.25)})
  }

  // ---- Shore: shingle, larger wave-worn stones, reeds and water lilies.
  const reeds=[],lilies=[]
  {
    const r=dice(4409),wantP=mobile?480:1250,wantR=mobile?150:430
    for(let k=0;k<90000&&(pebbles.length<wantP||reeds.length<wantR);k++){
      const x=r(-92,92),z=r(-76,-6),y=ground(x,z)
      if(y<-1.1||y>1.15)continue
      const beach=noise(x*.083+12,z*.083+40),near=hypot(x+4,z+62)<17||hypot(x-37,z+30)<14
      if(pebbles.length<wantP&&y>-.32&&y<.95&&(beach>.48||near)&&r()<(near?1:.13)&&trail(x,z)>1.6){
        const s=.045+.2*r()**3.2+(r()<.03?.16:0)
        pebbles.push({p:V(x,y-s*.12,z),s:[s*r(.9,1.5),s*r(.6,.95),s*r(.9,1.35)],r:[r(-.3,.3),r(0,tau),r(-.3,.3)],c:tone([0x9b978c,0x7c8084,0xb3a48b,0x8b7566,0xc3bdaa][floor(r()*5)],r(.75,1.15))})
      }else if(reeds.length<wantR&&y<-.06&&y>-.72&&beach<.5&&noise(x*.21+5,z*.21)>.42&&hypot(x-2,z+70)>6){
        const s=r(.8,1.25);reeds.push({p:V(x,y-.05,z),s:[s,s*r(.85,1.2),s],r:[0,r(0,tau),0],c:tone(0xffffff,r(.75,1.1))})
      }else if(lilies.length<(mobile?60:150)&&y<-.6&&beach<.44&&noise(x*.17+50,z*.17)>.55)lilies.push({p:V(x,.02,z),s:r(.24,.5),r:[0,r(0,tau),0],c:tone(0xffffff,r(.8,1.15))})
    }
    for(let k=0,n=0;k<4000&&n<(mobile?12:22);k++){
      const x=r(-88,88),z=r(-74,-14),y=ground(x,z)
      if(y<-.7||y>.55||trail(x,z)<3||clearing(x,z)<7||hypot(x-1,z+70)<7)continue
      if(boulders.some(b=>hypot(b.p.x-x,b.p.z-z)<(k%3?9:1.6)))continue
      const s=r(.5,1.45);n++
      boulders.push({p:V(x,y+s*.06,z),s:[s*r(.9,1.4),s*r(.75,1.05),s*r(.9,1.2)],r:[r(-.15,.15),r(0,tau),r(-.15,.15)],c:tone(greys[n%5],r(.62,.85))})
      if(y>0)block(x,z,s*.8)
    }
  }

  // ---- Built things: the ferry landing and the campers' cold fire.
  // Small gear is a separate mesh, so a phone can drop it far from the shore.
  const props=kit(),gear=kit(),camp=kit(),boat=kit(),mooring=V()
  let heading=0
  const oak=[0x7b5b3d,0x6b4e35,0x8a6a48,0x5c4632],rope=tone(0xb79a63),iron=tone(0x34363d)
  {
    const r=dice(3131),ox=-1.5,oz=-60.5,dir=V(.2,0,-.98).normalize(),deck=.78
    const at=(u,h,v)=>V(ox+dir.x*v-dir.z*u,h,oz+dir.z*v+dir.x*u)
    let start=0;while(start<20&&ground(at(0,0,start).x,at(0,0,start).z)>deck-.12)start+=.25
    const end=start+(mobile?10.5:11)
    for(let v=start-.5;v<end;v+=.27){
      const w=r(1.75,2.02),c=tone(oak[floor(r()*4)],r(.95,1.35)),tilt=r(-.012,.012)
      props.box((u,h,q)=>at(u,h+u*tilt,q),r(-.06,.06),deck,v,w,.065,.235,c)
    }
    for(const u of [-.72,.72])props.box(at,u,deck-.12,(start+end)/2,.14,.17,end-start,tone(0x4c3929))
    for(let v=start+.6;v<=end;v+=2.55)for(const u of [-1,1]){
      const p=at(u*1.02,0,v),g=ground(p.x,p.z),tall=v>end-2||abs(v-start-3.15)<.1?r(.62,.8):r(.12,.24)
      props.tube([V(p.x,max(g,-3)-.3,p.z),V(p.x+u*.02,.1,p.z),V(p.x+u*.03,deck+tall,p.z)],t=>.115-.018*t,mobile?7:9,t=>tone(t<.6?0x33402c:0x7a6046,1))
      props.box((a,h,b)=>at(a,h,b),0,deck-.24,v,2.15,.13,.13,tone(0x4c3929))
      if(tall>.5){
        // Mooring line, wound on by hand.
        for(let k=0;k<4;k++)gear.tube(Array.from({length:mobile?9:13},(_,i,a)=>{const q=i/(mobile?8:12)*tau;return V(p.x+u*.03+cos(q)*.125,deck+.3+k*.045+.012*sin(q),p.z+sin(q)*.125)}),.024,5,rope,false)
      }
    }
    // Spare rope lies in flat coils on the boards.
    for(const [u,v,n] of [[-.55,end-1.4,3],[.5,start+4.3,4]])for(let k=0;k<n;k++)for(let j=0;j<2;j++){
      const p=at(u,deck+.055+j*.045,v),R=.3-k*.055
      gear.tube(Array.from({length:mobile?10:17},(_,i)=>{const a=i/(mobile?9:16)*tau;return V(p.x+cos(a)*R,p.y+.008*sin(a*3),p.z+sin(a)*R)}),.024,4,rope.clone().multiplyScalar(r(.82,1.05)),false)
    }
    // Wicker creels, a crate of apples and a storm lantern.
    for(const [u,v,s] of [[.52,end-2.1,1],[.6,end-2.75,.82],[-.6,start+2.2,.95]]){
      const p=at(u,deck+.03,v)
      for(let k=0;k<6;k++)gear.tube(Array.from({length:11},(_,i)=>{const a=i/10*tau;return V(p.x+cos(a)*s*(.2+.045*sin(k*.6)),p.y+(.04+k*.07)*s,p.z+sin(a)*s*(.2+.045*sin(k*.6)))}),.03*s,4,tone(k%2?0xa9834b:0x8a6536),false)
      gear.tube([V(p.x,p.y+.36*s,p.z),V(p.x,p.y+.41*s,p.z)],.17*s,10,tone(0x59402a))
    }
    const c0=at(-.5,deck+.23,end-2.9)
    for(let k=0;k<3;k++)gear.box((a,h,b)=>V(c0.x+a*.9-b*.4,c0.y+h,c0.z+a*.4+b*.9),0,-.13+k*.13,0,.62,.105,.44,tone(oak[k],1.25))
    for(let k=0;k<9;k++)gear.tube([V(c0.x+(k%3-1)*.16,c0.y+.16,c0.z+(floor(k/3)-1)*.11),V(c0.x+(k%3-1)*.16,c0.y+.24,c0.z+(floor(k/3)-1)*.11)],t=>t<.5?.07:.045,6,tone(k%4?0xc23a22:0xd8a22e))
    const l=at(1.05,deck,end-.15)
    gear.tube([l.clone().add(V(0,-.2,0)),l.clone().add(V(.02,1.9,0)),l.clone().add(V(-.12,2.12,.05)),l.clone().add(V(-.34,2.1,.1))],.035,6,iron)
    const g=l.clone().add(V(-.34,1.8,.1));gear.tube([g.clone().add(V(0,.3,0)),g.clone().add(V(0,.16,0)),g.clone().add(V(0,.12,0))],t=>.012+.09*t,8,iron)
    gear.tube([g.clone().add(V(0,.12,0)),g.clone().add(V(0,-.08,0))],.07,8,tone(0xffd27a,1.7));gear.tube([g.clone().add(V(0,-.08,0)),g.clone().add(V(0,-.13,0))],.1,8,iron)
    // Nets dry on a hazel frame above the shingle.
    const posts=[[3.4,-4.2],[4.6,-3.2],[-5.6,-1.4],[-7.5,1],[6,-2.4]].map(([u,v])=>[0,1,2].map(i=>seat(ox+u+i*1.45,oz+v+i*.32)))
      .find(row=>row.every(p=>p.y>.45&&trail(p.x,p.z)>1.4&&free(p.x,p.z,.1)))
    if(posts){
      for(const p of posts){gear.tube([p.clone().add(V(0,-.3,0)),p.clone().add(V(.03,1.62,.02))],t=>.05-.012*t,7,tone(0x6d5239));block(p.x,p.z,.1)}
      const rail=t=>posts[0].clone().lerp(posts[2],t).setY(mix(posts[0].y,posts[2].y,t)+1.55-.05*sin(PI*t))
      gear.tube(Array.from({length:7},(_,i)=>rail(i/6*1.08-.04)),.034,6,tone(0x7d6144))
      const n=mobile?11:19,m=mobile?5:9,net=(a,b)=>rail(a).add(V(.05*sin(a*17+b*3),-b*(1.02+.16*sin(a*11)),.1*b+.06*sin(a*14)*b))
      for(let i=0;i<=n;i++)gear.tube(Array.from({length:m+1},(_,j)=>net(clamp((i+(j%2?.35:-.35))/n),j/m)),.0075,3,tone(0x7f8a72),false)
      for(let j=0;j<=m;j++)gear.tube(Array.from({length:n+1},(_,i)=>net(i/n,j/m)),.0075,3,tone(0x6e7a66),false)
      for(let i=0;i<7;i++){const p=net((i+.5)/7,1);gear.tube([p.clone().add(V(0,.06,0)),p.clone().add(V(0,-.06,0))],.05,7,tone(i%2?0xc4532d:0xd9c08a))}
    }
    // A clinker skiff rides beside the landing. Its own mesh, because it bobs.
    mooring.copy(at(-1.85,0,end-2.7));heading=Math.atan2(dir.x,dir.z)
    const m=mobile?8:14,rows=mobile?4:6
    const rib=(i,j,s)=>{const q=i/m,t=j/rows,beam=.68*sin(PI*min(1,.2+.8*(1-q)**.8))**.6;return V(s*beam*sin((.12+.88*t)*PI/2)**.62+s*.012*(j%2),-.2+(.62+.3*(abs(q-.42)*1.7)**2)*t,-1.75+3.7*q+(q>.6?t*.35*(q-.6)*2:0))}
    for(const s of [-1,1])for(let i=0;i<m;i++)for(let j=0;j<rows;j++){
      const q=[rib(i,j,s),rib(i+1,j,s),rib(i+1,j+1,s),rib(i,j+1,s)],c=j===rows-1?tone(0x2f6f93):tone(oak[(j+1)%4],1.25+.1*(j%2))
      s>0?boat.face(c,...q.reverse()):boat.face(c,...q)
    }
    for(let i=0;i<m;i++)boat.face(tone(0x7a5a3c,.8),rib(i,1,1).setY(-.02),rib(i,1,-1).setY(-.02),rib(i+1,1,-1).setY(-.02),rib(i+1,1,1).setY(-.02))
    for(let j=0;j<rows;j++)boat.face(tone(0x6b4e35,1.2),rib(0,j,-1),rib(0,j,1),rib(0,j+1,1),rib(0,j+1,-1))
    const own=(u,h,v)=>V(u,h,v)
    for(const v of [-1.1,0,.95])boat.box(own,0,.26,v,1.18-.24*abs(v+.1),.05,.24,tone(0x9a7650))
    for(const s of [-1,1]){boat.tube([V(s*.18,.32,-1.55),V(s*.34,.36,1.5)],.026,6,tone(0xb08e5e));boat.box(own,s*.37,.36,1.75,.15,.025,.56,tone(0x2f6f93))}
  }
  {
    // A cold ring of stones, one seat and a quiver: someone watched the road.
    const cx=4.7,cz=61.7,y=ground(cx,cz),r=dice(88)
    if(free(cx,cz,.5)&&trail(cx,cz)>1.6){
      const at=(u,h,v)=>V(cx+u,ground(cx+u,cz+v)+h,cz+v)
      block(cx,cz,.5)
      for(let i=0;i<10;i++){const a=i/10*tau;stones.push({p:at(cos(a)*.52,.04,sin(a)*.52),s:[r(.24,.34),r(.18,.26),r(.2,.28)],r:[r(-.2,.2),-a+PI/2,r(-.2,.2)],c:tone(greys[i%5],r(.5,.8))})}
      camp.grid(10,3,(i,j)=>at(cos(i*tau)*j*.45,.05+.035*(1-j),sin(i*tau)*j*.45),(i,j)=>tone(0x5b5650,.45+.75*noise(i*9,j*4)))
      for(let i=0;i<6;i++){const a=i*1.1+.3;camp.tube([at(cos(a)*.42,.06,sin(a)*.42),at(-cos(a+.5)*.12,.16,-sin(a+.5)*.12)],t=>.042-.014*t,6,t=>tone(t<.3?0x5a4431:0x17140f))}
      const logA=at(-.75,.17,-1.25),logB=at(1.15,.19,-1.05)
      if([logA,logB].every(p=>trail(p.x,p.z)>1.5)){
        camp.tube(Array.from({length:7},(_,i)=>logA.clone().lerp(logB,i/6).add(V(0,.02*sin(i*2),.02*cos(i*3)))),t=>.2-.03*t,mobile?9:14,t=>tone(0x6a4d35,.8+.3*noise(t*9,3)))
        block((logA.x+logB.x)/2,(logA.z+logB.z)/2,.55,.5)
        // Quiver with four arrows, and a bow set against the log.
        const q=at(.95,0,-.72),tip=q.clone().add(V(.1,.62,-.3))
        camp.tube([q.clone().add(V(0,.02,0)),q.clone().lerp(tip,.5),tip],t=>.066+.014*t,9,t=>tone(t>.85||t<.1?0xb0793a:0x5d3420))
        for(let i=0;i<4;i++){const a=i*1.7,b=tip.clone().add(V(cos(a)*.03,0,sin(a)*.03)),e=b.clone().add(V(.045+cos(a)*.03,.25,-.12));camp.tube([b,e],.008,4,tone(0xc9a669),false);for(let k=0;k<3;k++){const f=k*tau/3;camp.face(tone(i%2?0xc43c28:0xe8dcc0),b.clone().lerp(e,.45),e.clone().add(V(cos(f)*.035,-.02,sin(f)*.035)),e)}}
        const bow=t=>at(.25+.62*t,.06+.72*sin(t*1.25),-.92-.16*sin(t*PI));camp.tube(Array.from({length:12},(_,i)=>bow(i/11)),t=>.014+.012*sin(t*PI),6,t=>tone(abs(t-.5)<.08?0x9c3524:0x6f4524))
        camp.tube([bow(0),bow(1)],.004,3,tone(0xe5dcc2),false)
        // A buttoned pack and a rolled blanket.
        const p=at(-.62,.2,-.72);camp.tube([p.clone().add(V(0,-.2,0)),p.clone().add(V(0,-.1,0)),p.clone().add(V(0,.12,0)),p.clone().add(V(0,.24,0))],t=>.17+.05*sin(t*PI),9,t=>tone(0x7a4b2b,.85+.3*t))
        camp.tube([p.clone().add(V(-.27,.3,0)),p.clone().add(V(.27,.31,.02))],.085,9,tone(0x2f5672));for(const s of [-.14,.14])camp.tube(Array.from({length:9},(_,i)=>{const a=i/8*tau;return p.clone().add(V(s,.305+cos(a)*.092,sin(a)*.092))}),.012,4,tone(0xd29a4c),false)
      }
    }
  }

  const shuffle=(list,seed)=>{const r=dice(seed);for(let i=list.length-1;i>0;i--){const j=floor(r()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
  shuffle(wheat,17);shuffle(reeds,29)
  // ---- Commit. Phones share the same shapes with fewer, broader pieces.
  const add=(name,g,m,shadow=true)=>{const o=new T.Mesh(g,m);o.name=name;o.castShadow=shadow;o.receiveShadow=true;root.add(o);return o}
  const timber=()=>{
    const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    m.onBeforeCompile=s=>{
      s.uniforms.speck={value:tex??null}
      s.vertexShader='varying vec3 wP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwP=position;')
      s.fragmentShader='varying vec3 wP;uniform sampler2D speck;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        diffuseColor.rgb*=.62+.5*texture2D(speck,vec2(wP.x*.35+wP.y*1.7,wP.z*2.6)).r+.34*texture2D(speck,wP.xz*2.1+wP.y).r;`)
    }
    m.customProgramCacheKey=()=>'aster-timber';return m
  }
  const wood=timber()
  scatter(root,'Aster • kerbs and dry walls',blockGeometry(mobile),stoneMaterial(tex),stones)
  const shingle=scatter(root,'Aster • shingle',cobbleGeometry(mobile?5:6,mobile?3:4,.16,3),stoneMaterial(tex,{moss:0,wet:1}),pebbles,false)
  scatter(root,'Aster • shore stones',cobbleGeometry(mobile?10:20,mobile?6:12,.34,21),stoneMaterial(tex,{wet:1}),boulders)
  add('Aster • spring runnel',runnel.done(),wood,false)
  add('Aster • stubble and tilth',soil.done(),wood,false)
  const golden=plantMaterial(clock,'wheat',{},.16,1)
  const crop=scatter(root,'Aster • ripe wheat',tuftGeometry({blades:2,ears:mobile?3:5,height:.98,width:.013,spread:.2,bow:.24,low:0x7a6a2a,high:0xe0b34c,ear:0xf0be55,segments:1,seed:71}),golden,wheat,false)
  scatter(root,'Aster • stooks',tuftGeometry({blades:mobile?7:26,ears:mobile?10:28,height:1.12,width:.026,spread:.3,bow:.2,low:0x94742f,high:0xd8ab4a,ear:0xe9b955,segments:2,seed:19}),golden,stooks)
  const rushes=scatter(root,'Aster • reeds',tuftGeometry({blades:mobile?7:11,ears:mobile?2:3,height:1.75,width:.022,spread:.24,bow:.62,low:0x3c5a24,high:0xa9ad4c,ear:0x5f3a1f,segments:2,seed:5}),plantMaterial(clock,'reeds',{},.2,1.75),reeds,false)
  const map=leafSpray(),leafy=plantMaterial(clock,'shrubs',{...(map?{map}:{}),alphaTest:.4},.05,1)
  scatter(root,'Aster • heather and bracken',shrubGeometry(mobile?7:14),leafy,shrubs)
  let pads
  {
    // Pads sit on the same swell as the lake surface.
    const pad=kit(),n=mobile?8:12,green=tone(0x5c8a35)
    for(let i=1;i<n;i++){const a=(i-.4)/n*tau,b=(i+.6)/n*tau;pad.face(green.clone().multiplyScalar(i%2?1:.88),V(0,-.01,0),V(cos(b),.03,sin(b)),V(cos(a),.03,sin(a)))}
    for(let i=0;i<(mobile?6:10);i++){const a=i*2.4,k=i<5?1:.6;pad.face(tone(i<5?0xf6dfe4:0xfff6ee),V(.34,.05,.2),V(.34+cos(a-.3)*.2*k,.16,.2+sin(a-.3)*.2*k),V(.34+cos(a)*.34*k,.2+.12*(1-k),.2+sin(a)*.34*k),V(.34+cos(a+.3)*.2*k,.16,.2+sin(a+.3)*.2*k))}
    const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});m.userData.bump=0
    m.onBeforeCompile=s=>{s.uniforms.time=clock;s.vertexShader='uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec2 w=(instanceMatrix*vec4(position,1.)).xz;transformed.y+=(.02+.053*sin(dot(w,vec2(.21,.46))-time*1.23)+.027*sin(dot(w,vec2(-.51,.28))-time*.91))/length(instanceMatrix[1].xyz);}`)}
    m.customProgramCacheKey=()=>'aster-lilies'
    pads=scatter(root,'Aster • water lilies',pad.done(),m,lilies,false)
  }
  add('Aster • ferry landing',props.done(),wood)
  add('Aster • watch camp',camp.done(),wood)
  const tackle=add('Aster • nets, creels and lantern',gear.done(),wood)
  const skiff=add('Aster • skiff',boat.done(),wood);skiff.position.copy(mooring);skiff.rotation.order='YXZ'
  // Far fields need fewer tufts, because the tilth beneath carries the colour.
  const crops=wheat.length,stems=reeds.length
  return (time,camera)=>{
    const {x,z}=camera.position,up=camera.position.y
    let field=Infinity;for(const f of fields)field=min(field,hypot(f[0]-x,f[1]-z,(up-20)*.7))
    const far=mobile?min(1,13/max(13,field-8)):min(1,55/max(55,field))
    if(crop)crop.count=ceil(crops*max(.16,far))
    // Distance to the north shore, which runs from (-60,-40) to (60,-40).
    const shore=hypot(max(0,abs(x)-60),min(abs(z+45),abs(z+65)),up*.5),near=mobile?62:95
    if(rushes)rushes.count=ceil(stems*max(.35,min(1,near/max(near,shore))))
    if(shingle)shingle.visible=shore<near
    if(pads)pads.visible=shore<near*1.3
    tackle.visible=!mobile||hypot(x+1,z+70,up*.5)<75
    skiff.position.y=-.09+.045*sin(time*1.1)
    skiff.rotation.set(.02*sin(time*.9+1),heading,.035*sin(time*1.25))
  }
}
