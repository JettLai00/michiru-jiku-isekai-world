// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {random,roads} from '../route.js'
import {barkMatter,batch,loft} from '../scenery/worldtree.js'

export const look={exposure:.8,glow:.075,saturation:1,chroma:.86,cel:.8,lift:[.004,.006,.012]}

const {sin,cos,PI,abs,min,max,hypot,sqrt,floor,round}=Math,tau=PI*2
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const smooth=T.MathUtils.smoothstep
const dice=seed=>{const roll=random(seed);return (a=0,b=1)=>a+(b-a)*roll()}
export const shots=[
  // Up from the arrival path at Starfall Bluff, over the brow, to the whole valley.
  {seconds:8,fov:50,camera:[[-1.6,34.6,75.4],[-1,35.4,69],[.6,34.6,58],[1.4,33,45]],look:[[-8,33.4,60],[-17,31,8],[-30,40,-190]]},
  // Beside Michiru as she crosses Mirror Sound, with the World Tree behind her.
  {seconds:11,fov:44,rider:[[-94,18,-100],[-64,21,-112],[-20,24,-116],[26,29,-104],[52,34,-84]],camera:{side:7.4,up:-1.1,back:-3.2,swing:-1.6},look:'rider'},
  // Beneath the boughs, circling the trunk with the hanging gardens overhead.
  {seconds:13,fov:62,rider:[[27,21,-172],[8,23,-158],[-30,25,-151],[-68,26,-160],[-90,28,-186],[-94,30,-220]],camera:{side:-4.3,up:-1.7,back:-2,swing:-1.4},look:'rider'},
  // Low over the lily pools as the mist gathers.
  {seconds:9,fov:48,camera:[[26,4.6,16],[16,2.6,4],[4,3.2,-6],[-8,7.5,-18]],look:[[4,1.6,-10],[-6,4,-40],[-30,34,-200]]}
]

// ---------------------------------------------------------------- night light
function dusk({scene,pigments}){
  // Moonlight is nearly neutral. Colour belongs to the aurora and to whatever
  // is growing, so the hills no longer read as painted blue.
  scene.fog?.color.set(0x283264)
  scene.traverse(o=>{
    if(o.isHemisphereLight){o.color.set(0x86a2d6);o.groundColor.set(0x4c5688);o.intensity=1.16}
  })
  pigments?.shadowDye.value.set(0x5a5fae)
  // Close blades follow the turf below them.
  scene.getObjectByName('Windward grass • close blades')?.userData.blades.color.setRGB(1.36,1.14,.7)
  scene.traverse(o=>{
    const m=o.material
    if(m?.isMeshLambertMaterial&&m.alphaTest>.2&&m.emissive.getHex()===0x052231){m.color.setRGB(1,.97,.74);m.emissive.setHex(0x04140f)}
  })
}
// A moon with seas, craters and a soft terminator, laid over the plain disc.
function moon({scene,tex}){
  const to=V(.355,.256,-1).normalize(),side=V(0,1,0).cross(to).normalize().negate(),up=side.clone().cross(to),R=.72,pos=[]
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])pos.push(...to.clone().multiplyScalar(10).addScaledVector(side,x*R).addScaledVector(up,y*R).toArray())
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute([-1,-1,1,-1,1,1,-1,1],2));g.setIndex([0,1,2,0,2,3])
  const m=new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{tex:{value:tex??null}},
    vertexShader:'varying vec2 q;void main(){q=uv*1.07;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader:`varying vec2 q;uniform sampler2D tex;
    float hole(vec2 c,float r,inout float ray){
      vec2 d=q-c;d*=1./max(.45,sqrt(max(.05,1.-dot(c,c)*.8)));float l=length(d)/r;
      ray+=exp(-l*.55)*step(1.,l)*smoothstep(.45,.8,texture2D(tex,vec2(atan(d.y,d.x)*.9,.31+c.x)).r)*.5;
      return smoothstep(1.25,1.,l)*(smoothstep(.72,1.,l)*.34-.2*(1.-smoothstep(.5,.95,l)))*(.6+.8*step(0.,d.y*.6-d.x*.8));
    }
    void main(){
      float r=length(q),edge=fwidth(r)*1.5;if(r>1.+edge)discard;
      vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));vec2 s=q/(1.+n.z)*1.35;
      float broad=texture2D(tex,s*.021+vec2(.61,.27)).r,mid=texture2D(tex,s*.075+.2).r,fine=texture2D(tex,s*.31).r;
      float seas=0.;
      seas+=smoothstep(.42,.12,length((q-vec2(-.33,.30))*vec2(1.,1.15))+.35*(mid-.5));
      seas+=smoothstep(.30,.08,length(q-vec2(.18,.36))+.32*(mid-.5));
      seas+=smoothstep(.33,.1,length((q-vec2(.42,.05))*vec2(1.2,.9))+.35*(mid-.5));
      seas+=.8*smoothstep(.46,.14,length((q-vec2(-.55,-.12))*vec2(1.2,.8))+.4*(mid-.5));
      seas=clamp(seas,0.,1.);
      float ray=0.,rim=hole(vec2(-.12,-.62),.075,ray)+hole(vec2(-.36,.06),.05,ray)+hole(vec2(.34,-.38),.062,ray)+hole(vec2(.62,-.24),.05,ray)
        +hole(vec2(.05,-.34),.043,ray)+hole(vec2(-.5,-.5),.056,ray)+hole(vec2(.52,.5),.045,ray)+hole(vec2(.2,-.74),.05,ray)+hole(vec2(-.05,.72),.04,ray);
      float bright=mix(.86,.36,seas*.85)*(.72+.34*broad+.3*(fine-.5))+rim*.8+min(ray,.5)*.24;
      float day=smoothstep(-.12,.72,dot(n,normalize(vec3(-.46,.34,.68))));
      vec3 c=mix(vec3(.055,.075,.16),mix(vec3(.84,.90,1.),vec3(1.05,1.,.90),bright)*bright*1.3,day);
      // A little night air gathers at the limb.
      c+=vec3(.10,.17,.30)*pow(r,6.)*.55;
      gl_FragColor=vec4(c,1.-smoothstep(1.-edge,1.,r));
      #include <colorspace_fragment>
    }`})
  const o=new T.Mesh(g,m);o.name='Veil • moon';o.frustumCulled=false;o.renderOrder=101;scene.add(o)
}

// ------------------------------------------------------------------ air
// Mist finds the hollows: wherever the land lies lower than its surroundings,
// a sheet gathers just above the lowest ground and thins out at the bank.
function mist({scene,ground,clock,tex,mobile}){
  const step=mobile?5:3.4,pos=[],alpha=[],idx=[],ids=new Map()
  const rim=(x,z)=>{
    let s=0,low=99
    for(let i=0;i<8;i++)for(const r of [7,14]){const h=max(0,ground(x+r*sin(i*PI/4+r),z+r*cos(i*PI/4+r)));s+=h;low=min(low,h)}
    return min(s/16+.4,low+1.7)
  }
  const at=(i,j)=>{
    const key=i*4096+j;if(ids.has(key))return ids.get(key)
    const x=i*step-116,z=j*step-80,g=ground(x,z),wet=g<.2
    const y=rim(x,z)
    const inside=smooth(112-abs(x),0,16)*smooth(z,-80,-58)
    const a=smooth(y-g,.1,wet?1.6:2)*inside*(1-smooth(y,24,30))
    pos.push(x,y,z);alpha.push(a);ids.set(key,alpha.length-1);return alpha.length-1
  }
  const n=Math.ceil(232/step),m=Math.ceil(146/step)
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const q=[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)]
    if(q.some(k=>alpha[k]>.01))idx.push(q[0],q[1],q[2],q[0],q[2],q[3])
  }
  // A second bank lies on the water around the roots of the World Tree.
  const spokes=mobile?28:44,from=alpha.length
  for(let k=0;k<=5;k++)for(let i=0;i<=spokes;i++){
    const a=i/spokes*tau,r=[44,56,70,88,112,146][k]
    pos.push(-32+cos(a)*r,[3.2,3,2.4,1.9,1.5,1.2][k],-212+sin(a)*r*.86);alpha.push([0,.85,.9,.6,.3,0][k])
    if(k&&i){const c=from+k*(spokes+1)+i,b=c-spokes-1;idx.push(b-1,c-1,c,b-1,c,b)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('cover',new T.Float32BufferAttribute(alpha,1));g.setIndex(idx)
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:clock,tex:{value:tex??null}},
    vertexShader:'attribute float cover;varying float k;varying vec3 p;void main(){k=cover;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:`varying float k;varying vec3 p;uniform float time;uniform sampler2D tex;
    void main(){
      vec2 q=p.xz;float a=texture2D(tex,q*.0052+vec2(.0016,.0009)*time).r,b=texture2D(tex,q*.021+a*.05-vec2(.0024,.001)*time).r;
      float body=smoothstep(.3,.74,a*.62+b*.38);
      vec3 eye=cameraPosition-p;float d=length(eye),slant=abs(eye.y)/d;
      // From within, the sheet must never read as a plane cutting the view.
      float show=k*body*smoothstep(2.,13.,d)*mix(.35,1.,smoothstep(.015,.16,slant))*.66;
      vec3 c=mix(vec3(.055,.105,.185),vec3(.115,.235,.285),b)+vec3(.0,.05,.05)*smoothstep(4.,0.,p.y);
      gl_FragColor=vec4(c,show);
      #include <colorspace_fragment>
    }`})
  const o=new T.Mesh(g,mat);o.name='Veil • hollow mist';o.renderOrder=3;scene.add(o)
}
// Spores wrap around the eye, so a few hundred fill the whole valley.
function spores({scene,clock,mobile}){
  const r=dice(6121),n=mobile?150:420,box=46,pos=[],seed=[]
  for(let i=0;i<n;i++){pos.push(r(0,box),r(0,22),r(0,box));seed.push(r(),r(.5,1.5))}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('seed',new T.Float32BufferAttribute(seed,2))
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:clock},
    vertexShader:`attribute vec2 seed;uniform float time;varying float k;varying vec3 hue;varying float puff;
    void main(){
      float a=seed.x*6.283;vec3 box=vec3(${box}.,22.,${box}.);
      vec3 p=position+vec3(time*.34,time*(.10+.10*seed.x),time*.12)+vec3(sin(time*.31+a),.6*sin(time*.47+a*2.),cos(time*.27+a*3.))*.9;
      p=mod(p-cameraPosition,box)-box*.5;float d=length(p);p+=cameraPosition;
      k=smoothstep(1.6,5.,d)*(1.-smoothstep(15.,22.,d))*(.55+.45*sin(time*(.6+seed.x)+a*5.));
      hue=mix(vec3(.18,.82,.74),vec3(.72,.42,.95),step(.68,seed.x));puff=step(.6,fract(seed.x*7.3));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      gl_PointSize=clamp(projectionMatrix[1][1]*(${mobile?'34.':'44.'}+30.*puff)*seed.y/d,1.5,30.);
    }`,
    fragmentShader:`varying float k;varying vec3 hue;varying float puff;
    void main(){
      vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;
      // Every third spore carries a crown of hairs, like thistledown.
      float a=atan(q.y,q.x),hair=pow(abs(cos(a*5.5)),14.)*(1.-r)*smoothstep(.1,.3,r);
      float v=mix(exp(-r*r*7.),exp(-r*r*46.)+hair*.55,puff);
      gl_FragColor=vec4(hue*v*k*.62,1.);
      #include <colorspace_fragment>
    }`})
  const o=new T.Points(g,m);o.name='Veil • drifting spores';o.frustumCulled=false;scene.add(o)
}

// ---------------------------------------------------------------- growth
// Collects one plant as triangles with a tint and a light amount per corner.
function plant(){
  const pos=[],col=[],lit=[],idx=[]
  const add=(p,c,l=0)=>{pos.push(p.x,p.y,p.z);col.push(c.r,c.g,c.b);lit.push(l);return lit.length-1}
  return {add,idx,quad:(a,b,c,d)=>idx.push(a,b,c,a,c,d),done(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('lit',new T.Float32BufferAttribute(lit,1))
    g.setIndex(idx);g.computeVertexNormals();return g
  }}
}
const C=(h,k=1)=>new T.Color(h).multiplyScalar(k)
// One Lambert for every small plant. `move` bends it, `lit` is its own light.
function leafy(clock,key,move,{hue='vec3(.12,.9,.82)',power=1,side=T.DoubleSide}={}){
  const m=new T.MeshLambertMaterial({vertexColors:true,side});m.userData.bump=.25
  m.onBeforeCompile=s=>{
    s.uniforms.time=clock
    s.vertexShader='attribute float lit;varying float vLit;varying vec3 vRoot;uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vLit=lit;vec3 root=instanceMatrix[3].xyz;vRoot=root;float phase=root.x*1.7+root.z*2.3;${move}`)
    s.fragmentShader='varying float vLit;varying vec3 vRoot;uniform float time;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=mix(${hue},diffuseColor.rgb*1.6,.35)*vLit*(.8+.2*sin(time*.9+vRoot.x*2.+vRoot.z))*${power.toFixed(2)};`)
  }
  m.customProgramCacheKey=()=>'veil-'+key
  return m
}
function sow(scene,name,geometry,material,list,shadow=false){
  if(!list.length)return
  const o=new T.InstancedMesh(geometry,material,list.length),d=new T.Object3D()
  list.forEach(([x,y,z,s,yaw,tint,tilt=0,h=1],i)=>{
    d.position.set(x,y,z);d.rotation.set(tilt,yaw,tilt*.6,'YXZ');d.scale.set(s,s*h,s);d.updateMatrix();o.setMatrixAt(i,d.matrix)
    o.setColorAt(i,tint??C(0xffffff))
  })
  o.name=name;o.castShadow=shadow;o.receiveShadow=true;o.computeBoundingSphere();scene.add(o)
  return o
}

function lantern(small){
  // A bell mushroom: buried foot, ring, domed cap, and gills that hold the light.
  const p=plant(),n=small?12:22
  const ring=(r,y,c,l,wave=0)=>Array.from({length:n+1},(_,i)=>{const a=i/n*tau,w=1+wave*sin(a*5+1);return p.add(V(sin(a)*r*w,y-wave*.5*r*(1+sin(a*5+1)),cos(a)*r*w),c,l)})
  const skin=rows=>{let last;for(const row of rows){const now=ring(...row);if(last)for(let i=0;i<n;i++)p.quad(last[i],last[i+1],now[i+1],now[i]);last=now}}
  const pale=C(0xb9b3cc),ink=C(0x5b4f74)
  skin([[.11,-.12,ink,0],[.082,.06,pale,0],[.058,.36,pale,.02],[.064,.62,pale,.10],[.085,.74,pale,.34]])
  if(!small)skin([[.062,.55,pale,.05],[.115,.5,C(0xd9d0ea),.12],[.12,.485,pale,.1],[.066,.52,pale,.05]])
  // Gills from stem to lip, alternately deep and shallow.
  const gills=small?0:44
  skin([[.08,.735,C(0x8fa8b8),.42],[.24,.70,C(0xa0d0cc),.62],[.375,.60,C(0xb0e0d8),.5]])
  for(let i=0;i<gills;i++){
    const a=i/gills*tau,s=sin(a),c=cos(a),t=C(0xc8f0e6)
    const q=[p.add(V(s*.085,.74,c*.085),t,.35),p.add(V(s*.085,.70,c*.085),t,.7),p.add(V(s*.37,.585,c*.37),t,.7),p.add(V(s*.37,.62,c*.37),t,.3)]
    p.quad(q[0],q[1],q[2],q[3])
  }
  const cap=C(0xffffff,.62)
  skin([[.375,.60,cap,.8],[.398,.615,cap,.7],[.392,.66,cap,.24],[.34,.76,cap,.09],[.24,.86,cap,.05],[.12,.925,cap,0],[.001,.945,cap,0]].map((r,i)=>i<3?[...r,.03]:r))
  // Raised scales on the shoulder, each a low pyramid.
  const roll=dice(77)
  for(let i=0;i<(small?7:19);i++){
    const a=i*2.4,u=.22+.62*sqrt((i+.5)/(small?7:19)),f=x=>.945-.95*x*x-1.1*x**4*2.2,s=roll(.012,.03)
    const at=(da,dr,h)=>{const r=.385*u+dr;return V(sin(a+da/r)*r,f(r)+h,cos(a+da/r)*r)}
    const t=p.add(at(0,0,.014),C(0xfff2ea),.32),e=[0,1,2,3,4].map(k=>p.add(at(sin(k*tau/5)*s,cos(k*tau/5)*s,-.006),C(0xffe6f0),.18))
    for(let k=0;k<5;k++)p.idx.push(t,e[k],e[(k+1)%5])
  }
  return p.done()
}
function fern(small){
  const p=plant(),r=dice(18),fronds=small?6:9,joints=small?9:14
  for(let f=0;f<fronds;f++){
    const a=f*2.4+r(-.2,.2),out=V(sin(a),0,cos(a)),side=V(out.z,0,-out.x),len=r(.7,1.05),rise=r(.7,1.15)
    const spine=t=>out.clone().multiplyScalar(len*t).add(V(0,rise*(t-.86*t*t*t)*.72,0))
    for(let j=1;j<=joints;j++){
      const t=j/joints,q=spine(t),w=len*.27*sin(PI*min(1,t*.93+.07))**.8,tone=C(0x2a6650).lerp(C(0x8fd0a4),t*.7+r(-.1,.2))
      for(const s of [-1,1]){
        const tip=q.clone().addScaledVector(side,s*w).addScaledVector(out,w*.34).add(V(0,-w*.22,0))
        p.idx.push(p.add(spine(t-.55/joints),tone.clone().multiplyScalar(.6),.05),p.add(tip,tone,.16),p.add(q,tone,.09))
      }
    }
  }
  return p.done()
}
function pad(small){
  const p=plant(),n=small?11:18,c=p.add(V(0,.012,0),C(0x4f9c86),0)
  const rows=[[.55,.004],[.94,.012],[1,.075]].map(([r,y],k)=>Array.from({length:n+1},(_,i)=>{const a=.16+i/n*(tau-.32);return p.add(V(sin(a)*r,y,cos(a)*r),k===2?C(0x7a4a86):C(k?0x2f7468:0x3f8a78,i%2?.86:1.08),k===2?.12:0)}))
  for(let i=0;i<n;i++){p.idx.push(c,rows[0][i],rows[0][i+1]);p.quad(rows[0][i],rows[1][i],rows[1][i+1],rows[0][i+1]);p.quad(rows[1][i],rows[2][i],rows[2][i+1],rows[1][i+1])}
  return p.done()
}
function lotus(small){
  const p=plant()
  const tiers=small?[[8,.42,.35],[6,.3,.8]]:[[10,.46,.22],[9,.38,.6],[7,.26,1.05]]
  tiers.forEach(([n,len,lift],k)=>{for(let i=0;i<n;i++){
    const a=i/n*tau+k*.4,out=V(sin(a)*cos(lift),sin(lift),cos(a)*cos(lift)),side=V(cos(a),0,-sin(a)).multiplyScalar(len*.27)
    const base=p.add(V(0,.03,0),C(0xffd9a8),.75),mid=out.clone().multiplyScalar(len*.55).add(V(0,-.02,0)),tip=p.add(out.clone().multiplyScalar(len).add(V(0,.03,0)),C(0xffe9ff),.5)
    const l=p.add(mid.clone().add(side).add(V(0,.03,0)),C(0xe8a8f0),.2),r=p.add(mid.clone().sub(side).add(V(0,.03,0)),C(0xe8a8f0),.2)
    p.quad(base,l,tip,r)
  }})
  return p.done()
}
function reed(small){
  const p=plant(),r=dice(52),blades=small?6:11
  for(let i=0;i<blades;i++){
    const a=i*2.4,out=V(sin(a),0,cos(a)),side=V(out.z,0,-out.x),o=out.clone().multiplyScalar(r(.02,.2)),h=r(.75,1.35),lean=r(.1,.42)
    let last
    for(let j=0;j<=3;j++){
      const t=j/3,q=o.clone().addScaledVector(out,lean*t*t).add(V(0,h*t-.12,0)),w=.018*(1-t*.9)
      const tone=C(0x17382f).lerp(C(0x7fa57c),t),now=[p.add(q.clone().addScaledVector(side,-w),tone,t*.02),p.add(q.clone().addScaledVector(side,w),tone,t*.02)]
      if(last)p.quad(last[0],last[1],now[1],now[0]);last=now
    }
  }
  // Two flowering stems hold beads of blue light above the leaves.
  for(let i=0;i<2;i++){
    const a=i*2.6+1,x=sin(a)*.1,z=cos(a)*.1,h=1.32+i*.24,n=5
    const ring=(y,w,c,l)=>Array.from({length:n},(_,k)=>p.add(V(x*(1+y*.6)+sin(k*tau/n)*w,y,z*(1+y*.6)+cos(k*tau/n)*w),c,l))
    const rows=[ring(-.1,.011,C(0x2d5444),0),ring(h-.26,.008,C(0x5f8a6a),0),ring(h-.24,.026,C(0x8fd8e8),.6),ring(h-.06,.024,C(0xb8f2ff),.9),ring(h+.02,.003,C(0xb8f2ff),.6)]
    for(let j=1;j<rows.length;j++)for(let k=0;k<n;k++)p.quad(rows[j-1][k],rows[j-1][(k+1)%n],rows[j][(k+1)%n],rows[j][k])
  }
  return p.done()
}

// Roots of the World Tree surface along the paths. Two feet stand clear of the
// trail and the boughs between them cross well above a traveller's hat.
function rootwork(world){
  const {scene,ground,trail,block,clock,mobile}=world,r=dice(4417),wood=batch(),hang=[],feet=[],perch=[]
  const fewer=n=>mobile?max(5,round(n*.55)):n
  const y0=(p,up)=>V(p.x,ground(p.x,p.z)+up,p.z)
  const floorAt=(x,z)=>ground(x,z);floorAt.fade=.7
  const strand=(points,base,tip,rows,sides,more)=>{
    const path=new T.CatmullRomCurve3(points)
    loft(wood,path,{base,tip,rows:fewer(rows),sides:fewer(sides),phase:r(0,tau),tile:1.5,twist:r(-2,2),knots:.11,taper:.8,floor:floorAt,...more})
    return path
  }
  const foot=(p,size,away)=>{
    // Toes grip the slope in a fan that points away from the path.
    for(let i=0;i<4;i++){
      const a=away+(i-1.5)*.62+r(-.12,.12),len=size*r(2.6,4.2),at=(d,up,turn=0)=>y0({x:p.x+sin(a+turn)*d,z:p.z+cos(a+turn)*d},up)
      const end=at(len,-.3,.2);if(trail(end.x,end.z)<1.9)continue
      strand([y0(p,size*1.5),at(size*.8,size*.75),at(len*.55,size*.16,.12),at(len*.82,.02,.05),end],size*.46,.05,14,9)
    }
    feet.push([p,size,away])
  }
  function arch(x,z,height,size,span){
    let best=1e9,a,b
    for(const {points} of roads)points.forEach((p,i)=>{const d=hypot(p.x-x,p.z-z);if(d<best&&i>1&&i<points.length-2){best=d;a=points[i-2];b=points[i+2]}})
    const mid=V((a.x+b.x)/2,0,(a.z+b.z)/2),dir=V(b.x-a.x,0,b.z-a.z).normalize(),side=V(-dir.z,0,dir.x)
    const find=s=>{for(let d=span;d<span+5;d+=.2){const p=mid.clone().addScaledVector(side,s*d);if(trail(p.x,p.z)>size*1.1+1.15)return p}return mid.clone().addScaledVector(side,s*(span+5))}
    const P=find(-1),Q=find(1),crown=max(ground(P.x,P.z),ground(Q.x,Q.z),ground(mid.x,mid.z))+height
    // Five roots wind round one another along a leaning bow. Their lead changes,
    // so the outline swells and parts instead of reading as a hoop.
    const low=ground(P.x,P.z),far=ground(Q.x,Q.z),apex=r(.4,.6),lean=dir.clone().multiplyScalar(r(-.9,.9))
    const bow=t=>{
      const m=P.clone().lerp(Q,t+.05*sin(t*tau)),k=t<apex?t/apex:(1-t)/(1-apex),e=t<apex?low:far
      return m.setY(e-.5+(crown-e+.5)*sqrt(1-(1-k)**2.6)**1.15+.16*sin(t*17+x)).addScaledVector(lean,sin(PI*t))
    }
    const thick=[.62,.5,.4,.3,.2]
    for(let k=0;k<(mobile?4:5);k++){
      const list=[],a0=k*tau/5+r(-.3,.3),turns=r(2.6,4.4)*(k%2?1:-1),n=9
      for(let i=0;i<=n;i++){
        const t=i/n,a=a0+turns*t,w=size*(.62+.42*sin(t*9+k*2.1))*(k?1:.45)
        list.push(bow(t).addScaledVector(dir,cos(a)*w).add(V(0,sin(a)*w*sin(PI*t),0)).addScaledVector(side,sin(a)*w*.5*(1-sin(PI*t))))
      }
      const path=strand(list,size*thick[k],size*thick[k]*.72,mobile?34:46,k<2?12:8,{taper:1,twist:2+k})
      for(let i=0;i<(mobile?3:7);i++){const t=r(.2,.8);hang.push([path.getPoint(t),r(.3,1.1),r(0,tau)])}
    }
    for(let i=0;i<(mobile?3:7);i++){const q=bow(r(.24,.76));perch.push([q.x,q.y+size*.5,q.z])}
    const face=(p,s)=>Math.atan2(side.x*s,side.z*s)
    foot(P,size,face(P,-1));foot(Q,size,face(Q,1))
    for(const p of [P,Q])block(p.x,p.z,size*1.02,height)
  }
  // Roots that only breach the turf, as a whale's back breaks water.
  function breach(x,z,yaw,len,size,high){
    const at=(d,up,w=0)=>y0({x:x+sin(yaw)*d+cos(yaw)*w,z:z+cos(yaw)*d-sin(yaw)*w},up)
    if([-.5,-.25,0,.25,.5].some(t=>{const p=at(len*t,0);return trail(p.x,p.z)<size+1.6||p.y<.3}))return
    const path=strand([at(-len*.56,-size*1.4),at(-len*.36,size*.1,.3),at(-len*.1,high,-.2),at(len*.14,high*.72,.25),at(len*.38,size*.1),at(len*.56,-size*1.2,-.4)],size,size*.55,32,13,{taper:1})
    strand([path.getPoint(.4),at(len*.02,high*.5,size*2.4),at(len*.1,.05,size*4.4),at(len*.16,-.5,size*6)],size*.5,.05,14,8)
    for(const t of [.22,.78]){const p=path.getPoint(t);feet.push([p,size*.8,yaw+PI/2]);if(trail(p.x,p.z)>size+.9)block(p.x,p.z,size*.75,high)}
    for(let i=0;i<(mobile?2:6);i++)hang.push([path.getPoint(r(.34,.66)),r(.2,min(.8,high*.7)),r(0,tau)])
  }
  arch(-14,60.4,4.7,.62,2.6)
  arch(-9,17,4.9,.7,2.7)
  arch(40,54,4.6,.6,2.6)
  arch(-60,-30,4.8,.66,2.7)
  breach(-1.4,56.5,1.15,7.5,.42,1.5)
  breach(9.5,55,2.2,6,.34,1.05)
  breach(-27,29.5,.7,8,.46,1.5)
  breach(3,26,1.9,8,.44,1.3)
  breach(36,8,.4,8,.5,1.7)
  breach(-41,-24,1.2,8,.46,1.4)
  const m=barkMatter(clock,{giant:false}),o=wood.add(scene,'Veil • surfacing roots',m,0,true)
  o.castShadow=o.receiveShadow=true
  // Beard lichen hangs from the undersides and brightens toward its tips.
  const pos=[],uv=[],idx=[],n=mobile?3:6
  for(const [p,len,a] of hang)for(let s=0;s<3;s++){
    const b=a+s*2.1,x=p.x+sin(b)*.16,z=p.z+cos(b)*.16,l=len*(1-.24*s)
    for(let j=0;j<=n;j++){
      const t=j/n,w=.055*(1-t*.8)*(j?1:.4)
      for(const d of [-1,1])pos.push(x+cos(b)*w*d,p.y-.15-l*t,z-sin(b)*w*d),uv.push(t,a)
      if(j){const k=pos.length/3-4;idx.push(k,k+1,k+3,k,k+3,k+2)}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
  const beard=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time:clock},
    vertexShader:'varying vec2 q;varying float d;uniform float time;void main(){q=uv;vec3 p=position;p.x+=q.x*q.x*(.1*sin(time*1.1+uv.y+p.z)+.03*sin(time*2.7+uv.y*3.));p.z+=q.x*q.x*.06*sin(time*.9+uv.y*2.);vec4 v=viewMatrix*vec4(p,1.);d=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader:`varying vec2 q;varying float d;uniform float time;void main(){
      vec3 c=mix(vec3(.020,.050,.045),vec3(.05,.30,.27),q.x*q.x)+vec3(.09,.62,.56)*smoothstep(.72,1.,q.x)*(.6+.4*sin(time*.8+q.y));
      gl_FragColor=vec4(mix(c,vec3(.02,.03,.12),1.-exp(-d*d*.000004)),1.);
      #include <colorspace_fragment>
    }`})
  const h=new T.Mesh(g,beard);h.name='Veil • beard lichen';scene.add(h)
  return {feet,perch}
}

export function enrich(world){
  const {scene,ground,trail,clock,mobile}=world,r=dice(20881)
  dusk(world);moon(world)
  const {feet,perch}=rootwork(world)

  const caps=[],ferns=[],tints=[C(0x3fb8c8),C(0x5a86e0),C(0xb06ae0),C(0xe07cc4)]
  const level=(x,z)=>abs(ground(x+.35,z)-ground(x-.35,z))+abs(ground(x,z+.35)-ground(x,z-.35))
  const grow=(x,z,s,tint)=>{if(trail(x,z)>1.35+s*.42&&ground(x,z)>.35&&level(x,z)<.95)caps.push([x,ground(x,z)-.02*s,z,s,r(0,tau),tint.clone().multiplyScalar(r(.85,1.15)),r(-.12,.12),r(.8,1.35)])}
  const frond=(x,z,s)=>{if(trail(x,z)>1.3+s*.5&&ground(x,z)>.3&&level(x,z)<1.1)ferns.push([x,ground(x,z)-.03,z,s,r(0,tau),C(0xffffff,r(.75,1.15)),r(-.1,.1)])}
  // Families stand in the shelter of the roots, tallest at the back.
  for(const [p,size,away] of feet){
    const hue=floor(r(0,4)),n=mobile?2:5
    for(let i=0;i<n;i++){const a=away+r(-1.5,1.5),d=size*1.5+r(.25,1.7);grow(p.x+sin(a)*d,p.z+cos(a)*d,i?r(.28,.62):r(.8,1.25),tints[(hue+(i%3===2))%4])}
    for(let i=0;i<(mobile?2:5);i++){const a=away+r(-1.9,1.9),d=size*1.4+r(.5,2.6);frond(p.x+sin(a)*d,p.z+cos(a)*d,r(.55,1.1))}
  }
  // Ferns root in the moss along the top of every bow.
  for(const [x,y,z] of perch)ferns.push([x,y,z,r(.34,.62),r(0,tau),C(0xffffff,r(.9,1.2)),r(-.3,.3)])
  // The arrival glade gets the richest patch.
  for(let i=0;i<(mobile?10:26);i++){
    const a=i*2.4,d=.7*sqrt(i)+.3;grow(-3.6+sin(a)*d*1.5,57.6+cos(a)*d,i%7===0?r(.95,1.35):r(.22,.6),tints[i%5===0?2:i%3?0:1])
    frond(-2.4+sin(a+.9)*d*1.9,57.2+cos(a+.9)*d*1.25,r(.6,1.15))
  }
  // Ferns follow the damp, down in the hollows and beside the trail.
  for(let i=0;i<(mobile?500:1500)&&ferns.length<(mobile?64:190);i++){
    const x=r(-90,90),z=r(-58,66),t=trail(x,z)
    if(t<9&&t>1.8&&r()<.5||ground(x,z)<4&&ground(x,z)>.5)frond(x,z,r(.45,1))
  }
  sow(scene,'Veil • lantern caps',lantern(mobile),leafy(clock,'caps','transformed.x+=position.y*position.y*.016*sin(time*.8+phase);',{hue:'vec3(.24,.86,.84)',power:1.15}),caps,true)
  sow(scene,'Veil • ferns',fern(mobile),leafy(clock,'ferns','float w=length(position.xz);transformed.y+=w*w*.045*sin(time*1.3+phase+position.x*2.);transformed.x+=w*.03*sin(time*1.1+phase);'),ferns)

  // Still water: pads ride the same swell that the lake draws.
  const swell='vec2 w=root.xz;transformed.y+=(.053*sin(dot(w,vec2(.21,.46))-time*1.23)+.027*sin(dot(w,vec2(-.51,.28))-time*.91)+.035)/length(instanceMatrix[1].xyz);'
  const pads=[],blooms=[]
  for(let k=0;k<4000&&pads.length<(mobile?90:230);k++){
    const x=r(-62,30),z=r(-24,24),g=ground(x,z)
    if(g>-.9||g<-3.4||trail(x,z)<2||hypot(x-10,z+4)>34&&hypot(x+48,z-4)>18)continue
    const n=2+floor(r(0,5))
    for(let i=0;i<n;i++){
      const a=i*2.4+r(-.3,.3),d=i?.75+.42*i:0,u=x+sin(a)*d,v=z+cos(a)*d,s=r(.36,.8)
      if(ground(u,v)>-.5||pads.some(q=>abs(q[0]-u)<1.7&&abs(q[2]-v)<1.7&&hypot(q[0]-u,q[2]-v)<(q[3]+s)*.95))continue
      pads.push([u,0,v,s,r(0,tau),C(0xffffff,r(.75,1.2))])
      if(!i&&r()<.55)blooms.push([u+s*.2,.03,v,r(.7,1.25),r(0,tau),r()<.6?C(0xffffff):C(0xa8d8ff)])
    }
  }
  sow(scene,'Veil • lily pads',pad(mobile),leafy(clock,'pads',swell),pads)
  sow(scene,'Veil • night lotus',lotus(mobile),leafy(clock,'lotus',swell,{hue:'vec3(.95,.55,.92)',power:1.1}),blooms)

  const reeds=[]
  for(let k=0;k<9000&&reeds.length<(mobile?90:260);k++){
    const x=r(-104,104),z=r(-68,30),g=ground(x,z)
    if(g<-.35||g>.75||trail(x,z)<1.9||sin(x*.31)+cos(z*.27+x*.1)<-.2)continue
    reeds.push([x,g,z,r(.75,1.35),r(0,tau),C(0xffffff,r(.8,1.15)),r(-.07,.07)])
  }
  sow(scene,'Veil • shore reeds',reed(mobile),leafy(clock,'reeds','float t=max(0.,position.y);transformed.x+=t*t*.06*sin(time*1.4+phase);transformed.z+=t*t*.035*sin(time*1.1+phase*1.3);',{hue:'vec3(.2,.7,1.)'}),reeds)

  mist(world);spores(world)
  return null
}
