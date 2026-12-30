import * as T from 'three'
import {elderSurfaces} from './porcelain.js'
import {winterBreath} from './winter.js'
const {sin,cos,PI,pow}=Math
const v=(...p)=>new T.Vector3(...p)
const hue=(a,b,k)=>new T.Color(a).lerp(new T.Color(b),Math.max(0,Math.min(1,k)))
const path=(points,n)=>new T.CatmullRomCurve3(points).getPoints(n)
const bone=0xfffaf2, dusk=0x647197,ice=0xafc1db, gold=0xffd484, shadow=0x343657
const scales=(t,a)=>hue(dusk,bone,.66+.25*cos(a*5)+.09*t)
const horn=(t,a,i)=>hue(0x5b4059,0xffe4a4,.1+.94*t+.093*cos(a*9)+.085*cos(i*2.56))
const quill=(t,a)=>hue(0x597398,bone,.17+.92*t+.188*cos(4*a))
// A phone draws the same outline from fewer rings. `fine` is set per build.
let fine=1
function spine(s,points,r,c=quill,n=9,m=8){
  n=Math.max(5,Math.round(n*fine));m=Math.max(4,Math.round(m*fine))
  const p=path(points,m)
  const widths=p.map((_,i)=>r*pow(1.001-i/m,.77)*(c===horn?1+.072*cos(i*2.56):1))
  // A tapered foot lets each scale bed into the skin without a cut end.
  const axis=p[0].clone().sub(p[1]).normalize()
  p.unshift(p[0].clone().addScaledVector(axis,r*.91))
  widths[0]*=.814
  widths.unshift(.004)
  s.tube(p,widths,c,n)
}
function panel(s,a,b,fn){
  for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){
    const k=s.vertex(...fn(i/a,j/b))
    if(i&&j)s.quad(k-b-2,k-b-1,k,k-1)
  }
}

export function elder(scene,skin,{tex=null,mobile=false}={}){
  fine=mobile?.72:1
  const cut=n=>Math.max(4,Math.round(n*fine))
  const root=new T.Group(),head=new T.Group()
  root.name='The ivory elder'
  scene.add(root)
  root.position.set(0,0,-17)
  root.add(head)
  const {pearl,shell,sail,tick}=elderSurfaces(tex)
  function mount(obj,s,name,m=pearl){
    const o=new T.Mesh(s.geometry(),m)
    o.name=name
    obj.add(o)
    return o
  }
  const face=skin(),mandible=skin(),eyes=[],wings=[]
  // Profile rings through the skull. A faceted bridge, inset temples and
  // hooked upper bill keep the silhouette angular from every viewpoint.
  const rows=[
    [-6,.3,1,.8,-1],[-4,4.1,4.4,-1,-4.1],[-1,5.55,5.04,-1.47,-4.9],
    [1.6,5.47,4.32,-1.53,-4.67],[3.1,4.93,3.34,-1.51,-4.41],
    [4.7,3.84,2.48,-1.49,-3.96],[6.7,2.96,1.89,-1.58,-3.57],
    [9.5,2.76,1.39,-1.34,-3.03],[11.4,2.45,1.64,-1.17,-2.87],
    [12.8,1.93,1.07,-1.46,-2.62],[13.42,1.14,.24,-1.96,-2.48],
    [13.71,.03,-1.42,-2.32,-2.36]]
  const sideTable=[
    [0,1,bone],[.46,.943,bone],[.82,.721,ice],[.95,.475,dusk],
    [1,.16,0xc4d5ec],[.96,.017,bone],[.9,0,shadow],[.94,-.087,0x19162f],
    [.926,-.124,0xbcc7db],[.83,-.56,0x98aac8],[.58,-.89,dusk],[0,-1,ice]]
  const shimmer=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const halo=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){
      gl_FragColor=vec4(.04,.64,1.,.71*exp(-5.*dot(p,p)));
      #include <colorspace_fragment>
    }`
  })
  for(const sign of [-1,1]){
    const P=(x,y,z)=>v(x*sign,y,z)
    const arches=[
      [face,[...sideTable.slice(0,7),[.84,-.036,0x4c222e],[.6,.006,0x341222],[0,.077,0x0a0715]]],
      [mandible,[[0,-.19,0x270d26],[.69,-.133,0x5b293e],...sideTable.slice(7)]]]
    for(const [target,ring] of arches)for(let i=0;i<rows.length;i++)for(let j=0;j<ring.length;j++){
      const [z,w,h,lip,chin]=rows[i],count=ring.length
      const [x,k,c]=ring[j]
      const id=target.vertex(P(x*w,lip+(k>0?h-lip:lip-chin)*k,z),c)
      if(i&&j)target.quad(id-count-1,id-count,id,id-1)
    }
    // Interpolate the same cross-sections for the smaller scales on the
    // muzzle and temples. Their raised centres catch a narrow rim of light.
    function surface(z,q){
      const j=Math.max(0,rows.findIndex(row=>row[0]>=z)-1)
      const a=rows[j],b=rows[j+1],t=(z-a[0])/(b[0]-a[0])
      const [,r,h,lip]=a.map((x,k)=>x+(b[k]-x)*t)
      const i=Math.floor(q)
      const [x,k]=sideTable[i].map((x,n)=>x+(sideTable[i+1][n]-x)*(q-i))
      return P(r*x,lip+(h-lip)*k,z)
    }
    for(let row=0;row<6;row++){
      for(let j=0;j<14;j++){
        const z=-2.93+.977*j+(row%2)*.378
        const q=.313+row*.396
        if(z>6.06&&row>2||z>2.61&&row>3)continue
        panel(face,cut(6),cut(5),(u,t)=>{
          const x=t*2-1,w=sin(PI*u)**.58
          const p=surface(z+(.51-u)*1.75,q+x*w*.286+.176*u)
          const k=w*(1-Math.abs(x))**.74
          p.y+=.161*k
          p.x+=sign*.068*k
          return [p,hue(0x8b9bbc,bone,.52+.31*k+.121*cos(7*j+row)-.163*u)]
        })
      }
    }
    for(let j=0;j<13;j++){
      panel(face,cut(5),cut(5),(u,t)=>{
        const x=t*2-1,w=sin(u*PI)**.6
        const p=surface(1.51+.821*j+(.47-u)*1.25,4.29+x*.457*w-.18*u)
        const k=w*(1-Math.abs(x))
        p.x+=sign*(.011+.13*k)
        return [p,hue(0x8da1ba,bone,.494+.32*k+.105*cos(7*j))]
      })
    }
    // The actual luminous iris is a convex lens in a pointed socket. The
    // vertical slit and twin catchlights move with the nictitating lid.
    const socket=new T.Group(),eye=skin()
    socket.position.copy(P(4.533,.62,4.34))
    socket.rotation.order='YXZ';socket.rotation.y=.898*sign;socket.rotation.z=.328*sign
    head.add(socket)
    const almond=(s,r,c,bump)=>{
      panel(s,26,8,(u,t)=>{
        const w=sin(PI*u)**.66
        return [v((u-.5)*3.72*r,(t-.5)*1.247*r*w,bump+.247*w*sin(PI*t)),c(u,t)]
      })
    }
    const surround=skin()
    almond(surround,1.29,()=>0x12142b,-.087)
    mount(socket,surround,'Basalt eye sockets')
    almond(eye,1,(u,t)=>hue(0x03193b,0x30ecff,pow(sin(u*PI)*sin(t*PI),.52)),.072)
    // Radial lamellae anchored to the curved lens, behind a tapered pupil.
    panel(eye,67,7,(u,t)=>{
      const a=u*2*PI,r=.15+t*.52
      const q=sin(a*16.)*.056+cos(a*35+8*t)*.147
      const c=hue(0x03416a,0xf2fffb,.58+q-.38*t+.21*sin(a-1.6))
      return [v(r*cos(a),r*.861*sin(a),.383-.124*r*r*2),c]
    })
    panel(eye,15,5,(u,t)=>[v((t-.5)*.384*pow(sin(PI*u),1.25),(u-.5)*1.165,.404-.072*(2*u-1)**2),0x061127])
    eye.oval(v(-.145,.237,.428),.123,.098,.045,0xffffff,9,7)
    eye.oval(v(.27,.18,.409),.052,.049,.029,0xffffff,8,6)
    const lens=mount(socket,eye,'Sapphire pupils',shimmer)
    const corona=new T.Mesh(new T.PlaneGeometry(8,4),halo)
    corona.position.z=.45;lens.add(corona)
    eyes.push(lens)
    // Brow blades break the upper rim and continue back into a crown.
    spine(face,[P(2.02,.93,6.69),P(3.16,1.17,5.76),P(4.24,1.95,4.64),P(5.78,2.81,2.57),P(7.13,4.09,-.8),P(7.99,5.11,-3.4)],.945,scales,12,20)
    spine(face,[P(2.71,-.55,5.89),P(4.66,-.36,4.06),P(6.39,.84,1.8),P(8.94,2.69,-3.37)],.45,quill,9,13)
    spine(face,[P(3.29,2.83,4.17),P(4.6,4.67,.56),P(5.55,5.23,-3.53)],.617,quill)
    // Nasal vents, cheek shields and serrated canine teeth.
    face.oval(P(1.826,.624,10.87),.346,.45,.798,0x151120,18,12)
    spine(face,[P(1.83,.51,11.92),P(1.624,1.24,10.97),P(1.645,1.57,9.317),P(1.55,1.78,8.263)],.278,scales)
    spine(face,[P(1.831,.48,11.964),P(2.133,.53,10.99),P(2.42,.473,9.7)],.155,ice)
    for(let j=3;j<=8;j++){
      const [z,x,,y]=rows[j]
      const a=j===5||j===8?1.24:.581
      spine(face,[P(x*.883,y+.41,z),P(x*.959,y-.095,z),P(x*.976,y-.445*a,z),P(x*.926,y-1.57*a,z-.297)],.273*a,(f)=>hue(0xaa7b6a,0xffedcb,.34+f))
      if(j<8)for(let k=1;k<4;k++){
        const f=k/4,t=rows[j+1],w=x*(1-f)+t[1]*f,at=z*(1-f)+t[0]*f
        const len=.327+.185*Math.abs(cos(j*1.82+k))
        spine(face,[P(w*.864,y+.02,at),P(w*.879,y-.17,at),P(w*.854,y-len-.053,at-.113)],.143,()=>0xf2dfbd,7,4)
        spine(mandible,[P(w*.828,y-.54,at),P(w*.844,y-.224,at),P(w*.79,y+len*.2,at-.085)],.116,()=>0xe6c6a6,7,4)
      }
    }
    for(let j=0;j<6;j++){
      const y=2-j*1.15,z=2.5-j*.33
      spine(face,[P(4.13,y,z),P(6.39,y+.53-.23*j,z-2),P(8.62+.74*cos(j),y+1.79-.36*j,z-4.1),P(11.5-.44*j,y+3.26-.93*j,z-7.6)],1.12,quill,9,12)
      spine(face,[P(4.36,y,z-.35),P(6.27,y+.35-.19*j,z-2.6),P(9.1,y+1.01-.74*j,z-6)],.58,horn)
    }
    // Paired fluted horns with sloping gold growth rings and a second tine.
    spine(face,[P(3.46,2.4,.73),P(5.53,4.78,-3.6),P(8.8,7.12,-9.7),P(10.69,10.34,-14.76),P(10.14,15.27,-18.4)],2.16,horn,24,51)
    spine(face,[P(6.14,5.4,-4.65),P(9.52,6.24,-7.71),P(12.6,7.35,-11.21),P(13.44,9.35,-15.24)],1.05,horn,16,26)
    spine(face,[P(2,3.94,-1),P(3.31,7.15,-4.96),P(4.11,9.9,-10.21)],1.4,quill,12,17)
    for(let j=0;j<5;j++){
      const x=2.27+j*.653,y=3.59+j*.394,z=2.22-j
      spine(face,[P(x-.412,y-.93,z),P(x+.92,y+1.025,z-1.26),P(x+1.51,y+1.92,z-3.77)],1.04,quill,12)
    }
    // Trailing mustachial barbels and chin filaments.
    for(let j=0;j<3;j++){
      const root=P(1.44,-.57-j*.18,10.99-j*.74)
      spine(face,[root,P(4.35,-1.24-j*.51,10.86-j*.68),P(8.6,-3.65-j,10.28-j),P(14.71-j*.83,-4.25-j*1.73,7.2-j),P(18.54-j,-1.25-j*2,2.96-j*2),P(19.32-j,2.46-j*2,-1.77-j*2)],.27-j*.06,(t,a)=>hue(gold,bone,.9*t+.125*cos(3*a)),8,28)
    }
    for(let j=0;j<14;j++){
      const u=j/14
      spine(mandible,[P(1.52+u*1.5,-2.46-u*1.66,9-u*7),P(1.5+u*1.42,-4-u*1.52,8-u*7),P(.64+u*2.22,-6.85+u*1.36,6-u*7),P(1.2+u*3,-10+u*3+sin(j),4-u*7)],.681,quill,7)
    }
  }
  for(let i=1;i<=8;i++){
    const [z,,h]=rows[i],r=1.65-i*.144
    spine(face,[v(0,h-.927*r,z+.25),v(0,h+.344*r,z-.29),v(0,h+1.8*r,z-2*r)],r,i<3?horn:quill,10)
  }
  mount(head,face,'Diadem of the elder')
  mandible.oval(v(0,-1.97,6.68),1.808,.286,5.12,0x732740,24,12)
  const jaw=mount(head,mandible,'Lower jaw')
  jaw.geometry.translate(0,1.5,0);jaw.position.y=-1.5
  const breath=winterBreath(root,head)
  // Sweep the body along an S-shaped spine. Each row of armour is laid
  // directly against the curved hide, including the wide ventral scutes.
  const body=skin()
  const vertebrae=[
    [0,-8,-11,13],[0,4,-6,16.3],[0,13,-3,14.7],[1,21,1,12.1],[.32,28,2,9.14],
    [-2,35,-1.7,7.02],[-3.31,42,-2.89,5.94],[-2.39,48,-.44,5.14],
    [-.48,52,4.74,4.85],[0,54,10,4.67]]
  const spline=new T.CatmullRomCurve3(vertebrae.map(([x,y,z])=>v(x,y,z)))
  const girth=new T.CatmullRomCurve3(vertebrae.map(([,,,r],i)=>v(r,0,i)))
  function section(f){
    f=Math.min(1,Math.max(f,0))
    const c=spline.getPoint(f),r=girth.getPoint(f).x
    const dir=spline.getTangent(f)
    const z=v(1,0,0).cross(dir).normalize(),x=dir.clone().cross(z)
    return (a,h=0)=>c.clone().addScaledVector(z,(r+h)*cos(a)).addScaledVector(x,(r+h)*sin(a))
  }
  panel(body,cut(92),cut(36),(t,u)=>{
    const a=u*2*PI
    return [section(t)(a),hue(0x545d82,ice,.34+.25*cos(8*a)+.15*cos(t*23))]
  })
  for(let i=0;i<30;i++){
    const f=.122+i*.0277,r=girth.getPoint(f).x
    const span=.58+.078*cos(f*6.4)+.046*sin(f*47)
    panel(body,cut(7),mobile?12:18,(u,t)=>{
      const x=t*2-1
      const a=x*span*(.87+.141*sin(PI*u))
      const p=section(f+.039*u+.014*Math.abs(x))(
        a,.036*r*(1-x*x)+.462*sin(PI*pow(u,.68))+.063*cos(23*x+i))
      const color=hue(0x887181,0xffebcd,.38+.41*sin(PI*pow(u,.57))+.21*pow(1-Math.abs(x),.32)-.19*Math.abs(x))
      return [p,color.multiplyScalar(.62+.34*sin(PI*pow(u,.65)))]
    })
    for(const side of [-1,1]){
      for(let j=0;j<11;j++){
        const a=side*(span+.038+j*.223+.089*(i%2))
        const h=(j===0?1.41:1)*(.19+.042*r)
        panel(body,cut(7),cut(7),(u,t)=>{
          const x=t*2-1,b=1-Math.abs(x)
          const w=pow(sin(PI*u),.57)*(1.27-.45*u)
          const p=section(f+.044*u+.014*sin(4*a))(
            a+.179*x*w+.057*side*u,h*(.29+.79*sin(u*PI)*b+.4*(1-u)))
          const k=.523+.24*sin(u*PI)+.218*b-.25*u-.102*cos(7*j+23*i)
          return [p,hue(dusk,j===1?0xfff4d5:bone,k)]
        })
      }
      if(i%2===1&&i>5){
        const P=section(f),a=side*1.51
        const w=.56+.35*f
        for(let j=0;j<4;j++){
          const b=a+.34*j*side
          const offset=(x,y,z)=>P(b,x*w).add(v(0,y*w,z*w))
          spine(body,[P(b,-.5),offset(1.55,.4,-1),offset(2.96,1.74,-3.08),offset(3.47,2.89+1.1*cos(i*13+j*9),-6.7)],w*1.58,j===2?horn:quill,8,8)
        }
      }
    }
    if(i%2===0){
      const p=section(f)(PI,-.29),k=.61+f*.57
      spine(body,[p,p.clone().add(v(0,1,-2)),p.clone().add(v(0,4*k,-5*k)),p.clone().add(v(0,7*k,-7*k))],1.57*k,horn,13,18)
    }
  }
  // Forefeet pressed into the molten rock, with dewclaws above the wrist.
  for(const sign of [-1,1]){
    const P=(x,y,z)=>v(x*sign,y,z)
    const arm=path([P(8,17,-2),P(14,13,1),P(17,9,4),P(15,6,11),P(14,2,17)],23)
    body.tube(arm,arm.map((_,i)=>7.64-i*.192+.671*cos(i*.35)),scales,cut(19))
    body.oval(P(14,1,18),5.64,3.46,6.13,scales,18,10)
    for(let j=0;j<5;j++){
      const x=10.03+2.01*j,y=1.31+.31*cos(j-2),z=18.2+2.71*cos(j-2)
      body.tube([P(x,y,z-.75),P(x,y+.21,z+.8),P(x+.2*(j-2),y-.24,z+2.14),P(x+.3*(j-2),y-.69,z+2.71)],[1.53,1.52,1.31,.92],scales,11)
      spine(body,[P(x+.2*(j-2),y-.29,z+1.84),P(x+.4*(j-2),y-.63,z+3.22),P(x+.74*(j-2),-.373,z+5.16)],1.03,horn,12,12)
    }
    for(let j=0;j<8;j++){
      const z=j*1.98,x=14+3.45*sin(.32*j),y=16.77-1.44*j
      spine(body,[P(x,y,z),P(x+3,y+.5,z-.5),P(x+6.64,y+1.42,z-2.5)],1.95,quill,10,9)
    }
  }
  const tail=path([v(0,-1,-7),v(-14,1,-14),v(-25,3,-9),v(-31,1,3),v(-32,-1,16),v(-25,3,26),v(-16,6,30),v(-11,11,30),v(-10,14,28)],84)
  body.tube(tail,tail.map((_,i)=>10.29-.119*i),scales,cut(19))
  for(let i=10;i<84;i+=2){
    const r=10.29-.119*i,p=tail[i].clone()
    p.y+=r*.736
    spine(body,[p,p.clone().add(v(0,1.29+r*.35,0)),p.clone().add(v(1.93,2+r*.62,0))],.39+.187*r,horn,9)
  }
  for(let i=-2;i<=2;i++)spine(body,[tail[77],tail[81].clone().add(v(i,0,0)),tail[84].clone().add(v(i*2,3-.62*Math.abs(i),-3))],1.09,quill,9)
  mount(root,body,'Pearl mail',shell)
  // Hand bones fan into a scalloped, translucent-looking membrane.
  for(const sign of [-1,1]){
    const P=(x,y,z)=>v(sign*x,y,z),s=skin()
    const wrist=P(33,61,-3),elbow=P(23,33,-10),shoulder=P(6,21,-5)
    const tips=[[75,74,-15],[74,48,-21],[63,26,-24],[49,12,-23],[33,8,-19],[14,10,-16],[4,17,-11]].map(a=>P(...a))
    function ray(i,t){
      const p=wrist.clone().lerp(tips[i],t)
      const k=sin(t*PI)
      p.x+=sign*k*(2.81-1.27*i)
      p.y+=k*(i<2?6.7-i*2.71:3.18)
      p.z+=k*(1.81+i*.58)
      return p
    }
    for(let j=0;j<tips.length;j++){
      if(j<tips.length-1){
        panel(s,mobile?20:31,mobile?20:27,(t,u)=>{
          const k=sin(u*PI)
          const notch=pow(Math.max(0,cos(39*u+6*j+sign)),7)+pow(Math.max(0,cos(97*u+14*j)),16)
          const p=ray(j,t).lerp(ray(j+1,t),u).lerp(wrist,k*(.213*t**3+.066*notch*t**14))
          p.z-=k*(2.87*sin(PI*t)+.425*t*sin(PI*(13*u+t))+.43*t)
          const vein=pow(Math.abs(cos((u*9+.061*sin(13*t+2*j))*PI)),21)
          const heat=.113+.78*t*t+.195*k+.064*vein+.052*sin(41*u+9*t)
          const c=hue(0x33325d,0xb698b6,heat)
          c.lerp(new T.Color(0xffcca3),k*(.32+.34*t))
          if(t>.915)c.lerp(new T.Color(bone),.57*(t-.915)/.085)
          return [p,c,t,u]
        })
      }
      const finger=Array.from({length:34},(_,i)=>ray(j,i/33))
      s.tube(finger,finger.map((_,i)=>(j?1.39:2.36)*(1-i/34)**.68),scales,cut(11))
      const q=tips[j]
      spine(s,[finger[31],q,q.clone().add(P(1.36,-3.62,-.84))],.58,horn)
      if(!j)for(let i=0;i<20;i++){
        const p=finger[i+1]
        spine(s,[p,p.clone().add(P(.48,1.51,0)),p.clone().add(P(2.1,4.36-i*.122,-.54))],1.32,i%4===0?horn:quill,9)
      }
    }
    const leading=[shoulder,P(15,27,-8),elbow,P(29,48,-8),wrist]
    const arm=path(leading,42)
    panel(s,34,11,(t,u)=>{
      const p=ray(6,t).lerp(arm[Math.round((1-t)*42)],u)
      p.z-=sin(PI*u)*2.46
      return [p,hue(dusk,ice,sin(u*PI))]
    })
    arm.forEach(p=>p.z+=1.33)
    s.tube(arm,arm.map((p,i)=>4.03-i*.055+.77*cos(i*.307)),scales,cut(16))
    for(let j=1;j<41;j++){
      const p=arm[j].clone(),u=j/41
      p.z+=1.26
      spine(s,[p,p.clone().add(P(-1.67,1.76,.35)),p.clone().add(P(-3.55,4.19,-.08))],2.04-.69*u,quill,9,7)
      if(j%5===0)spine(s,[p,p.clone().add(P(-2.45,1.77,0)),p.clone().add(P(-6.11,5.01,1.2))],1.24,horn)
    }
    spine(s,[wrist,P(31.36,64.69,-3.91),P(32,69,-1.39),P(35.21,73.46,-.24)],2.45,horn,16,23)
    spine(s,[wrist,P(34.56,66,1),P(40.64,69.88,5.1)],1.58,quill,12,17)
    const wing=mount(root,s,'The outstretched sail',sail)
    wing.geometry.translate(-shoulder.x,-shoulder.y,-shoulder.z)
    wing.position.copy(shoulder)
    wings.push(wing)
  }
  return (t,answer)=>{
    const b=sin(t*.94)
    tick(t,answer)
    head.position.set(0,54+.441*b-1.1*answer,9.8+answer*.8)
    head.rotation.set(.243+.059*sin(t*.442)+.284*answer,-.38+.149*sin(t*.365)+.43*answer,.026*cos(t*.533),'YXZ')
    jaw.rotation.x=.009+.009*b+.368*answer
    breath(t,answer)
    const blink=pow(Math.max(0,cos(t*.643+1.87)),330)
    for(let i=0;i<2;i++){
      const sign=i?1:-1
      wings[i].rotation.z=sign*(.041*b+.169*answer)
      wings[i].rotation.y=sign*(.061*cos(t*.61)+.113*answer)
      eyes[i].scale.y=1-.986*blink+.163*answer
    }
  }
}
