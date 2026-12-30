// The small animals: butterflies, moths, fish and sheep. One geometry each, drawn
// many times. Shapes are built here with +x forward, +y up and z to the side.
// Fine markings are painted in the shader from the resting place of each corner.
import * as T from 'three'

const {sin,cos,PI,abs,min,max,hypot,sqrt,round}=Math,tau=PI*2,sides=[-1,1]
const mix=(a,b,t)=>a+(b-a)*t
// A colour as linear shader text.
export const dye=hex=>{const c=new T.Color(hex);return 'vec3('+[c.r,c.g,c.b].map(q=>q.toFixed(4)).join()+')'}
// An even walk of n steps along a soft curve through the points.
const curve=(points,n)=>new T.CatmullRomCurve3(points.map(([x,y,z=0])=>new T.Vector3(x,y,z)),false,'centripetal').getSpacedPoints(n).map(p=>[p.x,p.y,p.z])

// Every corner has a colour and four marks: [kind, a, b, c].
function bench(){
  const at=[],rgb=[],marks=[],ix=[],tint=new T.Color()
  function dot(p,tone,mark){
    tint.set(tone);at.push(p[0],p[1],p[2]);rgb.push(tint.r,tint.g,tint.b);marks.push(...mark);return at.length/3-1
  }
  const tri=(a,b,c)=>ix.push(a,b,c),quad=(a,b,c,d)=>ix.push(a,b,c,a,c,d)
  // Turn every triangle since `from` to the outside, or towards `way`.
  function outward(from,way){
    let sum=0;const p=i=>at.slice(ix[i]*3,ix[i]*3+3),mid=[0,0,0]
    for(let i=from;i<ix.length;i++)p(i).forEach((q,k)=>mid[k]+=q/(ix.length-from))
    for(let i=from;i<ix.length;i+=3){
      const [a,b,c]=[p(i),p(i+1),p(i+2)],u=b.map((q,k)=>q-a[k]),v=c.map((q,k)=>q-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],o=way||a.map((q,k)=>q-mid[k])
      sum+=n[0]*o[0]+n[1]*o[1]+n[2]*o[2]
    }
    if(sum<0)for(let i=from;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]]
  }
  // Rings along a spine that stays in one upright plane: [x,y,above,below,half
  // width]. A ring without width closes to a point. `z` moves the whole form.
  function hull(rings,n,tone,mark,{z=0,box=1,bump}={}){
    const from=ix.length,q=(v,k)=>typeof v==='function'?v(...k):v;let last
    rings.forEach(([x,y,up,down,half],i)=>{
      const a=rings[max(0,i-1)],b=rings[min(rings.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,nx=(b[1]-a[1])/l,ny=(a[0]-b[0])/l,t=i/(rings.length-1),row=[]
      if(half<1e-4)row.push(dot([x,y,z],q(tone,[t,0]),q(mark,[t,0])))
      else for(let j=0;j<n;j++){
        const e=(j+.5)*tau/n,c=Math.sign(cos(e))*abs(cos(e))**box,s=Math.sign(sin(e))*abs(sin(e))**box,g=bump?bump(t,e):1,h=(c>0?up:down)*c*g
        row.push(dot([x+nx*h,y+ny*h,z+half*s*g],q(tone,[t,e]),q(mark,[t,e])))
      }
      if(last)for(let j=0;j<n;j++){
        const k=(j+1)%n
        if(row.length===1)tri(last[j],last[k],row[0]);else if(last.length===1)tri(last[0],row[k],row[j]);else quad(last[j],last[k],row[k],row[j])
      }
      last=row
    })
    outward(from)
  }
  // A thin sheet spread from a root. a runs along the rim, b from root to rim.
  function pane(root,rim,tone,kind,{rows=[1],lift=()=>0,way=[0,1,0],c=0}={}){
    const n=rim.length-1,from=ix.length;let last=[]
    for(let j=0;j<n;j++)last.push(dot(root,tone,[kind,(j+.5)/n,0,c]))
    rows.forEach((v,i)=>{
      const row=rim.map((p,j)=>dot([mix(root[0],p[0],v),mix(root[1],p[1],v)+lift(v,j/n),mix(root[2],p[2],v)],tone,[kind,j/n,v,c]))
      for(let j=0;j<n;j++)i?quad(last[j],last[j+1],row[j+1],row[j]):tri(last[j],row[j+1],row[j])
      last=row
    })
    outward(from,way)
  }
  // A band between two lines of equal length. a runs along it, b across.
  function band(low,high,tone,kind,{way=[0,0,1],c=0}={}){
    const from=ix.length,n=low.length-1;let last
    low.forEach((p,j)=>{
      const row=[dot(p,tone,[kind,j/n,0,c]),dot(high[j],tone,[kind,j/n,1,c])]
      if(last)quad(last[0],row[0],row[1],last[1])
      last=row
    })
    outward(from,way)
  }
  // Half a ball that looks along `way`. a and b are its flat place, -1 to 1.
  function dome(p,r,n,way,tone,kind,{high=.6,c=0}={}){
    const f=new T.Vector3(...way).normalize(),u=new T.Vector3(0,1,0).addScaledVector(f,-f.y).normalize(),v=u.clone().cross(f),from=ix.length
    // `a` grows forward on both sides of the head.
    if(v.x<0)v.negate()
    const put=(a,b,h)=>dot([0,1,2].map(k=>p[k]+r*(v.getComponent(k)*a+u.getComponent(k)*b+f.getComponent(k)*h)),tone,[kind,a,b,c])
    const top=put(0,0,high),row=Array.from({length:n},(_,j)=>put(cos(j*tau/n),sin(j*tau/n),0))
    for(let j=0;j<n;j++)tri(top,row[j],row[(j+1)%n])
    outward(from,way)
  }
  // Wool: a ball whose skin swells into round locks. b keeps the height of the
  // lock, so the gaps between them can be shaded.
  function fleece(centre,[rx,ry,rz],detail,locks,tone,mark,{swell=.2,shape=p=>p,seed=0}={}){
    const g=new T.IcosahedronGeometry(1,detail).attributes.position,seen=new Map(),from=ix.length,face=[],R=1.5/sqrt(locks)
    const heart=Array.from({length:locks},(_,i)=>{const y=1-2*(i+.5)/locks,a=i*2.39996+seed+.08*sin(i*7.1),q=sqrt(1-y*y);return [q*cos(a),y,q*sin(a)]})
    for(let i=0;i<g.count;i++){
      const d=[g.getX(i),g.getY(i),g.getZ(i)],key=d.map(q=>round(q*400)).join()
      if(!seen.has(key)){
        // How far inside its own lock: 0 on the seam to the next, 1 at the crown.
        let near=9,next=9;for(const h of heart){const l=hypot(d[0]-h[0],d[1]-h[1],d[2]-h[2]);if(l<near){next=near;near=l}else if(l<next)next=l}
        const puff=min(1,(next-near)/R)**.6,r=1-swell*.6+swell*puff,p=shape([d[0]*rx*r,d[1]*ry*r,d[2]*rz*r])
        seen.set(key,dot([p[0]+centre[0],p[1]+centre[1],p[2]+centre[2]],tone,mark(puff,p)))
      }
      face.push(seen.get(key))
    }
    for(let i=0;i<face.length;i+=3)tri(face[i],face[i+1],face[i+2])
  }
  function done(name='part',turn=p=>p){
    const g=new T.BufferGeometry(),out=[]
    for(let i=0;i<at.length;i+=3)out.push(...turn([at[i],at[i+1],at[i+2]]))
    for(const [key,a,n] of [['position',out,3],['color',rgb,3],[name,marks,4]])g.setAttribute(key,new T.Float32BufferAttribute(a,n))
    g.setIndex(ix);g.computeVertexNormals();return g
  }
  return {dot,tri,quad,hull,pane,band,dome,fleece,done,get count(){return ix.length/3}}
}

// ---- Butterflies and moths ------------------------------------------------
// Rims are [x,z] from the front of the hinge round to the back.
const insects={
  skipper:{
    fore:[[.05,.02],[.098,.08],[.142,.15],[.166,.2],[.172,.228],[.162,.247],[.14,.252],[.108,.24],[.07,.217],[.032,.186],[.008,.13],[.004,.05]],
    hind:[[.016,.04],[.018,.1],[.006,.158],[-.026,.187],[-.066,.184],[-.106,.166],[-.142,.13],[-.158,.088],[-.146,.05],[-.1,.02]],
    body:[[.103,0],[.094,.013],[.078,.0165],[.064,.012],[.044,.0215],[.012,.0205],[-.006,.0125],[-.05,.0165],[-.1,.0115],[-.134,0]],fur:[0x6b3a1c,0x3b1f1a,0xf4b04a],eye:0x1b0f14
  },
  lunar:{
    fore:[[.05,.02],[.108,.07],[.15,.135],[.172,.195],[.175,.23],[.163,.254],[.142,.256],[.12,.236],[.09,.21],[.05,.184],[.016,.135],[.004,.05]],
    hind:[[.012,.04],[.012,.095],[-.004,.142],[-.036,.162],[-.076,.158],[-.112,.138],[-.142,.112],[-.146,.078],[-.118,.05],[-.074,.02]],
    // The long tails leave the hindwing at its back corner and end in a paddle.
    tail:[[-.112,.092,.036],[-.15,.09,.018],[-.195,.094,.01],[-.245,.107,.009],[-.292,.124,.013],[-.332,.138,.02],[-.362,.146,.017],[-.382,.149,.004]],
    body:[[.1,0],[.09,.017],[.074,.021],[.06,.0185],[.04,.029],[.008,.027],[-.012,.02],[-.05,.022],[-.09,.0155],[-.118,0]],fur:[0xf6f1ff,0xb9a4ee,0xffffff],eye:0x21123f
  },
  glass:{
    fore:[[.045,.014],[.084,.072],[.12,.136],[.14,.184],[.143,.206],[.132,.223],[.113,.225],[.084,.208],[.048,.184],[.018,.15],[.004,.095],[.004,.04]],
    hind:[[.01,.035],[.01,.085],[-.004,.126],[-.034,.148],[-.07,.142],[-.1,.118],[-.118,.084],[-.11,.05],[-.08,.02]],
    body:[[.084,0],[.076,.0125],[.062,.0145],[.052,.0105],[.034,.0185],[.008,.017],[-.008,.0105],[-.05,.012],[-.096,.0085],[-.128,0]],fur:[0xd99a4e,0x5a3f8e,0xffe3a4],eye:0x1b1433
  }
}
export function butterfly(kind,fine=true){
  const b=bench(),s=insects[kind],white=0xffffff,[a0,a1,a2]=s.fur
  const body=fine?s.body:s.body.filter((_,i)=>[0,2,4,6,7,9].includes(i))
  b.hull(body.map(([x,r])=>[x,r&&x>-.01&&x<.06?.003:0,r*1.05,r,r]),fine?5:4,t=>t<.34?a0:t<.6?a2:a1,t=>[0,t,0,0])
  for(const z of sides){
    const wing=(rim,root,n,kind)=>b.pane([root[0],.006,root[1]*z],(fine?q=>q:q=>curve(q,n))(rim.map(([x,q])=>[x,.006,q*z])),white,kind,{rows:fine?[.55,1]:[1],lift:(v,u)=>v<1?.007:.004*cos(u*tau*2),c:z})
    wing(s.fore,[.03,.012],7,1);wing(s.hind,[-.004,.012],6,2)
    if(s.tail){const t=fine?s.tail:s.tail.filter((_,i)=>[0,2,4,6,7].includes(i));b.band(t.map(([x,q,w])=>[x,.007,(q-w)*z]),t.map(([x,q,w])=>[x,.007,(q+w)*z]),white,3,{way:[0,1,0],c:z})}
    const [hx,hr]=s.body[1]
    if(fine)b.dome([hx-.006,.004,z*hr*.72],.0085,5,[.45,.25,z],s.eye,5)
    // Butterflies carry a club at the end of each feeler, moths a feather.
    const from=[hx-.002,.01,z*.006]
    if(kind==='lunar'){
      const tips=curve([from,[.128,.03,z*.036],[.142,.04,z*.074]],fine?4:2),w=t=>.0165*sin(PI*min(1,t*.86+.14))+.001
      b.band(tips.map((p,i)=>[p[0]-w(i/(tips.length-1)),p[1],p[2]]),tips.map((p,i)=>[p[0]+w(i/(tips.length-1)),p[1]+.004,p[2]-z*.006]),white,4,{way:[0,1,0],c:z})
    }else{
      const tips=curve([from,[hx+.045,.03,z*.034],[hx+.076,.044,z*.056]],3),w=fine?[.0016,.0014,.0016,.0046]:[.002,.002,.002,.005]
      b.band(tips.map((p,i)=>[p[0],p[1],p[2]-w[i]]),tips.map((p,i)=>[p[0],p[1],p[2]+w[i]]),white,4,{way:[0,1,0],c:z})
      if(fine)b.band(tips.map((p,i)=>[p[0],p[1]-w[i],p[2]]),tips.map((p,i)=>[p[0],p[1]+w[i],p[2]]),white,4,{c:z})
    }
  }
  return b.done()
}

const tools=`
varying vec4 vPart;varying vec3 vRest;varying float vLot;
float cut(float d){float w=fwidth(d)+1e-6;return 1.-smoothstep(-w,w,d);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 h=fract(sin(vec4(dot(i,vec2(12.9,78.2)),dot(i+vec2(1,0),vec2(12.9,78.2)),dot(i+vec2(0,1),vec2(12.9,78.2)),dot(i+1.,vec2(12.9,78.2))))*4375.5);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
// A round eye: dark rim, bright ring, pupil and one spark of light.
vec3 eyeball(vec2 e,vec3 ring){
  float r=length(e);vec3 c=mix(ring*(.75+.5*smoothstep(.4,-.8,e.y)),vec3(.012,.012,.03),cut(r-.56));
  c=mix(c,vec3(.02,.02,.05),1.-cut(r-.9));return mix(c,vec3(1.),cut(length(e-vec2(.24,.3))-.2));
}
`
// Wings beat in short bursts with a glide between them. The hindwing and the
// wing tips follow a little later, and the body sinks as the wings rise.
const flight=`
attribute vec4 part;uniform float beat;varying vec4 vPart;varying vec3 vRest;varying float vLot;
void fly(inout vec3 p,inout vec3 n,float id,float rate){
  float glide=smoothstep(.35,.75,sin(beat*1.3+id*2.7)+.35*sin(beat*3.1+id*5.3)),ph=beat*rate+id*4.7,z=abs(p.z),s=sign(p.z);
  if(part.x>.5&&part.x<3.5){
    float hind=step(1.5,part.x),late=ph-.55*hind-3.2*z-(part.x>2.5?2.2*part.y:0.);
    float a=mix(.26+1.02*sin(late),.3+.07*sin(beat*4.+id-z*4.),glide),k=cos(a),h=sin(a);
    // The front edge leads, so the wing twists through each stroke.
    p.y+=(p.x-.02)*.34*cos(late)*(1.-glide)*min(1.,z*7.);
    if(part.x>2.5)p.z+=s*.016*part.y*sin(beat*6.+id-3.*part.y);
    float y=p.y;p.y=y*k+z*h;p.z=s*(z*k-y*h);
    float m=n.z*s;n=vec3(n.x,n.y*k+m*h,s*(m*k-n.y*h));
  }else{
    float back=max(0.,-p.x);p.y-=back*(.16+.14*sin(ph-1.)*(1.-glide));
  }
  p.y-=.021*sin(ph-.4)*(1.-glide);
}
`
const wingInk=`
  vec3 c=diffuseColor.rgb;float kind=floor(vPart.x+.5),u=vPart.y,v=vPart.z,glow=0.;vec2 q=vec2(vRest.x,abs(vRest.z));
  bool under=!gl_FrontFacing;
  float cell=fract(u*7.),vein=min(cell,1.-cell),bow=cos((cell-.5)*6.2832);
  float line=cut(vein*v*.058-.0011),rim=v+.045*bow*step(.5,kind);
`
const coats={
  skipper:`
  if(kind==1.||kind==2.){
    c=mix(${dye(0xffae1c)},${dye(0xe4500a)},smoothstep(.2,.95,v+.16*(grain(q*60.)-.5)));
    c=mix(c,${dye(0xffc95a)},.4*smoothstep(.17,.0,abs(v-.62))*smoothstep(.1,.4,vein));
    c=mix(c,${dye(0x5b2410)},(1.-smoothstep(.1,.42,v+.1*grain(q*150.)))*.85);
    if(under)c=mix(c,${dye(0xfff0c4)},.5);
    vec3 dark=under?${dye(0x8a4a26)}:${dye(0x2a1220)};
    c=mix(c,dark,line*.9);
    // Two bars cross the forewing. Its tip is dark with clear windows.
    float edge=kind==1.?.8-.16*smoothstep(.1,.36,u)*smoothstep(.62,.4,u):.84;
    if(kind==1.)c=mix(c,dark,cut(abs(v-.5-.03*sin(u*40.))-.035)*step(u,.52)*step(.06,u));
    c=mix(c,dark,1.-cut(rim-edge));
    float white=cut(length(vec2((cell-.5)*.06*v,(v-.93)*.2))-.0062);c=mix(c,${dye(0xfff3d6)},white);
    if(kind==1.)c=mix(c,${dye(0xfff3d6)},cut(length(vec2((cell-.5)*.045,(v-.74)*.2))-.0085)*step(.14,u)*step(u,.46));
    else{
      float r=length(q-vec2(-.098,.118));c=mix(c,dark,cut(r-.019));c=mix(c,${dye(0x4f8fe8)},cut(r-.0135));c=mix(c,${dye(0x1a1030)},cut(r-.0085));c=mix(c,vec3(1.),cut(length(q-vec2(-.094,.122))-.003));
      c=mix(c,${dye(0xff5a2a)},cut(length(vec2((cell-.5)*.05,(v-.75)*.17))-.006)*step(u,.5)*step(.18,u));
    }
    c*=mix(vec3(1.),vec3(1.03,.82,.72),vLot);glow=under?.2:.13;
  }`,
  lunar:`
  if(kind==1.||kind==2.||kind==3.){
    c=mix(${dye(0x9ff2dd)},${dye(0x2fb3bd)},smoothstep(.05,.9,v));if(kind==3.)c=mix(${dye(0x2fb3bd)},${dye(0x8d6bf0)},smoothstep(.15,.8,u));
    else{
      c=mix(c,${dye(0x147f92)},line*.85);
      c=mix(c,${dye(0xe2d2ff)},.8*smoothstep(.0,.03,.03-abs(rim-.87)));
      c=mix(c,${dye(0x5b3fc0)},1.-cut(rim-.92));
      if(kind==1.)c=mix(c,${dye(0x6a3fae)},cut(u-.34)*smoothstep(.86,.97,v+.03*(1.-u))+cut(u*v*.5-.012));
      // One eye on every wing, half closed like a young moon.
      vec2 o=kind==1.?vec2(.088,.142):vec2(-.05,.098),d=q-o;float r=length(d)*(kind==1.?1.:.86);
      c=mix(c,${dye(0x43268a)},cut(r-.0205));c=mix(c,${dye(0xfff0a6)},cut(r-.0165));c=mix(c,${dye(0xff8fc4)},cut(r-.0118));
      c=mix(c,${dye(0x2a1762)},cut(length(d-vec2(.0035,.0))-.0085));c=mix(c,vec3(1.),cut(length(d-vec2(-.004,.003))-.0042));
    }
    c*=under?.9:1.;c=mix(c,c*vec3(1.12,.92,1.16),vLot);glow=.2;
  }`,
  glass:`
  if(kind==1.||kind==2.){
    vec3 frame=mix(${dye(0x33246e)},${dye(0x8a4fb0)},smoothstep(.3,1.,v)*.7+.3*vLot);
    float ridge=cut(vein*v*.05-.0016),bar=kind==1.?cut(abs(v-.62)-.022)*step(u,.5):cut(abs(v-.55)-.012);
    float edge=1.-cut(rim-(kind==1.?.87-.13*smoothstep(.16,.32,u)*smoothstep(.56,.4,u):.86)),solid=max(max(ridge,edge),max(bar,1.-cut(.1-v)));
    if(kind==1.)solid=max(solid,cut(u-.075));
    // Clear panes hold only a thin screen of dots that catches the light, so
    // nothing has to be sorted from back to front.
    float shine=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.),sheen=.2+.5*shine+.3*smoothstep(.03,.0,abs(fract(q.x*5.+q.y*4.)-.5));
    if(solid<.5&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>sheen)discard;
    vec3 sky=mix(${dye(0x9cf4ff)},${dye(0xe5c8ff)},smoothstep(.2,.9,u));
    c=mix(sky,frame,solid);
    // A pale fringe keeps the outline readable against a dark wood.
    float fringe=1.-cut(v-.962);c=mix(c,${dye(0x9fdcff)},fringe);
    c=mix(c,${dye(0xfff4dc)},kind==1.?cut(length(vec2((cell-.5)*.05,(v-.8)*.2))-.0085)*step(.2,u)*step(u,.5):cut(length(vec2((cell-.5)*.05,(v-.93)*.17))-.005));
    glow=mix(.65,mix(.45,1.1,fringe),solid);
  }`
}
const fur=(ring,stripe)=>`
  if(kind==0.){
    // Fur in short strokes, with bands across the abdomen.
    float hair=grain(vec2(atan(vRest.y,vRest.z)*9.,vRest.x*130.));c*=.66+.62*hair;
    c=mix(c,${dye(stripe)},smoothstep(.1,.5,sin(vRest.x*${ring}))*step(vRest.x,-.014)*.75);glow=.12;
  }
  if(kind==4.)c=FEELER;
  if(kind==5.){c=mix(c,vec3(1.),cut(length(vPart.yz-vec2(.25,.35))-.24));glow=.05;}
`
const feelers={
  skipper:`mix(${dye(0x2a1220)},${dye(0xffb23a)},step(.86,u))`,
  lunar:`mix(${dye(0xffe9a8)},${dye(0x9a72c8)},cut(.5-abs(fract(u*9.+abs(v-.5)*1.4)-.5)*2.)*(1.-cut(abs(v-.5)-.07)))`,
  glass:`mix(${dye(0x33246e)},${dye(0xffd98c)},step(.86,u))`
}
// `steer` may move the whole insect along its own path before it is placed.
export function wings(kind,clock,{rate=27,id='float(gl_InstanceID)',steer=''}={}){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.userData.bump=0
  m.customProgramCacheKey=()=>'critter-'+kind
  m.onBeforeCompile=s=>{
    s.uniforms.beat=clock
    s.vertexShader=flight+s.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        float lot=${id};vec3 flown=position;vPart=part;vRest=position;vLot=fract(sin(lot*12.99+.7)*437.58);
        fly(flown,objectNormal,lot,${rate.toFixed(1)});${steer}`)
      .replace('#include <begin_vertex>','vec3 transformed=flown;')
    s.fragmentShader=tools+s.fragmentShader
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*wingGlow;')
      .replace('#include <color_fragment>','#include <color_fragment>\nfloat wingGlow=0.;{'+wingInk+coats[kind]+(kind==='skipper'?fur('270.',0xf0a02c):kind==='lunar'?fur('230.',0xc9b2ff):fur('260.',0xffd88a)).replace('FEELER',feelers[kind])+'diffuseColor.rgb=c;wingGlow=glow;}')
  }
  return m
}

// ---- Fish -----------------------------------------------------------------
// Profiles are [x, back, belly, half width]. Kinds: 0 body, 1 tail, 2 fins on
// the middle line, 3 paired fins, 4 pennant, 5 eye.
const shoals={
  pennant:{
    body:[[.29,-.014,-.014,0],[.281,-.002,-.028,.012],[.252,.022,-.044,.021],[.22,.062,-.066,.036],[.172,.122,-.108,.054],[.105,.17,-.15,.064],[.02,.188,-.172,.065],[-.07,.17,-.16,.054],[-.15,.116,-.112,.037],[-.215,.058,-.058,.02],[-.262,.04,-.042,.012]],
    tail:[-.25,[[-.276,.045],[-.33,.088],[-.392,.122],[-.418,.116],[-.408,.06],[-.402,0]]],
    dorsal:[[.105,.166,.2],[.07,.178,.262],[.02,.186,.25],[-.04,.176,.232],[-.105,.146,.226],[-.17,.098,.19],[-.208,.06,.092]],
    anal:[[-.01,-.17,-.2],[-.06,-.163,-.236],[-.115,-.136,-.222],[-.17,-.096,-.168],[-.208,-.06,-.088]],
    pelvic:[[.08,-.15,.03],[.05,-.2,.05],[.0,-.262,.056],[.034,-.166,.03]],pectoral:[[.108,-.012,.062],[.064,.034,.108],[.022,.02,.126],[.006,-.024,.124],[.03,-.056,.106],[.08,-.046,.07]],
    pennant:[[.082,.19,.026],[.046,.29,.024],[-.03,.38,.02],[-.14,.434,.016],[-.27,.446,.012],[-.4,.41,.005]],eye:[.196,.022,.0455,.0215],len:.7
  },
  fusilier:{
    body:[[.5,-.012,-.012,0],[.47,.026,-.044,.028],[.38,.078,-.088,.058],[.22,.118,-.12,.077],[.02,.126,-.132,.079],[-.18,.098,-.102,.058],[-.35,.05,-.054,.028],[-.45,.028,-.03,.012]],
    tail:[-.43,[[-.47,.036],[-.56,.112],[-.66,.176],[-.755,.214],[-.655,.1],[-.575,0]]],
    dorsal:[[.2,.116,.19],[.1,.122,.206],[-.06,.118,.182],[-.2,.092,.142],[-.33,.054,.08]],anal:[[-.08,-.12,-.18],[-.2,-.096,-.152],[-.33,-.056,-.08]],
    pelvic:[[.16,-.118,.03],[.07,-.182,.05],[.04,-.126,.03]],pectoral:[[.24,-.02,.07],[.12,.012,.128],[.06,-.03,.136],[.2,-.056,.076]],eye:[.392,.02,.05,.03],len:1.2
  },
  basslet:{
    body:[[.5,-.02,-.02,0],[.465,.034,-.06,.034],[.37,.128,-.132,.078],[.2,.206,-.2,.106],[.0,.212,-.214,.104],[-.2,.148,-.156,.07],[-.35,.078,-.084,.034],[-.43,.058,-.062,.018]],
    tail:[-.4,[[-.45,.07],[-.6,.18],[-.8,.268],[-1.02,.318],[-.77,.17],[-.61,0]]],
    dorsal:[[.24,.186,.27],[.16,.206,.47],[.09,.21,.33],[-.08,.196,.32],[-.22,.14,.29],[-.34,.08,.15]],anal:[[-.06,-.208,-.29],[-.17,-.166,-.33],[-.33,-.088,-.15]],
    pelvic:[[.18,-.196,.04],[.06,-.36,.07],[.05,-.21,.04]],pectoral:[[.2,-.02,.098],[.06,.03,.176],[-.02,-.04,.188],[.15,-.076,.106]],eye:[.375,.034,.066,.043],len:1.5
  }
}
// The same rows, read off a soft curve at n+1 even steps.
const smoother=(rows,n)=>{
  const part=q=>new T.CatmullRomCurve3(rows.map(q)).getPoints(n),a=part(r=>new T.Vector3(r[0],r[1],r[2])),b=part(r=>new T.Vector3(r[3]??0,0,0))
  return a.map((p,i)=>[p.x,p.y,p.z,max(0,b[i].x)])
}
export function fish(kind,fine=true){
  const b=bench(),s=shoals[kind],big=kind==='pennant',white=0xffffff
  // The big one is seen close by, so its outline is drawn with more rings.
  const rings=fine?big?smoother(s.body,13):s.body:s.body.filter((_,i)=>big?i!==1&&i!==4&&i!==7&&i!==9:i!==1&&i!==4)
  b.hull(rings.map(([x,t,l,w])=>[x,(t+l)/2,(t-l)/2,(t-l)/2,w]),fine?big?12:8:big?6:5,0xffffff,t=>[0,t,0,0],{box:big?.86:1})
  // Upper and lower lobes of the tail share one fan of rays.
  const lobe=s.tail[1],rim=[...lobe,...lobe.slice(0,-1).reverse().map(([x,y])=>[x,-y])].filter((_,i)=>fine||i%2===0||i===3||i===7).map(([x,y])=>[x,y,0])
  b.pane([s.tail[0],0,0],rim,white,1,{rows:fine&&big?[.6,1]:[1],way:[0,0,1]})
  const crest=rows=>{const q=fine?rows:rows.filter((_,i)=>i%2===0||i===rows.length-1||!big&&i===1);b.band(q.map(([x,y])=>[x,y*(fine?.86:.66),0]),q.map(([x,,y],i)=>[x-(big?.02:.05)*(i>0),y,0]),white,2)}
  crest(s.dorsal);crest(s.anal)
  if(s.pennant)for(const p of [fine?smoother(s.pennant,9):s.pennant.filter((_,i)=>i!==1&&i!==3)])b.band(p.map(([x,y,w])=>[x-w*.8,y-w*.6,0]),p.map(([x,y,w])=>[x+w*.8,y+w*.6,0]),white,4)
  for(const z of sides){
    const out=(rows,kind)=>b.pane([rows[0][0],rows[0][1],rows[0][2]*z],rows.slice(1).map(([x,y,w])=>[x,y,w*z]),white,kind,{way:[0,0,z],c:z})
    out(s.pectoral,3);if(fine||big)out(s.pelvic,3)
    if(fine&&big){const [x,y,w,r]=s.eye;b.dome([x,y,z*w],r,8,[.3,.08,z],0xffffff,5,{high:.42})}
  }
  return b.done()
}
// A bend that starts at the gills and grows towards the tail. The paired fins
// beat on their own, and every soft edge drags behind.
const swim=`
attribute vec4 part;varying vec4 vPart;varying vec3 vRest;varying float vLot;
void swim(inout vec3 p,inout vec3 n,float t,float phase,float len){
  float k=clamp(.42-p.x/len,0.,1.15),wide=len*(.012+.135*k*k),w=5.4/len,a=t*8.5+phase+p.x*w-(part.x>3.5&&part.x<4.5?1.6*part.y:0.);
  float slope=wide*w*cos(a)-.27*k*sin(a);
  if(part.x>2.5&&part.x<3.5){
    float f=part.z*(.5+.5*sin(t*11.+phase*3.+part.w*1.3+part.y*1.8));
    p+=len*vec3(.05*f,-.05*f+.02*part.z*sin(t*5.+phase),part.w*.07*(f-.25));
  }
  if(part.x>1.5&&part.x<2.5)p.z+=len*.018*part.z*sin(a-1.1);
  p.z+=wide*sin(a);n=normalize(vec3(n.x-slope*n.z,n.y,n.z));
}
`
const rays=(n,line)=>`float ray=abs(fract(u*${n})-.5);c*=1.-.34*smoothstep(.2,.5,ray)*smoothstep(1.2,.3,fwidth(u*${n})*2.);c=mix(c,${line},smoothstep(.84,1.,v)*.6);`
const scales=(n,k)=>`{vec2 g=r.xy*${n};g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-vec2(.2,.5);c*=1.+${k}*(smoothstep(.75,.2,length(f))-.55)*smoothstep(.7,.15,length(fwidth(g)));}`
// The gill cover is a curved edge with its own soft shadow.
const gill=(x,y,q,w)=>`{vec2 g=r.xy-vec2(${x},${y});float d=length(g*vec2(1.,.8))-${q};float on=step(g.x,0.)*smoothstep(${q},${q}*.6,abs(g.y));c*=1.-.45*on*cut(abs(d)-${w});c*=1.-.16*on*smoothstep(${w}*7.,0.,-d)*step(d,0.);}`
const skins={
  pennant:`
  vec3 navy=${dye(0x16204f)},cream=${dye(0xfff1cf)},gold=${dye(0xffb41e)};
  float lean=r.x+r.y*.34,one=cut(abs(lean-.085+.05*r.y)-.042),two=cut(abs(lean+.098+r.y*.35)-.041);
  if(kind==0.){
    c=mix(cream,${dye(0xffd36b)},smoothstep(.06,.2,r.y));c=mix(c,gold,smoothstep(-.15,-.2,lean));
    ${scales('62.','.22')}
    c=mix(c,navy,max(one,two));c=mix(c,${dye(0x3a57a8)},.55*max(cut(abs(abs(lean-.085+.05*r.y)-.042)-.0035),cut(abs(abs(lean+.098+r.y*.35)-.041)-.0035)));
    // A dusky snout and a bar that runs through the eye.
    c=mix(c,${dye(0xd9741c)},smoothstep(.215,.27,r.x)*.8);c=mix(c,navy,cut(abs(r.x-.198+.18*(r.y-.02))-.0125)*step(-.02,r.y));
    ${gill('.182','-.016','.066','.0026')}
    c+=${dye(0x4a68b8)}*one*cut(abs(length((r.xy-vec2(.182,-.016))*vec2(1.,.8))-.066)-.0022)*step(r.x,.182)*step(abs(r.y+.016),.05);
    vec2 e=(r.xy-vec2(.196,.022))/.0205;vec3 ball=eyeball(e,gold);if(length(e)<1.&&abs(r.z)>.02)c=ball;
    c=mix(c,navy*.6,cut(abs(r.y+.0165+.25*(.285-r.x))-.0028)*step(.258,r.x));
    c*=mix(1.1,.8,smoothstep(-.12,.19,r.y));
  }else if(kind==1.){c=mix(gold,${dye(0xffd65a)},v);${rays('16.',dye(0xfff3c4))}}
  else if(kind==2.){c=r.y>0.?mix(gold,${dye(0xffd65a)},v):mix(navy,gold,smoothstep(-.05,-.11,r.x));if(r.y>0.)c=mix(c,mix(cream,navy,one),smoothstep(-.02,.02,r.x));${rays('17.',dye(0xfff3c4))}}
  else if(kind==3.){c=r.y<-.1?navy:mix(gold,${dye(0xffe59a)},v);${rays('7.',dye(0xffe9b0))}}
  else if(kind==4.){c=mix(cream,vec3(1.),u);glow+=.45;}
  else c=eyeball(vPart.yz,gold);`,
  fusilier:`
  vec3 back=mix(${dye(0x2a6fb8)},${dye(0x2f8fc0)},vLot),silver=${dye(0xdff0f4)},sun=${dye(0xffc93a)};
  if(kind==0.){
    c=mix(silver,${dye(0x8fd0e6)},smoothstep(-.05,.03,r.y));c=mix(c,back,smoothstep(.03,.075,r.y));
    ${scales('30.','.28')}
    // One yellow stripe runs from the eye to the fork of the tail.
    float stripe=r.y-.047+.09*max(0.,-r.x);c=mix(c,${dye(0x17427e)},cut(abs(stripe)-.025)*step(r.x,.36));c=mix(c,sun,cut(abs(stripe)-.0145)*step(r.x,.36));
    c=mix(c,sun,smoothstep(-.3,-.45,r.x)*smoothstep(-.03,.03,r.y));
    ${gill('.36','-.01','.115','.005')}
    c=mix(c,vec3(.03,.05,.1),cut(abs(r.y+.018+.25*(.5-r.x))-.005)*step(.44,r.x));
    vec2 e=(r.xy-vec2(.395,.022))/.034;vec3 ball=eyeball(e,${dye(0xf4f2d8)});if(length(e)<1.&&abs(r.z)>.03)c=ball;
    glow+=.12*smoothstep(.02,-.06,r.y);
  }else if(kind==1.){c=mix(sun,${dye(0xffe07a)},v);c=mix(c,${dye(0x1d3f78)},smoothstep(.8,.98,v)*smoothstep(.28,.42,abs(u-.5)));${rays('14.',dye(0xfff0b8))}}
  else if(kind==2.){c=r.y>0.?mix(back,${dye(0xa9dcef)},v):silver;${rays('13.',dye(0xe6f6ff))}}
  else{c=mix(silver,${dye(0xb7dcec)},v);${rays('5.',dye(0xffffff))}}`,
  basslet:`
  vec3 rose=mix(${dye(0xff7a2e)},${dye(0xff5a6e)},vLot*.8),plum=${dye(0xb44ad0)},peach=${dye(0xffd0a0)};
  if(kind==0.){
    c=mix(peach,rose,smoothstep(-.16,.04,r.y));c=mix(c,${dye(0xe0457e)},smoothstep(.06,.2,r.y)*.75);
    ${scales('24.','.34')}
    // Violet war paint slants from the eye to the fin below.
    c=mix(c,plum,cut(abs(r.y+.04-.5*(r.x-.3))-.02)*step(.13,r.x)*step(r.x,.35));c=mix(c,${dye(0xffe27a)},cut(abs(r.y+.085-.5*(r.x-.3))-.011)*step(.14,r.x)*step(r.x,.38));
    ${gill('.34','-.02','.15','.007')}
    c=mix(c,vec3(.2,.02,.08),cut(abs(r.y+.028+.3*(.5-r.x))-.007)*step(.43,r.x));
    vec2 e=(r.xy-vec2(.375,.036))/.05;vec3 ball=eyeball(e,${dye(0xc9a0ff)});if(length(e)<1.&&abs(r.z)>.04)c=ball;
  }else if(kind==1.){c=mix(rose,${dye(0xffc04a)},smoothstep(.2,.7,v));c=mix(c,plum,smoothstep(.3,.5,abs(u-.5))*.85);${rays('14.',dye(0xffc4ea))}}
  else if(kind==2.){c=mix(rose,${dye(0xffb03c)},v);c=mix(c,plum,smoothstep(.6,1.,v)*.8);${rays('13.',dye(0xffc4ea))}}
  else{c=mix(${dye(0xff9a5a)},${dye(0xe58cff)},v);${rays('6.',dye(0xffe0ff))}}`
}
// Teaches a material to swim and paints the species on it. `place` may carry the
// fish off along its own path once it has bent. `sea` is the running time.
export function finned(m,kind,sea,{glow=.16,id='float(gl_InstanceID)',place=''}={}){
  const inner=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.userData.bump=0
  m.customProgramCacheKey=()=>key+'-critter-'+kind
  m.onBeforeCompile=s=>{
    inner.call(m,s);s.uniforms.swimTime=sea
    s.vertexShader='uniform float swimTime;\n'+swim+s.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        float lot=${id};vec3 swum=position;vPart=part;vRest=position;vLot=fract(sin(lot*12.99+.7)*437.58);
        swim(swum,objectNormal,swimTime,lot*4.2,${shoals[kind].len.toFixed(2)});${place}`)
      .replace('#include <begin_vertex>','vec3 transformed=swum;')
    s.fragmentShader=tools+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 c=diffuseColor.rgb,r=vRest;float kind=floor(vPart.x+.5),u=vPart.y,v=vPart.z,glow=${glow.toFixed(2)};${skins[kind]}
      diffuseColor.rgb=c;totalEmissiveRadiance+=c*glow;}`)
  }
  return m
}

// ---- Sheep ----------------------------------------------------------------
// Kinds: 0 wool, 1 face, 2 ear, 3 leg, 4 tail, 5 eye, 6 lid. a is how far a corner
// follows the neck. `level` 0 is far away, 1 a phone and 2 a laptop. It faces +z.
export function sheep(level=2){
  const b=bench(),fine=level>1,wool=0xf6eddc,skin=0xffffff,few=(rows,...keep)=>rows.filter((_,i)=>fine||keep.includes(i))
  const belly=p=>[p[0],p[1]<0?p[1]*.86:p[1]*(1+.1*cos(p[0]*5)),p[2]*(1-.16*max(0,p[0]))]
  b.fleece([-.03,.61,0],[.52,.35,.36],[1,3,5][level],[12,24,34][level],wool,puff=>[0,0,puff,0],{shape:belly,swell:[.1,.2,.24][level]})
  const neck=t=>min(1,t*1.15)
  b.hull(few([[.3,.67,.24,.27,.26],[.41,.76,.205,.215,.215],[.49,.88,.155,.145,.145],[.585,.975,.105,.11,.11]],0,1,3).slice(level?0:1),[5,8,12][level],wool,(t,a)=>[0,neck(t),fine?.6+.4*sin(a*4+t*12):.7,0],{bump:(t,a)=>fine?1.03+.1*sin(a*4+t*12):1.03})
  // Skull, brow, cheek and a soft square muzzle.
  b.hull(few([[.555,1.0,0,0,0],[.575,.992,.074,.084,.08],[.632,.966,.096,.106,.099],[.694,.926,.084,.1,.09],[.754,.884,.064,.076,.069],[.808,.846,.056,.06,.063],[.845,.82,.043,.043,.051],[.86,.809,0,0,0]],0,2,4,5,7),[4,7,10][level],skin,(t,a)=>[1,1,t,cos(a)],{box:.9})
  if(level)b.fleece([.6,1.045,0],[.1,.062,.092],fine?1:0,9,wool,puff=>[0,1,fine?.3+.7*puff:.7,0],{swell:.3})
  for(const z of sides){
    if(level){
      b.dome([.678,.972,z*.088],.035,fine?9:6,[.42,.18,z],skin,5,{high:.5,c:z})
      // A heavy lid rests over the upper third of the eye.
      if(fine)b.band([0,1,2,3,4].map(i=>{const a=.25+i*.66;return [.68+.038*cos(a),.974+.033*sin(a),z*(.092+.013*sin(a))]}),[0,1,2,3,4].map(i=>{const a=.25+i*.66;return [.676+.045*cos(a),.972+.047*sin(a),z*.078]}),skin,6,{way:[.3,.6,z],c:z})
    }
    const ear=[[.6,1.0,.066,.02],[.592,1.0,.12,.04],[.58,.98,.176,.035],[.568,.945,.222,.004]],e=level?ear:[ear[0],ear[2],ear[3]]
    b.band(e.map(([x,y,w,h])=>[x-h*.4,y-h,w*z]),e.map(([x,y,w,h])=>[x+h*.4,y+h,w*z]),skin,2,{way:[1,.2,0],c:z})
    if(fine)b.band(e.map(([x,y,w,h])=>[x+h*.4,y+h,w*z]),e.map(([x,y,w,h])=>[x-h*.4-.014*(h>.01),y-h*.1,w*z]),skin,2,{way:[-1,.2,0],c:z*2})
    // Front knees sit forward, hind hocks bend back. Hooves are dark and split.
    for(const [x,back] of [[.27,0],[-.33,1]]){
      const leg=back?[[-.0,.5,.075],[-.035,.34,.05],[-.052,.27,.042],[-.026,.1,.028],[-.018,.055,.035],[-.004,.036,.036],[.012,-.02,.045]]:[[0,.5,.062],[.004,.3,.04],[.012,.26,.043],[.004,.1,.027],[.006,.055,.034],[.016,.036,.035],[.03,-.02,.044]]
      const rows=few(leg,0,2,3,6).filter((_,i)=>level||i!==2)
      b.hull(rows.map(([u,y,q])=>[x+u,y,q*1.1,q,q*.94]),[3,4,6][level],skin,t=>[3,0,t*(fine?1:.999),0],{z:z*.15})
    }
  }
  if(level)b.hull(few([[-.5,.72,.03,.03,.035],[-.56,.69,.055,.05,.055],[-.6,.6,.052,.05,.055],[-.605,.5,.036,.034,.04],[-.6,.45,0,0,0]],0,1,3,4),fine?7:4,wool,t=>[4,0,.35+.5*sin(t*PI),t])
  return b.done('mark',p=>[-p[2],p[1],p[0]])
}
