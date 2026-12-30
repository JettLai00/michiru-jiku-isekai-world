import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {random} from '../route.js'
import {solid,vec,place,stone,sweep,round,arch,bead,shard,plate} from './vault-craft.js'

// The way into the Vault of Tides: a small shrine cut from the stone of its
// halls, with the same round seal. It stands outdoors, so it is lit by the land.
const {sin,cos,abs,min,max,PI,hypot}=Math,tau=PI*2
const spring=1.55,wide=1.3,heart=[0,1.5]
const lilac=[0xa9a6b6,0x9793ab,0xb8b3bb,0xa39caa],night=[0x3d3f77,0x46437f,0x353a6c],brassy=0xe2ab52,gems=[0x1fb6c0,0x37d2d6,0x55acec,0x1c8fb4]
const noise=`
float doorHash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float doorNoise(vec3 p){vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
  return mix(mix(mix(doorHash(i),doorHash(i+vec3(1,0,0)),f.x),mix(doorHash(i+vec3(0,1,0)),doorHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(doorHash(i+vec3(0,0,1)),doorHash(i+vec3(1,0,1)),f.x),mix(doorHash(i+vec3(0,1,1)),doorHash(i+vec3(1)),f.x),f.y),f.z);}
`
// Every material keeps its place on the shrine, so its marks hold still.
function craft(material,name,uniforms,colour,extra=''){
  material.customProgramCacheKey=()=>'tide-door-'+name
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms)
    s.vertexShader='varying vec3 vSpot,vWay;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSpot=position;vWay=normal;')
    s.fragmentShader='uniform float doorTime;varying vec3 vSpot,vWay;\n'+noise+extra+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+colour)
  }
  return material
}
const stoneLook=moss=>`{
  vec3 q=vSpot;float a=doorNoise(q*2.1),b=doorNoise(q*9.),c=doorNoise(q*31.);
  float pit=smoothstep(.7,.86,doorNoise(q*17.+4.));
  vec3 k=diffuseColor.rgb*(.66+.3*a+.26*b+.16*c)*(1.-.34*pit);
  k=mix(k,k*vec3(1.17,1.03,.86),smoothstep(.5,.8,a));
  // Rain runs down the faces and leaves darker streaks.
  k*=1.-.2*smoothstep(.55,.8,doorNoise(vec3(q.x*7.,q.y*.7,q.z*7.)))*(1.-abs(vWay.y));
  float pale=smoothstep(.12,.3,dot(diffuseColor.rgb,vec3(.33)));
  float lichen=smoothstep(.6,.78,doorNoise(q*11.+9.))*smoothstep(.45,.65,b);
  k=mix(k,vec3(.46,.45,.3)*(.6+.6*c),lichen*.42*pale*${moss});
  float bed=smoothstep(.2,.8,vWay.y+.55*(b-.5)+.35*smoothstep(.55,0.,q.y))*smoothstep(.34,.56,a+.4*(b-.5));
  k=mix(k,vec3(.07,.14,.022)*(.55+1.*c+.5*b),bed*.92*${moss});
  diffuseColor.rgb=k;
}`
// Polished metal shows the sky above and the ground below.
const brassLook=`{
  float up=normalize(vNormal).y,side=normalize(vNormal).x,a=doorNoise(vSpot*6.),b=doorNoise(vSpot*38.);
  float shine=smoothstep(-.5,.1,up)*.5+smoothstep(.25,.42,up)*(1.-smoothstep(.62,.95,up))*.75+.16*smoothstep(.4,.9,abs(side));
  vec3 k=diffuseColor.rgb*(.5+shine)*(.86+.2*b);
  k=mix(k,vec3(.1,.27,.23)*(.7+.5*b),smoothstep(.66,.86,a)*.3*smoothstep(.1,.3,diffuseColor.r));
  diffuseColor.rgb=k;
}`
// The seal is enamel laid between brass wires: a night sky at the heart, the
// tide around it, and at the rim the words that keep it shut.
const enamel=`
float wire(float d,float w){float f=fwidth(d)+1e-5;return 1.-smoothstep(w,w+f*1.5,abs(d));}
float stroke(vec2 p,vec2 a,vec2 b,float w){vec2 q=p-a,r=b-a;return smoothstep(w+.05,w,length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.)));}
float rune(vec2 p,float id){
  float h=doorHash(vec3(id,3.1,7.7)),g=doorHash(vec3(id,8.3,1.9)),k=stroke(p,vec2(0.,-.62),vec2(0.,.62),.085);
  k=max(k,h<.5?stroke(p,vec2(0.,.62),vec2(.42,.2),.08):stroke(p,vec2(-.42,.55),vec2(.42,.1),.08));
  k=max(k,g<.33?stroke(p,vec2(0.,0.),vec2(-.42,-.4),.08):g<.66?stroke(p,vec2(-.4,-.3),vec2(.4,-.3),.08):smoothstep(.07,.02,abs(length(p-vec2(.0,-.3))-.26)));
  return k;}
`
const sealLook=`
  float doorGlow=0.;vec3 doorLit=vec3(0.);
  {
    vec2 q=(vSpot.xy-vec2(${heart[0].toFixed(2)},${heart[1].toFixed(2)}))/1.1;float r=length(q),a=atan(q.x,q.y)/6.2831853+.5;
    float flow=doorNoise(vec3(q*3.,.0)),fine=doorNoise(vec3(q*26.,2.));
    vec3 gold=vec3(.7,.43,.14),deep=mix(vec3(.012,.022,.105),vec3(.012,.1,.2),smoothstep(.1,.8,r+.4*(flow-.5)));
    vec3 k=deep*(.8+.5*fine);
    if(r<.44){
      vec2 g=q*22.,c=floor(g),o=vec2(doorHash(vec3(c,1.)),doorHash(vec3(c,2.)));
      float size=doorHash(vec3(c,3.)),star=size>.55?smoothstep(.17*size,.02,length(fract(g)-.2-.6*o)):0.;
      doorLit+=vec3(.6,.85,1.)*star*(.6+.4*sin(doorTime*1.4+size*40.));
      float ray=wire(abs(fract(a*32.)-.5)*r*.2,.0016);k=mix(k,gold,ray*smoothstep(.2,.42,r)*.8);
    }else if(r>.7&&r<.87){
      // Overlapping waves, three rows, each scale of two ringed shells.
      float row=(r-.7)/.085,n=floor(row);vec2 best=vec2(9.);
      for(int j=0;j<2;j++){float m=n-float(j),u=fract(a*40.+.5*mod(m,2.))-.5;vec2 p=vec2(u*1.35,row-m);float d=length(p);if(p.y>=0.&&d<1.05&&best.x>8.)best=vec2(d,m);}
      float d=best.x;
      k=mix(vec3(.004,.05,.15),vec3(.01,.3,.38),smoothstep(1.,.1,d)*.85+.1*fine);
      float line=max(wire(d-1.,.055),wire(d-.55,.04));
      k=mix(k,gold,line*.85);
      float swell=pow(.5+.5*sin(a*18.85-doorTime*.7+best.y),6.);doorLit+=vec3(.05,.5,.52)*swell*(1.-line)*.5;
    }else if(r>=.87){
      float u=a*40.,id=floor(u);vec2 p=vec2((fract(u)-.5)*2.6,(r-.925)/.05);
      k=vec3(.006,.01,.05)*(1.+fine);
      float word=rune(p*.9,id),wake=.35+.65*pow(.5+.5*sin(a*6.2831853*2.-doorTime*.55),3.);
      doorLit+=vec3(.18,.95,.88)*word*wake;k=mix(k,vec3(.05,.3,.3),word);
    }
    // Hair cracks in old glaze.
    k*=1.-.3*wire(doorNoise(vec3(q*9.,5.))-.5,.006);
    diffuseColor.rgb=k;
  }
`
export function portal(world,x,y,z,{size=1,wild=true,deep=true}={}){
  const {scene,clock,mobile}=world,rng=random(811),n=(fine,lite)=>mobile?lite:fine,root=new T.Group()
  root.name='Tide door';root.position.set(x,y,z);root.scale.setScalar(size)
  const lists={stone:[],brass:[],crystal:[],seal:[],glow:[],leaf:[]},color=new T.Color()
  const top=vec(0,spring,0),both=fn=>{for(const s of [-1,1])fn(s)}
  // Creases gather shade: under the arch, in the recess and near the soil.
  function shade(x,y,z,kind){
    const r=y>spring?hypot(x,y-spring):abs(x),inside=min(1,max(0,(1.5-r)/.2))*min(1,max(0,(.34-z)/.5))
    return (kind==='stone'?1-.5*inside:1-.2*inside)*(.6+.4*min(1,max(0,y+.05)/.7))
  }
  function put(kind,part,hue,at){
    const g=part.isBufferGeometry?part:solid(part);if(at)g.applyMatrix4(at)
    for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k)
    const p=g.attributes.position,c=new Float32Array(p.count*3);color.set(hue)
    for(let i=0;i<p.count;i++){const s=kind==='glow'||kind==='crystal'?1:shade(p.getX(i),p.getY(i),p.getZ(i),kind);c[i*3]=color.r*s;c[i*3+1]=color.g*s;c[i*3+2]=color.b*s}
    g.setAttribute('color',new T.BufferAttribute(c,3));lists[kind].push(g)
  }
  const pick=list=>list[Math.floor(rng()*list.length)]
  // No two stones are quite alike, and none sits quite true.
  const cut=(hue,w,h,d,px,py,pz,b=.035,loose=.012)=>put('stone',stone(w,h,d,min(b*(.8+.6*rng()),w*.3,h*.3)),hue,place(px+(rng()-.5)*loose,py,pz+(rng()-.5)*loose*2.4,(rng()-.5)*loose*2,(rng()-.5)*loose,(rng()-.5)*loose))
  function wedge(r0,r1,angle,d,b){
    const rm=(r0+r1)/2,p=stone(r1-r0,rm*angle,d,b)
    for(let k=0;k<p.p.length;k+=3){
      const r=p.p[k]+rm,t=p.p[k+1]/rm,[u,v]=[p.n[k],p.n[k+1]]
      p.p[k]=r*cos(t);p.p[k+1]=r*sin(t);p.n[k]=u*cos(t)-v*sin(t);p.n[k+1]=u*sin(t)+v*cos(t)
    }
    return p
  }
  const ringOf=(count,r0,r1,d,pz,hues,b=.035,gap=.965,skip)=>{for(let i=0;i<count;i++){
    if(skip?.(i))continue
    const out=(rng()-.5)*.035
    put('stone',wedge(r0,r1+out,PI/count*gap,d+(rng()-.5)*.03,b*(.8+.5*rng())),Array.isArray(hues)?hues[(i+(rng()<.2))%hues.length]:hues,place(0,spring,pz+(rng()-.5)*.02,0,0,(i+.5)*PI/count))
  }}
  function star(outer,small,high,rays=8){
    const p=[],nn=[],i=[]
    for(let k=0;k<rays*2;k++){
      const t=k*PI/rays,f=t+PI/rays,r=k%2?small:outer,q=k%2?outer:small
      const u=vec(r*sin(t),r*cos(t),0),v=vec(q*sin(f),q*cos(f),0),w=vec(0,0,high),m=v.clone().sub(u).cross(w.clone().sub(u)).normalize();if(m.z<0)m.negate()
      const b=p.length/3;for(const e of [u,v,w]){p.push(e.x,e.y,e.z);nn.push(m.x,m.y,m.z)}
      i.push(b,b+1,b+2)
    }
    return {p,n:nn,r:[],i}
  }

  // Footing and steps. They go well into the slope, so no edge ever floats.
  cut(lilac[1],4.35,.9,deep?2.3:1.3,0,-.42,deep?-.4:.05,.05,0)
  for(let i=0;i<5;i++)cut(lilac[i%4],.79,.6,.52,(i-2)*.805,-.215,.62,.04)
  for(let i=0;i<4;i++)cut(lilac[(i+1)%4],.66,.5,.4,(i-1.5)*.675,-.13,.44,.035)
  // A dark core behind the joints keeps daylight out of them.
  const core=arch(wide+.08,wide+.08,n(36,20),spring)
  put('stone',sweep([[0,.36],[.41,.36],[.41,deep?-1.27:-.2],[0,deep?-1.27:-.2]],core),0x4f4b60,place(0,spring,0))

  // Piers of long and short stones.
  const courses=6,tall=(spring-.13)/courses
  both(s=>{
    for(let j=0;j<courses;j++){
      const long=j%2,w=long?.6:.5
      cut(pick(lilac),w,tall*.975,long?.92:.84,s*(wide+.12+w/2),.13+tall*(j+.5),.02)
      if(deep)for(let k=0;k<2;k++)cut(pick(lilac),.44,tall*.97,.435,s*(wide+.36),.13+tall*(j+.5),-.62-k*.45)
    }
    cut(lilac[2],.86,.2,1.1,s*(wide+.41),.08,.04,.045)
    // A slim shaft stands in the angle, on a turned foot, under a leafy head.
    const at=place(s*(wide+.03),0,.4),turn=round(n(22,12))
    put('stone',sweep([[.15,0],[.15,.1],...bead(.14,.1,.13,.18,.03,n(5,3)),[.11,.2],...bead(.115,.21,.105,.27,.02,n(4,2)),[.088,.29],[.082,1.2]],turn),night[1],at.clone().multiply(place(0,.12,0)))
    for(const h of [.44,.86])put('brass',sweep([[.08,-.03],...bead(.09,-.03,.09,.03,.018,n(5,3)),[.08,.03]],turn),brassy,at.clone().multiply(place(0,h,0)))
    put('brass',sweep([[.08,0],...bead(.09,0,.09,.05,.02,n(5,3)),[.088,.07],[.1,.14],[.16,.22]],turn),brassy,at.clone().multiply(place(0,1.3,0)))
    for(let k=0;k<n(9,6);k++){
      const t=k*tau/n(9,6),p=vec(sin(t)*.13,1.45,cos(t)*.13)
      put('brass',shard(.17,.035,rng,false),0xe0b060,at.clone().multiply(place(p.x,p.y-.05,p.z,t,.5)))
    }
    // The impost: three small mouldings, one of them metal.
    for(const [w,h,d,yy,hue] of [[.84,.075,1.02,spring-.035,lilac[2]],[.9,.06,1.08,spring+.035,lilac[0]]])cut(hue,w,h,d,s*(wide+.36),yy,.03,.018,0)
    put('brass',stone(.865,.028,1.045,.01),brassy,place(s*(wide+.36),spring+.0025,.03))
  })
  // The arch: rounded inner orders, wedges, then a hood against the rain.
  const seg=n(56,28),bow=r=>arch(r,r,seg),crown=place(0,spring,0)
  put('stone',sweep([[-.05,.06],[-.05,.2],...bead(-.03,.22,.05,.3,-.05,n(7,4)),[.06,.32],...bead(.07,.33,.15,.4,-.055,n(7,4)),[.17,.41]],bow(wide)),night[0],crown)
  put('brass',sweep(bead(-.055,.2,-.02,.235,-.028,n(5,3)),arch(wide,wide,seg,spring-.14)),brassy,crown)
  put('brass',sweep(bead(.155,.4,.185,.42,-.024,n(5,3)),bow(wide)),brassy,crown)
  const count=15,mid=(count-1)/2
  ringOf(count,wide+.16,wide+.64,.86,.02,lilac,.04,.97,i=>i===mid)
  put('stone',sweep([[.6,.3],[.63,.46],...bead(.64,.47,.74,.44,.035,n(5,3)),[.76,.3],[.72,.16]],bow(wide)),lilac[2],crown)
  if(deep){
    ringOf(13,wide+.12,wide+.57,.43,-.63,lilac,.04,.965);ringOf(12,wide+.12,wide+.55,.45,-1.07,lilac,.04,.965)
    // The back is closed with coursed stone, cut to the curve.
    for(let j=0;j<8;j++){
      const h=.372,yy=.12+h*(j+.5),reach=yy+h/2>spring?Math.sqrt(max(.03,(wide+.57)**2-(yy+h/2-spring-.1)**2)):wide+.56,parts=max(1,Math.round(reach*2/.68))
      for(let k=0;k<parts;k++){const w=reach*2/parts;cut(pick(lilac),w*.975,h*.965,.26,-reach+w*(k+.5),yy,-1.4,.035)}
    }
  }
  // Every other wedge carries a brass star or a pearl of light.
  for(let i=0;i<count;i++)if(i!==mid){
    const t=(i+.5)*PI/count,r=wide+.4,at=place(r*cos(t),spring+r*sin(t),.452,0,0,t-PI/2)
    if(i%2)put('brass',star(.12,.045,.05),0xe8b860,at)
    else{
      put('brass',sweep([[.05,0],...bead(.055,.0,.085,.0,.03,n(5,3))],round(n(16,10)).map(({o,x,l})=>({o,x:vec(x.x,x.z,0),y:vec(0,0,1),l}))),brassy,at)
      put('crystal',new T.SphereGeometry(.055,n(12,8),n(6,4),0,tau,0,PI/2).rotateX(PI/2).scale(1,1,.6),gems[i%4],at)
    }
  }
  // Keystone, with the moon that pulls the tide and a crystal held above it.
  put('stone',wedge(wide+.1,wide+.84,.265,1.02,.045),lilac[2],place(0,spring,.04,0,0,PI/2))
  const sign=place(0,spring+wide+.47,.56)
  const moon=new T.Shape();moon.absarc(0,0,.17,0,tau,false);const bite=new T.Path();bite.absarc(.055,.045,.112,0,tau,true);moon.holes.push(bite)
  put('brass',new T.ExtrudeGeometry(moon,{depth:.03,bevelEnabled:true,bevelSize:.012,bevelThickness:.014,bevelSegments:n(3,1),curveSegments:n(28,16)}),0xe8b860,sign)
  put('crystal',star(.085,.03,.045,8),0xbff4ee,sign.clone().multiply(place(.055,.045,.03)))
  const peak=spring+wide+.84
  put('brass',sweep([[.17,-.05],[.17,.02],...bead(.15,.02,.12,.09,.025,n(5,3)),[.075,.12],[.07,.17],[.13,.25],[.12,.27],[0,.24]],round(n(20,12))),brassy,place(0,peak,.06))
  for(let k=0;k<5;k++){const t=k*tau/5;put('brass',shard(.27,.024,rng,false),0xe0b060,place(sin(t)*.12,peak+.2,.06+cos(t)*.12,t,-.12))}
  put('crystal',shard(.62,.095,rng),gems[1],place(0,peak+.2,.06))
  both(s=>put('crystal',shard(.33,.05,rng),gems[2],place(s*.05,peak+.2,.07,0,.1,-s*.34)))

  // The recess: glazed stone round the seal, ribbed like sand after the tide.
  const hole=Array.from({length:n(72,40)},(_,i)=>{const t=-i*tau/n(72,40);return [heart[0]+1.12*sin(t),heart[1]+1.12*cos(t)]})
  const edge=[[-wide-.1,.02],[wide+.1,.02],[wide+.1,spring],...Array.from({length:29},(_,i)=>[(wide+.1)*cos(PI*i/28),spring+(wide+.1)*sin(PI*i/28)]).slice(1)]
  put('stone',plate(edge,[hole]),night[2],place(0,0,-.02))
  const disc=round(n(88,44),1).map(({o,x,l})=>({o,x:vec(x.x,x.z,0),y:vec(0,0,1),l})),eye=place(heart[0],heart[1],0)
  const hoop=(r,w,z0,h,hue=brassy,kind='brass')=>put(kind,sweep([[r-w,z0-.05],[r-w,z0],...bead(r-w*.8,z0+h*.5,r+w*.8,z0+h*.5,-h*.6,n(7,4)),[r+w,z0],[r+w,z0-.05]],disc),hue,eye)
  put('stone',sweep([[1.1,-.3],[1.1,.0],[1.13,.03],[1.2,.03],[1.23,0]],disc),night[1],eye)
  for(let k=0;k<n(36,20);k++){const t=k*tau/n(36,20);put('brass',new T.SphereGeometry(.021,n(8,6),n(4,3),0,tau,0,PI/2).rotateX(PI/2),0xe0b060,eye.clone().multiply(place(1.17*sin(t),1.17*cos(t),.03)))}
  both(s=>{for(let k=0;k<3;k++){ // carved shells fill the two lower corners
    const r=.13+k*.075;put('stone',sweep(bead(r-.028,0,r+.028,0,-.03,n(5,3)),round(n(14,8),1,s<0?0:-PI/2,s<0?PI/2:0).map(({o,x,l})=>({o,x:vec(x.x,x.z,0),y:vec(0,0,1),l}))),night[0],place(s*1.27,.16,-.02))
  }})
  // The seal.
  put('seal',new T.CircleGeometry(1.115,n(72,40)),0xffffff,place(heart[0],heart[1],-.16))
  hoop(1.09,.026,-.12,.07);hoop(.957,.014,-.15,.04);hoop(.775,.022,-.14,.05);hoop(.47,.03,-.13,.07)
  for(let k=0;k<12;k++)if(k%3===0){ // four clasps hold it in its ring
    const t=k*tau/12+PI/4,at=eye.clone().multiply(place(1.13*sin(t),1.13*cos(t),-.03,0,0,-t))
    put('brass',stone(.2,.2,.12,.03),brassy,at);put('brass',star(.075,.03,.04),0xe8b860,at.clone().multiply(place(0,0,.06)))
  }
  const heartAt=eye.clone().multiply(place(0,0,-.13))
  put('brass',star(.43,.075,.1,4),0xf0c878,heartAt);put('brass',star(.27,.075,.085,4),brassy,heartAt.clone().multiply(place(0,0,-.012,0,0,PI/4)))
  put('crystal',star(.16,.05,.13,8),0xc8f6ee,heartAt.clone().multiply(place(0,0,.03)))

  // Lamps at both sides, crystal where the tide has pushed through, rubble.
  both(s=>{
    const px=s*2.2,pz=.42,turn=round(n(20,10)),at=place(px,0,pz)
    cut(lilac[1],.44,.9,.44,px,-.3,pz,.04,.01);cut(lilac[2],.5,.08,.5,px,.18,pz,.025,.01)
    put('stone',sweep([[.17,0],...bead(.17,0,.15,.08,.03,n(5,3)),[.11,.1],[.095,.62],...bead(.1,.62,.13,.68,.02,n(4,2)),[.17,.74],[.17,.78],[0,.78]],turn),lilac[0],at.clone().multiply(place(0,.2,0)))
    put('brass',sweep([[.1,-.02],...bead(.105,-.02,.105,.03,.018,n(5,3)),[.1,.03]],turn),brassy,at.clone().multiply(place(0,.56,0)))
    put('brass',sweep([[.0,0],[.12,0],[.13,.03],[.11,.05],[0,.05]],turn),brassy,at.clone().multiply(place(0,.98,0)))
    put('brass',sweep([[.15,0],[.155,.025],[.09,.12],[.03,.17],...bead(.03,.19,.012,.25,.022,n(5,3)),[0,.27]],turn),brassy,at.clone().multiply(place(0,1.3,0)))
    for(let k=0;k<6;k++){const t=k*tau/6;put('brass',new T.CylinderGeometry(.009,.009,.29,5),brassy,at.clone().multiply(place(.115*sin(t),1.165,.115*cos(t))))}
    put('glow',shard(.2,.048,rng),0xa8fff4,at.clone().multiply(place(0,1.04,0)))
    for(const [dx,dz,q,c] of [[-.34,.2,.42,n(7,4)],[-.12,-.62,.3,n(5,3)]])for(let i=0;i<c;i++){
      const t=i*2.4+s,r=i?.3+.7*Math.sqrt(i/c):0,h=q*(i?1-.55*r+.2*rng():1.3)
      put('crystal',shard(h,h*(.13+.05*rng()),rng,!mobile),pick(gems),place(px+s*dx+cos(t)*r*q*.5,-.06,pz+dz+sin(t)*r*q*.5,0,sin(t)*r*.7,-cos(t)*r*.7))
    }
  })
  for(const [px,pz,q] of [[-1.55,.98,.26],[-1.86,1.02,.15],[1.82,.95,.2],[2.6,.1,.3],[-2.62,-.2,.24],[1.5,1.06,.12]])
    put('stone',stone(q*1.5,q,q*1.1,q*.16),pick(lilac),place(px,q*.2-.04,pz,rng()*6,(rng()-.5)*.7,(rng()-.5)*.7))

  // Ivy has come over the left shoulder and hangs into the arch.
  if(wild){
    const greens=[0x3f7a2c,0x55923a,0x2f6326,0x7fa845,0x8f9a3c],outline=[[0,-.12],[.3,-.3],[.52,-.02],[.34,.16],[.44,.5],[.16,.5],[0,1]]
    const leaf=(q,at)=>{
      const p=[],nn=[],i=[],pts=[...outline,...outline.slice(1,-1).reverse().map(([a,b])=>[-a,b])]
      p.push(0,.2*q,0);nn.push(0,0,1);pts.forEach(([a,b])=>{p.push(a*q,b*q,-abs(a)*q*.4-(b>.7?.12*q:0));const l=hypot(a*.55,1);nn.push(a*.55/l,0,1/l)})
      pts.forEach((_,k)=>i.push(0,k+1,(k+1)%pts.length+1));put('leaf',{p,n:nn,r:[],i},pick(greens),at)
    }
    // s runs up the left pier, over the crown and down the right.
    const along=(s,r)=>{const up=spring,bend=PI*r;return s<up?[-r,s]:s<up+bend?[r*cos(PI-(s-up)/r),up+r*sin((s-up)/r)]:[r,up-(s-up-bend)]}
    for(let v=0;v<n(7,4);v++){
      const length=[4.6,3.6,3.1,2.6,1.9,4.1,2.3][v],r0=wide+[.62,.5,.3,.7,.42,.72,.58][v],back=v===5||v===3,steps=Math.round(length*n(9,6))
      const points=Array.from({length:steps+1},(_,i)=>{
        const s=length*i/steps,r=min(wide+.72,r0+.09*sin(s*4.1+v*2)+.05*sin(s*9.7+v)),[px,py]=along(s,back?wide+.66:r)
        return vec(px,max(-.05,py),back?-.25-.55*(v===5)+.16*sin(s*3+v):.475+.02*sin(s*7+v))
      })
      put('leaf',new T.TubeGeometry(new T.CatmullRomCurve3(points),steps*2,.014,n(5,3)),0x5a4630)
      points.forEach((q,i)=>{for(let k=0;k<n(4,3);k++){
        const outward=Math.atan2(q.x,max(.001,q.y-spring)),face=back?PI/2:0,at=new T.Matrix4()
        if(back)at.makeBasis(vec(0,0,1),vec(cos(outward),-sin(outward),0),vec(-sin(outward),-cos(outward),0).negate()).setPosition(q)
        else at.setPosition(q)
        at.multiply(place((rng()-.5)*.2,(rng()-.5)*.2,.015+.05*rng(),(rng()-.5)*.9,(rng()-.5)*.8+face*0,rng()*tau));leaf(.075+.075*rng()*(1-.4*i/steps),at)
      }})
    }
    for(let v=0;v<n(7,4);v++){
      const t=PI*(.93-.075*v)-.04*rng(),r=wide-.02,long=.24+.5*rng(),q=vec(r*cos(t),spring+r*sin(t),.4)
      for(let i=0;i<Math.round(long/.055);i++)leaf(.06+.05*rng(),place(q.x+.02*sin(i),q.y-i*.055,q.z+.03*rng(),(rng()-.5),(rng()-.5)*.6,PI+(rng()-.5)*1.4))
    }
  }

  // The dial between the wires: twelve moons, waxing and waning, that turn.
  const dial=new T.Group(),moons=[[],[]];dial.position.set(heart[0],heart[1],-.12)
  const turnable=(kind,part,hue,at)=>{const from=lists[kind].length;put(kind,part,hue,at);moons[kind==='brass'?0:1].push(...lists[kind].splice(from))}
  turnable('brass',sweep([[.505,-.02],[.51,.02],[.535,.03],[.72,.03],[.745,.02],[.75,-.02]],disc),0x202a5e)
  for(let k=0;k<n(48,24);k++){const t=k*tau/n(48,24);turnable('brass',stone(.016,k%4?.03:.055,.016,.004),0xe8b860,place(.71*sin(t),.71*cos(t),.034,0,0,-t))}
  for(let k=0;k<12;k++){
    const t=k*tau/12,at=place(.61*sin(t),.61*cos(t),.03,0,0,-t),phase=cos(k*tau/12)
    turnable('brass',sweep(bead(.052,0,.072,0,.022,n(5,3)),round(n(18,12)).map(({o,x,l})=>({o,x:vec(x.x,x.z,0),y:vec(0,0,1),l}))),0xe8b860,at)
    turnable('brass',new T.CircleGeometry(.055,n(18,12)),0x141a3c,at.clone().multiply(place(0,0,.004)))
    if(phase>-.95){ // lit part of the moon, bounded by half an ellipse
      const lit=new T.Shape(),m=n(14,8);for(let i=0;i<=m;i++){const e=-PI/2+PI*i/m;lit[i?'lineTo':'moveTo'](.047*cos(e),.047*sin(e))}
      for(let i=m;i>=0;i--){const e=-PI/2+PI*i/m;lit.lineTo(-phase*.047*cos(e),.047*sin(e))}
      const g=new T.ShapeGeometry(lit);if(k>6)g.rotateZ(PI);turnable('crystal',g,0xe6fbf4,at.clone().multiply(place(0,0,.009)))
    }
    const u=t+tau/24;turnable('brass',star(.045,.016,.02,4),0xf0c878,place(.61*sin(u),.61*cos(u),.03,0,0,-u))
  }

  const time={value:0},still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches,uniforms={doorTime:time}
  const phong=o=>new T.MeshPhongMaterial({vertexColors:true,...o})
  const materials={
    stone:craft(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'stone'+wild,uniforms,stoneLook(wild?'1.':'.0')),
    brass:craft(phong({shininess:70,specular:0xffd890,emissive:0x1c1004,side:T.DoubleSide}),'brass',uniforms,brassLook),
    crystal:craft(phong({shininess:110,specular:0xe8ffff,emissive:0x0d5f68,emissiveIntensity:.8}),'crystal',uniforms,`{
      float rim=pow(1.-abs(normalize(vNormal).z),2.);diffuseColor.rgb*=.75+.5*doorNoise(vSpot*13.)+.9*rim;}`),
    seal:craft(phong({shininess:90,specular:0x9fc4e8}),'seal',uniforms,sealLook,enamel),
    glow:new T.MeshBasicMaterial({vertexColors:true}),
    leaf:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  }
  const seal=materials.seal,lay=seal.onBeforeCompile
  seal.onBeforeCompile=s=>{lay(s);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=doorLit;')}
  materials.stone.userData.bump=1.1;materials.brass.userData.bump=.12;materials.crystal.userData.bump=0;materials.seal.userData.bump=.08;materials.leaf.userData.bump=0
  const add=(list,kind,to,name)=>{
    if(!list.length)return
    const m=new T.Mesh(mergeGeometries(list.map(g=>{if(!g.index)return g;const f=g.toNonIndexed();g.dispose();return f})),materials[kind]);m.name=name
    m.castShadow=kind!=='glow'&&kind!=='seal';m.receiveShadow=kind!=='glow';to.add(m);return m
  }
  for(const kind of Object.keys(lists))add(lists[kind],kind,root,'Tide door '+kind)
  add(moons[0],'brass',dial,'Tide dial');add(moons[1],'crystal',dial,'Tide moons');root.add(dial)
  // Only a door in view keeps time.
  const face=root.getObjectByName('Tide door seal')
  if(face)face.onBeforeRender=()=>{const t=still?2:clock?.value??performance.now()/1000;time.value=t;dial.rotation.z=-t*.035}
  scene.add(root)
  return root
}
