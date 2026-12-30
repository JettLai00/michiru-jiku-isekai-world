import * as T from 'three'
import { random, smooth, ground, trail, locations, roads, size, res } from '../route.js'
import { noise } from './horizon.js'
import { atlas } from './meadow.js'
import { daySky, cloudSea, peakMaterial } from '../real/day.js'

const {sin,cos,PI,abs,sqrt,min,max}=Math, tau=PI*2
// Morning comes in from the side, so every stack, arch and waterfall has a warm
// face and a cool one. The sky, the cloud, the shadows and the peaks share it.
const morning=[-206,128,-128]
const sun=new T.Vector3(...morning).normalize()
const butter=0xffe697,gold=0xe2a243,bronze=0x95603a,marble=0xffefd3,slate=0x43527a
const azure=0x158eae,pearl=0xcafcff
const nearIsland=(x,z)=>{
  let d=1e8
  for(const p of locations)d=Math.min(d,(x-p.x)**2+(z-p.z)**2)
  return sqrt(d)
}
function mesh(scene,name,g,material,shadow=false){
  const m=new T.Mesh(g,material)
  m.name=name
  m.castShadow=m.receiveShadow=shadow
  scene.add(m)
  return m
}

function sky({scene,clock,tex}){
  const m=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{clock,tex:{value:tex},sun:{value:sun}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 sun;
      uniform float clock;
      uniform sampler2D tex;
      float field(vec2 p){
        return texture2D(tex,p).r*.79+texture2D(tex,p*3.28).r*.16+texture2D(tex,p*9.7).r*.05;
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(0.,d.y);
        vec3 col=mix(vec3(.98,.94,.923),vec3(.29,.776,.95),smoothstep(.006,.27,h));
        col=mix(col,vec3(.065,.363,.782),smoothstep(.13,.62,h));
        col=mix(col,vec3(.056,.217,.599),smoothstep(.52,1.,h));
        float gap=length(d-sun);
        float sunward=pow(max(dot(d,sun),0.),8.);
        col+=vec3(.66,.25,.08)*sunward;
        vec2 p=d.xz/(h+.1);
        float cirrus=field(p*vec2(.015,.108)-clock*.00032);
        col=mix(col,vec3(.989,.989,1.),.45*smoothstep(.4,.8,cirrus));
        p=p*.058-vec2(.00049*clock,.0);
        float cloud=field(p);
        float crest=cloud-.264*h;
        float slope=cloud-field(p+sun.xz*.009);
        vec3 underside=mix(vec3(.56,.705,.916),vec3(.83,.79,.84),sunward);
        vec3 cumulus=mix(underside,vec3(1.,.996,.96),smoothstep(-.053,.037,slope+.24*h-.04));
        float cover=smoothstep(.476,.501,crest)*smoothstep(.032,.129,h);
        col=mix(col,cumulus,cover);
        col+=vec3(.58,.417,.209)*exp(-gap*8.);
        col+=vec3(1.,.849,.544)*(1.-smoothstep(.045,.048,gap));
        col+=vec3(.064,.05,.026)*exp(-abs(gap-.212)*110.);
        col=mix(vec3(.797,.896,1.),col,smoothstep(-.029,.073,d.y));
        gl_FragColor=sRGBTransferEOTF(vec4(max(col,0.),1.));
        #include <colorspace_fragment>
      }`
  })
  const dome=mesh(scene,'Morning light',new T.SphereGeometry(5,24,16),m)
  dome.frustumCulled=false
  dome.renderOrder=92
}

// Seed a tile with overlapping lobes. Cache the envelope, slopes and broad
// self-shadow once, then advect the surface in world space under the bridges.
function cloudMap(){
  const N=512,field=new Float32Array(N*N),roll=random(73091)
  function puff(x,z,r,h,y){
    const rx=r*(.94+.29*roll()),rz=r*(.79+.42*roll())
    for(let j=Math.floor(z-rz);j<=z+rz;j++){
      const v=(j-z)/rz
      for(let i=Math.floor(x-rx);i<=x+rx;i++){
        const u=(i-x)/rx, a=1-u*u-v*v
        if(a<=0)continue
        const at=(i&511)+(j&511)*N
        const top=y+h*sqrt(a),old=field[at]
        const w=Math.max(0,1-Math.abs(top-old)*.46)
        field[at]=Math.max(top,old)+.54*w*w
      }
    }
  }
  for(let i=0;i<410;i++){
    const x=roll()*N,z=roll()*N,r=15+roll()*24,h=3+roll()*9
    puff(x,z,r,h,0)
    for(let j=0;j<17;j++){
      const a=j*2.4,d=roll()*.96
      puff(x+cos(a)*r*d,z+sin(a)*r*d,r*(.093+.476*roll()),h*(.1+.33*roll()),h*(.94-.74*d*d))
    }
  }
  const at=(i,j)=>field[(i&511)+(j&511)*N]
  const data=new Uint8Array(N*N*4)
  const light=new T.Vector3()
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const x=at(i-1,j)-at(i+1,j),z=at(i,j-1)-at(i,j+1),h=at(i,j)
    const d=light.set(x,1.4,z).normalize().dot(sun)
    const occlusion=Math.max(0,at(i-5,j-8)-h,at(i-10,j-16)-h-2)
    data.set([Math.min(255,h*12),128+d*125,Math.min(255,occlusion*41),255],(i+j*N)*4)
  }
  const map=new T.DataTexture(data,N,N)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}
function clouds({scene,clock,tex,volume,mobile}){
  const map=cloudMap()
  const material=new T.ShaderMaterial({
    uniforms:{clock,map:{value:map},tex:{value:tex},sun:{value:sun}},
    vertexShader:`
      uniform float clock;
      uniform sampler2D map;
      varying vec3 p;varying vec2 uvCloud;
      void main(){
        p=position;
        uvCloud=p.xz/405.-vec2(.00067,.00023)*clock;
        p.y=-.85+texture2D(map,uvCloud).r*16.;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p;varying vec2 uvCloud;
      uniform sampler2D map;
      uniform sampler2D tex;
      uniform float clock;
      uniform vec3 sun;
      void main(){
        vec3 d=texture2D(map,uvCloud).rgb;
        vec3 detail=texture2D(map,uvCloud*3.92+vec2(clock*.0006,0.)).rgb;
        float grit=texture2D(tex,uvCloud*6.).r-.5;
        float lit=.92*d.g+.65*d.r-.48*d.b+.12*detail.g+.09*detail.r+.13*grit;
        vec3 air=normalize(p-cameraPosition);
        float glow=pow(max(dot(air,sun),0.),4.);
        vec3 blue=mix(vec3(.495,.671,.901),vec3(.87,.813,.9),.48*glow);
        vec3 col=mix(blue,vec3(1.,.993,.966),smoothstep(.38,1.12,lit));
        col+=vec3(.08,.062,.033)*glow+.046*grit;
        col=mix(col,vec3(.8,.898,1.),smoothstep(105.,533.,length(p-cameraPosition)));
        // Leave room above the paper white for the sunlit crests.
        gl_FragColor=vec4(sRGBTransferEOTF(vec4(max(col,0.),1.)).rgb*vec3(.66,.7,.76),1.);
        #include <colorspace_fragment>
      }`
  })
  material.map=map
  const g=new T.PlaneGeometry(2,2,mobile?150:226,mobile?150:226).rotateX(-PI/2),p=g.attributes.position
  const span=u=>u*(155+550*u**4)
  for(let i=0;i<p.count;i++)p.setXYZ(i,span(p.getX(i)),0,span(p.getZ(i)))
  const floor=mesh(scene,'Cloud shelf',g,material)
  floor.frustumCulled=false
  floor.renderOrder=85
  if(volume)volume.shelf=floor
}

// Store the landscape as static, indexed profiles, sharing boundaries
// between courses while retaining sharp masonry edges and color breaks.
function stonework(scene,name,shadows=false){
  const positions=[],colors=[],index=[],palette=new Map()
  function face(c,a,b,d,e){
    let shade=palette.get(c)
    if(!shade)palette.set(c,shade=new T.Color(c))
    const base=positions.length/3
    function vertex(q){
      positions.push(q[0],q[1],q[2])
      const v=q[3]??1
      colors.push(shade.r*v,shade.g*v,shade.b*v)
    }
    vertex(a);vertex(b);vertex(d)
    index.push(base,base+1,base+2)
    if(e){vertex(e);index.push(base,base+2,base+3)}
  }
  function join(c,A,B){
    for(let i=0;i<A.length;i++){
      const j=(i+1)%A.length
      face(c,A[i],A[j],B[j],B[i])
    }
  }
  function cap(c,A){
    for(let i=1;i<A.length-1;i++)face(c,A[0],A[i],A[i+1])
  }
  function column(x,z,n,profile,cover){
    let A
    for(const [r,y,color,v] of profile){
      const B=Array.from({length:n},(_,j)=>[x+r*sin(tau*j/n),y,z+r*cos(tau*j/n),v])
      if(A)join(color,A,B)
      A=B
    }
    if(cover)cap(cover,A)
  }
  function box(c,x,y,z,w,h,d,a=0){
    function ring(y,v){
      return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([u,b])=>[
        x+(u*w*cos(a)+b*d*sin(a))*.5,y,z+(b*d*cos(a)-u*w*sin(a))*.5,v])
    }
    const A=ring(y-h*.5,.77),B=ring(y+h*.5,1)
    join(c,A,B);cap(c,B);cap(c,A.reverse())
  }
  function finish(){
    if(!index.length)return
    const g=new T.BufferGeometry()
    g.setIndex(index)
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.computeVertexNormals()
    const m=new T.MeshLambertMaterial({vertexColors:true})
    m.userData.land=name==='Hanging gardens'||name==='Fluted basalt'?1:2
    m.userData.bump=m.userData.land===1?2.6:.7
    return mesh(scene,name,g,m,shadows)
  }
  return {face,join,cap,column,box,finish}
}

function peaks({scene,real,tex,sun,mobile,clean}){
  const pos=[],rgb=[],index=[],shade=new T.Color()
  const rows=mobile?9:15,count=mobile?360:720
  for(let layer=0;layer<2;layer++){
    const R=layer===0?452:327,start=pos.length/3
    for(let j=0;j<=rows;j++){
      const t=j/rows
      for(let i=0;i<=count;i++){
        const a=(i%count)*tau/count,u=sin(a),v=-cos(a)
        const h=noise(3.7*u+layer*14,3.7*v)*.55+noise(14*u,14*v+layer)*.34+noise(74*u,74*v)*.11
        const crag=noise(u*38+t*1.81,v*38+t*4.5)*.58+noise(127*u+t*4.63,127*v+t*7)*.42
        const folds=.72+.31*crag
        const valley=v<0?.32+.68*smooth(.23,.74,abs(u)):1
        // Leave a notch between two icy shoulders.
        const notch=v<0?.76+.24*smooth(.02,.24,abs(u+.571)):1
        const summit=R*(layer?.48:.82)*(h**1.71+.164)*valley*notch
        const r=(.73+.31*t)*R+34*(crag-.5)
        const y=(summit*folds+R*.067*crag)*t**1.32-12
        pos.push(u*r,y,v*r)
        shade.set(y/R+.18*crag>(layer?.36:.41)?0xe6eefb:0x5a77a0).multiplyScalar(.72+.31*crag);rgb.push(shade.r,shade.g,shade.b)
        if(j&&i){const k=start+j*(count+1)+i,m=k-count-1;index.push(m-1,m,k,m-1,k,k-1)}
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.computeVertexNormals()
  const skin=real&&peakMaterial(tex,sun)
  if(skin&&clean)skin.fragmentShader=clean(skin.fragmentShader)
  mesh(scene,'Ice spines',g,skin||new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
}

function vault(k,x,y,z,r,yaw){
  // The ceremonial gate is built from tapering ashlar blocks with two
  // bands of blue enamel, open beneath the hanging keystone.
  const w=.45*r,c=cos(yaw),s=sin(yaw)
  function p(t,h,d,v=1){return [x+c*t+s*d,y+h,z-s*t+c*d,v]}
  for(const sign of [-1,1]){
    const u=sign*r
    const X=x+c*u,Z=z-s*u
    for(const [b,width,h,col] of [[-.28,.71,.59,slate],[.31,.61,.08,gold],[.39,.56,1.31,marble],[1.7,.659,.135,slate],[1.835,.708,.092,gold]]){
      k.box(col,X,y+r*(b+h*.5),Z,r*width,r*h,r*(width+.08),yaw)
    }
    for(const face of [-1,1]){
      for(const d of [-1,1]){
        const [a,b,e]=p(u+r*d*.198,r*1.02,r*.329*face)
        k.box(gold,a,b,e,.053*r,1.25*r,.095*r,yaw)
      }
      const [a,b,e]=p(u,r*1.19,r*.328*face)
      k.box(azure,a,b,e,.217*r,.876*r,.036*r,yaw)
    }
  }
  const h=1.927*r
  for(let i=0;i<23;i++){
    const a=i*PI/23,b=(i+1)*PI/23,key=i===11
    const d=key?w*.97:w*.746
    const carve=(a,R,z)=>p(cos(a)*R*r,h+sin(a)*R*r,z)
    function end(a){
      const A=key?.592:.733,B=key?1.53:1.267
      return [carve(a,A,d),carve(a,B,d),carve(a,B,-d),carve(a,A,-d)]
    }
    k.join(key?butter:i%3===1?0xe6d8bc:marble,end(a),end(b))
    if(key){
      k.cap(gold,end(a).reverse())
      k.cap(gold,end(b))
    }
  }
  const top=y+h+r
  k.column(x,z,8,[[r*.08,top-.35*r],[r*.06,top-.67*r,gold],[r*.14,top-.94*r,pearl],[.12,top-1.53*r,azure]],gold)
  // Two bands to the archivolt and a raised sunburst on the keystone.
  for(const side of [-1,1]){
    const bead=(a,s,d=.363)=>p(r*s*cos(a),h+r*s*sin(a),r*d*side)
    for(let j=0;j<23;j++){
      const a=PI*j/23,b=PI*(j+1)/23
      for(const [s,c] of [[.746,gold],[1.192,azure]]){
        k.face(c,bead(a,s),bead(b,s),bead(b,s+.054),bead(a,s+.054))
        k.face(c,bead(a,s),bead(a,s+.054),bead(b,s+.054),bead(b,s))
      }
    }
    const gem=(a,d)=>p(d*r*sin(a),top+.138*r+d*r*cos(a),r*.45*side)
    for(let i=0;i<16;i++){
      const a=tau*i/16,b=tau*(i+1)/16
      const c=i%2?bronze:gold
      const u=gem(a,.096),v=gem(b,.096),w=gem((a+b)*.5,i%4===0?.296:.19)
      k.face(c,u,v,w);k.face(c,w,v,u)
    }
  }
}

function needle(k,x,y,z,h){
  const r=.087*h
  k.column(x,z,8,[
    [r*1.56,y-.16*h,null,.56],[r*1.33,y+.143*h,slate],[r,y+.219*h,marble],
    [r*.64,y+.541*h,marble],[r*1.03,y+.574*h,bronze],[r*1.07,y+.592*h,butter],
    [r*.93,y+.601*h,gold],[r*.93,y+.665*h,0x1d3657],[r*1.2,y+.681*h,gold],
    [r*1.23,y+.69*h,slate],[r*.89,y+.72*h,marble],[r*.67,y+.786*h,azure],
    [r*.741,y+.79*h,gold],[r*.42,y+.86*h,azure],[r*.45,y+.869*h,butter],
    [r*.21,y+.939*h,azure],[r*.25,y+.952*h,gold],[.044,y+h,gold]
  ],gold)
  for(let j=0;j<8;j++){
    const a=j*PI*.25
    const pane=(c,d,b,w,H,D)=>k.box(c,x+r*d*sin(a),y+h*b,z+r*d*cos(a),r*w,h*H,r*D,a)
    pane(gold,.954,.635,.087,.078,.095)
    if(j%2===0){
      pane(gold,.741,.362,.21,.372,.313)
      pane(bronze,.88,.237,.34,.025,.26)
    }else{
      pane(0x213055,.75,.393,.234,.146,.208)
      pane(azure,.81,.401,.092,.11,.124)
      pane(gold,.823,.323,.333,.014,.192)
    }
  }
}

// Living rock and the ground on top of it. Vertex colour names the bed, `rock`
// holds metres round the stack and what the point is (0 stone, 1 turf or path,
// -1 bark), `drift` the flowers that colour a meadow from far away.
const stoneSkin=new WeakMap()
export function landSkin(tex=stoneSkin){
  if(stoneSkin.has(tex))return stoneSkin.get(tex)
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.userData.bump=.3
  m.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex}
    s.vertexShader='attribute vec2 rock;attribute vec3 drift;varying vec3 rockAt,rockN,rockBloom;varying vec2 rockUv;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nrockAt=position;rockN=normal;rockUv=rock;rockBloom=drift;')
    s.fragmentShader=`varying vec3 rockAt,rockN,rockBloom;varying vec2 rockUv;uniform sampler2D grain;
      float fr(vec2 p){return texture2D(grain,p).r;}
      vec2 dot2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
      // Distance to the nearest joint between irregular flagstones, and an id.
      vec2 flags(vec2 p){
        vec2 g=floor(p),f=fract(p);float a=9.,b=9.,id=0.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 o=vec2(float(i),float(j)),h=dot2(g+o),q=o+.5+.36*(h*2.-1.)-f;float d=dot(q,q);
          if(d<a){b=a;a=d;id=h.x;}else if(d<b)b=d;
        }
        return vec2(sqrt(b)-sqrt(a),id);
      }
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float rockEye=distance(rockAt,cameraPosition),rockRise=0.;
      {
        vec3 base=diffuseColor.rgb;float turf=clamp(rockUv.y,0.,1.),y=rockAt.y,u=rockUv.x;
        float near=1.-smoothstep(35.,130.,rockEye);
        vec3 stone=base,land=base;
        if(turf<.99){
          float big=fr(vec2(u*.02,y*.013)),lam=fr(vec2(u*.01,y*.085)),fine=fr(vec2(u*.15,y*.17)),wet=fr(vec2(u*.05+.1,y*.003));
          if(rockUv.y<-.5)stone=base*(.55+.7*fine+.3*lam);
          else{
            stone*=.74+.3*big+.28*fine;
            stone=mix(stone,stone*vec3(.72,.6,.56),smoothstep(.5,.66,lam)*.42);
            stone=mix(stone,vec3(.76,.66,.5)*(.6+.6*fine),smoothstep(.54,.76,big)*.28);
            stone=mix(stone,stone*vec3(.56,.58,.72),smoothstep(.55,.7,wet)*.55);
            stone=mix(stone,vec3(.3,.33,.1),smoothstep(.6,.7,fine*.55+big*.45)*.4);
            // Upright joints split the beds. Their height, spacing and slant all
            // vary and most stop short, so the face never reads as masonry.
            float row=(y+2.2*big+.9*lam)/3.4,n=floor(row);vec2 h=dot2(vec2(n,3.));
            float col=(u+(h.x-.5)*.5*y+2.4*big+.7*fine)/(2.2+3.6*h.y)+h.y*7.,c=floor(col),e=fract(col),v=fract(row);
            float id=dot2(vec2(c,n)).x,keep=dot2(vec2(c+step(.5,e),n)).y;e=min(e,1.-e);
            float taper=smoothstep(.0,.25,v)*smoothstep(1.,.45+.5*keep,v);
            float crack=(1.-smoothstep(.004,.03*taper+fwidth(col)*.9,e))*step(.42,keep)*taper*near;
            stone*=(1.-.5*crack)*(1.+(id-.5)*.16*near*smoothstep(0.,.12,min(v,1.-v)));
            rockRise=(lam*.05+fine*.05+big*.16-crack*.07)*(1.-turf);
          }
        }
        if(turf>.01){
          vec2 q=rockAt.xz;float g1=fr(q*.014),g2=fr(q*.09),g3=fr(q*.41);
          float green=max(smoothstep(1.02,1.3,base.g/max(base.r,.001)),step(turf,.95));
          vec3 grass=base*(.55+.5*g2+.42*g3);
          grass=mix(grass,grass*vec3(1.7,1.18,.62),smoothstep(.45,.68,g1*.6+g2*.4)*.6);
          float dots=smoothstep(.45,.58,fr(q*.13+.3)*.5+g3*.5);
          grass=mix(grass,rockBloom*(.7+.6*g3),dots*step(.01,rockBloom.r)*smoothstep(26.,62.,rockEye)*.5);
          vec3 path=base*(.62+.4*g2+.36*g3);
          if(green<.99&&rockEye<70.){
            vec2 f=flags(q*.92+.22*vec2(g2,g1));
            float slab=smoothstep(.035,.11,f.x+.05*(g3-.5))*step(.17,f.y),worn=smoothstep(.03,.3,f.x);
            vec3 cut=mix(vec3(.5,.41,.29),vec3(.7,.6,.45),f.y)*(.62+.24*worn+.34*g3);
            float show=slab*(1.-smoothstep(40.,70.,rockEye));
            path=mix(path*mix(vec3(1.),vec3(.62,.6,.5),1.-smoothstep(40.,70.,rockEye)),cut,show*.86);
            rockRise+=(slab*.028+worn*.012)*(1.-green);
          }
          land=mix(path,grass,green);
          rockRise+=g3*.012;
        }
        diffuseColor.rgb=mix(stone,land,smoothstep(.3,.7,turf+.25*(fr(rockAt.xz*.12+y*.1)-.5)));
      }`).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      {
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);
        float det=dot(dx,r1);float hx=dFdx(rockRise),hy=dFdy(rockRise);
        normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)*1.7*(1.-smoothstep(40.,160.,rockEye)));
      }`)
  }
  stoneSkin.set(tex,m)
  return m
}
const meadowBloom=[0xa884e8,0xf4f2e4,0xf6e08c,0xf08458].map(c=>new T.Color(c))
const strata=[0xe3cda2,0xcda671,0xb98553,0x9a6b4c,0xd8c29b,0x8f7f86,0xc59a68,0xeadcb8]
// Every crag is a stack of beds. Hard beds stand proud and soft ones recede, so
// ledges, overhangs and the bands of colour all come from the same layers.
export function crags(scene,name,tex,shadows=false){
  const pos=[],rgb=[],rock=[],drift=[],idx=[],tint=new T.Color(),other=new T.Color()
  const put=(x,y,z,c,u,kind,bloom)=>{pos.push(x,y,z);rgb.push(c.r,c.g,c.b);rock.push(u,kind);drift.push(bloom?.r??0,bloom?.g??0,bloom?.b??0)}
  function crag({x,z,n,radius,top,foot,keel,beds,amp,scale=1,squash=1,lean=0,seed=0,cap,roll,ground:floor}){
    const R=[],base=pos.length/3
    let mean=0,level=0
    for(let i=0;i<n;i++){const a=PI+tau*i/n,r=radius(a);R.push(r);mean+=r/n;level+=top(a,r-.6*scale)/n}
    const rows=[]
    // Turf runs over the edge as a heavy lip with bare soil beneath it.
    if(cap)for(const f of [0,.3,.56,.8])rows.push({turf:1,f})
    rows.push({turf:1,d:-1.5,h:-.08},{turf:1,d:-.5,h:.02},{turf:1,d:.28,h:-.2},{turf:1,d:.38,h:-.62,hang:1},{soil:1,d:-.02,h:-.9})
    const weights=Array.from({length:beds},()=>.45+roll()**1.6*1.6),sum=weights.reduce((a,b)=>a+b)
    let t=0,last=0,before=0
    weights.forEach((w,k)=>{
      const dt=w/sum,pick=(before+1+floor_(roll()*(strata.length-1)))%strata.length,colour=strata[pick]
      before=pick
      let push=(roll()-.5)*1.7;if(abs(push-last)<.45)push=last>0?push-.7:push+.7
      last=push
      for(const [f,o] of [[.03,0],[.5,.1],[.94,-.12]])rows.push({t:t+dt*f,push:push+o,k,colour,edge:f<.1})
      t+=dt
    })
    const m=rows.length,rad=new Float32Array(m*n),high=new Float32Array(m*n)
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const a=PI+tau*i/n,ca=cos(a),sa=sin(a),q=rows[j],r0=R[i],at=j*n+i
      if(q.t===undefined){
        const r=q.f!==undefined?r0*q.f:max(r0*.86,r0+q.d*scale)
        rad[at]=r;high[at]=q.f!==undefined?top(a,r):q.d<0&&!q.soil?top(a,r)+q.h*scale:top(a,r0-.6*scale)+q.h*scale*(q.hang?.6+1.5*noise(sa*mean*.5+seed,ca*mean*.5):1)
        continue
      }
      const t=q.t,f=.2*mean+1.6
      const block=smooth(.44,.56,noise(sa*f+q.k*3.1+seed+40,ca*f+q.k*1.7+40))-.5
      const flute=(noise(sa*2.4+seed+9,ca*2.4+t*.9+9)-.5)*mean*.3+(noise(sa*6+seed+9,ca*6+t*1.6+9)-.5)*mean*.13
      const body=(r0+(mean-r0)*.7*smooth(0,.7,t))*keel(t)
      rad[at]=max(.03*mean,body+(amp*(q.push+1.15*block)+flute*smooth(0,.12,t))*min(1,keel(t)*1.7))
      const lip=top(a,r0-.6*scale)-1*scale
      high[at]=lip+(foot-level)*t+(level-lip)*smooth(0,.3,t)+(sa*.8-ca*.5)*mean*.09*smooth(0,.2,t)*(1-t)+(noise(sa*4+seed+20,ca*4+q.k+20)-.5)*amp*.5
    }
    const around=tau*mean,K=around>60?100*max(1,Math.round(around/100)):around
    for(let j=0;j<m;j++)for(let i=0;i<=n;i++){
      const c=i%n,a=PI+tau*c/n,q=rows[j],at=j*n+c,r=rad[at],y=high[at]
      const X=x+r*sin(a)+(q.t?lean*q.t:0),Z=z+r*cos(a)*squash
      if(q.turf){
        const seen=floor?floor(X,Z,tint,other):(tint.set(0x4f7f38).lerp(other.set(0x93a653),noise(X*.13+300,Z*.13+300)),meadowBloom[floor_(noise(X*.09+70,Z*.09+70)*3.99)])
        if(q.d>0)tint.multiplyScalar(q.hang?.62:.9)
        put(X,y,Z,tint,K*i/n,1,seen)
        continue
      }
      if(q.soil)tint.set(0x59402c)
      else{
        const avg=.25*(rad[max(0,j-2)*n+c]+rad[min(m-1,j+2)*n+c]+rad[j*n+(c+2)%n]+rad[j*n+(c+n-2)%n])
        const shade=min(1.12,max(.42,.86+.3*(r-avg)/amp))*(j<9&&!cap||j<13&&cap?.8:1)*(1-.25*(q.t>.75?q.t-.75:0))
        tint.set(q.colour).lerp(other.set(0xb59a78),.3*noise(X*.3+99,y*.3+99)).multiplyScalar(shade)
      }
      put(X,y,Z,tint,K*i/n,0)
    }
    for(let j=1;j<m;j++)for(let i=1;i<=n;i++){
      const k=base+j*(n+1)+i,p=k-n-1
      idx.push(p-1,k-1,k,p-1,k,p)
    }
    seams.push([base,m,n+1])
    // A point on the finished surface, for things that cling to it.
    return (a,j)=>{
      const f=((a-PI)/tau%1+1)%1*n,i=f|0,e=f-i,u=min(m-1,max(0,j)),v=u|0,g=u-v,w=min(m-1,v+1)
      const get=q=>(q[v*n+i]*(1-e)+q[v*n+(i+1)%n]*e)*(1-g)+(q[w*n+i]*(1-e)+q[w*n+(i+1)%n]*e)*g
      const r=get(rad),y=get(high),q=rows[v]
      return [x+r*sin(a)+(q.t?lean*q.t:0),y,z+r*cos(a)*squash]
    }
  }
  const seams=[]
  function tube(path,radius,sides,colour){
    const base=pos.length/3,axis=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3()
    tint.set(colour)
    path.forEach((p,i)=>{
      const q=path[min(path.length-1,i+1)],o=path[max(0,i-1)],r=radius(i/(path.length-1))
      axis.set(q[0]-o[0],q[1]-o[1],q[2]-o[2]).normalize()
      u.set(.92,.13,.37).cross(axis).normalize();v.copy(axis).cross(u)
      for(let j=0;j<sides;j++){
        const a=tau*j/sides,c=cos(a)*r,s=sin(a)*r
        put(p[0]+u.x*c+v.x*s,p[1]+u.y*c+v.y*s,p[2]+u.z*c+v.z*s,tint,j*.3,-1)
        if(i){const k=base+i*sides,n=(j+1)%sides;idx.push(k+j-sides,k+n,k+j,k+j-sides,k+n-sides,k+n)}
      }
    })
  }
  // Roots leave the soil under the lip and feel their way down the face.
  function root(at,a,from,length,width,roll,sides=4){
    const steps=9,bend=(roll()-.5)*.5,wave=roll()*tau,raw=[]
    for(let i=0;i<=steps;i++){const t=i/steps;raw.push(at(a+(bend*t+.06*sin(t*7+wave))*min(1,width*3),from+length*t))}
    const path=raw.map((p,i)=>p.map((v,k)=>.25*raw[max(0,i-1)][k]+.5*v+.25*raw[min(steps,i+1)][k]))
    tube(path,t=>width*(.62*(1-t)**.8+.05),sides,roll()<.4?0x7c5a3c:0x5f4430)
  }
  // A weathered block, seated in the turf and rounded at its corners.
  function boulder(x,y,z,r,tall,roll,n=16){
    const base=pos.length/3,m=n*.6|0,seed=roll()*90,colour=strata[floor_(roll()*strata.length)],spin=roll()*tau
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const b=PI*j/m,a=tau*(i%n)/n,sa=sin(a+spin),ca=cos(a+spin)
      const box=.8/max(abs(sin(a)),abs(cos(a)),.72)
      const w=r*(.62+.4*box*(.8+.5*noise(sa*1.6+seed,ca*1.6+cos(b)*1.7+seed)))*min(1,sin(b)*1.45),h=cos(b)
      const crown=Math.sign(h)*abs(h)**.72+.22*(noise(sa*2+seed,ca*2)-.5)*sin(b)**2
      const X=x+w*sa,Z=z+w*ca,Y=y+tall*(crown*.68+.3)
      tint.set(colour).multiplyScalar(.72+.3*(j<m*.6?1:.4)+.15*noise(X*2,Z*2+Y))
      // Moss takes the hollows of the crown and leaves the edges bare.
      const moss=smooth(.5,.72,noise(X*1.5+60,Z*1.5+60))*smooth(.35,.8,h)
      if(moss>0)tint.lerp(other.set(0x6f8f35),moss*.85)
      put(X,Y,Z,tint,r*a+seed,.01+moss*.6)
      if(i&&j){const k=base+j*(n+1)+i,p=k-n-1;idx.push(p-1,k-1,k,p-1,k,p)}
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setIndex(idx)
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setAttribute('rock',new T.Float32BufferAttribute(rock,2))
    g.setAttribute('drift',new T.Float32BufferAttribute(drift,3))
    g.computeVertexNormals()
    const N=g.attributes.normal,a=new T.Vector3(),b=new T.Vector3(),C=g.attributes.color,K=g.attributes.rock
    for(const [base,m,w] of seams)for(let j=0;j<m;j++){
      const i=base+j*w,k=i+w-1
      a.fromBufferAttribute(N,i).add(b.fromBufferAttribute(N,k)).normalize()
      N.setXYZ(i,a.x,a.y,a.z);N.setXYZ(k,a.x,a.y,a.z)
    }
    // Moss settles wherever a ledge can hold rain.
    for(let i=0;i<K.count;i++)if(K.getY(i)===0){
      const f=smooth(.42,.74,N.getY(i)+.5*(noise(pos[i*3]*.4+200,pos[i*3+2]*.4+200)-.5))
      if(f<=0)continue
      tint.fromBufferAttribute(C,i).lerp(other.set(0x6f8f35),f*.9);C.setXYZ(i,tint.r,tint.g,tint.b);K.setY(i,f*.9)
    }
    return mesh(scene,name,g,landSkin(tex),shadows)
  }
  return {crag,root,tube,boulder,put,idx,count:()=>pos.length/3,finish}
}
const floor_=Math.floor
const profile=(steps)=>t=>{
  let i=1
  while(i<steps.length-1&&steps[i][0]<t)i++
  const [a,b]=steps[i-1],[c,d]=steps[i]
  return b+(d-b)*smooth(a,c,t)
}
const hanging=profile([[0,1],[.12,.97],[.26,.8],[.45,.6],[.6,.5],[.76,.25],[1,.02]])
function pine(k,x,y,z,h,roll,simple){
  const n=simple?5:6,tiers=simple?2:3,spin=roll()*tau,lean=(roll()-.5)*.12*h
  const leaf=[0x2f5a3a,0x3d6c3b,0x4f7c3c,0x356148][floor_(roll()*4)],w=h*(.2+.07*roll())
  k.column(x,z,4,[[h*.035,y-.06*h],[h*.022,y+h*.4,0x5b4030]])
  for(let j=0;j<tiers;j++){
    const f=j/tiers,r=w*(1-f*.78),b=y+h*(.14+.72*f),u=x+lean*f
    const ring=(R,H,v,o)=>Array.from({length:n},(_,i)=>{const a=spin+j+tau*(i+o)/n,q=R*(i%2?1.12:.86);return [u+q*sin(a),b+H-(i%2?h*.02:0),z+q*cos(a),v]})
    const skirt=ring(r,0,.95,0),inner=ring(r*.3,h*.05,.4,0),tip=ring(.01,h*(.3-.05*f),1.5,.5)
    k.join(leaf,inner,skirt);k.join(leaf,skirt,tip)
  }
}
function gardenIsland(k,c,roll,x,y,z,r,depth,mode,mobile,falls){
  const n=mode?(mobile?48:72):(mobile?14:20),scale=min(1.7,r*.055),seed=roll()*50
  const dome=q=>(mode?depth*.045:r*.2)*(1-min(1,q)**2.2)
  const radius=a=>{
    let v=r*((mode?.93:.8)+(mode?.17:.42)*noise(sin(a)*2.1+seed+5,cos(a)*2.1+5)+.09*noise(sin(a)*7+seed+5,cos(a)*7+5))
    // The rim is worn back where a stream leaves it.
    for(const [b,w] of falls)v-=r*.12*Math.exp(-((Math.atan2(sin(a-b),cos(a-b))/w)**2))
    return v
  }
  const top=(a,d)=>y+dome(d/r)
  const at=c.crag({x,z,n,radius,top,foot:y-depth,keel:hanging,beds:mode?(mobile?6:9):mobile?3:4,amp:r*.045,scale,squash:.9,lean:-r*.18,seed,cap:true,roll})
  // Smaller keels hang beside the main one, as rain left them.
  for(let i=0;i<(mode?(mobile?3:6):mobile?0:1);i++){
    const a=seed+i*2.4,d=r*(.34+.3*roll()),w=r*(.13+.13*roll()),X=x+sin(a)*d-r*.05,Z=z+cos(a)*d*.9,Y=y-depth*(.1+.12*roll())
    c.crag({x:X,z:Z,n:mobile?8:11,radius:b=>w*(.85+.4*noise(sin(b)*2+i+7,cos(b)*2+seed)),top:()=>Y,foot:Y-depth*(.42+.34*roll()),keel:hanging,beds:3,amp:w*.13,scale:w*.05,seed:seed+i,roll})
  }
  if(mode)for(let i=0;i<(mobile?8:18);i++)c.root(at,seed+i*2.4,8,(mobile?8:13)*(.5+roll()),r*(.012+.013*roll()),roll)
  for(let i=0;i<(mode?(mobile?36:62):r<6?(mobile?4:6):mobile?3:6);i++){
    const a=i*2.4+(mode?0:seed),d=mode?.5+roll()*.4:.12+roll()*.62
    if(cos(a)>.67&&mode)continue
    if(falls.some(([b,w])=>abs(Math.atan2(sin(a-b),cos(a-b)))<w*1.1))continue
    const q=radius(a)*d,t=mode?r*(.1+.22*roll()**2):r*(.3+.5*roll()**1.5)
    pine(k,x+q*sin(a),y+dome(q/r)-.02*t,z+q*cos(a)*.9,t,roll,mobile||!mode)
  }
  if(mode===1){
    const yaw=Math.atan2(-x,-z)
    vault(k,x,y,z,r*.356,yaw)
    for(const [u,v,h] of [[.67,0,1.05],[-.61,.25,.781],[-.581,-.25,1.52],[.44,-.3,.62]]){
      needle(k,x+r*(u*cos(yaw)+v*sin(yaw)),y,z+r*(-u*sin(yaw)+v*cos(yaw)),r*h)
    }
  }
  if(mode===2)for(const [a,d,h] of [[0,0,1.52],[1.45,.294,.86],[-1.23,.48,1.115],[.47,.578,.51]]){
    needle(k,x+d*r*sin(a),y,z+d*r*cos(a),h*r)
  }
}

// A falling sheet follows a ballistic arc into the cloud layer. Each ribbon's
// flight time drives its own highlights, broken edges and trailing spray.
function islands({scene,clock,tex,real,mobile}){
  const k=stonework(scene,'Sky gates and pines'),roll=random(49073),c=crags(scene,'Hanging gardens',tex)
  const pos=[],flow=[],idx=[]
  function waterfall(x,y,z,r,a,width){
    const n=mobile?22:32,m=mobile?5:8,s=sin(a),c=cos(a),phase=roll()*27
    const drop=y+3
    const start=pos.length/3
    // The first rows cross the turf from the spring to the broken lip.
    for(let i=-3;i<=n;i++){
      const t=max(0,i/n),d=drop*t*t,run=min(0,i)*r*.085
      for(let j=0;j<=m;j++){
        const f=j/m,u=2*f-1
        const side=width*u*(1-.24*sqrt(t)+.066*sin(t*28+phase))+t*t*3
        const rad=r*.877+run+sqrt(drop)*t*(4.43+.21*cos(27*f))+t*1.3*sin(28*f+phase)
        pos.push(x+s*rad+c*side*(1+run/r*1.6),y-d+.021*r-run*.02,z+c*rad*.902-s*side*(1+run/r*1.6))
        flow.push(f,i<0?i*.03:t,sqrt(drop*.204),phase)
        if(i>-3&&j){
          const b=start+(i+3)*(m+1)+j
          idx.push(b-m-2,b-1,b,b-m-2,b,b-m-1)
        }
      }
    }
  }
  const islands=[
    [148,74,-183,43,59,1],[-165,67,-164,38,53,2],[111,108,-259,12,27,0],
    [-109,49,-211,16,21,0],[70,25,-220,19,29,0],
    [-277,123,-53,63,88,1],[222,55,54,36,39,2],
    [-186,92,178,39,61,2],[54,74,234,52,68,1],[174,48,153,19,24,0],
    [285,129,-62,47,88,1],[-81,47,215,22,38,0],[-218,43,68,18,34,0]
  ]
  for(const [x,y,z,r,d,mode] of islands){
    const a=Math.atan2(-x,-z)
    gardenIsland(k,c,roll,x,y,z,r,d,mode,mobile,mode?[[a+.17,.2],[a-.136,.12],[a+.632,.09]]:[])
    if(!mode)continue
    waterfall(x,y,z,r,a+.17,r*.145)
    waterfall(x,y,z,r,a-.136,r*.067)
    waterfall(x,y,z,r,a+.632,r*.039)
  }
  for(let i=0;i<31;i++){
    const a=tau*i/31,d=195+roll()*147,r=3+roll()*9
    if(cos(a)>.94)continue
    gardenIsland(k,c,roll,sin(a)*d,28+roll()*113,cos(a)*-d,r,1.81*r,0,mobile,[])
  }
  // Loose crags drift between the landings and carry the eye across the gap.
  for(const [x,y,z,r] of [[-27,33,52,3.4],[-33,26,46,1.7],[36,40,50,2.6],[41,33,44,1.2],[-22,21,8,3.9],[29,24,-9,3.1],[36,30,-3,1.3],[-66,29,-14,3.7],[74,22,-26,4.6],[-14,27,-74,3.6],[52,33,-62,4.4],[-72,42,52,5.2],[62,47,58,4.6]])
    gardenIsland(k,c,roll,x,y,z,r,1.7*r,0,mobile,[])
  c.finish()
  k.finish()
  const g=new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('flow',new T.Float32BufferAttribute(flow,4))
  const m=new T.ShaderMaterial({
    uniforms:{clock,tex:{value:tex}},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 flow;
      varying vec4 stream;
      varying float distanceToEye;
      uniform float clock;
      void main(){
        stream=flow;
        vec3 p=position;
        p.x+=flow.y*flow.y*1.79*sin(clock+flow.w+flow.y*4.);
        vec4 view=viewMatrix*vec4(p,1.);
        distanceToEye=-view.z;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec4 stream;
      varying float distanceToEye;
      uniform sampler2D tex;
      uniform float clock;
      void main(){
        float age=stream.z*stream.y-clock;
        float x=stream.x;
        vec2 p=vec2(x*.84+.015*sin(age*5.+stream.w),age*.074+stream.w);
        float ribbon=texture2D(tex,p).r;
        float spray=texture2D(tex,p*vec2(.7,2.55)).r;
        float fog=1.-exp(-distanceToEye*distanceToEye*.000007);
        float foam=smoothstep(.37,.64,ribbon+.19*spray+max(0.,stream.y-.5)*.29);
        vec3 col=mix(vec3(.34,.81,.974),vec3(.955,1.,1.),foam);
        col=mix(col,vec3(.78,.893,1.),fog);
        ${real?`
        // Falling water tears into ropes, then into drifting spray.
        float rope=texture2D(tex,vec2(x*2.7+stream.w,age*.041)).r*.6+texture2D(tex,vec2(x*7.3-stream.w,age*.09)).g*.5;
        foam=smoothstep(.36,.78,rope+.16*spray);
        col=mix(vec3(.3,.43,.55),vec3(1.02,1.03,1.02),foam)*mix(1.,.82,stream.y);
        col=mix(col,vec3(.5,.64,.81),fog*.8);`:''}
        float a=(.57+.44*foam)*smoothstep(0.,.171,min(x,1.-x)+.18*ribbon-.06);
        a*=(1.-smoothstep(.67,.985,stream.y+.218*(spray-.54)));
        ${real?'a*=(.34+.72*foam)*(1.-.5*stream.y);':''}
        gl_FragColor=vec4(col,a);
      }`
  })
  mesh(scene,'Veils of water',g,m)
  if(real)spray(scene,clock,tex,islands)
}

// Soft mist where each sheet breaks up and drifts away.
function spray(scene,clock,tex,islands){
  const at=[],phase=[],corner=[],idx=[],roll=random(8123)
  for(const [x,y,z,r,,mode] of islands){
    if(!mode)continue
    const a=Math.atan2(-x,-z)
    for(let i=0;i<5;i++){
      const b=a+.17-(i%2)*.22,t=.34+.13*i,drop=y+3,d=r*.877+sqrt(drop)*t*4.6,k=at.length/3,own=roll()*9
      for(let j=0;j<4;j++){at.push(x+sin(b)*d,y-drop*t*t,z+cos(b)*d*.9);corner.push(j%3?1:-1,j>1?1:-1);phase.push(r*(.13+.08*i),own)}
      idx.push(k,k+1,k+2,k,k+2,k+3)
    }
  }
  const g=new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position',new T.Float32BufferAttribute(at,3))
  g.setAttribute('corner',new T.Float32BufferAttribute(corner,2))
  g.setAttribute('puff',new T.Float32BufferAttribute(phase,2))
  const m=new T.ShaderMaterial({uniforms:{clock,tex:{value:tex}},transparent:true,depthWrite:false,
    vertexShader:`attribute vec2 corner,puff;varying vec3 at;uniform float clock;
      void main(){at=vec3(corner,puff.y);vec4 v=viewMatrix*vec4(position,1.);v.xy+=corner*puff.x*vec2(1.,1.25)*(1.+.06*sin(clock*.6+puff.y));gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec3 at;uniform sampler2D tex;uniform float clock;
      void main(){
        float n=texture2D(tex,at.xy*.045+vec2(at.z*.13,clock*.006)).r*.6+texture2D(tex,at.xy*.15+vec2(at.z,clock*.016)).r*.4;
        float a=smoothstep(1.,.1,length(at.xy))*smoothstep(.34,.7,n)*.26;
        gl_FragColor=vec4(vec3(.86,.93,1.),a);
        #include <colorspace_fragment>
      }`})
  mesh(scene,'Drifting spray',g,m)
}

// Merge paths on each landing before splitting into individual crossings.
// The last two paths share a long fork on the approach to the northern gate.
const landing=[17,14,14,14,20,14]
function plateau(x,z){
  let d=Infinity
  for(let i=0;i<locations.length;i++){
    const p=locations[i]
    d=Math.min(d,Math.hypot(p.x-x,p.z-z)-landing[i])
  }
  return d
}

// Dressed stone, enamel and timber. Colour picks the material, wear comes from
// one noise field, and faces that stand upright are laid in courses.
export function dressed(tex,courses){
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.userData.bump=.55
  m.customProgramCacheKey=()=>'skysea-dressed-'+courses
  m.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex}
    s.vertexShader='varying vec3 stonePoint,stoneFace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstonePoint=position;stoneFace=normal;')
    s.fragmentShader='varying vec3 stonePoint,stoneFace;uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {
        vec3 w=abs(normalize(stoneFace)),base=diffuseColor.rgb;float eye=distance(stonePoint,cameraPosition);
        vec2 p=w.y>.6?stonePoint.xz:w.x>w.z?stonePoint.zy:stonePoint.xy;
        float a=texture2D(grain,p*.031).r,b=texture2D(grain,p*.17).r,c=texture2D(grain,p*.73).r;
        float hi=max(base.r,max(base.g,base.b)),lo=min(base.r,min(base.g,base.b)),plain=1.-smoothstep(.55,.8,(hi-lo)/max(hi,.001));
        base*=.66+.34*b+.3*c;
        vec3 stone=mix(base,base*vec3(.74,.66,.6),smoothstep(.45,.7,a)*.7);
        // Lichen and moss keep to the weather side and the joints.
        stone=mix(stone,vec3(.27,.31,.1)*(.6+.8*c),smoothstep(.56,.66,a*.6+b*.4)*smoothstep(-.1,.7,normalize(stoneFace).y)*.6);
        ${courses?`
        if(w.y<.55){
          float row=stonePoint.y/.42,n=floor(row),along=p.x/.95+.5*mod(n,2.)+.13*sin(n*7.);
          vec2 f=abs(vec2(fract(along),fract(row))-.5),px=fwidth(vec2(along,row));
          float joint=max(smoothstep(.485-px.x,.497,f.x),smoothstep(.462-px.y,.49,f.y))*(1.-smoothstep(30.,95.,eye));
          stone*=(.86+.28*fract(sin(dot(vec2(floor(along),n),vec2(12.99,78.2)))*437.6))*(1.-.5*joint);
        }`:''}
        diffuseColor.rgb=mix(base,stone,plain);
      }`)
  }
  return m
}

// Boards replace broken pavers here and there, held down by rope.
const repairs={0:[9,14],2:[22,27],3:[30,34],6:[41,46]}
function crossings(world){
  const {scene,tex,block,mobile}=world
  const deck=stonework(scene,'Porcelain causeways',true),rand=random(916)
  const pavers=[0xf0dcb2,0xdcc197,0xcfae84,0xe9cfa4,0xd9c7ab,0xc6b299]
  const under=0xb9a183,cornice=0xd9c4a0,timber=0x8a5a38,rope=0xcaa56a,moorings=world.moorings=[]
  const rail=stonework(scene,'Wind rails',true)
  for(const [which,{points}] of roads.entries()){
    const section=[]
    for(let i=1;i<points.length-1;i++){
      const {x,z}=points[i]
      if(plateau(x,z)<-2.1)continue
      const t=points[i+1].clone().sub(points[i-1]).normalize()
      const a=-t.z,b=t.x
      const h=ground(x,z)+.066
      const slope=(ground(x+a,z+b)-ground(x-a,z-b))*.5
      const p=(d,y,v=1)=>[x+d*a,h+slope*d+y,z+d*b,v]
      section.push(p)
    }
    if(section.length<3)continue
    const count=section.length-1
    const bays=Math.max(1,Math.round(count/8)),arches=Math.ceil(bays/4)
    const foot=i=>.62+Math.min(4,count*.103)*(1-abs(sin(PI*i*arches/count))**.48)
    const mended=repairs[which]
    for(let i=0;i<count;i++){
      const p=section[i],q=section[i+1],boards=mended&&i>=mended[0]&&i<mended[1]
      const seam=.012
      function strip(c,a,b,h,v=1){
        deck.face(c,p(a,h,v),p(b,h,v),q(b,h),q(a,h))
      }
      // Dark inset bedding appears in the channels between pavers.
      strip(0x745d55,-2.21,2.21,-.036)
      const mid=i%2===0?[-1.58,-.46,.694,1.58]:[-1.58,-.902,.219,1.58]
      if(boards)for(let j=0;j<2;j++){
        // Two boards to a bay, each a little out of true.
        const at=(d,f,y)=>{const a=p(d,y),b=q(d,y);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,1]}
        const f=.04+j*.5,g=f+.44,skew=(rand()-.5)*.16,l=-1.62-.1*rand(),r=1.62+.1*rand(),lift=.012+.02*rand()
        const ring=y=>[at(l,f+skew,y),at(r,f-skew,y),at(r,g-skew,y),at(l,g+skew,y)]
        const wood=[0x9a6a44,0xb58a5c,0x86603f,0xc49a68][floor_(rand()*4)]
        const A=ring(-.05),B=ring(lift+.028)
        deck.join(wood,A,B);deck.cap(wood,B)
        for(const d of [-1.45,1.45]){const n=at(d,(f+g)/2,lift+.03);deck.box(0x3c3a40,n[0],n[1],n[2],.035,.018,.035)}
      }
      else for(let j=0;j<3;j++){
        const a=mid[j]+seam,b=mid[j+1]-seam
        const variation=.006*rand()
        const base=[p(a,-.044),p(b,-.044),q(b,-.044),q(a,-.044)]
        const inset=(a,b)=>a.map((e,j)=>e*.979+b[j]*.021)
        const A=p(a+.015,variation),B=p(b-.015,variation),C=q(b-.015,variation),D=q(a+.015,variation)
        const top=[inset(A,D),inset(B,C),inset(C,B),inset(D,A)]
        deck.join(0xb69877,base,top)
        deck.cap(pavers[Math.floor(rand()*pavers.length)],top)
      }
      for(const s of [-1,1]){
        const u=d=>d*s
        const band=(c,a,b,h)=>strip(c,Math.min(u(a),u(b)),Math.max(u(a),u(b)),h)
        band(azure,1.58,1.916,.004)
        band(gold,1.633,1.681,.013)
        band(butter,1.831,1.865,.012)
        band(marble,1.916,2.228,.128)
        const outside=(c,d,h,H,v=h,V=H)=>{
          const a=p(u(d),h,.72),b=q(u(d),v,.72),l=p(u(d),H),r=q(u(d),V)
          if(s>0)deck.face(c,a,b,r,l)
          else deck.face(c,b,a,l,r)
        }
        outside(marble,2.228,-.124,.128)
        outside(gold,2.228,-.256,-.124)
        outside(cornice,2.228,-.403,-.256)
        outside(0xbba27c,1.916,.128,-.033)
        outside(under,2.071,-foot(i),-.402,-foot(i+1))
        outside(gold,2.071,-foot(i)-.12,-foot(i),-foot(i+1)-.12,-foot(i+1))
        strip(under,Math.max(u(2.228),u(2.071)),Math.min(u(2.228),u(2.071)),-.402)
        const rib=(h,d,w)=>[
          d(u(2.046-w),h-w),d(u(2.046+w),h-w),d(u(2.046+w),h+w),d(u(2.046-w),h+w)]
        for(const [y,width,c,sag] of [[.94,.043,timber,0],[.79,.021,rope,.213]]){
          if(mobile&&i%2)continue
          const q=section[min(count,i+(mobile?2:1))],e=min(count,i+(mobile?2:1))
          const A=rib(y-sag*abs(sin(PI*i*bays/count)),p,width)
          const B=rib(y-sag*abs(sin(PI*e*bays/count)),q,width)
          if(s>0)rail.join(c,B,A)
          else rail.join(c,A,B)
        }
        const [x,,z]=p(u(2.064),0)
        block(x,z,.123)
      }
      deck.face(under,p(2.071,-foot(i)-.12),p(-2.071,-foot(i)-.12),q(-2.071,-foot(i+1)-.12),q(2.071,-foot(i+1)-.12))
    }
    for(let j=0;j<=bays;j++){
      const p=section[Math.round(j*count/bays)]
      for(const s of [-1,1]){
        const [x,y,z]=p(s*2.046,0),tall=j%3===0||j===bays,o=p(s*2.4,0),n=mobile?6:8
        moorings.push([x,y,z,Math.atan2(o[0]-x,o[2]-z)])
        rail.column(x,z,n,[[.121,y-.93],[.159,y-.587,gold],[.211,y-.26,cornice]],gold)
        rail.column(x,z,n,[[.169,y+.107],[.169,y+.203,0x3f5f97],[.132,y+.265,gold],
          [.087,y+.721,marble],[.113,y+.764,bronze],[.103,y+.87,azure],
          [.156,y+.913,gold],[.134,y+.983,marble],[.094,y+1.034,bronze]],butter)
        if(tall){
          rail.column(x,z,n,[[.077,y+1.024],[.186,y+1.161,bronze],[.159,y+1.22,gold],
            [.123,y+1.441,pearl],[.183,y+1.488,butter],[.078,y+1.572,azure],[.014,y+1.763,gold]],gold)
          for(let j=0;j<4;j++){
            const a=tau*j/4
            const u=x+.139*sin(a),v=z+.139*cos(a)
            rail.box(bronze,u,y+1.32,v,.026,.314,.032)
          }
        }
      }
    }
  }
  const m=deck.finish()
  if(m)m.material=dressed(tex,true)
  const r=rail.finish()
  if(r)r.material=dressed(tex,false)
}

function moors(world){
  const {scene,tex,mobile}=world
  // Walk out from each landing to the point where the ground gives way. The
  // rim is smoothed once and then shared by the turf, the cliff and the ferns.
  const count=180,rims=locations.map((p,k)=>{
    let row=Array.from({length:count},(_,i)=>{
      const a=tau*i/count,s=sin(a),c=cos(a)
      let d=6
      while(d<landing[k]-.3&&ground(p.x+d*s,p.z+d*c)-ground(p.x+(d+.4)*s,p.z+(d+.4)*c)<.36)d+=.1
      return d
    })
    row=row.map((d,i)=>min(d,.25*row[(i+count-1)%count]+.5*d+.25*row[(i+1)%count]))
    return {x:p.x,z:p.z,at(a){const f=((a/tau)%1+1)%1*count,i=f|0;return row[i]+(row[(i+1)%count]-row[i])*(f-i)}}
  })
  world.rims=rims
  const grass=new T.Color(0x4a7d34),sage=new T.Color(0x9aab55),sand=new T.Color(0xc79f6c),pale=new T.Color(0xe8cf9e)
  const blooms=meadowBloom,none=new T.Color(0),tmp=new T.Color()
  // Colour of one spot of ground, and the flowers that grow there.
  function floor(x,z,c){
    const rough=noise(x*.32+500,z*.32+500),d=min(trail(x,z),nearIsland(x,z)-1.56)
    const edge=1-smooth(.82,1.628,d+.528*(rough-.5))
    c.copy(grass).lerp(sage,noise(x*.117+500,z*.117+500))
    c.lerp(tmp.copy(sand).lerp(pale,rough),edge).multiplyScalar(.8+.36*rough)
    if(edge>.1)return none
    const hue=noise(x*.217+73,z*.239)
    return blooms[hue<.391?0:hue<.536?1:hue<.642?2:3]
  }
  const c=crags(scene,'Windward meadows',tex,true),roll=random(8737)
  // Retain the navigation grid's exact diagonal on the walkable tops.
  const plane=new T.PlaneGeometry(size,size,res,res).rotateX(-PI/2)
  const src=plane.index.array,coords=plane.attributes.position,ids=new Int32Array(coords.count).fill(-1),shade=new T.Color()
  const inside=j=>{
    const x=coords.getX(j),z=coords.getZ(j)
    return rims.some(r=>{const u=x-r.x,v=z-r.z,d=u*u+v*v;return d<441&&sqrt(d)<r.at(Math.atan2(u,v))-.15})
  }
  const vertex=j=>{
    if(ids[j]<0){
      const x=coords.getX(j),z=coords.getZ(j),bloom=floor(x,z,shade)
      ids[j]=c.count();c.put(x,ground(x,z),z,shade,x,1,bloom)
    }
    return ids[j]
  }
  for(let j=0;j<src.length;j+=3)if(inside(src[j])&&inside(src[j+1])&&inside(src[j+2]))c.idx.push(vertex(src[j]),vertex(src[j+1]),vertex(src[j+2]))
  plane.dispose()
  // Each landing stands on a stack that swells again where it meets the cloud.
  const stack=profile([[0,1],[.1,.98],[.3,.86],[.55,.8],[.8,.88],[1,1.2]])
  rims.forEach((rim,k)=>{
    const at=c.crag({x:rim.x,z:rim.z,n:mobile?76:150,radius:a=>rim.at(a),top:(a,d)=>ground(rim.x+d*sin(a),rim.z+d*cos(a)),foot:-24,keel:stack,beds:mobile?12:15,amp:.78,seed:k*7.3,roll,ground:floor})
    for(let i=0;i<(mobile?10:30);i++){
      const a=k+i*2.4
      if(trail(rim.x+13*sin(a),rim.z+13*cos(a))<3.4)continue
      c.root(at,a,3.6,(mobile?7:11)*(.4+roll()),.1+.16*roll()**2,roll)
    }
  })
  c.finish()
}

function gravel({scene,mobile}){
  const rand=random(65571)
  const geo=mobile?new T.OctahedronGeometry(1,0):new T.DodecahedronGeometry(1,0)
  const loose=[]
  for(const p of locations){
    for(let j=0;j<(mobile?170:260);j++){
      const a=tau*rand(),r=(p===locations[5]?2:4.8)+rand()*9
      const x=p.x+r*sin(a),z=p.z+r*cos(a),t=trail(x,z)
      if(t>3.1||plateau(x,z)>-2.7||nearIsland(x,z)<1.4)continue
      const s=.038+.115*rand()**1.7
      for(let i=0;i<3;i++){
        const u=x+.23*sin(a+i*2),v=z+.23*cos(a+i*2),w=s*(1-.31*i)
        const y=ground(u,v)
        if(y<18||abs(y-ground(u+.12,v))>.138)continue
        loose.push([u,y,v,w])
      }
    }
  }
  const stones=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),loose.length)
  const tmp=new T.Object3D()
  for(const [i,[x,y,z,r]] of loose.entries()){
    tmp.position.set(x,y,z)
    tmp.rotation.set(.212*rand(),tau*rand(),.15*rand())
    tmp.scale.set(r,r*(.29+.24*rand()),r*(.48+.51*rand()))
    tmp.updateMatrix()
    stones.setMatrixAt(i,tmp.matrix)
    stones.setColorAt(i,new T.Color([0xc4a384,0x836a5a,0xeac194,0xf7dda1,0x9c8a75][i%5]))
  }
  stones.receiveShadow=stones.castShadow=true
  stones.name='Wind-polished fragments'
  scene.add(stones)
}

function flowers({scene,clock,mobile,rims}){
  const map=atlas(),rand=random(94566)
  const m=new T.MeshLambertMaterial({vertexColors:true,map,alphaTest:.37,side:T.DoubleSide})
  m.onBeforeCompile=s=>{
    s.uniforms.clock=clock
    s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float height=fract(uv.y*2.);
      float wind=.066*sin(position.x*.52+position.z*.79-clock*1.72)+.036*sin(position.z*4.+clock*2.7);
      transformed.x+=height*height*wind;
      transformed.y-=1.46*smoothstep(37.,63.,distance(position,cameraPosition));`)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  const cells=[]
  for(const [which,center] of locations.entries()){
    const pos=[],normal=[],uv=[],col=[],idx=[]
    function spray(x,z,y,width,h,a,kind,v){
      const dx=.5*width*cos(a),dz=.5*width*sin(a),j=pos.length/3
      const lo=ground(x-dx,z-dz),hi=ground(x+dx,z+dz)
      if(abs(lo-y)+abs(hi-y)>.51)return
      pos.push(x-dx,lo-.031,z-dz,x+dx,hi-.031,z+dz,x+dx,hi+h,z+dz,x-dx,lo+h,z-dz)
      const u=(kind%4)*.25,w=kind<4?.5:0
      uv.push(u+.002,w+.003,u+.248,w+.003,u+.248,w+.497,u+.002,w+.497)
      for(let i=0;i<4;i++){
        const light=v*(i<2?.563:1.18)
        col.push(light,light,light)
        normal.push(0,1,0)
      }
      idx.push(j,j+1,j+2,j,j+2,j+3)
    }
    for(let j=0;j<(mobile?4300:6840);j++){
      const t=tau*rand(),r=14.1*sqrt(rand())
      const x=center.x+r*sin(t),z=center.z+r*cos(t)
      const y=ground(x,z),d=trail(x,z)
      if(r>rims[which].at(t)-.15||y<18||d<1.041+.658*rand()||r<(center===locations[5]?1.8:3.52))continue
      if(plateau(x,z)>-2.19&&d<2.6)continue
      const lush=noise(x*.268,z*.268),h=(.19+.259*rand())*(.64+.85*lush)
      const hue=noise(x*.217+73,z*.239)
      const color=hue<.391?6:hue<.536?4:hue<.642?7:5
      const kind=rand()<.081?3:rand()<(d<6?.63:.31)*(.652+.83*lush)?color:Math.floor(rand()*3)
      const angle=rand()*tau,k=kind<3
      spray(x,z,y,k?.618:h*1.026,h*(k?1:1.52),angle,kind,k?.81:1.28)
      if(kind>=4&&rand()<.57)spray(x,z,y,h*.8,h*1.265,angle+1.51,kind,1.54)
    }
    const g=new T.BufferGeometry()
    for(const [key,a] of Object.entries({position:pos,normal,uv,color:col}))g.setAttribute(key,new T.Float32BufferAttribute(a,key==='uv'?2:3))
    g.setIndex(idx)
    g.computeBoundingSphere()
    const patch=mesh(scene,'Wild asters',g,m)
    patch.receiveShadow=true
    cells.push(patch)
  }
  return (t,hero)=>{
    for(const patch of cells){
      const {center,radius}=patch.geometry.boundingSphere
      patch.visible=Math.hypot(hero.x-center.x,hero.z-center.z)<64+radius
    }
  }
}

export function buildSkysea(world){
  if(world.real){
    world.sun.position.set(...morning)
    daySky(world)
    world.volume=cloudSea(world)
    // Rounding can place the end of the march just short of a wall. Without a
    // margin those pixels count as open haze and sparkle along every cliff.
    const m=world.volume.material
    // Mountain air: a bluer horizon, brighter crests and cooler hollows.
    const clean=code=>code.replace('vec3(.43,.6,.8)','vec3(.3,.54,.86)').replace('pow(m,5.)*path*.42','pow(m,5.)*path*.3')
    const dome=world.scene.getObjectByName('Skysea • natural morning')?.material
    if(dome)dome.fragmentShader=clean(dome.fragmentShader)
    world.clean=clean
    m.fragmentShader=clean(m.fragmentShader).replace('vec3(1.36,1.21,1.)*direct','vec3(1.72,1.46,1.14)*direct').replace('mix(vec3(.12,.18,.3),vec3(.33,.44,.62),h)','mix(vec3(.1,.18,.38),vec3(.25,.4,.72),h)').replace('vec3(.62,.7,.82)','vec3(.52,.68,.9)')
    // The cloud sea throws blue light back up under every ledge.
    world.scene.traverse(o=>{if(o.isHemisphereLight)o.groundColor.set(0xa6b6e2)})
  }else sky(world)
  clouds(world)
  peaks(world)
  islands(world)
  moors(world)
  crossings(world)
  gravel(world)
  return flowers(world)
}
