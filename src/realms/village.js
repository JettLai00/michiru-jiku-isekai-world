import * as T from 'three'
import {lightMap,ornament} from '../scenery/relics.js'
import {leafBeds} from './village-leaves.js'
import {villagers} from './village-folk.js'
import {wares} from '../shared/town-market.js'

const {PI,sin,cos,hypot,abs,min,max,floor}=Math,tau=2*PI
const oak=0x86432d,dark=0x502435,gold=0xffb952,cream=0xffdfad,red=0xca3240,teal=0x227b83,amber=0xffb943
const paint=[red,teal,0xf08935,0xa24d92,0x385687]
const generator=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

// Every wall, beam and tile in town shares one material. A corner carries
// [surface, along, across, seed] in metres, so grain and courses follow the
// real part instead of the world, and the whole street is a few draws.
export const surface={plain:0,plaster:1,timber:2,tile:3,rubble:4,brick:5,glass:6,slate:7,metal:8,boards:9,bark:10,cloth:11}
const S=surface
const kindOf=new Map([[oak,S.timber],[dark,S.timber],[gold,S.metal]])

const sunset='vec3(-.387,.193,-.901)'
const duskSky=`
vec3 duskSky(vec3 ray){
  vec3 sky=mix(vec3(1.,.41,.25),vec3(.36,.108,.36),smoothstep(.0,.43,ray.y));
  sky=mix(sky,vec3(.034,.029,.185),smoothstep(.23,.87,ray.y));
  return sky+vec3(1.,.47,.16)*exp(-5.*length(ray-${sunset}));
}`

// Tilt the normal along a height given in metres.
const bumpTool=`
vec3 bumped(vec3 n,float h){
  vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r=cross(b,n),q=cross(n,a);float d=dot(a,r);
  float lim=.62*max(length(a),length(b));
  vec3 v=abs(d)*n-sign(d)*(clamp(dFdx(h),-lim,lim)*r+clamp(dFdy(h),-lim,lim)*q);
  return dot(v,v)>0.?normalize(v):n;
}`

const surfaceTools=`
varying vec4 sf;uniform sampler2D grain;uniform float villageTime;
float relief=0.;vec3 ember=vec3(0.);
float fuzz(vec2 p){return texture2D(grain,p).r;}
float dice(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
${duskSky}
${bumpTool}
// Overlapping courses. The rounded or cut lower edge shows the next row.
float courses(vec2 q,vec2 size,float curve,float seed,inout vec3 c){
  vec2 g=q/size;float crisp=1.-smoothstep(.3,.85,max(fwidth(g.x),fwidth(g.y)));
  float row=floor(g.y);g.x+=.5*mod(row,2.)+.1*(dice(vec2(row,seed))-.5);
  float col=floor(g.x);vec2 f=vec2(fract(g.x)-.5,fract(g.y));
  float slip=dice(vec2(col+3.,row-seed));
  float lip=1.-curve*pow(2.*abs(f.x),2.)-.09*slip;
  float gap=f.y-lip,below=step(0.,gap);
  if(below>.5){row+=1.;col=floor(g.x+.5);}
  float id=dice(vec2(col+seed*17.,row));
  float tone=.62+.62*id;tone=id>.93?1.42:id<.07?.42:tone;
  float shade=mix(smoothstep(-.02,.2,f.y)*.5+.5,.42+.5*smoothstep(0.,.3,gap),below);
  shade*=mix(1.-.5*smoothstep(.44,.49,abs(f.x)),1.,below);
  c*=mix(.93,tone*shade,crisp);
  c=mix(c,c.gbr*.9+vec3(.03,.0,.0),(slip-.5)*.22*crisp);
  relief=crisp*((1.-below)*(.007+f.y*.013+.004*slip)-.005*smoothstep(.42,.49,abs(f.x))*(1.-below));
  return crisp;
}`

const surfacePaint=`
{
  vec3 c=diffuseColor.rgb;float kind=floor(sf.x+.5);vec2 q=sf.yz;float seed=sf.w;
  float close=1.-smoothstep(16.,46.,length(vViewPosition));
  if(kind==1.){
    // Lime plaster over wattle: trowel marks, rain runs, rising damp, hair
    // cracks and a few places where the coat has let go.
    vec2 s=q+seed*vec2(7.3,3.1);
    float a=fuzz(s*.047),b=fuzz(s*.21),f=fuzz(s*1.1),run=fuzz(vec2(s.x*.42,s.y*.021));
    c*=.90+.32*a;c=mix(c,c*vec3(1.07,.93,.80),smoothstep(.45,.7,b));
    c*=1.-.36*smoothstep(.54,.76,run)*(.45+.55*b);
    float damp=smoothstep(1.75,.35,q.y+1.5*(b-.5));
    c=mix(c,vec3(.27,.235,.17)*(.7+.6*b),damp*.62);
    float crack=smoothstep(.012,.003,abs(fuzz(s*.115+.37)-.5))*smoothstep(.5,.62,a);
    float loose=smoothstep(.655,.675,a*.64+b*.36+.03*(f-.5));
    vec2 k=q/vec2(.27,.088);k.x+=.5*mod(floor(k.y),2.);vec2 kf=abs(fract(k)-.5);
    float joint=smoothstep(.43,.47,kf.x)+smoothstep(.36,.44,kf.y);
    vec3 brick=mix(vec3(.39,.135,.075)*(.65+.6*dice(floor(k)+seed)),vec3(.42,.33,.25),min(1.,joint));
    c=mix(c*(1.-.45*crack*close),brick,loose*(.4+.6*close));
    // Lantern light from the street washes the lower walls.
    ember=c*vec3(.30,.155,.05)*(.45+.75*smoothstep(6.5,.6,q.y));
    relief=(b*.012+f*.005-crack*.006)*(1.-loose)-loose*(.02+.006*min(1.,joint));
  }else if(kind==2.||kind==9.){
    float L=max(seed,.01),z=fract(L*37.17)*19.;
    float broad=fuzz(vec2(q.x*.055+z,q.y*.62+z)),fine=fuzz(vec2(q.x*.21-z,q.y*2.7+z));
    float check=smoothstep(.40,.33,fuzz(vec2(q.x*.045+z*.7,q.y*1.15-z)));
    if(kind==9.){
      // Painted boards, worn back to the grain at their edges.
      float w=q.y/.155,j=abs(fract(w)-.5),id=dice(vec2(floor(w),floor(z)));
      float worn=smoothstep(.56,.68,broad*.6+fine*.4+.2*smoothstep(.38,.5,j));
      c*=.72+.34*id+.24*(fine-.5);
      c=mix(c,vec3(.30,.19,.115)*(.6+.8*fine),worn*.85);
      float seam=smoothstep(.455,.49,j);c*=1.-.62*seam;relief=-.008*seam+fine*.003-worn*.002;
    }else{
      c*=.86+.70*broad+.42*(fine-.5);
      c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(1.42,1.27,1.12),.30*smoothstep(.45,.7,fuzz(vec2(q.x*.03,z))));
      c*=1.-.5*check;ember=c*vec3(.16,.08,.025);
      relief=fine*.002+broad*.004-check*.004;
      // Oak pegs hold each joint.
      vec2 e=vec2(min(abs(q.x),abs(L-q.x))-.15,abs(q.y)-.028);float peg=smoothstep(.026,.019,length(e))*step(1.7,L);
      c=mix(c,vec3(.25,.145,.085),peg*close);relief+=peg*.009*close;
    }
  }else if(kind==3.||kind==7.){
    float a=fuzz(q*.045+seed),b=fuzz(q*.17+seed*1.7),f=fuzz(q*.9);
    vec3 base=c;float crisp=kind==3.?courses(q,vec2(.2,.27),.34,seed,c):courses(q,vec2(.27,.25),.10,seed,c);
    c*=.74+.5*a;
    // Soot, pale lichen rosettes, then moss that holds on in the damp courses.
    c=mix(c,vec3(.58,.55,.37)*(.7+.5*f),smoothstep(.61,.68,b*.7+f*.3)*.5);
    float moss=smoothstep(.555,.68,a*.55+b*.45+.05*(f-.5)+.045*smoothstep(3.,5.6,q.y));
    c=mix(c,mix(vec3(.10,.135,.028),vec3(.27,.30,.06),f)*(.65+.6*b),moss*.78);
    relief=mix(relief,relief*.5+b*.016+f*.012,moss);
  }else if(kind==4.){
    vec2 g=q/vec2(.46,.27);float row=floor(g.y+.18*fuzz(q*.12));g.x+=.37*row+.5*dice(vec2(row,3.));
    float col=floor(g.x),id=dice(vec2(col,row));vec2 f=abs(vec2(fract(g.x),fract(g.y+.18*fuzz(q*.12)))-.5);
    float edge=max(f.x*1.02,f.y)+.13*f.x*f.y*4.,b=fuzz(q*.32+id);
    float gap=smoothstep(.41,.5,edge+.09*(b-.5));
    c=mix(c*(.62+.62*id)*mix(vec3(1.),vec3(1.1,.95,.8),fract(id*7.))*(.65+.7*b),vec3(.16,.115,.10),gap*.85);
    c=mix(c,vec3(.12,.15,.045),smoothstep(.55,.7,fuzz(q*.13+.6)+.18*smoothstep(.7,-.1,q.y))*.7);
    relief=(1.-gap)*(.03+.014*b);
  }else if(kind==5.){
    vec2 k=q/vec2(.24,.082);k.x+=.5*mod(floor(k.y),2.);vec2 kf=abs(fract(k)-.5);
    float crisp=1.-smoothstep(.3,.8,fwidth(k.y)),joint=min(1.,smoothstep(.43,.47,kf.x)+smoothstep(.33,.43,kf.y))*crisp,b=fuzz(q*.3+seed);
    c=mix(c*mix(1.,.6+.75*dice(floor(k)+seed),crisp)*(.7+.6*b),vec3(.40,.31,.25),joint*.75);
    c*=mix(1.,.45,smoothstep(.5,.72,fuzz(vec2(q.x*.3+seed,q.y*.05))));relief=-joint*.008+b*.006;
  }else if(kind==6.){
    // A lit room behind old, slightly uneven panes.
    vec2 half_=c.xy;float lit=c.z,id=seed;
    vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz,N=normalize((vec4(vNormal,0.)*viewMatrix).xyz),V=normalize(wp-cameraPosition);
    vec3 side=normalize(cross(vec3(0.,1.,0.),N));
    vec2 pane=q/vec2(.21,.25);vec2 pf=abs(fract(pane+.5)-.5);
    float lead=smoothstep(.055,.03,min(pf.x*.21,pf.y*.25)*6.)*(1.-smoothstep(9.,24.,length(vViewPosition)));
    vec2 wob=vec2(dice(floor(pane+.5)+id),dice(floor(pane+.5)-id))-.5;
    vec3 r=normalize(vec3(dot(V,side),V.y,max(.06,-dot(V,N)))+vec3(wob*.07,0.));
    vec2 room=half_+vec2(.85,.62);float D=1.9+.9*fract(id*5.3);
    vec2 tw=(sign(r.xy)*room-q)/(sign(r.xy)*max(abs(r.xy),1e-3));float t=min(D/r.z,min(tw.x,tw.y));
    vec3 h=vec3(q,0.)+r*t;
    vec3 lamp=vec3((fract(id*9.7)-.5)*room.x,room.y*.45,D*.55);
    float glow=1./(.42+dot(h-lamp,h-lamp)*.8);
    vec3 wall=mix(vec3(.88,.46,.20),vec3(.72,.42,.28),fract(id*3.1));
    if(t<D/r.z-.001){wall*=tw.x<tw.y?.74:(r.y<0.?.36:.55);}
    else{
      // Shelves, a dresser and framed pictures on the back wall.
      float shelf=step(abs(fract(h.y*1.9+id)-.5),.045)*step(.0,h.y+.2);
      float jars=step(.42,dice(vec2(floor(h.x*7.),floor(h.y*1.9+id+.5))))*step(fract(h.y*1.9+id+.5),.36)*step(abs(fract(h.x*7.)-.5),.34);
      float chest=step(h.y,-room.y*.32)*step(abs(h.x-(fract(id*13.)-.5)*room.x),room.x*.5);
      wall=mix(wall,vec3(.24,.10,.05),max(chest*.9,max(shelf*.8,jars*.55)*step(.35,fract(id*21.))));
    }
    vec3 L=lamp-vec3(q,0.);float bulb=length(L-r*max(0.,dot(L,r)));
    vec3 inside=wall*vec3(1.35,.74,.27)*(glow*1.15+.2)+vec3(1.,.50,.12)*(exp(-bulb*bulb*90.)*2.2+.42*exp(-bulb*3.));
    // Curtains hang just behind the glass.
    vec2 cu=q+r.xy/r.z*.1;float open=half_.x*(.48+.3*fract(id*17.)+.1*cu.y/half_.y),drape=smoothstep(-.012,.012,abs(cu.x)-open)*step(.22,fract(id*29.));
    float fold=.62+.38*sin(cu.x*46.+sin(cu.y*3.+id)*1.2);
    vec3 cloth=mix(vec3(.86,.43,.20),mix(vec3(.72,.15,.10),vec3(.95,.66,.36),fract(id*41.)),.8);
    inside=mix(inside,cloth*vec3(1.2,.68,.30)*fold*(.44+.55*glow),drape);
    float cosV=clamp(-dot(V,N),0.,1.),fres=.035+.6*pow(1.-cosV,4.);
    vec3 R=reflect(V,normalize(N+side*wob.x*.05+vec3(0.,wob.y*.05,0.)));
    ember=(inside*lit+vec3(.03,.017,.03))*(1.-fres)+duskSky(R)*fres*.62;
    ember=mix(ember,vec3(.035,.02,.018),lead*.9);
    c=vec3(.02);
  }else if(kind==8.){
    float b=fuzz(q*.6+seed);c*=.62+.7*b;c=mix(c,vec3(.12,.24,.19),smoothstep(.6,.76,b)*.6);relief=b*.003;
  }else if(kind==10.){
    float a=fuzz(vec2(q.y*.9,q.x*.12)+seed),b=fuzz(vec2(q.y*2.2,q.x*.5)+seed);
    float crack=smoothstep(.0,.12,abs(a-.5+.3*(b-.5)));
    c*=(.32+.78*crack)*(.7+.6*b);c=mix(c,vec3(.16,.18,.05),smoothstep(.55,.7,fuzz(q*.2+seed))*smoothstep(2.4,.2,q.x)*.7);
    relief=crack*.028+b*.012;
  }else if(kind==11.){
    float b=fuzz(q*.35+seed),t=.5+.5*sin(q.x*260.)*sin(q.y*260.);
    c*=.72+.5*b;c*=1.-.12*t*close;relief=b*.012;
  }
  diffuseColor.rgb=max(c,vec3(0.));
}`

export function townMaterial({clock,tex}){
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.userData.bump=.55
  m.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex};s.uniforms.villageTime=clock
    s.vertexShader='attribute vec4 surf;varying vec4 sf;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsf=surf;')
    s.fragmentShader=s.fragmentShader
      .replace('void main() {',surfaceTools+'\nvoid main() {')
      .replace('#include <color_fragment>','#include <color_fragment>\n'+surfacePaint)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(sf.x>.5)normal=bumped(normal,relief*(1.-smoothstep(24.,70.,length(vViewPosition))));')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ember;')
  }
  m.customProgramCacheKey=()=>'lanternwick-town'
  return m
}

// Collects parts into one buffer. Boxes know their own length, so timber
// grain runs down every beam. `at` moves the workbench.
export function mason(rnd=generator(911)){
  const p=[],n=[],c=[],s=[],idx=[],tint=new T.Color(),e=new T.Euler(),M=new T.Matrix4(),v=new T.Vector3()
  let ox=0,oy=0,oz=0,ca=1,sa=0,yaw=0,flat=false
  const rgb=k=>k?.isColor?tint.copy(k):Array.isArray(k)?tint.setRGB(...k):tint.set(k)
  const world=(x,y,z)=>[ox+x*ca+z*sa,oy+y,oz-x*sa+z*ca]
  function vert(x,y,z,nx,ny,nz,kind,u,w,seed,f=1){
    p.push(ox+x*ca+z*sa,oy+y,oz-x*sa+z*ca);n.push(nx*ca+nz*sa,ny,-nx*sa+nz*ca)
    c.push(tint.r*f,tint.g*f,tint.b*f);s.push(kind,u,w,seed);return p.length/3-1
  }
  function at(x=0,y=0,z=0,a=0){ox=x;oy=y;oz=z;ca=cos(a);sa=sin(a);yaw=a;flat=false}
  // Work on a wall plane. Local z points out of the wall, and the hidden
  // backs of anything fixed to it are left out.
  function within(x,y,z,a,fn){
    const keep=[ox,oy,oz,yaw,flat],[u,h,w]=world(x,y,z);at(u,h,w,yaw+a);flat=true;fn()
    at(...keep);flat=keep[4]
  }
  function box(kind,color,x,y,z,w,h,d,rz=0,ry=0,rx=0){
    rgb(color)
    const size=[w,h,d],turned=rz||ry||rx
    if(turned)M.makeRotationFromEuler(e.set(rx,ry,rz,'YZX'))
    const grain=kind===S.timber||kind===S.boards,L=grain?max(w,h,d)*(1+.004*rnd()):rnd()*9,long=size.indexOf(max(w,h,d)),f=grain?.86+.28*rnd():1
    for(let i=0;i<3;i++)for(const q of [-1,1]){
      if(flat&&!turned&&i===2&&q<0)continue
      const j=(i+1)%3,k=(i+2)%3,b=p.length/3,N=[0,0,0];N[i]=q
      if(turned)v.set(...N).transformDirection(M).toArray(N)
      for(const [g,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const o=[0,0,0];o[i]=q*size[i]/2;o[j]=g*size[j]/2;o[k]=t*size[k]/2
        let u,r
        if(grain){const l=j===long?j:k===long?k:-1;if(l<0){u=.4+o[j]*.15;r=o[k]}else{u=o[l]+size[l]/2;r=o[l===j?k:j]}}
        else if(i===1){u=o[0]+x;r=o[2]+z}else{u=o[i===0?2:0]+(i===0?z:x)+i*3.7;r=o[1]+y}
        if(turned)v.set(...o).applyMatrix4(M).toArray(o)
        vert(x+o[0],y+o[1],z+o[2],...N,kind,u,r,L,f)
      }
      if(q>0)idx.push(b,b+1,b+2,b,b+2,b+3);else idx.push(b,b+2,b+1,b,b+3,b+2)
    }
  }
  // A squared beam between two points on the current plane, lying in z.
  // Follow the lie of the land from corner `from` on.
  const settle=(from,lift)=>{for(let i=from*3;i<p.length;i+=3)p[i+1]+=lift(p[i],p[i+2])}
  const brace=(color,x,y,u,w,z,t,d)=>box(S.timber,color,(x+u)/2,(y+w)/2,z,hypot(u-x,w-y),t,d,Math.atan2(w-y,u-x))
  function add(kind,color,g,x=0,y=0,z=0,rz=0,ry=0,rx=0,su=1,sw=1){
    rgb(color)
    if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);if(ry)g.rotateY(ry)
    const P=g.attributes.position,Q=g.attributes.normal,U=g.attributes.uv,b=p.length/3,seed=rnd()*9
    for(let i=0;i<P.count;i++)vert(x+P.getX(i),y+P.getY(i),z+P.getZ(i),Q.getX(i),Q.getY(i),Q.getZ(i),kind,U?U.getY(i)*su:0,U?U.getX(i)*sw:0,kind===S.timber?su:seed)
    if(g.index)for(const i of g.index.array)idx.push(i+b);else for(let i=0;i<P.count;i++)idx.push(i+b)
    g.dispose()
  }
  function pane(x,y,z,w,h,lit){
    tint.setRGB(w/2,h/2,lit);const b=p.length/3,seed=rnd()
    for(const [g,t] of [[-1,-1],[1,-1],[1,1],[-1,1]])vert(x+g*w/2,y+t*h/2,z,0,0,1,S.glass,g*w/2,t*h/2,seed)
    idx.push(b,b+1,b+2,b,b+2,b+3)
  }
  function tri(kind,color,a,b,d,seed=rnd()*9){
    rgb(color);const N=v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new T.Vector3(d[0]-a[0],d[1]-a[1],d[2]-a[2])).normalize().toArray(),k=p.length/3
    for(const q of [a,b,d])vert(...q,...N,kind,q[0]+q[2],q[1]+4,seed)
    idx.push(k,k+1,k+2)
  }
  // A curved skin over a unit square. `uv` gives metres along and down.
  function sheet(kind,color,nu,nw,point,uv,flip=false,seed=rnd()*9,shade){
    rgb(color);const b=p.length/3,E=.004
    for(let i=0;i<=nu;i++)for(let j=0;j<=nw;j++){
      const a=i/nu,d=j/nw,q=point(a,d),a0=point(max(0,a-E),d),a1=point(min(1,a+E),d),d0=point(a,max(0,d-E)),d1=point(a,min(1,d+E))
      const x1=a1[0]-a0[0],y1=a1[1]-a0[1],z1=a1[2]-a0[2],x2=d1[0]-d0[0],y2=d1[1]-d0[1],z2=d1[2]-d0[2]
      let nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;const l=(flip?-1:1)/(hypot(nx,ny,nz)||1)
      const [u,w]=uv(a,d);vert(...q,nx*l,ny*l,nz*l,kind,u,w,seed,shade?.(a,d)??1)
      if(i&&j){const k=b+i*(nw+1)+j,o=k-nw-1;flip?idx.push(o-1,o,k,o-1,k,k-1):idx.push(o-1,k,o,o-1,k-1,k)}
    }
  }
  function tube(kind,color,path,radius,sides=7,seed=rnd()*9){
    rgb(color);const start=p.length/3,last=path.length-1,A=new T.Vector3(),B=new T.Vector3(),U=new T.Vector3(1,.13,.07);let run=0
    path.forEach((q,i)=>{
      A.fromArray(path[min(last,i+1)]).sub(v.fromArray(path[max(0,i-1)])).normalize();B.copy(A).cross(U).normalize();U.copy(B).cross(A).normalize()
      if(i)run+=hypot(q[0]-path[i-1][0],q[1]-path[i-1][1],q[2]-path[i-1][2])
      for(let j=0;j<=sides;j++){
        const a=tau*j/sides,r=radius(i/last,a),x=U.x*cos(a)+B.x*sin(a),y=U.y*cos(a)+B.y*sin(a),z=U.z*cos(a)+B.z*sin(a)
        vert(q[0]+x*r,q[1]+y*r,q[2]+z*r,x,y,z,kind,run,a*.32,kind===S.timber?9:seed)
        if(i&&j){const k=start+i*(sides+1)+j,o=k-sides-1;idx.push(o-1,o,k,o-1,k,k-1)}
      }
    })
  }
  function mesh(name,material,cast=true){
    const g=new T.BufferGeometry()
    for(const [key,a,size] of [['position',p,3],['normal',n,3],['color',c,3],['surf',s,4]])g.setAttribute(key,new T.Float32BufferAttribute(a,size))
    g.setIndex(idx)
    const o=new T.Mesh(g,material);o.name=name;o.castShadow=o.receiveShadow=cast
    return o
  }
  return {at,within,world,settle,get corners(){return p.length/3},box,brace,add,pane,tri,sheet,tube,mesh,rnd,get size(){return idx.length/3}}
}

// The older props speak in short words. Translate them for the mason.
function kit(root,materials,cast=true,shared){
  const solid=shared||mason(),light=mason()
  const k={
    solid,light,
    add(type,color,g,...a){type==='light'?light.add(0,color,g,...a):solid.add(kindOf.get(color)??0,color,g,...a)},
    b:(color,x,y,z,w,h,d,...rot)=>solid.box(kindOf.get(color)??0,color,x,y,z,w,h,d,...rot),
    l:(color,x,y,z,w,h,d,...rot)=>light.box(0,color,x,y,z,w,h,d,...rot),
    c:(color,x,y,z,r,t,h,n=12,...rot)=>k.add('solid',color,new T.CylinderGeometry(t,r,h,n),x,y,z,...[...rot,0,0,0].slice(0,3),h,r*6),
    o:(color,x,y,z,w,h,d)=>k.add('solid',color,new T.IcosahedronGeometry(1,1).scale(w,h,d),x,y,z),
    r(color,a,b,r,t=r,n=7){solid.tube(kindOf.get(color)??0,color,[a,b],q=>r+(t-r)*q,n)},
    rod(type,color,a,b,r,t=r,n=7){(type==='light'?light:solid).tube(type==='light'?0:kindOf.get(color)??0,color,[a,b],q=>r+(t-r)*q,n)},
    box:(type,color,w,h,d,...a)=>k.add(type,color,new T.BoxGeometry(w,h,d),...a),
    gem:(t,color,w,h,d,...a)=>k.add(t,color,new T.OctahedronGeometry(1).scale(w,h,d),...a),
    ring:(t,color,r,b,...a)=>k.add(t,color,new T.TorusGeometry(r,b,7,max(18,Math.ceil(Math.sqrt(r)*40))),...a),
    turn:(t,color,q,...a)=>k.add(t,color,new T.LatheGeometry(q.map(([r,y])=>new T.Vector2(r,y)),28),...a),
    plaque(t,color,outline,d,b,...a){
      const g=new T.ExtrudeGeometry(new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y))),{depth:d,bevelEnabled:b>0,bevelSegments:1,bevelThickness:b,bevelSize:b})
      k.add(t,color,g.translate(0,0,-d/2),...a)
    },
    finish(name='Town piece'){
      if(solid.size&&!shared)root.add(solid.mesh(name,materials.solid,cast))
      if(light.size){const o=light.mesh(name+' • light',materials.light,false);root.add(o);k.glowing=o}
    }
  }
  return k
}

function dusk({scene,clock,tex}){
  const mat=new T.ShaderMaterial({uniforms:{clock,tex:{value:tex}},depthWrite:false,side:T.BackSide,
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*d,1.)).xyww;}',
    fragmentShader:`
      varying vec3 d;uniform sampler2D tex;uniform float clock;
      void main(){
        vec3 ray=normalize(d);
        vec2 p=ray.xz/(max(ray.y,0.)+.08)*vec2(.06,.18)+clock*.00076;
        float n=texture2D(tex,p).r*.64+texture2D(tex,3.7*p).r*.27+texture2D(tex,12.*p).r*.09;
        float r=length(ray-normalize(vec3(-.43,.214,-1.)));
        vec3 sky=mix(vec3(1.,.41,.25),vec3(.36,.108,.36),smoothstep(.0,.43,ray.y));
        sky=mix(sky,vec3(.034,.029,.185),smoothstep(.23,.87,ray.y));
        sky=mix(sky,vec3(1.,.48,.255),smoothstep(.495,.72,n)*smoothstep(.0,.14,ray.y)*.83);
        sky+=vec3(1.,.47,.16)*exp(-5.*r)+vec3(1.,.42,.46)*(1.-smoothstep(.064,.066,r));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`})
  const dome=new T.Mesh(new T.SphereGeometry(1,32,16),mat)
  dome.name='Dusk';dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome)
}

function paperLights({scene,clock,tex},lamps){
  const shape=[[.229,-.49],[.306,-.402],[.346,-.224],[.361,0],[.346,.224],[.306,.402],[.229,.49]]
  const g=new T.LatheGeometry(shape.map(([x,y])=>new T.Vector2(x,y)),16)
  const m=new T.MeshBasicMaterial()
  m.onBeforeCompile=shader=>{
    shader.uniforms.villageTime=clock
    shader.uniforms.fibre={value:tex}
    const vary='varying vec3 skinP;varying float glint,wick;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      skinP=position;
      vec3 center=instanceMatrix[3].xyz;
      wick=dot(center,vec3(.728,1.05,.391));
      glint=dot(normal,normalize(cameraPosition-center));
    `)
    shader.fragmentShader=vary+`uniform float villageTime;uniform sampler2D fibre;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float h=skinP.y,a=atan(skinP.x,skinP.z);
      float w=max(.002,fwidth(h));
      float speckle=texture2D(fibre,vec2(a*.3183099,h)).r;
      float flame=.971+.051*cos(1.54*villageTime+wick)+.023*sin(4.5*villageTime+wick*.61);
      float halo=smoothstep(.03,.967,glint)*(1.-smoothstep(.061,.541,abs(h)));
      float rib=abs(fract(14.*h+.52)-.5);
      vec3 dye=diffuseColor.rgb*vec3(.68,.358,.22);
      vec3 light=mix(dye,diffuseColor.rgb*vec3(1.46,1.34,1.)+vec3(.264,.139,.037),halo*flame);
      light*=.81+.371*speckle;
      light*=1.-.28*(1.-smoothstep(.02,.108,rib))*(1.-smoothstep(.023,.077,w));
      // A four-point clock star printed on each of the four panels.
      vec2 uv=abs(vec2(fract(a*.63661977+.5)-.5,h/.562));
      float d=uv.x+uv.y*.668+9.31*uv.x*uv.y;
      float line=1.-smoothstep(.012,.019+w,abs(d-.229));
      float badge=1.-smoothstep(.082,.097+w,d);
      float pinstripe=abs(abs(h)-.377);
      float ink=max(max(line,badge),1.-smoothstep(.009,.014+w,pinstripe));
      diffuseColor.rgb=mix(light,vec3(.259,.045,.021),ink*.885*(1.-smoothstep(.026,.079,w)));
    `)
  }
  const bulbs=new T.InstancedMesh(g,m,lamps.length),matrix=new T.Matrix4()
  bulbs.name='The clockmaker’s lanterns'
  lamps.forEach(([x,y,z,h,tint],i)=>{
    bulbs.setMatrixAt(i,matrix.makeScale(h,h,h).setPosition(x,y,z))
    bulbs.setColorAt(i,new T.Color(tint))
  })
  scene.add(bulbs)
}


// Rounded setts in uneven rows, grown once as a tiling height field.
// Red is height, green the stone's own number, blue its grit.
function settMap(size){
  const N=22,data=new Uint8Array(size*size*4),spot=[],r=generator(4021)
  for(let i=0;i<N*N;i++)spot.push([(floor(i/N)%2?.5:0)+(r()-.5)*.46,(r()-.5)*.34,r(),.86+.3*r()])
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size*N,v=y/size*N,iu=floor(u),iv=floor(v);let a=9,b=9,id=0
    for(let j=-1;j<=1;j++)for(let i=-2;i<=1;i++){
      const s=spot[((iv+j+N)%N)*N+(iu+i+N)%N],dx=abs(iu+i+.5+s[0]-u),dy=abs(iv+j+.5+s[1]-v)*1.12
      const d=Math.sqrt(Math.sqrt(dx*dx*dx*dx+dy*dy*dy*dy)*.6+(dx*dx+dy*dy)*.4)*s[3]
      if(d<a){b=a;a=d;id=s[2]}else if(d<b)b=d
    }
    const e=min(1,max(0,(b-a-.035)/.3)),k=(y*size+x)*4
    data[k]=255*Math.sqrt(e*(2-e));data[k+1]=255*id;data[k+2]=255*r();data[k+3]=255
  }
  const t=new T.DataTexture(data,size,size)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true
  return t
}

// Streets, trodden verges and meadow. How far each spot lies from the paving
// is a small picture, so the ground needs few triangles and keeps a crisp edge.
function streets({scene,ground,trail,sites,tex,mobile},lamps){
  const W=272,H=328,way=new Uint8Array(W*H*4)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=(i+.5)/2-68,z=(j+.5)/2-64
    const d=min(trail(x,z),hypot(x,z-20)-7,abs(x)+max(0,-5-z,z-20),...sites.map(s=>hypot(x-s.x,z-s.z)-2))
    const k=(j*W+i)*4;way[k]=255*min(1,max(0,(d+1)/7))
    let warm=0;for(const [u,h,v,s] of lamps){const q=(u-x)**2+(v-z)**2;if(q<49){const y=h-ground(x,z);warm+=s*y/Math.pow(q+y*y,1.5)*2.3*(1-q/49)}}
    way[k+1]=255*min(1,warm);way[k+3]=255
  }
  const ways=new T.DataTexture(way,W,H);ways.magFilter=ways.minFilter=T.LinearFilter;ways.needsUpdate=true
  // The square is level. Only the hill and the shore need a fine mesh.
  const line=(a,b,step)=>{const q=[a];while(q.at(-1)<b-.01)q.push(min(b,q.at(-1)+step(q.at(-1))));return q}
  const xs=line(-68,68,x=>abs(x)<10?1:abs(x)<30?2:1.4),zs=line(-64,100,z=>z>36&&z<78?.8:z>-22&&z<36?3:1.5)
  const pos=[],idx=[]
  zs.forEach((z,j)=>xs.forEach((x,i)=>{pos.push(x,ground(x,z),z);if(i&&j){const k=j*xs.length+i,o=k-xs.length;idx.push(o-1,k-1,k,o-1,k,o)}}))
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
  const setts=settMap(mobile?512:1024),m=new T.MeshLambertMaterial();m.userData.bump=.7
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{grain:{value:tex},setts:{value:setts},ways:{value:ways}})
    s.vertexShader='varying vec3 place;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplace=position;')
    s.fragmentShader=s.fragmentShader.replace('void main() {',`varying vec3 place;uniform sampler2D grain,setts,ways;float relief=0.,wet=0.,lampLight=0.;
      float fuzz(vec2 p){return texture2D(grain,p).r;}${duskSky}${bumpTool}\nvoid main() {`)
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      vec2 q=place.xz;float far=length(vViewPosition),A=fuzz(q*.021),B=fuzz(q*.097),C=fuzz(q*.61),D=fuzz(q*2.3);
      vec2 near_=texture2D(ways,(q+vec2(68.,64.))/vec2(136.,164.)).rg;float off=near_.r*7.-1.;lampLight=near_.g;
      off+=(B-.5)*1.5+(C-.5)*.5;
      // Setts are laid in shallow fans, the way a street layer swings an arm.
      vec2 w=q+vec2(0.,.17*cos(q.x*2.4)+.05*cos(q.x*4.8));w+=(A-.5)*.5;
      vec4 stone=texture2D(setts,w/3.9);
      float gone=smoothstep(1.75,2.75,off);
      float sett=smoothstep(.12+gone*.9,.34+gone*.9,stone.r);
      vec3 pave=stone.g<.33?vec3(.50,.36,.275):stone.g<.7?vec3(.40,.30,.255):stone.g<.92?vec3(.315,.265,.265):vec3(.56,.44,.33);
      pave*=.60+.55*fract(stone.g*13.)*.6+.42*B+.2*(D-.5);
      float worn=smoothstep(1.7,.2,off)*(.4+.6*A);
      pave=mix(pave,vec3(.56,.43,.345)*(.75+.4*C),worn*.34*stone.r);
      vec3 gap=mix(vec3(.125,.085,.075),vec3(.115,.145,.035),smoothstep(.3,1.7,off+2.*(A-.5)));
      vec3 earth=mix(vec3(.235,.155,.095),vec3(.36,.255,.155),C)*(.75+.5*D);
      vec3 grass=mix(vec3(.085,.155,.035),vec3(.30,.345,.075),smoothstep(.25,.75,B*.6+C*.4));
      grass=mix(grass,vec3(.44,.37,.12),smoothstep(.5,.72,A*.7+C*.3)*.65);
      grass*=.62+.36*D+.42*fuzz(q.yx*vec2(3.1,1.1));
      float turf=smoothstep(2.2,3.3,off+(D-.5)*.9);
      diffuseColor.rgb=mix(mix(mix(gap,earth,smoothstep(1.7,2.5,off)),pave,sett),grass,turf);
      // Rain from the afternoon still stands in the hollows of the street.
      float pool=(fuzz(q*.029+.31)*.8+B*.2-.585)*13.-smoothstep(1.1,2.4,off)*2.;
      float level=pool-stone.r*.45-smoothstep(5.12,5.4,place.y)*9.;
      wet=smoothstep(.0,.16,level)*(1.-turf);
      diffuseColor.rgb*=(1.-.42*smoothstep(-.9,.0,level)*(1.-turf))*(1.-.66*wet);
      float show=1.-smoothstep(9.,40.,far);
      relief=(mix(sett*stone.r*.032+(D-.5)*.004,(C-.5)*.02+(D-.5)*.022,max(gone*(1.-sett),turf))*(1.-wet))*show;
    `).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=bumped(normal,relief);\nif(wet>0.)normal=normalize(mix(normal,normalize(vNormal),wet));')
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.5,.74,.24)*lampLight*(1.-.5*wet);')
    .replace('#include <opaque_fragment>',`#include <opaque_fragment>
      if(wet>.01){
        vec3 eye=normalize(place-cameraPosition),R=reflect(eye,normalize(vec3((fuzz(q*.4)-.5)*.05,1.,(fuzz(q*.4+.5)-.5)*.05)));
        // Roof lines and lit windows stand upside down below the sky.
        float roofs=.07+.13*fuzz(vec2(atan(R.x,R.z)*.21,.3));
        vec3 town=vec3(.30,.15,.12)+vec3(1.,.50,.13)*smoothstep(.52,.62,fuzz(vec2(atan(R.x,R.z)*.9,R.y*1.1)));
        vec3 seen=mix(town,mix(duskSky(R),vec3(.78,.42,.34),.42),smoothstep(roofs-.02,roofs+.02,R.y));
        seen=mix(seen,vec3(1.,.47,.30),smoothstep(.5,.72,fuzz(R.xz/(R.y+.2)*.11))*.5*smoothstep(.16,.4,R.y));
        float f=.07+.93*pow(1.-max(0.,-eye.y),3.);seen*=1.22;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,seen,wet*f*.92);
      }`)
  }
  m.customProgramCacheKey=()=>'lanternwick-street'
  const mesh=new T.Mesh(g,m);mesh.name='Streets and meadow';mesh.receiveShadow=true;scene.add(mesh)
}

// The lake below the hill. Depth comes from the same slope as the island.
function lowlands({scene,clock,tex,mobile},ground){
  const fog=scene.fog,g=new T.RingGeometry(38,640,mobile?48:80,5).rotateX(-PI/2).translate(0,-.25,19)
  const m=new T.ShaderMaterial({uniforms:{time:clock,grain:{value:tex},mist:{value:fog.color},thick:{value:fog.density}},
    vertexShader:'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 P;uniform sampler2D grain;uniform float time,thick;uniform vec3 mist;${duskSky}
      float fuzz(vec2 p){return texture2D(grain,p).r;}
      void main(){
        vec3 ray=P-cameraPosition;float d=length(ray);ray/=d;
        float r=length(vec2(P.x*1.336,P.z-19.)),h=5.+9.5*smoothstep(40.,74.,P.z)-22.*smoothstep(66.,82.,r),deep=-.25-h;
        float calm=1./(1.+d*.012);
        vec2 a=P.xz*.031+vec2(.006,.011)*time,b=P.xz*.083-vec2(.013,.005)*time;
        vec3 n=normalize(vec3((fuzz(a)+.5*fuzz(b)-.75)*.42*calm,1.,(fuzz(a+.37)+.5*fuzz(b+.71)-.75)*.42*calm));
        vec3 R=reflect(ray,n);R.y=abs(R.y);
        float f=.04+.96*pow(1.-max(0.,dot(-ray,n)),4.);
        vec3 body=mix(vec3(.16,.23,.25),vec3(.085,.065,.17),smoothstep(0.,7.,deep));
        vec3 c=mix(body,duskSky(R)*.92,f)+vec3(1.,.55,.25)*pow(max(0.,dot(R,normalize(${sunset}))),90.)*1.6;
        float wave=sin(deep*7.-time*.9+6.*fuzz(P.xz*.05));
        c=mix(c,vec3(.93,.76,.68),smoothstep(.62,.1,deep+.35*(fuzz(P.xz*.17)-.5))*(.45+.35*wave));
        c=mix(c,mist,1.-exp(-thick*thick*d*d));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
  const lake=new T.Mesh(g,m);lake.name='The Lowlands';scene.add(lake)
}

// Far shores: stubble fields by the water, autumn woods, then bare hills.
function farShores(scene,material,mobile){
  const m=mason(generator(77)),hump=(a,k)=>.5+.5*sin(a*k+1.7*sin(a*3+k)),n=mobile?84:150
  const height=(a,t)=>{
    const up=12+26*hump(a,5)*hump(a+1,2)+13*hump(a,13)+5*hump(a,31)
    return -5+up*Math.pow(min(1,t*1.15),1.35)+2.2*sin(a*23+t*9)*t
  }
  const soft=new T.Color(),bands=[0x8a6b3c,0xa8763f,0x7a4a35,0x5d3a45,0x4c3a58,0x47395f]
  for(let ring=0;ring<5;ring++)m.sheet(0,bands[ring],n,1,(u,v)=>{
    const a=u*tau,t=(ring+v)/5,r=126+t*150+10*sin(a*7)
    return [r*sin(a),height(a,t),19+r*cos(a)]
  },()=>[0,0],true,0,(u,v)=>.74+.5*hump(u*tau*(3+ring),17)-.12*v)
  const o=m.mesh('Far shores',material,false);o.material=material;scene.add(o)
  return (a,t)=>{const r=126+t*150+10*sin(a*7);return [r*sin(a),height(a,t),19+r*cos(a)]}
}

// Chimney smoke. Each puff is a card that rises, spreads and thins on the
// graphics card, lit from the sunset side.
function chimneySmoke({scene,clock,tex},stacks,puffs){
  const corner=[],at=[],idx=[]
  stacks.forEach(([x,y,z],i)=>{for(let j=0;j<puffs;j++){
    const k=corner.length/2;corner.push(-1,-1,1,-1,1,1,-1,1)
    for(let q=0;q<4;q++)at.push(x,y,z,i*.37+j/puffs)
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }})
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(at.filter((_,i)=>i%4<3),3))
  g.setAttribute('corner',new T.Float32BufferAttribute(corner,2));g.setAttribute('birth',new T.Float32BufferAttribute(at.filter((_,i)=>i%4===3),1));g.setIndex(idx)
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock,grain:{value:tex},mist:{value:scene.fog.color},thick:{value:scene.fog.density}},
    vertexShader:`attribute vec2 corner;attribute float birth;uniform float time;varying vec2 q;varying float age,far,id;
      void main(){q=corner;age=fract(birth+time*.052);id=birth;
        vec3 p=position;float a=age*age;
        p+=vec3(age*1.1+a*5.2+.4*sin(birth*31.+time*.3+age*5.)*age,age*6.4,age*.7+.45*cos(birth*17.+age*4.)*age);
        vec4 v=viewMatrix*vec4(p,1.);v.xy+=corner*(.24+1.75*pow(age,.8));far=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 q;varying float age,far,id;uniform sampler2D grain;uniform float time,thick;uniform vec3 mist;
      void main(){float d=length(q),n=texture2D(grain,q*.055+vec2(id*3.1,id*1.7-time*.006)).r,m=texture2D(grain,q*.17+id*5.).r;
        float body=1.-smoothstep(.25,.95,d+(n-.5)*1.5+(m-.5)*.5);
        float a=body*smoothstep(0.,.05,age)*pow(1.-age,1.5)*.44*smoothstep(.8,3.5,far);if(a<.004)discard;
        float lit=smoothstep(-.7,.8,-q.x*.6+q.y*.55+(n-.5)*2.);
        vec3 c=mix(vec3(.42,.27,.36),vec3(1.,.70,.52),lit);
        gl_FragColor=vec4(mix(c,mist,1.-exp(-thick*thick*far*far)),a);
        #include <colorspace_fragment>
      }`})
  const o=new T.Mesh(g,m);o.name='Chimney smoke';o.frustumCulled=false;o.renderOrder=4;scene.add(o)
}

// Spruces with drooping, toothed boughs. The ones by the path are full, the
// ones across the water are a few folded skirts.
function spruces({scene},name,places,tiers,ring,teeth){
  const m=mason(generator(31)),r=m.rnd
  m.tube(0,0x4a3026,[[0,-.06,0],[0,.4,0],[0,.95,0]],t=>.02*(1-t)+.002,5)
  if(teeth<3)for(let i=0;i<tiers;i++){
    // Far off, a tier is one toothed skirt.
    const t=i/tiers,y=.1+.72*t,R=.21*Math.pow(1-t,.8)+.03,n=ring*2,P=j=>{const a=(j+i*.6)/n*tau,q=R*(j%2?.55:1)*(.85+.3*((j*7+i*3)%5)/5);return [sin(a)*q,y-(j%2?0:.045),cos(a)*q]}
    for(let j=0;j<n;j++){const f=.75+.5*((j*5+i)%4)/4;m.tri(0,[.085*f,.165*f,.075*f],P(j),P((j+1)%n),[0,y+.33-.1*t,0])}
  }else for(let i=0;i<tiers;i++){
    const t=i/(tiers-1),y=.13+.78*t,R=.225*Math.pow(1-t,.85)+.03,n=Math.round(ring*(1-.45*t))
    for(let j=0;j<n;j++){
      const a=j/n*tau+i*1.3+.5*r(),L=R*(.72+.42*r()),w=min(.075,L*.55),h=.1*(1-t*.55),f=.7+.55*r(),sag=1.15+.4*r()
      const P=(d,s,lift=0)=>[sin(a)*d*L+cos(a)*s*w,y+h*(.5-sag*d*d+.35*d*d*d)+lift,cos(a)*d*L-sin(a)*s*w]
      const c=new T.Color(.075*f,.15*f,.07*f),tip=new T.Color(.115*f,.21*f,.088*f)
      for(let k=0;k<teeth;k++){
        const d=(k+.15)/teeth,e=(k+1.35)/teeth,spread=1-.62*k/teeth
        for(const s of [-1,1]){
          const A=P(d*.9,0,.008),B=P(e,s*spread*(.8+.4*r()),-.02),C=P(min(1.08,e*.96+.05),0,.004)
          s>0?m.tri(0,k%2?c:tip,A,B,C):m.tri(0,k%2?tip:c,A,C,B)
        }
      }
    }
  }
  const proto=m.mesh('',null),o=new T.InstancedMesh(proto.geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),places.length)
  const M=new T.Matrix4(),Q=new T.Quaternion(),up=new T.Vector3(0,1,0),C=new T.Color()
  places.forEach(([x,y,z,h,w=1,f=1,autumn],i)=>{
    o.setMatrixAt(i,M.compose(new T.Vector3(x,y,z),Q.setFromAxisAngle(up,i*2.4),new T.Vector3(h*w,h,h*w)))
    if(autumn)o.setColorAt(i,C.setRGB(3.4+1.4*((i*.37)%1),1.1+.9*((i*.73)%1),.6));else o.setColorAt(i,C.setRGB((.9+.7*((i*.37)%1))*f,(.9+.35*((i*.73)%1))*f,(.8+.4*((i*.17)%1))*f))
  })
  o.name=name;o.castShadow=o.receiveShadow=true;scene.add(o)
}

const plasters=[0xffdba6,0xf7c591,0xffe8bd,0xf0b893,0xfae0b4]
// Clay, glazed teal, terracotta, plum slate and blue slate.
const roofs=[[S.tile,0xa8452f],[S.slate,0x4b7c7c],[S.tile,0xc0713f],[S.slate,0x7a566e],[S.slate,0x566a8c]]

// A half-timbered house. Each floor leans a hand further over the street on
// its joists, and the roof sags where the ridge has settled.
function raise(m,{x,y,z,a,levels,hue,mobile,bed,stacks}){
  const r=m.rnd,H=3.12,h=levels*H+.34,HX=3.66,zf=i=>3.46+.2*i,[cover,clay]=roofs[hue],trim=new T.Color(paint[hue]).multiplyScalar(.82)
  const plaster=plasters[floor(r()*plasters.length)],shade=.86+.22*r(),timber=new T.Color(r()>.5?0x6b3a28:0x54302a).multiplyScalar(shade)
  const T2=S.timber,at=()=>m.at(x,y,z,a)
  at()
  m.box(S.rubble,0xa08c84,0,-1.2,0,7.56,3.66,7.16)
  const beam=(u,v,w,wd,ht,dp,rz=0)=>m.box(T2,timber,u,v,w,wd,ht,dp,rz)
  function window(u,v,w,ht,wall,rich){
    const lit=r()<.17?.12:.62+.62*r(),d=.13
    m.pane(u,v,.022,w,ht,lit)
    for(const s of [-1,1])beam(u+s*(w/2+.045),v,.06,.09,ht+.18,d)
    beam(u,v+ht/2+.045,.07,w+.26,.1,d+.05);beam(u,v,.045,.055,ht,.06)
    if(!mobile||rich)beam(u,v+ht*.2,.045,w,.05,.055)
    m.box(T2,0x8b6a52,u,v-ht/2-.05,.14,w+.34,.09,.3)
    if(!rich)return
    for(const s of [-1,1]){
      const open=r()<.25?.35+.3*r():.05
      m.box(S.boards,trim,u+s*(w/2+.12+.21*cos(open)),v,.07+.21*sin(open),.42,ht+.06,.05,0,-s*open)
      if(!mobile)for(const e of [-.32,.32])m.box(8,0x3a2a2a,u+s*(w/2+.33),v+e*ht,.115+.21*sin(open)*.9,.34,.045,.02,0,-s*open)
    }
    if(r()<.42){
      m.box(S.boards,trim,u,v-ht/2+.06,.28,w*.94,.2,.22)
      for(let j=0;j<4;j++){const [X,Y,Z]=m.world(u+(j-1.5)*w*.24,v-ht/2+.1,.3);bed.clump(X,Y,Z,.3+.14*r(),j%3!==1)}
    }
  }
  for(let i=0;i<levels;i++){
    const y0=i*H,y1=y0+H+(i===levels-1?.34:0),Z=zf(i)
    at();m.box(S.plaster,plaster,0,(y0+y1)/2,0,HX*2,y1-y0,Z*2)
    for(let f=0;f<4;f++){
      const side=f%2,half=side?Z:HX,off=side?HX:Z,q=f*PI/2
      at();m.within(sin(q)*off,y0,cos(q)*off,q,()=>{
        const main=f===0,plain=side||f===2
        // Sole plate, posts and rails.
        if(main&&!i)for(const s of [-1,1])beam(s*(half+1)/2,.72,.05,half-.96,.2,.16);else beam(0,i?.02:.72,.05,half*2+.16,i?.3:.2,.16);beam(0,H-.1,.045,half*2+.1,.2,.13)
        for(const u of [-half+.1,-1.2,1.2,half-.1])beam(u,H/2+.1,.04,.2+.03*r(),H-.2,.12,(r()-.5)*.012)
        if(!mobile||main)for(const [u,w] of [[-half/2-.55,half-1.2],[half/2+.55,half-1.2],...(main&&!i?[]:[[0,2.2]])]){
          beam(u,.93+(i?0:.06),.035,w,.13,.1);beam(u,2.58,.035,w,.12,.1)
        }
        // Braces under the sills: crosses, chevrons or a single strut.
        const style=floor(r()*3)
        if(i&&(!mobile||main))for(const u of [-2.4,0,2.4]){
          const A=u-.92,B=u+.92,l=.2,t=.86,D=(p,q,s,e)=>m.brace(timber,p,q,s,e,.03,.11,.09)
          if(style===0||u===0&&style===1){D(A,l,B,t);D(A,t,B,l)}else if(style===1)D(u<0?A:B,t,u<0?B:A,l);else{D(A,l,u,t);D(u,t,B,l)}
        }
        if(side)for(const s of [-1,1])m.brace(timber,s*(half-.16),H-.3,s*(half-.52),.95,.028,.13,.09)
        // Joist ends carry the next floor.
        if(i&&!side)for(let j=-4;j<=4;j++)if(!mobile||main)beam(j*.86,-.2,-.06,.17,.2,.34)
        for(const u of [-2.39,0,2.39]){
          if(main&&!i&&u===0)continue
          if(side&&levels>1&&u===0&&(i+f)%3===0)continue
          window(u,1.76,side?.86:1.16,1.36,f,main)
        }
        if(!main||i)return
        // A boarded door in a deep frame, under its own small tiled hood.
        for(const s of [-1,1])beam(s*.86,1.24,.13,.2,2.56,.32)
        beam(0,2.56,.14,2.02,.24,.34)
        m.box(S.boards,trim,0,1.2,.075,1.52,2.46,.1)
        m.pane(0,1.94,.132,.4,.46,.9)
        for(const s of [-1,1])beam(s*.23,1.94,.14,.05,.56,.05);for(const s of [-1,1])beam(0,1.94+s*.26,.14,.5,.05,.05)
        for(const e of [.5,1.42])m.box(8,0x332625,-.14,e,.135,1.16,.07,.025)
        m.box(8,gold,.56,1.12,.17,.07,.2,.07)
        for(const s of [-1,1]){beam(s*.92,2.72,.5,.12,.12,.98);m.box(T2,timber,s*.92,2.4,.42,.1,.92,.1,0,0,.82)}
        for(const s of [-1,1])m.sheet(cover,clay,3,2,(p,q)=>[s*q*1.3,3.32-q*.56-.03*sin(p*PI),.02+p*1.12],(p,q)=>[p*1.12,q*1.42],s<0)
        for(const s of [-1,1])m.brace(timber,0,3.26,s*1.34,2.7,1.13,.13,.07)
        m.tri(S.plaster,plaster,[-1.1,2.78,1.08],[1.1,2.78,1.08],[0,3.24,1.08])
        m.box(S.rubble,0xb09a8c,0,-.05,.62,2.1,.26,.86);m.box(S.rubble,0xa79285,0,-.13,1.12,2.6,.22,.72)
      })
    }
  }
  // Ivy has climbed some of the corners.
  if(r()<.4){
    at();const s=r()<.5?-1:1
    for(let j=0;j<(mobile?7:16);j++){
      const t=j/(mobile?6:15),v=t*(2.6+levels*.9),[X,Y,Z]=m.world(s*(3.5-.75*r()*(1-t)),v,zf(min(levels-1,floor(v/H)))+.12)
      bed.crown(X,Y,Z,.5-.2*t,[0x4c7a3a,0x7c8a35,0xa8452c][j%3],true)
    }
  }
  // Gables.
  const Z=zf(levels-1),RL=Z+.66,W=4.24,ridge=h+3.5,drop=3.94
  for(const f of [0,1]){
    at();m.within(0,h,(f?-1:1)*Z,f*PI,()=>{
      m.tri(S.plaster,plaster,[-HX,0,0],[HX,0,0],[0,3.08,0],r()*9)
      beam(0,.04,.05,HX*2+.1,.24,.16)
      beam(0,1.62,.04,2.9,.16,.11);for(const s of [-1,1]){beam(s*.62,.85,.04,.16,1.5,.11);m.brace(timber,s*2.7,.12,s*1.12,1.52,.035,.15,.1)}
      beam(0,2.3,.04,.17,1.3,.11)
      if(!f||!mobile)window(0,.92,.78,.92,0,false)
      for(const s of [-1,1])m.brace(timber,0,3.42,s*(W-.03),-.52,.6,.27,.09)
    })
  }
  at()
  const sag=p=>.17*(1-(2*p-1)**2)*(.6+.7*shade)+.05*sin(p*9+x)*(1-(2*p-1)**2)
  const slope=(s,lift=0)=>(p,q)=>[s*q*W,ridge-drop*(q+.028*sin(q*PI))-sag(p)*(1-q*.75)+lift,(p*2-1)*RL]
  const len=hypot(W,drop)
  for(const s of [-1,1]){
    const seed=r()*9
    m.sheet(cover,clay,mobile?6:12,mobile?4:7,slope(s,.07),(p,q)=>[p*2*RL,q*len],s<0,seed)
    m.sheet(T2,0x6a4634,2,2,slope(s,-.1),(p,q)=>[p*2*RL,q*len],s>0,9)
    // Thick eave, then a copper gutter on its brackets.
    m.sheet(cover,clay,8,1,(p,q)=>{const e=slope(s)(p,1);return [e[0]+s*.015,e[1]+.075-.18*q,e[2]]},(p,q)=>[p*2*RL,len+.05+q*.12],s<0,seed,()=>.7)
    const g=slope(s)(0,1),gy=g[1]-.1
    m.tube(8,0x8a5a3c,[[g[0]+s*.07,gy,-RL+.08],[g[0]+s*.07,gy-.03,0],[g[0]+s*.07,gy-.07,RL-.08]],()=>.075,mobile?5:7)
    m.tube(8,0x8a5a3c,[[g[0]+s*.07,gy-.1,RL-.35],[s*(HX+.12),gy-.55,Z-.12],[s*(HX+.12),.3,3.32]],()=>.045,5)
    if(!mobile)for(let j=0;j<9;j++)m.box(T2,timber,s*(HX+.14),h-.31,(j/4-1)*(Z-.1),.86,.12,.11,-s*.75)
  }
  // Half-round ridge tiles, each lapped over the next.
  const caps=mobile?9:20
  for(let j=0;j<caps;j++){
    const p=(j+.5)/caps,L=RL*2/caps,zz=(p*2-1)*RL,yy=ridge-sag(p)+.015,f=.72+.5*r()
    m.sheet(0,new T.Color(clay).multiplyScalar(f),1,mobile?3:4,(u,q)=>{const b=(q-.5)*PI*1.16,R=.17+.03*u;return [sin(b)*R,yy+cos(b)*R-.05,zz+(u-.5)*L*1.12]},(u,q)=>[u*L,q],false)
  }
  // A small dormer looks down the lane from the slope.
  if(levels>1)for(const s of [-1,1])if((s>0?r():1-r())>.34)m.within(s*2.72,h+.8,0,s*PI/2,()=>{
    m.box(S.plaster,plaster,0,.36,-.1,1.42,1.5,.2);m.box(S.boards,0x5a4038,0,.36,-.85,1.36,1.5,1.3)
    window(0,.55,.74,.86,0,false);for(const e of [-1,1])beam(e*.66,.4,.04,.14,1.42,.1);beam(0,1.08,.05,1.5,.14,.14)
    m.tri(S.plaster,plaster,[-.72,1.12,.02],[.72,1.12,.02],[0,1.78,.02])
    for(const e of [-1,1])m.sheet(cover,clay,3,2,(p,q)=>[e*q*.98,1.9-q*.92,.24-p*2.2],(p,q)=>[p*2.2,q*1.34],e>0)
    for(const e of [-1,1])m.brace(timber,0,1.84,e*.98,.94,.22,.14,.07)
  })
  // Brick stack with a corbelled neck, lead flashing and clay pots.
  at()
  const cx=2.44,cz=-1.72,cy=h+3.62
  m.box(S.brick,0xa15847,cx,h+1.9,cz,.84,3.5,.94)
  m.box(S.brick,0x96503f,cx,cy,cz,.98,.16,1.08);m.box(S.brick,0xa15847,cx,cy+.15,cz,1.1,.15,1.2);m.box(S.rubble,0xa08c84,cx,cy+.27,cz,1.18,.09,1.28)
  for(const e of [-.25,.25])m.add(0,0xb9643f,new T.CylinderGeometry(.13,.165,.46,mobile?7:10),cx,cy+.53,cz+e)
  stacks.push(m.world(cx,cy+.75,cz-.25))
  m.at()
}

// Stone corners, framed stages and four working faces under a flared roof.
function clockTower({solid:m,light,c,b,plaque},mobile){
  const Z=-15,stone=0xb9a294
  m.box(S.plaster,0xecc79c,0,14,Z,7,18,7)
  m.box(S.rubble,0xa08c84,0,5.6,Z,7.5,2.6,7.5)
  for(const [h,w,t] of [[7,7.66,.26],[10,7.5,.4],[14.55,7.5,.4],[18.6,7.6,.42],[22.9,7.9,.3],[23.25,8.3,.26]])m.box(h>22?S.rubble:S.timber,h>22?stone:dark,0,h,Z,w,t,w)
  for(let i=0;i<4;i++){
    const a=i*PI/2
    m.at(0,20.88,Z,a);light.at(0,20.88,Z,a)
    // Long and short corner stones.
    for(let j=0;j<(mobile?18:26);j++){const y=-13.4+j*(mobile?.88:.61);if(y<1.9)m.box(S.rubble,stone,3.42,y,3.42,j%2?.62:.36,mobile?.8:.56,j%2?.36:.62)}
    m.within(0,0,3.5,0,()=>{
      for(const s of [-1,1]){
        m.box(S.timber,dark,s*2.55,-4.3,.05,.28,3.7,.2);m.brace(dark,s*2.42,-2.6,s*2.42-s*.2,-5.9,.04,.14,.12)
        m.brace(dark,s*2.7,1.75,s*1.75,-.1+2.2,.05,.2,.16)
        m.brace(dark,s*2.75,-7,s*1.1,-10.4,.05,.24,.16)
      }
      m.box(S.timber,dark,0,-8.6,.05,6,.24,.18)
      for(let j=-1;j<=1;j++){
        m.pane(1.59*j,-4.5,.03,1,2.6,1.05)
        for(const s of [-1,1])m.box(S.timber,dark,1.59*j+s*.58,-4.5,.1,.16,2.9,.26)
        m.box(S.timber,dark,1.59*j,-4.5,.06,.07,2.6,.08)
        for(const y of [-5.1,-4.2,-3.6])m.box(S.timber,dark,1.59*j,y,.06,1,.06,.08)
        m.box(S.rubble,stone,1.59*j,-5.95,.16,1.4,.18,.4)
      }
      for(let j=-4;j<=4;j++)m.box(S.rubble,stone,j*.86,1.72,.2,.3,.44,.5)
    })
    // The dial sits deep inside a stone ring with gilt rims.
    m.add(S.rubble,stone,new T.TorusGeometry(2.0,.2,8,mobile?24:40),0,0,3.62,0,0,0,1.2,12)
    m.add(S.metal,gold,new T.TorusGeometry(1.78,.06,6,mobile?24:40),0,0,3.72)
    m.add(S.metal,0x5a3324,new T.TorusGeometry(1.18,.022,5,mobile?24:40),0,0,3.665)
    light.add(0,0xffd382,new T.CircleGeometry(1.8,36),0,0,3.62)
    light.add(0,0xfff0c4,new T.CircleGeometry(1.16,32),0,0,3.64)
    for(let j=0;j<60;j+=mobile?5:1)m.box(0,0x3a2024,1.68*sin(j*tau/60),1.68*cos(j*tau/60),3.66,j%5?.018:.05,j%5?.07:.12,.02,-j*tau/60)
    for(let j=0;j<12;j++)m.box(0,0x3a2024,1.42*sin(j*PI/6),1.42*cos(j*PI/6),3.66,j%3?.075:.13,.36,.03,-j*PI/6)
    for(const [j,l,w] of [[.72,.92,.13],[4,1.45,.085]]){
      m.box(0,0x2c181c,l*.42*sin(j),l*.42*cos(j),3.75,w,l*1.15,.035,-j)
      m.add(0,0x2c181c,new T.CircleGeometry(w*1.5,10),l*.72*sin(j),l*.72*cos(j),3.772)
    }
    m.add(S.metal,gold,new T.SphereGeometry(.13,10,8),0,0,3.76)
    // Flared slate roof, one side at a time.
    m.at(0,23.38,Z,a);light.at()
    const flank=(u,q)=>{const R=4.72-3.0*Math.pow(q,.62),y=q*4.1;return [(u*2-1)*R,y,R]}
    m.sheet(S.slate,0x47567f,8,mobile?6:12,flank,(u,q)=>[(u*2-1)*(4.72-3*q),(1-q)*5.1],false,3.1)
    m.sheet(S.timber,0x4a2f2a,2,1,(u,q)=>[(u*2-1)*(4.72-q),-.01-.1*q,4.72-q],(u,q)=>[u*9,q],true)
    for(let j=0;j<(mobile?5:9);j++){const [x,y,z]=flank(0,j/(mobile?4:8)*.98);m.box(S.metal,0x8a5a3c,x,y+.05,z,.2,.2,.2,PI/4)}
    // Gabled bell lights in the slope.
    m.within(0,.72,3.42,0,()=>{
      m.box(S.plaster,0xecc79c,0,.5,-.6,1.2,1.3,1.4);m.pane(0,.55,.12,.62,.8,1.1)
      for(const s of [-1,1])m.box(S.timber,dark,s*.42,.55,.14,.16,1.1,.14);m.box(S.timber,dark,0,.05,.16,1.1,.13,.22)
      m.tri(S.plaster,0xecc79c,[-.62,1.1,.11],[.62,1.1,.11],[0,1.72,.11])
      for(const e of [-1,1])m.sheet(S.slate,0x47567f,2,2,(p,q)=>[e*q*.9,1.86-q*.92,.36-p*2],(p,q)=>[p*2,q*1.28],e>0)
      for(const e of [-1,1])m.brace(dark,0,1.82,e*.9,.92,.35,.13,.06)
    })
  }
  m.at();light.at()
  // Open lantern stage with a bell, then a copper spire.
  m.add(S.rubble,stone,new T.CylinderGeometry(1.95,2.05,.34,8),0,27.55,Z,0,0,0,.4,12)
  for(let i=0;i<8;i++){const a=(i+.5)/8*tau;m.box(S.rubble,0xd9c0a4,1.6*sin(a),28.6,Z+1.6*cos(a),.34,1.9,.34,0,a)}
  m.add(S.metal,gold,new T.LatheGeometry([[0,.95],[.2,.93],[.36,.6],[.44,.15],[.72,-.12]].map(q=>new T.Vector2(...q)),18),0,28.4,Z)
  light.add(0,0xffc46a,new T.SphereGeometry(.2,10,8),0,28.1,Z)
  m.add(S.rubble,stone,new T.CylinderGeometry(2.0,1.86,.3,8),0,29.65,Z,0,0,0,.4,12)
  m.add(S.timber,0x5a3a30,new T.CylinderGeometry(2.7,1.7,.22,mobile?10:16),0,29.72,Z)
  m.at(0,29.8,Z)
  m.sheet(S.slate,0x2f7f78,8,mobile?8:16,(u,q)=>{const a=u*tau,R=2.35*Math.pow(1-q,1.5)+.36*(1-q)+.02;return [R*sin(a),q*5.6,R*cos(a)]},(u,q)=>[u*11,(1-q)*6],false,5.3)
  m.at()
  c(gold,0,35.9,Z,.13,.05,1.7);m.add(S.metal,gold,new T.SphereGeometry(.26,12,10),0,35.5,Z)
  plaque('light',amber,ornament(.92,1.27,.4),.12,0,0,37.2,Z)
}

// Trunk, limbs and leaves of one broad tree. Leaves gather at the ends of
// real limbs, so sky shows between them.
function timber(m,bed,r,x,y,z,height,spread,tints,mobile,far=false){
  const lean=r()*tau,bark=new T.Color(0x7a4c36).multiplyScalar(.8+.4*r()),limbs=far?4:7,heart=[x,y+height*1.0,z,spread*1.15]
  const trunk=t=>[x+sin(lean)*t*t*.5+.12*sin(t*5+lean),y-.25+t*height*.82,z+cos(lean)*t*t*.5+.1*sin(t*4)]
  m.tube(S.bark,bark,Array.from({length:far?3:7},(_,i)=>trunk(i/(far?2:6))),(t,a)=>height*(.028+.055*Math.pow(1-t,1.2)+(far?0:.07*Math.exp(-t*9)*(1+.7*cos(a*5+lean)))),far?5:mobile?7:10)
  for(let i=0;i<limbs;i++){
    const a=lean+i*2.4+.4*r(),t=.45+.5*i/limbs,o=trunk(t),L=spread*(.62+.42*r())*(1.12-.4*t),rise=height*(.12+.46*t*r()+.18*t)
    const tip=[o[0]+sin(a)*L,o[1]+rise,o[2]+cos(a)*L],bend=[o[0]+sin(a)*L*.5,o[1]+rise*.32,o[2]+cos(a)*L*.5]
    m.tube(S.bark,bark,[o,bend,tip],q=>height*(.026*(1-q)+.006),far?4:6)
    if(!far)for(const s of [-1,1]){const b=a+s*.9;m.tube(S.bark,bark,[bend,[bend[0]+sin(b)*L*.42,bend[1]+rise*.5,bend[2]+cos(b)*L*.42]],q=>height*(.012*(1-q)+.003),4)}
    const n=far?mobile?2:3:mobile?5:7
    for(let j=0;j<n;j++){
      const b=a+j*2.2+r(),d=j?spread*.4*(.6+.7*r()):0,size=(far?mobile?.46:.36:mobile?.29:.27)*spread*(.7+.65*r())
      const q=[tip[0]+sin(b)*d-sin(a)*L*.22*(j>1),tip[1]+(j?(r()-.35)*spread*.42:.1),tip[2]+cos(b)*d-cos(a)*L*.22*(j>1)]
      bed.crown(...q,size,tints[floor(r()*tints.length)],mobile&&(far||j>2),heart)
      if(!far||!j)m.add(0,new T.Color(tints[0]).multiplyScalar(.2),new T.IcosahedronGeometry(size*.52).scale(1,.7,1),...q)
    }
  }
}

// The leaf atlas arrives unlit. Record every tuft as it is planted, then give
// the finished sheet soft crown normals, so leaves take sun, shade and shadow.
function greenery(world,rnd){
  const beds=leafBeds(world,rnd),marks=[]
  return {
    crown(x,y,z,r,tint,back,heart=[x,y,z,r]){marks.push([beds.crown(x,y,z,r,tint,back),x,y,z,r,heart])},
    clump(x,y,z,h,blossoms){marks.push([12]);beds.clump(x,y,z,h,blossoms)},
    finish(){
      beds.finish()
      const mesh=world.scene.children.at(-1),g=mesh.geometry,P=g.attributes.position,N=new Float32Array(P.count*3);let i=0
      // Shake each tuft: turn it in its own plane, push it in or out and
      // vary its size. The clusters stop reading as balls.
      const roll=generator(6151),A=new T.Vector3(),X=new T.Vector3(),Y=new T.Vector3();let q=0
      for(const [count,x,y,z,r,heart] of marks){
        if(heart)for(let j=q;j<q+count;j+=4){
          A.set(0,0,0);for(let e=0;e<4;e++)A.add(X.fromBufferAttribute(P,j+e))
          A.multiplyScalar(.25);X.fromBufferAttribute(P,j+1).sub(Y.fromBufferAttribute(P,j)).multiplyScalar(.5);Y.fromBufferAttribute(P,j+3).sub(new T.Vector3().fromBufferAttribute(P,j)).multiplyScalar(.5)
          const push=.62+.62*roll(),turn=(roll()-.5)*2.6,grow=.62+.4*roll()
          A.set(x+(A.x-x)*push+(roll()-.5)*r*.5,y+(A.y-y)*push*.86+(roll()-.5)*r*.4,z+(A.z-z)*push+(roll()-.5)*r*.5)
          ;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([u,v],e)=>{
            const a=(u*cos(turn)-v*sin(turn))*grow,b=(u*sin(turn)+v*cos(turn))*grow
            P.setXYZ(j+e,A.x+X.x*a+Y.x*b,A.y+X.y*a+Y.y*b,A.z+X.z*a+Y.z*b)
          })
        }
        q+=count
      }
      for(const [count,x,y,z,r,heart] of marks)for(let j=0;j<count;j++,i++){
        let a=0,b=1,d=0
        if(heart){
          a=(P.getX(i)-x)/r*.55+(P.getX(i)-heart[0])/heart[3]*.8;b=(P.getY(i)-y)/r*.55+(P.getY(i)-heart[1])/heart[3]*.8+.22;d=(P.getZ(i)-z)/r*.55+(P.getZ(i)-heart[2])/heart[3]*.8
        }
        const l=hypot(a,b,d)||1;N[i*3]=a/l;N[i*3+1]=b/l;N[i*3+2]=d/l
      }
      g.setAttribute('normal',new T.BufferAttribute(N,3))
      const raw=mesh.material,m=new T.MeshLambertMaterial({map:raw.map,alphaTest:raw.alphaTest,side:T.DoubleSide,vertexColors:true,color:new T.Color(1.3,1.3,1.3)})
      m.onBeforeCompile=s=>{
        raw.onBeforeCompile(s)
        s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))
      }
      m.customProgramCacheKey=()=>'lanternwick-leaves'
      mesh.material=m;mesh.name='Leaves and flowers';mesh.receiveShadow=true;mesh.castShadow=true;raw.dispose()
    }
  }
}

// Paper sky lanterns drift in seven loose flocks, moved by the vertex shader.
function skyLanterns({scene,clock,mobile},rnd,map){
  const n=mobile?90:133,flock=new Float32Array(n),pts=[],M=new T.Matrix4(),tint=new T.Color()
  const g=new T.LatheGeometry([[.23,-.5],[.27,-.44],[.36,-.05],[.42,.34],[.36,.47],[0,.54]].map(q=>new T.Vector2(...q)),7)
  const col=[];for(let i=0;i<g.attributes.position.count;i++){const h=g.attributes.position.getY(i),b=1.55-1.15*(h+.5);col.push(b,b*.92,b*.8)}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  const drift=`float villageFlock=flock;vec3 villageDrift=vec3(3.*sin(.119*skyTime+flock),2.*sin(skyTime*.32+flock)+3.46*sin(skyTime*.155+flock),2.*sin(.27*skyTime+flock));`
  const move=s=>{s.uniforms.skyTime=clock;s.vertexShader='attribute float flock;uniform float skyTime;\n'+s.vertexShader.replace('#include <project_vertex>',drift+T.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;','mvPosition.xyz+=villageDrift;mvPosition = modelViewMatrix * mvPosition;'))}
  const m=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});m.onBeforeCompile=move;m.customProgramCacheKey=()=>'lanternwick-sky-lantern'
  const o=new T.InstancedMesh(g,m,n)
  for(let j=0;j<n;j++){
    const x=rnd()*164-82,y=rnd()*61+(abs(x)<20?20:9),z=rnd()*91-59,h=.6+rnd()*.7
    flock[j]=j%7;pts.push(x,y,z);o.setMatrixAt(j,M.makeScale(h,h*1.1,h).setPosition(x,y,z));o.setColorAt(j,tint.set([0xff9a49,0xffb840,0xff6c36][j%3]))
  }
  g.setAttribute('flock',new T.InstancedBufferAttribute(flock,1))
  o.name='Sky lanterns';o.frustumCulled=false;scene.add(o)
  const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(pts,3));h.setAttribute('flock',new T.BufferAttribute(flock,1))
  const halo=new T.PointsMaterial({map,color:0xff7d18,opacity:.75,size:5.2,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  halo.onBeforeCompile=move;halo.customProgramCacheKey=()=>'lanternwick-sky-halo'
  const glow=new T.Points(h,halo);glow.name='Sky lantern glow';glow.frustumCulled=false;scene.add(glow)
}

export function build(world){
  const {scene,ground,trail,block,sites,mobile}=world,map=lightMap()
  const town=world.town=townMaterial(world),materials={solid:town,light:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})}
  const rnd=generator(535)
  const pick=a=>a[Math.floor(rnd()*a.length)]
  const k=kit(scene,materials),{b,c,r,l,solid:works}=k,changes=[],lights=[],lamps=[]
  function group(x,y,z,a=0,parent=scene){
    const root=new T.Group()
    root.position.set(x,y,z);root.rotation.y=a;parent.add(root)
    return root
  }
  dusk(world)
  lowlands(world,ground)
  const shore=farShores(scene,town,mobile)
  const bed=greenery(world,rnd)
  const smoke=[]
  // The houses share four buffers, so whole quarters leave the view together.
  const quarters=[0,1,2,3].map(i=>mason(generator(3701+i*97)))
  let plot=0
  function house(x,z,a,levels=2){
    // Real heights let a flier cross the roofs and keep the lens behind her.
    const top=levels*3.12+3.95
    block(x,z,4.05,top)
    for(const sx of [-1,1])for(const sz of [-1,1])block(x+sx*2.46*cos(a)+sz*2.3*sin(a),z-sx*2.46*sin(a)+sz*2.3*cos(a),1.47,top)
    raise(quarters[(x>0?1:0)+(z<2?2:0)],{x,y:ground(x,z),z,a,levels,hue:[0,2,1,4,0,3,2,0,4,2,3,0,1,2,0,4][plot++*7%16],mobile,bed,stacks:smoke})
  }
  for(const s of [-1,1]){
    for(const z of [-17,-7,3,13,23,33,43])house(s*35,z,-s*PI/2,z%3===0?3:2)
    for(const x of [6,16,26])house(s*x,-27,0,x===16?3:2)
    house(s*11,-14,-s*.22)
    house(s*11,8,0,2)
    house(s*10,34,PI,1)
    house(s*24,46,-s*2.31,2)
    house(s*15,55,-s*1.94,1)
  }
  quarters.forEach((q,i)=>scene.add(q.mesh('Houses • '+['west','east','north-west','north-east'][i],town)))
  // Four faces of an illuminated clock high above the central avenue.
  block(0,-15,4.22,32.5)
  clockTower(k,mobile)
  // Copper guild doors and the keeper's twin lamps.
  b(dark,0,7.41,-11.41,4.93,4.821,.33)
  b(teal,0,7.2,-11.21,4.28,4.31,.136)
  b(dark,0,7.2,-11.095,.21,4.31,.13)
  for(let s of [-1,1]){
    for(const y of [5.58,8.91])b(gold,1.49*s,y,-11.08,1.31,.171,.122)
    b(oak,s*2.63,9.78,-11.279,.242,9.64,.52)
    b(gold,s*1.067,7.94,-11.038,.854,.854,.102,PI/4)
    b(teal,s*1.067,7.94,-10.956,.646,.646,.103,PI/4)
    k.ring('solid',gold,.19,.045,.459*s,6.66,-11.014)
    b(dark,s*2.63,8.474,-10.712,.164,.19,1.014)
    lamp(s*2.63,7.771,-10.338,1.19)
    b(0x7e2134,1.55*s,12.3,-11.391,2.283,4.25,.14)
    k.plaque('solid',gold,ornament(.884,1.366,.352),.11,0,1.55*s,12.35,-11.267)
  }
  // Sparrow Mill
  const mx=-22,mz=-14
  block(mx,mz,4,17.5)
  works.add(S.plaster,0xf0cda0,new T.CylinderGeometry(2.69,3.98,12.3,28,3,true),mx,11,mz,0,0,0,12.3,21)
  works.add(S.rubble,0xa08c84,new T.CylinderGeometry(3.98,4.22,1.7,28,1,true),mx,5.6,mz,0,0,0,1.7,26)
  for(const y of [6.5,10,16.84])works.add(S.timber,dark,new T.CylinderGeometry(4.13-(y-5)*.089,4.13-(y-5)*.089,.3,28),mx,y,mz,0,0,0,.3,24)
  works.at(mx,16.95,mz)
  works.sheet(S.tile,0xa93c2c,mobile?18:30,mobile?4:8,(u,q)=>{const a=u*tau,R=3.55*(q+.10*sin(q*PI*2)*-.6)+.02;return [R*sin(a),4.5*(1-q)-.12,R*cos(a)]},(u,q)=>[u*18,q*5.6],true)
  works.sheet(S.timber,0x5a3828,18,1,(u,q)=>{const a=u*tau,R=3.57-q*1.1;return [R*sin(a),-.13,R*cos(a)]},(u,q)=>[u*18,q],false)
  works.at()
  c(gold,mx,21.7,mz,.16,.03,1.1,8)
  for(let i=0;i<14;i++){
    const a=i*tau/14
    if(i%2)b(oak,mx+sin(a)*3.3,11.08,mz+cos(a)*3.3,.14,12,.14,0,a,-.102)
    if(i%4===0)works.within(mx+sin(a)*3.13,13.09,mz+cos(a)*3.13,a,()=>{
      works.pane(0,0,.12,.72,1.2,1)
      for(const s of [-1,1]){b(dark,s*.42,0,.08,.13,1.5,.3);b(dark,0,s*.68,.08,.98,.13,.34)}
    })
  }
  b(oak,mx,6.46,-10.04,1.79,2.94,.26)
  b(gold,mx+.47,6.37,-9.78,.15,.15,.27)
  const blades=group(mx,15.5,-9.87),m=kit(blades,materials,false)
  m.c(gold,0,0,0,.48,.68,1.83,20,0,0,PI/2)
  for(let i=0;i<4;i++){
    const a=i*PI/2
    const beam=(x,y,z,w,h,d,color)=>m.b(color,x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z,w,h,d,a)
    beam(0,4.42,0,.253,9,.24,dark)
    beam(.78,5.42,0,1.48,6.83,.07,cream)
    for(const h of [2.14,8.28])beam(.78,h,.039,1.47,.27,.02,red)
    for(let j=0;j<10;j++)beam(.73,2.05+j*.753,.104,1.83,.085,.098,oak)
    beam(1.51,5.4,.065,.085,6.95,.1,oak)
  }
  m.finish('Mill sails')
  let brake=false,speed=.181
  changes.push((time,dt)=>{speed+=((brake?0:.181)-speed)*dt*2;blades.rotation.z+=speed*dt})
  function lamp(x,y,z,h=.7){
    lamps.push([x,y,z,h,pick([0xff7745,0xffbd56,0xff653f,0xffd68c])])
    for(const s of [-1,1])c(dark,x,y+.48*s*h,z,.26*h,.26*h,.105*h,8)
    c(gold,x,y-.655*h,z,.045,.026,.295*h,5)
    c(red,x,y-.87*h,z,.061*h,.019*h,.276*h,6)
    lights.push([x,y,z])
  }
  function rope(x,z,u,v,h,sag,n){
    const pt=q=>[x+(u-x)*q,h-sag*4*q*(1-q),z+(v-z)*q]
    let prev=pt(0)
    for(let i=1;i<=n;i++){
      const cur=pt(i/n)
      r(dark,prev,cur,.036,.038,4)
      if(i<n){
        const [a,y,d]=cur
        if(i%2)lamp(a,y-.374,d,.69)
        else{
          const yaw=Math.atan2(z-v,u-x)
          k.plaque('solid',gold,[[-.38,0],[.38,0],[0,-.81]],.028,0,a,y,d,0,yaw)
          k.plaque('solid',pick(paint),[[-.326,-.045],[.326,-.045],[0,-.728]],.04,0,a,y,d,0,yaw)
          k.plaque('light',cream,ornament(.131,.183,.35),.052,0,a,y-.287,d,0,yaw)
        }
      }
      prev=cur
    }
  }
  for(let z of [66,56,46,38,30]){
    const x=z<46?6.1:4.8,y=ground(0,z),h=y+(z===66?6.1:5.47)
    for(const s of [-1,1]){
      block(x*s,z,.21,6.5)
      c(dark,x*s,(y+h)/2,z,.17,.112,h-y+.56,8)
      c(gold,x*s,h+.37,z,.146,.016,.43,8)
      for(let i of [1.02,3.3])c(gold,x*s,y+i,z,.187,.187,.116,8)
      lamp(x*s-s*.55,y+2.75,z,1.04)
      b(dark,x*s-.32*s,y+3.33,z,1.05,.103,.11)
    }
    rope(-x,z,x,z,h,1.11,10)
  }
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)rope(32*s,1+j*10,14*s,j*10+7,11.4,1.75,14)
    rope(3*s,-13,9*s,8,14,2.74,14)
    rope(10*s,10,10*s,33,12.5,2.15,18)
  }
  const goods=[],key=new T.PointLight(0xffddad,0,5.4,2)
  scene.add(key)
  const counters=[]
  function embroider(w,index){
    const {b,c}=w
    for(const side of [-1,1]){
      const x=2.68*side
      for(let i=0;i<4;i++)c(gold,x,1.87+i*.059,.14,.117,.117,.029)
      b(dark,x,2.86,.384,.091,.13,.733)
      b(gold,x,2.81,.39,.103,.035,.744)
      for(let i=0;i<5;i++)b(gold,x,1.891+i*.025,.46,.045,.045,.045)
      for(let i=0;i<3;i++)c(gold,x+(i-1)*.032,1.58-.051*(i===1),.45,.019,.006,.33,6)
    }
    for(let i=-6;i<=6;i++){
      const u=i*.461
      b(gold,u,3.074,.789,.462,.025,.022)
      b(i%2?paint[index]:gold,u,2.923,.788,.116,.116,.021,PI/4)
      b(gold,u,2.66,.744,.044,.153,.044)
      c(gold,u,2.551,.744,.036,.014,.119,6)
    }
    // Gold-painted hanging boards, with reliefs of the stalls’ goods.
    const x=-1.685,y=2.171
    for(let s of [-1,1])b(gold,x+.33*s,2.66,.554,.032,.851,.023)
    w.c(dark,x,y,.542,.513,.513,.123,16,0,0,PI/2)
    w.c(gold,x,y,.618,.479,.479,.067,16,0,0,PI/2)
    w.c(paint[index],x,y,.664,.438,.438,.063,16,0,0,PI/2)
    if(index===1){
      for(let j=0;j<3;j++){
        const a=(j-1)*.519
        const dx=t=>x+t*Math.sin(a),dy=t=>y-.253+t*Math.cos(a)
        b(gold,dx(.226),dy(.226),.718,.024,.492,.034,-a)
        for(let q=0;q<4;q++){
          const t=.224+q*.087
          for(let s of [-1,1])b(cream,dx(t)+s*.04,dy(t),.738,.054,.091,.054,-a-s*.54)
        }
      }
    }else if(index===2){
      w.c(cream,x,y-.081,.714,.209,.209,.05,16,0,0,PI/2)
      b(cream,x,y+.172,.714,.161,.196,.05)
      b(gold,x,y+.282,.714,.22,.081,.05)
      w.plaque('solid',paint[index],ornament(.135,.155),.034,0,x,y-.081,.746)
    }else w.plaque('solid',gold,ornament(.289,.338,.36,6),.061,0,x,y,.722)
  }
  function stall(x,z,a,index){
    const base=ground(x,z),w=k,{b,c}=w
    works.at(x,base,z,a);k.light.at(x,base,z,a)
    const col=paint[index]
    counters.push([x+sin(a)*.929,base+2.266,z+cos(a)*.929])
    embroider(w,index)
    // A broad wooden step lets the goblin traders see over the counter.
    for(let i=0;i<4;i++)b(oak,.28,.185,-.491-.317*i,4.21,.371,.305)
    b(dark,.28,.312,-1.793,4.29,.135,.108)
    for(const s of [-1,1]){
      for(const v of [-1.84,.14]){
        b(oak,2.68*s,1.61,v,.16,3.35,.16)
        c(gold,2.68*s,2.95,v,.134,.135,.12,8)
      }
      b(dark,2.68*s,3.14,-.82,.17,.15,2.82)
      b(dark,2.68*s,2.86,-.184,.154,1,.14,0,0,.762)
      lamp(x+s*2.66*cos(a)+.47*sin(a),base+2.38,z-s*2.66*sin(a)+.47*cos(a),.9)
    }
    b(dark,0,3.18,.24,5.73,.173,.19)
    b(oak,0,3.87,-1,5.81,.178,.18)
    for(let i=-6;i<=6;i++){
      const tint=i%2?cream:col
      for(let s of [-1,1])works.box(S.cloth,tint,i*.461,3.524,-1+s*.88,.47,.095,1.97,0,0,s*.481)
      w.plaque('solid',tint,[[-.233,.02],[.233,.02],[.226,-.27],[0,-.43],[-.226,-.27]],.07,0,i*.461,3.14,.744)
    }
    for(const y of [.16,.68])b(oak,0,y,-1.86,5.24,.45,.152)
    // Reuse the original bakery's scored loaves, stoppered brews and brassware.
    const add=(g,t,x,y,z,rx=0,ry=0,rz=0)=>{
      w.add('solid',t,g.scale(1.46,1.46,1.46),1.46*(x-Math.sign(x)*1.31),1.46*y,1.46*(z-3.665),rz,ry,rx)
    }
    wares({add,box:(t,x,y,z,u,v,d,...a)=>add(new T.BoxGeometry(u,v,d),t,x,y,z,...a),
      cyl:(t,x,y,z,u,v,h,n,...a)=>add(new T.CylinderGeometry(u,v,h,n),t,x,y,z,...a),layer(){},finish(){}},index)
    for(let j=-4;j<=4;j++){
      const u=j*.536
      b(dark,u,.39,0,.531,.78,.61)
      b(col,u,.465,.32,.507,.61,.04)
      b(gold,u,.41,.351,.154,.154,.025,PI/4)
      const xx=x+cos(a)*u,zz=z-sin(a)*u
      block(xx,zz,.475,4.5)
      if(j%4===0)block(xx-sin(a)*1.15,zz-cos(a)*1.15,.945,4.5)
    }
    b(oak,0,.761,0,5.3,.139,.74)
    works.at();k.light.at()
    const root=group(x,base,z,a),tray=group(0,.838,.144,0,root),prop=kit(tray,materials,false)
    prop.c(gold,0,.056,0,.37,.446,.11,16)
    if(index===1){
      prop.add('solid',0xe28b33,new T.SphereGeometry(.32,16,10).scale(1.22,.786,1),0,.21,0)
      for(let j=-1;j<=1;j++)prop.b(0xffdc75,j*.16,.447-j*j*.032,0,.062,.029,.29,0,.21)
    }else{
      prop.add('light',pick([0x4afce9,0xff82b2,0x94baff]),new T.IcosahedronGeometry(.233,1),0,.33,0)
      prop.c(gold,0,.582,0,.104,.098,.19)
      prop.c(dark,0,.71,0,.064,.083,.103)
    }
    prop.finish('Tray')
    if(index===2)prop.glowing.material=new T.MeshBasicMaterial({color:0x81ffff})
    goods[index]=tray
  }
  stall(-25,26,PI/2,1);stall(25,26,-PI/2,2)
  stall(-16.57,10,-PI/2,4);stall(16.57,10,PI/2,3)
  // Well curb, gilt spouts, firelit droplets, and the central star.
  block(0,20,2.63,5.6)
  const limestone=0xeebf8e
  for(let i=0;i<26;i++){
    const a=tau*i/26
    for(const [y,r,h] of [[5.44,2.25,.88],[5.953,2.3,.20]])works.box(S.rubble,i%2?0xc9a888:0xb08a72,r*sin(a),y,20+r*cos(a),r*.238,h,y<5.8?.39:.499,0,a)
  }
  c(0x254252,0,5.38,20,2.138,2.123,.65,32)
  k.add('light',0x418ba3,new T.CircleGeometry(2.12,40),0,5.776,20,0,0,-PI/2)
  k.turn('solid',limestone,[[.88,0],[.88,.87],[.49,1.05],[.28,2.03],[.42,2.22],[1.07,2.46],[1.19,2.74],[.99,2.74],[.32,2.59],[.19,3.64],[.25,3.7],[0,3.72]],0,5,20)
  for(const [y,h] of [[6,.49],[7.55,1.16],[8.71,.344]])c(gold,0,y,20,h,h,.094,32)
  const star=group(0,9.52,20),ws=kit(star,materials,false)
  ws.plaque('light',0xffef9d,ornament(.73,.86,.5,5),.092,.04,0,0,0,PI/2)
  ws.ring('solid',gold,.97,.064,0,0,0);ws.finish('Well star')
  lights.push([0,9.52,20])
  const water=group(0,5,20),wp=kit(water,materials,false)
  for(let i=0;i<12;i++)for(let j=0;j<17;j++){
    const u=j/17,a=i*tau/12,h=1.05+.92*u
    wp.gem('light',j%2?0x90e5f1:0xe7fdf9,.048,.117,.048,h*sin(a),2.66+.66*u-2.64*u*u,h*cos(a))
  }
  wp.finish('Well water')
  changes.push(t=>{star.rotation.y=t;water.position.y=4.996+.057*sin(t*12)})
  // Evening Stage
  const bells=[]
  for(let j=-6;j<=6;j++){
    works.box(S.timber,j%2?oak:0x994b2b,22+.611*j,5.25,-10.45,.602,.51,4.94)
    block(22+.611*j,-9.78,1.92,5.4)
    works.box(S.cloth,j%2?red:cream,22+.61*j,9.922,-10.34,.626,.16,5.49,0,0,.159)
    works.box(S.cloth,j%2?red:cream,22+.61*j,9.25,-7.67,.613,.56,.104)
    b(gold,22+.61*j,9.053,-7.59,.61,.047,.037)
  }
  for(let s of [-1,1]){
    works.box(S.cloth,0x8c1b41,22+3.43*s,7.31,-10.4,.53,4.3,4.91)
    c(gold,22+3.43*s,7.3,-7.88,.109,.109,4.51)
    lamp(22+3.43*s,8.25,-7.61,.92)
  }
  b(0x462046,22,7.95,-12.92,7.21,5.11,.233)
  b(dark,22,8.54,-8.96,6.94,.228,.25)
  for(let j=-1;j<=1;j++){
    const bell=group(22+j*1.93,8.53,-8.96),w=kit(bell,materials,false)
    w.c(dark,0,-.29,0,.059,.059,.72)
    w.turn('solid',gold,[[.02,-.5],[.24,-.51],[.39,-.74],[.45,-1.33],[.681,-1.58],[.68,-1.73],[.56,-1.72],[.34,-.92],[0,-.77]].reverse())
    w.c(0xd26132,0,-1.42,0,.564,.489,.112)
    w.o(dark,0,-1.78,0,.17,.219,.17)
    w.finish('Stage bell');bells.push(bell)
  }
  // Terraced wildflower borders, fruit trees, courtyard greenery and upland firs.
  const leaf=[0x4c7a48,0x6f9440,0xa8993a,0xd0902f,0xb7a43c],firs=[],woods=[]
  for(let i=0;i<298;i++){
    const x=rnd()*110-55,z=rnd()*135-42,y=ground(x,z),d=hypot(x*1.336,z-19)
    // Leave the brow of the hill open behind the traveller's shoulder.
    if(y<.66||d<46||trail(x,z)<4||abs(x)<8&&z<74||hypot(x,z-78)<13)continue
    const h=rnd()*7+4;block(x,z,.249,h)
    if(i%2){firs.push([x,y-.15,z,h*1.18,.8+.35*rnd()]);continue}
    timber(works,bed,rnd,x,y,z,h*.62,h*.34,[pick(leaf),pick(leaf)],mobile,true)
  }
  for(let i=0;i<(mobile?70:190);i++){
    const a=rnd()*tau;if(cos(a)>.9&&rnd()<.6)continue
    const [x,y,z]=shore(a,.10+.5*rnd()**1.4),h=9+13*rnd();if(y>1)woods.push([x,y-.8,z,h,1.15,.9,rnd()<.2])
  }
  spruces(world,'Upland spruces',firs,mobile?8:12,mobile?7:9,mobile?3:5)
  // The foothills carry the same trees, thinning towards the hamlets.
  for(let i=0;i<(mobile?170:430);i++){
    const j=i%7,cx=(j-3)*24,cz=-56-8*cos(j),rise=30+7*cos(j*1.87),dx=(rnd()-.5)*46,dz=rnd()*25-1,q=1-(dx*dx+dz*dz)/841
    if(q<=.04)continue
    const y=-8+rise*Math.sqrt(q),x=cx+dx,z=cz+dz
    if(y>-1&&y<rise-10.5&&!(abs(x)<36&&z>-33))woods.push([x,y-.6,z,3.2+3.4*rnd(),1.3,1.25,rnd()<.3])
  }
  spruces(world,'Woods across the water',woods,mobile?4:5,mobile?5:6,2)
  for(let s of [-1,1]){
    for(const [x,z] of [[6.84,69],[6.7,60],[10.9,49],[6,16],[13,-1],[31,21],[29,12],[28,37]]){
      const u=x*s,y=ground(u,z);block(u,z,.41,7)
      timber(works,bed,rnd,u,y,z,z>45?4.3:3.7,z>45?3.1:2.6,z>55?[0xf0702e,0xf4502e,0xd63034,0xf7a035]:[pick(leaf),pick(leaf),pick(leaf)],mobile)
    }
    for(let i=0;i<12;i++){
      const z=50+i*1.93,x=3.39*s,y=ground(x,z)
      b(oak,x,y+.36,z,.213,1.18,.22)
      c(gold,x,y+.97,z,.19,.016,.22,4)
      if(trail(x,z)>1.1)block(x,z,.142,4.5)
      for(let j=0;j<10;j++){
        const q=x+s*(rnd()*.991-.331),v=z+j*.19
        bed.clump(q,ground(q,v),v,.35+rnd()*.37,j%3===1)
      }
      if(i)for(let v of [.25,.65])r(oak,[x,ground(x,z-1.93)+v,z-1.93],[x,y+v,z],.086,.086,5)
    }
  }
  for(let i=0;i<(mobile?3300:5400);i++){
    const x=rnd()*83-41.5,z=rnd()*113-34,d=trail(x,z),y=ground(x,z)
    if(y<1||d<2.63||d>4&&rnd()<.76||hypot(x,z-20)<9||abs(x)<3&&z<20&&z>-7)continue
    for(let j=0;j<4;j++){
      const u=x+.53*rnd()-.26,v=z+.44*rnd()-.22
      bed.clump(u,ground(u,v),v,.228+.346*rnd(),j===0&&i%2===0)
    }
  }
  for(let s of [-1,1])for(let end of [-1,1]){
    const x=24.82*s,z=26+end*3.119
    c(0xc66845,x,5.31,z,.285,.441,.621,14)
    c(0xf29c62,x,5.59,z,.472,.472,.109,14)
    c(dark,x,5.647,z,.41,.41,.013,14)
    block(x,z,.441,4.5)
    for(let i=0;i<17;i++)bed.clump(x+.194*sin(i*2.4),5.581,z+.192*cos(i*2.4),.377+.23*rnd(),i%3===0)
  }
  bed.finish()
  k.finish('Town works')
  streets(world,[...lamps.map(([x,y,z,h])=>[x,y,z,h]),...[-1,1].flatMap(s=>[[s*25,8,26,1.6],[s*16.6,8,10,1.4]]),[22,8.6,-7.6,2]])
  paperLights(world,lamps)
  function dots(points,color,size,opacity=1){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
    const m=new T.PointsMaterial({map,color,opacity,size,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
    const dust=new T.Points(g,m)
    dust.name='Sparks';dust.frustumCulled=false
    scene.add(dust)
    return dust
  }
  dots(lights,0xff953c,4.1,.86)
  chimneySmoke(world,smoke,mobile?7:11)
  skyLanterns(world,rnd,map)
  const fireflies=dots(Array.from({length:2300},()=>[rnd()*90-45,6+rnd()*18,rnd()*104-29]),0xffdf65,.313)
  const coin=group(0,0,0),cc=kit(coin,materials,false)
  cc.c(gold,0,0,0,.142,.142,.051,14,0,0,PI/2)
  cc.l(cream,0,0,0,.107,.107,.066,.785)
  cc.finish('Copper coin')
  const fizz=dots(Array.from({length:120},()=>[0,0,0]),0xffdf77,.442)
  let prev=0,active=-1,born=-50,count=0
  const songs=['Ring the bells','Ring again'],beverages=['Brew a tonic','Brew rose tea','Brew stardust']
  const folk=villagers(scene,ground,{style:world.party?.style,small:mobile})
  return (time,camera,ride,hero)=>{
    const dt=Math.min(.1,time-prev);prev=time
    for(const fn of changes)fn(time,dt)
    folk(time,hero,camera)
    key.intensity=0
    if(!ride)for(const [x,y,z] of counters){
      const d=hypot(hero.x-x,hero.z-z)
      if(d>8)continue
      key.position.set(x,y,z)
      key.intensity=(8.641+.157*sin(time*5))*(1-T.MathUtils.smoothstep(d,4.1,8))
      break
    }
    fireflies.position.set(.31*sin(time),.46*cos(.79*time),.59*cos(.414*time))
    const elapsed=time-born
    if(!ride){
      const targets=[[0,20,7.8],[-25,26,5.34],[25,26,5.34],[-22,-14,11.56],[22,-9,6.89]]
      for(let i=0;i<5;i++){
        const [x,z,r]=targets[i]
        if(hypot(hero.x-x,hero.z-z)>r)continue
        const labels=['Toss a copper coin','Bake a loaf',beverages[count%3],brake?'Release the brake':'Stop the mill',songs[+(active===4)]]
        const results=['Wish sent','Fresh from the oven','Tonic bottled',brake?'Sails slowing':'Sails turning','Evening song']
        world.prompt?.(active===i&&elapsed<2.18?results[i]:labels[i],()=>{
          if(time-born<.654)return
          born=time;active=i
          if(i===3)brake=!brake
          if(i===2){
            goods[2].children.find(m=>m.material.isMeshBasicMaterial).material.color.setHex([0x31edcd,0xff7dbe,0x9f80ff][count++%3])
          }
          world.chime?.()
        },[[0,6,20],[-24.6,6.5,26],[24.6,6.5,26],[-21.5,6.6,-9.6],[22,7.4,-8.6]][i])
        break
      }
    }else{
      const u=(time-ride.since)*.087
      if(ride.deck){
        camera.position.set(-22+17*sin(u-.32),22.8+4*cos(.82*u),-12+18*cos(u-.32))
        camera.lookAt(-22,14,-12)
      }else{
        camera.position.set(41*sin(u),28-5*cos(u),16+42*cos(u))
        camera.lookAt(0,9,10)
      }
      camera.rotation.y-=ride.turn||0
      camera.rotation.x-=.87*((ride.lift??.52)-.52)
    }
    coin.visible=active===0&&elapsed<1.08
    if(coin.visible){
      const u=elapsed/1.08
      coin.position.set(.18,6.28+6.86*u*(1-u)-.567*u,25.5-4.27*u)
      coin.rotation.x=14*u
    }
    for(let i of [1,2]){
      const u=active===i?sin(Math.min(1,elapsed/2.46)*PI):0
      goods[i].position.y=.838+.847*u
      goods[i].rotation.y=active===i?Math.min(1,elapsed/2.46)*tau:0
    }
    for(let i=0;i<3;i++){
      const u=Math.max(0,elapsed-.23*i)
      bells[i].rotation.z=active===4?sin(8*u)*Math.exp(-u*.95)*.94:0
    }
    const u=(elapsed-(active===0?1:0))/2.05
    fizz.visible=u>0&&u<1&&active!==3
    if(fizz.visible){
      const [x,y,z]=[[0,5.83,21.37],[-25,6.03,26],[25,6.03,26],[],[22,7.1,-8.67]][active]
      fizz.material.opacity=1-u
      for(let i=0;i<120;i++){
        const q=(.5+.5*sin(i*58))*u
        fizz.geometry.attributes.position.setXYZ(i,x+q*2.87*sin(i*2.4),y+u*(2+4*sin(i*77)**2)-2*u*u,z+q*2*cos(i*2.4))
      }
      fizz.geometry.attributes.position.needsUpdate=true
    }
  }
}
