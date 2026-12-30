import * as T from 'three'
import {noise} from '../scenery/horizon.js'
import {random} from '../route.js'
import {volumeNoise} from './volume.js'

// The canvas tent and the old pine at Ember Ridge. Everything is grown from
// rules. Colour and relief are painted from one shared block of 3D noise.
const {sin,cos,PI,abs,min,max,pow,exp,sqrt}=Math,tau=PI*2
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>min(1,max(0,x))
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const up=vec(0,1,0)
function dice(seed){const roll=random(seed);return (a=0,b=1)=>a+(b-a)*roll()}
const place=(p,dir,size,spin=0)=>new T.Matrix4().compose(p,
  new T.Quaternion().setFromUnitVectors(up,dir).multiply(new T.Quaternion().setFromAxisAngle(up,spin)),vec(size,size,size))

// Collects triangles. `extra` carries four spare numbers per corner.
function shape(){
  const pos=[],ex=[],idx=[]
  const add=(p,e=[0,0,0,1])=>(pos.push(p.x,p.y,p.z),ex.push(...e),pos.length/3-1)
  function tube(path,radius,sides,extra){
    let u=vec(1,.13,.07)
    const start=pos.length/3,last=path.length-1
    path.forEach((p,i)=>{
      const axis=(path[i+1]||p).clone().sub(path[i-1]||p).normalize(),v=axis.clone().cross(u).normalize()
      u=v.clone().cross(axis).normalize()
      for(let j=0;j<sides;j++){
        const a=tau*j/sides,r=radius(i/last,a)
        add(p.clone().addScaledVector(u,cos(a)*r).addScaledVector(v,sin(a)*r),extra?.(i/last,a))
        if(i){const k=start+i*sides,n=(j+1)%sides;idx.push(k+j-sides,k+n,k+j,k+j-sides,k+n-sides,k+n)}
      }
    })
    // Close both ends, so no stick looks hollow.
    if(sides>5)for(const [p,ring,flip] of [[path[0],start,1],[path[last],start+last*sides,0]]){
      const c=add(p,extra?.(flip?0:1,0))
      for(let j=0;j<sides;j++){const a=ring+j,b=ring+(j+1)%sides;idx.push(c,flip?b:a,flip?a:b)}
    }
  }
  function grid(n,m,point,extra){
    const b=pos.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      add(point(i/n,j/m),extra(i/n,j/m))
      if(i&&j){const k=b+i*(m+1)+j;idx.push(k-m-2,k-1,k,k-m-2,k,k-m-1)}
    }
  }
  function solid(g,x,y,z,e=[0,0,0,1]){
    const b=pos.length/3,p=g.attributes.position
    for(let i=0;i<p.count;i++)add(vec(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z),e)
    for(const i of g.index.array)idx.push(b+i)
    g.dispose()
  }
  function done(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('extra',new T.Float32BufferAttribute(ex,4))
    g.setIndex(idx);g.computeVertexNormals()
    return g
  }
  return {add,tube,grid,solid,done,idx}
}

// paint sets `c`, the colour, and `relief`, the height of the surface.
function matter(clock,name,{paint,bend='',light='',bump=0,rough=.9,side=T.FrontSide,soft=false,uniforms={}}){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:rough,metalness:0,side})
  // This surface brings its own detail, so the shared landscape pass skips it.
  m.userData.real=false
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{time:clock,vol:{value:volumeNoise()}},uniforms)
    s.vertexShader='attribute vec4 extra;varying vec4 ex;varying vec3 P;uniform float time,fat;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      ex=extra;
      #ifdef USE_INSTANCING
        vec3 anchor=instanceMatrix[3].xyz;P=anchor;
      #else
        vec3 anchor=position;P=position;
      #endif
      ${bend}`)
    if(soft)s.vertexShader=s.vertexShader.replace('#include <defaultnormal_vertex>',`
      { // Light the crown as one soft mass, not as thousands of blades.
        vec3 heart=instanceMatrix[3].xyz,away=normalize(vec3(heart.x,1.25,heart.z));mat3 im=mat3(instanceMatrix);
        objectNormal=normalize(normalize(mix(normalize(im*objectNormal),away,.62))*im);
      }
      #include <defaultnormal_vertex>`)
    s.fragmentShader=`precision highp sampler3D;varying vec4 ex;varying vec3 P;uniform sampler3D vol;uniform float time;
      vec4 vt(vec3 p){return texture(vol,p);}
      float relief=0.;
      vec3 bumped(vec3 n,float h){
        vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r=cross(b,n),q=cross(n,a);float d=dot(a,r);
        vec3 v=abs(d)*n-sign(d)*(dFdx(h)*r+dFdy(h)*q);return dot(v,v)>0.?normalize(v):n;
      }\n`.replace('vec3 bumped','//BUMP\nvec3 bumped')+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        {vec3 c=diffuseColor.rgb;${paint}diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>',bump?`#include <normal_fragment_maps>\nnormal=bumped(normal,relief*${bump.toFixed(3)});`:'#include <normal_fragment_maps>')
      .replace('#include <opaque_fragment>',`${light}\n#include <opaque_fragment>`)
    // The bump helper reads vViewPosition, so it has to follow that line.
    const [head,rest]=s.fragmentShader.split('//BUMP\n'),end=rest.indexOf('\n      }\n')+9
    s.fragmentShader=head+rest.slice(end).replace('void main() {',rest.slice(0,end)+'void main() {')
    if(soft)s.fragmentShader=s.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;')
  }
  m.customProgramCacheKey=()=>'ember-'+name
  return m
}
function put(root,name,g,m,shadow=true){
  const o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=shadow;root.add(o)
  return o
}

const W=1.25,L=1.4,H=2.2
const weave=`vec3 A=vt(P*.23).rgb,B=vt(P*.9).rgb,C=vt(P*3.7).rgb;vec2 w=ex.xy;
  float near=1.-smoothstep(.0025,.006,max(fwidth(w.x),fwidth(w.y))),threads=.5+near*(.25*sin(w.x*520.)+.25*sin(w.y*520.));
  float seam=abs(fract(w.x/1.17+.5)-.5)*1.17,line=smoothstep(.022,.014,seam),stitch=line*step(.42,fract(w.y*17.))*smoothstep(.012,.007,abs(seam-.009));
  c=mix(vec3(.50,.385,.235),vec3(.68,.56,.38),A.r*.6+B.r*.5)*(.78+.32*C.r);
  c=mix(c,vec3(.2,.145,.085),smoothstep(1.7,2.6,w.y+.7*(B.r-.5))*.72);
  c=mix(c,vec3(.27,.235,.15),smoothstep(.56,.74,A.g+.25*C.r)*.5);
  float band=smoothstep(.02,.012,abs(w.y-.42))+smoothstep(.02,.012,abs(w.y-.66)),dia=smoothstep(.05,.035,abs(abs(fract(w.x*4.2)-.5)*.36+abs(w.y-.54)-.075));
  c=mix(c,vec3(.36,.085,.05)*(.7+.6*C.r),(smoothstep(.2,.15,w.y)+max(band,dia)*step(ex.z,.5))*.85);
  c=mix(c,vec3(.16,.1,.06),stitch*.8)*(1.-.22*line)*(.93+.1*threads);
  relief=B.r*.5+C.r*.22+threads*.045+line*.12;
  if(ex.z<.5){ // The star patch of the First Watch, sewn on by hand.
    vec2 q=w-vec2(1.62,1.27);float d=length(q)/.2,a=atan(q.y,q.x)/6.2831853*8.,t=abs(fract(a)-.5)*2.,tip=mod(floor(a+.5),2.)<.5?.82:.52;
    float star=smoothstep(.03,-.03,d-mix(.26,tip,pow(t,1.6))),disc=smoothstep(1.02,.98,d),ring=smoothstep(.05,.02,abs(d-.93))*step(.35,fract(a*5.));
    c=mix(c,vec3(.035,.055,.12)*(.7+.6*C.r),disc);c=mix(c,vec3(.72,.42,.13)*(.7+.5*C.r),max(star,ring)*disc);relief+=disc*.12+star*.1;
  }`
const lampAt=vec(0,1.79,.5)

export function canvasTent({scene,clock,ground,block,mobile},x,z){
  const root=new T.Group(),y=ground(x,z)
  root.name='Canvas tent';root.position.set(x,y,z);root.rotation.y=-Math.atan2(.8,.6);scene.add(root)
  const world=(u,v)=>[x+.6*u-.8*v,z+.8*u+.6*v]
  // Height of the real slope under any point of the tent.
  const low=(u,v)=>ground(...world(u,v))-y
  for(const s of [-1,1])for(let j=0;j<4;j++)block(...world(s*.98,-1.04+j*.71),.5)
  block(...world(0,-1.24),.52)

  // Cloth hangs between the ridge and the pegs, and pulls tight at each rope.
  // It is draped over the ridge pole, which bends a little under the weight.
  const sag=.13,bow=v=>H+.055-.03*(1-min(1,v*v)),ridge=v=>bow(v)+.175
  const cloth=(s,f,v)=>{
    const drop=sag*1.2*sin(PI*pow(f,.85))*(1-.45*v*v),tight=sin(v*tau)**2
    const fold=.02*sin(v*21+f*5+s)*f*(1-f*.4)+.05*smooth(0,.14,f)*(noise(v*2.6+s*4+9,f*3.2+3)-.5)+.02*sin(v*PI*4+f*9)*f**3
    const hem=.05+.075*tight+low(s*W,v*L)
    return vec(s*(W*1.03*f-drop*.62+fold),max(hem-.03,mix(ridge(v),hem,f)-drop*.8+fold*.6),v*(L+.05*f))
  }
  const sheet=shape(),n=mobile?40:110,m=mobile?20:54
  for(const s of [-1,1]){
    sheet.grid(n,m,(a,f)=>cloth(s,f,a*2-1),(a,f)=>[a*2*L,f*2.6,0,1])
    // A door curtain, gathered and tied half way up.
    sheet.grid(mobile?30:54,mobile?16:40,(w,f)=>{
      const top=cloth(s,f,1),open=mix(.96,.33,smooth(.02,.52,f))+.22*smooth(.55,1,f)
      const half=abs(top.x),inner=half*(1-open*.62*(1-exp(-6*f)))
      const folds=sin(w*30+f*2)*.035*smooth(.04,.4,f)*(1-.55*exp(-(((f-.52)*9)**2)))
      return vec(s*mix(half,inner,w),top.y+.004,top.z-.13+folds+.06*sin(PI*w)*f)
    },(w,f)=>[w*1.3+4,f*2.6,1,1])
  }
  sheet.grid(mobile?20:40,mobile?16:30,(a,f)=>{
    const s=a*2-1,p=cloth(Math.sign(s)||1,f,-1)
    return vec(abs(p.x)*s,p.y,-L-.05*f-.05*sin(f*PI)*(1-s*s))
  },(a,f)=>[a*3+8,f*2.6,2,1])
  put(root,'Tent • canvas',sheet.done(),matter(clock,'canvas',{side:T.DoubleSide,bump:.045,paint:weave,
    bend:`float loose=sin(3.14159*clamp(extra.y/2.6,0.,1.));
      transformed.x+=loose*.016*sin(time*1.5+position.z*2.4)*(1.+.5*sin(time*.4));
      transformed.z+=extra.z*(1.-step(1.5,extra.z))*(.012+.03*loose)*sin(time*1.3+position.x*5.);`,
    // Lamplight soaks through the cotton.
    light:`{float d=length(P-vec3(0.,1.79,.5));outgoingLight+=diffuseColor.rgb*vec3(1.,.55,.2)*.2/(1.+d*d*1.3)*(.93+.07*sin(time*7.)*sin(time*3.1));}`}))

  const wood=shape(),rope=shape(),peg=shape(),span=mobile?6:17,loop=mobile?8:14
  const pole=(a,b,w)=>wood.tube(Array.from({length:14},(_,i)=>{
    const p=a.clone().lerp(b,i/13);p.x+=.012*sin(i*1.1+a.z);return p
  }),(t,g)=>w*(1-.18*t)*(1+.1*(noise(cos(g)*2+7,t*9+sin(g)*2+a.x)-.5)),mobile?9:14)
  const tie=(a,b,slack=.04)=>rope.tube(Array.from({length:span+1},(_,i)=>{
    const t=i/span;return a.clone().lerp(b,t).add(vec(0,-slack*sin(PI*t),0))
  }),()=>.0105,mobile?5:7)
  const stake=(u,v,s)=>{
    const h=low(u,v);peg.tube([vec(u-.03*s,h-.14,v),vec(u+.045*s,h+.17,v),vec(u+.05*s,h+.2,v)],t=>.026*(t>.9?.4:1),9);return h
  }
  for(const v of [-1,1]){
    const e=v*(L+.08)
    for(const s of [-1,1])pole(vec(s*(W+.06),low(s*W,e)-.08,e),vec(-s*.12,H+.24,e),.041)
    for(let k=0;k<7;k++)rope.tube(Array.from({length:loop+1},(_,i)=>{
      const a=i/loop*tau;return vec(cos(a)*.075,H-.005+k*.017+sin(a)*.03,e+sin(a)*.07)
    }),()=>.0095,mobile?4:6)
  }
  wood.tube(Array.from({length:21},(_,i)=>{const z=(i/10-1)*(L+.28);return vec(.006*sin(i*1.1),bow(z/L),z)}),
    (t,g)=>.04*(1-.12*t)*(1+.1*(noise(cos(g)*2+7,t*9+sin(g)*2)-.5)),mobile?9:14)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const v=(i/2-1)*(L+.05),h=stake(s*(W+.18),v,s)
      tie(vec(s*W*1.02,low(s*W,v)+.06,v),vec(s*(W+.2),h+.11,v),.005)
    }
    for(const v of [-1,1]){
      const u=s*(W+.45),q=v*(L+.5),h=stake(u,q,s)
      tie(vec(0,H+.07,v*(L+.12)),vec(u+.03*s,h+.12,q),.05)
    }
    const p=cloth(s,.52,1)
    for(let k=0;k<3;k++)rope.tube(Array.from({length:loop+1},(_,i)=>{
      const a=i/loop*tau;return vec(p.x*.9+cos(a)*(abs(p.x)*.1+.03),p.y+k*.014,p.z-.09+sin(a)*.05)
    }),()=>.008,mobile?4:6)
  }
  put(root,'Tent • poles',wood.done(),matter(clock,'poles',{bump:.03,paint:'vec4 A=vt(P*vec3(5.,1.1,5.)),B=vt(P*3.1);c=mix(vec3(.085,.055,.036),vec3(.30,.215,.145),A.r)*(.55+.7*B.r);relief=A.r*.5;'}))
  put(root,'Tent • ropes',rope.done(),matter(clock,'ropes',{bump:.012,paint:'float t=sin((P.x+P.y*1.3+P.z)*190.)*(1.-smoothstep(.004,.012,fwidth(P.x+P.y*1.3+P.z)));c=vec3(.5,.38,.215)*(.72+.22*t)*(.7+.5*vt(P*3.).r);relief=t*.3;'}))
  put(root,'Tent • pegs',peg.done(),matter(clock,'pegs',{paint:'c=vec3(.3,.18,.095)*(.6+.8*vt(P*vec3(4.,1.5,4.)).r);'}))

  // Someone lives here: a bed roll, a woven rug and a lamp.
  const roll=shape()
  roll.grid(mobile?64:90,mobile?6:12,(i,j)=>{
    const a=i*tau*4.2,r=.035+.0069*a;return vec((j-.5)*1.05,low(0,-.95)+.2+sin(a)*r,-.95+cos(a)*r)
  },(i,j)=>[j,i,0,1])
  put(root,'Tent • bed roll',roll.done(),matter(clock,'roll',{side:T.DoubleSide,bump:.03,paint:'float s=step(.5,fract(ex.x*6.));c=mix(vec3(.11,.17,.19),vec3(.38,.13,.085),s*step(.12,abs(ex.x-.5)))*(.55+.8*vt(P*2.6).r);relief=vt(P*6.).r*.4;'}))
  const rug=shape()
  rug.grid(mobile?24:48,mobile?10:20,(i,j)=>{
    const u=(j-.5)*1.6,v=(i-.5)*2.5
    return vec(u+.02*sin(v*5),low(u,v)+.035+.02*noise(u*3+5,v*3+5)+.01*sin(u*9+v*4),v+.03*sin(u*4))
  },(i,j)=>[j,i,0,1])
  put(root,'Tent • rug',rug.done(),matter(clock,'rug',{side:T.DoubleSide,bump:.02,paint:'float z=fract(ex.y*7.),s=smoothstep(.3,.34,z)*smoothstep(.5,.46,z)+.8*smoothstep(.62,.64,z)*smoothstep(.72,.7,z);c=mix(vec3(.23,.055,.045),vec3(.55,.4,.2),s)*(.5+.9*vt(P*3.).r);'}))
  const lamp=shape(),{y:h,z:q}=lampAt
  for(let i=0;i<4;i++){const a=i/4*tau+.4;lamp.solid(new T.CylinderGeometry(.007,.007,.21,6),cos(a)*.066,h+.01,q+sin(a)*.066)}
  lamp.solid(new T.CylinderGeometry(.045,.092,.06,20),0,h+.145,q)
  lamp.solid(new T.CylinderGeometry(.088,.092,.035,20),0,h-.105,q)
  lamp.solid(new T.TorusGeometry(.045,.006,6,20),0,h+.21,q)
  const cord=bow(q/L)-h-.2;lamp.solid(new T.CylinderGeometry(.004,.004,cord,5),0,h+.2+cord/2,q)
  lamp.solid(new T.SphereGeometry(.042,18,14).scale(1,1.5,1),0,h,q,[1,0,0,1])
  put(root,'Tent • lamp',lamp.done(),matter(clock,'lamp',{rough:.45,
    paint:'c=vec3(.24,.15,.07)*(.6+.7*vt(P*5.).r);',light:'outgoingLight+=ex.x*vec3(6.,2.9,.85);'}),false)
  const light=new T.PointLight(0xffaa49,1.7,4.4,1.5);light.position.copy(lampAt);root.add(light)
  return t=>{light.intensity=1.7+.12*sin(t*7)*sin(t*3.1)}
}

// One wind moves wood and needles, so nothing comes apart.
const wind=`float reach=length(anchor.xz)*.5+max(anchor.y-2.,0.)*.1,gust=.6+.4*sin(time*.43+anchor.x*.3);
  vec3 push=vec3(sin(time*1.1+anchor.y*.5+anchor.x*.4),.35*sin(time*1.7+anchor.x*1.3+anchor.z),cos(time*.9+anchor.z*.6))*reach*reach*.012*gust;`
function grow(height,branches,dense){
  const r=dice(5253),wood=shape(),twigs=[],scale=height/7.4
  const trunk=t=>vec((-.62*t*t+.13*sin(t*6.2))*scale,height*t,(.1*sin(t*5+1)-.0842-.18*t)*scale)
  const girth=t=>(.235*(1-t)**.88+.012)*scale
  const rows=dense<.7?26:70,joints=dense<.7?5:7
  wood.tube(Array.from({length:rows+1},(_,i)=>{const p=trunk(i/rows);if(!i)p.y=-.3;return p}),(t,a)=>{
    // Roots push out near the ground.
    const flare=exp(-t*height*2.7)*(.35+1.15*max(0,.5+.5*cos(a*5+1.1*sin(a*2+4)))**2.2)
    return girth(t)*(1+flare*1.9+.13*(noise(cos(a)*2.4+9,t*height*1.1+sin(a)*2.4+5)-.5))
  },32,(t,a)=>[a/tau,t,0,1])
  for(let i=0;i<branches;i++){
    const t=.22+.75*((i+.5)/branches)**.92,turn=i*2.39996+r(-.35,.35)
    const reach=(2.75*(1.02-t)**.72*smooth(.12,.36,t)*r(.7,1.12)*(1+.2*cos(turn))+.12)*scale
    const start=trunk(t),lift=mix(-.3,.62,t*t)+r(-.08,.08),wave=r(-.12,.12)
    const out=vec(cos(turn),0,sin(turn)),side=vec(-out.z,0,out.x)
    const at=s=>start.clone().addScaledVector(out,reach*s).addScaledVector(side,reach*wave*sin(s*3)).add(vec(0,reach*(lift*s+.24*s*s-.1*sin(s*PI)),0))
    const thick=min(girth(t)*.5,.018+.022*reach)
    wood.tube(Array.from({length:joints+1},(_,k)=>at(k/joints)),s=>thick*(1-s)**.75+.006,dense<.7?5:6,s=>[s,t,1,mix(.45,1,s)])
    // Side branches lie in a loose flat fan, like an open hand.
    const n=Math.round((5+reach*7.5)*dense)
    for(let k=0;k<n;k++){
      const s=mix(.2,.99,(k+.5)/n),sign=k%2?1:-1,root=at(s),ahead=at(min(1,s+.03)).sub(at(s-.03)).normalize()
      const long=reach*.4*(1.06-s)**.62*r(.68,1.18)+.13
      const dir=ahead.clone().multiplyScalar(r(.5,.85)).addScaledVector(side,sign*r(.7,1)).add(vec(0,r(-.1,.2),0)).normalize()
      const go=q=>root.clone().addScaledVector(dir,long*q).add(vec(0,long*(.2*q*q-.05*sin(q*PI)),0)).addScaledVector(ahead,long*.18*q*q)
      if(long>.16)wood.tube([go(0),go(.5),go(1)],q=>.0085*(1-q)+.003,4,q=>[q,t,1,.7])
      const count=max(2,Math.round(long/.075*dense)),across=dir.clone().cross(up).normalize()
      for(let j=0;j<count;j++){
        const q=(j+.6)/count,p=go(q)
        const w=dir.clone().multiplyScalar(.85).addScaledVector(ahead,.35).addScaledVector(across,(j%2?1:-1)*r(.35,.9)*(1-q*.6)).add(vec(0,r(.02,.42),0)).normalize()
        // Needles deep inside the crown get less light.
        const open=clamp(p.clone().sub(trunk(clamp(p.y/height))).setY(0).length()/(reach+.2)),shade=mix(.3,1,open**.8)*mix(.78,1.05,t)
        twigs.push([place(p,w,r(.2,.31)/sqrt(dense),r(0,tau)),new T.Color().setHSL(r(.24,.325),r(.34,.5),r(.2,.29)*shade)])
      }
    }
  }
  for(let i=0;i<9;i++)twigs.push([place(trunk(.93+i*.009),vec(cos(i*2.4)*.5,1,sin(i*2.4)*.5).normalize(),.26,i),new T.Color().setHSL(.28,.42,.22)])
  // Shuffle, so that drawing only the first part thins the crown evenly.
  for(let i=twigs.length-1;i>0;i--){const j=Math.floor(r(0,i+1));[twigs[i],twigs[j]]=[twigs[j],twigs[i]]}
  return {wood:wood.done(),twigs}
}
function needles(count,width){
  const s=shape();s.tube([vec(),vec(0,.5,0),vec(0,.96,0)],t=>.016*(1-t)+.004,3,()=>[0,0,0,1])
  for(let i=0;i<count;i++){
    const t=i/count,a=i*2.39996,out=vec(cos(a),0,sin(a)),b=vec(0,t*.95,0)
    const dir=out.clone().multiplyScalar(.86-.4*t).add(vec(0,.55+.55*t,0)).normalize()
    const w=out.clone().cross(dir).normalize().multiplyScalar(width)
    const tip=b.clone().addScaledVector(dir,.36*(1-.35*t)*(1+.2*sin(i*7.7))).add(vec(0,-.03,0))
    const k=s.add(b.clone().sub(w),[0,1,0,1]);s.add(b.clone().add(w),[0,1,0,1]);s.add(tip,[1,1,0,1]);s.idx.push(k,k+1,k+2)
  }
  return s.done()
}
// Share of the crown drawn at a distance. Fewer twigs grow a little wider.
export const crownShare=distance=>clamp(max(.2,9/max(9,distance)))

export function oldPine({scene,clock,ground,block,mobile},x,z){
  const root=new T.Group(),y=ground(x,z),height=6.1,fat={value:1}
  root.name='Old pine';root.position.set(x,y,z);scene.add(root);block(x,z,.3)
  const {wood,twigs}=grow(height,mobile?44:56,mobile?.6:.85)
  // Roots follow the slope and end below it, so none hangs in the air.
  const foot=wood.attributes.position
  for(let i=0;i<foot.count;i++){
    const u=foot.getX(i),h=foot.getY(i),v=foot.getZ(i)
    if(h<.8&&Math.hypot(u,v)<1.2)foot.setY(i,h+(ground(x+u,z+v)-y)*(1-smooth(-.1,.8,h)))
  }
  wood.computeVertexNormals()
  put(root,'Pine • trunk and branches',wood,matter(clock,'bark',{bump:.05,bend:wind+'transformed+=push;',paint:`
    float up=clamp(P.y/${height.toFixed(1)},0.,1.);vec3 q=vec3(P.x*1.05,P.y*.21,P.z*1.05);vec4 A=vt(q),B=vt(q*vec3(2.7,2.9,2.7)+.3),C=vt(P*2.9);
    float crack=smoothstep(0.,.13,abs(A.r-.5+.34*(B.r-.5))),plate=crack*(.72+.5*B.g);
    c=mix(vec3(.028,.018,.013),mix(vec3(.36,.285,.225),vec3(.56,.27,.125),smoothstep(.25,.75,up+.3*(A.g-.5))),plate)*(.66+.62*C.r);
    c=mix(c,vec3(.25,.26,.23),smoothstep(.58,.75,B.r)*.4*(1.-up));
    c=mix(c,vec3(.062,.095,.02)*(.7+.7*C.g),smoothstep(.55,0.,P.y*.6-A.b*.5)*smoothstep(.35,.7,B.g));
    c*=mix(.5,1.,ex.w);relief=(crack*.6+B.r*.28)*(1.-.75*ex.z)+C.r*.06;`}))
  const leaf=new T.InstancedMesh(needles(mobile?20:50,mobile?.034:.0175),matter(clock,'needles',{side:T.DoubleSide,rough:.62,soft:true,uniforms:{fat},
    bend:wind+`push+=vec3(sin(time*5.+anchor.x*9.),sin(time*4.3+anchor.z*8.),cos(time*4.7+anchor.y*9.))*.006*position.y;
      transformed*=fat;mat3 turn=mat3(instanceMatrix);transformed+=push*turn/dot(turn[0],turn[0]);`,
    paint:'c*=mix(.52,1.35,ex.x);c=mix(c,vec3(.12,.07,.035),step(ex.y,.5));',
    // The low moon shines through the thin tips.
    light:`#if NUM_DIR_LIGHTS > 0
      {float through=pow(max(dot(normalize(-vViewPosition),directionalLights[0].direction),0.),2.);outgoingLight+=diffuseColor.rgb*directionalLights[0].color*through*.55*vec3(1.05,1.05,.7);}
    #endif`}),twigs.length)
  twigs.forEach(([m,c],i)=>{leaf.setMatrixAt(i,m);leaf.setColorAt(i,c)})
  leaf.name='Pine • needles';leaf.castShadow=leaf.receiveShadow=true;leaf.computeBoundingSphere();root.add(leaf)
  // Fallen needles gather around the roots.
  const r=dice(77),litter=shape()
  for(let i=0;i<(mobile?500:1400);i++){
    const a=r(0,tau),d=.3+1.9*r()**.7,u=cos(a)*d,v=sin(a)*d,b=r(0,tau),k=r(.06,.1),h=ground(x+u,z+v)-y+.012
    const p=vec(u,h,v),w=vec(-sin(b)*.004,0,cos(b)*.004),n=litter.add(p.clone().add(w)),t=r()
    litter.add(p.clone().sub(w),[t,0,0,1]);litter.add(vec(u+cos(b)*k,h+.012,v+sin(b)*k),[t,0,0,1]);litter.idx.push(n,n+1,n+2)
  }
  const floor=put(root,'Pine • fallen needles',litter.done(),matter(clock,'litter',{side:T.DoubleSide,paint:'c=mix(vec3(.09,.045,.02),vec3(.25,.13,.05),ex.x);'}),false)
  floor.receiveShadow=true
  // The first frames draw the still shadow map, so they use the whole crown.
  let frames=0
  return camera=>{
    if(frames++<3)return
    const share=crownShare(Math.hypot(camera.position.x-x,camera.position.y-y-3,camera.position.z-z))
    leaf.count=Math.ceil(twigs.length*share);fat.value=pow(share,-.36)
  }
}
