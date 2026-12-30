import * as T from 'three'
import {noise} from './horizon.js'
import {random,smooth} from '../route.js'
import {campfire} from '../real/fire.js'
import {canvasTent,oldPine} from '../real/camp.js'
import {nightSky,ridgeMaterial} from '../real/night.js'

const {sin,cos,PI,exp}=Math,tau=2*PI
const vec=(...p)=>new T.Vector3(...p)
const color=h=>new T.Color(h)
const radial=(a,r,y=0)=>vec(cos(a)*r,y,sin(a)*r)
function dice(seed){
  const roll=random(seed)
  return (a=0,b=1)=>a+(b-a)*roll()
}
function geometry(pos,col,uv,index){
  const geo=new T.BufferGeometry()
  for(const [name,arr,size] of [['position',pos,3],['color',col,3],['uv',uv,2]]){
    if(arr?.length)geo.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  }
  geo.setIndex(index)
  return geo
}
function object(scene,name,geo,mat){
  const mesh=new T.Mesh(geo,mat)
  mesh.name=name
  scene.add(mesh)
  return mesh
}

// The galactic plane is a great circle. Noise is sampled in a basis on
// the sphere, so there is no texture wrap seam or pole above the viewer.
function galaxy({scene,tex,clock},watch){
  const sky=object(scene,'Starwatch • the Silver Road',new T.SphereGeometry(10,32,18),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,uniforms:{cloud:{value:tex},time:clock,watch},
    vertexShader:`varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`
    varying vec3 dir;
    uniform sampler2D cloud; uniform float time,watch;
    float noiseAt(vec2 p){return texture2D(cloud,p).r-.47;}
    float gauss(float x){return exp(-x*x);}
    vec3 curtains(vec3 d,float shift){
      vec2 u=normalize(d.xz+vec2(.0001));
      float t=time*.073+shift;
      float arc=.304+.105*sin(4.3*u.x+3.*u.y+t)+.066*cos(9.*u.y-3.*u.x+t*1.3);
      float wave=u.x*1.2+.13*sin(t+6.*u.y)+.26*u.y;
      arc+=.025*sin(wave*25.+1.2*t)+.13*noiseAt(u*.18+t*.011);
      float h=d.y-arc;
      float folds=noiseAt(u*.135+vec2(t*.033,.009*h))+.31*noiseAt(u*1.7-t*.042);
      float strength=exp(-max(h,0.)*10.)*smoothstep(-.033,.012,h);
      vec3 silk=mix(vec3(.05,.91,.67),vec3(.51,.39,1.),smoothstep(-.01,.18,h));
      return silk*strength*(.46+.52*smoothstep(-.14,.21,folds))*(.77+.23*cos(u.x*143.+t*2.));
    }
    void main(){
      vec3 d=normalize(dir);
      vec3 axis=normalize(vec3(.48,1.,.315));
      vec3 center=normalize(vec3(.16,.238,-1.));
      float b=dot(d,axis);
      vec2 p=vec2(dot(d,cross(axis,center)),b);
      p+=vec2(d.z+.7,d.x-.2)*.06;
      float h=max(0.,d.y);
      float east=gauss((d.x-.25)*1.59)*max(-d.z,0.);
      vec3 base=mix(vec3(.059,.091,.186),vec3(.164,.323,.518),exp(-h*3.54));
      base+=mix(vec3(.072,.138,.156),vec3(.41,.484,.414),east)*exp(-h*10.);
      vec2 distort=vec2(noiseAt(p*.17),noiseAt(p*.19+7.));
      vec2 q=p+.092*distort+.022*vec2(noiseAt(p*.73+2.),noiseAt(p*.82));
      float coarse=noiseAt(q*.12+5.);
      float medium=noiseAt(q*.51+2.);
      float small=noiseAt(q*1.81);
      float filigree=noiseAt(q*6.3)+.65*noiseAt(q*15.);
      float mottling=coarse+.76*medium+.52*small+.4*filigree;
      float nearCore=exp(-9.*max(0.,1.-dot(d,center)));
      float lane=b+.09*distort.x+.085*medium+.03*small;
      float disk=gauss(lane/(.114+.068*nearCore));
      float body=.26+.37*max(0.,-d.z)+nearCore*.72;
      vec3 hazy=vec3(.102,.183,.317)*gauss(b*3.7)*(.72+mottling);
      vec3 cloudColor=mix(vec3(.33,.41,.63),vec3(1.,.72,.61),smoothstep(.02,.83,nearCore+.83*mottling));
      float band=gauss((lane+.046)*14.)+.44*gauss((lane-.091)*19.);
      float dust=gauss(lane*23.)*smoothstep(-.22,.28,medium+small+.33*filigree+.075);
      float glow=body*(.155*disk+.37*band)*max(.035,.7+mottling*2.41);
      vec3 sky=base+hazy*body+glow*cloudColor;
      sky+=gauss(length((p-vec2(-.01,-.062))*vec2(7.,14.)))*nearCore*vec3(.39,.265,.225)*(.69+filigree);
      sky*=1.-dust*body*.42;
      sky+=.052*vec3(.74,.93,1.)*(medium+.57*small+.28*filigree);
      float aurora=.055+.59*pow(.5-.5*cos(time*.104),2.)+.34*watch;
      sky+=aurora*(curtains(d,.1)+.52*curtains(d,3.4))*(1.-.68*disk)*smoothstep(.12,.35,h)*(1.-smoothstep(.51,.71,h));
      sky+=vec3(.11,.126,.15)*gauss((d.y-.045)*23.)*(1.+coarse);
      sky=mix(vec3(.062,.1,.15),sky,smoothstep(-.12,.022,d.y));
      gl_FragColor=sRGBTransferEOTF(vec4(sky,1.));
      #include <colorspace_fragment>
    }`
  }))
  sky.frustumCulled=false;sky.renderOrder=100
}

function constellations({scene,clock,real}){
  const r=dice(784)
  const pos=[],cols=[]
  const north=vec(.48,1,.315).normalize()
  for(let i=0;i<36000;i++){
    const y=r(-.024,1)
    const p=radial(r(0,tau),Math.sqrt(1-y*y),y)
    if(i>20500)p.addScaledVector(north,-p.dot(north)*r(.74,1)).normalize()
    if(p.y<.018)continue
    const mag=i<122?r(1.42,2.9):i<1400?r(.57,1.28):r(.13,.61)
    pos.push(p.x,p.y,p.z);cols.push(mag,r(0,6.28),r())
  }
  // One point per star. The faintest never shrink below a pixel, they dim
  // instead, so they stay in the sky and do not crawl on a small screen.
  const high={value:720},size=new T.Vector2()
  const stars=new T.Points(geometry(pos,cols,null,null),new T.ShaderMaterial({
    uniforms:{time:clock,high},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 color; varying float reach; varying vec3 lum;
      uniform float time,high;
      void main(){
        float mag=color.x;
        float fade=smoothstep(.015,.12,position.y);
        float size=mag>1.4?.019:mag>.62?.005:.00145;
        vec3 p=mat3(viewMatrix)*position;
        gl_Position=projectionMatrix*vec4(p,1.);
        gl_Position.z=gl_Position.w;
        float px=size*projectionMatrix[1][1]*high/max(.05,-p.z),drawn=clamp(px,1.7,64.);
        gl_PointSize=drawn;
        reach=size*980.;
        lum=vec3(mag,fade*(.89+.11*sin(time*(1.2+color.z)+color.y))*pow(min(1.,px/drawn),1.3),color.z);
      }`,
    fragmentShader:`
      varying float reach; varying vec3 lum;
      void main(){
        vec2 local=(gl_PointCoord*2.-1.)*reach;
        float radius=dot(local,local);
        float hot=exp(-radius/(.316+lum.x*.26))*lum.x;
        float halo=exp(-radius*.024)*.077*lum.x;
        float crossFlare=exp(-min(abs(local.x),abs(local.y))*3.8-sqrt(radius)*.28)*.48;
        float bloom=lum.x>1.4?halo${real?'*.5':'+crossFlare'}:0.;
        vec3 c=mix(vec3(.41,.77,1.),vec3(1.,.72,.54),smoothstep(.77,.99,lum.z));
        gl_FragColor=vec4(c,(hot*.86+bloom)*lum.y);
        #include <colorspace_fragment>
      }`
  }))
  stars.name='Pinpricks';stars.frustumCulled=false
  stars.onBeforeRender=renderer=>{high.value=renderer.getRenderTarget()?.height??renderer.getDrawingBufferSize(size).y}
  scene.add(stars)
  // A short trail follows the brightest point and fades from the tail.
  const comet=object(scene,'Meteor',new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{time:clock},
    vertexShader:`varying vec2 p; varying float glow; uniform float time;
      void main(){
        float cycle=floor((time+4.)/12.7);
        float t=clamp(mod(time+4.,12.7)*.81,0.,1.);
        float x=fract(12.317*sin(cycle*4.+1.))-.5;
        float flip=sign(.01-x);
        vec3 axis=normalize(vec3(.86*flip,-.46,0.));
        vec3 start=vec3(x,.56+.13*sin(cycle),-1.);
        vec3 q=start+axis*(t*.6-uv.x*.21)+(uv.y-.5)*vec3(.46,.86*flip,0.)*.032;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*q,1.);
        gl_Position.z=gl_Position.w;
        p=uv;
        glow=smoothstep(.0,.24,t)*(1.-smoothstep(.6,1.,t));
      }`,
    fragmentShader:`varying vec2 p; varying float glow;
      void main(){
        float line=exp(-abs(p.y-.5)*mix(26.,70.,p.x))*pow(1.-p.x,2.6);
        float head=exp(-p.x*65.-abs(p.y-.5)*6.);
        gl_FragColor=vec4(.68,.93,1.,glow*(line+head));
        #include <colorspace_fragment>
      }`
  }))
  comet.frustumCulled=false
}

// The river and its banks, shared with the hamlet that lives beside them.
export const river=z=>-122+.156*z+55*sin(.021*z+1.7)+14*sin(.047*z+.4)
export const bank=z=>14+5*sin(z*.034)+3*cos(z*.078)
export function valleyFloor(z,side,width){
  const x=river(z)+side*(bank(z)+width)
  const n=noise(x*.023,z*.023)*.62+noise(x*.068,z*.068)*.24+noise(x*.4,z*.4)*.14
  const h=smooth(0,350,width)*(8+27*n)+Math.min(1,width*.02)*2*n+1.2*smooth(0,3,width)
  return {x,n,y:(26+h)*smooth(144,220,-z)-16*(1-smooth(140,217,-z))}
}
// The shared range shader, with a stronger moon, woods and pasture below the
// rock line and cold air that thickens toward the valley floor.
function moonlitRanges(tex,sun){
  const m=ridgeMaterial(tex,sun)
  const swap=(a,b)=>{if(!m.fragmentShader.includes(a))throw Error('The range shader has no '+a);m.fragmentShader=m.fragmentShader.replace(a,b)}
  swap('vec3 c=mix(stone,vec3(.56,.62,.72),snow*.9);',`
        float glen=texture2D(rough,at.xz*.00042+.2).r,copse=texture2D(rough,at.xz*.0014).r,leaf=texture2D(rough,at.xz*.011).r;
        float low=smoothstep(.6,.86,g.y)*(1.-smoothstep(52.,84.,at.y));
        vec3 pasture=mix(vec3(.036,.055,.034),vec3(.115,.12,.062),smoothstep(.36,.66,glen*.6+copse*.4));
        pasture=mix(pasture,vec3(.012,.021,.019)*(.5+1.2*leaf),smoothstep(.52,.6,copse*.62+glen*.42+.12*(leaf-.5)));
        stone=mix(stone,pasture,low);
        vec3 c=mix(stone,vec3(.56,.62,.72),snow*.9);`)
  swap('/e*.62)','/e*mix(.62,.17,smoothstep(64.,40.,at.y)*smoothstep(.62,.88,g.y)))')
  swap('light*.62+vec3(.09,.135,.24)*sky*.72','smoothstep(.02,.95,light)*1.5+vec3(.075,.12,.215)*sky*.62')
  swap('vec3(.021,.04,.078)','mix(vec3(.02,.037,.071),vec3(.05,.078,.125),smoothstep(75.,20.,at.y))')
  return m
}
// The moon that lights the ridge. It hangs just left of the arrival view.
function moon({scene,tex,sun}){
  const m=object(scene,'Starwatch • the moon',new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{rough:{value:tex},way:{value:sun.position.clone().normalize()}},
    vertexShader:`varying vec2 p;uniform vec3 way;
      void main(){p=position.xy*7.;vec3 c=mat3(viewMatrix)*way;c.xy+=position.xy*.021*7.;gl_Position=projectionMatrix*vec4(c,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec2 p;uniform sampler2D rough;
      void main(){
        float r=length(p),disc=1.-smoothstep(.96,1.02,r);
        vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));
        // Four days short of full: the shaded limb is only a breath of blue.
        float day=smoothstep(-.06,.22,dot(n,normalize(vec3(.72,.1,.55))));
        float sea=texture2D(rough,p*.052+.31).r*.65+texture2D(rough,p*.19+.7).r*.35,pits=texture2D(rough,p*.6).r;
        vec3 face=mix(vec3(.62,.66,.72),vec3(1.,.97,.9),smoothstep(.36,.56,sea))*(.82+.36*pits);
        vec3 c=disc*(face*day*2.1+vec3(.012,.018,.03));
        float air=exp(-max(0.,r-.9)*1.1)*.11+exp(-max(0.,r-.9)*.5)*.035*smoothstep(7.,3.,r);
        c+=(1.-disc)*air*smoothstep(7.,4.,r)*vec3(.6,.74,1.);
        gl_FragColor=vec4(c,disc);
        #include <colorspace_fragment>
      }`}))
  m.frustumCulled=false;m.renderOrder=2
}

function valley({scene,clock,tex,real,sun,look,mobile}){
  const positions=[],colors=[],index=[]
  function point(p,c){
    positions.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b)
    return positions.length/3-1
  }
  // Each ridge has a smooth outline and progressively finer erosion. Relief
  // is drawn per pixel, so a phone can carry the outline with fewer corners.
  const around=mobile?364:676,rise=mobile?6:10
  for(let layer=0;layer<4;layer++){
    const radius=[355,593,875,1245][layer],seed=103*layer
    const tint=color([0x162740,0x1b3556,0x234572,0x36598c][layer])
    const crest=color([0x263950,0x2f4b70,0x39628c,0x5281af][layer])
    for(let j=0;j<=rise;j++)for(let i=0;i<around;i++){
      const a=i*tau/around,x=cos(a),z=sin(a),t=j/rise
      const detail=noise(x*65+t*3,z*65+seed)*(mobile?.09:.16)+noise(x*24+t*2,z*24+seed)*.23
      const profile=.25+.39*noise(x*6,z*6+seed)+.23*noise(x*16,z*16+seed)+detail
      const gap=z<0?smooth(.18,.83,Math.abs(x+.18)):1
      const front=[-42,-8,30,52][layer]
      const h=front+profile*[25,43,59,81][layer]+gap*[149,106,74,80][layer]*profile
      const y=-70+(h+70)*t+45*t*(1-t)*sin(34*a+j*.39)*detail
      const r=radius*(.62+.39*t+detail*.24)
      const c=tint.clone().lerp(crest,.53*t+.14*sin(43*a+3*t)+detail*.44)
      c.multiplyScalar(.79+detail*.94)
      const k=point(vec(x*r,y,z*r),c),next=k+(i===around-1?1-around:1)
      if(j)index.push(k-around,k,next,next,next-around,k-around)
    }
  }
  const long=mobile?112:225,wide=mobile?18:38
  for(const side of [-1,1])for(let i=0;i<=long;i++){
    const z=-144-i*1057.5/long
    for(let j=0;j<=wide;j++){
      const {x,y,n}=valleyFloor(z,side,470*(j/wide)**1.65)
      const k=point(vec(x,y,z),color(0x142c44).lerp(color(0x436185),n*.72))
      if(i&&j)index.push(k-wide-2,k-wide-1,k,k-wide-2,k,k-1)
    }
  }
  const ranges=object(scene,'Folded ridgelines',geometry(positions,colors,null,index),real?moonlitRanges(tex,sun):new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  ranges.geometry.computeVertexNormals()
  const pos=[],uv=[],ids=[]
  for(let i=0;i<=450;i++){
    const z=-169-i*2.3
    for(const s of [-1,1]){
      const x=river(z)+s*(bank(z)+4)
      pos.push(x,27*smooth(169,221,-z)-10*(1-smooth(169,221,-z)),z)
      uv.push(s,i/450)
    }
    const k=i*2
    if(i)ids.push(k-2,k-1,k,k-1,k+1,k)
  }
  object(scene,'River of stars',geometry(pos,null,uv,ids),new T.ShaderMaterial({
    side:T.DoubleSide,transparent:real,depthWrite:!real,uniforms:{time:clock,water:{value:tex}},
    vertexShader:`varying vec3 p; varying float edge;
      void main(){p=position;edge=uv.x;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p; varying float edge; uniform float time; uniform sampler2D water;
      void main(){
        vec3 d=normalize(p-cameraPosition);
        vec2 q=p.xz*vec2(.012,.056);
        float ripple=texture2D(water,q+time*.012).r+texture2D(water,q.yx*.47-time*.006).r;
        float glow=exp(-88.*pow(abs(d.x+.317+.04*(ripple-1.)),2.));
        vec3 c=mix(vec3(.085,.185,.38),vec3(.52,.79,1.),glow);
        c+=vec3(.66,.73,.82)*smoothstep(.98,1.37,ripple)*(.22+glow);
        c=mix(c,vec3(.07,.17,.29),smoothstep(.53,.97,abs(edge)));
        c=mix(c,vec3(.19,.29,.47),smoothstep(350.,1100.,distance(p,cameraPosition)));
        float cover=1.;
        ${real?`
        // Still water keeps the sky: dark at our feet, silver where the band
        // of stars meets it, broken by slow current and dry gravel edges.
        float far=smoothstep(180.,900.,distance(p,cameraPosition)),graze=pow(1.-min(1.,abs(d.y)*2.2),2.);
        float run=texture2D(water,p.xz*vec2(.0021,.0007)-vec2(0.,time*.0004)).r,fine=texture2D(water,p.xz*vec2(.011,.004)-vec2(0.,time*.002)).r;
        float lane=exp(-26.*pow(d.x+.3+.11*(run-.5),2.));
        c=mix(vec3(.012,.026,.05),vec3(.05,.085,.14),graze);
        c+=vec3(.12,.155,.21)*lane*(.3+.7*smoothstep(.35,.7,run*.6+fine*.4))*(.45+.55*graze);
        c+=vec3(.5,.56,.62)*smoothstep(.66,.8,fine)*lane*.4;
        c=mix(c,vec3(.06,.09,.14),far*.55);
        cover=1.-smoothstep(.72,.98,abs(edge)+.3*(texture2D(water,p.xz*.0032).r-.5));`:''}
        gl_FragColor=vec4(c,cover);
        #include <colorspace_fragment>
      }`
  }))
  const r=dice(578),xyz=[],coords=[],faces=[]
  function mist(x,y,z,w,h){
    const k=xyz.length/3
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      xyz.push(x,y,z);coords.push(u*w,v*h)
    }
    faces.push(k,k+1,k+2,k,k+2,k+3)
  }
  for(let i=0;i<510;i++){
    const a=r(0,tau),d=r(228,980)
    const x=cos(a)*d,z=sin(a)*d
    if(z<0&&Math.abs(x-river(z))<99&&d<600)continue
    mist(x,r(11,43)+d*.008,z,r(63,136),r(17,41))
  }
  const clouds=object(scene,'Cloud banks',geometry(xyz,null,coords,faces),new T.ShaderMaterial({
    uniforms:{time:clock,vapor:{value:tex}},transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;varying vec3 anchor;
      void main(){
        anchor=position;
        p=sign(uv);
        vec4 view=modelViewMatrix*vec4(position,1.);
        view.xy+=uv;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`varying vec2 p;varying vec3 anchor;uniform float time;uniform sampler2D vapor;
      void main(){
        vec2 q=anchor.xz*.027+p*vec2(.14,.044)-vec2(time*.003,0.);
        float n=texture2D(vapor,q).r+.32*texture2D(vapor,q*3.2).r;
        float d=dot(p,p)+.94*(n-.61);
        float a=(1.-smoothstep(.25,.99,d))*.47;
        float light=smoothstep(185.,871.,distance(cameraPosition,anchor))*.69+.175+.145*p.y;
        vec3 col=${real?'mix(vec3(.014,.025,.047),vec3(.1,.145,.225),light)*(.72+.55*smoothstep(-.6,.8,p.y-p.x*.4));a*=.72':'mix(vec3(.065,.14,.298),vec3(.66,.835,1.),light)'};
        gl_FragColor=vec4(col,a);
        #include <colorspace_fragment>
      }`
  }))
  clouds.renderOrder=1
}

// Batch the camp by lighting response. Tubes carry a transported local frame
// so ropes, branches, vessel handles and folded hems keep a clean silhouette.
export function parts(){
  const pos=[],col=[],idx=[]
  function vertex(p,c){
    pos.push(p.x,p.y,p.z);col.push(c.r,c.g,c.b)
    return pos.length/3-1
  }
  function quad(a,b,c,d){idx.push(a,b,c,a,c,d)}
  function tube(path,width,c,n=8){
    let side=vec(1,.18,.05)
    for(let i=0;i<path.length;i++){
      const p=path[i],axis=(path[i+1]||p).clone().sub(path[i-1]||p).normalize()
      const cross=side.clone().cross(axis).normalize()
      side=axis.clone().cross(cross)
      const radius=Array.isArray(width)?width[i]:width
      const tint=color(Array.isArray(c)?c[i]:c)
      for(let j=0;j<n;j++){
        const a=tau*j/n
        const q=p.clone().addScaledVector(side,radius*cos(a)).addScaledVector(cross,radius*sin(a))
        const k=vertex(q,tint),next=k+1-(j===n-1?n:0)
        if(i)quad(k-n,k,next,next-n)
        if(j>=2&&i===0)idx.push(k-j,k-1,k)
        if(j>=2&&i===path.length-1)idx.push(k-j,k,k-1)
      }
    }
  }
  function oval(p,x,y,z,c,n=12,tilt=0){
    const tint=color(c)
    for(let i=0;i<=6;i++){
      const t=PI*(i/6-.5)
      for(let j=0;j<n;j++){
        const a=tau*j/n
        const q=p.clone().add(vec(x*cos(t)*cos(a),y*sin(t),z*cos(t)*sin(a)).applyAxisAngle(vec(0,1,0),tilt))
        const k=vertex(q,tint),next=k+1-(j===n-1?n:0)
        if(i)quad(k-n,k,next,next-n)
      }
    }
  }
  function draw(scene,name,lit,real,tex){
    const geo=geometry(pos,col,null,idx)
    if(lit)geo.computeVertexNormals()
    const material=lit?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
    if(!lit&&real)material.onBeforeCompile=s=>{
      // Cotton canvas: a fine weave, long stains and creases that hold shade.
      s.uniforms.cloth={value:tex}
      s.vertexShader='varying vec3 thread;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nthread=position;')
      s.fragmentShader='varying vec3 thread;uniform sampler2D cloth;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 w=vec2(thread.x+thread.z,thread.y);
        float stain=texture2D(cloth,w*.31).r,crease=1.-abs(texture2D(cloth,w*vec2(.52,.17)+.4).r*2.-1.),weave=texture2D(cloth,w*vec2(13.,3.)).r+texture2D(cloth,w*vec2(3.,13.)).r;
        float g=dot(diffuseColor.rgb,vec3(.3,.59,.11));
        diffuseColor.rgb=mix(vec3(g),diffuseColor.rgb,.78)*(.52+.42*stain+.3*(weave-.95))*(.76+.36*crease)*.86;`)
    }
    const o=object(scene,name,geo,material)
    o.castShadow=o.receiveShadow=lit
    return o
  }
  return {vertex,quad,tube,oval,draw,idx}
}

function shelter({scene,ground,block},solid,lit){
  const x=5.47,z=59.63,y=ground(x,z)
  const at=(u,h,v)=>vec(x+.6*u-.8*v,y+h,z+.8*u+.6*v)
  const wood=0x8c4a27,hemp=0xdebb77
  const {tube,oval}=solid
  function reserve(u,v,r){
    const p=at(u,0,v)
    block(p.x,p.z,r)
  }
  const ridge=(u,t)=>2.23-.14*(1-t*t)-2.21*u-.13*sin(u*PI)
  for(const sign of [-1,1]){
    const canvas=(u,t,offset=0)=>at((u*1.21+offset)*sign,ridge(u,t)+.042*sin(u*18+1.3*t)*sin(u*PI)**2+offset,t*1.34)
    // Curved canvas under tension between ridge pole and staked hem.
    for(let i=0;i<=24;i++)for(let j=0;j<=16;j++){
      const t=i/12-1,u=j/16
      const p=canvas(u,t)
      const c=color(0x3e3040).lerp(color(0xf79c37),.31*exp(-1.3*t*t-7*(u-.56)**2)+.14*(t+1))
      c.multiplyScalar(.81+.15*cos(23*u+1.3*t)+.05*sin(t*5)+.06*sin(u*63-t))
      const k=lit.vertex(p,c)
      if(i&&j)lit.quad(k-18,k-17,k,k-1)
    }
    // Bound seams, hand stitches, and the star-shaped guild patch.
    for(const t of [-.64,.57]){
      tube(Array.from({length:17},(_,i)=>canvas(i/16,t,.007)),.009,0x8a5132,6)
      for(let i=0;i<34;i++){
        lit.tube([canvas(i/34,t+.015,.012),canvas((i+.52)/34,t+.015,.012)],.003,hemp,4)
      }
    }
    // Double piping with small woven diamonds along the valance.
    for(const u of [.118,.213]){
      lit.tube(Array.from({length:33},(_,j)=>canvas(u,j/16-1,.007)),.006,0xf0ba67,5)
    }
    for(let i=0;i<15;i++){
      const t=i*.13-.91
      const a=canvas(.128,t,.009),b=canvas(.165,t-.045,.009)
      const c=canvas(.204,t,.009),d=canvas(.165,t+.045,.009)
      lit.tube([a,b,c,d,a],.005,0xf0b766,5)
      lit.oval(canvas(.165,t,.011),.012,.012,.012,0xffd582,7)
    }
    const point=(a,b,offset)=>canvas(.47+.085*a,.15+.157*b,offset)
    const center=lit.vertex(point(0,0,.025),color(0x244052))
    for(let j=0;j<=32;j++){
      const a=j*tau/32
      const k=lit.vertex(point(cos(a),sin(a),.023),color(0x182946))
      if(j)lit.idx.push(center,k-1,k)
      lit.tube([point(cos(a),sin(a),.03),point(cos(a+.122),sin(a+.122),.03)],.004,0xf4be6e,5)
    }
    const star=lit.vertex(point(0,0,.043),color(0xffdc70))
    for(let j=0;j<=16;j++){
      const a=tau*j/16,d=j%2?.24:j%4?.55:.85
      const k=lit.vertex(point(d*cos(a),d*sin(a),.04),color(0xe2813b))
      if(j)lit.idx.push(star,k-1,k)
    }
    for(const v of [-1.34,1.34]){
      const rim=[]
      for(let j=0;j<=16;j++)rim.push(at(sign*j*1.21/16,ridge(j/16,1),v))
      tube(rim,.025,hemp)
      tube([at(sign*1.16,-.05,v),at(-sign*.08,2.33,v)],.035,wood,10)
      const peg=at(sign*1.47,0,v*1.17)
      peg.y=ground(peg.x,peg.z)
      tube([peg.clone().add(vec(0,-.04,0)),peg.clone().add(vec(.05*sign,.16,0))],.026,wood)
      tube([at(sign*.8,.63,v),peg.clone().add(vec(.03*sign,.1,0))],.011,hemp,5)
    }
    for(let j=0;j<4;j++)reserve(sign*.98,-1.04+j*.71,.43)
    // The front flaps hang in narrow folds, gathered half way down.
    const fold=[]
    for(let j=0;j<=16;j++){
      const u=j/16,w=.66*u+.21*sin(PI*u)
      const p=at(sign*w,2.21*(1-u),1.38+.026*sin(PI*u))
      fold.push(p)
      for(let k=0;k<=6;k++){
        const f=k/6
        const q=p.clone().lerp(at(sign*1.21*u,2.21*(1-u),1.36),f)
        q.z+=.038*sin(f*PI*5)*u
        const idx=lit.vertex(q,color(0xffad51).multiplyScalar(.64+.22*cos(16*f)+.2*u))
        if(j&&k)lit.quad(idx-8,idx-7,idx,idx-1)
      }
    }
    tube(fold,.016,hemp,6)
  }
  const ridgeCord=[at(0,2.24,-1.47)]
  for(let j=0;j<=24;j++){
    const t=j/12-1
    ridgeCord.push(at(0,ridge(0,t),t*1.34))
  }
  ridgeCord.push(at(0,2.24,1.47))
  tube(ridgeCord,.044,wood,10)
  for(const s of [-1,1]){
    const k=lit.vertex(at(0,.01,-1.32),color(0xffc460))
    lit.vertex(at(1.18*s,.01,-1.32),color(0xbd5d2e))
    lit.vertex(at(0,2.19,-1.32),color(0xe48435))
    lit.idx.push(k,k+1,k+2)
  }
  reserve(0,-1.24,.52)
  // Woven ground cloth and bed roll.
  for(let j=0;j<=24;j++){
    const c=color(j%8===1?0xe6b569:j%8===2?0xb75743:0x433447)
    const k=solid.vertex(at(-1.12,.018,j*.109-1.3),c)
    solid.vertex(at(1.12,.018,j*.109-1.3),c)
    if(j)solid.quad(k-2,k-1,k+1,k)
  }
  for(let j=0;j<9;j++)oval(at(.31,.083,-.68+j*.185),.49,.103,.155,0x327087,16,-.927)
  oval(at(.33,.22,-.85),.43,.122,.25,0xffe7c1,16,-.927)
  const lamp=at(0,1.81,.79)
  tube([at(0,ridge(0,.79/1.34),.79),lamp],.008,wood,5)
  lit.oval(lamp,.093,.148,.093,0xfff7ac)
  for(const h of [1.67,1.94])oval(at(0,h,.79),.112,.042,.112,0x825024)
  for(let i=0;i<6;i++){
    const p=radial(i*PI/3,.101)
    tube([at(0,1.67,.79).add(p),at(0,1.94,.79).add(p)],.007,0x60361a)
  }
  for(const h of [1.75,1.89]){
    tube(Array.from({length:25},(_,j)=>at(0,h,.79).add(radial(j*PI/12,.101))),.006,0xe4a549)
  }
  const light=new T.PointLight(0xffaa49,3.1,3.54,2)
  light.position.copy(at(0,1.59,.85));scene.add(light)
}

function pine({ground,block},solid){
  const r=dice(5253),x=-5.09,z=60
  const start=vec(x,ground(x,z),z)
  const curve=t=>start.clone().add(vec(-.87*t+.19*sin(7.1*t),4.68*t,.14*sin(t*8)))
  const path=[],width=[]
  for(let j=-1;j<=16;j++){path.push(curve(j/16));width.push(.177*(1-j/17)**1.02)}
  solid.tube(path,width,0x563438,12)
  block(x,z,.28)
  for(let j=0;j<7;j++){
    const a=2.4*j
    const foot=start.clone().add(radial(a,r(.38,.93)))
    foot.y=ground(foot.x,foot.z)-.1
    solid.tube([curve(.13),start.clone().lerp(foot,.38).add(vec(0,.16,0)),foot],[.07,.129,.032],0x553d34,7)
  }
  for(let j=0;j<17;j++){
    const t=.31+.68*j/17
    const a=j*2.4+.42,span=r(1.25,2.29)*(1.19-t*t)
    const base=curve(t)
    const b=base.clone().add(radial(a+.21,span*.56,.18))
    const end=base.clone().add(radial(a,span,.54))
    solid.tube([base,b,end],[.061,.04,.013],0x53312e)
    for(let k=0;k<8;k++){
      const u=(k+1)/8,dir=a+(k%2?1:-1)*r(.36,1.63)
      const root=u<.5?base.clone().lerp(b,2*u):b.clone().lerp(end,2*u-1)
      const tip=root.clone().add(radial(dir,r(.19,.45)*(.62+span*.36),r(.094,.31)))
      solid.tube([root,tip],[.021,.007],0x583735,4)
      for(let h=0;h<6;h++){
        const bud=root.clone().lerp(tip,.33+h*.127)
        const angle=dir+h*2.4
        const twig=radial(angle,r(.071,.29),r(.06,.25))
        const foliage=color(0x0b3349).lerp(color(0x468367),r(.18,.86))
        for(let m=0;m<20;m++){
          const t=m*.05,origin=bud.clone().addScaledVector(twig,t)
          const ax=angle+2.4*m
          const point=origin.clone().add(radial(ax,r(.051,.105),r(.04,.128))).addScaledVector(twig,.3)
          const w=radial(ax+PI*.5,r(.011,.029))
          const i=solid.vertex(origin.clone().sub(w),foliage)
          solid.vertex(origin.clone().add(w),foliage)
          solid.vertex(point,foliage.clone().multiplyScalar(1.37))
          solid.idx.push(i,i+1,i+2)
        }
      }
    }
  }
}

function fire(world,solid,lit){
  const {scene,clock,ground,block}=world
  const x=3.36,z=61.69,y=ground(x,z),r=dice(2139)
  const at=(dx,h,dz)=>vec(x+dx,y+h,z+dz)
  const {tube,oval}=solid
  const burn=world.real&&campfire(world,x,z)
  if(!burn){
  block(x,z,.59)
  for(let i=0;i<16;i++){
    const a=tau*i/16
    oval(at(.575*cos(a),.049,.575*sin(a)),r(.116,.16),r(.101,.19),r(.11,.16),
      color(0x766669).lerp(color(0x3e3a4a),r()),9,a)
  }
  oval(at(0,.017,0),.54,.042,.54,0x1a1724,20)
  for(let i=0;i<66;i++){
    const p=at(0,.061,0).add(radial(i*2.4,r(.04,.42)))
    lit.oval(p,r(.039,.087),r(.025,.074),r(.045,.073),r()<.68?0xd2340b:0xff821b,7)
  }
  for(let i=0;i<7;i++){
    const a=i*tau/7
    const p=at(0,.135,0).add(radial(a,.479)),end=at(0,.454,0).add(radial(a-.68,.11))
    tube([p,end],[.085,.061],0x52211a)
    for(let j=0;j<3;j++){
      const tip=p.clone().lerp(end,r(.21,.61))
      const glow=radial(a+j*.86,.067)
      lit.tube([tip.add(glow),end.clone().addScaledVector(glow,.83)],[.006,.013],0xff7c1b,4)
    }
  }
  }
  // Split sitting log, a rolled wool blanket and a small travel pack.
  const a=at(-.54,.198,-1.83),b=at(.54,.205,-1.54)
  tube([a,b],.204,0x64382b,18)
  tube([a.clone().add(vec(-.004,0,0)),a.clone().add(vec(-.017,0,0))],.18,0xc08854,16)
  for(let j=0;j<5;j++){
    const offset=radial(j*1.26,.177)
    offset.x=-.26*offset.z;offset.y=sin(j*1.26)*.174
    tube([a.clone().add(offset),b.clone().add(offset)],.032,0x452320)
  }
  for(const f of [0,.5,1]){
    const p=a.clone().lerp(b,f)
    block(p.x,p.z,.225)
  }
  tube([at(-.46,.5,-1.8),at(-.018,.5,-1.68)],.137,0x348487,18)
  for(const w of [-.4,-.13])tube([at(w,.5,-1.8+.27*(w+.46)),at(w+.03,.5,-1.8+.27*(w+.49))],.145,0x4f2923,18)
  const pack=at(1.21,.292,.33)
  oval(pack,.253,.35,.207,0x794425)
  oval(at(1.21,.312,.473),.207,.19,.089,0x996037)
  oval(at(1.21,.499,.385),.271,.15,.21,0xb47b3b)
  for(const dx of [1.12,1.3]){
    tube([at(dx,.21,.55),at(dx,.506,.59),at(dx,.655,.388),at(dx,.43,.16)],.023,0x472921,6)
    oval(at(dx,.362,.57),.04,.03,.022,0xd8a756)
  }
  block(pack.x,pack.z,.267)
  // Iron teapot, handle, turned lid and hollow spout on a trivet.
  const tea=at(-.37,.28,.33)
  tube([at(-.37,.157,.33),at(-.37,.205,.33)],.164,0x423947,17)
  oval(tea,.148,.121,.148,0x273440,20)
  oval(tea.clone().add(vec(0,.112,0)),.106,.029,.106,0x916342)
  oval(tea.clone().add(vec(0,.154,0)),.028,.029,.028,0xb98e63)
  const handle=[]
  for(let j=0;j<=18;j++)handle.push(tea.clone().add(vec(0,.24*sin(j*PI/18)+.024,.142*cos(j*PI/18))))
  tube(handle,.011,0x403442)
  tube([at(-.485,.263,.33),at(-.558,.327,.33),at(-.594,.411,.33)],[.049,.032,.029],0x765645,14)
  lit.oval(at(-.594,.413,.33),.022,.004,.022,0x191624)

  if(!burn){
  // Modelled flame tongues share a low-frequency lateral gust. The inner
  // bloom and motes are depth-tested against stones, logs, and one another.
  const pos=[],uv=[],idx=[],cols=[]
  for(let i=0;i<16;i++){
    const a=i*2.4,w=r(.062,.176),h=r(.3,.78)+(i<3?.38:0)
    const p=at(0,.096,0).add(radial(a,i<3?.06:r(.094,.285)))
    const phase=r(0,tau)
    for(let j=0;j<=10;j++){
      const f=j/10
      const radius=w*(.72+.6*sin(PI*f))*Math.pow(1-f,.79)
      for(let k=0;k<9;k++){
        const q=p.clone().add(radial(tau*k/9,radius,h*f))
        const n=pos.length/3,next=n+(k===8?-8:1)
        pos.push(q.x,q.y,q.z)
        cols.push(phase,h,w);uv.push(f,cos(tau*k/9))
        if(j)idx.push(n-9,n,next,next,next-9,n-9)
      }
    }
  }
  object(scene,'Hearth',geometry(pos,cols,uv,idx),new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{time:clock},
    vertexShader:`uniform float time;attribute vec3 color;varying float height;
      void main(){
        vec3 p=position;
        float t=uv.x;
        float wave=time*7.+color.x;
        p.y+=t*color.y*(.17*sin(wave)+.09*sin(wave*1.77));
        p.x+=t*t*.21*sin(3.*time)+t*.084*cos(12.*t-wave);
        p.z+=t*.11*sin(time*5.+color.x-5.*t);
        height=t+.06*sin(wave+uv.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying float height;
      void main(){
        vec3 c=mix(vec3(1.,.97,.37),vec3(1.,.31,.016),smoothstep(.25,.81,height));
        gl_FragColor=vec4(mix(c,vec3(1.,.035,.005),smoothstep(.72,1.,height)),1.);
        #include <colorspace_fragment>
      }`
  }))
  }
  const particles=[],sizes=[],corners=[],faces=[]
  for(let i=0;i<132;i++){
    // The volumetric fire brings its own glow, sparks and smoke.
    if(burn&&(i<68||i>=88))continue
    const p=i===0?at(0,.58,0):i<68||i>=88?at(0,.19,0).add(radial(r(0,tau),r(.03,.28))):at(-.594,.41,.33)
    const k=particles.length/3,phase=r(),speed=r(.39,1.16)
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      particles.push(p.x,p.y,p.z);sizes.push(phase,speed,i);corners.push(u,v)
    }
    faces.push(k,k+1,k+2,k,k+2,k+3)
  }
  const glow=object(scene,'Sparks and tea steam',geometry(particles,sizes,corners,faces),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:clock},
    vertexShader:`attribute vec3 color;uniform float time;varying vec2 q;varying vec4 tint;
      void main(){
        q=uv;vec3 p=position;
        float t=fract(color.x+time*color.y);
        vec2 s;
        if(color.z<.5){
          s=vec2(1.81+.13*sin(time*8.5));
          tint=vec4(1.,.29,.06,.37);
        }else if(color.z>=88.){
          // Short, staggered showers when the breeze stirs the coals.
          t=clamp((mod(time+1.5,6.25)-color.x*.36)*.81,0.,1.);
          float arc=t*(1.-t);
          p.x+=t*color.y*.71+.61*sin(29.*color.x)*arc;
          p.y+=arc*(3.6+3.2*color.y);
          p.z+=arc*1.6*cos(color.x*29.);
          s=vec2(.013,.036)*color.y;
          tint=vec4(1.,.51,.098,2.15*arc*(1.-smoothstep(.47,.86,t)));
        }else if(color.z<68.){
          float phase=color.x*6.283;
          p.x+=t*(.33*sin(3.*time+phase)+.44);
          p.z+=t*.33*cos(time*4.+phase);
          p.y+=sqrt(t)*(1.15+color.x*1.23);
          s=vec2(.012,.034)*color.y;
          tint=vec4(1.,.43,.07,(1.-t)*sin(3.141*t)*1.52);
        }else{
          p.y+=t*.46;
          p.x+=sin(time*3.+color.x+t*6.)*t*.079;
          s=vec2(.041+t*.14);
          tint=vec4(1.,.75,.56,.064*(1.-t));
        }
        vec4 view=viewMatrix*vec4(p,1.);
        view.xy+=uv*s;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`varying vec2 q;varying vec4 tint;
      void main(){
        gl_FragColor=vec4(tint.rgb,tint.a*pow(max(0.,1.-dot(q,q)),4.));
        #include <colorspace_fragment>
      }`
  }))
  glow.geometry.computeBoundingSphere()
  glow.geometry.boundingSphere.radius+=3
  if(burn)return burn
  const firelight=new T.PointLight(0xff8033,9,7,2)
  firelight.position.copy(at(0,.83,0))
  scene.add(firelight)
  return t=>{
    const gust=exp(-10*((t+1.5)%6.25-.35)**2)
    firelight.intensity=8.2+1.12*sin(8.5*t)+.71*cos(11.32*t)+1.93*gust
    firelight.position.x=x+.074*sin(t*4)
  }
}

export function buildStarwatch(world){
  const watch={value:0}
  if(world.real){
    // Clear air at altitude: the moon is strong enough to model the ground.
    world.sun.color.setRGB(1.45,1.92,2.75)
    nightSky(world);moon(world)
  }
  else galaxy(world,watch)
  constellations(world)
  valley(world)
  const solid=parts(),lit=parts()
  // Natural light needs a natural camp. The painted look keeps the first one.
  const tent=world.real&&canvasTent(world,5.47,59.63),tree=world.real&&oldPine(world,-5.09,60)
  if(!world.real){shelter(world,solid,lit);pine(world,solid)}
  const flame=fire(world,solid,lit)
  fieldNotes(world,solid,lit)
  wool(world,solid)
  fireflies(world)
  solid.draw(world.scene,'Starwatch camp',true)
  lit.draw(world.scene,'Canvas and embers',false,world.real,world.tex)
  let last=0
  return (time,camera,ride)=>{
    watch.value+=((ride?1:0)-watch.value)*(1-exp(-Math.min(.1,Math.max(0,time-last))*1.27))
    last=time
    flame(time)
    if(tent)tent(time)
    if(ride?.deck){
      const t=time-ride.since
      const narrow=smooth(.55,1.4,camera.aspect)
      const x=3.13+.09*(1-narrow),z=64.36+.38*(1-narrow)
      const yaw=.22-.14*narrow+ride.turn
      camera.position.set(x,world.ground(x,z)+.977+.008*sin(t*.91),z)
      camera.rotation.set(-.019-1.17*(ride.lift-.52),-yaw,0,'YXZ')
    }
    if(tree)tree(camera)
  }
}

// A traveller's field chart. The five hand-painted markers follow the real
// positions on Ember Ridge, and the dotted paths lead back to this tent.
function chartTexture(sites){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=700
  const g=canvas.getContext('2d'),r=dice(217)
  const grad=g.createRadialGradient(509,367,50,509,367,650)
  grad.addColorStop(0,'#eed49a');grad.addColorStop(.8,'#daaa64');grad.addColorStop(1,'#a2603d')
  g.fillStyle=grad;g.fillRect(0,0,1024,700)
  for(let i=0;i<12500;i++){
    g.fillStyle=i%2?'#46190823':'#fffdb62b'
    g.fillRect(r(0,1024),r(0,700),r(1,5),r(1,4))
  }
  function line(points,ink,width){
    g.beginPath()
    for(const p of points)g.lineTo(...p)
    g.strokeStyle=ink;g.lineWidth=width;g.stroke()
  }
  for(let i=0;i<12;i++){
    const y=r(12,690)
    line(Array.from({length:101},(_,j)=>[10*j,y+18*sin(j*.12+i)+r(-3,3)]),'#843e2036',2)
  }
  for(let j=0;j<38;j++){
    const x=r(50,978),y=r(56,617),h=r(19,52)
    line([[x-h,y],[x,y-h],[x+h*.44,y-h*.24],[x+h*.8,y-h*.63],[x+h*1.3,y]],'#66332388',3)
    for(let i=1;i<6;i++)line([[x-i*4,y-h+i*4],[x-i*2,y-h+i*5+4]],'#69321d66',2)
  }
  for(let i=0;i<3;i++){
    g.strokeStyle='#5e2c25';g.lineWidth=i===1?7:2
    const k=18+i*8;g.strokeRect(k,k,1024-2*k,700-2*k)
  }
  const points=sites.map(p=>[512+p.x*4.38,329+(p.z-56)*5.05])
  g.setLineDash([13,8])
  points.push([513,414])
  for(const [i,j] of [[0,1],[1,2],[0,4],[3,4],[2,3],[0,5],[5,2]])line([points[i],points[j]],'#913622',6)
  points.pop()
  g.setLineDash([])
  function emblem(x,y,radius){
    g.beginPath();g.arc(x,y,radius,0,tau)
    g.fillStyle='#17314b';g.fill()
    g.strokeStyle='#c18333';g.lineWidth=5;g.stroke()
    g.beginPath()
    for(let j=0;j<16;j++){
      const a=j*PI/8,d=(j%2?.26:j%4?.6:.88)*radius
      g.lineTo(x+d*cos(a),y+d*sin(a))
    }
    g.fillStyle='#ffdf73';g.fill()
  }
  for(const [x,y] of points)emblem(x,y,35)
  line([[458,434],[513,359],[568,434],[458,434]],'#452c2c',8)
  line([[513,359],[513,434]],'#452c2c',4)
  for(let j=0;j<16;j++){
    const a=j*PI/8
    line([[140+cos(a)*43,158+sin(a)*43],[140+cos(a)*(j%4?58:78),158+sin(a)*(j%4?58:78)]],'#583024',5)
  }
  emblem(140,158,42)
  g.textAlign='center';g.font='bold 43px Georgia, serif';g.fillStyle='#53291c'
  g.fillText('E M B E R   R I D G E',508,107)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}

function fieldNotes({scene,ground,sites,block},solid,lit){
  const {tube,oval}=solid
  const y=ground(4,62.85)
  const at=(x,h,z)=>vec(4+x,y+h,62.85+z)
  const brass=0xd79444,iron=0x283844
  block(4,62.85,.472)
  // The folding table opens on brass pivots and narrow ash slats.
  for(const s of [-1,1]){
    for(const d of [-1,1]){
      const x=(.396+.018*d)*s
      tube([at(x,-.035,.26*d),at(x,.415,-.212*d)],.023,0x824326,10)
    }
    tube([at(s*.361,.204,0),at(s*.451,.204,0)],.023,brass,12)
    tube([at(s*.397,.385,-.288),at(s*.397,.385,.288)],.025,0x6c3923)
  }
  for(let j=0;j<12;j++){
    const x=(j-5.5)*.089
    const c=color(j%2?0x855132:0xa96535)
    for(const h of [.399,.43]){
      for(const s of [-1,1]){
        const k=solid.vertex(at(x-.043,h,s*.297),c)
        solid.vertex(at(x+.043,h,s*.297),c)
        if(s===1)solid.quad(k-2,k-1,k+1,k)
        if(h>.42){
          solid.quad(k-4,k-3,k+1,k)
          if(s===1){solid.quad(k-6,k-4,k,k-2);solid.quad(k-5,k-3,k+1,k-1)}
        }
      }
    }
    if(j===1||j===10)for(const s of [-1,1])oval(at(x,.431,.24*s),.009,.003,.009,brass,8)
  }
  // Two bound volumes prop the far edge of the chart.
  for(const side of [-1,1]){
    const mid=side*.134-.061
    for(let j=0;j<10;j++){
      const h=.442+j*.012
      const c=j===0||j===9?0x77322a:0xdfb877
      tube([at(mid-.109,h,-.181),at(mid+.109,h,-.181)],.046,c,8)
    }
  }
  const pos=[],uv=[],index=[]
  for(let j=0;j<=20;j++)for(let i=0;i<=36;i++){
    const u=i/36,v=j/20
    const crease=.008*Math.abs(sin(3*PI*u))+.004*cos(15*v+u)
    const p=at(-.109+.669*(u-.5),.458+.198*(1-v)+crease+.023*(2*u-1)**6,.239*(2*v-1))
    const k=pos.length/3
    pos.push(p.x,p.y,p.z);uv.push(u,1-v)
    if(i&&j)index.push(k-38,k-1,k,k-38,k,k-37)
  }
  const sheet=geometry(pos,null,uv,index)
  sheet.computeVertexNormals()
  const map=chartTexture(sites)
  const chart=object(scene,'Ember Ridge field chart',sheet,new T.MeshLambertMaterial({
    map,side:T.DoubleSide,emissiveMap:map,emissive:0xddb181
  }))
  chart.receiveShadow=true
  // A small tea mug, hand-forged rim and banding.
  const mug=(h)=>at(.382,h,.131)
  tube([mug(.431),mug(.56)],[.073,.086],0x398593,22)
  lit.oval(mug(.562),.081,.004,.081,0x5c2212,24)
  for(const h of [.44,.557])tube(Array.from({length:25},(_,i)=>mug(h).add(radial(i*PI/12,h>.5?.087:.074))),.006,brass)
  tube(Array.from({length:13},(_,i)=>at(.454+.068*sin(i*PI/12),.494+.053*cos(i*PI/12),.131)),.011,iron,10)
  // Portable brass lantern, cage, reflector, carrying bail and small wick.
  const lamp=(h)=>at(.37,h,-.156)
  tube([lamp(.431),lamp(.456),lamp(.488)],[.094,.107,.079],iron,18)
  tube([lamp(.74),lamp(.766),lamp(.823),lamp(.842)],[.096,.115,.057,.054],brass,16)
  lit.oval(lamp(.614),.065,.136,.065,0xffbb4b,20)
  for(let j=0;j<6;j++){
    const point=radial(j*PI/3,.079)
    tube([lamp(.487).add(point),lamp(.743).add(point)],.006,iron)
  }
  for(const h of [.489,.536,.703,.739])tube(Array.from({length:23},(_,j)=>lamp(h).add(radial(j*PI/11,.078))),.006,brass)
  tube(Array.from({length:15},(_,j)=>at(.37+.093*cos(j*PI/14),.767+.183*sin(j*PI/14),-.156)),.007,iron)
  const lantern=new T.PointLight(0xffb161,1.25,2.25,2)
  lantern.position.copy(lamp(.623));scene.add(lantern)
}

// A red wool scarf folded over the log. Its repeated diamonds are woven
// directly into the curved surface. The ends separate into individual tassels.
function wool({ground},solid){
  const y=ground(3.56,60)
  const pick=dice(937)
  function point(u,v){
    const a=PI*(v-.5)
    const x=3.568+.337*(u-.5)
    const radius=.222+.012*sin(u*8*PI+.3*v)
    return vec(x,y+.203+radius*cos(a),60.054+.27*(x-3.568)+radius*sin(a))
  }
  const weave=[0x841e24,0xd95332,0xf5b052,0xffe4aa,0x1a545b]
  for(let j=0;j<=52;j++)for(let i=0;i<=32;i++){
    const u=i/32,v=j/52,q=Math.abs(i-16)
    const band=Math.abs((j+8)%17-8)
    const diamond=Math.abs(i%16-8)+band
    let dye=diamond<2?2:diamond<5?4:diamond===5?3:diamond===6?2:0
    if(q>13||j<3||j>49)dye=2+(i+j)%2
    const c=color(weave[dye]).multiplyScalar(pick(.76,1.21))
    const k=solid.vertex(point(u,v),c)
    if(i&&j)solid.quad(k-34,k-33,k,k-1)
  }
  for(let i=0;i<24;i++){
    const base=point(i/23,1)
    solid.tube([base,base.clone().add(vec(.007,-.061,.02)),base.clone().add(vec(pick(-.02,.02),pick(-.173,-.12),.014))],
      [.005,.006,.002],weave[i%4],4)
  }
}

function fireflies({scene,clock,ground}){
  const r=dice(207),pos=[],uv=[],cols=[],idx=[]
  for(let i=0;i<390;i++){
    const x=r(-35,35),z=r(25,89)
    if(Math.hypot(x-3,z-62)<3)continue
    const y=ground(x,z)+r(.59,2.76)
    const phase=r(0,tau),speed=r(.38,1.15),size=r(.071,.167)
    const k=pos.length/3
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(x,y,z);uv.push(u,v);cols.push(phase,speed,size)
    }
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  const swarm=object(scene,'Meadow lights',geometry(pos,cols,uv,idx),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:clock},
    vertexShader:`attribute vec3 color;uniform float time;
      varying vec2 radial;varying float brightness;
      void main(){
        float t=time*color.y+color.x;
        vec3 p=position+vec3(.36*sin(t),.24*cos(t*1.38),.27*sin(t*.89+color.x));
        vec4 view=viewMatrix*vec4(p,1.);
        float d=length(view.xyz);
        view.xy+=uv*color.z;
        gl_Position=projectionMatrix*view;
        radial=uv;
        brightness=smoothstep(-.54,.9,sin(2.4*t))*(1.-smoothstep(18.,46.,d))*smoothstep(1.,3.,d);
      }`,
    fragmentShader:`varying vec2 radial;varying float brightness;
      void main(){
        float d=dot(radial,radial);
        gl_FragColor=vec4(1.,.8,.23,brightness*(.22*exp(-6.*d)+1.3*exp(-65.*d)));
        #include <colorspace_fragment>
      }`
  }))
  swarm.geometry.computeBoundingSphere()
  swarm.geometry.boundingSphere.radius+=.83
}
