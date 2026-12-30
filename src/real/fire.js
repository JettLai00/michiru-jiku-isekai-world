import * as T from 'three'
import {random} from '../route.js'
import {noise} from '../scenery/horizon.js'
import {volumeNoise,dither} from './volume.js'

// A wood fire built from its causes. Logs lean on a coal bed, heat chars their
// upper ends, and one gust drives flame, smoke, sparks and the light they cast.
const {sin,cos,PI,exp,pow,max,min}=Math,tau=PI*2
const vec=(...p)=>new T.Vector3(...p)

function rough(geo,amount,scale,seed){
  const p=geo.attributes.position,v=vec(),n=geo.attributes.normal,m=vec()
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);m.fromBufferAttribute(n,i)
    const a=noise(v.x*scale+seed,v.y*scale+v.z*scale*.7)-.5,b=noise(v.z*scale*2.3+seed,v.y*scale*2.1-v.x*scale)-.5
    v.addScaledVector(m,amount*(a*1.4+b*.6))
    p.setXYZ(i,v.x,v.y,v.z)
  }
  geo.computeVertexNormals()
  return geo
}
function merge(list){
  const pos=[],nor=[],heat=[],idx=[]
  for(const {g,h,m} of list){
    const base=pos.length/3
    if(m)g.applyMatrix4(m)
    pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array)
    for(let i=0;i<g.attributes.position.count;i++)heat.push(...h(i,g))
    for(const i of g.index.array)idx.push(base+i)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('heat',new T.Float32BufferAttribute(heat,3));g.setIndex(idx)
  return g
}
// Red-hot iron and wood share one colour ramp. t=0 is dark, 1 is yellow-white.
const ramp=`vec3 ember(float t){t=clamp(t,0.,1.);return vec3(pow(t,1.15)*3.4,pow(t,2.7)*1.55,pow(t,5.6)*.55);}\n`

function hotMaterial(time,tex3){
  const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.94,metalness:0})
  m.userData.real=false
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{time,vol:{value:tex3}})
    s.vertexShader='attribute vec3 heat;varying vec3 hot,rest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhot=heat;rest=position;')
    s.fragmentShader='precision highp sampler3D;\nvarying vec3 hot,rest;uniform float time;uniform sampler3D vol;\nfloat bumpAt(vec3 p){return .021*texture(vol,p*3.1).r+.011*texture(vol,p*7.3+.3).g+.004*texture(vol,p*15.).r;}\n'+ramp+s.fragmentShader
    .replace('#include <color_fragment>',`
      // hot.x is stored heat, hot.y distance along the grain, hot.z the kind:
      // 0 coal, 1 log, 2 stone.
      vec4 a=texture(vol,rest*2.1),b=texture(vol,rest*6.7+.3),c=texture(vol,rest*vec3(17.,15.,17.));
      float breath=.78+.22*sin(time*1.7+a.r*19.)+.1*sin(time*5.3+b.r*23.);
      vec3 body;float relief=0.,glow=0.;
      if(hot.z>1.5){
        body=mix(vec3(.115,.108,.104),vec3(.27,.245,.215),a.r*.7+b.r*.5);
        body*=.7+.55*c.r;
        body=mix(body,vec3(.018,.015,.014),clamp(hot.x*1.25-.1+.5*(a.r-.5),0.,.93));
        relief=.012*b.r+.006*c.r;
      }else{
        float crack=1.-smoothstep(.02,.16,abs(b.r-.5+.32*(c.r-.5)));
        float scale=smoothstep(.36,.6,b.g);
        float char=hot.z>.5?smoothstep(.12,.5,hot.x+.32*(a.r-.5)):1.;
        float grain=texture(vol,vec3(rest.x*9.+rest.z*7.,rest.y*1.6,hot.y*.9)).r;
        vec3 bark=mix(vec3(.052,.034,.024),vec3(.23,.145,.088),grain)*(.72+.5*b.r);
        vec3 coal=mix(vec3(.007,.0065,.007),vec3(.036,.033,.034),scale*c.r);
        // Pale ash settles where a burnt surface has stopped glowing.
        float ash=smoothstep(.5,.72,a.r+.2*b.r)*smoothstep(.55,.95,hot.x)*(hot.z>.5?.55:.8);
        body=mix(mix(bark,coal,char),vec3(.31,.29,.275)*(.6+.6*c.r),ash*.62);
        float live=smoothstep(.34,.92,hot.x+.5*(a.g-.42));
        glow=live*(.13+.87*crack)*breath*(1.-.62*ash);
        relief=.016*scale-.012*crack+.006*grain*(1.-char);
      }
      diffuseColor.rgb=body;`)
    .replace('#include <normal_fragment_maps>',`
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),px=dFdx(rest),py=dFdy(rest);
      float h0=bumpAt(rest),hx=bumpAt(rest+px)-h0,hy=bumpAt(rest+py)-h0;
      vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
      normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2));`)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=ember(glow*.92)*1.35;')
  }
  return m
}

const flameVertex=`varying vec3 local;
  void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
// March through the hot gas. Tongues are carried upward by a rising noise
// field. Front logs block the ray, so flame sits between and behind them.
const flameFragment=(steps,count)=>`precision highp sampler3D;
  varying vec3 local;uniform vec3 eye;uniform float time,gust;uniform sampler3D vol;uniform vec4 logA[${count}],logB[${count}];
  ${dither}
  float capsule(vec3 ro,vec3 rd,vec3 pa,vec3 pb,float r){
    vec3 ba=pb-pa,oa=ro-pa;
    float baba=dot(ba,ba),bard=dot(ba,rd),baoa=dot(ba,oa),rdoa=dot(rd,oa),oaoa=dot(oa,oa);
    float a=baba-bard*bard,b=baba*rdoa-baoa*bard,c=baba*oaoa-baoa*baoa-r*r*baba,h=b*b-a*c;
    if(h<0.)return 1e5;
    float t=(-b-sqrt(h))/a,y=baoa+t*bard;
    return y>0.&&y<baba&&t>0.?t:1e5;
  }
  vec2 gas(vec3 p){
    float y=p.y;
    // Air is drawn in at the base and accelerates as it rises.
    vec3 q=vec3(p.x,y,p.z);
    vec3 slow=texture(vol,vec3(q.x*.52,q.y*.36-time*.46,q.z*.52)).rgb-.5;
    vec3 fast=texture(vol,vec3(q.x*1.24+.4,q.y*.72-time*1.02,q.z*1.24)).rgb-.5;
    q.xz+=(slow.xy*.5+fast.xy*.34)*smoothstep(.12,1.,y);
    q.x-=gust*y*y*.3;
    float field=-1.,angle;
    for(int i=0;i<6;i++){
      float f=float(i);
      angle=f*2.4+.25*sin(time*.7+f);
      float reach=i==0?0.:.15+.06*sin(f*3.7);
      vec2 c=vec2(cos(angle),sin(angle))*reach*(1.-.62*smoothstep(0.,.75,y));
      float h=(i==0?1.24:.58+.3*fract(f*.618))*(.79+.21*sin(time*(2.1+f*.37)+f*4.));
      float v=y/h;
      float w=(i==0?.2:.125)*(.72+.75*sqrt(max(v,0.)))*pow(max(0.,1.-v),.85);
      if(v<1.)field=max(field,1.-length(q.xz-c)/max(w,.01));
    }
    float tear=texture(vol,vec3(q.x*2.9,q.y*.92-time*1.42,q.z*2.9)).r;
    float fine=texture(vol,vec3(q.x*6.4,q.y*1.7-time*2.3,q.z*6.4+.2)).r;
    float d=field-max(0.,1.28*(1.-tear)+.42*(1.-fine)-.6)*(.32+1.05*smoothstep(0.,.95,y));
    return vec2(smoothstep(.0,.22,d),clamp(d*1.15-.2*y,0.,1.));
  }
  void main(){
    vec3 rd=normalize(local-eye),ro=eye;
    vec3 lo=vec3(-.54,0.,-.54),hi=vec3(.54,1.56,.54);
    vec3 t0=(lo-ro)/rd,t1=(hi-ro)/rd,mn=min(t0,t1),mx=max(t0,t1);
    float near=max(max(max(mn.x,mn.y),mn.z),0.),far=min(min(mx.x,mx.y),mx.z);
    if(far<=near)discard;
    for(int i=0;i<${count};i++)far=min(far,capsule(ro,rd,logA[i].xyz,logB[i].xyz,logA[i].w*.93));
    if(far<=near)discard;
    float dt=(far-near)/float(${steps});
    float t=near+dt*grainAt(gl_FragCoord.xy+fract(time*7.)*61.);
    vec3 sum=vec3(0.);float through=1.;
    for(int i=0;i<${steps};i++){
      vec3 p=ro+rd*t;
      vec2 g=gas(p);
      if(g.x>.002){
        float heat=g.y;
        // Dense soot at the heart is yellow-white. Thin edges cool to red.
        vec3 c=mix(vec3(1.7,.19,.012),vec3(3.6,1.02,.13),smoothstep(.02,.36,heat));
        c=mix(c,vec3(5.2,2.9,.95),smoothstep(.3,.9,heat));
        c*=1.-.5*smoothstep(.55,1.5,p.y);
        float base=1.-smoothstep(.0,.15,p.y);
        c=mix(c,vec3(.13,.24,.95),base*(1.-smoothstep(.1,.5,heat))*.55);
        float k=g.x*dt*8.2;
        sum+=through*c*k;through*=exp(-k*.5);
      }
      t+=dt;
    }
    gl_FragColor=vec4(sum,1.-through);
    #include <colorspace_fragment>
  }`

export function campfire({scene,clock,ground,block,mobile},x,z){
  const y=ground(x,z),r=random(9157),roll=(a,b)=>a+(b-a)*r()
  const root=new T.Group();root.name='Campfire';root.position.set(x,y,z);scene.add(root)
  block(x,z,.62)
  const vol=volumeNoise(),pieces=[]
  // Field stones are set into the soil. Their inner faces carry the soot.
  for(let i=0,a=0;a<tau-.2;i++){
    const w=roll(.115,.185),g=rough(mergeVertices(new T.IcosahedronGeometry(1,mobile?3:5)),.34,1.7,i*11.3)
    a+=w/.6
    const c=vec(cos(a)*.63,w*.34,sin(a)*.63)
    const m=new T.Matrix4().compose(c,new T.Quaternion().setFromEuler(new T.Euler(roll(-.3,.3),roll(0,6),roll(-.3,.3))),vec(w*roll(.95,1.25),w*roll(.7,.98),w*roll(.85,1.1)))
    pieces.push({g,m,h:(k,q)=>{const p=q.attributes.position,X=p.getX(k),Z=p.getZ(k);return [max(0,min(1,(.69-Math.hypot(X,Z))*3.6))*.8,0,2]}})
    a+=w/.6+.012
  }
  // Coals pile deepest in the centre and cool toward the ring.
  for(let i=0;i<150;i++){
    const d=pow(r(),.62)*.47,a=i*2.4,s=roll(.022,.058)
    const g=rough(mergeVertices(new T.IcosahedronGeometry(1,mobile?1:2)),.55,1.9,i*3.7)
    const m=new T.Matrix4().compose(vec(cos(a)*d,.025+.085*(1-d/.5)+roll(-.012,.018),sin(a)*d),new T.Quaternion().setFromEuler(new T.Euler(r()*6,r()*6,r()*6)),vec(s*roll(.8,1.5),s*roll(.6,.95),s*roll(.8,1.3)))
    const heat=max(.08,1.02-d*1.75+roll(-.18,.12))
    pieces.push({g,m,h:()=>[heat,0,0]})
  }
  const bed=rough(new T.CircleGeometry(.6,40,0,tau).rotateX(-PI/2),0,1,0)
  pieces.push({g:bed,m:new T.Matrix4().makeTranslation(0,.022,0),h:(k,q)=>[max(0,.62-1.1*Math.hypot(q.attributes.position.getX(k),q.attributes.position.getZ(k))),0,0]})
  // Split logs lean together. Heat rises along each one to its burning tip.
  const logs=[]
  const poles=[[.15,.55,.06],[1.42,.58,.052],[2.52,.52,.066],[3.62,.57,.055],[4.7,.54,.062],[5.6,.5,.046]]
  for(const [i,[a,d,w]] of poles.entries()){
    const p=vec(cos(a)*d,.07,sin(a)*d),e=vec(cos(a+2.8)*.1,.5+.05*sin(i*3),sin(a+2.8)*.1)
    const rows=34,ring=18,pos=[],nor=[],idx=[],heat=[]
    const axis=e.clone().sub(p),len=axis.length();axis.normalize()
    const u=vec(0,1,.2).cross(axis).normalize(),v=axis.clone().cross(u)
    const bend=roll(-.03,.03)
    for(let j=0;j<=rows;j++){
      const t=j/rows,taper=w*(1.06-.42*pow(t,3.2))*(j===0||j===rows?.0001:1)
      const c=p.clone().lerp(e,Math.max(0,Math.min(1,(j-.5)/(rows-1)))).addScaledVector(u,bend*sin(PI*t))
      for(let k=0;k<ring;k++){
        const q=tau*k/ring,R=taper*(1+.2*(noise(cos(q)*2.2+i*9,sin(q)*2.2+t*1.5)-.5)+.14*(noise(q*3,t*11+i*7)-.5)*(1+t))
        const s=c.clone().addScaledVector(u,R*cos(q)).addScaledVector(v,R*sin(q))
        pos.push(s.x,s.y,s.z);nor.push(0,0,0);heat.push(max(0,min(1,(t-.2)*1.5)),t*len*3+i,1)
        if(j){const n=j*ring+k,m=j*ring+(k+1)%ring;idx.push(n-ring,m-ring,m,n-ring,m,n)}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);g.computeVertexNormals()
    pieces.push({g,h:k=>heat.slice(k*3,k*3+3)})
    logs.push([p,e,w])
  }
  const hearth=new T.Mesh(merge(pieces),hotMaterial(clock,vol))
  hearth.name='Charred logs and coals';hearth.receiveShadow=true;root.add(hearth)

  const box=new T.BoxGeometry(1.08,1.56,1.08).translate(0,.78,0)
  const gust={value:0},eye={value:vec()}
  const flame=new T.Mesh(box,new T.ShaderMaterial({
    side:T.BackSide,transparent:true,depthWrite:false,depthTest:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{time:clock,gust,eye,vol:{value:vol},logA:{value:logs.map(([p,,w])=>new T.Vector4(p.x,p.y,p.z,w))},logB:{value:logs.map(([,e])=>new T.Vector4(e.x,e.y,e.z,0))}},
    vertexShader:flameVertex,fragmentShader:flameFragment(mobile?28:60,logs.length)}))
  flame.name='Living flame';flame.renderOrder=6
  // Reading the back faces keeps the fire whole when the camera leans inside.
  flame.material.depthTest=true
  root.add(flame)

  // Smoke rises from the flame tips, cools, widens and leans with the breeze.
  const puffs=[],corner=[],faces=[],seed=[]
  const total=mobile?22:38
  for(let i=0;i<total;i++){
    const k=i*4;for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){puffs.push(0,1.1,0);corner.push(u,v);seed.push(i/total,r(),r())}
    faces.push(k,k+1,k+2,k,k+2,k+3)
  }
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(puffs,3));sg.setAttribute('uv',new T.Float32BufferAttribute(corner,2));sg.setAttribute('seed',new T.Float32BufferAttribute(seed,3));sg.setIndex(faces)
  const smoke=new T.Mesh(sg,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock,gust,vol:{value:vol}},
    vertexShader:`attribute vec3 seed;uniform float time,gust;varying vec2 q;varying vec3 life;
      void main(){
        float t=fract(seed.x+time*.085);q=uv;
        vec3 p=position;
        p.y+=t*4.9;
        p.x+=.2*(seed.y-.5)+t*t*1.75+.17*sin(time*.9+seed.z*6.+t*5.)*t+gust*t*.4;
        p.z+=.2*(seed.z-.5)+.36*sin(time*.6+seed.y*6.+t*4.)*t-.4*t*t;
        life=vec3(t,seed.yz);
        vec4 view=modelViewMatrix*vec4(p,1.);
        float a=seed.y*6.3+t*1.4;view.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*uv*(.17+.98*t);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`precision highp sampler3D;varying vec2 q;varying vec3 life;uniform float time;uniform sampler3D vol;
      void main(){
        float n=texture(vol,vec3(q*.31+life.yz,life.x*.7+life.y)).r,f=texture(vol,vec3(q*.86+life.zy,life.x*1.3)).g;
        float a=smoothstep(1.,.15,length(q)+.95*(.52-n)+.35*(.5-f));
        float age=life.x;
        a*=smoothstep(0.,.13,age)*pow(1.-age,1.5)*.115;
        vec3 c=mix(vec3(.62,.22,.065),vec3(.115,.128,.165),smoothstep(0.,.32,age));
        gl_FragColor=vec4(c*(.62+.7*n),a);
        #include <colorspace_fragment>
      }`}))
  smoke.name='Wood smoke';smoke.frustumCulled=false;smoke.renderOrder=7;root.add(smoke)

  // Sparks leave with the gas, streak along their own velocity and burn out.
  const sp=[],sc=[],ss=[],si=[],sparks=mobile?46:90
  for(let i=0;i<sparks;i++){
    const k=i*4,a=roll(0,tau),d=roll(0,.2)
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){sp.push(cos(a)*d,.22,sin(a)*d);sc.push(u,v);ss.push(0,0,0)}
    const q=[r(),r(),r()];for(let j=0;j<4;j++)ss.splice((k+j)*3,3,...q)
    si.push(k,k+1,k+2,k,k+2,k+3)
  }
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(sp,3));pg.setAttribute('uv',new T.Float32BufferAttribute(sc,2));pg.setAttribute('seed',new T.Float32BufferAttribute(ss,3));pg.setIndex(si)
  const spark=new T.Mesh(pg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:clock,gust},
    vertexShader:`attribute vec3 seed;uniform float time,gust;varying vec2 q;varying float heat;
      vec3 path(float t){
        float a=seed.y*6.283;
        return vec3(.52*t*t+.16*sin(a+t*7.+seed.x*9.)*t+gust*t*.3,(1.35+1.5*seed.z)*t*(1.-.16*t),.22*cos(a*2.+t*6.)*t);
      }
      void main(){
        float cycle=time*(.24+.36*seed.x)+seed.y*13.,t=fract(cycle);
        // Most cycles are empty, so sparks arrive in small uneven bursts.
        float live=step(.5-.3*gust,fract(sin(floor(cycle)*12.99+seed.z*78.2)*437.5));
        vec3 p=position+path(t),b=position+path(t+.012);
        vec4 A=modelViewMatrix*vec4(p,1.),B=modelViewMatrix*vec4(b,1.);
        vec2 dir=normalize(B.xy-A.xy+vec2(1e-5));
        float w=.0042+.0042*seed.z;
        A.xy+=dir*uv.y*w*3.4+vec2(-dir.y,dir.x)*uv.x*w;
        q=uv;heat=live*pow(1.-t,1.3)*smoothstep(0.,.04,t)*(.66+.34*sin(time*31.+seed.y*50.));
        gl_Position=projectionMatrix*A;
      }`,
    fragmentShader:`varying vec2 q;varying float heat;
      void main(){float f=max(0.,1.-dot(q,q));gl_FragColor=vec4(vec3(5.8,1.75,.26)*(.4+heat),f*heat);
      #include <colorspace_fragment>
      }`}))
  spark.name='Sparks';spark.frustumCulled=false;spark.renderOrder=8;root.add(spark)

  // The light follows the visible gas: a warm body and a low coal glow.
  const light=new T.PointLight(0xff9a50,13,14,1.8),coals=new T.PointLight(0xff3d10,1.7,2.6,2)
  light.position.y=.72;coals.position.y=.2;root.add(light,coals)
  const at=vec()
  flame.onBeforeRender=(_,__,camera)=>{eye.value.copy(at.setFromMatrixPosition(camera.matrixWorld)).sub(root.position);flame.material.uniformsNeedUpdate=true}
  return t=>{
    gust.value=pow(.5+.5*sin(t*.61+1.3*sin(t*.23)),4)
    const f=.5*sin(t*9.1)+.32*sin(t*14.7+1.2)+.28*sin(t*5.3+sin(t*2.1)*2)+.2*sin(t*23.)
    light.intensity=15*(1+.13*f+.16*gust.value)
    light.position.set(.05*sin(t*6.3)+.1*gust.value,.7+.05*f,.05*cos(t*7.7))
    coals.intensity=1.5+.3*sin(t*1.7)
  }
}
// Icosahedra arrive unwelded. Weld them so displaced stones shade smoothly.
function mergeVertices(g){
  const p=g.attributes.position,map=new Map(),pos=[],idx=[]
  for(let i=0;i<p.count;i++){
    const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e4)).join()
    if(!map.has(k)){map.set(k,pos.length/3);pos.push(p.getX(i),p.getY(i),p.getZ(i))}
    idx.push(map.get(k))
  }
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(pos.slice(),3));o.setIndex(idx)
  return o
}
