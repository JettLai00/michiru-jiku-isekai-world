// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {noise} from '../scenery/horizon.js'
import {random,smooth,sites} from '../route.js'
import {volumeNoise,dither} from '../real/volume.js'

// Sunreach at the last hour of the day. The visible sun sits low in the north,
// so the key light rakes across the grass and leaves one side of every cliff cool.
export const look={exposure:.76,glow:.1,saturation:1.04,chroma:.95,cel:.85,lift:[.006,.002,.012]}
export const shots=[
  // Up through the cloud, over the shoulder of the island, into the ringed sun.
  {seconds:8,fov:52,camera:[[-46,2.6,110],[-45,9,108],[-36,37,104],[-7,47,88]],look:[[-62,22,-20],[-58,48,-60],[-44,58,-90],[-30,52,-90]]},
  // Out to the nearest observatory and round its cliff.
  {seconds:10,fov:50,rider:[[14,36,-6],[34,46,-48],[52,56,-84],[64,62,-122]],camera:{side:-5.5,up:1.1,back:4.2,swing:3.4},look:'rider'},
  {seconds:9,fov:46,camera:[[46,31,-22],[37,27,-31],[23,24,-37]],look:[[19,21,-55],[13,25,-80],[-10,31,-120]]},
  {seconds:9,fov:50,camera:[[44,44,84],[30,50,62],[6,52,46]],look:[[-10,18,10],[-24,20,-20],[-44,38,-90]]}
]

const {sin,cos,PI,abs,min,max,pow,floor,sqrt,hypot}=Math,tau=PI*2
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const mix=(a,b,t)=>a+(b-a)*t
const west=V(-.215,.193,-1).normalize()
const glsl=v=>`vec3(${v.toArray().map(n=>n.toFixed(4))})`
const haze=`
vec3 duskAir(vec3 d){
  float m=max(dot(normalize(d),${glsl(west)}),0.);
  return mix(vec3(.5,.17,.23),vec3(.95,.44,.2),.2+.8*m*m)+vec3(.35,.2,.07)*pow(m,14.);
}
`
// Beds of uneven thickness, gently folded, with joints down the hard ones.
const strata=`
vec4 bedsAt(sampler2D n,vec3 p,float size,float grain){
  float y=p.y*size+texture2D(n,p.xz*.0009).r*6.+texture2D(n,(p.xz+p.y*vec2(.3,-.2))*.007).r*.8+texture2D(n,(p.xz+p.y*.5)*.05).r*.16;
  float v=y+.44*sin(y*1.7)+.26*sin(y*.73+2.),layer=floor(v),s=v-layer,crisp=1.-smoothstep(.2,.8,fwidth(v));
  float pick=fract(sin(layer*12.98)*4375.85),hard=step(.45,fract(pick*7.31)),across=p.x*.8+p.z*.7;
  vec3 c=mix(vec3(.19,.075,.07),vec3(.5,.27,.14),pick);
  c=mix(c,vec3(.56,.4,.3),step(.8,fract(pick*3.7)));
  float joint=hard*(1.-smoothstep(.0,.035,abs(texture2D(n,vec2(across*size*.021+layer*.37,layer*.213)).r-.5)))*crisp;
  float rain=texture2D(n,vec2(across*.016,p.y*.0016)).r;
  c*=(.62+.62*grain)*(1.-.42*smoothstep(.5,.66,rain))*(1.-.5*joint);
  // Soft beds are cut back under the hard cap above them.
  c*=mix(1.,mix(.72,.44,hard)+.62*smoothstep(0.,.3,s),crisp);
  c+=vec3(.12,.07,.025)*smoothstep(.82,1.,s)*crisp*hard;
  return vec4(c,((smoothstep(.74,.97,s)*.8-(1.-smoothstep(0.,.22,s))*.55)*mix(.4,1.,hard)-joint*.2)*crisp);
}
`
// Gather triangles with one colour per corner.
function clay(){
  const pos=[],col=[],idx=[],c=new T.Color()
  const add=(p,tint,k=1)=>{pos.push(p.x,p.y,p.z);c.set(tint);col.push(c.r*k,c.g*k,c.b*k);return pos.length/3-1}
  function sheet(n,m,at,closed=true){
    const b=pos.length/3,w=closed?n:n+1
    for(let j=0;j<=m;j++)for(let i=0;i<w;i++){
      add(...at(i/n,j/m))
      if(j&&(closed||i)){const p=b+j*w+i,q=b+j*w+(closed?(i+1)%n:i-1),a=closed?p:q,z=closed?q:p;idx.push(a-w,z,a,a-w,z-w,z)}
    }
  }
  function tube(path,radius,sides,tint){
    const curve=path,u=V(),v=V(),d=V(),side=V(.31,.2,.93).normalize()
    sheet(sides,curve.length-1,(a,t)=>{
      const i=Math.round(t*(curve.length-1))
      d.copy(curve[min(i+1,curve.length-1)]).sub(curve[max(0,i-1)]).normalize()
      u.crossVectors(d,abs(d.dot(side))>.9?V(1,0,0):side).normalize();v.crossVectors(d,u)
      const r=typeof radius==='function'?radius(t,a*tau):radius
      return [curve[i].clone().addScaledVector(u,cos(a*tau)*r).addScaledVector(v,sin(a*tau)*r),typeof tint==='function'?tint(t,a):tint]
    })
  }
  function solid(g,tint,k=1){
    const b=pos.length/3,p=g.attributes.position,q=V()
    for(let i=0;i<p.count;i++)add(q.fromBufferAttribute(p,i),tint,typeof k==='function'?k(q):k)
    if(g.index)for(const i of g.index.array)idx.push(b+i)
    else for(let i=0;i<p.count;i++)idx.push(b+i)
    g.dispose()
  }
  function done(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    g.setIndex(idx);g.computeVertexNormals();return g
  }
  return {add,sheet,tube,solid,done,idx}
}
function put(scene,name,g,m,shadow=false){
  const o=new T.Mesh(g,m);o.name=name;o.castShadow=shadow;o.receiveShadow=shadow;scene.add(o);return o
}
// Continue a shared material's own program with this region's finish.
function rework(m,key,edit){
  const before=m.onBeforeCompile,name=m.customProgramCacheKey.call(m)
  m.onBeforeCompile=function(s,r){before.call(this,s,r);edit(s)}
  m.customProgramCacheKey=()=>name+key
  m.needsUpdate=true
}

function sunDisc({scene,tex,clock}){
  const side=V().crossVectors(west,V(0,1,0)).normalize(),up=V().crossVectors(side,west)
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tex:{value:tex??null},time:clock},
    vertexShader:`varying vec2 q;void main(){q=position.xy;vec3 d=${glsl(west)}+${glsl(side)}*q.x+${glsl(up)}*q.y;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*d*10.,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec2 q;uniform sampler2D tex;uniform float time;
      void main(){
        float r=length(q)/.122,a=atan(q.y,q.x);
        float mu=sqrt(max(0.,1.-r*r));
        vec2 ball=q/(.4+.6*mu);
        // Convection cells drift under a slow, folded flow.
        vec2 fold=vec2(texture2D(tex,ball*.9+time*.0006).r,texture2D(tex,ball*.9+.4-time*.0005).r)-.5;
        float cell=texture2D(tex,ball*2.1+fold*.22).r,fine=texture2D(tex,ball*6.3+fold*.4).r;
        float spots=smoothstep(.3,.2,texture2D(tex,ball*1.3+.17).r);
        vec3 c=mix(vec3(1.05,.24,.07),vec3(2.15,1.2,.42),smoothstep(0.,.85,mu));
        c*=.42+.86*cell+.42*fine;
        c=mix(c,vec3(.8,.24,.07),spots*.6);
        // Bars of evening stratus cross the lower half.
        float bar=texture2D(tex,vec2(q.x*.42+time*.0008,q.y*4.6)).r*.7+texture2D(tex,vec2(q.x*1.7-time*.001,q.y*11.)).r*.3;
        float cloud=smoothstep(.5,.64,bar+.12*smoothstep(.03,-.12,q.y))*smoothstep(.06,-.05,q.y);
        c=mix(c,vec3(.86,.27,.25)+vec3(.5,.2,.05)*fine,cloud*.82);
        float disc=1.-smoothstep(.985,1.004,r);
        float tongues=texture2D(tex,vec2(a*.6,time*.004)).r;
        float corona=exp(-max(r-1.,0.)*(5.5-4.*tongues))*.62+exp(-max(r-1.,0.)*1.5)*.24;
        corona*=smoothstep(2.6,1.2,r);
        gl_FragColor=vec4(mix(vec3(1.35,.62,.22),c,disc),max(disc,corona));
        #include <colorspace_fragment>
      }`})
  const o=put(scene,'Ringed sun • living disc',new T.PlaneGeometry(.68,.68),m);o.frustumCulled=false
}

// A real volume between the islands. It lies low by the paths and piles up
// into cumulus banks beyond them, bright on the sun side and mauve in the folds.
function cloudVolume({clock,mobile}){
  const u={time:clock,vol:{value:volumeNoise()},depthField:{value:null},near:{value:.1},far:{value:1000},eye:{value:V()},turn:{value:new T.Matrix3()},lens:{value:new T.Vector2()}}
  const key=V(-.36,.42,-1).normalize(),steps=mobile?24:42
  const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,blending:T.NoBlending,uniforms:u,
    vertexShader:'varying vec2 at;void main(){at=position.xy*.5+.5;gl_Position=vec4(position,1.);}',
    fragmentShader:`precision highp sampler3D;
      varying vec2 at;uniform sampler3D vol;uniform sampler2D depthField;uniform vec3 eye;uniform mat3 turn;uniform vec2 lens;uniform float time,near,far;
      ${dither}${haze}
      const float LOW=-9.,SHORE=9.5,PEAK=54.,RING=122.;
      const vec3 sun=${glsl(key)};
      float cloudAt(vec3 p,float coarse){
        vec3 q=p+vec3(time*.8,0.,time*.3);
        float rim=smoothstep(RING,310.,length(p.xz)),saddle=smoothstep(12.,42.,distance(p.xz,vec2(42.,-20.)));
        float top=mix(mix(4.5,SHORE,saddle),PEAK,rim);
        float big=texture(vol,q*vec3(.0027,.004,.0027)).r;
        float towers=texture(vol,q*mix(vec3(.0098,.013,.0098),vec3(.0052,.0066,.0052),rim)+.31).g;
        float h=(p.y-LOW)/(top-LOW);
        float crown=mix(.64,.13,rim)+mix(.42,.95,rim)*smoothstep(.36,.7,big*.7+towers*.42);
        float d=(crown-h)*mix(2.3,3.3,rim)+(towers-.55)*.8;
        if(d<=0.)return 0.;
        if(coarse>1.5)return clamp((d-.3*(.42+.75*h))*1.6,0.,1.);
        float fine=texture(vol,q*vec3(.023,.029,.023)-vec3(0.,time*.005,0.)).b,curl=texture(vol,q*.066).g;
        d-=((1.-fine)*.6+(1.-curl)*.3*(1.-coarse))*(.4+.7*h);
        return clamp(d*1.6,0.,1.);
      }
      void main(){
        float z=texture2D(depthField,at).r,zv=near*far/(far*(1.-z)+near*z);
        vec3 v=vec3((at*2.-1.)*lens,-1.),rd=normalize(turn*v);
        float end=z>.99999?900.:min(900.,zv*length(v));
        float A=max(dot(rd.xz,rd.xz),1e-5),B=dot(eye.xz,rd.xz),C=dot(eye.xz,eye.xz)-RING*RING;
        float t0=0.,t1=rd.y<-.0001?(LOW-eye.y)/rd.y:900.;
        // Clear air inside the ring, down to the low deck.
        if(eye.y>SHORE&&C<0.){
          float wall=(-B+sqrt(max(0.,B*B-A*C)))/A;
          t0=rd.y<-.0001?min(wall,(SHORE-eye.y)/rd.y):wall;
        }
        if(rd.y>0.0001)t1=min(t1,(PEAK-eye.y)/rd.y);
        else if(eye.y>PEAK)t0=max(t0,(PEAK-eye.y)/min(rd.y,-.0001));
        t1=min(t1,end);
        if(t1<=t0){gl_FragColor=vec4(0.);return;}
        float m=max(dot(rd,${glsl(west)}),0.),phase=.74+.5*pow(m,3.)+1.1*pow(m,22.);
        float span_=min(t1-t0,t0*.9+190.),jitter=grainAt(gl_FragCoord.xy+fract(time*5.)*47.);
        vec3 sum=vec3(0.);float through=1.,where=0.,weight=0.;
        for(int i=0;i<${steps};i++){
          float f=(float(i)+jitter)/float(${steps}),t=t0+span_*f*(.4+.6*f);
          float dt=span_*(.4+1.2*f)/float(${steps});
          vec3 p=eye+rd*t;
          float coarse=smoothstep(110.,360.,t),d=cloudAt(p,coarse);
          if(d>.004){
            // Walk back to the true edge, so the steps never show.
            if(through>.999){float back=dt*.5;for(int j=0;j<3;j++){float e=cloudAt(eye+rd*(t-back),coarse);if(e>.004){t-=back;d=e;}back*=.5;}p=eye+rd*t;}
            float s=0.,k=${mobile?'2.6':'1.8'};
            for(int j=0;j<${mobile?2:3};j++){s+=cloudAt(p+sun*k,2.)*k;k*=${mobile?'3.4':'2.4'};}
            float direct=exp(-s*.17)*.86+exp(-s*.035)*.2,powder=1.-.5*exp(-d*3.4);
            float h=clamp((p.y-LOW)/(mix(SHORE,PEAK,smoothstep(RING,310.,length(p.xz)))-LOW),0.,1.);
            vec3 lit=vec3(1.36,.7,.33)*direct*powder*phase+mix(vec3(.1,.035,.12),vec3(.31,.13,.22),h);
            float tr=exp(-d*mix(.3,.1,coarse)*dt);
            sum+=through*lit*(1.-tr);where+=t*through*(1.-tr);weight+=through*(1.-tr);through*=tr;
            if(through<.012)break;
          }
        }
        float alpha=1.-through,away=weight>0.?where/weight:0.;
        sum=mix(sum,duskAir(rd)*alpha,(1.-exp(-away*.0019))*.9);
        gl_FragColor=vec4(sum,clamp(alpha,0.,1.));
      }`})
  return {material,shelf:null,prepare(camera,depth){
    u.depthField.value=depth;u.near.value=camera.near;u.far.value=camera.far
    u.eye.value.setFromMatrixPosition(camera.matrixWorld);u.turn.value.setFromMatrix4(camera.matrixWorld)
    const t=Math.tan(camera.fov*PI/360);u.lens.value.set(t*camera.aspect,t)
  }}
}
// Under the volume, and for Performance mode, the deck is one modelled surface.
function cloudDeck({scene,tex,clock,mobile}){
  // Rounded crowns with creases between them, in metres above the sea.
  const billow=`uniform sampler2D tex;uniform float time;
    float puff(vec2 p){return pow(abs(texture2D(tex,p).r*2.-1.)*1.5,.62);}
    vec2 billow(vec2 p){
      float rim=smoothstep(118.,300.,length(p)),low=smoothstep(12.,42.,distance(p,vec2(42.,-20.)));
      vec2 q=p+time*vec2(.8,.3);
      float mass=smoothstep(.3,.72,texture2D(tex,q*.00042).r),a=puff(q*.0011),b=puff(q*.0031+.3);
      float crest=mass*.5+a*.36+b*.14;
      return vec2(mix(-.6+crest*mix(3.,7.5,low),-3.+46.*crest*(.35+.65*mass),rim),crest);
    }`
  const make=raised=>new T.ShaderMaterial({uniforms:{tex:{value:tex??null},time:clock},
    vertexShader:`varying vec3 at;${billow}
      void main(){at=position;at.y=${raised?'billow(at.xz).x':'-.9'};gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
    fragmentShader:`varying vec3 at;${billow}${haze}
      void main(){
        float far_=distance(cameraPosition,at),e=1.5+far_*.012;
        vec2 h=billow(at.xz);
        vec3 n=normalize(vec3(h.x-billow(at.xz+vec2(e,0.)).x,e*1.5,h.x-billow(at.xz+vec2(0.,e)).x));
        float wisp=texture2D(tex,at.xz*.011+time*.0008).r;
        float light=smoothstep(.12,.78,dot(n,${glsl(key())})+.22*(wisp-.5))*smoothstep(.1,.55,h.y);
        vec3 c=mix(vec3(.27,.11,.21),vec3(.52,.25,.32),smoothstep(.1,.8,h.y+.3*(wisp-.5)));
        c=mix(c,vec3(1.02,.62,.35),${raised?'light*.85':'light*.7'});
        c=mix(c,duskAir(at-cameraPosition),1.-exp(-far_*.0028));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
  const ring=(n,m)=>{const g=new T.BufferGeometry(),pos=[0,0,0],idx=[]
    for(let j=1;j<=m;j++)for(let i=0;i<n;i++){
      const r=690*pow(j/m,1.7)+2*j,a=(i+j%2*.5)/n*tau;pos.push(sin(a)*r,0,cos(a)*r)
      const p=1+(j-1)*n+i,q=1+(j-1)*n+(i+1)%n
      if(j===1)idx.push(0,p,q);else idx.push(p-n,p,q,p-n,q,q-n)
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);return g}
  const base=put(scene,'Cloud sea • shadowed floor',ring(48,3),make(false));base.frustumCulled=false
  const shelf=put(scene,'Cloud sea • billowed deck',mobile?ring(90,40):ring(128,54),make(true));shelf.frustumCulled=false
  return shelf
}
const key=()=>V(-.36,.42,-1).normalize()

// Layered sandstone: hard ochre beds stand out over soft rose ones.
const beds=[0x9a5538,0xc98a58,0x7c4038,0xb56f4b,0xd9a675,0x8c4a40,0xc07a58,0xa8614a].map(c=>new T.Color(c))
const straw=[0xa89a3e,0xd2b04c,0x8a8238].map(c=>new T.Color(c))
const isles=[[92,46,-117,28,1],[-134,43,-146,22,1],[67,105,-158,9],[57,71,-167,8],[-109,20,-40,12,1],[-178,76,30,34,1],[93,79,110,19,1],[23,34,176,27,1],
  [113,96,-202,17],[85,83,-187,4],[138,112,-222,6],[-157,91,-166,14],[-124,81,-174,4],[172,73,185,16],[-176,110,66,10]]
function floatingIsles({scene,tex,mobile}){
  const {sheet,tube,done}=clay(),r=random(9071),c=new T.Color(),grass=new T.Color()
  for(const [x,y,z,R,near] of isles){
    const n=near?mobile?52:96:mobile?18:30,m=near?mobile?34:62:mobile?14:24,s=x*.37+z*.11
    const deep=R*(1.45+.5*abs(cos(x))),lean=sin(x+z)*.24*R
    const wrap=(a,f,k)=>noise(40+s+cos(a)*f,40+k+sin(a)*f)
    const rim=a=>R*(.86+.3*wrap(a,1.6,3)+.16*wrap(a,5,9))
    const at=(u,t)=>{
      const a=u*tau
      if(t<.2){
        // The meadow on top. Keep it level where the observatory stands.
        const f=t/.2,q=rim(a)*f,px=cos(a)*q,pz=sin(a)*q,roll=noise(px*.13+s+50,pz*.13+50)
        c.copy(straw[0]).lerp(straw[1],roll).lerp(straw[2],smooth(.55,.9,noise(px*.4+70,pz*.4+70)))
        return [V(x+px,y+R*(.075*(roll-.4)*smooth(.35,.7,f)-.05*smooth(.86,1,f)-.02),z+pz),c,.92]
      }
      const h=(t-.2)/.8,drop=h*(1+.42*(wrap(a,2.2,17)-.5)*sin(h*PI))
      const py=y-R*.07-deep*drop
      const tilt=py/R*7.4+wrap(a,.8,21)*1.7,layer=floor(tilt),f=tilt-layer
      const hard=noise(layer*7.3+s+99,3.1),shelf=(hard-.42)*.13+.035*smooth(.55,.95,f)-.05*smooth(.25,0,f)
      const flute=1-2*abs(wrap(a,4.6+h*2,31+h*1.4)-.5),spur=wrap(a,2.7,44)
      const body=pow(max(0,1-h),.72+.35*spur)*(1-.05*sin(min(1,h*2.3)*PI))
      const q=rim(a)*body*(1+shelf*(1-h*.4)-.2*flute*smooth(0,.16,h)+.42*(spur-.5)*smooth(.02,.4,h))
      c.copy(beds[((layer%8)+8)%8]).lerp(beds[(((layer*3+1)%8)+8)%8],.3*wrap(a,6,layer))
      const dust=smooth(.72,.98,f)*(1-h)*.45
      c.lerp(straw[2],dust*.5+smooth(.045,0,h)*.8)
      return [V(x+cos(a)*q+lean*h*h,py,z+sin(a)*q),c,(.62+.4*smooth(0,.3,f))*(1.04-.34*h)*(1-.25*flute*(1-h))]
    }
    sheet(n,m,at)
    if(!near)continue
    // Roots of the old trees break out under the lip and hang in the wind.
    const count=mobile?18:46
    for(let i=0;i<count;i++){
      const a=(i+r()*.8)/count*tau,q=rim(a),len=R*(.12+.6*r()*r()),bend=(r()-.5)*.24
      const path=[],k=mobile?3:5
      for(let j=0;j<=k;j++){
        const t=j/k,w=a+bend*t+.02*sin(t*9+i),d=q*(.93+.06*sin(min(1,t*3)*PI*.6)-.2*t*t)
        path.push(V(x+cos(w)*d,y-R*.06-len*t*t*.4-len*t*.6+R*.02*sin(t*3),z+sin(w)*d))
      }
      tube(path,t=>R*.0048*(1.1-t)*(1+(i%3===0?.8:0)),3,i%4?0x54302a:0x7d6a34)
    }
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.userData.bump=1.7
  mat.onBeforeCompile=s=>{
    s.uniforms.grainMap={value:tex}
    s.vertexShader='varying vec3 cliff;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncliff=position;')
    s.fragmentShader='varying vec3 cliff;uniform sampler2D grainMap;\n'+strata+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float pit=texture2D(grainMap,cliff.xz*.013+cliff.y*.011).r,turfed=smoothstep(.0,.05,diffuseColor.g-diffuseColor.r*.52);
      vec4 bed=bedsAt(grainMap,cliff,.3,pit);float tone=dot(diffuseColor.rgb,vec3(.3,.58,.12));
      diffuseColor.rgb=mix(bed.rgb*(.35+3.4*tone),diffuseColor.rgb*(.6+.8*pit),turfed);`)
      .replace('#include <normal_fragment_maps>','normal=normalize(normal+(viewMatrix*vec4(0.,bed.w*.9*(1.-turfed),0.,0.)).xyz);\n#include <normal_fragment_maps>')
  }
  mat.customProgramCacheKey=()=>'sunreach-isle'
  put(scene,'Floating isles • terraced sandstone',done(),mat)
}

// Shelves and roots on the walkable islands. Everything is laid into the face.
function cliffDressing({scene,tex,ground,trail,mobile,clock}){
  const r=random(5519),shelfAt=[],rootAt=[],n=V(),down=V(),side=V(),basis=new T.Matrix4(),slopeAt=(x,z)=>[(ground(x+.5,z)-ground(x-.5,z)),(ground(x,z+.5)-ground(x,z-.5))]
  const shelves=mobile?44:100,strands=mobile?56:120
  for(let i=0;i<26000&&(shelfAt.length<shelves||rootAt.length<strands);i++){
    const x=r()*200-100,z=r()*170-78,y=ground(x,z),spin=r(),size=r()
    if(y<2.5||trail(x,z)<4.6||sites.some(p=>hypot(p.x-x,p.z-z)<7))continue
    const [gx,gz]=slopeAt(x,z),g=hypot(gx,gz)
    if(g<1.45)continue
    down.set(-gx/g,0,-gz/g)
    const above=ground(x-down.x*1.6,z-down.z*1.6)-y,below=y-ground(x+down.x*1.6,z+down.z*1.6)
    if(shelfAt.length<shelves&&above>1.1&&below>1.6&&size>.2&&g>2.1&&!shelfAt.some(p=>hypot(p.x-x,p.y-y,p.z-z)<2.6)){
      side.crossVectors(V(0,1,0),down)
      basis.makeBasis(side,V(0,1,0),down)
      const w=1.5+size*2.1,o=new T.Matrix4().compose(V(x,y+.1,z).addScaledVector(down,-.75-size*.45),new T.Quaternion().setFromRotationMatrix(basis).multiply(new T.Quaternion().setFromEuler(new T.Euler((spin-.5)*.14,(spin-.5)*.5,(size-.5)*.16))),V(w,1.1+spin*1.3,1.3+size*.9))
      shelfAt.push({x,y,z,o})
    }else if(rootAt.length<strands&&above<1.25&&below>1.7&&!rootAt.some(p=>hypot(p.x-x,p.z-z)<1.5)){
      // Take the lean from the face below the lip, so the strands lie along it.
      const [fx,fz]=slopeAt(x+down.x*1.3,z+down.z*1.3),f=hypot(fx,fz)
      if(f<1.7)continue
      n.set(-fx,1,-fz).normalize();const upward=V(fx/f,f,fz/f).normalize();side.crossVectors(upward,n)
      basis.makeBasis(side,upward,n)
      const s=.6+size*.7
      rootAt.push({x,z,o:new T.Matrix4().compose(V(x,ground(x+down.x*.35,z+down.z*.35)+.05,z).addScaledVector(down,.35),new T.Quaternion().setFromRotationMatrix(basis),V(s,min(1.5,below*.42)*(.8+spin*.5),s))})
    }
  }
  const {sheet,done}=clay(),c=new T.Color()
  // Three beds, each worn back a little further than the one above.
  sheet(mobile?11:16,mobile?7:10,(u,t)=>{
    const a=u*tau,edge=.62+.5*noise(cos(a)*1.9+20,sin(a)*1.9+20)+.28*noise(cos(a)*5+9,sin(a)*5+9)+.1*noise(t*9+u*3,5)
    const steps=[[0,.02],[.6,.05],[.93,-.02],[1,-.14],[.98,-.5],[.86,-.54],[.88,-.78],[.8,-1.1],[.68,-1.16],[.6,-1.6],[.3,-2.3]]
    const f=t*10,i=min(9,floor(f)),q=mix(steps[i][0],steps[i+1][0],f-i),h=mix(steps[i][1],steps[i+1][1],f-i)
    c.copy(t<.22?straw[floor(u*17)%3]:beds[[4,4,4,4,2,1,3,0,6,5,2][floor(f)]])
    return [V(cos(a)*q*edge,h+.09*(noise(cos(a)*3*q+5,sin(a)*3*q+5)-.5),sin(a)*q*edge),c,t<.22?.85:.8+.2*sin(u*40)]
  })
  const rock=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});rock.userData.bump=1.5
  // The shelves belong to the cliff, so they wear the same beds.
  rock.onBeforeCompile=s=>{
    s.uniforms.grainMap={value:tex}
    s.vertexShader='varying vec4 lay;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlay=vec4((instanceMatrix*vec4(position,1.)).xyz,smoothstep(-.12,.0,position.y));')
    s.fragmentShader='varying vec4 lay;uniform sampler2D grainMap;\n'+strata+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec4 bed=bedsAt(grainMap,lay.xyz,.62,texture2D(grainMap,lay.xz*.39+lay.y*.3).r);
      diffuseColor.rgb=mix(bed.rgb*(.75+.4*(1.-lay.w)),diffuseColor.rgb,lay.w*.8);`)
      .replace('#include <normal_fragment_maps>','normal=normalize(normal+(viewMatrix*vec4(0.,bed.w*(1.-lay.w),0.,0.)).xyz);\n#include <normal_fragment_maps>')
  }
  rock.customProgramCacheKey=()=>'sunreach-shelf'
  const ledges=new T.InstancedMesh(done(),rock,max(1,shelfAt.length))
  shelfAt.forEach((p,i)=>ledges.setMatrixAt(i,p.o));ledges.count=shelfAt.length
  ledges.name='Wind-carved shelves';ledges.castShadow=ledges.receiveShadow=true;ledges.frustumCulled=false;scene.add(ledges)
  const hair=clay()
  for(let i=0;i<(mobile?6:8);i++){
    const x0=(i/7-.5)*1.7+r()*.2,len=1+r()*2.1,k=mobile?3:5,path=[]
    for(let j=0;j<=k;j++){const t=j/k;path.push(V(x0+.22*sin(t*5+i*2)*t+(r()-.5)*.06,-len*t,.05+.2*sin(t*PI)*(.5+r()*.5)))}
    hair.tube(path,t=>.032*(1.12-t)*(i%3?1:1.9),3,i%3===1?0x86702f:i%3?0x4d2c25:0x6b4030)
  }
  const bark=new T.MeshLambertMaterial({vertexColors:true})
  bark.onBeforeCompile=s=>{s.uniforms.wind=clock;s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float hang=max(0.,-position.y);transformed.x+=.03*hang*sin(wind*1.3+instanceMatrix[3].x+position.x*3.);transformed.z+=.02*hang*(1.+sin(wind*1.1+instanceMatrix[3].z));`)}
  bark.customProgramCacheKey=()=>'sunreach-roots'
  const roots=new T.InstancedMesh(hair.done(),bark,max(1,rootAt.length))
  rootAt.forEach((p,i)=>roots.setMatrixAt(i,p.o));roots.count=rootAt.length
  roots.name='Hanging roots';roots.frustumCulled=false;scene.add(roots)
}

// A sun terrace of the old navigators, on the overlook left of the first bend.
function sunTerrace({scene,ground,block,mobile,clock},x,z){
  const y=ground(x,z)+.12,r=random(3307),stone=clay(),brass=clay(),seg=mobile?1:2
  const low=(u,v)=>ground(x+u,z+v)-y
  block(x,z,1.75)
  const pale=[0xd9c3a4,0xc9ad8c,0xe3d2b6,0xb99a80]
  // Curved kerb stones. Frost and roots have nudged every one of them.
  function kerb(a,w,r0,r1,h0,h1,tint,drop=0,tip=0){
    const g=new T.BoxGeometry(1,1,1,3*seg,seg,seg),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),q=p.getZ(i),edge=1-.035*(abs(u)>.49)-.03*(abs(v)>.49)
      const b=a+u*w*edge,R=mix(r0,r1,q+.5)*(1-.012*(noise(b*9+30,v*4+9)))-(v>.49&&q>.49?.035:0)
      p.setXYZ(i,cos(b)*R,mix(h0,h1,v+.5)+drop+tip*u-(v>.49?.03*noise(b*14+5,q*7+3):0),sin(b)*R)
    }
    stone.solid(g.index?g.toNonIndexed():g,tint,q=>.78+.3*noise(q.x*3+9,q.z*3+q.y*4+9));g.dispose()
  }
  for(const [r0,r1,h0,h1,n] of [[.2,2.5,-1.7,.1,15],[.1,1.95,.02,.36,12],[0,1.36,.3,.64,9]])for(let i=0;i<n;i++){
    if(n===15&&(i===4||i===11))continue
    kerb((i+.5+n*.1)/n*tau,tau/n*.975,max(.02,r0),r1*(1+(r()-.5)*.035),h0,h1,pale[floor(r()*4)],(r()-.5)*.05,(r()-.5)*.05)
  }
  // Fluted columns: one stands, one is a stump, one has fallen in drums.
  function drum(at,axis,R0,R1,h,tint){
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.clone().normalize()),nn=mobile?20:32
    stone.sheet(nn,6,(u,t)=>{
      const a=u*tau,k=[0,0,.05,.5,.95,1,1][Math.round(t*6)],cap=t===0||t===1?0:1
      const R=mix(R0,R1,k)*(1-.055*pow(abs(cos(a*8)),.6))*(t<.2||t>.8?.97:1)*cap
      return [V(cos(a)*R,h*k-(cap?0:.02)+(k>.9?.05*noise(cos(a)*2+4,sin(a)*2+R0*9):0),sin(a)*R).applyQuaternion(q).add(at),tint,.72+.3*k+.12*sin(u*50)]
    })
  }
  for(const [a,h,broken] of [[2.5,2.7,0],[3.55,1.15,1],[1.35,.7,1]]){
    const u=cos(a)*2.95,v=sin(a)*2.95,b=low(u,v)
    if(!(b>-2.2))continue
    block(x+u,z+v,.36)
    drum(V(u,b-.5,v),V(0,1,0),.46,.44,.62,pale[3]);drum(V(u,b+.1,v),V(0,1,0),.36,.36,.12,pale[0])
    for(let j=0,k=b+.2;k<b+h;j++,k+=.68)drum(V(u+(r()-.5)*.03,k,v+(r()-.5)*.03),V((r()-.5)*.03,1,(r()-.5)*.03),.31-.012*j,.3-.012*j,.665,pale[j%3])
    if(!broken){drum(V(u,b+h+.1,v),V(0,1,0),.29,.47,.24,pale[2]);drum(V(u,b+h+.33,v),V(.05,1,0),.5,.48,.16,pale[1])}
  }
  for(const [u,v,a,l] of [[1.7,2.75,.5,.68],[2.45,2.35,.9,.62],[-2.6,2.2,2.2,.7]]){
    const b=low(u,v),d=V(cos(a),0,sin(a)),e=low(u+d.x*l,v+d.z*l)
    drum(V(u,b+.2,v),V(d.x*l,e-b,d.z*l),.3,.29,l,pale[floor(r()*4)])
  }
  for(let i=0;i<16;i++){
    const a=r()*tau,q=2.6+r()*1.3,u=cos(a)*q,v=sin(a)*q,s=.07+r()*r()*.26
    const g=new T.DodecahedronGeometry(s,0).scale(1.2,.6,.9).rotateY(r()*6);g.translate(u,low(u,v)+s*.2,v);stone.solid(g,pale[floor(r()*4)],.8)
  }
  // The armillary. Its axis points at the sun, and one ring has lost an arc.
  const hub=V(0,2.72,0),axis=west.clone(),A=V().crossVectors(axis,V(0,1,0)).normalize(),B=V().crossVectors(A,axis)
  const patina=(t,a)=>noise(t*31+4,a*5+7)>.68?0x5f9c8a:noise(t*17+9,a*3)>.5?0xd08a3c:0xf2b95c
  const N=mobile?40:84
  const hoop=(R,w,p,q,from=0,to=1)=>{
    const e=V(),o=V().crossVectors(p,q)
    // A flat band with raised lips rather than a wire.
    brass.sheet(6,N,(s,t)=>{
      const a=mix(from,to,t)*tau,[f,k]=[[-1,-.3],[-1,.55],[0,.2],[1,.55],[1,-.3],[0,-.4]][Math.round(s*6)%6]
      e.copy(p).multiplyScalar(cos(a)).addScaledVector(q,sin(a))
      return [hub.clone().addScaledVector(e,R+w*k*.55).addScaledVector(o,w*f),patina(t,s),.85]
    })
  }
  const tipA=A.clone().multiplyScalar(.94).addScaledVector(axis,.34).normalize()
  hoop(1.62,.075,A,B,.07,.9);hoop(1.42,.05,axis,B);hoop(1.25,.045,tipA,B)
  hoop(1.62,.045,A,axis)
  for(let i=0;i<48;i++){
    const a=mix(.08,.89,i/47)*tau,e=A.clone().multiplyScalar(cos(a)).addScaledVector(B,sin(a)),long=i%4===0
    brass.tube([hub.clone().addScaledVector(e,1.69),hub.clone().addScaledVector(e,long?1.93:1.77)],t=>(long?.028:.014)*(1.15-t),4,long?0xf0bd62:0x9a5a2a)
  }
  brass.tube([-1.86,-1.7,-.2,.2,1.7,1.86,2.15].map(t=>hub.clone().addScaledVector(axis,t)),t=>t<.06||t>.7?.02+.07*sin(t*PI):.026,7,0xc98438)
  // Three swept legs rise from a turned foot.
  brass.solid(new T.LatheGeometry([[.62,.62],[.6,.7],[.42,.74],[.3,.86],[.17,.9],[.13,1.02],[.2,1.08],[.09,1.14]].map(p=>new T.Vector2(...p)),mobile?16:28),0xa8662f)
  for(let i=0;i<3;i++){
    const a=i/3*tau+.4,d=V(cos(a),0,sin(a))
    brass.tube(Array.from({length:11},(_,j)=>{const t=j/10;return V(0,mix(1.02,1.36,t)+.16*t*t,0).addScaledVector(d,.1+.84*sin(t*PI*.5))}),t=>.055-.018*t,6,t=>t>.86?0xf0bd62:0x9c5d2c)
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});mat.userData.bump=1.25
  const o=put(scene,'Sun terrace • weathered marble',stone.done(),mat,true);o.position.set(x,y,z)
  const metal=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xffc27a,shininess:42,emissive:0x3a1a08});metal.userData.bump=.35
  const b=put(scene,'Sun terrace • brass armillary',brass.done(),metal,true);b.position.set(x,y,z)
  const heart=clay();heart.solid(new T.IcosahedronGeometry(.2,2),0xffc878);heart.solid(new T.TorusGeometry(.31,.018,5,30).rotateX(1.2),0xffe3a4)
  const flame=put(scene,'Sun terrace • captive light',heart.done(),new T.MeshBasicMaterial({vertexColors:true}))
  flame.position.set(x+hub.x,y+hub.y,z+hub.z)
  return t=>{flame.rotation.y=t*.35;flame.scale.setScalar(1+.03*sin(t*1.7))}
}

// Prayer lines carry bells from island to island, so a note can cross the gap.
function bellLines({scene,ground,trail,block,clock,mobile}){
  const {tube,solid,done}=clay(),flagP=[],flagC=[],flagS=[],flagI=[],c=new T.Color(),r=random(771)
  const cloth=[0xb8323a,0xe9a23f,0xf2dfbd,0x2c7f86,0xd9694a]
  function mast(x,z){
    const y=ground(x,z)
    if(trail(x,z)>1.4)block(x,z,.2)
    tube([-.9,0,.35,1.4,2.6,3.9,4.7].map((h,i)=>V(x+.05*sin(i*2+x),y+h,z+.04*cos(i*3))),t=>.15-.055*t,7,t=>t<.2?0x4a2a24:0x6d4030)
    for(const [h,q,k] of [[.42,.17,0xc98438],[4.05,.13,0xc98438],[4.3,.12,0x2c7f86]])solid(new T.CylinderGeometry(q,q*1.08,.13,10).translate(x,y+h,z),k)
    solid(new T.OctahedronGeometry(.2).scale(.7,1.7,.7).translate(x,y+4.98,z),0xf0bd62)
    for(let i=0;i<5;i++){const a=i*1.3+x,g=new T.DodecahedronGeometry(.24+.1*r(),0).scale(1.1,.7,1),u=x+cos(a)*.34,v=z+sin(a)*.34;solid(g.translate(u,ground(u,v)+.04,v),beds[(i*3)%8])}
    return V(x,y+4.42,z)
  }
  for(const [a,b,c1,d,sag] of [[13,50,33,30,3.4],[-15.5,21,-32,20,2.4],[4,-9,27,-20,3.6],[-9,56,-24,46.5,3],[56,-24,44,-8,2]]){
    const A=mast(a,b),B=mast(c1,d),len=A.distanceTo(B),n=Math.round(len/1.15),path=[]
    const on=t=>A.clone().lerp(B,t).add(V(0,-sag*4*t*(1-t),0))
    for(let i=0;i<=(mobile?14:28);i++)path.push(on(i/(mobile?14:28)))
    tube(path,.022,3,0x3b2320)
    const along=V().subVectors(B,A).setY(0).normalize()
    for(let i=1;i<n;i++){
      const p=on(i/n)
      if(i%5===0){
        solid(new T.LatheGeometry([[.03,-.12],[.07,-.15],[.1,-.28],[.13,-.42],[.19,-.52],[.17,-.53]].map(q=>new T.Vector2(...q)),mobile?8:12).translate(p.x,p.y,p.z),0xdc9c43)
        solid(new T.OctahedronGeometry(.05).scale(1,1.6,1).translate(p.x,p.y-.6,p.z),0xb8323a)
        continue
      }
      const w=.38+.1*r(),h=.7+.35*r(),k=flagP.length/3;c.set(cloth[i%5]).multiplyScalar(.8+.25*r())
      for(let j=0;j<=3;j++)for(const s of [-1,1]){
        const f=j/3,notch=j===3&&s>0?.12:0
        flagP.push(p.x+along.x*s*w*(1-.1*f),p.y-.01-h*f+notch,p.z+along.z*s*w*(1-.1*f));flagC.push(c.r*(1-.2*f),c.g*(1-.2*f),c.b*(1-.2*f));flagS.push(f)
        if(j&&s>0){const q=k+j*2;flagI.push(q-2,q,q-1,q-1,q,q+1)}
      }
    }
  }
  const wood=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  put(scene,'Bell lines • masts and cords',done(),wood,true)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(flagP,3));g.setAttribute('color',new T.Float32BufferAttribute(flagC,3));g.setAttribute('loose',new T.Float32BufferAttribute(flagS,1));g.setIndex(flagI);g.computeVertexNormals()
  const silk=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x2a0f08});silk.userData.bump=.2
  silk.onBeforeCompile=s=>{s.uniforms.wind=clock;s.vertexShader='attribute float loose;uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float puff=wind*2.6-position.x*.7-position.z*.5;
    transformed+=loose*vec3(.16+.13*sin(puff+loose*2.),.07*sin(puff*.7),.2+.17*sin(puff*1.3+loose*2.4));`)}
  silk.customProgramCacheKey=()=>'sunreach-silk'
  put(scene,'Bell lines • prayer cloth',g,silk)
}

// Feather grass by the path. The seed heads hold the last light.
function plumes({scene,ground,trail,mobile,clock}){
  const r=random(6143),pos=[],col=[],tip=[],idx=[],c=new T.Color(),blades=mobile?10:17
  for(let i=0;i<blades;i++){
    const a=i*2.4,h=.42+.4*r(),lean=.12+.3*r(),px=-sin(a),pz=cos(a),head=i%2===0,n=head?4:2
    const k=pos.length/3
    for(let j=0;j<=n;j++)for(const s of [-1,1]){
      const t=j/n,w=head&&t>.55?.0095*sin((t-.5)/.5*PI)+.0015:.0042*(1-t*.8),b=lean*t*t+(head&&t>.7?.12*(t-.7):0)+.03+.05*(i%4)/4
      pos.push(cos(a)*b+px*w*s,h*(head?1.15:.8)*(t-.1*t*t),sin(a)*b+pz*w*s)
      c.set(head&&t>.55?0xe9bd70:t>.4?0xc48a34:0x6e4a22);col.push(c.r,c.g,c.b);tip.push(head?t:t*.5)
      if(j&&s>0){const q=k+j*2;idx.push(q-2,q,q-1,q-1,q,q+1)}
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('tip',new T.Float32BufferAttribute(tip,1));g.setIndex(idx)
  g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((v,i)=>i%3===1?.9:v*.5),3))
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});m.userData.real=false
  m.onBeforeCompile=s=>{
    s.uniforms.wind=clock
    s.vertexShader='attribute float tip;uniform float wind;varying float glowTip;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;float wave=wind*1.57-root.x*.38-root.z*.23;
      transformed.xz+=tip*tip*vec2(.13*sin(wave)+.05*sin(wave*2.3),.09*sin(wave*1.2));
      float back=pow(max(0.,dot(normalize(root-cameraPosition),${glsl(west)})),3.);
      glowTip=tip*(.06+.6*back)*(.8+.2*sin(wave));`)
    s.fragmentShader='varying float glowTip;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
      .replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(1.2,.86,.5)*glowTip;\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey=()=>'sunreach-plume'
  const want=mobile?200:600,mesh=new T.InstancedMesh(g,m,want),o=new T.Object3D();let n=0
  for(let i=0;i<30000&&n<want;i++){
    const near=i%3===0,x=near?r()*34-17:r()*170-85,z=near?46+r()*38:r()*150-68,d=trail(x,z),y=ground(x,z)
    if(d<1.5||d>9||y<4||noise(x*.2+40,z*.2+40)<.5||hypot(x,z-72)<3.2||sites.some(p=>hypot(p.x-x,p.z-z)<4.4)||hypot(x-terrace[0],z-terrace[1])<3.4)continue
    if(abs(ground(x+.4,z)-ground(x-.4,z))+abs(ground(x,z+.4)-ground(x,z-.4))>.85)continue
    o.position.set(x,y-.03,z);o.rotation.set(0,r()*tau,0);o.scale.setScalar(.75+.75*r());o.updateMatrix();mesh.setMatrixAt(n++,o.matrix)
  }
  mesh.count=n;mesh.name='Feather grass';mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh)
}

// The shared landform keeps its shape. Its rock gains beds, its grass low light.
function weather(world){
  const {scene}=world,seen=new Set()
  scene.traverse(o=>{
    const m=o.material
    if(!o.isMesh||!m)return
    const kind=m.isMeshLambertMaterial&&!seen.has(m)?m.customProgramCacheKey.call(m):''
    if(m.isShaderMaterial&&o.geometry.parameters?.width===1350||kind==='basalt'){o.visible=false;return}
    if(o.name==='Walking surface'&&!seen.has(m))rework(m,'-beds',s=>{
      s.fragmentShader=strata+s.fragmentShader.replace('#include <normal_fragment_maps>',`
        float cut=max(cliffMask,1.-smoothstep(.42,.62,grade+.1*(loam.r-.5)))*(1.-pathMask);
        {
          vec4 bed=bedsAt(noiseTex,terrain.xyz,.62,grit*.6+grain.r*.4);
          diffuseColor.rgb=mix(diffuseColor.rgb,bed.rgb*(.8+.42*loam.r),cut);
          // Ripe grass over the shared turf, in drifts that follow the hill.
          float ripe=smoothstep(.3,.7,texture2D(noiseTex,terrain.xz*.0031).r*.6+loam.r*.4);
          diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.3,1.15,.9),vec3(1.85,1.45,.92),ripe)*(.72+.34*grain.r+.24*grit),(1.-cut)*(1.-pathMask)*step(cliffMask,.6));
          normal=normalize(normal+(viewMatrix*vec4(0.,bed.w,0.,0.)).xyz*cut);
        }
        #include <normal_fragment_maps>`).replace('#include <opaque_fragment>',`#include <opaque_fragment>
        {
          // Low light passes through the standing grass on slopes that lean away.
          vec3 ray=normalize(terrain.xyz-cameraPosition);
          float through=pow(max(dot(ray,${glsl(west)}),0.),5.)*smoothstep(8.,40.,length(vViewPosition));
          float sweep=smoothstep(.36,.68,texture2D(noiseTex,terrain.xz*.012).r);
          gl_FragColor.rgb+=vec3(.42,.21,.05)*through*(.3+.7*sweep)*(1.-cut)*(1.-pathMask)*step(.5,terrain.y);
        }`)
    })
    if(m.alphaTest===.27&&m.map&&!seen.has(m))rework(m,'-rake',s=>{
      s.vertexShader=s.vertexShader.replace('vec3(-.641,.621,-.443)',glsl(west)).replace('pow(facing,4.)*.293','pow(facing,4.)*.52')
    })
    seen.add(m)
  })
}
const terrace=[-7.6,57.6]
export function enrich(world){
  const {scene,sun}=world
  if(sun){sun.position.set(-128,104,-176);sun.color.set(0xffa860);sun.intensity=2.75}
  scene.traverse(o=>{if(o.isHemisphereLight){o.color.set(0xf2b6c4);o.groundColor.set(0x9a6a86);o.intensity=1.42}})
  weather(world)
  sunDisc(world)
  const shelf=cloudDeck(world)
  if(world.tex){world.volume=cloudVolume(world);world.volume.shelf=shelf}
  floatingIsles(world)
  cliffDressing(world)
  bellLines(world)
  plumes(world)
  return sunTerrace(world,...terrace)
}
