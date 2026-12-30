import * as T from 'three'
import {width,depth,tracks} from './network.js'
import {cols,rows} from './landscape.js'
import {matter,mix} from './road-forest.js'
import {random} from '../route.js'

const {min,max,hypot,sin,cos,abs,floor,round,PI}=Math
const ease=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
// Living ground of each district, and the colour of its worn road.
const turfs=[0x66823a,0xa2803a,0x4c665e,0x68885a,0x5f8558,0x82803a,0x6b8439,0x4f626b,0x594448,0x694838,0x84803a,0xbccfd9,0x738c4e,0x40654a]
const soils=[0xa98a5f,0xb98a58,0x7d6f7d,0xa39a82,0xbfa67a,0x9f8663,0xaf9160,0x6f6b7c,0x5d4650,0x5a4342,0xb08c5c,0x9fb0bd,0xb39479,0x7a6a55]
const ways=`uniform sampler2D ways;
  const vec2 realm=vec2(${width}.,${depth}.);
  vec4 wayAt(vec2 p){return texture2D(ways,p/realm+.5);}
`
export function roadShores(world){
  const {scene,overland:f,tex,clock,mobile}=world
  const n=cols*rows,c=new T.Color(),d=new T.Color(),half=T.DataUtils.toHalfFloat
  // ---- One map of the ways, a metre to the texel: distance to the nearest
  // road, signed offset across it, shade under trees, and steepness.
  const near=new Float32Array(width*depth).fill(12),across=new Float32Array(width*depth).fill(12)
  for(const {points} of tracks)for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,len=Math.sqrt(l)
    const u=round((a.x+b.x)/2+width/2),v=round((a.z+b.z)/2+depth/2)
    for(let j=max(0,v-11);j<min(depth,v+12);j++)for(let k=max(0,u-11);k<min(width,u+12);k++){
      const x=k+.5-width/2-a.x,z=j+.5-depth/2-a.z,t=max(0,min(1,(x*dx+z*dz)/l))
      const g=hypot(x-t*dx,z-t*dz),m=j*width+k
      if(g<near[m]){near[m]=g;across[m]=g*((z*dx-x*dz)/len<0?-1:1)}
    }
  }
  const texel=(x,z)=>max(0,min(width-1,floor(x+width/2)))+width*max(0,min(depth-1,floor(z+depth/2)))
  f.way=(x,z)=>near[texel(x,z)]
  f.steep=(x,z)=>hypot(f.ground(x+1,z)-f.ground(x-1,z),f.ground(x,z+1)-f.ground(x,z-1))/2
  const wayBytes=new Uint16Array(width*depth*4),shade=new Float32Array(width*depth)
  const wayMap=new T.DataTexture(wayBytes,width,depth,T.RGBAFormat,T.HalfFloatType)
  wayMap.magFilter=wayMap.minFilter=T.LinearFilter
  // Seat trees and rocks in soft shade. Runs once everything is planted.
  f.settle=obstacles=>{
    for(const {x,z,r} of obstacles){
      const s=max(.5,r-.32),R=min(9,s*2.4+1.1),strength=min(.8,.42+s*.2)
      for(let j=max(0,floor(z-R+depth/2));j<min(depth,z+R+depth/2);j++)for(let i=max(0,floor(x-R+width/2));i<min(width,x+R+width/2);i++){
        const q=1-ease(s*.5,R,hypot(i+.5-width/2-x,j+.5-depth/2-z)),k=j*width+i
        shade[k]=max(shade[k],q*strength)
      }
    }
    for(let k=0;k<near.length;k++){wayBytes[k*4]=half(near[k]);wayBytes[k*4+1]=half(across[k]);wayBytes[k*4+2]=half(shade[k])}
    wayMap.needsUpdate=true
  }
  f.settle([])

  // ---- Land in broad tiles. Far tiles use a coarser grid over the same
  // corners, and a buried hem hides the seam between the two.
  const tint=new Float32Array(n*3),normal=new Float32Array(n*3),leafy=new Uint8Array(n*4)
  const turf=turfs.map(v=>new T.Color(v)),soil=soils.map(v=>new T.Color(v)),dirt=new Float32Array(n*3)
  for(let j=0,k=0;j<rows;j++)for(let i=0;i<cols;i++,k++){
    const x=i*2-width/2,z=j*2-depth/2,h=f.height[k]
    const hx=f.height[j*cols+min(cols-1,i+1)]-f.height[j*cols+max(0,i-1)],hz=f.height[min(rows-1,j+1)*cols+i]-f.height[max(0,j-1)*cols+i]
    const l=hypot(hx,4,hz);normal[k*3]=-hx/l;normal[k*3+1]=4/l;normal[k*3+2]=-hz/l
    c.copy(turf[f.biome[k]]).lerp(turf[f.other[k]],f.blend[k]).multiplyScalar(.93+.07*sin(x*.071+z*.05)+.05*sin(x*.23+z*.15))
    d.copy(soil[f.biome[k]]).lerp(soil[f.other[k]],f.blend[k])
    c.toArray(tint,k*3);d.toArray(dirt,k*3)
    const g=c.clone().convertLinearToSRGB()
    leafy[k*4]=g.r*255;leafy[k*4+1]=g.g*255;leafy[k*4+2]=g.b*255
    leafy[k*4+3]=255*ease(1.4,2.5,h)*(1-ease(.75,1.25,hypot(hx,hz)/4))*(f.biome[k]===11?.45:f.biome[k]===9?.6:1)
  }
  const land=matter('land',{bump:1,uniforms:{grit:{value:tex},ways:{value:wayMap}},
    vertexHead:'attribute vec3 dirt;varying vec3 vDirt,field,vUp;',
    vertex:'field=position;vDirt=dirt;vUp=normal;',
    head:`varying vec3 vDirt,field,vUp;uniform sampler2D grit;${ways}
      vec2 pip(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
      // Rounded stones: distance to the nearest edge, and a name for the stone.
      vec3 cobble(vec2 p){
        vec2 c=floor(p),f=fract(p),id=c;float a=9.,b=9.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 o=vec2(float(i),float(j)),q=o+.18+.64*pip(c+o)-f;float d=dot(q,q);
          if(d<a){b=a;a=d;id=c+o;}else if(d<b)b=d;
        }
        return vec3(sqrt(b)-sqrt(a),pip(id));
      }`,
    paint:`
      vec2 q=field.xz;float eye=length(vViewPosition),close=1.-smoothstep(18.,52.,eye);
      vec4 w=wayAt(q);float slope=normalize(vUp).y;
      float broad=texture2D(grit,q*.0068).r,n1=texture2D(grit,q*.031+.3).r,n2=texture2D(grit,q*.13).r,n3=texture2D(grit,q*.57+.6).r;
      // Turf: sun-dried and lush drifts, clumps, and short strokes of growth.
      vec3 turf=diffuseColor.rgb;
      turf=mix(turf,turf*vec3(1.24,1.08,.74),smoothstep(.46,.66,broad*.6+n1*.4)*.6);
      turf=mix(turf,turf*vec3(.62,.8,.62),smoothstep(.5,.7,n1*.55+n2*.45)*.6);
      float stroke=texture2D(grit,q*vec2(2.3,.9)+n2).r;
      turf*=.78+.3*n2+.24*(stroke-.4)*(1.-smoothstep(12.,60.,eye));
      vec3 bare=vDirt*(.72+.38*n2+.2*n3);
      // Thin soil shows on steep banks, laid in uneven beds.
      float bank=smoothstep(.87,.72,slope+(n1-.5)*.22+(n2-.5)*.08);
      float beds=texture2D(grit,vec2(dot(q,vec2(.011,.013)),field.y*.21+n1*.12)).r;
      vec3 cut=mix(bare*.78,vec3(.27,.235,.19),.4)*(.6+.8*beds);
      vec3 col=mix(turf,cut,bank);
      float lift=n2*.05+n3*.018+bank*beds*.16;
      // Beach, then a dark wet edge.
      float sand=1.-smoothstep(1.1,2.3,field.y+(n1-.5)*1.6);
      col=mix(col,vec3(.47,.38,.25)*(.8+.3*n2+.12*n3),sand);
      col*=mix(vec3(1.),vec3(.52,.55,.58),1.-smoothstep(.25,.85,field.y+(n2-.5)*.4));
      // The road: a worn bed, two ruts, a grassy crown and surviving paving.
      float edge=w.r+(n1-.5)*1.7+(n2-.5)*.9,way=1.-smoothstep(1.45,2.15,edge);
      if(edge<5.5){
        float s=abs(w.g),one=1.-smoothstep(.35,1.,abs(w.r-s));
        float rut=one*(exp(-pow((s-.74+(n1-.5)*.3)/.2,2.)));
        float mane=one*(1.-smoothstep(.12,.42,s+(n2-.42)*.85))*smoothstep(.4,.55,n1);
        vec3 bed=bare*mix(1.08,.98,n1);
        bed*=1.-.36*rut;bed=mix(bed,bed*vec3(1.13,1.1,1.04),exp(-pow((s-1.16)/.16,2.))*one*.7);
        lift+=way*(-.055*rut+.02*n3);
        if(close>0.){
          vec3 k=cobble(q*vec2(1.72,1.9)+(n2-.5)*.12);
          float laid=smoothstep(.45,.58,n1*.62+broad*.38+.1*k.z)*step(.16,k.y)*(1.-smoothstep(1.3,1.9,edge));
          float face=smoothstep(.05,.17,k.x)*laid*close;
          bed=mix(bed,mix(vec3(.3,.28,.26),vDirt,.36)*(.72+.5*k.z+.16*n3),face*.9);
          bed*=1.-.38*laid*close*(1.-smoothstep(.0,.07,k.x));
          lift+=face*.05*smoothstep(.05,.4,k.x);
          // Loose grit.
          vec3 g=cobble(q*7.3);float chip=step(.83,g.y)*smoothstep(.12,.3,g.x)*(1.-smoothstep(7.,20.,eye));
          bed=mix(bed,bed*(.75+.75*g.z),chip);lift+=chip*.012;
        }
        bed=mix(bed,turf*.86,mane*.8);
        // Trampled fringe: turf gives out in tongues.
        float fringe=(1.-smoothstep(2.,4.4,edge))*(1.-way);
        col=mix(col,mix(col*.8,bare,.55),fringe*smoothstep(.36,.6,n2*.6+n3*.4)*(1.-sand));
        col=mix(col,bed,way*(1.-sand*.35));
      }
      col*=1.-.6*w.b*vec3(1.,.93,.82);
      diffuseColor.rgb=col;
      relief=lift*(1.-smoothstep(16.,80.,eye))*.62;`})
  land.ways=wayMap;land.userData.bump=.5
  const cutsX=[0,56,112,168,224,280,336,392],cutsZ=[0,60,120,176,232,292]
  const tiles=[]
  for(let b=1;b<cutsZ.length;b++)for(let a=1;a<cutsX.length;a++){
    const x0=cutsX[a-1],x1=cutsX[a],z0=cutsZ[b-1],z1=cutsZ[b],w=x1-x0+1,h=z1-z0+1,p=[],no=[],co=[],di=[]
    let peak=-9
    const put=(i,j,drop)=>{
      const k=j*cols+i;p.push(i*2-width/2,f.height[k]-drop,j*2-depth/2);peak=max(peak,f.height[k])
      for(const [to,from] of [[no,normal],[co,tint],[di,dirt]])to.push(from[k*3],from[k*3+1],from[k*3+2])
      return p.length/3-1
    }
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++)put(i,j,0)
    const rim=[];for(let i=0;i<w-1;i++)rim.push([i,0]);for(let j=0;j<h-1;j++)rim.push([w-1,j]);for(let i=w-1;i>0;i--)rim.push([i,h-1]);for(let j=h-1;j>0;j--)rim.push([0,j])
    const hem=rim.map(([i,j])=>put(x0+i,z0+j,1.4))
    const grid=step=>{
      const ix=[],at=(i,j)=>j*w+i
      for(let j=0;j<h-1;j+=step)for(let i=0;i<w-1;i+=step)ix.push(at(i,j),at(i,j+step),at(i+step,j),at(i,j+step),at(i+step,j+step),at(i+step,j))
      for(let e=0;e<rim.length;e+=step){const o=(e+step)%rim.length,A=at(...rim[e]),B=at(...rim[o]);ix.push(A,B,hem[e],B,hem[o],hem[e])}
      return ix
    }
    const g=new T.BufferGeometry()
    for(const [key,list] of [['position',p],['normal',no],['color',co],['dirt',di]])g.setAttribute(key,new T.Float32BufferAttribute(list,3))
    const fine=grid(1),coarse=grid(2);g.setIndex([...fine,...coarse]);g.setDrawRange(0,fine.length);g.computeBoundingSphere()
    const mesh=new T.Mesh(g,land);mesh.name='High Road land';mesh.receiveShadow=true;scene.add(mesh)
    // Submerged tiles are never drawn.
    if(peak<-.2)mesh.visible=false
    else tiles.push({mesh,fine:fine.length,coarse:coarse.length,box:[x0*2-width/2,x1*2-width/2,z0*2-depth/2,z1*2-depth/2]})
  }

  // ---- Water --------------------------------------------------------------
  const bedBytes=new Uint8Array(n*4)
  for(let i=0;i<n;i++){bedBytes[i*4]=round(max(0,min(1,(f.height[i]+2)/30))*255);bedBytes[i*4+3]=255}
  const bed=f.bed=new T.DataTexture(bedBytes,cols,rows,T.RGBAFormat)
  bed.magFilter=bed.minFilter=T.LinearFilter;bed.needsUpdate=true
  const water=new T.ShaderMaterial({
    uniforms:{time:clock,noiseTex:{value:tex},bed:{value:bed},haze:{value:scene.fog.color},weather:{value:f.weather??=new T.Vector4()}},
    vertexShader:`varying vec3 p;uniform float time;
    void main(){p=position;p.y=.105*sin(dot(p.xz,vec2(.048,.083))-time*.82)
        +.047*sin(dot(p.xz,vec2(-.071,.102))-time*1.13);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p;uniform float time;uniform sampler2D noiseTex,bed;uniform vec3 haze;uniform vec4 weather;
    void main(){
      vec2 q=p.xz;float away=length(cameraPosition-p);
      float a=texture2D(noiseTex,q*vec2(.013,.034)+vec2(time*.002,-time*.004)).r;
      float b=texture2D(noiseTex,q*vec2(.051,.094)+vec2(-time*.003,time*.005)).r;
      float c=texture2D(noiseTex,q*vec2(.19,.31)+vec2(time*.011,-time*.007)).r;
      float w=cos(dot(q,vec2(.048,.083))-time*.82);
      float w2=cos(dot(q,vec2(-.071,.102))-time*1.13),calm=1.-smoothstep(40.,260.,away)*.75;
      vec3 n=normalize(vec3(((a-.5)*.2+(c-.5)*.1)*calm-.005*w+.003*w2,1.,((b-.5)*.27+(c-.5)*.12)*calm-.009*w-.005*w2));
      vec3 v=normalize(cameraPosition-p);
      float fr=pow(1.-max(dot(n,v),0.),4.);
      vec2 uv=q/vec2(${width}.,${depth}.)+.5;
      float inMap=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
      float floorY=mix(-12.,texture2D(bed,(clamp(uv,0.,1.)*vec2(${cols-1}.,${rows-1}.)+.5)/vec2(${cols}.,${rows}.)).r*30.-2.,inMap);
      float depth=max(0.,p.y-floorY),shallow=1.-smoothstep(.2,2.1,depth);
      float open=1.-.72*weather.x;
      vec3 deep=mix(vec3(.018,.12,.2),vec3(.03,.22,.29),a*.74+b*.26);
      vec3 col=mix(deep,vec3(.17,.4,.35)*(.83+.29*b),shallow*.8)*open;
      // Sky and haze lie on the water in soft bands.
      vec3 sky=mix(haze*.62,vec3(.17,.38,.56)*open,.55);
      float band=fr+(b-.5)*.34*calm+(c-.5)*.22*calm;
      col=mix(col,sky,smoothstep(.04,.5,band)*.3+smoothstep(.42,1.,band)*.38);
      vec3 sun=normalize(vec3(-.72,.42,-.49));
      float s=max(dot(reflect(-v,n),sun),0.);
      col+=mix(vec3(1.,.86,.6),vec3(.6,.8,1.),weather.x)*(smoothstep(.986,.995,s)*.85+pow(s,24.)*.12)*open;
      float lace=a*.4+b*.35+c*.25;
      float line=sin(depth*9.-time*.9+a*7.)*.5+.5;
      float foam=max((1.-smoothstep(.02,.2,depth+.4*(lace-.5))),(1.-smoothstep(.2,.8,depth))*smoothstep(.8,.97,line)*smoothstep(.46,.62,lace)*.5);
      col=mix(col,vec3(.8,.88,.85)*mix(open,1.,.25),foam*.6);
      gl_FragColor=vec4(mix(col,haze,1.-exp(-pow(away*.0036,2.))),1.);
      #include <colorspace_fragment>
    }`
  })
  // The grid is fine near the land and stretches toward the horizon.
  const count=mobile?72:120,sheet=new T.PlaneGeometry(2,2,count,count).rotateX(-PI/2),sp=sheet.attributes.position
  for(let i=0;i<sp.count;i++)for(const k of ['X','Z']){const v=sp['get'+k](i);sp['set'+k](i,Math.sign(v)*mix(abs(v)*420,1500,abs(v)**6))}
  const sea=new T.Mesh(sheet,water);sea.name='High Road water';sea.frustumCulled=false;scene.add(sea)

  // ---- Grass --------------------------------------------------------------
  // One patch of blades travels with the eye. Every root keeps its own place
  // in the world: the shader wraps it round the patch and seats it on the land.
  const tones=new T.DataTexture(leafy,cols,rows);tones.colorSpace=T.SRGBColorSpace;tones.magFilter=tones.minFilter=T.LinearFilter;tones.needsUpdate=true
  const levels=new T.DataTexture(f.height,cols,rows,T.RedFormat,T.FloatType);levels.needsUpdate=true
  const r=random(149),bladeP=[],bladeN=[],bladeC=[],bladeI=[],blades=mobile?5:6
  for(let i=0;i<blades;i++){
    const a=i*2.4+r()*.5,ca=cos(a),sa=sin(a),off=.05+.42*r(),h=.6+.4*r(),lean=.18+.42*r(),w=.045+.03*r(),at=bladeP.length/3
    for(const [t,s,l] of [[-.1,-1,.42],[-.1,1,.42],[.55,-.72,.9],[.55,.72,.9],[1,0,1.28]]){
      const x=off+t*t*lean,z=s*w;bladeP.push(ca*x-sa*z,t*h,sa*x+ca*z);bladeN.push(ca*.3,.92,sa*.3);bladeC.push(l,l,l)
    }
    bladeI.push(at,at+1,at+2,at+1,at+3,at+2,at+2,at+3,at+4)
  }
  const patch=new T.InstancedBufferGeometry()
  patch.setAttribute('position',new T.Float32BufferAttribute(bladeP,3));patch.setAttribute('normal',new T.Float32BufferAttribute(bladeN,3));patch.setAttribute('color',new T.Float32BufferAttribute(bladeC,3));patch.setIndex(bladeI)
  // Far tufts come first, so a high camera can leave the near ones out.
  const [farN,nearN,farS,nearS]=mobile?[2400,2400,52,20]:[6000,6000,82,26],seats=new Float32Array((farN+nearN)*4)
  for(let i=0;i<farN+nearN;i++){seats[i*4]=r();seats[i*4+1]=r();seats[i*4+2]=r();seats[i*4+3]=i<farN?farS:nearS}
  patch.setAttribute('seat',new T.InstancedBufferAttribute(seats,4));patch.instanceCount=farN+nearN
  const focus={value:new T.Vector2()}
  const meadow=matter('meadow',{side:T.DoubleSide,alphaTest:.01,flat:true,
    uniforms:{gale:clock,focus,ways:{value:wayMap},tones:{value:tones},levels:{value:levels},grit:{value:tex}},
    vertexHead:`attribute vec4 seat;uniform float gale;uniform vec2 focus;uniform sampler2D tones,grit;uniform highp sampler2D levels;${ways}
      vec3 rootAt;float grown;vec4 local;
      float high(ivec2 c){return texelFetch(levels,clamp(c,ivec2(0),ivec2(${cols-1},${rows-1})),0).r;}
      float landAt(vec2 p){
        vec2 g=(p+realm*.5)*.5,b=fract(g);ivec2 c=ivec2(floor(g));
        float x=high(c+ivec2(1,0)),z=high(c+ivec2(0,1));
        return b.x+b.y<1.?high(c)*(1.-b.x-b.y)+x*b.x+z*b.y:x*(1.-b.y)+z*(1.-b.x)+high(c+1)*(b.x+b.y-1.);
      }`,
    dye:`{
      vec2 rel=mod(seat.xy*seat.w-focus+seat.w*.5,seat.w)-seat.w*.5,p=focus+rel;
      local=texture2D(tones,(p/realm+.5)*vec2(${(cols-1)/cols},${(rows-1)/rows})+vec2(${.5/cols},${.5/rows}));
      vec4 w=wayAt(p);float n=texture2D(grit,p*.031+.3).r,m=texture2D(grit,p*.13).r;
      float far=step(${(nearS+1).toFixed(1)},seat.w),range=length(rel)/seat.w;
      float edge=w.r+(n-.5)*1.7+(m-.5)*.9;
      float fits=smoothstep(1.7,2.5,edge+(seat.z-.5)*.6);
      // Short growth survives between the ruts.
      float mane=(1.-smoothstep(.1,.3,abs(w.g)))*step(abs(w.r-abs(w.g)),.4)*step(.52,n)*step(.35,seat.z)*.45;
      float lush=smoothstep(.3,.62,n*.55+m*.45);
      grown=max(fits*mix(.55,1.2,lush)*(1.+.55*smoothstep(4.4,2.4,w.r)),mane)*step(.12+seat.z*.5,local.a+mane)*step(seat.z*.8,lush+.38);
      grown*=(1.-smoothstep(.33,.48,range))*mix(1.,smoothstep(.1,.24,range)*.4+.6,far)*mix(1.,.55,smoothstep(.2,.7,w.b));
      rootAt=vec3(p.x,landAt(p),p.y);
      vec3 tone=local.rgb*mix(vec3(.82,.95,.78),vec3(1.3,1.18,.82),fract(seat.z*7.3)*.7+(1.-lush)*.3);
      vColor=vec4(mix(local.rgb*.62,tone*1.12,smoothstep(.35,1.2,color.r))*(.84+.3*color.r),1.);
    }`,
    vertex:`{
      float turn=seat.z*39.,ct=cos(turn),st=sin(turn),far=step(${(nearS+1).toFixed(1)},seat.w);
      float tall=grown*mix(.3,.42,far)*(.7+.6*fract(seat.z*13.7)),wide=mix(.38,.95,far)*step(.02,grown);
      vec3 b=vec3(position.x*ct-position.z*st,position.y,position.x*st+position.z*ct);
      float beat=gale*1.7-rootAt.x*.33-rootAt.z*.2,bend=max(position.y,0.);
      b.xz+=bend*bend*(vec2(.16,.06)*sin(beat)+vec2(.05,.07)*sin(beat*2.6+turn)+.06);
      transformed=rootAt+vec3(b.x*wide,b.y*tall-.02,b.z*wide)*step(.02,grown);
    }`})
  meadow.tones=tones;meadow.levels=levels
  const grass=new T.Mesh(patch,meadow);grass.name='High Road grass';grass.frustumCulled=false;grass.receiveShadow=true;scene.add(grass)
  const ahead=new T.Vector3()
  return (time,hero,camera)=>{
    const eye=camera?.position??hero
    if(!eye)return
    for(const {mesh,fine,coarse,box} of tiles){
      const d=hypot(max(0,box[0]-eye.x,eye.x-box[1]),max(0,box[2]-eye.z,eye.z-box[3]))
      mesh.visible=d<520
      if(d>150)mesh.geometry.setDrawRange(fine,coarse);else mesh.geometry.setDrawRange(0,fine)
    }
    if(!camera)return
    camera.getWorldDirection(ahead);ahead.y=0;ahead.normalize()
    // Shift the patch forward, where it is seen.
    focus.value.set(eye.x+ahead.x*nearS*.3,eye.z+ahead.z*nearS*.3)
    const above=eye.y-f.ground(eye.x,eye.z)
    grass.visible=above<46
    patch.instanceCount=above>13?farN:farN+nearN
  }
}
