import * as T from 'three'
import {workshop,lightMap,ornament} from '../scenery/relics.js'
import {leafBeds} from './village-leaves.js'
import {morning,pools,grove,boulders,petalGLSL} from './spring-air.js'

const {PI,sin,cos,abs,hypot}=Math,tau=2*PI
const dark=0x44212d,wood=0x8c422e,red=0xcd3225,ochre=0xa83e25,gold=0xffc765,brass=0xd79042,
  paper=0xffdfa1,cream=0xfff0cc,navy=0x233448,slate=0x35556a,jade=0x357679,pink=0xff769c
const sides=[-1,1]
function make(parent,mats,cast=true){
  const k=workshop(parent,mats,cast)
  k.b=(c,x,y,z,w,h,d,...a)=>k.box('solid',c,w,h,d,x,y,z,...a)
  k.l=(c,x,y,z,w,h,d,...a)=>k.box('light',c,w,h,d,x,y,z,...a)
  k.c=(c,x,y,z,r,h,t=r,n=10,...a)=>k.add('solid',c,new T.CylinderGeometry(t,r,h,n),x,y,z,...a)
  k.o=(c,x,y,z,w,h,d,n=0,...a)=>k.add('solid',c,new T.IcosahedronGeometry(1,n).scale(w,h,d),x,y,z,...a)
  k.r=(c,p,v,r,t=r,n=6)=>k.rod('solid',c,p,v,r,t,n)
  return k
}

// Each lantern shares the same turned profile. Local coordinates keep the
// cane ribs and block-printed cherry blossom crest aligned at every size.
function paperLanterns(scene,lamps,clock,tex){
  const profile=[[.238,-.508],[.316,-.434],[.378,-.314],[.396,-.168],[.402,0],[.396,.168],[.378,.314],[.316,.434],[.238,.508]]
  const shell=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),16)
  const mat=new T.MeshBasicMaterial()
  mat.onBeforeCompile=s=>{
    s.uniforms.ricePaper={value:tex}
    s.uniforms.lampTime=clock
    s.vertexShader='varying vec3 shellPoint;varying float glowPhase,frontLight;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      shellPoint=position;
      glowPhase=instanceMatrix[3].x*.867+instanceMatrix[3].z*1.81;
      vec3 toEye=normalize(cameraPosition-instanceMatrix[3].xyz);
      frontLight=dot(normal,toEye);`)
    s.fragmentShader='varying vec3 shellPoint;varying float glowPhase,frontLight;uniform sampler2D ricePaper;uniform float lampTime;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float h=shellPoint.y,angle=atan(shellPoint.x,shellPoint.z);
      float around=fract(angle*.63661977+.5)-.5;
      vec2 paperUV=vec2(angle*.15915494,h);
      float fine=texture2D(ricePaper,paperUV*vec2(1.,.653)).g;
      float pulp=texture2D(ricePaper,paperUV*vec2(2.,.34)).r;
      float edge=smoothstep(.26,.52,abs(h));
      float flicker=.982+.044*sin(lampTime*3.36+glowPhase)+.019*sin(lampTime*6.2-2.*glowPhase);
      float bulb=smoothstep(.0,.982,frontLight)*exp(-6.21*h*h)*flicker;
      vec3 dyed=diffuseColor.rgb*vec3(.889,.493,.312);
      vec3 lit=mix(dyed,vec3(1.656,.559,.131)+diffuseColor.rgb*.334,bulb);
      lit*=mix(.526,1.,smoothstep(.0,.47,frontLight))*(1.-.626*edge);
      lit*=.761+.272*pulp+.191*fine;

      // Filter the ribs and ink independently so they don't shimmer when
      // the distant facade fits inside a few dozen screen pixels.
      float px=max(fwidth(h),.00021);
      float row=fract(h*20.+.51+.014*(pulp-.5));
      float ring=1.-smoothstep(.018,.103,min(row,1.-row));
      float seam=smoothstep(.477,.499,abs(around));
      float binding=1.-smoothstep(.005,.016,abs(abs(h)-.398));
      lit*=1.-(.412*ring+.254*seam)*(1.-smoothstep(.014,.048,px))-.412*binding*(1.-smoothstep(.021,.068,px));
      lit+=vec3(.164,.046,.012)*smoothstep(.12,.19,row)*(1.-smoothstep(.19,.33,row))*(1.-smoothstep(.012,.041,px));
      vec2 q=vec2(around*.611,h);
      float d=length(q),w=max(.003,.62*px);
      float petal=.105+.026*cos(5.*atan(q.x,q.y+.000001));
      float flower=(1.-smoothstep(petal-w,petal+w,d))*smoothstep(.022-w,.024+w,d);
      float rim=1.-smoothstep(.006,.006+w,abs(d-.164));
      float ink=max(flower,rim)*(1.-smoothstep(.025,.071,px));
      diffuseColor.rgb=mix(lit,vec3(.181,.012,.013)+lit*.084,ink*.94);`)
  }
  const lanterns=new T.InstancedMesh(shell,mat,lamps.length),m=new T.Matrix4()
  lamps.forEach(([x,y,z,a,shade],i)=>{
    lanterns.setMatrixAt(i,m.makeScale(a,a,a).setPosition(x,y,z))
    lanterns.setColorAt(i,new T.Color(shade))
  })
  lanterns.name='Hanamori • paper lanterns'
  scene.add(lanterns)
}
// Bumps the shading normal by a painted height in metres.
const relief=`
  {vec3 bX=dFdx(-vViewPosition),bY=dFdy(-vViewPosition),b1=cross(bY,normal),b2=cross(normal,bX);float bD=dot(bX,b1);
  vec3 bN=abs(bD)*normal-sign(bD)*(dFdx(raised)*b1+dFdy(raised)*b2);if(dot(bN,bN)>0.)normal=normalize(bN);}`
function crafted(tex,name,body,bump=.5){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});m.userData.bump=bump
  m.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex}
    s.vertexShader='attribute vec3 craft;varying vec3 vCraft,vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCraft=craft;vP=position;')
    s.fragmentShader='varying vec3 vCraft,vP;uniform sampler2D grain;\n'+petalGLSL+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\nfloat raised=0.;{'+body+'}')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>'+relief)
  }
  m.customProgramCacheKey=()=>'hanamori-'+name
  return m
}
// Ibushi clay tiles: round covers over shallow pans, laid in lapped courses.
const tileCraft=`
  if(vCraft.z<.5){
    if(gl_FrontFacing){
      float u=vCraft.x/.62,x=abs(fract(u)-.5)*2.,row=vCraft.y/.47,s=fract(row),cover=1.-smoothstep(.43,.46,x);
      float aa=1.-smoothstep(.16,.55,fwidth(u)),ab=1.-smoothstep(.16,.6,fwidth(row));
      float id=cellHash(vec2(floor(u)*2.+cover,floor(row))+23.);
      float broad=texture2D(grain,vP.xz*.027).r,fine=texture2D(grain,vP.xz*.31).r;
      vec3 c=mix(vec3(.06,.095,.155),vec3(.155,.215,.3),id*.75*aa+(1.-aa)*.37+broad*.3);
      c*=.72+.5*fine;
      float moss=smoothstep(.5,.66,broad*.7+fine*.36)*(1.-cover*.6)*(1.-smoothstep(1.,6.5,vCraft.y));
      c=mix(c,vec3(.17,.215,.075)*(.6+fine),moss*.72);
      c*=1.-.62*aa*(1.-smoothstep(.0,.15,abs(x-.5)));
      c*=1.-.55*ab*(1.-smoothstep(.0,.13,s));
      c+=vec3(.05,.065,.085)*ab*smoothstep(.13,.2,s)*(1.-smoothstep(.2,.42,s))*cover;
      float drop=fallen(vCraft.xy*5.2,.5*smoothstep(.45,.72,broad)+.05)*(1.-cover*.75);
      c=mix(c,mix(vec3(.93,.55,.68),vec3(1.,.82,.87),fine),drop*.9);
      raised=(cover*sqrt(max(0.,1.-x*x*4.7))*.1+(1.-s)*.04)*aa;
      diffuseColor.rgb=c;
    }else{
      float board=fract(vCraft.y/.3),aa=1.-smoothstep(.1,.5,fwidth(vCraft.y/.3));
      diffuseColor.rgb=vec3(.3,.12,.07)*(.6+.7*texture2D(grain,vec2(vCraft.x*.06,vCraft.y*.9)).r)*(1.-.5*aa*(1.-smoothstep(.02,.1,min(board,1.-board))));
    }
  }else diffuseColor.rgb*=.7+.5*texture2D(grain,vP.xz*.4+vP.y*.3).r;`
// Moss lawn, fallen blossom and a flagstone walk still wet from the steam.
// craft holds metres to the path, petal cover, and closeness to hot water.
const lawnCraft=`
  vec2 q=vP.xz;float far=length(vP-cameraPosition);
  float broad=texture2D(grain,q*.017).r,mid=texture2D(grain,q*.093).r,fine=texture2D(grain,q*.71).r;
  vec3 turf=mix(vec3(.115,.19,.045),vec3(.34,.42,.115),mid*.75+broad*.5-.12);
  turf=mix(turf,vec3(.42,.38,.16),smoothstep(.55,.72,broad)*.45);
  float blade=texture2D(grain,q*vec2(3.1,1.7)).g*.5+texture2D(grain,q*vec2(1.3,2.9)).b*.5;
  turf*=.66+.36*fine+.42*mix(.5,blade,1.-smoothstep(9.,30.,far));
  float ragged=vCraft.x+(mid-.5)*1.1+(fine-.5)*.35,walk=1.-smoothstep(2.12,2.42,ragged);
  float wet=clamp(vCraft.z+smoothstep(.53,.66,mid*.6+broad*.42),0.,1.);
  if(walk>.001){
    // Irregular flags. The gap to the second nearest seed draws the joints.
    vec2 p=q*vec2(.92,1.08),g=floor(p),f=fract(p),which=vec2(0.);float a=9.,b=9.;
    for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
      vec2 o=vec2(float(i),float(j)),e=o+vec2(cellHash(g+o),cellHash(g+o+31.7))*.72+.14-f;float d=dot(e,e);
      if(d<a){b=a;a=d;which=g+o;}else if(d<b)b=d;
    }
    float joint=sqrt(b)-sqrt(a),id=cellHash(which+3.),px=fwidth(p.x)+fwidth(p.y);
    float slab=smoothstep(.05,.13+px,joint);
    vec3 flag=mix(vec3(.34,.315,.31),vec3(.62,.57,.52),id*.7+fine*.35)*(.66+.6*texture2D(grain,q*.37+id).r);
    flag=mix(flag,vec3(.42,.44,.33),smoothstep(.6,.72,mid+.1*id)*.4);
    flag*=mix(1.,.56,wet);
    raised=slab*.03*(1.-smoothstep(14.,40.,far));
    turf=mix(turf,mix(vec3(.12,.15,.055)*(.6+fine),flag,slab),walk);
  }
  float cover=vCraft.y*(.35+1.1*smoothstep(.36,.66,mid))*(1.-walk*.55)+.05;
  float drop=max(fallen(q*5.1,cover),fallen(q.yx*6.7+3.3,cover*.85));
  turf=mix(turf,mix(vec3(.93,.52,.66),vec3(1.,.84,.88),cellHash(floor(q*5.1)))*(.86+.2*fine),drop*.93);
  diffuseColor.rgb=turf*mix(.5,1.,smoothstep(2.9,3.34,vP.y));`

// Paper screens with a room behind them. A lamp, a guest or a branch stands at
// its own depth, so it slides behind the lattice as you walk by.
function screens(parent,tex,clock){
  const p=[],n=[],cell=[],seed=[],idx=[]
  const m=new T.MeshBasicMaterial({side:T.DoubleSide})
  m.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex};s.uniforms.lampTime=clock
    s.vertexShader='attribute vec4 cell;attribute float seed;varying vec4 vCell;varying float vSeed;varying vec3 vP,vN;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vCell=cell;vSeed=seed;vP=(modelMatrix*vec4(position,1.)).xyz;vN=mat3(modelMatrix)*normal;`)
    s.fragmentShader='varying vec4 vCell;varying float vSeed;varying vec3 vP,vN;uniform sampler2D grain;uniform float lampTime;\n'+petalGLSL+`
      float barAt(float x,float w,float px){return 1.-smoothstep(w-px,w+px,abs(x));}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vCell.xy,h=vCell.zw*.5;vec3 ray=normalize(vP-cameraPosition),along=vec3(vN.z,0.,-vN.x);
      float into=abs(dot(ray,vN)),px=max(fwidth(p.x),fwidth(p.y))*.8+.001,k=abs(vSeed),far=smoothstep(.02,.09,px);
      vec2 slide=clamp(vec2(dot(ray,along),ray.y)/max(.3,into),-2.2,2.2);
      float r0=cellHash(vec2(k,1.7)),r1=cellHash(vec2(k,4.1)),r2=cellHash(vec2(k,8.3));
      vec3 c;
      if(vSeed<0.){
        // Carved transom over each bay.
        float a=abs(fract((p.x+p.y)/.36)-.5)*.36,b=abs(fract((p.x-p.y)/.36)-.5)*.36,e=abs(fract(p.x/.36)-.5)*.36;
        float bars=max(barAt(a,.024,px),max(barAt(b,.024,px),barAt(e,.017,px)));bars=mix(bars,.5,far);
        bars=max(bars,step(h.y-.07,abs(p.y)));
        vec3 behind=mix(vec3(.3,.1,.04),vec3(1.05,.5,.17),smoothstep(h.y,-h.y,p.y+slide.y*.3))*(.75+.3*r0);
        c=mix(behind,vec3(.27,.105,.055)*(.7+.6*texture2D(grain,p*vec2(.4,1.7)+r0).r),bars);
      }else{
        float fibre=texture2D(grain,p*vec2(.31,.9)+r0).r,pulp=texture2D(grain,p*1.3+r1).r,lampOn=step(.2,r2);
        vec2 lamp=vec2((r0-.5)*vCell.z*.62,-h.y*.25+r1*h.y*.6),d=p+slide*.95-lamp;
        float breathe=1.+.03*sin(lampTime*1.7+k*9.)+.018*sin(lampTime*5.3+k*4.);
        float glow=exp(-dot(d,d)*1.5)*breathe,wide=exp(-dot(d,d)*.27);
        vec3 paper=vec3(.62,.53,.52)*(.8+.3*fibre)*mix(1.,.62,smoothstep(-h.y,h.y,p.y));
        vec3 warm=mix(vec3(.4,.095,.022),vec3(.86,.31,.062),wide)+vec3(.62,.42,.17)*glow;
        c=mix(paper*.86+vec3(.1,.045,.01),paper*.075+warm*(.74+.42*fibre),lampOn);
        // Someone is home.
        vec2 g=p+slide*.42-vec2((r1-.5)*vCell.z*.5,-h.y);float soft=.055+px,shape=0.;
        if(r0<.2){
          float jar=length((g-vec2(0.,.34))*vec2(1.25,1.))-.27,neck=max(abs(g.x)-.07,abs(g.y-.66)-.14);
          float stem=max(abs(g.x-.16*sin(g.y*2.4-1.4))-.018,abs(g.y-1.25)-.55);
          float tuft=min(length(g-vec2(.17,1.72)),min(length(g-vec2(-.2,1.45)),length(g-vec2(.36,1.32))))-.13-.07*pulp;
          shape=1.-smoothstep(-soft,soft,min(min(jar,neck),min(stem,tuft)));
        }else if(r0<.36){
          float head=length((g-vec2(.02,1.18))*vec2(1.12,1.))-.15,bun=length(g-vec2(-.1,1.35))-.075;
          float robe=max(abs(g.x)-.21-.24*smoothstep(1.05,.1,g.y),abs(g.y-.48)-.52);
          shape=1.-smoothstep(-soft,soft,min(min(head,bun),robe));
        }else if(r0<.5)shape=(1.-smoothstep(1.3,1.36+soft,g.y+.12*abs(fract(g.x*1.3)-.5)))*.62;
        c*=1.-.56*shape*mix(.35,1.,lampOn);
        // The fine lattice, and its own shadow on the paper behind it.
        vec2 grid=vec2(.236,.31),w=abs(fract(p/grid)-.5)*grid,v=abs(fract((p+slide*.045)/grid)-.5)*grid;
        float bars=max(barAt(w.x,.0105,px),barAt(w.y,.0105,px)),thrown=max(barAt(v.x,.02,.018),barAt(v.y,.02,.018));
        c*=1.-.24*thrown*(1.-far);c=mix(c,vec3(.2,.075,.04)*(1.+.5*pulp),bars*(1.-far*.8));
        c*=1.-.1*far;
        // A blossom of new paper covers an old tear.
        vec2 o=p-vec2((r2-.5)*vCell.z*.6,h.y*(r0-.6));float star=length(o)-.075-.018*cos(5.*atan(o.x,o.y));
        c*=1.+.2*step(.62,r1)*(1.-smoothstep(-px,px,star));
        c*=mix(.62,1.,smoothstep(-h.y,-h.y+.34,p.y))*mix(.58,1.,smoothstep(h.y,h.y-.42,p.y))*mix(.7,1.,smoothstep(h.x,h.x-.16,abs(p.x)));
      }
      diffuseColor.rgb=c;`)
  }
  let count=0
  return {
    add(x,y,z,a,w,h,transom=false){
      const nx=sin(a),nz=cos(a),k=p.length/3
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        p.push(x+nz*u*w/2,y+v*h/2,z-nx*u*w/2);n.push(nx,0,nz);cell.push(u*w/2,v*h/2,w,h);seed.push((1.3+count*1.618)*(transom?-1:1))
      }
      count++;idx.push(k,k+1,k+2,k,k+2,k+3)
    },
    finish(){
      const g=new T.BufferGeometry()
      for(const [name,a,q] of [['position',p,3],['normal',n,3],['cell',cell,4],['seed',seed,1]])g.setAttribute(name,new T.Float32BufferAttribute(a,q))
      g.setIndex(idx);const mesh=new T.Mesh(g,m);mesh.name='Hanamori • paper screens';parent.add(mesh)
    }
  }
}

export function build(world){
  const {scene,trail,ground,tex,block,clock,mobile}=world
  let seed=4721
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const pick=arr=>arr[Math.floor(rnd()*arr.length)]
  // Steam lies low here. Let the far garden and the ranges keep their colour.
  if(scene.fog)scene.fog.density=.0044
  morning(world,rnd)
  const mats={solid:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),light:new T.MeshBasicMaterial({vertexColors:true})}
  mats.solid.userData.bump=.3
  mats.solid.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex}
    s.uniforms.petaltime=clock
    s.vertexShader='varying vec3 place,dirV;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      place=(modelMatrix*vec4(position,1.)).xyz;dirV=mat3(modelMatrix)*normal;`)
    s.fragmentShader='varying vec3 place,dirV;uniform sampler2D grain;uniform float petaltime;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 wood=abs(dirV.y)>.63?place.xz:(abs(dirV.z)>.71?place.xy:place.zy);
      vec2 scale=diffuseColor.r>diffuseColor.b*1.18?vec2(.056,.77):vec2(.206);
      float grainA=texture2D(grain,wood*scale).r;
      float grainB=texture2D(grain,wood*.064).r;
      // Vermilion lacquer is smooth and catches the sky. Hands and weather
      // wear it through to the dark undercoat, then to bare cedar.
      float lacquer=smoothstep(9.,14.,diffuseColor.r/max(diffuseColor.g,.001))*step(.2,diffuseColor.r)*smoothstep(8.,14.,diffuseColor.r/max(diffuseColor.b,.001));
      diffuseColor.rgb*=mix(.684+.38*grainA+.26*grainB,.8+.3*grainB,lacquer);
      if(lacquer>.01){
        vec3 toEye=normalize(cameraPosition-place);float close=1.-smoothstep(12.,40.,distance(cameraPosition,place));
        float chip=texture2D(grain,wood*vec2(.41,.17)).r*.62+texture2D(grain,wood*1.7).r*.42;
        float under=smoothstep(.635,.655,chip)*close*lacquer,bare=smoothstep(.67,.69,chip)*close*lacquer;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.022,.02),under*.85);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.2,.12)*(.6+.8*grainA),bare);
        float graze=pow(1.-abs(dot(normalize(dirV),toEye)),4.);
        diffuseColor.rgb+=vec3(.3,.2,.24)*graze*lacquer*(1.-under);
      }
      diffuseColor.rgb*=.5+.5*smoothstep(2.86,3.68,place.y);
      bool longSpan=abs(place.x)<3.812&&place.z>=43.98&&place.z<82.13;
      bool shortSpan=abs(place.z-34.)<2.55&&abs(place.x)>8.&&abs(place.x)<26.;
      if(longSpan||shortSpan){
        float across=longSpan?place.x:place.z-34.;
        float along=longSpan?place.z-63.:abs(place.x)-17.;
        float deck=longSpan?6.54-3.14*along*along/361.:5.03-1.63*along*along/81.;
        float plank=(along+(longSpan?19.:9.))*(longSpan?90./38.:44./18.);
        if(abs(place.y-deck)<.152&&abs(dirV.y)>.745){
          float id=floor(plank),v=fract(plank);
          float offset=sin(id*59.61)*2.37;
          vec2 knot=vec2((across-offset)*2.43,(v-.45)*2.11);
          float radial=length(knot);
          float curl=exp(-1.93*radial*radial);
          vec2 grainUV=vec2(across*.057+offset,(plank+curl*knot.y*.41)*.312);
          float early=texture2D(grain,grainUV).r;
          float late=texture2D(grain,grainUV*vec2(.64,1.83)).r;
          float line=cos(v*38.+4.*early+12.*late+5.*curl);
          float close=1.-smoothstep(.063,.21,fwidth(plank));
          float bevel=1.-smoothstep(.004,.066,min(v,1.-v));
          diffuseColor.rgb*=.64+.38*early+.39*late+(.081*line-.52*curl-.37*bevel)*close;
          diffuseColor.rgb*=.746+.254*(1.-smoothstep(longSpan?2.67:1.57,longSpan?3.56:2.28,abs(across)));
          // A moving lace of cherry shade across the polished deck. Blend
          // the broad cloud and individual leaves in one sun projection.
          vec2 under=place.xz-place.y*vec2(1.032,.71);
          vec2 breeze=vec2(sin(petaltime+under.y*.67),cos(.64*petaltime+under.x));
          float cover=texture2D(grain,under*.039+.002*breeze).r;
          float twig=texture2D(grain,under*.234+.018*breeze).r;
          float leaf=smoothstep(.473,.611,cover*.58+twig*.42);
          diffuseColor.rgb*=mix(vec3(1.095,1.076,1.063),vec3(.738,.782,.891),leaf);
          // A narrow gilt line inset alongside the edge fasteners.
          float seam=abs(abs(across)-(longSpan?2.791:1.544));
          float inlay=(1.-smoothstep(.013,.024+fwidth(across),seam))*close;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.514,.105)*(.79+.438*early),inlay);
        }
        float spacing=longSpan?9.5:9.;
        vec3 lampGap=vec3(abs(across)-(longSpan?3.47:2.2),place.y-deck-2.028,mod(along+spacing*.5,spacing)-spacing*.5);
        float bounce=1./(1.+dot(lampGap,lampGap));
        diffuseColor.rgb+=vec3(1.12,.291,.048)*(bounce*bounce);
      }
    `)
  }
  // Let the lamps show through the fibre of the paper walls. The five
  // floors share a warm core, with an amber band beneath every eave.
  mats.light.onBeforeCompile=s=>{
    s.uniforms.paperMap={value:tex}
    s.uniforms.lanternTime=clock
    s.vertexShader='varying vec3 shoji;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      shoji=(modelMatrix*vec4(position,1.)).xyz;
    `)
    s.fragmentShader='varying vec3 shoji;uniform sampler2D paperMap;uniform float lanternTime;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float y=shoji.y;
      float floorY=y>23.59?24.59:y>18.87?19.87:y>14.?15.:y>8.96?9.96:4.4;
      float span=floorY>24.?1.99:floorY>19.?2.58:floorY>14.?2.73:floorY>9.?2.9:3.42;
      float h=(y-floorY)/span;
      vec2 q=vec2(shoji.x+shoji.z,shoji.y);
      float paperNoise=texture2D(paperMap,q*.381).r;
      float variation=.034*sin(.86*lanternTime+q.x)+.018*sin(2.93*lanternTime+q.y);
      float warm=smoothstep(.034,.73,h);
      float cap=1.-smoothstep(.79,1.,h);
      diffuseColor.rgb*=mix(vec3(.868,.481,.424),vec3(1.213,1.068,.98),(.217+.783*warm)*cap)
        *(.883+.268*paperNoise+variation);
    `)
  }
  function group(x,y,z,yaw=0){
    const root=new T.Group();root.position.set(x,y,z);root.rotation.y=yaw;scene.add(root);return root
  }
  const k=make(scene,mats),{b,l,c,o,r}=k,steam=[],glows=[],lanterns=[],beds=leafBeds(world,rnd,false)
  const glass=screens(scene,tex,clock),tile={p:[],c:[],k:[],i:[]},stones=boulders(world)
  function lamp(x,y,z,size=1,shade=0xff6935){
    const a=size
    lanterns.push([x,y,z,a,shade])
    for(const s of sides){
      c(dark,x,y+s*.543*a,z,.265*a,.11*a,.265*a,14)
      c(brass,x,y+s*.46*a,z,.313*a,.027*a,.313*a,14)
    }
    c(gold,x,y-.674*a,z,.049*a,.24*a,.029*a)
    glows.push([x,y,z])
  }
  // The roof rises both towards its ridge and towards the upturned corners.
  // Tile courses are drawn in the surface, the round eave ends are real.
  const shade=new T.Color()
  function sheet(n,m,point,color,craft){
    const start=tile.p.length/3;shade.set(color)
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      tile.p.push(...point(i/n,j/m));tile.c.push(shade.r,shade.g,shade.b);tile.k.push(...craft(i/n,j/m))
      if(i&&j){const q=start+i*(m+1)+j;tile.i.push(q-m-2,q-1,q,q-m-2,q,q-m-1)}
    }
  }
  function roof(x,y,z,w,d,h){
    const ridge=Math.max(.2,w-d),tip=Math.min(1.16,w*.101)
    for(const side of sides)for(let axis=0;axis<2;axis++){
      const run=axis?w-ridge:d-.27,half=axis?d:w
      const across=(u,v)=>axis?(d-(d-.27)*v)*u:(w-(w-ridge)*v)*u
      const pt=(u,v,lift=0)=>{
        const dx=axis?w-(w-ridge)*v:across(u,v),dz=axis?across(u,v):d-(d-.27)*v
        const curve=tip*Math.pow(abs(u),4)*(1-.75*v)
        return [x+dx*side,y+curve+h*v*(.31+.69*v)+lift,z+dz*side]
      }
      const N=2*Math.ceil(half*(mobile?.55:.8)),flip=axis?t=>1-t:t=>t
      sheet(N,mobile?5:7,(s,v)=>pt(flip(s)*2-1,v),navy,(s,v)=>[across(flip(s)*2-1,v),hypot(run,h)*v,0])
      for(const [f,g,color] of [[0,-.16,slate],[-.16,-.24,gold],[-.24,-.46,ochre],[-.46,-.573,dark]])
        sheet(N,1,(s,v)=>pt(flip(s)*2-1,0,g+(f-g)*v),color,()=>[0,0,1])
      const n=Math.floor((half-.35)/.62)
      for(let i=-n-1;i<=n;i++){
        const a=(i+.5)*.62/half;if(abs(a)>.985)continue
        const p=pt(a,0,.012),out=axis?[side*.07,0,0]:[0,0,side*.07]
        r(0x24374d,[p[0]+out[0],p[1],p[2]+out[2]],[p[0]-out[0]*2,p[1]+.03,p[2]-out[2]*2],.125,.125,mobile?5:7)
        if(i%2===0)r(wood,pt(a,0,-.612),pt(a,.146,-.44),.076,.11,4)
      }
      const sign=axis?-1:1
      for(let j=0;j<7;j++){
        const p=pt(sign,j/7,.104),q=pt(sign,(j+1)/7,.104)
        r(slate,p,q,.19);r(0x24374d,[p[0],p[1]+.15,p[2]],[q[0],q[1]+.15,q[2]],.1)
      }
      const end=pt(sign,0,.13)
      r(gold,end,[end[0]+.16*side,end[1]+.638,end[2]+.13*side],.167,.025)
    }
    b(navy,x,y+h+.049,z,ridge*2+.67,.42,.645)
    b(gold,x,y+h+.251,z,ridge*2+.81,.093,.371)
    for(let side of sides)o(gold,x+side*(ridge+.248),y+h+.48,z,.245,.61,.237,1)
  }
  function wall(w,d,base,h,nx,nz,entry){
    const first=entry
    for(let side of sides)for(let axis=0;axis<2;axis++){
      const a=(side<0?PI:0)+axis*PI/2,dx=sin(a),dz=cos(a)
      const n=axis?nz:nx,half=axis?d:w,Y=base,R=axis?w:d,width=2*half/n
      const beam=(col,u,y,v,q,t,r,lit=false)=>(lit?l:b)(col,u*dz+v*dx,Y+y,13-u*dx+v*dz,q,t,r,0,a)
      for(let j=0;j<=n;j++){
        const u=-half+width*j
        if(entry&&!axis&&Math.abs(u)<2.6)continue
        beam(red,u,h/2-.25,R,.34,h-.5,.41)
        beam(dark,u,.24,R,.42,.48,.444)
        beam(gold,u,h-1.13,R,.396,.1,.46)
        beam(wood,u,h-.52,R+.26,.5,.2,.95);beam(red,u,h-.76,R+.2,.34,.2,.62)
        beam(dark,u,h-1.02,R+.13,.56,.12,.36)
        if(first||Y<9)k.add('solid',gold,new T.CylinderGeometry(.075,.095,.05,6),u*dz+(R+.225)*dx,Y+1,13-u*dx+(R+.225)*dz,0,a,PI/2)
        if(j===n||entry&&!axis&&Math.abs(u+width/2)<2.8)continue
        const m=u+.5*width,frame=width-.31
        beam(ochre,m,.49,R,frame,.98,.16)
        glass.add(m*dz+(R+.05)*dx,Y+h-.76,13-m*dx+(R+.05)*dz,a,frame,.74,true)
        const paneH=h-2.14
        glass.add(m*dz+(R+.02)*dx,Y+1+paneH*.5,13-m*dx+(R+.02)*dz,a,frame,paneH)
        for(let q=0;q<3;q++)if(q===1||!mobile)beam(dark,m+(q-1)*frame*.33,1+paneH*.5,R,q===1?.1:.06,paneH,q===1?.2:.15)
        for(let q of [.951,1+paneH*.685,1+paneH])beam(wood,m,q,R,frame,.096,.257)
        beam(wood,m,.266,R+.11,frame,.119,.12)
        if(entry){
          const px=m*dz+R*dx,pz=13-m*dx+R*dz
          for(let q=-2;q<=2;q++)block(px+dz*q*width/5,pz-dx*q*width/5,.391)
        }
      }
      beam(dark,0,h-.5,R,half*2+.3,.36,.5)
      beam(brass,0,h-.62,R+.262,half*2+.3,.06,.05)
      if(!entry){
        beam(dark,0,.6,R+.62,half*2+2.5,.16,1.3)
        beam(red,0,1.62,R+1.11,half*2+2.46,.127,.192)
        beam(red,0,1.17,R+1.11,half*2+2.46,.093,.127)
        for(let j=0;j<=n*3;j++){
          const u=(half+1.11)*(2*j/(n*3)-1)
          beam(j%3?wood:red,u,1.13,R+1.11,j%3?.071:.156,.95,.13)
        }
      }
      if(!axis)for(let j=0;j<n;j++){
        const u=width*(j+.5)-half
        if(entry&&abs(u)<3.2||j%2===0&&!entry)continue
        lamp(dz*u,Y+h-1.09,13+dz*(R+.84),entry?1.24:1)
      }
    }
  }
  const floors=[[15,9,3.4,5.56,10,6],[12,7.62,8.96,5.04,8,6],[9,6.22,14,4.87,6,4],[6.6,4.67,18.87,4.72,6,4],[3.47,3.43,23.59,4.13,4,4]]
  for(const [w,d,y,h,nx,nz] of floors){
    const first=y===3.4,top=w<4
    wall(w,d,y,h,nx,nz,first)
    if(!first)b(wood,0,y-.07,13,w*2-.19,.19,d*2-.17)
    b(dark,0,y+h-.56,13,w*2+.2,.36,d*2+.2)
    roof(0,y+h-.42,13,w+2.52,d+2.52,top?4.311:3.17)
  }
  // A raised veranda runs round the ground floor on stone footings. Two worn
  // steps lead up to it on either side of the doors.
  const stoneGrey=0x8f8a8c
  for(const s of sides){
    for(const q of sides)for(let i=0;i<16;i++){
      const x=q*(3.85+i*.745);b(pick([0x9a5a40,0x8c4f3a,0xa8654a]),x,3.79,13+s*9.92,.725,.09,1.34)
      if(i%3===0){c(stoneGrey,x,3.42,13+s*10.38,.21,.2,.17,8);b(dark,x,3.63,13+s*10.38,.15,.3,.15);block(x,13+s*10.1,.55,.44);block(x+q*1.1,13+s*10.1,.55,.44)}
    }
    for(const q of sides){b(red,q*9.45,3.71,13+s*10.6,11.9,.13,.09);b(stoneGrey,q*5.2,3.46,13+s*10.95,1.7,.16,.55);block(q*5.2,13+s*10.75,.62,.14)}
    for(let i=0;i<27;i++)b(pick([0x9a5a40,0x8c4f3a,0xa8654a]),s*15.92,3.79,3.3+i*.745,1.34,.09,.725)
    for(let i=0;i<9;i++){const z=3.4+i*2.4;c(stoneGrey,s*16.38,3.42,z,.21,.2,.17,8);b(dark,s*16.38,3.63,z,.15,.3,.15);for(const e of [0,1.2])if(z+e<23.4)block(s*16.05,z+e,.6,.44)}
    b(red,s*16.6,3.71,13,.09,.13,20.2)
  }
  c(brass,0,33.1,13,.213,3.34,.069)
  for(let i=0;i<5;i++)c(gold,0,32.4+.301*i,13,.671-.093*i,.112,.55-.103*i,14)
  o(gold,0,34.99,13,.36,.749,.36,1)
  // Cedar plank lobby, overhead joists and the split indigo doorway curtain.
  b(wood,0,3.23,13,30.1,.329,18.19)
  for(let j=0;j<46;j++)b(pick([0xae6550,0xc7885f,0xad6446]),0,3.391,4.2+j*.392,30,.045,.382)
  for(let j=-4;j<=4;j++)b(wood,0,8.22,13+j*2.044,29.92,.34,.26)
  for(let s of sides){
    for(let v of [-1,1])for(let j=1;j<=4;j++){
      const x=v*(.396+(j-1)*.72),z=13+s*9.28
      b(0x293465,x,7.58,z,.699,1.693,.06)
      b(gold,x,6.873,z+s*.042,.692,.055,.027)
      k.plaque('solid',cream,ornament(.217,.23,.43,5),.094,0,x,7.48,z)
    }
    for(let j=0;j<4;j++){
      const x=s*3.35,z=6.2+j*4.55
      b(red,x,5.938,z,.361,5.17,.36)
      b(gold,x,4.15,z,.416,.168,.411)
      block(x,z,.32)
      lamp(s*1.93,7.16,z,1.013,paper)
      c(wood,s*1.93,7.99,z,.041,.832)
    }
  }
  const doors=[]
  for(const s of sides)for(const j of sides){
    const root=group(0,3.444,13+s*9.02),w=make(root,mats,false)
    const pane=screens(root,tex,clock);pane.add(0,2.05,0,s<0?PI:0,2.95,3.45);pane.finish()
    for(let i=-1;i<=1;i++)w.b(wood,1.44*i,1.95,0,.1,3.89,.194)
    for(let y of [.27,.97,2.7,3.372,3.78])w.b(dark,0,y,0,2.98,.14,.198)
    w.b(red,0,.36,0,2.94,.66,.162)
    w.b(brass,-j*1.167,1.73,0,.12,.47,.23)
    w.finish()
    doors.push({root,j,s})
  }
  // Counter, resting tables and room-key shelves.
  b(wood,-5.2,3.978,13,1.47,1.16,5.56)
  b(dark,-5.2,4.583,13,1.68,.112,5.76)
  for(let j=-4;j<=4;j++)block(-5.19,13+j*.598,.81)
  for(let j=0;j<15;j++)b(ochre,-4.413,3.976,10.414+j*.367,.066,1.076,.205)
  for(let i=0;i<6;i++){
    b(dark,-13.82,3.98+i*.597,13,1.52,.134,12.048)
    for(let j=-5;j<=5;j++){
      b(wood,-13.67,4.234+i*.597,13+j*1.057,1.419,.452,.981)
      b(brass,-12.924,4.234+i*.597,13+j*1.057,.094,.17,.29)
      if(!i)block(-13.84,13+j*1.057,.97)
    }
  }
  for(let s of sides){
    b(0xba694a,8.92,3.47,13+s*3.91,8.24,.102,6.81)
    for(let j=-1;j<=1;j++)b(0xe9ce94,8.93+j*2.667,3.535,13+s*3.91,2.56,.059,6.58)
    b(dark,8.89,3.753,13+s*3.91,3.13,.371,1.194)
    b(wood,8.89,4.015,13+s*3.91,3.74,.164,1.739)
    for(let q of sides){
      for(let i of [-1,0,1])b(red,8.89+i*1.266,3.667,13+s*3.91+q*1.669,.924,.19,.894)
      for(let i of [-1,0,1])c(cream,8.89+i*1.267,4.25,13+s*3.91+q*.532,.116,.303,.153)
    }
    for(let i of [-1,0,1])block(8.89+i*1.23,13+s*3.91,1.12)
    steam.push([8.89,4.39,13+s*3.91+.532,.51])
    for(let i of [-1,0,1])lamp(s*9,6.94,13+4.46*i,1.63,0xff9953)
  }
  const trees=grove(world,airy)
  // Blossom stays off the bridges, the roofs and the view from the arrival gate
  // up to the inn, and closes overhead everywhere else.
  function airy(x,y,z,r){
    const u=abs(x),t=78-z
    if(z>20&&z<87&&u<4.3+r&&y-r<(z>44&&z<82?3.4+3.14*(1-((z-63)/19)**2):3.4)+4.9)return false
    if(t>0&&t<60&&u-r<1+.14*t&&y-r<10+.42*t)return false
    if(abs(z-34)<3.3+r&&u>6&&u<27&&y-r<9.4)return false
    if(u<18+r&&abs(z-13)<12+r&&y<33)return false
    if(z>25&&z<45&&u<8.4+r&&y-r<9.6)return false
    if(abs(u-31)<5.4+r&&abs(z-34)<5.4+r&&y-r<(x>0?11:7.6))return false
    if(z<2&&z>-37&&u<3.2+r&&y-r<9)return false
    return true
  }
  const cherries=[]
  for(let s of sides)for(const [x,z,h,c] of [[9.87,68,14,0],[11.2,55,11,1],[13,43.6,12,2],[23,42.5,9,0],[23.1,24,11,1],[38,16.8,14,2],[23,2,12,0],[16,-12,9,1],[10,-22,11,2],[39,-16,13,0],[36,46,8,1]])cherries.push([s*x,z,h,s>0?c:c+1])
  cherries.push([0,-41,19,0])
  // One quad for each stride of garden. Its rim is pulled onto the real shore.
  const inside=(x,z)=>z<=26&&ground(x,z)>1,cols=100,rows=72,gx=i=>-62+i*1.24,gz=j=>-61+j*1.25
  const lp=[],lc=[],lk=[],li=[],state=[],banks=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)state.push(inside(gx(i),gz(j))?2:0)
  const near=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    let x=gx(i),z=gz(j),y=3.365;const at=j*(cols+1)+i
    if(state[at]!==2){
      const n=near.find(([u,v])=>i+u>=0&&j+v>=0&&i+u<=cols&&j+v<=rows&&state[(j+v)*(cols+1)+i+u]===2)
      y=1.7
      if(n){
        state[at]=1;let a=0,b=1
        for(let q=0;q<9;q++){const m=(a+b)/2;inside(x+n[0]*1.24*m,z+n[1]*1.25*m)?b=m:a=m}
        x+=n[0]*1.24*b;z+=n[1]*1.25*b;y=3.33
      }
    }
    let petals=0;for(const [u,v,h] of cherries)petals=Math.max(petals,1-T.MathUtils.smoothstep(hypot(x-u-.068*h,z-v),h*.16,h*.62))
    lp.push(x,y,z);lc.push(1,1,1);lk.push(trail(x,z),petals*.62,(1-T.MathUtils.smoothstep(abs(z-24),1,7))*.7)
    if(i&&j){const q=at,a=q-cols-2;if(state[a]||state[a+1]||state[q]||state[q-1])li.push(a,q-1,q,a,q,a+1)}
  }
  const shore=lp.length/3;for(let i=0,n=0;i<shore;i++)if(state[i]===1&&lk[3*i]>2.8&&++n%(mobile?3:2)===0)banks.push([lp[3*i],lp[3*i+2]])
  const land=new T.BufferGeometry()
  for(const [name,a] of [['position',lp],['color',lc],['craft',lk]])land.setAttribute(name,new T.Float32BufferAttribute(a,3))
  land.setIndex(li);land.computeVertexNormals()
  const landMesh=new T.Mesh(land,crafted(tex,'lawn',lawnCraft,.7));landMesh.name='Hanamori • garden';landMesh.receiveShadow=true;scene.add(landMesh)
  function deck(x,z,w,d){
    b(dark,x,3.05,z,w,.48,d)
    const n=Math.round(d/.444)
    for(let j=0;j<n;j++)b(pick([0xb76c4d,0xa85841,0xc47c54]),x,3.342,z-d/2+(j+.5)*d/n,w,.111,d/n-.012)
    for(let a of sides)for(let s of sides)c(dark,x+a*(w/2-.31),2.34,z+s*(d/2-.29),.273,2.05)
  }
  deck(0,35,16,18)
  for(const s of sides)deck(30.5*s,33,9,14)
  function bridge(side){
    const half=side?9:19,w=side?2.2:3.47,amplitude=side?1.63:3.14
    const pt=(d,u,h)=>[side?(17+d)*side:u,3.4+amplitude*(1-d*d/(half*half))+h,side?34+u:63+d]
    const count=side?44:90
    for(let i=0;i<count;i++){
      const d=half*(2*(i+.5)/count-1),p=pt(d,0,-.096),slope=-2*amplitude*d/half**2
      const t=Math.atan(slope),e=(2*half/count-.012)/cos(t)
      b(pick([0xaa5139,0xaf5d3d,0xa9523b,0xb55d47]),...p,side?e:w*2+.34,.181,side?w*2+.34:e,side*t,0,side?0:-t)
      if(i%2===0)for(let s of sides)b(brass,...pt(d,s*(w-.43),0),.082,.014,.082,side*t,0,side?0:-t)
    }
    const n=side?10:20
    for(const sign of sides)for(let i=0;i<=n;i++){
      const d=half*(2*i/n-1),[x,y,z]=pt(d,w*sign,0)
      block(x,z,.204)
      b(red,x,y+.47,z,.234,1.66,.231)
      for(let h of [.04,1.11,1.28])b(h?brass:dark,x,y+h,z,.268,h?.058:.174,.27)
      if(i%5===0){
        c(dark,x,y+1.793,z,.084,1.233)
        lamp(x,y+2.028,z,1.042)
        c(navy,x,y+2.762,z,.629,.32,.158,12)
        c(gold,x,y+2.607,z,.618,.046,.59,12)
        c(ochre,x,y+2.527,z,.324,.079,.344,12)
        o(gold,x,y+3.041,z,.124,.194,.124,1)
      }else{
        const cap=[[.143,0],[.164,.036],[.116,.091],[.153,.151],[.129,.237],[.063,.289],[.008,.353]]
        k.add('solid',gold,new T.LatheGeometry(cap.map(([r,h])=>new T.Vector2(r,h)),10),x,y+1.316,z)
      }
      if(i%4===0){
        c(dark,x,1.162+y*.5,z,.261,y-2.342)
        b(ochre,x,y-.4,z,.7,.42,.66)
      }
      if(i<n)for(let h of [-.39,.29,.725,1.015]){
        const from=pt(d,w*sign,h),to=pt(d+2*half/n,w*sign,h)
        r(h<0?dark:red,from,to,h<0?.289:h===1.015?.125:.079)
        if(h===1.015)r(gold,[from[0],from[1]+.102,from[2]],[to[0],to[1]+.102,to[2]],.035)
      }
    }
  }
  bridge(0);bridge(1);bridge(-1)
  function gate(z,w,h){
    for(let s of sides){
      const x=w*s
      c(red,x,3.4+h*.5,z,.297,h,.225,16);block(x,z,.326)
      c(navy,x,3.79,z,.347,.84,.32)
      for(let y of [.81,h-.44])c(gold,x,3.44+y,z,.326,.095)
      b(dark,x,3.37+h,z,.75,.366,.722)
    }
    b(red,0,3.4+h-1,z,w*2+.926,.334,.39)
    b(red,0,3.53+h,z,w*2+2.75,.349,.619)
    b(navy,0,2.942+h,z,.906,.969,.343)
    k.plaque('solid',gold,ornament(.317,.39,.49,5),.061,0,0,2.94+h,z+.287)
    for(let i=-9;i<9;i++){
      const p=j=>[(w+1.84)*j/9,3.821+h+.581*(j/9)**4,z]
      r(navy,p(i),p(i+1),.242)
      const a=p(i),q=p(i+1)
      a[1]-=.169;q[1]-=.169;r(brass,a,q,.109)
    }
  }
  gate(40,3.79,5.876);gate(-9,3.24,5.722);gate(-24.2,3.64,6.23)
  for(const s of sides){
    for(let j=0;j<4;j++){
      const z=-2-7*j,x=4.93*s
      block(x,z,.537)
      c(0x74717b,x,4.005,z,.426,1.31,.254,6)
      c(0x969199,x,4.64,z,.63,.189,.464,6)
      l(paper,x,5.025,z,.638,.722,.637)
      for(const q of sides)for(const t of sides)b(dark,x+q*.34,5.019,z+t*.34,.071,.788,.072)
      c(slate,x,5.583,z,1.13,.456,.263,4,0,.785)
      o(brass,x,5.962,z,.213,.281,.213,1)
    }
  }
  // The plum tea shelter and its kettle.
  roof(31.09,7.34,34,4.63,4.37,2.59)
  for(const a of sides)for(let s of sides){
    const x=31.09+a*3.31,z=34+3.18*s
    b(wood,x,5.371,z,.253,4.103,.263)
    block(x,z,.263)
    lamp(x,6.53,z-.49*s,.861,paper)
    b(red,x,7.143,34,.28,.243,6.789)
    b(red,31.09,7.213,z,6.841,.198,.289)
  }
  b(wood,34,3.951,34,1.381,1.092,4.413)
  b(dark,34,4.532,34,1.603,.128,4.664)
  for(let j=-2;j<=2;j++)block(34,34+j*.858,.784)
  for(let i=-2;i<=2;i++){
    const x=33.743,z=34+i*.754
    c(red,x,4.638,z,.266,.063,.274,16)
    c(cream,x,4.79,z,.122,.241,.178,16)
    c(jade,x,4.907,z,.156,.009,.156,16)
    for(let d of [-1,0,1])o([pink,cream,0xb9d783][d+1],34.41,4.708,z+d*.21,.129,.139,.121,1)
    r(brass,[34.41,4.717,z-.348],[34.41,4.717,z+.348],.019)
  }
  const kettle=group(34.18,4.667,33.64),pot=make(kettle,mats,false)
  pot.o(0x264850,0,.193,0,.339,.246,.264,2)
  pot.c(brass,0,.405,0,.19,.068,.124)
  pot.o(gold,0,.49,0,.063,.063,.063)
  pot.r(0x214349,[-.2,.138,0],[-.538,.34,0],.093,.066)
  pot.wire('solid',dark,[[.205,.216,0],[.284,.636,0],[0,.833,0],[-.253,.624,0],[-.2,.252,0]],.032)
  pot.finish();steam.push([33.743,4.9,34,.791])
  const pour=group(0,0,0)
  const stream=new T.Mesh(new T.CylinderGeometry(.023,.017,1,6),new T.MeshBasicMaterial({color:0xecc579}))
  pour.add(stream)
  // The innkeeper’s bell and guest book.
  b(navy,-4.928,4.662,13.82,.667,.113,.903,.0,.042)
  b(cream,-4.929,4.736,13.82,.61,.048,.846,0,.042)
  for(let j=-3;j<=3;j++)b(wood,-4.905,4.765,13.82+.091*j,.412,.013,.013,0,.042)
  c(red,-4.946,4.724,13,.399,.164,.339,18)
  const bell=group(-4.946,4.815,13),chime=make(bell,mats,false)
  chime.turn('solid',gold,[[.341,0],[.31,.081],[.25,.139],[.21,.254],[.124,.29],[0,.29]],0,0,0)
  chime.c(dark,0,.329,0,.036,.142);chime.c(gold,0,.401,0,.101,.047);chime.finish()
  const roomKey=group(-4.94,4.782,13.84),key=make(roomKey,mats,false)
  key.ring('solid',gold,.096,.019,0,.131,0)
  key.c(brass,0,-.093,0,.023,.298)
  key.b(gold,.037,-.213,0,.103,.083,.043)
  key.b(red,-.131,.072,0,.129,.211,.026,-.712)
  key.b(gold,-.131,.072,.019,.048,.047,.014,PI/4)
  key.finish();roomKey.visible=false
  // The rear wish tree and its rope rail.
  const slips=[]
  for(const s of sides){
    const x=4.79*s
    c(red,x,5.085,-35.48,.217,3.621);block(x,-35.48,.237)
    o(gold,x,6.991,-35.48,.288,.39,.287,1)
  }
  for(let j=-12;j<=12;j++){
    const x=j*.382,y=5.94+.66*(j/12)**2
    if(j<12)r(brass,[x,y,-35.48],[x+.383,5.94+.66*((j+1)/12)**2,-35.48],.065)
    const root=group(x,y,-35.48)
    const strip=make(root,mats,false),h=.673+.49*rnd()
    strip.b(pick([paper,red,pink,0xe4f3f8]),0,-h/2,0,.196,h,.022)
    for(let i=0;i<4;i++)strip.b(i===3?gold:dark,0,-.151-i*.095,.019,.093-.012*i,.029,.015,0,.199)
    strip.finish()
    if(j===1)root.visible=false
    slips.push(root)
    if(j%2===0)block(x,-35.48,.32)
  }
  const greys=[0x7f747c,0x968a8a,0x8a8084,0x988686]
  const rock=(x,y,z,w,h,d,hero)=>stones.rock(x,y,z,w,h,d,hero,pick(greys))
  // Neighbours stay close in hue. The pinks drift from tree to tree, never
  // inside one crown.
  const pinks=[0xfff4f6,0xffd3e0,0xffe6ec,0xffc6d8]
  // Low stones and iris break the line where the lawn meets the pool.
  for(const [x,z] of banks)if(abs(x)>9||z<20)rock(x+(rnd()-.5)*.7,2.86,z+(rnd()-.5)*.7,.5+rnd()*.7,.42+rnd()*.5,.5+rnd()*.6)
  for(const [x,z,h,tone] of cherries){
    const dry=ground(x,z)>2
    if(!dry)rock(x,1.92,z,.52*h,2.9,h*.44,true)
    else block(x,z,.041*h)
    trees.cherry(x,dry?3.33:3.75,z,h,pinks[tone%4])
  }
  for(let s of sides){
    for(let j=0;j<14;j++){
      const a=.74+2.39*j/13
      trees.cherry(s*(55+rnd()*13)*sin(a),3.2,(62+rnd()*14)*cos(a),9+rnd()*10,pinks[j%4],true)
    }
    for(let j=0;j<100;j++){
      // Keep the entire shoreline profile beyond the walkable banks, including
      // the southern approach and the third-person camera behind the bridge.
      const q=71+rnd()*19,a=PI*rnd(),z=6+q*cos(a),h=6+rnd()*16
      const x=s*Math.max(z>44?15:0,q*sin(a))
      rock(x,.515,z,6.89,4.71+rnd()*3,6.08)
      trees.cedar(x,3.6,z,h*1.12,pick([0x7fae92,0x6f9d8c,0x8fb98a]))
    }
    for(let i=0;i<22;i++){
      const a=i/21*4.62-2.32,x=s*(42+10*cos(a)),z=34+12*sin(a)
      if(trail(x,z)<3)continue
      rock(x,2.86,z,1.886+rnd(),1.13+rnd()*2,1.59+rnd(),true)
      if(ground(x,z)>1)block(x,z,1.69)
    }
  }
  for(let j=0;j<2160;j++){
    const x=rnd()*109-54.5,z=rnd()*74-51,d=trail(x,z)
    if(d<2.5||ground(x,z)<3||abs(x)<17&&z>-1||abs(x)<6&&z>-36)continue
    beds.clump(x,3.39,z,.374+rnd()*.689,rnd()>.5)
    if(d>5&&j%19===0){rock(x,3.38,z,1.53,1.04,1.92,true);block(x,z,1.5);trees.azalea(x+1.5,3.36,z+.7,1.5,0xffffff)}
    else if(d>3.4&&j%23===0)trees.azalea(x,3.36,z,1.1+rnd()*.7,0xffffff)
  }
  for(let j=0;j<24;j++){
    const x=-51-rnd()*4,z=28+12*rnd()
    rock(x,3.57,z,2.6,4.6+rnd()*3.4,2.5,true)
  }
  b(wood,-49.62,7.47,34,3.259,.31,3.012)
  for(let s of sides)b(dark,-49.61,7.79,34+s*1.46,3.316,.411,.134)
  for(let s of sides)for(let j=0;j<3;j++)steam.push([s*(40+rnd()*5),2.91,30+rnd()*8,6.99])
  for(const x of [-23,-13,11,21])for(let j=0;j<3;j++)steam.push([x,2.91,43+10*j,5.87])
  for(let j=0;j<8;j++)steam.push([-45,2.94,32.6+j*.38,1.91])
  const valve=group(-34,4.54,34,PI/2),wheel=make(valve,mats,false)
  b(dark,-34,3.841,34,.3,1.162,.346)
  wheel.ring('solid',red,.58,.066,0,0,0)
  for(let i=0;i<4;i++)wheel.b(brass,0,0,0,.052,1.11,.059,i*PI/4)
  wheel.o(gold,0,0,0,.126,.126,.136,1)
  wheel.b(wood,0,.55,.14,.112,.13,.371)
  wheel.finish();block(-34,34,.624)
  const lamps=[]
  for(let i=0;i<7;i++){
    const root=group(0,0,0),paperLamp=make(root,mats,false)
    paperLamp.b(dark,0,.041,0,.69,.112,.69)
    paperLamp.l(i%2?0xffb956:0xff8458,0,.519,0,.461,.84,.461)
    for(const s of sides)for(const j of sides)paperLamp.b(wood,s*.23,.52,j*.23,.042,.87,.039)
    paperLamp.b(brass,0,.953,0,.56,.05,.56)
    paperLamp.finish();lamps.push(root)
  }
  k.finish();beds.finish();trees.finish();stones.finish();glass.finish()
  const tg=new T.BufferGeometry()
  for(const [name,a] of [['position',tile.p],['color',tile.c],['craft',tile.k]])tg.setAttribute(name,new T.Float32BufferAttribute(a,3))
  tg.setIndex(tile.i);tg.computeVertexNormals()
  const tiles=new T.Mesh(tg,crafted(tex,'tiles',tileCraft,.35));tiles.name='Hanamori • tiled roofs';tiles.castShadow=tiles.receiveShadow=true;scene.add(tiles)
  paperLanterns(scene,lanterns,clock,tex)
  const water=pools(world,steam,rnd)
  const sparks=new T.BufferGeometry()
  sparks.setAttribute('position',new T.Float32BufferAttribute(glows.flat(),3))
  scene.add(new T.Points(sparks,new T.PointsMaterial({color:0xff7f41,size:4.43,opacity:.612,map:lightMap(),blending:T.AdditiveBlending,transparent:true,depthWrite:false})))
  const indoor=new T.PointLight(0xffcc88,19,11,2)
  indoor.position.set(-2,6.51,13);scene.add(indoor)
  let now=0,poured=-8,rang=-8,released=-8,tied=-8,open=true,from=new T.Vector3(),angle=0,prev=0
  return (t,camera,ride,hero)=>{
    const dt=Math.min(.1,t-prev);prev=now=t
    const {x,z}=hero
    const offer=(u,v,r,label,act,at)=>{
      if(!ride&&hypot(x-u,z-v)<r)world.prompt?.(label,()=>{act();world.chime?.()},at)
    }
    // It leaves her hands, sails over the rail in a bow and settles on the water.
    const far=hypot(9.23-x,28.27-z)||1,bow=[x+(9.23-x)*1.7/far,world.ground(x,z)+2.1,z+(28.27-z)*1.7/far]
    offer(0,34,6.55,t-released<4?'Lantern afloat':'Launch a lantern',()=>{released=water.impact.value=now;from.set(...bow)},bow)
    offer(-34,34,5.811,open?'Close the sluice':'Release the spring',()=>{open=!open},[-33.8,4.6,34])
    offer(34,34,5.48,t-poured<3?'Tea is ready':'Pour plum tea',()=>{poured=now},[34,5.1,33.7])
    offer(-4.9,13,6.51,t-rang<2?'Room key delivered':'Ring for the keeper',()=>{rang=now;roomKey.visible=true},[-4.95,5.1,13])
    offer(0,-35.48,6.29,t-tied<3?'Wish tied':'Tie a paper wish',()=>{tied=now;slips[13].visible=true},[.38,5.7,-35.4])
    angle+=((open?0:1)-angle)*dt*4
    valve.rotation.z=angle*PI*1.37
    water.sluice.value=angle<.59?1:0;water.tick()
    for(const {root,j,s} of doors){
      const d=hypot(x,z-(13+s*9))
      root.position.x=j*(1.48+2.9*(1-T.MathUtils.smoothstep(d,3.77,8.4)))
    }
    for(let i=0;i<7;i++){
      const age=t-released
      lamps[i].position.set(i===0?9.23+age*.631:10+3.43*i+.763*sin(.33*t+i),2.945+.029*sin(2*t+i),i===0?28.27+.417*sin(age):43+1.241*i+.814*cos(.311*t+i))
      if(!i&&age<2.6){const u=T.MathUtils.smootherstep(age/2.6,0,1),l=lamps[0];l.position.lerpVectors(from,l.position,u);l.position.y+=2.1*sin(PI*u);l.scale.setScalar(.4+.6*Math.min(1,age*2))}else lamps[i].scale.setScalar(1)
      lamps[i].visible=i>0||age<19
      lamps[i].rotation.y=i+.161*sin(i+t*.56)
    }
    const phase=Math.min(1,(t-poured)/3.37),u=Math.min(1,1.523*sin(PI*phase))
    kettle.position.set(34.18+.17*u,4.667+.769*u,33.64+.36*u)
    kettle.rotation.z=.835*u
    pour.visible=u>.97
    stream.position.set(33.743,5.106,34)
    stream.scale.y=.412
    const keyTime=t-rang
    roomKey.position.y=4.786+Math.min(1,keyTime*2.71)*.454+.152*sin(Math.min(1,keyTime*.48)*PI)
    roomKey.rotation.y=PI/2+Math.min(1,keyTime*.44)*tau
    bell.position.y=4.815-.085*Math.exp(-4*(t-rang))*sin(15*(t-rang))
    bell.rotation.z=.144*Math.exp(-1.58*(t-rang))*sin(13*(t-rang))
    for(let i=0;i<slips.length;i++){
      const root=slips[i]
      root.rotation.x=-.346-.288*sin(i*.392+t*2.61)-.873*Math.exp(-(t-tied))
      root.rotation.z=.127*sin(i*.437+t*3.86)
    }
    if(ride){
      const t0=t-ride.since,a=t0*.103
      if(ride.deck){
        const u=.5+.5*sin(t0*.154-.462)
        camera.position.set(-40+2.13*sin(a),5.663+2.97*u,42-11*u)
        camera.lookAt(-46,5.38,33)
      }else{
        camera.position.set(53*sin(a),30.4+4.12*sin(.13*t0)+2.65*T.MathUtils.smoothstep(-cos(a),.63,.961),14+55*cos(a))
        camera.lookAt(0,11,11)
      }
      camera.rotation.reorder('YXZ')
      camera.rotation.y-=ride.turn||0
      camera.rotation.x-=.71*((ride.lift??.52)-.52)
    }
  }
}
