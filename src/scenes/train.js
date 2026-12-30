// The luggage train of the Cobalt Line, to run on. The train stands still and the world runs
// past it: the viaduct and its lamps, the sea, chalk cliffs, islands and gulls. Everything
// that moves takes its place from one number, the metres the train has gone (travel).
// train-ground.js says where feet can go. The coaches, the engine and the stones are those of
// the land outside (scenery/sealine.js).
import * as T from 'three'
import {random} from '../route.js'
import {noise} from '../scenery/horizon.js'
import {heavens,clouds} from '../scenery/daylight.js'
import {optics,surfaceGrid,waterCode} from '../scenery/water-optics.js'
import {seabird} from '../scenery/tidewing.js'
import {kit,carriage,tender,engine,drivers,enamelPaint,batch,bridge,crest,truck,roof,steam,trainPose} from '../scenery/sealine.js'
import {chalk,gulls} from './rail.js'
import {cars,arena,tail,RAIL} from '../train-ground.js'
const {PI,sin,cos,min,max,abs,hypot,floor}=Math,tau=PI*2
export const SPEED=14,SPAN=21.6,ARCHES=36
const mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const brass=0xf2ae48,gold=0xffdc77,iron=0x242738,black=0x0e1120,steel=0x6c7586,cobalt=0x1f4c8c,navy=0x213250,oxblood=0x852629,ivory=0xffefd4,scarlet=0xef432d
const boards=[0x8a6a4a,0x7c5d40,0x94734f,0x81623f,0x9c7c57]
export const leathers=[0x8a4a2a,0x5f3a28,0x2f5a78,0x9c3b30,0x3f6a4c,0xb07a3a,0x6a4668,0xc29a5c]

// What moves takes its shading along, or the grain of the light would swim over it.
function anchored(m){
  if(m.userData.carried)return m
  m.userData.carried=true
  const own=m.onBeforeCompile,key=m.customProgramCacheKey.call(m)
  m.onBeforeCompile=function(s,r){
    own.call(this,s,r)
    s.vertexShader='varying vec3 carried;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncarried=modelMatrix[3].xyz;')
    s.fragmentShader='varying vec3 carried;\n#define cameraPosition (cameraPosition-carried)\n'+s.fragmentShader
  }
  m.customProgramCacheKey=()=>key+'-carried'
  return m
}

// One suitcase, w long, h high, d deep, lying or standing: rounded by a belt of brass, two
// straps, corners and a handle. Used for the loads here and for the herd (story/rail/cases.js).
export function suitcase(k,x,y,z,w,h,d,c,{turn=0,handle=true,lean=0}={}){
  const C=cos(turn),S=sin(turn),put=(kc,u,v,q,a,b,e)=>{const g=[x+u*C+q*S,y+v+lean*q,z-u*S+q*C];if(abs(S)>.7)k.box(kc,...g,e,b,a);else k.box(kc,...g,a,b,e)}
  put(c,0,h/2,0,w,h,d);put(brass,0,h*.62,0,w+.012,.022,d+.012);put(0x3a2620,0,h*.55,0,w+.008,.012,d+.008)
  for(const s of [-1,1]){
    put(0x4a2c1c,s*w*.29,h/2,0,.05,h+.018,d+.018);put(gold,s*w*.29,h*.56,d/2+.014,.07,.06,.012)
    for(const u of [-1,1])for(const v of [0,1])put(brass,s*(w/2-.03),v?h-.03:.03,u*(d/2-.03),.075,.075,.075)
  }
  if(handle){for(const s of [-1,1])put(iron,s*.1,h+.03,0,.02,.06,.03);put(0x3a2016,0,h+.066,0,.24,.028,.045)}
}

function wagons(world,paint){
  const {scene,tex,mobile}=world,turned=(g,m,name,z,x=0)=>{const o=batch(scene,g,m,name);o.rotation.y=PI/2;o.position.set(x,RAIL,z);o.castShadow=o.receiveShadow=true;return o}
  const mid=c=>(c.rear+c.front)/2,whole=carriage(false,true)
  cars.forEach((c,i)=>{
    const m=mid(c),L=c.rear-c.front,r=random(40+i*7)
    if(c.kind==='coach'&&!c.bitten)turned(whole,paint,'Coach of the luggage train',m)
    else if(c.bitten==='front'){
      // One long coach. Something took a bite out of its middle, down to the frame.
      const d=cars[i+1],from=c.rear,to=d.front,o=turned(whole,bitten(tex,(from+to)/2-c.front,(from+to)/2-d.rear,(from-to)/12.6),'The bitten coach',(from+to)/2);o.scale.x=(from-to)/12.6
      const k=kit(),a=c.front,b=d.rear
      for(const [z,s] of [[a+.35,1],[b-.35,-1]]){
        // Broken boards, torn curtains and the dark inside.
        k.box(0x1a1420,-z,2.85,0,.05,2.7,2.9)
        for(let j=0;j<22;j++){const y=1.62+(j%11)*.27,w=(j<11?-1:1)*(1.44+.05*r()),l=.25+.75*r();k.box(boards[j%5],-z+s*(l/2-.1),y,w,l,.2,.06,(r()-.5)*.22)}
        for(let j=0;j<9;j++){const l=.3+.8*r();k.box(boards[(j+2)%5],-z+s*(l/2-.1),4.62-.045*(j-4)**2*.35,(j-4)*.37,l,.055,.31,(r()-.5)*.16)}
        for(const w of [-1,1])k.box(0xb99a74,-z+s*.2,3.0,w*1.2,.34,1.3,.05,.12*w)
      }
      turned(k.geometry(),paint,'Splinters',0)
    }else if(c.kind==='open'){
      // Packed to the brim: she runs over the luggage of a whole summer.
      const k=kit();k.box(black,0,1.12,0,L,.342,2.75);for(const s of [-1,1]){truck(k,s*(L/2-2.1));k.box(cobalt,0,2.05,s*1.93,L,1.7,.09);k.box(brass,0,2.92,s*1.94,L,.09,.12);k.box(ivory,0,1.36,s*1.98,L,.07,.03)
        for(let j=0;j<=8;j++)k.box(navy,(j/8-.5)*(L-.2),2.05,s*1.99,.13,1.72,.07);k.box(cobalt,s*(L/2-.05),2.05,0,.09,1.7,3.8);k.box(brass,s*(L/2-.05),2.92,0,.12,.09,3.9)}
      crest(k,0,2.05,2.02,.5,1);crest(k,0,2.05,-2.02,.5,-1)
      k.box(0x2a1c18,0,2.6,0,L-.2,.3,3.8)
      let u=-L/2+.12,row=0
      while(u<L/2-.5){
        const w=.62+.3*r();let v=-1.86
        while(v<1.5){const d=min(1.86-v,.7+.65*r()),t=3.36+.04*r();suitcase(k,u+w/2,t-.62,v+d/2,d-.03,.62,w-.03,leathers[floor(r()*8)],{turn:PI/2,handle:false});v+=d}
        u+=w;row++
      }
      turned(k.geometry(),paint,'Open wagon full of luggage',m)
    }else if(c.kind==='van'){
      const k=kit();k.box(black,0,1.12,0,L,.342,2.75);for(const s of [-1,1])truck(k,s*(L/2-2.1))
      k.box(cobalt,0,2.85,0,L-.1,3.1,3.3)
      for(const s of [-1,1]){
        for(let j=0;j<=22;j++)k.box(j%2?0x1b447e:0x245596,(j/22-.5)*(L-.3),2.85,s*1.665,.5,3.0,.05)
        k.box(brass,0,1.42,s*1.7,L-.06,.11,.09);k.box(ivory,0,3.94,s*1.7,L-.06,.09,.07);k.box(scarlet,0,4.2,s*1.7,L-.02,.2,.1)
        for(const u of [-3.4,3.4]){k.box(navy,u,2.75,s*1.72,2.5,2.4,.07);for(const e of [-1,1]){k.box(oxblood,u+e*.6,2.75,s*1.76,1.1,2.2,.05);k.rod(brass,[u+e*.12,2.4,s*1.82],[u+e*.12,3.1,s*1.82],.03,6)}k.box(steel,u,4.0,s*1.76,2.9,.08,.09)}
        crest(k,0,2.85,s*1.72,.62,s);k.box(navy,s*(L/2-.02),2.7,0,.07,2.6,1.4)
        for(const e of [-1,1]){k.cylinder(iron,e*(L/2+.1),1.06,s*.93,.105,.3,0,.105,9);k.cylinder(steel,e*(L/2+.26),1.06,s*.93,.2,.05,0,.2,12)}
      }
      roof(k,0,4.287,.517,L+.05,1.86,0x4d5668)
      for(let j=0;j<23;j++)for(const w of [-.62,-.21,.21,.62])k.box(boards[(j*3+floor(w*5)+9)%5],(j-11)*.6,4.822-.06*w*w,w,.585,.05,.385)
      turned(k.geometry(),paint,'Mail van',m)
    }else if(c.kind==='wide'){
      const k=kit(),H=c.y-RAIL
      // It stands on two tracks: four wheels on each side of it, and beams as thick as she is tall.
      k.box(iron,0,1.7,0,L,.8,c.half*2-.5);for(const s of [-1,1]){k.box(oxblood,0,1.95,s*(c.half-.12),L,1.3,.24);k.box(brass,0,2.5,s*(c.half+.02),L,.1,.08);k.box(ivory,0,1.42,s*(c.half+.02),L,.08,.05)
        for(let j=0;j<=14;j++)k.box(0x6a1f22,(j/14-.5)*(L-.3),1.95,s*(c.half+.03),.16,1.28,.1)
        k.box(oxblood,s*(L/2-.12),1.95,0,.24,1.3,c.half*2)
        for(const u of [-11.5,-4,4,11.5])truck(shift(k,s*1.987),u)}
      for(let j=0;j<50;j++)for(let q=0;q<2;q++){const w=L/50;k.box(boards[(j*3+q*2+floor(r()*2))%5],(j+.5)*w-L/2,H-.07,(q-.5)*c.half,w-.025,.14,c.half-.02,0)}
      for(const s of [-1,1])k.box(0x54371f,0,H-.02,s*(c.half-.13),L,.12,.24)
      for(let j=0;j<4;j++)for(const s of [-1,1]){const u=(j-1.5)*7.4;k.cylinder(brass,u,H+.02,s*1.5,.13,.05,1,.13,14);k.cylinder(black,u,H+.05,s*1.5,.07,.02,1,.07,10)}
      turned(k.geometry(),paint,'The wide wagon',m,c.x)
      // Lamps at its corners, low enough to see over.
      const p=kit();for(const u of [-L/2+.5,L/2-.5])for(const s of [-1,1]){const z=s*(c.half-.13);p.cylinder(brass,u,H+.42,z,.05,.8,1,.05,10);p.cylinder(iron,u,H+.86,z,.13,.08,1,.13,10);p.cylinder(0xffecad,u,H+1.03,z,.1,.26,1,.12,12);p.cylinder(cobalt,u,H+1.22,z,.17,.12,1,.03,12)}
      turned(p.geometry(),paint,'Lamps of the wide wagon',m,c.x)
    }
    // Couplings and gangway hoses between two wagons.
    const n=cars[i+1];if(n&&!c.bitten){const k=kit(),a=c.front,b=n.rear,l=a-b;for(const w of [-.3,.3])k.rod(0x4c4145,[0-a,1.0,w],[-b,1.0,w],.05,6);k.box(iron,-(a+b)/2,1.02,0,l+.3,.16,.26)
      if(c.next==='frame'){
        // Here was a wagon this morning. Its frame is left, and the marks of teeth.
        k.box(black,-(a+b)/2,1.2,0,l-.5,.3,2.6);for(const s of [-1,1])k.box(oxblood,-(a+b)/2,1.3,s*1.3,l-.6,.34,.14)
        for(let j=0;j<16;j++)k.box(boards[j%5],-(a-.4-r()*(l-.8)),1.42+.12*r(),(r()-.5)*2.2,.5+.8*r(),.06,.16,(r()-.5)*.9)
        for(let j=0;j<5;j++)suitcase(k,-(a-.7-j*.8),1.42,(r()-.5)*1.6,.6,.2,.4,leathers[(j*3+1)%8],{handle:false})
      }
      turned(k.geometry(),paint,'Coupling',0)}
  })
  const rear=arena.front-1.4,T0=turned(tender(),paint,'Tender of the luggage train',rear-3.75),E=turned(engine(),paint,'Engine of the luggage train',rear-15.1)
  return {crank:drivers(E,paint),chimney:rear-15.1-5.556,tender:T0}
}
// The same small tools, moved to one side: for the wheels of the wide wagon.
function shift(k,w){return {box:(c,x,y,z,...o)=>k.box(c,x,y,z+w,...o),cylinder:(c,x,y,z,...o)=>k.cylinder(c,x,y,z+w,...o),rod:(c,a,b,...o)=>k.rod(c,[a[0],a[1],a[2]+w],[b[0],b[1],b[2]+w],...o)}}
// The enamel of the coach, gone where the teeth were. a, b: the edges, seen from its middle.
function bitten(tex,a,b,long){
  // Local x runs towards the engine: from -a (the rear piece ends) to -b.
  const m=enamelPaint(tex),own=m.onBeforeCompile;m.side=T.DoubleSide
  m.onBeforeCompile=s=>{own(s);s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`{
    float u=body.x*${long.toFixed(4)},w=.34*abs(sin((body.y*1.15+body.z*.9)*2.6))+.12*sin(body.y*9.+body.z*7.);
    if(body.y>1.42&&u>${a>b?(-a).toFixed(3):a.toFixed(3)}+w&&u<${a>b?(-b).toFixed(3):b.toFixed(3)}-w)discard;}
    #include <color_fragment>`)}
  m.customProgramCacheKey=()=>'bitten coach'
  return m
}

// The viaduct, twice in a row, so that one half can always come round to the front.
function viaduct(world){
  const {scene,tex,mobile}=world,length=SPAN*ARCHES,at=[]
  const frame=d=>({x:0,z:-d,yaw:PI/2,p:(u,y,v,l=1)=>[v,y,-d-u,l]}),first=new T.Group()
  bridge(first,{length,frame},tex,mobile,true)
  for(const m of first.children){m.receiveShadow=true;m.castShadow=false;if(m.material.isMeshLambertMaterial)anchored(m.material);at.push(m);const n=m.clone();n.userData.second=true;at.push(n)}
  scene.add(...at)
  // Sleepers and ballast near her.
  const k=kit();for(const v of [-3.974,0]){k.box(0x6a5140,0,-.36,v,.316,.16,3.07);for(const s of [-1,1])k.box(0x4a3029,0,-.26,v+s*1.04,.3,.07,.42)}
  const n=mobile?90:170,ties=new T.InstancedMesh(k.geometry().rotateY(PI/2),anchored(new T.MeshLambertMaterial({vertexColors:true})),n),o=new T.Matrix4()
  for(let i=0;i<n;i++)ties.setMatrixAt(i,o.makeTranslation(0,0,(i-n/2)*.9));ties.name='Sleepers';ties.frustumCulled=false;ties.position.y=RAIL;ties.receiveShadow=true;scene.add(ties)
  return s=>{
    const a=s%length+10*SPAN;for(const m of at)m.position.z=a-(m.userData.second?length:0)
    ties.position.z=(s%.9)-6
  }
}

// Chalk: stacks in the sea, and the long white wall of the coast on the right.
function cliffs(world){
  const {scene,tex,mobile}=world,stone=anchored(chalk(tex)),N=mobile?20:34,M=mobile?13:24,all=[],r=random(77)
  const profile=[[0,1.32],[.06,1.2],[.1,.98],[.17,.93],[.3,1],[.42,.93],[.55,.95],[.7,.86],[.82,.84],[.91,.74],[.965,.5],[1,0]]
  const width=t=>{let i=1;while(i<profile.length-1&&profile[i][0]<t)i++;const [a,b]=profile[i-1],[c,d]=profile[i];return mix(b,d,(t-a)/(c-a))}
  function shape(list){
    const pos=[],idx=[]
    for(const [x,z,R,h,seed,long=1,turn=0] of list){
      const base=pos.length/3
      for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
        const v=j/M,a=-i/N*tau,ca=cos(a),sa=sin(a),t=v<.8?v*1.02:mix(.816,1,(v-.8)/.2)
        const f=1+.5*(noise(ca*1.7+seed,sa*1.7+t*1.1)-.5)+.26*(noise(ca*5+seed,sa*5+t*3)-.5)+.16*(noise(t*h*.55+seed,ca+3)-.5)
        const w=R*width(t)*f,p=w*ca*long,q=w*sa,y=-3+(h+3)*t+(t>.85?1.6*(noise(ca*2+seed,sa*2)-.5):0)
        pos.push(x+p*cos(turn)-q*sin(turn)+h*.05*t*sin(seed),y,z+p*sin(turn)+q*cos(turn))
        if(i&&j){const k=base+i*(M+1)+j;idx.push(k-M-2,k-1,k,k-M-2,k,k-M-1)}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();g.setAttribute('hollow',new T.BufferAttribute(new Float32Array(pos.length/3),1));return g
  }
  const give=(list,at,name)=>{const m=new T.Mesh(shape(list),stone);m.name=name;m.userData.at=at;m.frustumCulled=true;scene.add(m);all.push(m)}
  // Stacks on both sides. None stands where the lens may go.
  const near=mobile?9:15
  for(let i=0;i<near;i++){
    const side=i%3===1?1:-1,x=side*(34+r()*110+(i%4===0?60:0)),R=4+r()*9,h=12+r()*26,seed=i*3.7
    give([[0,0,R,h,seed,1+.5*r(),r()*3],[R*2.1,6*r(),R*.4,h*.4,seed+5,1.3],[-R*1.5,-8*r(),R*.55,h*.62,seed+9,1.1,1]],[x,i*LOOP/near+20*r()],'Chalk stacks')
  }
  // The coast: buttresses shoulder to shoulder, with bays between them.
  const walls=mobile?4:6
  for(let i=0;i<walls;i++){
    const list=[];for(let j=0;j<7;j++)list.push([60*noise(i*3+j*.7,2)-20,(j-3)*46+14*(r()-.5),30+14*r(),46+34*noise(i*2.3+j*.5,8),i*11+j*2.9,1.15,.3*j])
    give(list,[210+70*(i%3),i*LOOP/walls],'White coast')
  }
  return s=>{for(const m of all){const [x,p]=m.userData.at,z=-(((p-s)%LOOP+LOOP+500)%LOOP-500);m.position.set(x,0,z)}}
}
const LOOP=1900

// The sea of the land outside, drawn past: the same colours and waves, foam around every pier,
// and the bridge with its red train in the water, both worked out and not drawn a second time.
function ocean(world){
  const {scene,clock,tex,mobile}=world,pool=optics(world,0,[0,0,1,1],4,4,null),gone={value:0}
  const m=new T.ShaderMaterial({uniforms:{...pool.uniforms,time:clock,tex:{value:tex},gone},
    vertexShader:`varying vec3 surface;uniform float time,gone;void main(){surface=position;vec2 q=vec2(position.x,position.z-gone);
      surface.y=.03*sin(dot(q,vec2(-.095,.17))-time*.98)+.014*sin(q.y*.244+time*1.1);gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);}`,
    fragmentShader:`uniform float time,gone;uniform sampler2D tex;varying vec3 surface;
      ${waterCode}
      float n(vec2 p){return texture2D(tex,p).r;}
      // Stone or air, where a ray from the water meets the side of the bridge. The train stands on it.
      vec4 stone(vec3 o,vec3 d,float blur){
        float side=o.x>0.?2.9:-6.8,k=(side-o.x)/(abs(d.x)<.0001?.0001:d.x);if(k<0.)return vec4(0.);
        vec3 h=o+d*k;float u=abs(fract((h.z-gone)/${SPAN}+.5)-.5)*${SPAN};
        float arch=${(SPAN/2).toFixed(1)}-u,top=6.2+8.41*sqrt(max(0.,1.-arch*arch/82.)),open=smoothstep(1.7-blur,1.8+blur,u)*(1.-smoothstep(top-.2-blur,top+.2+blur,h.y));
        float wall=(1.-open)*(1.-smoothstep(17.7-blur,17.9+blur,h.y));
        float car=step(18.3,h.y)*(1.-smoothstep(22.6,22.9+blur,h.y))*smoothstep(-94.,-92.,h.z)*(1.-smoothstep(83.,85.,h.z));
        vec3 c=mix(vec3(.60,.52,.40)*(.7+.3*smoothstep(2.,15.,h.y)),mix(vec3(.62,.10,.07),vec3(.10,.17,.30),smoothstep(20.3,20.7,h.y)*(1.-smoothstep(21.9,22.2,h.y))),car*(1.-wall));
        return vec4(c,max(wall,car));
      }
      void main(){
        vec2 p=vec2(surface.x,surface.z-gone);vec3 v=normalize(cameraPosition-surface);float depth=length(cameraPosition-surface);
        // How far to the next pier.
        vec2 q=vec2(abs(surface.x+1.97)-5.9,abs(fract(p.y/${SPAN}+.5)-.5)*${SPAN}-2.4),e=max(q,0.);float bank=length(e)+min(max(q.x,q.y),0.);
        vec4 wave=waveField(p*vec2(.48,.73),time*.84);float front=cos(dot(p,vec2(-.095,.17))-time*.98);
        vec2 slope=wave.xy*vec2(.371,.456)+vec2(.011,-.02)*front;vec3 N=normalize(vec3(slope.x,1.,slope.y)),ref=reflect(-v,N);
        vec3 through_=refract(-v,N,.751);vec2 bottom=p+through_.xz*6.+wave.xy*.93;
        float reef=.64*n(bottom*.00158)+.27*n(bottom*.0056)+.09*n(bottom*.067),shallow=max(smoothstep(.47,.62,reef),(1.-smoothstep(.2,13.,bank))*.72),shelf=clamp(.23+1.31*(reef-.32),0.,1.);
        vec3 lagoon=mix(vec3(.009,.303,.457),vec3(.022,.765,.617),shelf),col=mix(vec3(.004,.106,.363),lagoon,shallow);
        col=mix(col,vec3(.012,.291,.302),smoothstep(.60,.70,reef)*shallow*.77);
        col+=vec3(.107,.277,.224)*texture2D(waves,bottom*.024+wave.xy*.063+vec2(time*.004,-time*.006)).a*shallow*(.28+.72*shelf);
        col+=vec3(.023,.119,.157)*(wave.z-.36);
        float f=fresnelWater(v,N);vec3 sky=mix(vec3(.528,.786,.986),vec3(.032,.293,.784),smoothstep(.06,.541,ref.y));col=mix(col,sky,.058+.692*f);
        vec4 there=stone(surface,ref,.5);col=mix(col,there.rgb*vec3(.743,.91,.982),(.28+.55*f)*there.a*(1.-smoothstep(200.,520.,depth)));
        vec3 sun=normalize(vec3(-.22,.32,-1.));col+=glimmer(ref,sun,wave.z,.92);
        // The shadow of the bridge and of the train.
        col*=1.-.46*stone(vec3(surface.x+.8*slope.x,0.,surface.z),normalize(vec3(-58.,155.,-131.)),.25).a*(1.-smoothstep(170.,550.,depth));
        float grit=n(p*.042),foam=foamCover(max(0.,bank),wave,grit,1.93,time),crest=smoothstep(.58,.798,wave.z+.23*(grit-.48))*smoothstep(.37,.76,wave.w+.38*grit);
        col=mix(col,vec3(.809,.978,1.),max(foam*.883,crest*.684));col=mix(col,vec3(.38,.746,.984),smoothstep(418.,1100.,depth));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`})
  const sea=new T.Mesh(surfaceGrid(3450,mobile?70:110,.048),m);sea.name='Sea past the train';sea.frustumCulled=false;scene.add(sea)
  return s=>{gone.value=s;pool.quality()}
}

// Iron gantries over the track: a red and white beam as low as her chest, when she stands on a
// roof. Ropes hang in front of it, as real railways do it, to warn whoever is up there.
export const beam={y:RAIL+5.95,tall:.5,ropes:7}
function gantries(world,most){
  const k=kit(),y=beam.y-RAIL
  for(const w of [3.3,-7.35]){k.box(iron,0,3.2,w,.34,y*1.12,.34);k.box(steel,0,.05,w,.7,.5,.7);k.box(brass,0,y+.95,w,.5,.12,.5);k.cylinder(0xffecad,0,y+1.2,w,.13,.3,1,.16,12);k.cylinder(cobalt,0,y+1.42,w,.22,.14,1,.03,12)}
  for(let j=0;j<18;j++)k.box(j%2?ivory:scarlet,0,y+beam.tall/2,3.0-j*.6,.3,beam.tall,.6)
  k.box(iron,0,y+beam.tall+.09,-2.03,.42,.12,10.7);k.box(iron,0,y+.02,-2.03,.36,.05,10.7)
  for(let j=0;j<8;j++)k.rod(steel,[0,y+beam.tall+.1,3-j*1.33],[0,y+1.05,3-j*1.33-.66],.04,5);k.box(iron,0,y+1.08,-2.03,.2,.1,10.7)
  // The ropes on their own thin frame, further along.
  for(const w of [3.3,-7.35])k.box(0x4d3b2e,-beam.ropes,3.6,w,.16,y+1.6,.16)
  k.box(0x4d3b2e,-beam.ropes,y+1.7,-2.03,.12,.12,10.7);for(let j=0;j<23;j++)k.box(j%3?0xd8c49a:scarlet,-beam.ropes,y+.98,2.8-j*.42,.035,1.4,.035)
  const g=k.geometry(),m=enamelPaint(world.tex),all=Array.from({length:most},()=>{const o=batch(world.scene,g,m,'Low gantry');o.rotation.y=PI/2;o.position.y=RAIL;o.visible=false;return o})
  return all
}

export function trainRoom(world){
  const {scene,tex,mobile,clock}=world,paint=enamelPaint(tex)
  heavens(world,true);const cloudsAt=clouds(world,true),{crank,chimney}=wagons(world,paint),lineAt=viaduct(world),cliffsAt=cliffs(world),seaAt=ocean(world),bars=gantries(world,4)
  const plume=steam(scene,tex,null,e=>({x:e*4.4,z:chimney+e*SPEED})),ray=seabird(scene)
  Object.assign(trainPose,{x:0,y:RAIL,z:-30,yaw:PI/2});const birds=gulls(world)
  // travel: metres gone. bars: where the low gantries are, in the same metres (story/rail/chase.js).
  const rail=world.train={travel:0,speed:SPEED,bars:[],z:p=>rail.travel-p}
  let last=null
  return (time,camera)=>{
    if(last===null)last=time
    rail.travel+=max(0,min(.2,time-last))*rail.speed;last=time
    const s=rail.travel;lineAt(s);cliffsAt(s);seaAt(s);cloudsAt(time);plume(time);crank(s);birds?.()
    bars.forEach((o,i)=>{const p=rail.bars[i];o.visible=p!==undefined;if(o.visible)o.position.z=s-p})
    // A young tidewing keeps pace, like a dog beside a bicycle.
    const w=ray(time);w.scale.setScalar(9);w.position.set(17+5*sin(time*.31),21.5+2.2*sin(time*.53),-26+22*sin(time*.17));w.rotation.set(.1*cos(time*.53),-.1*cos(time*.31),-.12+.2*sin(time*.31),'YXZ')
  }
}
