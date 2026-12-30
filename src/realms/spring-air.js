import * as T from 'three'
import {optics,surfaceGrid,waterCode} from '../scenery/water-optics.js'
import {random} from '../route.js'
const {sin,cos,PI,abs,hypot,floor,ceil,min,max,sqrt,atan2}=Math,tau=PI*2
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=V(0,1,0)
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}

// Fallen petals, one to a cell, each notched at the tip. Far away they settle
// into their average tone, so a carpet of them never sparkles.
export const petalGLSL=`
float cellHash(vec2 p){p=fract(p*vec2(.1234,.3454));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float fallen(vec2 p,float density){
  vec2 g=floor(p),f=fract(p)-.5;
  float a=cellHash(g)*6.283,px=max(fwidth(p.x),fwidth(p.y));
  f-=(vec2(cellHash(g+3.1),cellHash(g+5.3))-.5)*.42;
  f=mat2(cos(a),sin(a),-sin(a),cos(a))*f;
  float e=max(length(vec2(f.x*(1.75-f.y),f.y))-.27,.1-length(f-vec2(0.,.29)));
  float cover=(1.-smoothstep(-px,px,e))*step(cellHash(g+7.7),density);
  return mix(cover,density*.15,smoothstep(.22,.7,px));
}
`
const SUN='vec3(-.644,.624,-.443)'

// Four painted tiles: a forked cherry spray, a full cluster, a cedar bough and
// an azalea. Every flower has five notched petals, a blush heart and stamens.
function foliageAtlas(res){
  const n=res/2,k=n/512,img=new Float32Array(res*res*4),r=random(5521)
  let ox=0,oy=0
  function stamp(x,y,rad,shade){
    x*=k;y*=k;rad=rad*k+1
    for(let j=max(1,floor(y-rad));j<=min(n-2,ceil(y+rad));j++)for(let i=max(1,floor(x-rad));i<=min(n-2,ceil(x+rad));i++){
      const c=shade((i+.5-x)/k,(j+.5-y)/k);if(!c||c[3]<=0)continue
      const at=4*((j+oy)*res+i+ox),a=min(1,c[3]),b=img[at+3]
      for(let q=0;q<3;q++)img[at+q]=b>0?img[at+q]*(1-a)+c[q]*a:c[q]
      img[at+3]=b+(1-b)*a
    }
  }
  const edge=d=>min(1,max(0,.5-d*k))
  function stem(x,y,u,v,w,t,c){
    const dx=u-x,dy=v-y,l=dx*dx+dy*dy
    stamp((x+u)/2,(y+v)/2,sqrt(l)/2+w+1,(a,b)=>{
      const px=a+(u-x)/2,py=b+(v-y)/2,s=min(1,max(0,(px*dx+py*dy)/l)),d=hypot(px-s*dx,py-s*dy),q=w+(t-w)*s
      const lit=1.2-.5*d/q*(py*dx>px*dy?1:-.4)
      return [c[0]*lit,c[1]*lit,c[2]*lit,edge(d-q)]
    })
  }
  function flower(x,y,s,turn,light,tilt=1){
    const ca=cos(turn),sa=sin(turn)
    stamp(x+2,y-3,s*1.05,(a,b)=>{const d=hypot(a,b)/s;return [150,66,104,.42*(1-smooth(.55,1.02,d))]})
    stamp(x,y,s*1.1,(a,b)=>{
      const u=a*ca+b*sa,v=(b*ca-a*sa)/tilt,d=hypot(u,v)/s,q=atan2(v,u)*5/tau,f=abs(q-Math.round(q))*2
      const lobe=(.62+.4*sqrt(max(0,1-f*f*1.02)))*(1-.17*max(0,1-f*5.5)),e=(d-lobe)*s
      const g=smooth(.05,.95,d),fold=1-.13*smooth(.72,1,f),vein=1-.05*max(0,1-abs(f-.33)*14)
      const rim=1-.12*smooth(-2.4,-.4,e),t=light*fold*vein*rim
      if(d<.13)return [214,92,96,1]
      return [255*t,(178+68*g)*t,(200+48*g)*t,edge(e)]
    })
    for(let i=0;i<9;i++){
      const a=turn+i*tau/9,l=s*(.27+.17*r())
      stem(x,y,x+cos(a)*l,y+sin(a)*l*tilt,.8,.5,[250,214,205])
      stamp(x+cos(a)*l,y+sin(a)*l*tilt,2.1,(p,q)=>[255,206,96,edge(hypot(p,q)-1.7)])
    }
  }
  const bud=(x,y,a,s)=>{stem(x,y,x+cos(a)*s,y+sin(a)*s,1.6,4.6,[226,82,124]);stem(x,y,x+cos(a)*s*.4,y+sin(a)*s*.4,2.6,3,[120,48,52])}
  const leaf=(x,y,a,l,w,c)=>{
    const ca=cos(a),sa=sin(a)
    stamp(x+ca*l/2,y+sa*l/2,l*.62,(p,q)=>{const u=(p*ca+q*sa)/l+.5,v=q*ca-p*sa,m=w*sin(PI*min(1,max(0,u))**.8);const t=(v>0?1.1:.84)*(.86+.24*u);return u<0||u>1?null:[c[0]*t,c[1]*t,c[2]*t,edge(abs(v)-m)]})
  }
  // Tile 0. Airy: a crooked twig that carries umbels with sky between them.
  const bark=[104,66,64],nodes=[]
  let px=256,py=0
  for(let i=1;i<=6;i++){
    const x=256+34*sin(i*2.1),y=i*72;stem(px,py,x,y,7.6-i*.85,7-i*.85,bark);px=x;py=y
    const s=i%2?1:-1
    for(const q of [s,-s*.7]){
      const l=(188-i*17)*(.7+.4*r())*abs(q),a=PI/2-q*(1.02-.05*i),mx=x+cos(a+.2*q)*l*.5,my=y+sin(a+.2*q)*l*.5,ex=x+cos(a)*l,ey=min(468,y+sin(a)*l)
      stem(x,y,mx,my,3.4,2.5,bark);stem(mx,my,ex,ey,2.5,1.5,bark);nodes.push([mx,my,.8],[ex,ey,1.1])
    }
  }
  nodes.push([px,py,1.2],[px-14,py+22,.9])
  for(const [x,y,w] of nodes)for(let i=0;i<5+3*w;i++){
    const a=r()*tau,d=(10+34*r())*w,u=min(480,max(32,x+cos(a)*d)),v=min(480,max(30,y+sin(a)*d*.86))
    stem(x,y,u,v,1.2,1,[150,92,80])
    if(i%5===4)bud(u,v,a,13);else if(i%9===5)leaf(u,v,a,20,5,[190,128,92]);else flower(u,v,17+7*r(),r()*tau,.86+.15*r(),.62+.38*r())
  }
  // Tile 1. The full cluster that closes the inside of a bough.
  ox=n
  for(let i=0;i<9;i++){const a=i*2.4;stem(256,250,256+cos(a)*180,250+sin(a)*180,4,1.4,bark)}
  for(let i=0;i<150;i++){
    const a=i*2.39996,f=sqrt((i+.5)/150),d=218*f*(.86+.16*sin(a*3+1)+.07*sin(a*7));if(f>.45&&r()<.2)continue
    flower(256+cos(a)*d,256+sin(a)*d,18+8*r(),r()*tau,.78+.22*r(),.6+.4*r())
  }
  // Tile 2. Cedar: a drooping rib with combed, overlapping needle sprays.
  ox=0;oy=n
  stem(256,0,250,470,7,2,[92,66,48])
  for(let i=0;i<46;i++){
    const t=i/46,s=i%2?1:-1,y=16+t*440,l=(210*(1-t)**.62+30)*(.8+.3*r()),a=PI/2-s*(1.12-.45*t),x=256-6*t
    const ex=x+cos(a)*l,ey=min(496,y+sin(a)*l);stem(x,y,ex,ey,2.2,1,[84,74,48])
    stem(x,y,x+(ex-x)*.86,y+(ey-y)*.86,8,4,[84,110,80])
    for(let j=1;j<13;j++)for(const q of [-1,1]){
      const f=j/13,g=.62+.5*r();stem(x+(ex-x)*f,y+(ey-y)*f,x+(ex-x)*f+cos(a+q*.75)*(30-14*f),min(504,y+(ey-y)*f+sin(a+q*.75)*(30-14*f)),2.8,1.1,[134*g,164*g,122*g])
    }
  }
  // Tile 3. Azalea: small leathery leaves with a scatter of open flowers.
  ox=n
  for(let i=0;i<230;i++){
    const a=PI*(.02+.96*r()),d=sqrt(r())*(215+22*sin(a*9)),x=256+cos(a)*d*1.08,y=14+sin(a)*d*1.75,g=.5+.5*r()
    leaf(x,min(470,y),r()*tau,30+14*r(),8,[120*g,166*g,82*g])
  }
  for(let i=0;i<26;i++){const a=PI*(.08+.84*r()),d=190*sqrt(r());flower(256+cos(a)*d,40+sin(a)*d*1.75,17+5*r(),r()*tau,.9+.1*r(),.7)}
  // Bleed colour into the empty texels, then shrink by hand. Each level keeps
  // the coverage of the first, so far crowns stay as full as near ones.
  const mips=[],cutoff=.42
  let size=res,src=img
  const covered=(d,g,s)=>{let c=0;for(let i=3;i<d.length;i+=4)if(d[i]*s>cutoff)c++;return c/(g*g)}
  const goal=[0,1,2,3].map(()=>covered(src,size,1))[0]
  while(true){
    let s=1
    if(size<res&&size>8){let a=.4,b=5;for(let i=0;i<9;i++){s=(a+b)/2;covered(src,size,s)>goal?b=s:a=s}}
    const out=new Uint8Array(size*size*4)
    for(let i=0;i<out.length;i+=4){
      const tile=(i/4%size>=size/2?1:0)+(floor(i/4/size)>=size/2?2:0),a=src[i+3],m=[[246,206,218],[246,206,218],[84,104,70],[72,98,52]][tile]
      for(let q=0;q<3;q++)out[i+q]=min(255,a>.02?src[i+q]:m[q])
      out[i+3]=min(255,a*s*255)
    }
    mips.push({data:out,width:size,height:size})
    if(size===1)break
    const half=size/2,next=new Float32Array(half*half*4)
    for(let j=0;j<half;j++)for(let i=0;i<half;i++){
      let a=0;const c=[0,0,0]
      for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){const q=4*((2*j+v)*size+2*i+u),w=src[q+3];a+=w;for(let e=0;e<3;e++)c[e]+=src[q+e]*w}
      const q=4*(j*half+i);for(let e=0;e<3;e++)next[q+e]=a?c[e]/a:0;next[q+3]=a/4
    }
    src=next;size=half
  }
  const t=new T.DataTexture(mips[0].data,res,res)
  t.mipmaps=mips;t.generateMipmaps=false;t.colorSpace=T.SRGBColorSpace
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true
  return t
}

// Cherries, cedars and azaleas. Limbs are grown first and flowers follow them.
// Flat tiers of blossom part around the lens and leave the sky between them.
export function grove({scene,tex,clock,mobile},clear=()=>true){
  const r=random(9127),R=(a=0,b=1)=>a+(b-a)*r()
  const sets=new Map(),wood={p:[],c:[],i:[]}
  const place=V(),side=V(),tip=V(),tint=new T.Color()
  const set=key=>{if(!sets.has(key))sets.set(key,{p:[],n:[],u:[],c:[],s:[],i:[]});return sets.get(key)}
  function card(o,at,dir,w,h,tile,normal,color,low,high){
    // Any roll about the stem will do. The mix is what reads as volume.
    side.set(R(-1,1),R(-1,1),R(-1,1)).cross(dir);if(side.lengthSq()<.01)side.set(dir.y,-dir.x,0)
    side.normalize().multiplyScalar(w/2);tip.copy(at).addScaledVector(dir,h)
    const k=o.p.length/3
    for(const [q,e,f] of [[at,-1,0],[at,1,0],[tip,1,1],[tip,-1,1]]){
      place.copy(q).addScaledVector(side,e);o.p.push(place.x,place.y,place.z);o.n.push(normal.x,normal.y,normal.z)
      o.u.push(tile%2*.5+.25+e*.247,(tile>1?.5:0)+.003+f*.494);o.c.push(color.r,color.g,color.b);o.s.push(f?high:low)
    }
    o.i.push(k,k+1,k+2,k,k+2,k+3)
  }
  function limb(path,r0,r1,sides,color){
    const start=wood.p.length/3,c=new T.Color(color);let u=V(1,.13,.07)
    path.forEach((p,i)=>{
      const axis=(path[i+1]||p).clone().sub(path[i-1]||p).normalize(),v=axis.clone().cross(u).normalize();u=v.clone().cross(axis).normalize()
      const t=i/(path.length-1),rad=r0+(r1-r0)*t**.8
      for(let j=0;j<sides;j++){
        const a=tau*j/sides,q=rad*(sides>5?1+.13*sin(a*3+i)+.07*sin(a*5+2*i):1)
        place.copy(p).addScaledVector(u,cos(a)*q).addScaledVector(v,sin(a)*q);wood.p.push(place.x,place.y,place.z);wood.c.push(c.r,c.g,c.b)
        if(i){const b=start+i*sides,m=(j+1)%sides;wood.i.push(b+j-sides,b+m,b+j,b+j-sides,b+m-sides,b+m)}
      }
    })
  }
  const bend=(a,b,sag,n)=>{
    const m=a.clone().lerp(b,.5).add(V(R(-sag,sag),R(-.2*sag,sag),R(-sag,sag)))
    // Old cherry wood never runs straight. Each knuckle steps a little aside.
    return new T.QuadraticBezierCurve3(a,m,b).getPoints(n).map((p,i)=>i&&i<n?p.add(V(R(-sag,sag),R(-sag,sag),R(-sag,sag)).multiplyScalar(.34)):p)
  }
  const pads=[]
  function pad(o,c,rad,flat,count,size,color,heart,top){
    const d=V(),q=V(),n=V()
    for(let i=0;i<count;i++){
      const y=1-1.62*(i+.5)/count,a=i*2.39996+c.x,e=sqrt(max(0,1-y*y)),f=R(.3,.86)
      d.set(e*cos(a),y,e*sin(a));q.copy(c).add(V(d.x*rad*f,d.y*rad*flat*f,d.z*rad*f))
      const s=size*R(.78,1.22),inner=i%3===2
      const w=V(d.x+R(-.5,.5),d.y*.55+R(-.32,.42),d.z+R(-.5,.5)).normalize()
      if(!clear(q.x+w.x*s*.6,q.y+w.y*s*.6,q.z+w.z*s*.6,s*.5))continue
      n.copy(d).multiplyScalar(.8).add(place.copy(q).sub(heart).normalize().multiplyScalar(.45));n.y+=.2;n.normalize()
      const lift=(.42+.58*smooth(-.75,.55,d.y))*(.72+.28*top),v=R(.95,1.05)
      tint.copy(color).multiplyScalar(v)
      if(inner)q.addScaledVector(w,-s*.35)
      card(o,q,w,s,s*(inner?1:1.12),inner?1:0,n,tint,lift*(inner?.8:.72),min(1,lift*1.1))
    }
  }
  function cherry(x,y,z,h,color,far=false){
    const o=set(far?'far':z>38?'bridge':'garden'),c=new T.Color(color)
    const root=V(x,y-.35,z),fork=V(x+.068*h,y+.267*h,z-.08*h),heart=V(x+.05*h,y+.5*h,z-.06*h)
    const bark=0x6d4c4a,sides=far?4:mobile?6:9
    const trunk=bend(root,fork,.035*h,far?2:5)
    limb(trunk,.05*h,.034*h,sides,bark)
    if(!far){
      // Surface roots spread and dive back into the bank.
      for(let i=0;i<6;i++){const a=i*1.05+x,l=h*R(.07,.12);limb([V(x+cos(a)*h*.018,y+.055*h,z+sin(a)*h*.018),V(x+cos(a)*l*.6,y+.02*h,z+sin(a)*l*.6),V(x+cos(a)*l*1.25,y-.16,z+sin(a)*l*1.25)],.026*h,.009*h,mobile?4:5,bark)}
    }
    const limbs=far?3:6,cards=far?(mobile?9:15):mobile?16:27
    for(let j=0;j<limbs;j++){
      const a=j*2.4+x,reach=h*R(.24,.4),rise=h*(.2+.34*((j*.618+.3)%1))
      const end=V(fork.x+cos(a)*reach,fork.y+rise,fork.z+sin(a)*reach),path=bend(fork,end,.075*h,far?2:6),collar=[fork.clone().add(V(-.012*h,-.05*h,.014*h)),...path]
      limb(collar,.033*h,.008*h,far?3:mobile?5:6,bark)
      const boughs=far?3:4
      for(let i=0;i<boughs;i++){
        const from=path[min(path.length-1,1+floor((i+.6)/boughs*(path.length-1)))],b=a+(i%2?1:-1)*R(.5,1.25),l=h*R(.09,.17)
        const p=i===boughs-1?end.clone().add(V(0,.03*h,0)):V(from.x+cos(b)*l,from.y+h*R(.03,.1),from.z+sin(b)*l)
        const rad=h*R(.1,.145)*(far?1.32:1)
        if(!clear(p.x,p.y,p.z,rad*.35))continue
        if(!far){
          limb(bend(from,p,.02*h,3),.0095*h,.0035*h,4,bark)
          for(let q=0;q<(mobile?2:4);q++){const g=q*1.7+b;limb([p,V(p.x+cos(g)*rad*.55,p.y+rad*.16,p.z+sin(g)*rad*.55),V(p.x+cos(g+.3)*rad*.95,p.y+rad*R(.1,.42),p.z+sin(g+.3)*rad*.95)],.0036*h,.0012*h,3,bark)}
        }
        const top=smooth(.3,.92,(p.y-y)/h)
        tint.copy(c);const shade=tint.clone().multiplyScalar(R(.95,1.04))
        pad(o,p,rad,.6,cards,min(2.3,h*.112)*(far?1.62:mobile?1.24:1),shade,heart,top)
        pads.push([p.x,p.z,rad])
      }
    }
    if(!far)pads.push([x,z,h*.3])
  }
  function cedar(x,y,z,h,color,dense=1){
    const o=set('far'),c=new T.Color(color),n=V(),w=V(),q=V()
    limb([V(x,y-.4,z),V(x,y+h*.9,z)],.02*h,.004*h,4,0x59453d)
    const tiers=mobile?9:13,arms=mobile?4:5
    for(let i=0;i<tiers;i++)for(let j=0;j<arms;j++){
      const t=(i+.5*(j%2))/tiers,a=j*tau/arms+i*1.1+R(-.25,.25),l=h*(.245*(1-t)**.8+.03)*R(.85,1.15)
      q.set(x+cos(a)*l*.04,y+h*(.13+.84*t),z+sin(a)*l*.04);w.set(cos(a),-.42-.35*(1-t)+(i===tiers-1?1.5:0),sin(a)).normalize()
      n.set(cos(a)*.8,.55,sin(a)*.8).normalize()
      tint.copy(c).multiplyScalar(R(.86,1.12)*(.7+.42*t));card(o,q,w,l*1.02,l*1.2,2,n,tint,.42+.2*t,.86+.14*t)
    }
  }
  function azalea(x,y,z,s,color){
    const o=set(z>30?'bridge':'garden'),c=new T.Color(color),n=V(),w=V(),q=V()
    for(let i=0;i<(mobile?6:10);i++){
      const a=i*2.4+x,e=R(.1,.42)*s;q.set(x+cos(a)*e,y-.05,z+sin(a)*e);w.set(cos(a)*R(.2,.8),1,sin(a)*R(.2,.8)).normalize();n.set(cos(a)*.7,.72,sin(a)*.7).normalize()
      tint.copy(c).multiplyScalar(R(.85,1.12));card(o,q,w,s*R(.9,1.2),s*R(.62,.86),3,n,tint,.4,1)
    }
  }
  function finish(){
    const map=foliageAtlas(mobile?1024:2048)
    const m=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.42,alphaToCoverage:true})
    m.onBeforeCompile=s=>{
      s.uniforms.breeze=clock;s.uniforms.mottle={value:tex}
      s.vertexShader='attribute float shelter;uniform float breeze;varying float vShelter;varying vec3 vLobe,vAtWorld;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        float lag=dot(position,vec3(.37,.21,.43));
        transformed+=vec3(.05*sin(breeze*1.25+lag)+.022*sin(breeze*2.9+lag*3.1),.028*sin(breeze*1.7+lag*1.9),.036*cos(breeze*1.1+lag*1.3))*shelter;
        vShelter=shelter;vLobe=normal;vAtWorld=transformed;`)
      s.fragmentShader='varying float vShelter;varying vec3 vLobe,vAtWorld;uniform sampler2D mottle;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`
        vec3 ray=vAtWorld-cameraPosition;float away=length(ray);
        // Flowers right in front of the lens step aside.
        if(away<1.2&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>smoothstep(.45,1.2,away))discard;
        // A card seen on its edge would smear, so it thins out first.
        diffuseColor.a*=smoothstep(.05,.26,abs(dot(normalize(cross(dFdx(vAtWorld),dFdy(vAtWorld))),ray/away)));
        #include <alphatest_fragment>
        float patchy=texture2D(mottle,vAtWorld.xz*.031+vAtWorld.y*.043).r-.5;
        float key=dot(normalize(vLobe),${SUN})+patchy*.55,soft=.07+fwidth(key);
        float sunny=smoothstep(.06-soft,.06+soft,key),crest=smoothstep(.56-soft,.56+soft,key);
        vec3 self_=diffuseColor.rgb;
        vec3 lit=mix(vec3(.74,.62,.83),vec3(1.,.93,.95),sunny);lit=mix(lit,vec3(1.2,1.1,1.02),crest);
        lit*=mix(vec3(.58,.38,.52),vec3(1.),smoothstep(.1,.9,vShelter));
        // Petals are thin. Against the sun they hold the light inside them.
        float through=pow(max(dot(ray/away,${SUN}),0.),3.);
        lit+=vec3(.42,.27,.24)*through*(.4+.6*vShelter);
        diffuseColor.rgb=self_*lit;`)
    }
    for(const [key,o] of sets){
      const g=new T.BufferGeometry()
      for(const [name,a,n] of [['position',o.p,3],['normal',o.n,3],['uv',o.u,2],['color',o.c,3],['shelter',o.s,1]])g.setAttribute(name,new T.Float32BufferAttribute(a,n))
      g.setIndex(o.i)
      const mesh=new T.Mesh(g,m);mesh.name='Hanamori • '+key+' blossom';mesh.castShadow=true;scene.add(mesh)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(wood.p,3));g.setAttribute('color',new T.Float32BufferAttribute(wood.c,3));g.setIndex(wood.i);g.computeVertexNormals()
    const bark=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});bark.userData.bump=1.5
    bark.onBeforeCompile=s=>{
      s.uniforms.grain={value:tex}
      s.vertexShader='varying vec3 vP,vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vN=normal;')
      s.fragmentShader='varying vec3 vP,vN;uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        // Cherry bark: satin plates broken by level rows of corky pores.
        float turn=atan(vN.z,vN.x),near=1.-smoothstep(9.,26.,distance(vP,cameraPosition));
        float plate=texture2D(grain,vec2(turn*.12+vP.x*.05,vP.y*.11)).r,row=texture2D(grain,vec2(turn*.21+vP.z*.04,vP.y*1.35)).r;
        float pore=smoothstep(.57,.66,row)*near;
        diffuseColor.rgb*=.66+.72*plate;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.2,.16),pore*.75);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.45,.38),smoothstep(.6,.7,texture2D(grain,vP.xz*.09+vP.y*.07).r)*.55);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.17,.045),smoothstep(.35,.8,vN.y+plate*.7-smoothstep(3.6,7.5,vP.y)*.9)*.8);`)
    }
    const mesh=new T.Mesh(g,bark);mesh.name='Hanamori • cherry wood';mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
  }
  return {cherry,cedar,azalea,finish,pads}
}

// Boulders are spheres cut by a few planes and worn smooth. Moss keeps to the
// tops, a dark wet band to the waterline.
export function boulders({scene,tex,mobile}){
  const r=random(3391),p=[],c=[],idx=[],color=new T.Color()
  const forms=[1,2].map(detail=>{
    const g=new T.IcosahedronGeometry(1,detail),at=g.attributes.position,seen=new Map(),pts=[],tri=[]
    for(let i=0;i<at.count;i++){
      const key=[at.getX(i),at.getY(i),at.getZ(i)].map(v=>v.toFixed(3)).join()
      if(!seen.has(key)){seen.set(key,pts.length);pts.push(V().fromBufferAttribute(at,i))}
      tri.push(seen.get(key))
    }
    g.dispose();return {pts,tri}
  })
  function rock(x,y,z,w,h,d,hero=false,tone=0x8a8288){
    const {pts,tri}=forms[hero&&!mobile?1:0],start=p.length/3,cut=[],turn=r()*tau,ca=cos(turn),sa=sin(turn)
    for(let i=0;i<9;i++){const a=i*2.4+r(),e=r()*1.5-.45;cut.push([V(cos(a)*cos(e),sin(e),sin(a)*cos(e)),.66+.26*r()])}
    color.set(tone).multiplyScalar(.82+.36*r())
    for(const q of pts){
      let s=1;for(const [n,l] of cut){const k=q.dot(n);if(k>0)s=min(s,l/k)}
      s=s*.9+.1;s*=1+.05*sin(q.x*9+turn)*cos(q.z*8)
      const u=q.x*s*w,v=q.z*s*d;p.push(x+u*ca+v*sa,y+q.y*s*h,z-u*sa+v*ca);c.push(color.r,color.g,color.b)
    }
    for(const i of tri)idx.push(start+i)
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals()
    const mesh=new T.Mesh(g,stone(tex));mesh.name='Hanamori • mossy stone';mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
  }
  return {rock,finish}
}
export function stone(tex){
  const m=new T.MeshLambertMaterial({vertexColors:true});m.userData.bump=2.1
  m.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex}
    s.vertexShader='varying vec3 vP,vN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;vN=mat3(modelMatrix)*normal;')
    s.fragmentShader='varying vec3 vP,vN;uniform sampler2D grain;\n'+petalGLSL+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 n=normalize(vN),w=abs(n);vec2 q=w.y>.6?vP.xz:w.x>w.z?vP.zy:vP.xy;
      float broad=texture2D(grain,q*.045+vP.y*.013).r,mid=texture2D(grain,q*.21).r,vein=texture2D(grain,vec2(q.x*.07,q.y*.62)).r;
      diffuseColor.rgb*=.5+.6*mid+.36*vein;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.49,.4),smoothstep(.62,.7,broad*.6+mid*.42)*.6);
      float moss=smoothstep(.42,.72,n.y+(broad-.5)*1.5+(mid-.5)*.7)*smoothstep(3.05,3.7,vP.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.075,.13,.028),vec3(.27,.35,.075),mid*.8+broad*.4-.1),moss*.94);
      float drop=fallen(vP.xz*5.,.34*smoothstep(.55,.85,n.y))*step(3.2,vP.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.96,.66,.75),drop*.9);
      diffuseColor.rgb*=mix(vec3(.4,.43,.47),vec3(1.),smoothstep(2.95,3.42,vP.y+.18*(mid-.5)));`)
  }
  return m
}

export function morning({scene,clock,tex,mobile},rnd){
  const sky=new T.Mesh(new T.SphereGeometry(1,36,24),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,uniforms:{t:clock,noiseMap:{value:tex}},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
    fragmentShader:`varying vec3 ray;uniform sampler2D noiseMap;uniform float t;
      void main(){
        vec3 d=normalize(ray);
        vec2 uv=d.xz/(.055+max(0.,d.y))*vec2(.05,.13)+t*.00082;
        float n=.56*texture2D(noiseMap,uv).r+.29*texture2D(noiseMap,uv*3.4).r+.15*texture2D(noiseMap,uv*12.).r;
        float r=length(d-normalize(vec3(-.64,.41,-1.)));
        vec3 sky=mix(vec3(1.,.699,.622),vec3(.257,.541,.842),smoothstep(.0,.38,d.y));
        sky=mix(sky,vec3(.074,.257,.688),smoothstep(.24,.87,d.y));
        vec3 cloud=mix(vec3(.76,.739,.896),vec3(1.,.93,.873),smoothstep(.48,.608,n));
        sky=mix(sky,cloud,smoothstep(.459,.535,n)*.92);
        sky+=vec3(1.,.69,.412)*(.72*exp(-r*6.)+.93*(1.-smoothstep(.068,.069,r)));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.frustumCulled=false;sky.renderOrder=-8;scene.add(sky)
  // Three ranges. The nearest is wooded with cedar and wild cherry, the others
  // rise through valley mist to old snow.
  const pos=[],band=[],idx=[],N=mobile?210:330,H=mobile?10:16
  for(let layer=0;layer<3;layer++){
    const d=112+82*layer,start=pos.length/3
    for(let i=0;i<=N;i++){
      const a=2*PI*(i%N)/N+1.59*layer,ridge=.53+.23*cos(5*a)+.11*cos(14*a)+.076*sin(37*a)+.03*sin(83*a)
      const h=d*(.043+ridge*(.29+.156*layer))
      for(let j=0;j<=H;j++){
        const t=j/H,spur=sin(23*a+2.2*t)*.05*(1-t)+.03*sin(61*a+5*t)
        const R=d*(.66+.44*t+.11*sin(7*a+t*1.6)+.036*cos(a*29+t*5.7)+spur)
        pos.push(R*sin(a),-4+(h+4)*t*(1-.05*sin(47*a+3*layer)*t),R*cos(a)+12);band.push(layer,t)
        if(i&&j){const k=start+i*(H+1)+j;idx.push(k-H-2,k-H-1,k,k-H-2,k,k-1)}
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('band',new T.Float32BufferAttribute(band,2));geo.setIndex(idx);geo.computeVertexNormals()
  const range=new T.Mesh(geo,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{rough:{value:tex}},
    vertexShader:'attribute vec2 band;varying vec3 at,n;varying vec2 b;void main(){at=position;n=normal;b=band;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 at,n;varying vec2 b;uniform sampler2D rough;
      float tall(vec2 q){return texture2D(rough,q*vec2(.62,.8)).r*.6+texture2D(rough,q*vec2(2.3,2.6)+.3).r*.26;}
      void main(){
        float s=1./(1.+b.x*.8),turn=atan(at.x,at.z-12.);vec2 q=vec2(turn*3.,at.y*.011*s);
        vec3 k=normalize(n);if(dot(k,cameraPosition-at)<0.)k=-k;
        float e=.004,h=tall(q),dx=tall(q+vec2(e,0.))-h,dy=tall(q+vec2(0.,e))-h;
        vec3 out_=normalize(vec3(at.x,0.,at.z-12.)),along=vec3(out_.z,0.,-out_.x);
        k=normalize(k-(along*dx+vec3(0.,1.,0.)*dy)*(b.x<.5?9.:15.));
        float key=dot(k,${SUN}),lit=smoothstep(-.06,.12,key)*.62+smoothstep(.46,.6,key)*.38;
        float grove_=texture2D(rough,q*vec2(1.7,2.2)).r,crowns=texture2D(rough,q*vec2(23.,17.)).r;
        vec3 wood=mix(vec3(.07,.15,.13),vec3(.17,.29,.17),crowns);
        wood=mix(wood,vec3(.86,.5,.6)*(.6+.7*crowns),smoothstep(.53,.62,grove_+.24*(crowns-.5))*smoothstep(.95,.3,b.y));
        vec3 rock=mix(vec3(.16,.17,.23),vec3(.36,.34,.4),h*1.3);
        float snow=smoothstep(.72,.86,b.y+.5*(h-.45)+k.y*.2);
        rock=mix(rock,vec3(.93,.92,.97),snow);
        float line_=b.x<.5?.82:.33;vec3 c=mix(wood,rock,smoothstep(line_,line_+.13,b.y+.55*(h-.45)));
        c*=mix(vec3(.5,.55,.86),vec3(1.24,1.08,.94),lit);
        float air=mix(.16,.6,b.x*.5),low=exp(-max(at.y-2.,0.)*(.075-.022*b.x));
        c=mix(c,vec3(.62,.68,.88),air);
        c=mix(c,vec3(1.,.83,.82),low*(.52+.2*(texture2D(rough,vec2(turn*1.3,at.y*.006)).r-.5)));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`}))
  range.name='Hanamori • ranges';scene.add(range)
}

export function pools(world,steam,rnd){
  const {scene,renderer,tex,clock,mobile}=world
  const pool=optics(world,2.925,[-82,-64,164,164],mobile?384:640,mobile?384:640)
  pool.bake()
  const sluice={value:1},impact={value:-30}
  const mirror=new T.WebGLCubeRenderTarget(mobile?256:448,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const probe=new T.CubeCamera(.2,630,mirror)
  probe.position.set(12,3.19,49)
  if(renderer?.isWebGLRenderer)probe.update(renderer,scene)
  const mat=new T.ShaderMaterial({
    uniforms:{...pool.uniforms,reflects:{value:mirror.texture},nMap:{value:tex},t:clock,flow:sluice,impact},
    vertexShader:`varying vec3 p;uniform float t;
      void main(){
        p=position;
        p.y=2.925+.014*sin(.93*p.x+1.62*p.z+t*1.5)+.023*cos(.73*p.z-.84*p.x+t);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 p;uniform float t,flow,impact;uniform sampler2D nMap;uniform samplerCube reflects;
      ${waterCode}${petalGLSL}
      void main(){
        vec2 uv=p.xz;
        vec3 viewDir=normalize(cameraPosition-p);
        float a=.014*cos(.93*p.x+1.62*p.z+t*1.5),b=.023*sin(.73*p.z-.84*p.x+t);
        vec4 wave=waveField(uv*vec2(1.63,2.26),t*.66);
        vec2 bank=bankDepth(uv);
        float nearRim=1.-smoothstep(.04,2.86,bank.x);
        vec2 away=uv-vec2(-45.,34.);
        float r=length(away);
        float hot=1.-smoothstep(4.,13.,length(uv-vec2(-43.,34.)));
        float wake=sin(7.3*r-4.9*t)*exp(-.43*r)*flow;
        float diff=length(uv-vec2(9.23,28.27))-(t-impact)*2.16;
        float ring=exp(-diff*diff)*sin(diff*8.)*exp(-max(0.,t-impact)*.47);
        vec2 slope=-a*vec2(.93,1.62)+b*vec2(-.84,.73)+wave.xy*.122+away/max(r,.01)*wake*.136+vec2(.058*ring);
        vec3 normal=normalize(vec3(slope.x,1.,slope.y));
        vec3 ref=reflect(-viewDir,normal);
        float travel=clamp((22.-p.z)/min(-.03,ref.z),8.,75.);
        vec3 mirrored=textureCube(reflects,normalize(p+ref*travel-vec3(12.,3.19,49.))).rgb;
        vec3 sky=mix(vec3(.91,.732,.712),vec3(.37,.514,.75),smoothstep(.0,.92,ref.y));
        float surround=1.-smoothstep(16.,51.,abs(p.x));
        vec3 trans=refract(-viewDir,normal,.751);
        vec2 bed=uv+(trans.xz+.48*wave.xy)*mix(1.73,.23,nearRim);
        vec2 grit=texture2D(nMap,bed*.057).rg;
        float caustic=texture2D(waves,bed*.042+wave.xy*.047+vec2(.0031,-.0042)*t).w;
        vec3 mineral=mix(vec3(.019,.259,.311),vec3(.235,.716,.601),.63*grit.x+hot*.39);
        mineral=mix(mineral,vec3(.438,.534,.346)*(.84+.34*grit.y),nearRim*.71);
        mineral+=vec3(.123,.253,.224)*caustic;
        float fresnel=fresnelWater(viewDir,normal);
        vec3 c=mix(mineral,mix(sky,mirrored,.31+.677*surround),.184+.616*fresnel);
        c+=vec3(.62,.74,.87)*(.78*(1.-smoothstep(.46,2.06,r))*flow+max(.0,wake)*.72);
        c+=glimmer(ref,normalize(vec3(-.64,.41,-1.)),wave.z,1.64)*.69;
        c*=.72+.28*smoothstep(.033,.83,bank.x);
        float rim=foamCover(bank.x,wave,grit.x,.338,t*.58);
        c=mix(c,vec3(.738,.969,.928),rim*(.32+.53*hot));
        c+=vec3(.43,.77,.92)*(.87*max(0.,ring)+smoothstep(.77,.84,caustic)*.39);
        // Petals gather into slow rafts and along the banks.
        vec2 raft=uv+vec2(.35*sin(t*.11+uv.y*.21),.3*cos(t*.09+uv.x*.17))+wave.xy*.05;
        float eddy=texture2D(nMap,raft*.0135+.03*vec2(sin(raft.y*.09),cos(raft.x*.08))).r,strand=texture2D(nMap,raft*vec2(.05,.021)).r;
        float crowd=(smoothstep(.5,.68,eddy*.62+strand*.42)*.85+.3*nearRim*smoothstep(.4,.6,strand)+.03)*smoothstep(.0,.25,bank.x)*(1.-.8*exp(-r*.3)*flow);
        float drop=max(fallen(raft*4.6,crowd),fallen(raft.yx*5.9+1.7,crowd*.8));
        c=mix(c,mix(vec3(.94,.55,.68),vec3(1.,.85,.89),cellHash(floor(raft*4.6)))*(.9+.25*wave.z),drop*.92);
        c=mix(c,vec3(.95,.725,.782),smoothstep(69.,189.,distance(cameraPosition,p)));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
  mat.addEventListener('dispose',()=>mirror.dispose())
  scene.add(new T.Mesh(surfaceGrid(162.5,mobile?120:160,.377),mat))

  // Ballistic ribbons start at the stone lip and break into spray at the pool.
  const falls=new T.Group()
  for(let i=0;i<9;i++){
    const g=new T.PlaneGeometry(.382,1,2,15),p=g.attributes.position
    for(let j=0;j<p.count;j++){
      const u=1-g.attributes.uv.getY(j),dx=p.getX(j)
      p.setXYZ(j,-48.1+3.16*u+.14*sin(i),7.65-4.91*u*u,32.81+i*.298+dx*(1.12-.12*u))
    }
    const water=new T.Mesh(g,new T.ShaderMaterial({uniforms:{t:clock,grain:{value:tex},seed:{value:i*.327}},
      side:T.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 st;uniform sampler2D grain;uniform float t,seed;
        void main(){
          float n=texture2D(grain,st*vec2(.09,.181)+vec2(seed,t*.18)).r;
          gl_FragColor=vec4(mix(vec3(.221,.718,.782),vec3(1.,.98,.954),smoothstep(.33,.77,n)),.6+n*.22);
          #include <colorspace_fragment>
        }`}))
    falls.add(water)
  }
  scene.add(falls)

  const vapor=[],direction=[]
  for(const [x,y,z,size] of steam)for(let j=0;j<9;j++){
    vapor.push(x+(rnd()-.5)*size,y,z+(rnd()-.5)*size)
    direction.push(rnd(),.081+rnd()*.086,size)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vapor,3))
  g.setAttribute('drift',new T.Float32BufferAttribute(direction,3))
  const cloud=new T.Points(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{grain:{value:tex},t:clock,pixels:{value:510}},
    vertexShader:`attribute vec3 drift;uniform float t,pixels;varying float opacity,seed;
      void main(){
        seed=drift.x;
        float u=fract(seed+drift.y*t),s=drift.z;
        vec3 p=position+vec3(u*s*(.26+.29*cos(seed*58.+u*7.)),s*u*.91,s*u*.13*sin(seed*52.+u*3.));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=min(358.,pixels*s*(.41+u*.84)/max(.59,-mv.z));
        opacity=.268*sin(3.14159*u)*smoothstep(.46,4.,-mv.z);
      }`,
    fragmentShader:`varying float opacity,seed;uniform sampler2D grain;uniform float t;
      void main(){
        vec2 st=gl_PointCoord;
        float n=texture2D(grain,st*.213+vec2(seed+t*.002,seed+t*.027)).r;
        float alpha=opacity*(1.-smoothstep(.09,.5,length(st-.5)))*(.29+.98*n);
        gl_FragColor=vec4(1.,.973,.974,alpha);
        #include <colorspace_fragment>
      }`
  }))
  cloud.frustumCulled=false;scene.add(cloud)
  // Split-tip petals tumble on the wind and drift above the water.
  const petals=new T.InstancedBufferGeometry()
  petals.setAttribute('position',new T.Float32BufferAttribute([-.38,-.1,0,0,-.74,.12,.41,-.1,0,.32,.48,-.07,.01,.37,.057,-.31,.48,-.086],3))
  petals.setIndex([0,1,2,2,3,4,2,4,0,4,5,0])
  const starts=[]
  for(let i=0;i<(mobile?1490:2620);i++){
    const x=(rnd()-.5)*104,z=-47+rnd()*132
    if(Math.abs(x)<16&&z>1&&z<25)continue
    starts.push(x,rnd(),z,.076+rnd()*.16)
  }
  petals.instanceCount=starts.length/4
  petals.setAttribute('start',new T.InstancedBufferAttribute(new Float32Array(starts),4))
  const petalsMesh=new T.Mesh(petals,new T.ShaderMaterial({uniforms:{t:clock},side:T.DoubleSide,
    vertexShader:`attribute vec4 start;uniform float t;varying vec3 tint;
      void main(){
        float phase=fract(start.y+t*.063),a=6.28318*phase+start.z;
        vec3 p=vec3(start.x+5.*sin(a),3.027+(1.-phase)*12.,start.z+1.24*cos(a*3.));
        if(abs(p.x)<16.1&&p.z>2.&&p.z<24.)p.y-=27.;
        vec3 leaf=position*start.w;
        leaf.xy=mat2(cos(a*5.),sin(a*5.),-sin(a*5.),cos(a*5.))*leaf.xy;
        leaf.yz=mat2(cos(a*7.),sin(a*7.),-sin(a*7.),cos(a*7.))*leaf.yz;
        tint=mix(vec3(1.,.32,.517),vec3(1.,.874,.965),.47+.47*sin(a*8.));
        gl_Position=projectionMatrix*viewMatrix*vec4(p+leaf,1.);
      }`,
    fragmentShader:`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);
      #include <colorspace_fragment>
    }`
  }))
  petalsMesh.frustumCulled=false;scene.add(petalsMesh)
  return {sluice,impact,tick(){
    pool.quality()
    falls.visible=sluice.value>0
    cloud.material.uniforms.pixels.value=(renderer?.domElement?.height||740)*.874
  }}
}
