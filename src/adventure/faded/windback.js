// The windback: a wind-up beetle made from a broken windmill. Its shapes come
// from a CAD design (windback-shapes.js); here they get bones, paint and life.
import * as T from 'three'
import {toonUniforms} from '../../cast/toon.js'
import {shapes} from './windback-shapes.js'

const {sin,cos,abs,sqrt,PI,min,max,exp,atan2,acos,hypot,floor,sign}=Math
const RAD=PI/180,ease=x=>x*x*(3-2*x),hold=(x,a=0,b=1)=>min(b,max(a,x))
const WOOD=0,METAL=1,LENS=2,ENAMEL=3
const TALL=.87,STAND=.33,MID=-.06,THIGH=.185,SHIN=.44,REACH=.29
const HIPS=[[.262,.302,.19,32],[.3,.302,-.06,0],[.262,.302,-.29,-30]]
const EYE=new T.Vector3(.5,.2,.84).normalize(),ONE=new T.Vector3(1,1,1),UP=new T.Vector3(0,1,0)

function read(name,small){
  const [box,full,less]=shapes[name],raw=Uint8Array.from(atob(small?less:full),c=>c.charCodeAt(0)),v=new DataView(raw.buffer)
  const n=v.getUint16(0,true),t=v.getUint16(2,true),p=new Float32Array(n*3),I=new Uint16Array(t*3)
  for(let i=0;i<n*3;i++)p[i]=box[i%3]+(box[i%3+3]-box[i%3])*v.getUint16(4+i*2,true)/65535
  for(let i=0;i<t*3;i++)I[i]=n>255?v.getUint16(4+n*6+i*2,true):raw[4+n*6+i]
  return {p,I}
}

// Where the bones stand. The same numbers as in the design, in metres.
function rig(){
  const B={},root=new T.Group()
  const bone=(name,up,x,y,z)=>{const b=B[name]=new T.Bone();b.name=name;b.position.set(x,y,z);(up?B[up]:root).add(b);return b}
  bone('body',null,0,STAND,MID)
  bone('head','body',0,.084,.4);bone('feelL','head',.058,.1,.1);bone('feelR','head',-.058,.1,.1)
  bone('wingL','body',.06,.2,.215);bone('wingR','body',-.06,.2,.215)
  bone('key','body',0,.292,-.04);bone('big','body',0,.09,-.04)
  bone('front','body',.0945,.09,.1237);bone('back','body',-.0945,.09,-.2037)
  const legs=[]
  for(let i=0;i<6;i++){
    const [x,y,z,turn]=HIPS[i%3],s=i<3?1:-1,a=turn*RAD
    const hip=bone('hip'+i,'body',s*x,y-STAND,z-MID),knee=bone('knee'+i,'hip'+i,THIGH,0,0)
    hip.rotation.order='YZX'
    legs.push({hip,knee,x:s*(x+cos(a)*REACH),z:z+sin(a)*REACH,beat:(i%3+(i>2))%2*.5})
  }
  return {root,B,legs,bones:Object.values(B)}
}
// Bend a hip and a knee so that the foot stands at a point seen from the body.
function stepTo(leg,x,y,z){
  const h=leg.hip.position,dx=x-h.x,dy=y-h.y,dz=z-h.z,r=hypot(dx,dz)
  const d=hold(hypot(r,dy),SHIN-THIGH+.004,SHIN+THIGH-.004)
  const up=atan2(dy,r)+acos(hold((THIGH*THIGH+d*d-SHIN*SHIN)/(2*THIGH*d),-1,1))
  leg.hip.rotation.set(0,atan2(-dz,dx),up)
  leg.knee.rotation.z=atan2(dy-THIGH*sin(up),r-THIGH*cos(up))+PI/2-up
}

const brass=[.72,.45,.13],gold=[.86,.57,.17],bronze=[.27,.18,.13],copper=[.6,.31,.13],oak=[.42,.2,.075],dark=[.09,.055,.05],white=[1,1,1]
const shade=(c,k)=>[c[0]*k,c[1]*k,c[2]*k]
const plank=(x,y)=>shade(oak,[1,.8,1.14,.88,1.06][hold(floor(atan2(y,x)/PI*10),0,4)])
const spindle=(x,y)=>y>-.03||y<-.362?brass:oak

function build(small){
  const {root,B,legs,bones}=rig();for(const l of legs)stepTo(l,l.x,-STAND,l.z-MID)
  root.updateMatrixWorld(true)
  const cache={},M=new T.Matrix4(),L=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3(),N=new T.Vector3()
  function maker(rough){
    const pos=[],nor=[],out=[],col=[],kind=[],skin=[],idx=[]
    function put(name,bone,what,color,{at=[0,0,0],way,spin=0,flip=false,crease=35}={}){
      const {p,I}=cache[name+rough]??=read(name,rough),tris=I.length/3,F=new Float32Array(I.length),near=[]
      for(let f=0;f<tris;f++){
        const a=I[f*3]*3,b=I[f*3+1]*3,c=I[f*3+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
        F[f*3]=uy*vz-uz*vy;F[f*3+1]=uz*vx-ux*vz;F[f*3+2]=ux*vy-uy*vx
        for(let k=0;k<3;k++)(near[I[f*3+k]]??=[]).push(f)
      }
      Q.setFromAxisAngle(UP,spin);if(way)Q.setFromUnitVectors(UP,V.set(...way).normalize())
      L.compose(V.set(...at),Q,ONE);if(flip)L.premultiply(new T.Matrix4().makeScale(-1,1,1))
      M.multiplyMatrices(B[bone].matrixWorld,L)
      const turn=new T.Matrix3().getNormalMatrix(M),made=new Map(),limit=cos(crease*RAD),id=bones.indexOf(B[bone])
      for(let f=0;f<tris;f++){
        const fx=F[f*3],fy=F[f*3+1],fz=F[f*3+2],fl=hypot(fx,fy,fz)||1,mid=[0,1,2].map(k=>(p[I[f*3]*3+k]+p[I[f*3+1]*3+k]+p[I[f*3+2]*3+k])/3)
        const c=typeof color==='function'?color(...mid):color,three=[]
        for(let k=0;k<3;k++){
          const v=I[f*3+k];let nx=0,ny=0,nz=0,ox=0,oy=0,oz=0
          for(const g of near[v]){
            const gx=F[g*3],gy=F[g*3+1],gz=F[g*3+2];ox+=gx;oy+=gy;oz+=gz
            if((gx*fx+gy*fy+gz*fz)/(fl*(hypot(gx,gy,gz)||1))>limit){nx+=gx;ny+=gy;nz+=gz}
          }
          const l=hypot(nx,ny,nz)||1,key=v+'|'+[nx/l,ny/l,nz/l].map(q=>q.toFixed(2))+'|'+c
          let i=made.get(key)
          if(i===undefined){
            made.set(key,i=pos.length/3)
            V.set(p[v*3],p[v*3+1],p[v*3+2]).applyMatrix4(M);pos.push(V.x,V.y,V.z)
            N.set(nx,ny,nz).applyMatrix3(turn).normalize();nor.push(N.x,N.y,N.z)
            N.set(ox,oy,oz).applyMatrix3(turn).normalize();out.push(N.x,N.y,N.z)
            col.push(...c);kind.push(what);skin.push(id,0,0,0)
          }
          three.push(i)
        }
        idx.push(three[0],three[flip?2:1],three[flip?1:2])
      }
    }
    put('hull','body',METAL,bronze);put('belt','body',METAL,brass)
    put('collar','body',ENAMEL,white,{crease:50});put('head','head',METAL,brass,{crease:60})
    put('key','key',METAL,gold,{at:[0,.03,0]})
    if(!(rough&&!small)){
      put('crown','key',METAL,gold);put('big','big',METAL,gold)
      put('drum','body',METAL,copper,{at:[0,0,-.04]});put('tail','body',METAL,copper,{crease:60});put('smile','head',WOOD,dark);put('pinion','front',METAL,copper);put('pinion','back',METAL,copper,{spin:-20*RAD})
      const swell=a=>sign(cos(a))*(.5*abs(cos(a))+.5*sqrt(sqrt(max(0,1-sin(a)**4))))
      for(let i=0;i<24;i++){
        const a=(7.5+i*15)*RAD,z=-.416*sin(a);if(i>15&&i<20)continue
        put('rivet','body',METAL,gold,{at:[.308*swell(a),0,z],crease:89})
      }
    }
    for(const s of [1,-1]){
      const side=s>0?'L':'R',flip=s<0,hinge=[-.06,-.2,-.215]
      put('wing','wing'+side,WOOD,plank,{at:hinge,flip});put('trim','wing'+side,METAL,brass,{at:hinge,flip})
      put('feeler','feel'+side,METAL,gold,{flip,crease:80})
      const eye=[.084,.034,.166],way=EYE.toArray();put('bezel','head',METAL,gold,{at:eye,way,flip})
      if(rough&&!small)continue
      const from=pos.length;put('lens','head',LENS,white,{at:eye,way,flip,crease:80})
      // A lens keeps its own flat coordinates in place of a colour.
      const E=[s*.084,.414+.034,.34+.166],r=hypot(.84,.5)
      for(let i=from;i<pos.length;i+=3){
        const x=pos[i]-E[0],y=pos[i+1]-E[1],z=pos[i+2]-E[2],u=(x*s*.84-z*.5)/r
        const v=y*sqrt(1-EYE.y*EYE.y)-EYE.y*(x*s*EYE.x+z*EYE.z)/sqrt(1-EYE.y*EYE.y)
        col[i]=u/.054*.5+.5;col[i+1]=v/.054*.5+.5;col[i+2]=0
      }
      for(const [v,t] of [[-32,18],[-32,45],[-32,71],[31.5,26],[31.5,60]]){
        const w=.5*cos(v*RAD)+.5*sqrt(sqrt(1-sin(v*RAD)**4)),a=t*RAD
        put('rivet','wing'+side,METAL,gold,{at:[.002+(.28*w+.023)*cos(a)-.06,(.262*w+.023)*sin(a)-.2,-.392*sin(v*RAD)-.215],way:[cos(a),sin(a),v>0?-.2:.1],flip,crease:89})
      }
    }
    for(let i=0;i<6;i++){put('thigh','hip'+i,METAL,brass);put('shin','knee'+i,METAL,spindle,{crease:45})}
    const g=new T.BufferGeometry(),f=(a,n)=>new T.BufferAttribute(new Float32Array(a),n),w=new Uint8Array(skin.length)
    for(let i=0;i<w.length;i+=4)w[i]=255
    g.setAttribute('position',f(pos,3));g.setAttribute('normal',f(rough&&!small?out:nor,3))
    if(!(rough&&!small)){g.setAttribute('color',f(col,3));g.setAttribute('kind',f(kind,1))}
    g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(skin),4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4,true))
    g.setIndex(idx);g.boundingSphere=new T.Sphere(new T.Vector3(0,.45,0),1.7)
    return g
  }
  const body=maker(small),line=small?null:maker(true)
  return {body,line,triangles:(body.index.count+(line?line.index.count:0))/3,users:0}
}
const made=new Map()

const paintIt=`
  vec3 viewDir=normalize(vViewPosition),key=normalize(vec3(-.62,.75,.36));
  bool metal=vKind>.5&&vKind<1.5||vKind>2.5,lens=vKind>1.5&&vKind<2.5;
  float nl=dot(normal,key),facing=clamp(dot(normal,viewDir),0.,1.),glint=dot(normal,normalize(viewDir+key));
  float band=celBand(nl,-.02,.05),top=celBand(nl,.71,.05);
  vec3 shade=mix(vec3(.55,.51,.62),vec3(.97,.95,.95),band)+top*vec3(.09,.08,.06);
  shade*=1.+.13*smoothstep(-.6,.9,nl)-.05;
  if(metal){
    float sky=normal.y*.5+.5,shine=mix(.3,1.,vLit);
    shade=mix(vec3(.5,.42,.46),vec3(1.04),celBand(sky,.44,.07))+shine*(vec3(.8,.72,.5)*celBand(glint,.9,.03)+.22*celBand(sky,.86,.05));
  }
  outgoingLight=(outgoingLight*.3+diffuseColor.rgb*.68)*shade;
  if(lens){
    vec2 e=vColor.xy*2.-1.;float r=length(e);
    vec3 cold=mix(vec3(.95,.55,.25),vec3(.35,.2,.16),smoothstep(.1,.95,r))*(.75+.5*alert);
    vec3 warm=mix(vec3(1.,.95,.72),mix(vec3(1.,.66,.22),hue,.25),smoothstep(.15,1.,r));
    vec3 lamp=mix(cold,warm,vLit);
    lamp=mix(lamp,vec3(.12,.07,.08),(1.-celBand(length(e-vec2(-.12,-.06)),.4,.05))*.88);
    lamp+=(1.-celBand(length(e-vec2(.14,.24)),.17,.05))*mix(.35,1.,vLit);
    // The lid makes it look cross until its colour is back.
    float lid=celBand(e.y,mix(1.4,.3+.42*e.x,1.-vLit)-3.*down,.04);
    outgoingLight=mix(lamp,vec3(.2,.17,.16),lid);
  }
  float rim=(1.-celBand(facing,.239,.04))*smoothstep(-.24,.68,nl);
  outgoingLight+=vec3(1.,.86,.6)*rim*.2*mix(.35,1.,vLit);
  outgoingLight+=(hue*.9+.16)*vBrim;
`
function materials(tone){
  const u={hue:{value:tone},free:{value:0},alert:{value:0},flash:{value:0},ash:{value:0},down:{value:0}}
  const body=new T.MeshLambertMaterial({vertexColors:true})
  body.customProgramCacheKey=()=>'windback'
  body.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    s.vertexShader='attribute float kind;varying float vKind;varying vec3 vRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvKind=kind;vRest=position;')
    s.fragmentShader='varying float vKind;varying vec3 vRest;uniform vec3 hue;uniform float free,alert,flash,ash,down;float vLit,vBrim;\n'+toonUniforms.replace('uniform float toonPower;\nuniform vec3 shadowDye,rimDye;','')+s.fragmentShader
      .replace('#include <color_fragment>',`
        vec3 rich=vKind>2.5?hue*.8:vColor.rgb;
        float wave=.03*sin(vRest.x*21.+vRest.z*13.)+.018*sin(vRest.z*37.-vRest.x*11.);
        float rise=free*1.3-.14-vRest.y-wave;
        vLit=smoothstep(-.04,.04,rise);vBrim=exp(-rise*rise*420.)*step(.001,free);
        float grey=dot(rich,vec3(.34,.5,.16));
        vec3 dull=mix(vec3(grey)*vec3(1.16,.98,.86),vec3(.17,.142,.128),.34);
        diffuseColor.rgb=mix(vKind>2.5?dull*.78:dull,rich,vLit)+flash*.12;
        if(ash>0.){float gone=vRest.y+wave*2.-mix(-.2,${(TALL+.25).toFixed(2)},ash);if(gone<0.)discard;vBrim=max(vBrim,exp(-gone*gone*190.));}`)
      .replace('#include <opaque_fragment>',paintIt+'#include <opaque_fragment>')
  }
  const line=new T.MeshBasicMaterial({side:T.BackSide,color:0x251d38})
  line.customProgramCacheKey=()=>'windbackLine'
  line.onBeforeCompile=s=>{s.uniforms.ash=u.ash;s.fragmentShader='varying float vUp;uniform float ash;\n'+s.fragmentShader.replace('#include <color_fragment>',`if(ash>0.&&vUp<mix(-.2,${(TALL+.25).toFixed(2)},ash)+.13)discard;`)
    s.vertexShader='varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUp=position.y;').replace('#include <project_vertex>',`#include <project_vertex>
    // A little behind the body, or its simpler shape shows through.
    mvPosition.xyz*=1.+.03/length(mvPosition.xyz);gl_Position=projectionMatrix*mvPosition;
    vec3 way=normalize(normalMatrix*objectNormal);
    gl_Position.xy+=way.xy*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.)*min(.0055,.0016*gl_Position.w)*1.1;`)}
  return {u,body,line}
}

export function windback({hue=0x3f9f98,small=false}={}){
  const key=!!small;if(!made.has(key))made.set(key,build(key))
  const g=made.get(key);g.users++
  const look=materials(new T.Color(hue)),{root,B,legs,bones}=rig()
  for(const l of legs)stepTo(l,l.x,-STAND,l.z-MID)
  root.name='windback';root.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(bones),still=new T.Matrix4(),reach=new T.Sphere(new T.Vector3(0,.45,0),1.7),meshes=[]
  for(const [geometry,material] of [[g.body,look.body],[g.line,look.line]]){
    if(!geometry)continue
    const m=new T.SkinnedMesh(geometry,material);m.boundingSphere=reach;m.castShadow=material===look.body;m.bind(skeleton,still);root.add(m);meshes.push(m)
  }
  const back=new T.Quaternion(),foot=new T.Vector3(),{body,head,feelL,feelR,wingL,wingR,key:stem,big,front,back:rear}=B
  let last=0;const go=new Float64Array(3) // stride, key, gears
  return {root,tall:TALL,radius:.6,triangles:g.triangles,calls:meshes.length,
    pose({t=0,dt=0,move=0,wind=0,strike=0,hurt=0,free=0,alert=0,fall=0,ash=0}){
      look.u.ash.value=ash;look.u.down.value=fall;if(fall>0){t=last;dt*=1-fall;move=wind=strike=alert=0;hurt=max(0,1-fall*1.3)}else last=t
      const w=ease(hold(wind)),rush=strike>0&&strike<1?sin(PI*strike):0,joy=ease(hold((free-.7)/.3)),tick=.5+.5*sin(t*5.2)
      const busy=max(move,rush);go[0]=(go[0]+dt*(1.9*move+5.5*rush))%1;const stride=go[0]
      go[1]+=dt*(1.1*tick*(1-w)-11*w+19*rush+3*joy);go[2]+=dt*(.7+13*w+17*rush+2*joy)
      // The body sinks while it is wound, then the spring lets go.
      const shift=-.1*w*(1-rush)+.55*rush,shake=w*.006*sin(t*71)+hurt*.02*sin(t*48)
      body.position.set(shake,STAND+.008*sin(t*2.1)+.012*busy*abs(sin(stride*2*PI))-.075*w-.05*rush-.05*hurt+.07*joy*abs(sin(t*6)),MID+shift-.07*hurt)
      body.rotation.set(-.13*w+.2*rush*cos(PI*strike)+.07*rush-.16*hurt+.02*sin(t*1.7),0,.035*move*sin(stride*2*PI)+.19*rush*sin(strike*4*PI)+.05*hurt*sin(t*31)+.05*joy*sin(t*6))
      back.copy(body.quaternion).conjugate()
      const long=.13*move+.19*rush,high=.085*min(1,busy*1.6)
      for(let i=0;i<6;i++){
        const l=legs[i],p=(stride+l.beat)%1,up=p>.55?(p-.55)/.45:0,along=p>.55?-1+2*ease(up):1-2*p/.55
        const splay=1+.09*w+.05*hurt
        foot.set(l.x*splay,high*sin(PI*up),l.z*(1+.05*w)+along*long+shift).sub(body.position).applyQuaternion(back)
        stepTo(l,foot.x,foot.y,foot.z)
      }
      const open=hold(w*(1-.5*rush)+.42*rush+.7*joy+.14*hurt),flap=open*.03*sin(t*37)*w+.012*busy*sin(stride*4*PI)+joy*.08*sin(t*13)
      wingL.rotation.set(.52*open+flap,-.62*open,.2*open);wingR.rotation.set(.52*open+flap,.62*open,-.2*open)
      stem.rotation.y=go[1];big.rotation.y=go[2];front.rotation.y=rear.rotation.y=-2*go[2]
      head.rotation.set(.1*w-.12*alert+.14*rush+.18*hurt+.03*sin(t*1.3)-.14*joy,.1*sin(t*.6)*(1-busy)*(1-alert),.05*sin(t*.9)*(1-w)+.09*joy*sin(t*6))
      const f=.09*sin(t*2.7)+.06*busy*sin(stride*4*PI)-.35*alert*(1-w)+.75*w+.6*hurt
      feelL.rotation.set(-f,.1*sin(t*1.9),-.05-.12*sin(t*2.2));feelR.rotation.set(-f-.05*sin(t*3.1),-.1*sin(t*2.3),.05+.12*sin(t*2.5))
      look.u.free.value=hold(free);look.u.alert.value=max(alert,w);look.u.flash.value=hurt
    },
    dispose(){
      root.removeFromParent();skeleton.dispose();look.body.dispose();look.line.dispose()
      if(--g.users===0){g.body.dispose();g.line?.dispose();made.delete(key)}
    }}
}
