import * as T from 'three'
import {bat,plumed,joints} from '../cast/plumage.js'

const {PI,sin,cos,abs,max,min,sqrt}=Math, tau=2*PI
const stone=0x49475a,slate=0x302e40,edge=0x787587,iron=0x1f1d2e,roof=0x32243c,gold=0xd29356,
  copper=0x965839,blood=0x84132d,flame=0xff9540,fire=0xffecd1,ember=0xe73942,ice=0x79c5ff
const rockTone=0x3d3446,barkTone=0x2c2530
const up=new T.Vector3(0,1,0),v=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4()
const cache=new Map()
function shape(k,create){
  if(!cache.has(k))cache.set(k,create())
  return cache.get(k)
}
// The masonry shader draws each material by kind: 1 ashlar, 2 roof slate,
// 3 bark, 4 forged metal, 5 cloth, 6 raw rock and 7 carving. Others are plain.
const kinds=new Map([[stone,1],[slate,1],[edge,1],[0x978693,1],[0x5b5667,7],[0x91899a,7],[0x252433,7],[roof,2],[barkTone,3],
  [iron,4],[0x6f7184,4],[gold,4],[copper,4],[0x925e5a,4],[blood,5],[rockTone,6]])
// One draw call of bats. Each matrix holds delay, angle, size and height, and
// the shader flies them from the moment in `since`.
export function startled(flight,small){
  const since={value:-1},mesh=new T.InstancedMesh(bat(!small),plumed('bat',{wing:joints.bat,whole:true,glow:.3,uniforms:{since},head:`uniform float since;
    vec3 flown(vec4 f,float u){return vec3(sin(f.y+f.z*.2+u)*(1.+u*3.9),14.+f.w*5.+u*(sin(f.y)-1.85)+u*u*1.38,-16.6+u*(10.+f.z*.63));}`,move:`
      vec4 f=instanceMatrix[0];float u=max(0.,since-f.x),ph=since*(31.+f.z)+f.y;
      vec3 seat=flown(f,u),ahead=normalize(flown(f,u+.04)-seat),aside=normalize(cross(vec3(0.,1.,0.),ahead));
      beatWing(at,lean,stroke(ph,1.,.1)*vec3(1.1,.9,1.));at.y-=.09*sin(ph);
      mat3 turn=mat3(aside,cross(ahead,aside),ahead);lean=turn*lean;at=turn*at*(.24+.036*f.z)*step(1e-4,u)+seat;`}),flight.length),one=new T.Matrix4()
  flight.forEach((f,i)=>{one.elements.splice(0,4,...f);mesh.setMatrixAt(i,one)})
  mesh.name='Startled bats';mesh.frustumCulled=false
  return {mesh,since}
}
// Pack the masonry and the lit surfaces separately, sharing the same grid.
// `trait` holds the kind and baked firelight, or the pane position in glass.
export function workshop(){
  const pos=[],norm=[],color=[],trait=[],idx=[]
  const tintOf=c=>shape(c,()=>new T.Color(c))
  function stamp(c,g,x,y,z,w,h,d,rot){
    const a=g.attributes,p=pos.length/3,tint=tintOf(c),kind=kinds.get(c)??0
    if(typeof rot==='number')q.setFromAxisAngle(up,rot)
    else q.copy(rot)
    m.compose(v.set(x,y,z),q,new T.Vector3(w,h,d))
    const normal=new T.Matrix3().getNormalMatrix(m)
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(m)
      pos.push(v.x,v.y,v.z)
      v.fromBufferAttribute(a.normal,i).applyMatrix3(normal).normalize()
      norm.push(v.x,v.y,v.z)
      color.push(tint.r,tint.g,tint.b)
      trait.push(kind,0,0)
    }
    if(g.index)for(const i of g.index.array)idx.push(p+i)
    else for(let i=0;i<a.position.count;i++)idx.push(p+i)
  }
  function box(c,x,y,z,w,h,d,r=0){stamp(c,shape('box',()=>new T.BoxGeometry()),x,y,z,w,h,d,r)}
  function facet(c,a,b,d,e,heat){
    const start=pos.length/3,base=tintOf(c),kind=kinds.get(c)??0
    const n=new T.Vector3().fromArray(b).sub(v.fromArray(a)).cross(v.fromArray(d).sub(new T.Vector3().fromArray(a))).normalize()
    for(const [i,pt] of (e?[a,b,d,e]:[a,b,d]).entries()){
      pos.push(...pt);norm.push(n.x,n.y,n.z);color.push(base.r,base.g,base.b);trait.push(kind,heat?heat[i]:0,0)
    }
    idx.push(start,start+1,start+2)
    if(e)idx.push(start,start+2,start+3)
  }
  function ball(c,x,y,z,w,h=w,d=w){
    const small=max(w,h,d)<.3
    stamp(c,shape(small?'bead':'orb',()=>small?new T.SphereGeometry(1,6,4):new T.SphereGeometry(1,12,8)),x,y,z,w,h,d,0)
  }
  function pillar(c,x,y,z,r,h,t=r,n=10,rot=0,rows=1,open=false){
    const ratio=t/r
    stamp(c,shape('column'+ratio+':'+n+':'+rows+open,()=>new T.CylinderGeometry(ratio,1,1,n,rows,open)),x,y+h/2,z,r,h,r,rot)
  }
  function rod(c,a,b,r,n=6,t=r){
    const delta=new T.Vector3().fromArray(b).sub(v.fromArray(a))
    const h=delta.length()
    if(h<.00001)return
    pillar(c,(a[0]+b[0])/2,(a[1]+b[1]-h)/2,(a[2]+b[2])/2,r,h,t,n,q.setFromUnitVectors(up,delta.normalize()))
  }
  // One continuous skin along a curve, with shared rings at every bend.
  function tube(c,path,r,n=6,closed=false){
    const tint=tintOf(c),kind=kinds.get(c)??0,start=pos.length/3,len=path.length,rows=closed?len+1:len
    const at=i=>path[closed?(i+len)%len:min(len-1,max(0,i))],u=new T.Vector3(),w=new T.Vector3(),axis=new T.Vector3()
    for(let i=0;i<rows;i++){
      const p=at(i),a=at(i-1),b=at(i+1)
      axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      if(!i)u.set(0,1,0).cross(axis).lengthSq()<.02?u.set(1,0,0):0
      u.addScaledVector(axis,-u.dot(axis)).normalize()
      w.copy(axis).cross(u)
      for(let j=0;j<n;j++){
        const g=tau*j/n,k=cos(g),l=sin(g),R=typeof r==='function'?r(i/(rows-1),g):r
        const nx=u.x*k+w.x*l,ny=u.y*k+w.y*l,nz=u.z*k+w.z*l
        pos.push(p[0]+nx*R,p[1]+ny*R,p[2]+nz*R);norm.push(nx,ny,nz)
        color.push(tint.r,tint.g,tint.b);trait.push(kind,0,0)
        if(i){const o=start+(i-1)*n,e=(j+1)%n;idx.push(o+j,o+e,o+n+e,o+j,o+n+e,o+n+j)}
      }
    }
  }
  // A leaded pane. The shader draws the glazing from its local position.
  function pane(c,points,uv,type){
    const start=pos.length/3,tint=tintOf(c)
    points.forEach((p,i)=>{pos.push(...p);norm.push(0,0,1);color.push(tint.r,tint.g,tint.b);trait.push(uv[i][0],uv[i][1],type)})
    for(let i=1;i<points.length-1;i++)idx.push(start,start+i+1,start+i)
  }
  function finish(parent,name,material){
    const g=new T.BufferGeometry()
    for(const [k,a] of [['position',pos],['normal',norm],['color',color],['trait',trait]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
    g.setIndex(idx)
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    mesh.receiveShadow=!material.isMeshBasicMaterial
    parent.add(mesh)
    return mesh
  }
  return {box,pillar,rod,ball,facet,tube,pane,stamp,finish}
}
// Pointed outline of a window: left foot, over the point, right foot.
export function lancet(w,h,n=3){
  const rise=min(h*.45,w*2.1),base=h-rise,side=[]
  for(let i=0;i<=n;i++){const u=i/n;side.push([w*(1-u*u),base+rise*(1.61*u-.61*u*u)])}
  return [[-w,0],...side.map(([x,y])=>[-x,y]),...side.slice(0,-1).reverse(),[w,0]]
}
// Stone surround splayed back to the glass. `at` maps right, up and out.
function casement(k,lit,at,w,h,glass,{trim=edge,rim=.2,deep=.36,type=1,n=3}={}){
  const inner=lancet(w,h,n)
  lit.pane(glass,inner.map(([x,y])=>at(x,y,.04)),inner.map(([x,y])=>[x/w,y/w]),type)
  if(!rim)return
  const outer=lancet(w+rim,h+rim*1.5,n).map(([x,y])=>[x,y?y:-.02])
  for(let i=0;i<inner.length-1;i++){
    const [a,b,A,B]=[inner[i],inner[i+1],outer[i],outer[i+1]]
    k.facet(trim,at(...a,.03),at(...b,.03),at(...B,deep),at(...A,deep),[.95,.95,.16,.16])
    k.facet(slate,at(...A,deep),at(...B,deep),at(...B,-.1),at(...A,-.1))
  }
  const s=w+rim*1.7,e=deep+.14
  k.facet(trim,at(-s,0,e),at(s,0,e),at(s,.12,0),at(-s,.12,0),[.1,.1,.7,.7])
  k.facet(trim,at(-s,-.3,e),at(s,-.3,e),at(s,0,e),at(-s,0,e))
  k.facet(slate,at(-s*.9,-.62,0),at(s*.9,-.62,0),at(s,-.3,e),at(-s,-.3,e))
}
// Stepped stone pier leaning on a wall. Every ledge sheds the rain outward.
function buttress(k,at,half,foot,steps,rise=.9,tones=[stone,edge]){
  let y=foot
  steps.forEach(([d,top],i)=>{
    const next=steps[i+1]?.[0]??0,cap=top+rise
    k.facet(tones[0],at(-half,y,d),at(half,y,d),at(half,top,d),at(-half,top,d))
    for(const s of [-1,1]){
      const a=at(s*half,y,0),b=at(s*half,y,d),c=at(s*half,top,d),e=at(s*half,cap,next),f=at(s*half,cap,0)
      if(s>0){k.facet(tones[0],b,a,f,e);k.facet(tones[0],b,e,c)}
      else{k.facet(tones[0],a,b,e,f);k.facet(tones[0],b,c,e)}
    }
    const o=half+.07
    k.facet(tones[1],at(-o,top-.02,d+.1),at(o,top-.02,d+.1),at(o,cap,next),at(-o,cap,next))
    k.facet(tones[1],at(-o,top-.2,d+.1),at(o,top-.2,d+.1),at(o,top-.02,d+.1),at(-o,top-.02,d+.1))
    y=cap
  })
}
// Warm the stone around every flame once, so carving reads without lights.
export function firelight(mesh,torches){
  const cells=new Map(),key=(x,z)=>Math.floor(x/8)*999+Math.floor(z/8),{position:P,normal:N,trait:A}=mesh.geometry.attributes
  const indoors=(x,y,z)=>z<-16.1&&abs(x)<17.6&&y<32
  for(const [x,y,z,r,reach] of torches){
    const R=reach||6.5+3.4*r,t={x,y,z,R,power:reach?reach<5?.4:.8:.7+.45*r,room:indoors(x,y,z)}
    for(let i=-Math.ceil(R/8);i<=Math.ceil(R/8);i++)for(let j=-Math.ceil(R/8);j<=Math.ceil(R/8);j++){
      const k=key(x+i*8,z+j*8);cells.get(k)?.push(t)??cells.set(k,[t])
    }
  }
  for(let i=0;i<P.count;i++){
    const x=P.getX(i),y=P.getY(i),z=P.getZ(i),near=cells.get(key(x,z))
    if(!near)continue
    let sum=A.getY(i)
    const room=indoors(x,y,z)
    for(const t of near){
      const dx=t.x-x,dy=t.y+.4-y,dz=t.z-z,d=sqrt(dx*dx+dy*dy+dz*dz)
      if(d>=t.R||t.room!==room)continue
      const facing=(dx*N.getX(i)+dy*N.getY(i)+dz*N.getZ(i))/(d+.01)
      sum+=t.power*max(0,.22+.78*facing)*(1-d/t.R)**2
    }
    A.setY(i,min(1.5,sum))
  }
}

function storm(world,flash){
  const {scene,clock,tex}=world
  const sky=new T.Mesh(new T.SphereGeometry(450,32,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{noiseMap:{value:tex},t:clock,flash},
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec3 ray;uniform sampler2D noiseMap;uniform float t,flash;
    float cloud(vec2 p){return texture2D(noiseMap,p).r;}
    void main(){
      vec3 d=normalize(ray);
      float elevation=max(d.y,0.);
      vec2 p=d.xz*.08/(elevation+.11),wind=vec2(.004,.0014)*t;
      // Low scud crosses the moon faster than the high thunderheads.
      vec2 eddy=vec2(cloud(p*.41+wind*1.1),cloud(p*.57+wind.yx)-.51);
      vec2 bank=p+eddy*.061;
      float n=cloud(bank*.43+wind)*.57+cloud(bank*1.45+wind*1.6)*.28+cloud(p*4.3+wind*3.)*.15;
      float scud=cloud(p*.89-wind*.51+eddy*.043);
      vec3 moon=normalize(vec3(-.51,.47,-1.));
      float r=length(d-moon);
      vec3 c=mix(vec3(.48,.157,.22),vec3(.028,.023,.103),smoothstep(.01,.71,elevation));
      c+=vec3(.94,.198,.079)*exp(-6.*r);
      c+=vec3(1.,.56,.33)*(1.-smoothstep(.099,.101,r))*(.66+cloud(d.xy*.47)*.52+.16*cloud(d.xy*2.3));
      c+=vec3(.57,.205,.108)*exp(-abs(r-.1)*85.);
      float veil=smoothstep(.29,.68,n+.065*smoothstep(.12,.35,r)-.04*exp(-8.*r));
      c=mix(c,vec3(.019,.012,.053)+vec3(.078,.053,.105)*cloud(p*1.41+wind),veil);
      c+=vec3(.25,.12,.185)*max(0.,.55-abs(n-.51)*9.)*exp(-r*1.9);
      c=mix(c,vec3(.033,.023,.075),smoothstep(.53,.8,scud)*.78);
      c+=vec3(.18,.073,.059)*smoothstep(.39,.53,scud)*(1.-smoothstep(.53,.62,scud))*exp(-r*2.6);
      c+=flash*vec3(.32,.39,.62)*(.36+.64*cloud(p*.61+wind));
      gl_FragColor=vec4(mix(vec3(.146,.086,.20),c,smoothstep(-.045,.1,d.y)),1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.frustumCulled=false
  scene.add(sky)
  // Cooled plates ride on the melt. Their edges split, glow and close again.
  const chasm=new T.Mesh(new T.PlaneGeometry(1900,1900),new T.ShaderMaterial({
    uniforms:{noiseMap:{value:tex},t:clock},
    vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p;uniform sampler2D noiseMap;uniform float t;
    vec2 seat(vec2 c){return .12+.76*fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*4375.85);}
    vec4 plates(vec2 q){
      vec2 n=floor(q),f=q-n,to=vec2(0.),id=n;float a=9.,b=9.;
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
        vec2 g=vec2(float(i),float(j)),r=g+seat(n+g)-f;float d=dot(r,r);
        if(d<a){b=a;a=d;id=n+g;to=r;}else b=min(b,d);
      }
      return vec4(sqrt(b)-sqrt(a),fract(sin(dot(id,vec2(41.3,17.9)))*913.7),to);
    }
    void main(){
      vec3 eye=cameraPosition-p;float away=length(eye);
      vec2 q=p.xz+vec2(.17,.06)*t;
      float broad=texture2D(noiseMap,q*.0051).r,mid=texture2D(noiseMap,q*.027+broad*.12).r,fine=texture2D(noiseMap,q*.16).r;
      vec2 bent=q+vec2(mid-.5,broad-.5)*7.+vec2(fine-.5)*1.1;
      vec4 plate=plates(bent*.135);
      float rim=plate.x-.09*(fine-.45),soft=clamp(fwidth(bent.x)*.2+fwidth(bent.y)*.2,.0,.5);
      // Upwelling tears some of the crust open. Other places have long gone cold.
      float heat=smoothstep(.44,.68,broad+.22*(mid-.5)),pulse=.72+.28*sin(t*.7+plate.y*6.28);
      float open=.035+.12*heat*pulse;
      float crack=1.-smoothstep(open*.3,open+.07+soft,rim),core=(1.-smoothstep(0.,open*.75+soft,rim))*(1.-soft);
      float vein=(1.-smoothstep(.0,.035+soft*.2,abs(mid-.5+.16*(fine-.5))))*(.25+.75*heat);
      // Ropy folds and pits catch the violet sky on the raised plates.
      vec2 fold=plate.zw+vec2(fine,mid)*.5;
      float rope=.5+.5*sin(dot(fold,vec2(13.,17.))+fine*7.),shine=pow(1.-abs(eye.y)/away,3.);
      vec3 col=mix(vec3(.018,.011,.018),vec3(.075,.045,.062),fine*.7+rope*.3*(1.-soft*2.))*(.65+.6*plate.y);
      col*=.6+.55*smoothstep(.03,.24,rim);
      col+=vec3(.16,.075,.13)*shine*rope*.42;
      col+=vec3(.55,.045,.008)*(crack*.9+vein*.3+heat*.1)*pulse;
      col+=vec3(1.25,.24,.02)*crack*crack*(.35+.9*heat);
      col+=vec3(1.4,.66,.14)*core*core*(.12+.85*heat);
      col=mix(col,vec3(.17,.026,.018)+vec3(.62,.09,.01)*heat*(.35+vein),smoothstep(70.,230.,away)*.8);
      gl_FragColor=vec4(mix(col,vec3(.146,.086,.20),smoothstep(90.,420.,away)),1.);
      #include <colorspace_fragment>
    }`
  }))
  chasm.rotation.x=-PI/2;chasm.name='The melt'
  scene.add(chasm)
}

// Shared stone and light for the keep and its art layer.
export function surfaces(world){
  if(world.keep)return world.keep
  const flash={value:0}
  return world.keep={flash,torches:[],rock:masonry(world.tex,world.clock,flash),bright:glazing(world.tex,world.clock)}
}
function glazing(tex,clock){
  const material=new T.MeshBasicMaterial({vertexColors:true})
  material.onBeforeCompile=s=>{
    s.uniforms.rockTex={value:tex};s.uniforms.rainTime=clock
    s.vertexShader='attribute vec3 trait;varying vec3 cell;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncell=trait;')
    s.fragmentShader=`varying vec3 cell;uniform sampler2D rockTex;uniform float rainTime;
    float cut(float d,float w){return 1.-smoothstep(w*.55,w,abs(d));}
    float pick(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*4375.85);}
    `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(cell.z>.5){
        vec2 q=cell.xy;float soft=length(fwidth(q)),lead=0.,near=1.-smoothstep(.12,.5,soft);
        vec3 base=diffuseColor.rgb,c=base;
        vec3 ruby=vec3(.86,.022,.06),wine=vec3(.3,.008,.09),cobalt=vec3(.035,.13,.72),violet=vec3(.36,.05,.46),honey=vec3(1.,.5,.09);
        float glass=texture2D(rockTex,q*.21+base.rg).r;
        if(cell.z<1.5){
          // Diamond quarries between a jewelled border and small medallions.
          vec2 d=vec2(q.x*1.7+q.y*1.1,q.x*1.7-q.y*1.1),id=floor(d),f=abs(fract(d)-.5);
          float h=pick(id+floor(base.b*31.)),wide=.05+soft*.6;
          c=h<.42?base:h<.62?mix(base,wine,.75):h<.8?mix(base,honey,.7):mix(base,h<.9?cobalt:violet,.8);
          lead=cut(.5-max(f.x,f.y),wide);
          float edge=abs(q.x)-.76;
          if(edge>0.){float b=floor(q.y*1.6);c=mod(b,2.)<.5?ruby:mix(honey,base,.4);lead=cut(abs(fract(q.y*1.6)-.5)-.5,wide*1.5);}
          lead=max(lead,cut(edge,wide*.8));
          vec2 m=vec2(q.x,mod(q.y,3.1)-1.75);float r=length(m);
          if(r<.6){c=r<.2?honey*1.3:mod(floor(atan(m.y,m.x)*1.2732+.5),2.)<.5?mix(cobalt,violet,h*.4):mix(ruby,honey,.25);lead=max(cut(r-.6,wide),cut(r-.2,wide*.8));}
          c=mix(mix(base*.62,c,.4),c*(1.-.9*lead),near);
        }else{
          // The great rose: a slit eye, cobalt petals, roundels and ruby tongues.
          float r=length(q),a=atan(q.x,q.y)*1.9098593,s=floor(a),f=a-s-.5,odd=mod(s,2.),k,w=.012+soft*.55;
          if(r<.155){c=mix(honey*1.35,ruby,smoothstep(.05,.15,r));float slit=length(q*vec2(1.,.24));c*=smoothstep(.011,.024,slit);lead=cut(r-.155,w);}
          else if(r<.43){k=abs(f)-.4*sin(3.1416*pow((r-.155)/.275,.8));c=k<0.?mix(cobalt,vec3(.16,.42,1.),smoothstep(.2,.4,r)):mix(violet,ruby,odd*.6);lead=max(cut(k*r*.5,w),cut(r-.43,w));}
          else if(r<.7){float d=length(vec2(f*r*.5236,r-.565));c=d<.045?honey*1.25:d<.096?mix(ruby,vec3(1.,.13,.05),odd):mix(wine,violet,odd*.55);lead=max(max(cut(d-.096,w),cut(d-.045,w*.7)),cut(r-.7,w));}
          else{k=abs(f)-.45*sqrt(max(0.,(.965-r)/.265));c=k<0.?mix(ruby,honey,odd*.55+.3*smoothstep(.86,.72,r)):mix(cobalt,violet,.35);lead=max(cut(k*r*.5,w),cut(abs(f)*r*.5236,w*.7)*step(k,0.));}
          vec2 grid=vec2(r*17.,a*max(1.,floor(r*5.)));c*=mix(1.,.62+.76*pick(floor(grid)),near);
          c*=1.-.85*lead*mix(.35,1.,near);
        }
        // Uneven crown glass in front of moving candles.
        c*=(.62+.85*glass)*(1.02+.08*sin(rainTime*3.1+base.g*40.+q.y*.2));
        diffuseColor.rgb=c*1.12;
      }`)
  }
  return material
}
function masonry(tex,clock,flash){
  const material=new T.MeshLambertMaterial({vertexColors:true})
  material.userData.bump=1.25
  material.onBeforeCompile=s=>{
    s.uniforms.rockTex={value:tex}
    s.uniforms.rainTime=clock
    s.uniforms.stormFlash=flash
    s.vertexShader='attribute vec3 trait;varying vec3 wp,wn,made;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      made=trait;wp=(modelMatrix*vec4(position,1.)).xyz;wn=mat3(modelMatrix)*normal;`)
    s.fragmentShader='varying vec3 wp,wn,made;uniform sampler2D rockTex;uniform float rainTime,stormFlash;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 n=abs(wn),carve=vec3(0.);
      bool level=n.y>.72;
      vec2 p=level?wp.xz:vec2(n.x>n.z?wp.z:wp.x,wp.y),dent=vec2(0.);
      float kind=floor(made.x+.5),grain=texture2D(rockTex,p*.15).r,film=0.,gloss=.12;
      if(kind==1.){
        vec2 size=level?vec2(.71):vec2(.625,1.38),tile=p*size;
        float aa=1.-smoothstep(.09,.42,length(fwidth(tile)));
        if(level)tile.x+=.401*sin(floor(tile.y)*2.4);
        else tile.x+=.5*mod(floor(tile.y),2.);
        tile+=.06*(grain-.5);
        vec2 id=floor(tile),f=fract(tile)-.5,gap=(.5-abs(f))/size;
        float chip=texture2D(rockTex,p*.83+.3).r,tone=texture2D(rockTex,id*.039+.017).r,age=texture2D(rockTex,id*.071+.61).r;
        // Corners break away in chips, so no two joints are the same width.
        float joint=min(gap.x,gap.y)-.085*max(0.,chip-.44)-.03*smoothstep(.12,.0,max(gap.x,gap.y));
        float seam=(1.-smoothstep(.006,.032,joint))*aa,worn=(1.-smoothstep(.02,.115,joint))*aa;
        dent=(gap.x<gap.y?vec2(sign(f.x),0.):vec2(0.,sign(f.y)))*worn*.8;
        diffuseColor.rgb*=(.5+.5*grain+.95*(tone-.2))*(1.-.7*seam)*(1.+.3*worn*(1.-seam));
        diffuseColor.rgb*=mix(vec3(1.),age>.56?vec3(1.22,.98,.86):vec3(.86,.97,1.12),aa*.7);
        if(!level){
          // Rain drags soot down the face and leaves pale lime behind.
          float run=texture2D(rockTex,vec2(p.x*.23,p.y*.014)).r,lime=texture2D(rockTex,vec2(p.x*.61+.4,p.y*.032)).r;
          diffuseColor.rgb*=.68+.62*run;
          diffuseColor.rgb+=vec3(.045,.04,.05)*smoothstep(.57,.76,lime);
          diffuseColor.rgb*=wp.y>8.9?.7+.3*smoothstep(8.98,11.3,wp.y):1.;
          gloss=.2+.5*smoothstep(.5,.7,run);
        }else{gloss=.3;if(abs(wp.y-9.)>.01)diffuseColor.rgb*=.72;}
        if(wn.y>.99&&abs(wp.y-9.)<.001&&wp.z>-12.){
          float wet=texture2D(rockTex,wp.xz*vec2(.013,.021)).r;
          film=smoothstep(.41,.56,wet*.72+grain*.24+tone*.09)*(1.-.8*seam);
          diffuseColor.rgb*=1.-.4*film;dent*=1.-.7*film;
        }
      }else if(kind==2.){
        // Hand-cut slates overlap downhill. A few have slipped.
        vec2 tile=p*vec2(1.5,1.9);float aa=1.-smoothstep(.12,.5,length(fwidth(tile)));
        float row=floor(tile.y);tile.x+=.5*mod(row,2.)+.16*sin(row*5.1);
        vec2 id=floor(tile),f=fract(tile);
        float tone=texture2D(rockTex,id*.043).r,lip=f.y-.07-.16*tone-.12*pow(abs(f.x-.5)*2.,3.);
        diffuseColor.rgb*=(.45+1.15*tone+.35*grain)*mix(1.,.4+.6*smoothstep(-.02,.1,lip),aa)*mix(1.,.55+.45*smoothstep(0.,.05,min(f.x,1.-f.x)),aa);
        dent.y=-.55*(1.-smoothstep(.0,.2,abs(lip)))*aa;gloss=.55*tone+.2;
      }else if(kind==3.){
        vec2 q=vec2(p.x+.35*sin(p.y*.7),p.y);
        float a=texture2D(rockTex,q*vec2(.92,.13)).r,b=texture2D(rockTex,q*vec2(.92,.13)+vec2(.035,0.)).r;
        float split=smoothstep(.56,.4,a);
        diffuseColor.rgb*=(.55+1.05*a)*(1.-.5*split);
        diffuseColor.rgb+=vec3(.03,.038,.03)*smoothstep(.55,.75,grain)*max(0.,wn.y+.4);
        dent.x=(b-a)*7.;gloss=.55;
      }else if(kind==4.){
        float pit=texture2D(rockTex,p*.67).r,rust=smoothstep(.5,.72,pit*.6+grain*.45);
        // Brass and copper have gone brown, with green in the pits.
        float bronze=step(diffuseColor.b*1.7,diffuseColor.r);
        diffuseColor.rgb*=(.5+.75*pit)*(1.-.34*bronze);
        diffuseColor.rgb=mix(diffuseColor.rgb,bronze>.5?vec3(.05,.085,.075):vec3(.085,.034,.022),rust*(.45+.25*bronze));
        gloss=1.-.7*rust;
      }else if(kind==5.){
        float fold=sin(p.x*7.+2.6*texture2D(rockTex,vec2(p.x*.2,p.y*.021)).r*4.),weave=sin(p.x*96.)*sin(p.y*96.)*(1.-smoothstep(.01,.03,fwidth(p.x)));
        diffuseColor.rgb*=(.78+.3*fold+.09*weave)*(.7+.6*grain);dent.x=.45*cos(p.x*7.)*step(n.y,.7);gloss=.06;
      }else if(kind==6.){
        float bed=texture2D(rockTex,vec2(p.x*.006,p.y*.021+p.x*.004)).r,split=texture2D(rockTex,p*vec2(.041,.009)).r;
        diffuseColor.rgb*=(.35+1.25*bed)*(.2+1.5*split)*(.75+.5*grain);dent=vec2(split-.5,bed-.5)*2.2;
      }else if(kind==7.){
        // Carved figures: soot in the hollows, lime where the rain lands.
        float worn=texture2D(rockTex,p*.55).r;
        diffuseColor.rgb*=(.3+.5*worn+.25*grain)*(.72+.4*wn.y);dent=vec2(worn-.5,grain-.5)*.8;gloss=.35;
      }else diffuseColor.rgb*=.77+.45*grain;
      carve=level?vec3(dent.x,0.,dent.y):n.x>n.z?vec3(0.,dent.y,dent.x):vec3(dent.x,dent.y,0.);
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=normalize(normal+(viewMatrix*vec4(carve,0.)).xyz);
    `).replace('#include <opaque_fragment>',`
      {
        // The keep stands against the moon. The burning gorge and the torn
        // cloud behind the traveller open up the side that faces the bridge.
        vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz),V=normalize(cameraPosition-wp),L=normalize(vec3(.46,.42,.86));
        float room=step(wp.z,-16.2)*step(abs(wp.x),17.6)*step(wp.y,32.),face=dot(N,L);
        float band=smoothstep(.04,.2,face)*.42+smoothstep(.4,.56,face)*.38+smoothstep(.72,.84,face)*.2;
        outgoingLight+=diffuseColor.rgb*mix(vec3(.68,.44,.6),vec3(.3,.19,.24),room)*band*(1.-.55*(1.-smoothstep(5.,9.,wp.y)));
        outgoingLight+=diffuseColor.rgb*room*vec3(.34,.13,.09)*(.6-.4*N.y);
        float glint=pow(max(0.,dot(reflect(-V,N),L)),14.)*gloss;
        outgoingLight+=(diffuseColor.rgb*2.2+.018)*vec3(1.,.72,.8)*glint*(1.-.6*room);
        float fire=made.y*(.93+.07*sin(rainTime*7.3+wp.x*.7+wp.z*.4));
        float pale=dot(diffuseColor.rgb,vec3(.34,.5,.16));
        outgoingLight+=(mix(diffuseColor.rgb,vec3(pale),.55)+.01)*vec3(2.3,.92,.27)*fire*(kind==4.?.42:1.)*(.75+.5*dot(N,normalize(wn)));
        // The melt lights walls and rocks from below.
        float deep=(1.-smoothstep(6.6,9.,wp.y))+.35*smoothstep(130.,170.,length(wp.xz))*exp(-max(0.,wp.y)*.05);
        if(deep>0.){
          float swell=texture2D(rockTex,wp.xz*.021+vec2(.012*rainTime,-.02*rainTime)).r;
          float glow=(exp(-max(0.,wp.y)*.42)*2.1+.13)*(.45+1.1*swell)*(.62-.5*N.y);
          outgoingLight+=(pale*3.4+.014)*vec3(1.,.235,.035)*glow*deep;
        }
      }
      if(film>0.){
        vec3 view=normalize(cameraPosition-wp);
        float grazing=pow(1.-abs(view.y),2.);
        // Concentric waves break the torch reflections into little streaks.
        vec2 cell=wp.xz*1.75;
        vec3 drop=texture2D(rockTex,floor(cell)*.061).rgb;
        float age=fract(rainTime*(.74+.41*drop.g)+drop.b*8.);
        float ripple=length(fract(cell)-.5+(drop.gb-.5)*.31)-.319*age;
        float ring=(1.-smoothstep(.003,.032,abs(ripple)))*(1.-age),near=1.-smoothstep(9.,28.,length(cameraPosition-wp));ring*=near;
        float sway=.54*(grain-.5)+.04*sin(rainTime*3.+wp.z*13.+grain*11.)*near+ring*.158;
        vec3 reflected=vec3(.034,.034,.075)+vec3(.12,.045,.075)*grazing;
        if(view.z>0.){
          // Mirror the front of the keep: dark towers, lit glass, open sky.
          float reach=(wp.z+12.9)/max(.02,view.z);
          vec2 hit=vec2(wp.x-view.x*reach+sway*reach*.034,9.+view.y*reach*(1.+.5*(grain-.5)+.1*sin(wp.z*31.+grain*17.+rainTime*2.)));
          float top=33.+31.*exp(-hit.x*hit.x*.0011)+9.*sin(hit.x*.41)*sin(hit.x*.17+1.);
          reflected+=vec3(.25,.105,.16)*smoothstep(-2.,7.,hit.y-top)*exp(-max(0.,hit.y-top)*.018);
          float pane=texture2D(rockTex,vec2(floor(hit.x*.42)*.137,.31)).g;
          reflected+=mix(vec3(.4,.035,.06),vec3(.42,.17,.05),step(.86,pane))*step(.72,pane)*smoothstep(12.,17.,hit.y)*(1.-smoothstep(top-14.,top-5.,hit.y))*smoothstep(.5,.2,abs(fract(hit.x*.42)-.5));
          float rose=length(hit-vec2(0.,31.));
          reflected+=(mix(vec3(.25,.3,1.),vec3(1.05,.08,.13),smoothstep(1.4,3.2,rose)))*(1.-smoothstep(3.,7.4,rose))*(.35+1.1*grain)*.8;
        }
        vec2 ray=wp.xz-view.xz*2.8/max(.061,view.y);ray.x+=sway;
        vec2 gap=ray.y>24.?vec2(abs(ray.x)-4.87,ray.y-35.):vec2(abs(ray.x)-6.15,ray.y+7.);
        float pace=ray.y>24.?11.4:10.;
        gap.y-=pace*clamp(floor(gap.y/pace+.5),0.,ray.y>24.?4.:2.);
        gap*=vec2(1.17,.324);
        reflected+=vec3(1.,.204,.035)*(1.1+grain)/(1.+dot(gap,gap)*1.46);
        reflected+=vec3(.08,.07,.1)*ring+vec3(.16,.21,.4)*stormFlash;
        outgoingLight=mix(outgoingLight,outgoingLight*.55+reflected,film*(.3+.62*grazing));
      }
      #include <opaque_fragment>
    `)
  }
  return material
}

// A burnt-down candle in its own spilled wax.
export function candle(k,lit,x,y,z,r,h,tone=0xb98f6d){
  const n=7,rings=[[2.5,0],[2,.012],[1.2,.028],[1,.06],[.92,h*.6],[1,h-.012],[.7,h],[.2,h-.014]]
  for(let i=0;i<rings.length-1;i++){
    const [a,b]=rings[i],[c,d]=rings[i+1]
    k.pillar(tone,x,y+min(b,d),z,r*(d<b?c:a),max(.004,abs(d-b)),r*(d<b?a:c),n,x*9,1,true)
  }
  for(let i=0;i<2;i++){
    const a=x*17+i*2.6,l=h*(.3+.3*abs(sin(a))),s=[r*.98*sin(a),r*.98*cos(a)]
    k.tube(tone,[[x+s[0]*.8,y+h,z+s[1]*.8],[x+s[0]*1.06,y+h-.03,z+s[1]*1.06],[x+s[0]*1.05,y+h-l,z+s[1]*1.05]],t=>r*(.12+.12*t),4)
  }
  k.rod(0x1a1210,[x,y+h-.02,z],[x,y+h+.02,z],.004,3)
  lit.rod(0xff9a3a,[x,y+h+.012,z],[x,y+h+.034,z],.007,5,.017)
  lit.rod(0xffd98c,[x,y+h+.034,z],[x,y+h+.1,z],.017,5,.001)
}

export function build(world){
  const {scene,block,sun}=world
  const reduce=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  let seed=931
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const {flash,rock,bright,torches}=surfaces(world),built=[],lean=world.mobile
  storm(world,flash)
  let k=workshop(),lit=workshop()
  function commit(name,shadows=false){
    const mesh=k.finish(scene,name,rock)
    mesh.castShadow=shadows
    built.push(mesh)
    lit.finish(scene,name+' lights',bright)
    k=workshop();lit=workshop()
  }
  const sides=[-1,1]
  const orbit=(x,y,z,r,a)=>[x+r*sin(a),y,z+r*cos(a)]
  function loop(kit,c,fn,size,n=32){
    kit.tube(c,Array.from({length:n},(_,i)=>fn(i*tau/n)),size,5,true)
  }
  function wall(x,z,u,v,r=.54){
    const count=Math.ceil(Math.hypot(u-x,v-z)/r)
    for(let i=0;i<=count;i++)block(x+(u-x)*i/count,z+(v-z)*i/count,r)
  }
  // One piece of masonry for each level terrace. The bridge runs through
  // the middle of the court's south wall, flush with the tiled courtyard.
  k.box(stone,0,-1,-27,124,20,114)
  // The causeway stands on eight piers. Its open arches let the glow of the
  // gorge through, and cutwaters split the drifting crust upstream.
  k.box(slate,0,8.35,57,12,1.3,54)
  const bay=54/7,pier=1.22
  for(let i=0;i<8;i++){
    const z=30+i*bay
    k.box(slate,0,-1.2,z,12,17.8,pier*2)
    for(const s of sides){
      const at=(u,y,d)=>[s*(6+d),y,z-s*u]
      buttress(k,at,.93,-3,[[2.1,1.7],[1.2,4.6],[.5,7]],.8)
      k.box(edge,s*6.12,7.74,z,.5,.3,pier*2+.3)
    }
    if(i===7)continue
    const curve=[],n=lean?4:7,wide=bay/2-pier,mid=z+bay/2
    for(let j=-n;j<=n;j++){const u=1-abs(j)/n;curve.push([mid+Math.sign(j)*wide*(1-u*u),2.1+4.7*(1.61*u-.61*u*u)])}
    curve.unshift([mid-wide,-3]);curve.push([mid+wide,-3])
    for(let j=0;j<curve.length-1;j++){
      const [a,h]=curve[j],[b,g]=curve[j+1]
      k.facet(stone,[-6,h,a],[-6,g,b],[6,g,b],[6,h,a])
      if(j&&j<curve.length-2)for(const s of sides){
        const f=[[s*6,h,a],[s*6,g,b],[s*6,7.75,b],[s*6,7.75,a]]
        k.facet(slate,...(s>0?f.reverse():f))
      }
    }
    for(const s of sides)k.tube(edge,curve.slice(1,-1).map(([a,h])=>[s*6.05,h,a]),.21,5)
  }
  // The court's outer wall. A battered foot, stepped piers and two courses.
  for(const s of sides){
    const front=(u,y,d)=>[s*34+u,y,30+d],side=(u,y,d)=>[s*(62+d),y,-27-s*u]
    for(const [at,wide,gap] of [[front,28,8],[side,57,14.25]]){
      k.facet(slate,at(-wide,-2,1.5),at(wide,-2,1.5),at(wide,2.2,.5),at(-wide,2.2,.5))
      k.facet(edge,at(-wide,2.2,.5),at(wide,2.2,.5),at(wide,2.7,0),at(-wide,2.7,0))
      k.facet(slate,at(-wide,6.5,0),at(wide,6.5,0),at(wide,6.9,.34),at(-wide,6.9,.34))
      k.facet(edge,at(-wide,6.9,.34),at(wide,6.9,.34),at(wide,7.25,.34),at(-wide,7.25,.34))
      k.facet(edge,at(-wide,7.25,.34),at(wide,7.25,.34),at(wide,7.5,0),at(-wide,7.5,0))
      for(let u=-wide;u<=wide+.01;u+=gap){
        buttress(k,(a,y,d)=>at(u+a,y,d),1.05,-3,[[2.7,1.9],[1.6,4.7],[.62,7.1]],.95)
        if(u>=wide-.01)continue
        // Drains and slit vents between the piers, stained by the heat.
        const m=u+gap/2,vent=(a,y,d)=>at(m+a,3.4+y,d)
        casement(k,lit,vent,.55,2.5,0x3a0c0c,{trim:stone,rim:.3,deep:.42,type:0,n:2})
      }
    }
  }
  // The gargoyles are carved into the parapet piers. Their open mouths
  // double as spouts, with brass collars at the end of the roof drains.
  function gargoyle(x,z,h,s,variant){
    const theta=-s*(.66+.17*variant),c=cos(theta),a=sin(theta)
    const p=(u,y,d)=>[x+h*(u*c+d*a),9.99+h*y,z+h*(-u*a+d*c)]
    const carve=(tint,b,t,r,R,n=7)=>k.rod(tint,p(...b),p(...t),r*h,n,R*h)
    const base=0x5b5667,ridge=0x91899a,dark=0x252433
    k.pillar(slate,x,9.66,z,h*.62,.284,h*.81,8,theta)
    k.pillar(copper,x,9.923,z,h*.811,.075,h*.813,8,theta)
    carve(base,[0,.01,-.23],[0,.92,.057],.444,.339,9)
    carve(slate,[0,.49,.13],[0,1.018,.35],.299,.308,8)
    carve(base,[0,.97,.087],[0,1.17,.51],.344,.314,9)
    carve(ridge,[0,1.05,.25],[0,1.31,.448],.182,.135)
    carve(base,[0,1.018,.366],[0,.919,.905],.269,.19,8)
    carve(copper,[0,.927,.828],[0,.903,.94],.217,.221,8)
    carve(dark,[0,.903,.94],[0,.894,.969],.149,.15,8)
    carve(ridge,[0,.749,.431],[0,.723,.879],.159,.078)
    for(const i of sides){
      const earH=1.841+.163*variant
      carve(base,[.173*i,1.219,.187],[.36*i,1.476,-.08],.167,.111)
      carve(ridge,[.36*i,1.476,-.08],[.416*i,earH,-.167],.129,.003)
      carve(ridge,[.078*i,1.138,.602],[.391*i,1.321,.318],.092,.051)
      carve(dark,[.132*i,1.067,.578],[.337*i,1.167,.412],.068,.054)
      lit.rod(0xff643b,p(.156*i,1.07,.621),p(.328*i,1.169,.452),.046*h,6,.006)
      carve(ridge,[.14*i,.87,.827],[.14*i,.631,.797],.058,.004,6)
      carve(slate,[.316*i,.647,-.063],[.42*i,.199,.321],.163,.102)
      carve(base,[.42*i,.209,.321],[.344*i,.089,.609],.124,.143)
      for(let j=-1;j<=1;j++){
        const u=.36*i+j*.091
        carve(ridge,[u,.138,.527],[u,-.044,.763],.064,.016,5)
      }
      // Recessed webs between the wing bones, visible from both approaches.
      const fan=[[.323,.902,-.02],[.802,1.478,-.39],[1.21,1.62+variant*.257,-.68],
        [1.119,1.075,-.596],[1.13,.667,-.469],[.833,.537,-.274],[.773,.244,-.213],[.37,.233,-.058]]
      const hub=p(.496*i,.854,-.211)
      for(let j=0;j<fan.length;j++){
        const A=fan[j],B=fan[(j+1)%fan.length]
        const l=p(A[0]*i,A[1],A[2]),r=p(B[0]*i,B[1],B[2])
        k.facet(slate,hub,l,r)
        k.facet(base,hub,r,l)
        k.rod(j<2?ridge:base,l,r,h*(j<2?.078:.047),5,h*.039)
        if(j%2===0)k.rod(edge,hub,l,h*.069,5,h*.014)
      }
    }
    for(let i=0;i<4;i++)carve(ridge,[0,.594+i*.184,-.205],[0,.784+i*.194,-.569],.13,.013)
    block(x,z,.798*h)
  }
  for(const s of sides){
    k.box(edge,s*5.74,9.29,57,.5,.58,54)
    wall(s*5.72,30,s*5.72,84,.3)
    k.box(edge,s*34,9.3,29.55,55.8,.6,.83)
    wall(s*6.2,29.55,s*62,29.55,.45)
    k.box(stone,61*s,10.1,8,1.8,2.2,42)
    wall(61*s,-14,61*s,30,1)
    k.box(stone,s*5.739,9.61,57,.547,.12,54)
    k.box(copper,s*5.474,9.518,57,.057,.06,54)
    for(let j=0;j<=13;j++){
      const z=31+j*3.8
      k.box(slate,5.65*s,9.43,z,.76,.86,.76)
      k.box(edge,5.65*s,9.75,z,.862,.126,.862)
      if(j===0||j===5||j===8||j===12)gargoyle(s*5.65,z,j===0?1.26:j===8?1.09:.873,s,j%3)
      else{
        k.pillar(copper,5.65*s,9.86,z,.42,.33,.161,4,PI*.25)
        k.pillar(gold,5.65*s,10.19,z,.169,.195,0,4,PI*.25)
      }
      if(j===13)continue
      const f=t=>[5.65*s,9.956-.206*sin(t*PI),z+t*3.8]
      k.tube(iron,Array.from({length:7},(_,n)=>f(n/6)),.038,5)
    }
    // Wind has swept fallen leaves and chips of slate into the gutters.
    // The raised midrib gives each leaf a different edge in the firelight.
    for(let i=0;i<186;i++){
      const n=i*79.4+17*s,z=31+52*(.5+.5*sin(n*8.49))
      const x=s*(5.19-.44*cos(n*13.6)-sin(n*4.46)**2*(.76+.56*sin(z)))
      const size=.036+.063*(.5+.5*cos(n*1.79))
      const p=(a,b,h)=>[x+size*(a*cos(n)-b*sin(n)),9.007+size*h,z+size*(a*sin(n)+b*cos(n))]
      const c=i%3===0?0x9e5934:i%4===1?0x693028:0x585263
      const r=p(0,-.11,.38)
      k.facet(c,p(-.37,.14,0),r,p(0,-1,.037))
      k.facet(c,p(0,-1,.037),r,p(.47,.18,.026))
      k.facet(c,p(.47,.18,.026),r,p(0,1.12,.079))
      k.facet(c,p(0,1.12,.079),r,p(-.37,.14,0))
    }
  }
  wall(-6,83.65,6,83.65,.41)
  k.box(stone,0,9.48,83.65,12,.96,.8)
  // A broken ring of volcanic crags beyond the luminous gorge. Ridges run
  // from foot to summit, so the moon catches a different edge on each.
  const crag=i=>shape('crag'+i+lean,()=>{
    const n=lean?10:15,rows=lean?5:8,g=new T.CylinderGeometry(.02,1,1,n,rows,true),p=g.attributes.position
    for(let j=0;j<p.count;j++){
      const t=p.getY(j)+.5,a=Math.atan2(p.getX(j),p.getZ(j)),f=1-t
      const ridge=(1-abs(sin(a*1.5+i*1.7+t*1.6)))**1.5*.72+(1-abs(sin(a*3.5-i*2.3+t*3.1)))*.3
      // Shoulders and gullies break the cone at uneven heights.
      const r=(f**1.2*(.4+ridge)+.015)*(1+.24*sin(t*13+i*2+a*3))
      p.setXYZ(j,r*sin(a)+.3*t*sin(i*2.4),t-.05*sin(a*4+i)*f,r*cos(a)+.24*t*cos(i*1.9))
    }
    g.computeVertexNormals();return g
  })
  for(let i=0;i<104;i++){
    const a=tau*i/104,d=178+rand()*200,x=d*sin(a),z=d*cos(a)-20
    const h=60+rand()**2*112,r=26+rand()*34
    k.stamp(rockTone,crag(i%5),x,-30,z,r,h,r*(.7+rand()*.6),a*7)
  }
  function brazier(x,z,y=9,r=1){
    for(const [a,b,c,d,col] of [[0,.27,.53,.53,slate],[.27,.17,.56,.35,edge],[.44,.85,.32,.205,iron],[1.29,.15,.31,.36,gold],[1.44,.49,.23,.58,copper],[1.93,.095,.62,.62,gold]]){
      k.pillar(col,x,y+a*r,z,c*r,b*r,d*r,8)
    }
    for(let i=0;i<8;i++)k.rod(iron,orbit(x,y+1.61*r,z,.36*r,i*PI/4),orbit(x,y+2.27*r,z,.66*r,i*PI/4),.066*r,5,.008)
    if(z>=30){
      for(const [a,b,R,c] of [[.123,.071,.568,edge],[.532,.099,.368,copper],[1.14,.048,.281,gold],[1.222,.032,.286,gold],[1.733,.069,.47,iron]]){
        k.pillar(c,x,y+a*r,z,R*r,b*r,R*r,8)
      }
      for(let i=0;i<8;i++){
        const a=i*PI/4+PI/8
        const p=(e,b)=>orbit(x,y+b*r,z,e*r,a)
        k.rod(copper,p(.322,.485),p(.241,1.15),.038*r,5,.027*r)
        k.rod(gold,p(.413,1.81),p(.476,1.81),.051*r,6,.03*r)
        k.rod(iron,p(.238,1.51),p(.392,1.812),.092*r,5,.037*r)
        lit.rod(0xff6026,p(.196,.82),p(.284,.82),.053*r,6)
      }
    }
    lit.pillar(flame,x,y+1.99*r,z,.57*r,.12*r,.32*r)
    torches.push([x,y+2*r,z,r])
    block(x,z,r*.64)
  }
  // An iron cresset on a bracket, high enough to clear the travellers.
  function sconce(x,y,z){
    k.box(iron,x,y-.35,z+.1,.34,1.3,.14)
    k.tube(iron,[[x,y-.8,z+.15],[x,y-.72,z+.55],[x,y-.3,z+.82]],.07,5)
    k.pillar(iron,x,y-.3,z+.82,.17,.42,.36,7)
    k.pillar(gold,x,y+.08,z+.82,.38,.07,.38,7)
    lit.pillar(flame,x,y+.15,z+.82,.3,.06,.18,7)
    torches.push([x,y+.2,z+.95,.62,0,1])
  }
  for(const s of sides){
    for(let z=35;z<81;z+=11.4)brazier(s*4.87,z,9,1.08)
    for(let z=-7;z<=15;z+=10)brazier(s*6.15,z)
  }
  commit('Blackstone bridge')
  // Octagonal belfries. The windows sit on the flats of the tower, with
  // a stone surround and two lights divided by an iron mullion.
  function tower(x,z,r,h,base=4,minor=false){
    const n=minor?8:12
    const summit=h-r*(minor?2.9:3.15)
    const stem=summit-base
    const ring=(c,y,R,H,U=R,rows=1)=>k.pillar(c,x,y,z,R,H,U,n,PI/n,rows)
    const forward=z>-24
    ring(stone,base,r,stem,r,forward?minor?3:lean?8:14:1)
    if(minor&&z>-13){
      // Bartizans grow from the wall on corbels.
      for(let i=0;i<4;i++)k.pillar(i%2?edge:slate,x,base-(i+1)*.82,z-.34*i,r*(.94-.24*i),.82,r*(1.2-.24*i),n,PI/n)
      ring(edge,base,r*1.24,.3,r*1.24)
    }else ring(slate,base,r*1.27,min(9,stem*.34),r,forward?4:1)
    ring(slate,summit-r*.69,r*1.02,.39*r,r*1.19)
    ring(edge,summit-r*.33,r*1.2,r*.13)
    ring(iron,summit-r*.2,r*1.16,r*.21)
    ring(roof,summit,r*1.22,h-summit-r*.82,r*.145)
    ring(copper,h-r*.878,r*.191,r*.158)
    ring(gold,h-r*.72,r*.116,r*.72,0)
    if(!minor){
      const grand=r>7||abs(x)<16
      const lead=grand?0x978693:edge
      // Carved brackets carry the overhanging wall walk.
      if(z>-52)for(let i=0;i<n*2;i++){
        const a=(i+.5)*PI/n
        k.box(edge,...orbit(x,summit-r*.5,z,r*1.1,a),r*.12,r*.34,r*.3,a)
      }
      ring(lead,summit+.012*r,1.237*r,.052*r,r*1.201)
      ring(iron,h-r*.75,.163*r,.149*r,.119*r)
      if(grand){
        // A broken crown of satellite needles and patinated copper eaves.
        ring(lead,h-r*.62,.137*r,.039*r,.137*r)
        ring(iron,h-r*.31,.082*r,.796*r,0)
        for(let j=0;j<6;j++){
          const a=j*tau/6+PI/n
          const [u,,v]=orbit(x,0,z,r*1.059,a)
          const finial=(j%3===1?1.55:1.19)*r
          k.pillar(slate,u,summit-r*.19,v,r*.207,r*.565,r*.147,6)
          k.pillar(copper,u,summit+r*.349,v,r*.196,r*.06,r*.192,6)
          k.pillar(iron,u,summit+r*.401,v,r*.218,finial*.61,0,6)
          k.pillar(gold,u,summit+r*.401+finial*.48,v,r*.051,finial*.224,0,6)
          const p=(a,b)=>orbit(x,summit+r*b,z,r*a,PI/n+j*tau/6)
          k.rod(lead,p(1.054,.396),p(.643,1.04),.081*r,5,.028*r)
        }
      }
      for(let j=1;j<=4;j++){
        const y=summit+(h-summit-r*.82)*j/5
        ring(iron,y,r*(1.255-.215*j),r*.069,r*(1.216-.215*j))
        if(grand||j===1)ring(j%2?0x925e5a:lead,y+.011*r,r*(1.258-.215*j),r*.011,r*(1.251-.215*j))
      }
      for(let i=0;i<n;i++){
        const a=i*tau/n+PI/n
        k.rod(i%2?iron:copper,orbit(x,summit+.03,z,r*1.22,a),orbit(x,h-r*.8,z,r*.146,a),.058,5)
        const [u,,v]=orbit(x,0,z,r,a)
        k.pillar(slate,u,base,v,r*.113,stem-r*.54,r*.09,6)
        k.pillar(copper,u,summit-r*.65,v,r*.14,r*.21,r*.19,6)
        k.pillar(iron,u,summit-r*.44,v,r*.19,r*1.17,0,6)
      }
    }
    const floors=max(1,Math.floor((stem-3)/(minor?5.4:8)))
    for(let j=0;j<floors;j++){
      const y=summit-r*.94-j*((stem-r*.75)/floors)
      const hh=min((stem-r)/floors*.61,r*.9)
      if(!minor&&y-hh<base+min(9,stem*.34)*.8)continue
      ring(edge,y-hh-.21,r*1.049,.21)
      for(let i=0;i<n;i++){
        const a=i*tau/n,d=r*cos(PI/n),w=minor?r*.29:r*.21
        const p=(dx,dy,dz)=>[x+(d+dz)*sin(a)+dx*cos(a),y+dy,z+(d+dz)*cos(a)-dx*sin(a)]
        const dark=rand()<=.2,tint=dark||rand()>.23?ember:flame,back=cos(a)<-.29||z<-55&&abs(x)>14
        // Deep stone reveals keep the glass out of the rain.
        const glass=dark?0x24172f:tint===flame?0xff9a35:abs(i*17.1+j*1.13+x*.93+z*.44)%7<1.3?0x5b63d8:abs(i*7.3+j*3.1+x)%5<1.7?0xf2503a:0xc91f3f
        casement(k,lit,(u,v,o)=>p(u,v-hh,o),w*.62,hh,glass,{rim:back?0:w*.24,deep:.16+r*.034,type:dark?0:1,n:minor||lean?2:3,trim:edge})
        if(!minor&&!back)k.box(iron,...p(0,-hh*.55,.07),.07,hh*.86,.06,a)
      }
    }
  }
  const piers=[30.7,36.5,49.5,54.9]
  tower(0,-57,10.8,104,30)
  for(const s of sides){
    tower(s*12,-59,5.4,s===1?76:63,30)
    tower(s*23,-47,9,s===1?89:69)
    tower(s*35,-58,7,s===1?68:78)
    tower(s*47,-41,8,s===1?72:51)
    tower(s*58,-31,6.8,s===1?55:62)
    tower(s*60,-8,4.4,41)
    tower(s*10.9,-16.6,5.6,58)
    tower(s*25,-16,5.1,49)
    tower(s*43,-19,5.9,42)
    for(let i=0;i<8;i++){
      const x=20+rand()*44,z=-23-rand()*50
      tower(s*x,z,2+rand()*2,37+rand()*26,20,true)
    }
    for(const x of piers)tower(s*x,-12,1.9,32+rand()*6,20,true)
    k.box(stone,s*41,13,-47,47,32,64)
    k.box(slate,s*34.75,17,-16.3,55.5,28,5)
    k.box(edge,s*34.75,28.72,-16.3,55.5,.61,5.9)
    k.box(slate,s*34.75,30.33,-16.3,56,1.2,6.21)
    wall(7*s,-12.7,62*s,-12.7,1.43)
    wall(8.95*s,-14.9,60*s,-14.9,2.5)
    for(let x=9;x<62;x+=2.6)k.box(stone,x*s,31.74,-16.3,1.65,1.73,6)
    // The face of the curtain wall is fine enough to hold pools of firelight.
    const turn=(u,y,d)=>[u,y,-13.8+d]
    const cols=lean?14:26,rows=lean?6:11
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const a=8+54*i/cols,b=8+54*(i+1)/cols,h=9+21.7*j/rows,g=9+21.7*(j+1)/rows
      const q=[turn(s*a,h,.03),turn(s*b,h,.03),turn(s*b,g,.03),turn(s*a,g,.03)]
      k.facet(slate,...(s>0?q:q.reverse()))
    }
    const span=(c,y,g,d,e)=>{
      const q=[[s*8,y,-13.8+d],[s*62,y,-13.8+d],[s*62,g,-13.8+e],[s*8,g,-13.8+e]]
      k.facet(c,...(s>0?q:[q[1],q[0],q[3],q[2]]))
    }
    span(slate,9,10.5,.8,.62);span(edge,10.5,10.85,.62,.02)
    span(stone,26.55,26.9,.02,.4);span(edge,26.9,27.2,.4,.4);span(edge,27.2,27.5,.4,.02)
    for(let x=9;x<62;x+=lean?1.9:1.27)k.box(stone,x*s,28.05,-13.5,.4,.72,.62)
    for(const [i,x] of [18.2,33.6,52.2].entries()){
      // Two tall lights under one arch, with a round opening in the head.
      const at=(u,y,d)=>[x*s+u,13.7+y,-13.78+d]
      casement(k,lit,at,1.36,11.6,i%2?0xd22440:0xb02a55,{rim:.42,deep:.86,n:lean?4:6})
      k.box(edge,x*s,18,-13.62,.2,8.4,.3)
      for(const h of [2.9,5.7])k.box(slate,x*s,13.7+h,-13.66,2.72,.13,.16)
      for(const j of sides){
        const head=[];for(let n=0;n<=8;n++){const u=1-abs(n-4)/4;head.push(at(j*.68+(n<4?-1:1)*.62*(1-u*u),7+1.75*(1.61*u-.61*u*u),.17))}
        k.tube(edge,head,.1,5)
      }
      loop(k,edge,a=>at(.56*sin(a),9.35+.56*cos(a),.17),.1,lean?10:16)
      for(let n=0;n<4;n++){const a=n*PI/2+PI/4;k.rod(edge,at(.2*sin(a),9.35+.2*cos(a),.17),at(.54*sin(a),9.35+.54*cos(a),.17),.05,4)}
      const hood=lancet(1.98,12.45,5).slice(1,-1).map(([u,y])=>at(u,y,.86))
      k.tube(copper,hood,.12,5)
    }
    for(const x of piers)sconce(x*s,11.75,-8.2)
    for(const [x,z,r] of [[10.9,-16.6,6.8],[25,-16,6.25],[43,-19,6.9],[60,-8,5.5]])block(s*x,z,r)
    for(const u of piers){
      const at=(a,y,d)=>[u*s+a,y,-13.8+d]
      buttress(k,at,.98,9,[[5.6,12.6],[3.7,14.7],[2.1,16.3]],1.1)
      k.pillar(edge,u*s,12.6,-8.9,.62,1.9,.55,4,PI/4)
      k.pillar(iron,u*s,14.5,-8.9,.7,2.3,0,4,PI/4)
      block(u*s,-9.4,1.25);block(u*s,-11.5,1.3)
    }
  }
  // The ride circles behind the keep, so its back has piers and lights too.
  const flank=(at,wide,step,top)=>{
    for(const [y,h,d] of [[8.4,.5,.42],[top-3.4,.5,.36],[top-.3,.7,.62]]){
      k.facet(edge,at(-wide,y,d),at(wide,y,d),at(wide,y+h,d),at(-wide,y+h,d))
      k.facet(edge,at(-wide,y+h,d),at(wide,y+h,d),at(wide,y+h+.2,-.3),at(-wide,y+h+.2,-.3))
      k.facet(slate,at(-wide,y-.4,0),at(wide,y-.4,0),at(wide,y,d),at(-wide,y,d))
    }
    for(let u=-wide+1.1;u<=wide-1;u+=step){
      buttress(k,(a,y,d)=>at(u+a,y,d),1.05,-3,[[4,6],[2.7,14],[1.5,top-7]],1.6)
      const m=u+step/2
      if(m<wide-2)casement(k,lit,(a,y,d)=>at(m+a,12.5+y,d),1.05,8.2,[0xc91f3f,0x5b63d8,0xf2503a][Math.floor(abs(m)*.37)%3],{rim:.36,deep:.5,n:2})
    }
    for(let u=-wide+.9;u<wide;u+=2.7){const [x,,z]=at(u,0,-.45),[X]=at(u+1,0,-.45);k.box(stone,x,top+1,z,abs(X-x)>.5?1.6:1,1.7,abs(X-x)>.5?1:1.6)}
  }
  for(const s of sides){
    flank((u,y,d)=>[s*(64.5+d),y,-47-s*u],32,8.86,29)
    flank((u,y,d)=>[s*41.5-u,y,-79-d],23,8.76,29)
  }
  flank((u,y,d)=>[-u,y,-81.77-d],18.4,8.8,30.4)
  commit('Crown of the keep',true)

  // Glass far back in the wall behind a wheel of cut stone.
  function rose(x,y,z,r,angle=0,grand=false){
    const p=(a,R,D=0)=>[x+r*(cos(angle)*sin(a)*R+sin(angle)*D),y+r*cos(a)*R,z+r*(-sin(angle)*sin(a)*R+cos(angle)*D)]
    const n=grand&&!lean?48:24,rim=Array.from({length:n},(_,i)=>-i*tau/n)
    lit.pane(0xc91f3f,rim.map(a=>p(a,1.02,.012)).reverse(),rim.map(a=>[sin(a)*1.02,cos(a)*1.02]).reverse(),2)
    // Stepped mouldings lean in towards the light.
    const steps=grand?[[1.3,.0],[1.28,.17],[1.19,.18],[1.15,.12],[1.08,.115],[1.0,.012]]:[[1.17,0],[1.15,.09],[1.07,.09],[1,.012]]
    for(let j=0;j<steps.length-1;j++)for(let i=0;i<n;i++){
      const [R,D]=steps[j],[U,E]=steps[j+1],a=i*tau/n,b=(i+1)*tau/n,h=j/(steps.length-2)
      k.facet(j%2?slate:edge,p(a,R,D),p(a,U,E),p(b,U,E),p(b,R,D),[h*.4,h*.8,h*.8,h*.4])
    }
    const bar=grand?.017:.02,out=.045
    for(const R of grand?[.97,.7,.43,.155]:[.98,.7,.43])loop(k,R===.155?gold:edge,a=>p(a,R,out),r*bar*(R===.97?1.5:1),grand?n:20)
    for(let i=0;i<12;i++){
      const a=tau*(i+.5)/12,c=tau*i/12
      k.rod(edge,p(a,.43,out),p(a,.97,out),r*bar*.8,5)
      if(!grand)continue
      const arc=(R,w,h,m)=>Array.from({length:m+1},(_,j)=>{const u=1-abs(j-m/2)/(m/2);return p(c+(j<m/2?-1:1)*w*(1-u*u),R+h*(1.61*u-.61*u*u),out)})
      k.tube(edge,arc(.71,.235,.245,lean?6:10),r*bar*.75,5)
      k.tube(copper,arc(.17,.2,.25,lean?4:8),r*bar*.7,5)
      for(let j=0;j<3;j++){const g=c+(j-1)*.085;k.ball(gold,...p(g,.99,.06),r*.02)}
    }
  }
  // Sixteen metres of open gate framed by nested pointed archivolts.
  function arch(x,y,z,w,h,r,c,angle=0){
    const p=(s,u)=>[x+cos(angle)*s*w*(1-u*u),y+h*(1.61*u-.61*u*u),z-sin(angle)*s*w*(1-u*u)]
    const n=lean?7:10
    k.tube(c,Array.from({length:2*n+1},(_,i)=>p(i<n?-1:1,1-abs(i-n)/n)),r,r<.2?5:8)
  }
  k.box(stone,0,29.96,-15,17,19.9,4.24)
  rose(0,31,-12.88,5.73,0,true)
  k.box(edge,0,40.13,-15,18,.65,5.24)
  for(let x=-8;x<=8;x+=2)k.pillar(iron,x,40.4,-13.42,.613,4.64-abs(x)*.27,0,5)
  for(const s of sides){
    k.box(slate,s*6.27,14.46,-14.87,3.39,11.31,4.16)
    wall(s*5.08,-16.4,s*5.08,-12.07,.681)
    for(let i=0;i<3;i++){
      const x=(4.67+.45*i)*s
      k.pillar(i===1?copper:edge,x,9,-12.76-i*.13,.32,9.87,.28,8)
      k.pillar(slate,x,9,-12.76-i*.13,.48,1,.351,8)
    }
    for(let i=0;i<4;i++)k.box(slate,s*(4.41-.31*i),18.98+.382*i,-14.6,.96,.4,3.94)
    brazier(5.34*s,-10,9,1.38)
  }
  for(let i=0;i<3;i++)arch(0,18.1,-12.35-i*.11,4.53+.47*i,6.51+i*.49,.33,i===1?gold:edge)
  arch(0,17.65,-12.1,4.31,6.5,.086,copper)
  for(const s of sides){
    const u=5.31*s
    k.pillar(iron,u,21.58,-12.33,.611,7.71,.389,8)
    k.pillar(copper,u,29.23,-12.33,.586,.431,.59,8)
    k.pillar(edge,u,29.63,-12.33,.663,3.54,0,8)
    for(let j=0;j<3;j++){
      const x=s*(3.43+j*.55)
      k.rod(j===1?gold:edge,[x,37.81,-12.531],[s*.132,40.42,-12.346],.132)
    }
    for(let j=0;j<7;j++){
      const a=(j+1)*PI/8
      const b=sin(a)*s,d=cos(a)
      k.rod(copper,[b*5.995,31+d*5.995,-12.68],[b*6.961,31+d*6.961,-12.57],.217,6,.014)
    }
    // Forged suspension chains carry red votive lamps between the turrets.
    for(const [lo,hi,y,z,sag] of [[10.9,25,31,-10.31,5.19],[25,43,29,-10.57,3.89]]){
      const p=t=>[(lo+(hi-lo)*t)*s,y-4*sag*t*(1-t)-t*2,z-(hi===43?2.6:0)*t]
      k.tube(iron,Array.from({length:17},(_,j)=>p(j/16)),.088,5)
      for(let j=0;j<5;j++){
        const [x,h,v]=p(.21+.143*j),t=.983+.393*(j%2)
        k.pillar(iron,x,h-t,v,.034,t,.034,5)
        k.pillar(gold,x,h-t-.274,v,.291,.276,.092,6)
        lit.pillar(ember,x,h-t-.791,v,.068,.514,.211,6)
      }
    }
  }
  // Two ranks of descending tooth points retract together at either approach.
  const grid=workshop()
  for(let i=-7;i<=7;i++){
    const x=i*.589
    grid.box(iron,x,6.2,0,.145,10.6,.228)
    grid.pillar(copper,x,.099,0,.01,1.2,.305,5)
    for(let j=0;j<6;j++)grid.box(gold,x,1.655+j*1.56,.14,.21,.219,.08)
  }
  for(let j=0;j<6;j++)grid.box(slate,0,1.655+j*1.56,0,9.2,.215,.257)
  const grate=grid.finish(scene,'The portcullis',rock)
  grate.position.set(0,9,-14.24)
  // Wind-torn crimson regalia on the gate towers.
  for(const s of sides)for(const [x,z,y,length,width] of [[10.9,-10.69,34,15,3.36],[25,-10.61,28,12,2.82],[43,-12.86,28,11,2.58]]){
    k.rod(gold,[s*x-width*.703,y,z],[s*x+width*.703,y,z],.088)
    k.box(blood,s*x,y-length*.46,z,width,length*.92,.092)
    for(const u of sides){
      k.box(gold,s*x+u*width*.418,y-length*.46,z+.06,.069,length*.92,.067)
      k.rod(gold,[s*x,y-length*.32,z+.103],[s*x+u*width*.36,y-length*.46,z+.103],.067)
      k.rod(gold,[s*x,y-length*.58,z+.103],[s*x+u*width*.36,y-length*.46,z+.103],.067)
    }
    for(let j=-7;j<=7;j++){
      const h=length*(.18-.016*abs(j))*(.4+.6*rand())
      k.box(blood,s*x+j*width/15,y-length*.92-h/2,z,width/15,h,.08)
    }
    lit.ball(flame,s*x,y-length*.45,z+.12,.233,.62,.063)
  }
  commit('Gates of judgment',true)
  // A vaulted nave, with two side aisles. Wall thickness also hides the
  // return faces of the outside buttresses and the retracted gate.
  k.box(slate,0,31.3,-47,37,3.4,65)
  k.box(stone,0,18.5,-80.42,37,24,2.7)
  wall(-17,-79.6,17,-79.6,.83)
  k.box(slate,0,31.72,-44,35,1.26,62)
  // Six groin vaults. Both curves climb at the same pace, so the creases
  // meet over the middle of every bay and a rib can follow each of them.
  const climb=u=>1.61*u-.61*u*u,steps=lean?4:6,nodes=[]
  for(let j=-steps;j<=steps;j++){const u=1-abs(j)/steps;nodes.push([Math.sign(j)*(1-u*u),20.9+9.35*climb(u)])}
  for(let i=0;i<6;i++){
    const z=-23-10*i,at=(a,b)=>[10.94*nodes[a][0],max(nodes[a][1],nodes[b][1]),z+5*nodes[b][0]]
    for(let a=0;a<nodes.length-1;a++)for(let b=0;b<nodes.length-1;b++){
      const A=at(a,b),B=at(a+1,b),C=at(a+1,b+1),D=at(a,b+1)
      if((a<steps)===(b<steps)){k.facet(stone,A,B,C);k.facet(stone,A,C,D)}
      else{k.facet(stone,A,B,D);k.facet(stone,B,C,D)}
    }
    for(const s of sides){
      k.tube(edge,nodes.map(([u,y])=>[10.8*u,y-.1,z+s*4.95*u]),.23,6)
      // Fill the lunettes between the arcade and the crown of each bay.
      for(let j=0;j<nodes.length-1;j++){
        const [a,h]=nodes[j],[b,g]=nodes[j+1],low=t=>20.7+6.5*climb(1-sqrt(abs(t)))
        const q=[[s*10.95,low(a),z+5*a],[s*10.95,low(b),z+5*b],[s*10.95,g,z+5*b],[s*10.95,h,z+5*a]]
        k.facet(slate,...q);k.facet(slate,...q.slice().reverse())
      }
    }
    k.pillar(gold,0,29.55,z,.28,.62,.95,10);k.pillar(copper,0,29.3,z,.12,.3,.3,8)
  }
  for(const s of sides){
    k.box(slate,s*18,19,-47,2.4,22,65)
    wall(s*17.49,-16.2,s*17.49,-79,.88)
    k.box(stone,s*10.61,19,-16.33,12.22,22,2)
    wall(s*5.33,-16.63,s*17,-16.63,.968)
    for(const [h,r,w,c] of [[9.48,1.32,1.11,iron],[10.25,.261,1.43,edge],[11.31,.14,.61,copper],[25.41,.68,1.45,iron],[26,.185,1.52,gold]]){
      k.box(c,s*16.84,h,-47,w,r,63)
    }
    for(let j=0;j<6;j++){
      const z=-23-10*j
      rose(16.74*s,17.32,z,3.62,-s*PI/2)
      for(const d of sides){
        const v=z+d*3.8
        k.pillar(edge,s*16.49,9.68,v,.35,10,.26)
        k.pillar(copper,s*16.49,19.46,v,.49,.39)
        k.pillar(gold,s*16.49,10.31,v,.38,.33)
      }
      arch(s*16.48,19.65,z,3.86,5.38,.36,edge,PI/2)
      arch(s*16.29,19.65,z,3.66,5.18,.111,copper,PI/2)
    }
    for(let i=0;i<=6;i++){
      const z=-18-10*i,x=10.94*s
      block(x,z,1.44)
      k.pillar(iron,x,9,z,1.29,.57)
      k.pillar(edge,x,9.57,z,1.16,.81,.85)
      k.pillar(slate,x,10.32,z,.82,9.49,.71,12)
      for(let j=0;j<8;j++){
        const [u,,v]=orbit(x,0,z,.81,j*PI/4)
        k.pillar(j%2?edge:stone,u,10.45,v,.17,9,.12,6)
      }
      for(const [y,r,h,t,c] of [[10.28,1,.172,1,copper],[10.49,1,.219,1,iron],[11,.947,.08,.947,gold],[18.56,.975,.112,.975,copper],[19.23,.89,1.46,1.45,stone],[20.69,1.51,.33,1.51,copper],[21.02,1.72,.46,1.72,edge]]){
        k.pillar(c,x,y,z,r,h,t,10)
      }
      if(i<6)arch(x,20.7,z-5,5,6.5,.52,stone,PI/2)
      if(s===1){
        arch(0,20.73,z,10.94,9.2,.67,edge)
        arch(0,20.47,z,10.42,8.92,.16,copper)
      }
    }
    // A double gold seam and repeating lozenges woven into the runner.
    for(const x of [2.19,2.52])k.box(gold,x*s,9.038,-43,.066,.015,55)
    for(let j=0;j<52;j++){
      const z=-16-j*1.052
      k.box(copper,2.35*s,9.041,z,.22,.016,.22,PI/4)
    }
    for(let j=0;j<5;j++){
      const z=-20-j*11
      brazier(4.87*s,z,9,.92)
      // Twin banks of low prayer benches face the side altars.
      for(let n=0;n<2;n++){
        const x=(12.85+n*1.66)*s
        k.box(0x532935,x,9.585,z,.73,.137,2.43)
        for(const t of sides)k.box(iron,x,9.26,z+t,.627,.52,.114)
        k.box(0x532935,x-s*.29,9.88,z,.104,.72,2.48)
        k.box(copper,x-s*.29,10.28,z,.133,.116,2.5)
        wall(x,z-1,x,z+1,.45)
      }
    }
  }
  k.box(blood,0,9.017,-43,5.49,.031,55)
  for(const z of [-32,-52,-71])torches.push([0,20.6,z,.01,15,1])
  // Chains, concentric lamp rings and crystal drops suspended between ribs.
  // The last hook is empty.
  for(const z of [-32,-52]){
    k.pillar(iron,0,22,z,.11,8)
    for(const r of [2.32,3.85]){
      const y=19.03+r*.63
      loop(k,gold,a=>orbit(0,y,z,r,a),.113)
      loop(k,copper,a=>orbit(0,y-.23,z,r,a),.093)
      for(let j=0;j<16;j++){
        const a=j*PI/8,p=orbit(0,y,z,r,a)
        const [u,,v]=p
        if(j%4===0)k.rod(iron,p,[0,27,z],.049,4)
        k.pillar(gold,u,y-.17,v,.16,.54,.06,6)
        k.pillar(0xffdeb3,u,y+.34,v,.084,.34,.084,6)
        lit.ball(flame,u,y+.83,v,.081,.19,.081)
        lit.pillar(ember,u,y-1-rand()*.13,v,.013,.75,.106,5)
      }
    }
  }
  commit('Chapel of glass',true)
  // The throne's shallow stair occupies its own blocked plinth. The dais
  // narrows towards a crown of alternating iron and brass sword points.
  for(let j=0;j<4;j++){
    const r=4.86-.54*j
    k.pillar(j%2?stone:iron,0,9+j*.24,-75,r,.24,r,12)
    k.pillar(copper,0,9.167+j*.24,-75,r+.012,.047,r+.012,12)
  }
  block(0,-75,4.85)
  k.box(iron,0,10.58,-74.86,3.6,1.31,2.59)
  k.box(gold,0,11.19,-74.87,3.88,.22,2.92)
  k.box(blood,0,11.45,-74.8,3.13,.342,2.77)
  k.box(copper,0,13.32,-76,3.91,6.7,.442)
  k.box(blood,0,13.69,-75.71,3.48,5.48,.292)
  for(let i=-3;i<=3;i++){
    k.pillar(iron,i*.513,15.94,-75.95,.299,2.67-.4*abs(i),0,5)
    for(let j=0;j<8;j++){
      const x=i*.463+(j%2)*.2
      k.ball(gold,x,11.96+j*.57,-75.533,.082)
    }
  }
  for(const s of sides){
    k.box(iron,s*1.902,11.918,-74.78,.68,.7,3.2)
    k.box(gold,s*1.902,12.29,-74.78,.795,.141,3.38)
    k.pillar(copper,s*1.89,9.96,-73.4,.297,2.72)
    k.ball(ember,s*1.89,12.75,-73.4,.426)
    k.pillar(gold,s*1.89,12.41,-73.4,.419,.18,.26)
    for(let i=0;i<6;i++){
      const x=s*(3.15+i*.928),y=20.67-1.63*i
      k.rod(iron,[s*1.8,13,-76.25],[x,y,-76.25],.791,6,.035)
      k.rod(gold,[s*1.84,13,-75.7],[x,y,-76.25],.151,5,.015)
      lit.rod(ember,[s*2,13.02,-75.62],[x,y-.29,-76.2],.072,5,.009)
    }
    for(let i=0;i<9;i++){
      const x=(4.7+i*1.27)*s
      const y=13+rand()*14
      k.pillar(copper,x,9,-78,.55,y-9,.29)
      k.pillar(gold,x,y-.41,-78,.4,.52,.56)
      k.pillar(iron,x,y+.11,-78,.44,.062)
      if(i%2===1)brazier(x,-75.53,9,1.32)
    }
    for(let j=0;j<29;j++){
      const x=(4.55+rand()*1.69)*s,z=-75+rand()*5,h=.235+rand()*.803
      candle(k,lit,x,9,z,.05+.025*rand(),h)
    }
    block(s*5.47,-72.6,1.68)
  }
  commit('Throne of witnesses')
  const icon=workshop(),crownK=workshop(),trim=workshop()
  const polished=new T.MeshPhongMaterial({vertexColors:true,shininess:39,specular:0xffdd93})
  const gilt=0xffc76b
  // Claw settings, faceted sapphires and narrow lines of reflected light.
  function jewel(kit,x,y,z,r){
    kit.rod(gilt,[x,y,z-.11*r],[x,y,z+.03*r],r,4)
    kit.rod(0x10295b,[x,y,z+.04*r],[x,y,z+.36*r],.826*r,4,.41*r)
    kit.rod(0x183f85,[x,y,z+.36*r],[x,y,z+.44*r],.415*r,4,.301*r)
    for(const s of sides){
      kit.rod(0x62ddff,[x,y+.69*r*s,z+.151*r],[x-.238*r*s,y+.246*r*s,z+.357*r],.034*r,5)
      kit.rod(gilt,[x+.859*r*s,y,z+.035*r],[x+.58*r*s,y,z+.26*r],.084*r,6)
    }
  }
  jewel(trim,0,16.73,-75.28,.839)
  for(const s of sides){
    const x=1.89*s
    for(let j=0;j<3;j++){
      const u=x+j*.167*s
      trim.pillar(j===1?iron:gilt,u,10,-75.141,.124,6.74,.087,8)
      trim.rod(gilt,[u,16.42,-75.14],[0,17.613+j*.126,-75.14],.073)
      trim.rod(copper,[u,16.49,-75.14],[s*(2.1+j*.287),18.33-j*.29,-75.14],.137,6,.014)
    }
    for(let i=0;i<=6;i++){
      const a=(i-3)*.344
      trim.rod(gilt,[x+.041,12.21,-73.433],[x+.423*sin(a),12.71,-73.4+.429*cos(a)],.079,6,.018)
    }
    for(const h of [10.21,10.33,11.68,11.84])trim.pillar(gilt,x,h,-73.4,.369,.095,.364,10)
    jewel(trim,x,11.112,-73.08,.318)
    for(let j=0;j<4;j++){
      const v=-73.565-j*.564
      trim.box(gilt,x,11.835,v,.741,.447,.063)
    }
  }
  for(let i=-5;i<=5;i++){
    trim.box(gilt,i*.277,10.73,-73.557,.046,.654,.083)
    trim.box(copper,i*.277,10.111,-73.571,.141,.141,.074,PI/4)
  }
  jewel(trim,0,10.749,-73.429,.471)
  trim.finish(scene,'Sapphire settings',polished)
  const contact=new T.Mesh(new T.PlaneGeometry(14,12),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){gl_FragColor=vec4(.009,.0,.016,.76*(1.-smoothstep(4.43,5.92,length(p))));}`
  }))
  contact.rotation.x=-PI/2
  contact.position.set(0,9.057,-75)
  scene.add(contact)
  const sigil=(r,a)=>[r*cos(a),r*sin(a),0]
  for(const R of [4.62,4.94,5.75])loop(icon,R<5?ember:flame,a=>sigil(R,a),.054,64)
  for(let i=0;i<48;i++){
    const a=i*tau/48
    icon.rod(flame,sigil(5.22,a),sigil(i%4?5.36:6.06,a),.067,5,.022)
    if(i%6===0)icon.rod(ember,sigil(4.62,a),sigil(4.62,a+tau*.375),.041,5)
  }
  const wheel=icon.finish(scene,'The seal',bright)
  wheel.position.set(0,21.56,-78.7)
  crownK.pillar(gold,0,0,0,.65,.215,.72,16)
  crownK.pillar(blood,0,.217,0,.63,.172,.72,16)
  for(let i=0;i<10;i++){
    const a=i*tau/10
    crownK.rod(gold,orbit(0,.117,0,.581,a),orbit(0,i%2?.69:.91,0,.884,a),.226,5,.019)
    crownK.ball(i%2?ember:ice,...orbit(0,.193,0,.775,a),.11)
  }
  for(const y of [.013,.119,.361])loop(crownK,gilt,a=>orbit(0,y,0,.702,a),.036)
  crownK.pillar(iron,0,-.028,0,.57,.033,.57,20)
  jewel(crownK,0,.342,.844,.33)
  for(let i=0;i<10;i++){
    const a=i*tau/10
    crownK.ball(gilt,...orbit(0,i%2?.69:.91,0,.884,a),.049)
    crownK.rod(gilt,orbit(0,.287,0,.711,a+.264),orbit(0,i%2?.69:.91,0,.884,a),.037,5,.021)
  }
  const crown=crownK.finish(scene,'The unclaimed crown',polished)
  world.crown=crown
  crown.visible=!world.keepsakes?.crown
  crown.position.set(0,13,-74.31)
  const eyeGroup=new T.Group(),irisK=workshop()
  irisK.ball(0xff591b,0,0,0,2.91,1.11,.493)
  irisK.ball(0x24000c,0,0,.391,.441,1.02,.365)
  irisK.ball(0xffef90,-.316,.424,.639,.154)
  irisK.finish(eyeGroup,'The eye behind the crown',bright)
  eyeGroup.position.set(0,21.56,-77.8)
  scene.add(eyeGroup)
  // Two memorial courts flank the main axis. A black tree with hooked
  // limbs leans over the engraved stones on the western side.
  function snag(x,z,scale){
    block(x,z,scale*.9)
    const turn=rand()*tau
    const p=(u,h,v)=>[x+(u*cos(turn)+v*sin(turn))*scale,9+h*scale,z+(v*cos(turn)-u*sin(turn))*scale]
    // Roots clutch at the flags, then the trunk twists up through old scars.
    for(let i=0;i<7;i++){
      const a=i*tau/7+rand()*.5,l=1.5+rand()*1.3
      k.tube(barkTone,[[.34,1.15],[.62,.5],[1.1,.2],[l,.05],[l+.5,-.09]].map(([r,h],j)=>p(cos(a+j*.13)*r,h,sin(a+j*.13)*r)),t=>scale*(.3*(1-t)**.8+.03),lean?4:5)
    }
    const spine=[],n=lean?7:11
    for(let i=0;i<=n;i++){const h=12.2*i/n;spine.push(p(sin(h*.52)*.95*min(1,h/3),h-.05,(cos(h*.44)-1)*.8))}
    k.tube(barkTone,spine,(t,a)=>scale*(.62*(1-t)**.85+.035+.55*Math.exp(-t*15))*(1+.15*sin(a*3+t*9)+.09*sin(a*5-t*14)),lean?7:10)
    const limb=(from,yaw,rise,length,r,depth)=>{
      const path=[from],m=depth?3:lean?4:5;let [a,h,b]=from,y=yaw,u=rise
      for(let i=0;i<m;i++){
        // Each length bends up, then a gust knocks it sideways.
        y+=(rand()-.5)*1.1;u=u*.72+.3+(rand()-.5)*.55
        const l=length/m;a+=cos(y)*l*cos(u);h+=l*sin(u);b+=sin(y)*l*cos(u);path.push([a,h,b])
      }
      k.tube(barkTone,path.map(q=>p(...q)),t=>scale*(r*(1-t)**.9+.012),depth>1?3:depth?4:lean?5:6)
      if(depth>1)return
      const twigs=depth?lean?1:3:lean?3:4
      for(let i=0;i<twigs;i++){
        const at=path[min(m,1+Math.floor((i+.6)*m/twigs))]
        limb(at,y+(i%2?1:-1)*(.6+rand()*.7),.25+rand()*.7,length*(depth?.42:.55),r*(depth?.36:.42),depth+1)
      }
    }
    for(let i=0;i<8;i++){
      const h=3.7+i*1.02,t=h/12.2
      limb([sin(h*.52)*.95*min(1,h/3),h,(cos(h*.44)-1)*.8],i*2.4+rand(),.35+rand()*.4,(6.7-4.6*t)*(.8+.4*rand()),.34*(1-t)+.05,0)
    }
  }
  for(const s of sides){
    for(const [x,z,r] of [[54,6,.92],[17,8,.84],[36,-3,1.15],[22,27,1.12],[52,24,.935]])snag(x*s,z,r)
  }
  snag(-49,2,1.24)
  for(let i=-2;i<=2;i++)for(let j=0;j<4;j++){
    const x=-40+i*4.08+rand(),z=4-j*3.06,y=10.46+rand()*.29
    block(x,z,.93)
    k.box(slate,x,9.106,z,1.91,.212,1.15)
    k.box(edge,x,9.53,z,1.44,.74,.58)
    k.box(stone,x,y-.58,z,1.21,1.38,.56)
    k.ball(stone,x,y+.065,z,.61,.65,.277)
    k.box(iron,x,y-.33,z+.298,.934,.674,.052)
    for(let u=-3;u<=3;u++)lit.box(i===-1&&j===0?fire:0xdb7993,x+u*.093,y-.367,z+.337,.027,.133+.247*rand(),.023)
    k.box(gold,x,y+.191,z+.272,.095,.354,.031)
    k.box(gold,x,y+.212,z+.277,.276,.068,.028)
    if(j===0)brazier(x-1.32,z,9,.64)
    if(i===-1&&j===0){
      const u=x+.21,v=z+.65
      k.rod(0x4f744f,[u-.1,9.11,v+.26],[u,9.84,v],.026)
      k.rod(0xe5c198,[u-.095,9.12,v+.24],[u-.055,9.49,v+.127],.031,6,.167)
      for(let a=0;a<8;a++)lit.ball(0xffcd41,u+.085*sin(a*PI/4),9.84+.085*cos(a*PI/4),v,.056)
      k.ball(0x9f572a,u,9.84,v+.046,.059)
    }
  }
  const bellK=workshop()
  for(const s of sides){
    const x=42+s*3.23
    k.pillar(slate,x,9,3,.71,7.21,.52,8)
    k.pillar(copper,x,9,3,.98,.74,.79,8)
    k.pillar(gold,x,15.7,3,.685,.82,.79,8)
    k.pillar(iron,x,16.5,3,.82,3.82,0,8)
    block(x,3,1.04)
    brazier(x,6)
  }
  arch(42,16.22,3,3.17,4,.39,edge)
  k.box(iron,42,16.47,3,6.77,.79,1.121)
  k.box(gold,42,16.44,3,6.88,.099,1.16)
  for(const [a,b,r,t,c] of [[-4,-3.84,2.11,2.1,gold],[-3.84,-3.4,2.04,1.47,copper],[-3.4,-2.98,1.47,1.22,gold],[-2.98,-1.39,1.22,1.1,copper],[-1.39,-1.19,1.18,1.18,gold],[-1.19,-.71,1.16,.59,copper],[-.71,0,.239,.239,iron]]){
    bellK.pillar(c,0,a,0,r,b-a,t,24)
  }
  bellK.ball(iron,0,-4.19,0,.493,.61,.493)
  for(const s of sides){
    bellK.rod(blood,[0,-4.39,.29],[s*.342,-5.12,.181],.096,5,.065)
    bellK.rod(blood,[s*.342,-5.12,.181],[s*.146,-5.43,.321],.065,5,.118)
  }
  for(let i=0;i<5;i++){
    const a=i*tau/5
    bellK.rod(gold,[0,-4.43,.487],[.293*sin(a),-4.43+.293*cos(a),.487],.121,5,.003)
  }
  for(let i=0;i<24;i++)bellK.ball(gold,...orbit(0,-2.76,0,1.21,i*tau/24),.119)
  const bell=bellK.finish(scene,'The mourning bell',rock)
  bell.position.set(42,16.31,3)
  block(42,3,1.89)
  // Narrow metal inlays lead from the bridge to a twelve-point seal.
  for(const s of sides){
    k.box(copper,s*3.73,9.013,55,.14,.019,57)
    for(let i=0;i<25;i++)k.box(gold,s*3.73,9.026,30+i*2.08,.32,.021,.32,PI*.25)
  }
  for(const [r,c] of [[3.76,gold],[4.21,copper],[4.64,gold]])loop(k,c,a=>orbit(0,9.011,23,r,a),.045)
  for(let i=0;i<12;i++){
    const a=i*tau/12
    k.rod(copper,orbit(0,9.016,23,3.76,a),orbit(0,9.016,23,3.76,a+tau*5/12),.037,5)
    k.box(gold,...orbit(0,9.038,23,4.21,a),.41,.031,.41,PI/4+a)
  }
  commit('Gallows and graves',true)

  for(const mesh of built)firelight(mesh,torches)
  const hearths=torches.filter(t=>!t[5])
  // One instanced draw for all the drifting lantern flames. The shader
  // faces each plume toward the camera and tapers the heated core.
  const torch=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{t:world.clock,noiseMap:{value:world.tex}},
    vertexShader:`varying vec2 p;varying float phase;
    void main(){
      vec4 eye=viewMatrix*instanceMatrix[3];
      phase=instanceMatrix[3].z+instanceMatrix[3].x*.62;
      eye.xy+=position.xy*instanceMatrix[0].x;
      p=position.xy*4.;gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader:`varying vec2 p;varying float phase;uniform float t;uniform sampler2D noiseMap;
    void main(){
      vec2 u=p;u.y+=.43;
      float grain=texture2D(noiseMap,u*.088+vec2(.043*phase,-.172*t)).r;
      u.x+=(grain-.5)*.48*max(u.y,0.);
      float line=abs(u.x)*2.24+abs(u.y-.17)*.81-grain*.6;
      float flame=(1.-smoothstep(.22,.58,line))*smoothstep(-.11,.06,u.y);
      vec3 c=vec3(1.,.25,.022)*flame+vec3(1.,.83,.33)*flame*flame;
      c+=vec3(1.,.122,.008)*pow(max(0.,1.-length(p)*.51),3.)*(.63+.29*grain);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }),torches.length)
  torches.forEach(([x,y,z,r,reach],i)=>torch.setMatrixAt(i,m.makeScale(r*4.5,r*4.5,r*4.5).setPosition(x,y+.47*r,z)))
  torch.frustumCulled=false
  scene.add(torch)
  const cinders=new T.BufferGeometry(),sources=[]
  for(const [x,y,z,,,high] of torches)if(z>-12&&!high)for(let j=0;j<(world.mobile?7:14);j++)sources.push(x,y,z)
  cinders.setAttribute('position',new T.Float32BufferAttribute(sources,3))
  const embers=new T.Points(cinders,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:world.clock},
    vertexShader:`varying float strength;uniform float t;
    void main(){
      float seed=float(gl_VertexID)*1.384;
      float age=fract(seed*.317+t*(.42+.15*sin(seed)));
      vec3 p=position;
      p.x+=age*age*.95+.32*sin(seed+age*5.);
      p.y+=.46+age*(1.94+.81*sin(seed*.36));
      p.z+=.32*cos(seed+age*7.);
      vec4 eye=modelViewMatrix*vec4(p,1.);
      strength=sin(age*3.14159)*(1.-smoothstep(9.,39.,-eye.z));
      gl_PointSize=clamp(16./max(1.,-eye.z),1.,4.);
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader:`varying float strength;
      void main(){gl_FragColor=vec4(1.,.47,.17,strength*max(0.,1.-length(gl_PointCoord-.5)*1.94));}`
  }))
  scene.add(embers)
  // The court is open to rain. The line shader clips the shower at the
  // north wall so the covered aisles stay dry from every camera position.
  const drops=new T.BufferGeometry(),rainPoints=[]
  for(let i=0;i<(world.mobile?2700:7200);i++){
    const x=rand()*151-75,z=rand()*103-12.06,h=rand()*37
    rainPoints.push(x,h,z,x,h+.39,z)
  }
  drops.setAttribute('position',new T.Float32BufferAttribute(rainPoints,3))
  const rain=new T.LineSegments(drops,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{t:world.clock},
    vertexShader:`uniform float t;varying float fade;
      void main(){
        vec3 p=position;
        float tail=.39*mod(float(gl_VertexID),2.);
        p.y=9.+mod(p.y-tail-t*13.,37.)+tail;
        p.x-=p.y*.31;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float d=length(eye.xyz);
        fade=.24*smoothstep(.83,3.45,d)*(1.-smoothstep(13.,61.,d));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`varying float fade;
      void main(){gl_FragColor=vec4(.78,.76,.98,fade);}`
  }))
  rain.frustumCulled=false
  scene.add(rain)
  // Reflected light on the wet slabs. Keep the patches below the plinths
  // and carpet and fade them gradually to the unlit stone.
  const pools=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{t:world.clock,noiseMap:{value:world.tex}},transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p,s;
    void main(){
      p=position.xy;
      vec4 v=instanceMatrix*vec4(p.x,0.,p.y,1.);
      s=v.xz;
      gl_Position=projectionMatrix*viewMatrix*v;
    }`,
    fragmentShader:`varying vec2 p,s;uniform sampler2D noiseMap;uniform float t;
    void main(){
      float n=texture2D(noiseMap,s*vec2(.71,.24)).r;
      float g=pow(max(.0,1.-length(p)*2.),2.)*(.27+.73*n+.055*sin(t*8.5+s.x));
      gl_FragColor=vec4(.91,.321,.067,g);
    }`,side:T.DoubleSide
  }),hearths.length)
  hearths.forEach(([x,y,z,r],i)=>pools.setMatrixAt(i,m.makeScale(7.1*r,1,8.1*r).setPosition(x,9.024,z)))
  scene.add(pools)
  const candleLight=new T.PointLight(0xff6419,25,12,1.78)
  const throneLight=new T.PointLight(0xff4223,87,21,1.78)
  throneLight.position.set(0,15.9,-71.3)
  scene.add(candleLight,throneLight)
  const sparks=workshop()
  function fork(start,end,size,n,level){
    const point=start.slice()
    for(let i=1;i<=n;i++){
      const u=i/n,v=end.map((val,j)=>val*u+start[j]*(1-u)+(i===n?0:(rand()-.5)*size*36))
      sparks.rod(0xf2eaff,point,v,size,5)
      if(level&&i%4===0){
        const s=rand()>.5?1:-1
        fork(v,[v[0]+s*(rand()*32+8),v[1]-35,v[2]+16],size*.45,8,level-1)
      }
      point.splice(0,3,...v)
    }
  }
  fork([29,161,0],[0,23,0],.289,29,2)
  const arc=sparks.finish(scene,'Chain lightning',new T.MeshBasicMaterial({vertexColors:true,transparent:true,fog:false,depthWrite:false}))
  const strikes=[[96,0,-81],[-79,0,-59],[23,66,-47],[-117,0,-161]]
  // A roost of startled bats bursts through the gate.
  const count=world.mobile?24:43
  const flight=Array.from({length:count},()=>[rand()*1.16,rand()*9,rand()*11,rand()-.5])
  const roost=startled(flight,world.mobile),bats=roost.mesh
  scene.add(bats)
  // Two empty draws at the start ready the shader before the gate opens.
  let warm=2
  function swarm(t){
    const out=t<5&&t>=0
    bats.visible=out||warm-->0
    roost.since.value=out?t:-1
  }

  const baseline=sun.intensity,cold=sun.color.clone(),golden=new T.Color(0xffc67a),smoulder=throneLight.color.clone(),hemi=scene.children.find(o=>o.isHemisphereLight),dusk=hemi?.color.clone(),high=hemi?.intensity
  let next=2.62,strike=-20,sequence=0,flockStart=-23
  let ringTime=-34,claimTime=-21,open=false
  let bellTime=0,crownTime=0,lastTime=0,quietCue=performance.now()+6500
  function ringBell(){
    ringTime=lastTime
    world.thunder?.(.42)
    next=lastTime+.74
  }
  function touchCrown(){
    crown.visible=true
    claimTime=lastTime
    next=lastTime+.16
  }
  function tick(t,camera,ride,hero){
    lastTime=t
    const {x,z}=hero
    if(reduce?.matches&&performance.now()>quietCue){
      quietCue=performance.now()+11500
      world.thunder?.(.38)
    }
    if(t>=next&&!reduce?.matches){
      strike=t
      next=t+8+sin(sequence*13.93)*2.4
      arc.position.fromArray(strikes[sequence++%strikes.length])
      world.thunder?.(z<-17?.54:.92)
    }
    const dt=t-strike
    flash.value=reduce?.matches?0:Math.exp(-dt*6.4)
    arc.material.opacity=flash.value
    arc.visible=dt<.74&&!reduce?.matches
    // dawn: the hall grows warm.
    const dawn=world.dawn||0
    if(dawn)flash.value*=1-dawn
    sun.intensity=baseline+flash.value*2.27+dawn*.9;sun.color.lerpColors(cold,golden,dawn)
    if(hemi){hemi.color.lerpColors(dusk,golden,.8*dawn);hemi.intensity=high*(1+.35*dawn)}
    const d=abs(z+14.24)
    // The threshold is fully clear across the approach before the actor
    // reaches the ironwork, even when the player reverses or warps in.
    const lift=1-T.MathUtils.smoothstep(d,5,17)
    grate.position.y=9+lift*11.05
    if(lift>.36&&!open){
      if(t-flockStart>8&&z>-14){
        flockStart=t
        world.thunder?.(.19)
      }
      open=true
    }else if(lift<.04)open=false
    swarm(t-flockStart)
    bellTime=t-ringTime
    crownTime=t-claimTime
    bell.rotation.x=.037*sin(t*1.4)+.63*Math.exp(-bellTime*.55)*sin(5.37*bellTime)
    const awakened=min(1,max(0,1-crownTime*.127))
    wheel.rotation.z=t*.061+T.MathUtils.smoothstep(crownTime,0,6)*tau
    crown.position.y=13.34+.17*sin(t*1.58)+2.61*sin(min(1,crownTime/7.61)*PI)
    crown.rotation.y=t*.52
    eyeGroup.scale.y=.013+.99*max(awakened,T.MathUtils.smoothstep(-z,39,61)*(.976+.024*sin(t*4)))*(1-dawn)
    eyeGroup.rotation.y=Math.atan2(x,max(3,z+77.8))
    throneLight.intensity=82+sin(t*4.6)*3+awakened*204+dawn*150;throneLight.color.lerpColors(smoulder,golden,dawn)
    if(ride){
      const age=t-(ride.since??0),yaw=ride.turn||0,elevation=ride.lift??.52
      if(ride.deck){
        const u=.5+.5*sin(age*.17-.28)
        camera.position.set(2.6*sin(age*.35),12.06+3.51*(1-u),-25-41*u)
        camera.lookAt(0,15.14,-74.42)
        camera.rotation.reorder('YXZ')
        camera.rotation.y-=yaw
        camera.rotation.x+=.52-elevation
      }else{
        const a=age*.113-yaw
        const y=44+54*elevation+11*sin(age*.215)
        camera.position.set(138*sin(a),y,-35+138*cos(a))
        camera.lookAt(0,35,-38)
      }
    }else{
      if(Math.hypot(x-42,z-3)<9)world.prompt?.('Ring the mourning bell',ringBell,[42,12.6,3.2])
      if(Math.hypot(x,z+74)<11)world.prompt?.(world.keepsakes?.crown?'Challenge Vesper again':'Reach for the crown',touchCrown,crown.position)
    }
    const p=camera.position
    let gap=Infinity
    for(const [u,h,v] of hearths){
      const g=(p.x-u)**2+(p.z-v)**2
      if(g<gap){gap=g;candleLight.position.set(u,h+.6,v)}
    }
    candleLight.intensity=(18+sin(9*t))*(1-T.MathUtils.smoothstep(gap,1,18))
  }
  return tick
}
