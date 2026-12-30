// Small, hand-placed stories for the four inhabited trails. Everything static
// is woven into one indexed buffer per region, distant silhouettes included.
import * as T from 'three'
import {dice,mix,place,polar,tau,v} from '../realms/wood-kit.js'
import {roads} from '../route.js'
import {butterfly,wings} from '../cast/critters.js'

const {sin,cos,PI,abs,min,max,sqrt,round}=Math,sides=[-1,1],up=v(0,1,0)
const offset=(p,x,y,z)=>v(p.x+x,p.y+y,p.z+z)
const radial=(p,a,r,y=0)=>polar(a,r,y).add(p)
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const bend=(pts,n)=>new T.CatmullRomCurve3(pts).getPoints(n)
const along=d=>new T.Quaternion().setFromUnitVectors(up,d.clone().normalize())

// Neighbouring triangles share their corners, so every form shades smoothly.
// Each corner also carries [glow, sway in metres, light let through].
function weave(){
  const xyz=[],rgb=[],craft=[],ix=[]
  const k={glow:0,thin:0,root:null,put,tri,quad,leaf,tube,lathe,box,geometry}
  function put(p,c,glow=k.glow){
    const q=c.isColor?c:new T.Color(c),o=k.root
    let shade=1,sway=0
    if(o){
      // Darker where a plant meets the soil. Looser the higher it stands.
      const h=max(0,p.y-o.y)
      shade=1-o.dark*(1-smooth(0,o.deep??.3,h))
      sway=o.sway*min(1.6,h)**1.5
    }
    xyz.push(p.x,p.y,p.z);rgb.push(q.r*shade,q.g*shade,q.b*shade);craft.push(glow,sway,k.thin)
    return xyz.length/3-1
  }
  function tri(a,b,c){ix.push(a,b,c)}
  function quad(a,b,c,d){ix.push(a,b,c,a,c,d)}
  // A blade that bends along its spine, folds about its midrib and tapers to
  // a point. `belly` is where it is widest, from stalk (0) to tip (1).
  function leaf(p,a,length,width,{rise=.9,curl=1.3,rows=5,cols=3,fold=.3,roll=0,belly=.42,wave=0,low,high,rib=.25,turn=0}){
    const at=p.clone(),power=Math.log(.5)/Math.log(belly)
    let last
    for(let i=0;i<=rows;i++){
      const t=i/rows,e=rise-curl*t,b=a+turn*t,f=polar(b,1),q=polar(b+PI/2,1)
      const normal=f.clone().multiplyScalar(-sin(e)).addScaledVector(up,cos(e))
      const side=q.multiplyScalar(cos(roll)).addScaledVector(normal,sin(roll))
      if(i===rows){
        const tip=put(at,high)
        for(let j=1;j<cols;j++)tri(last[j-1],last[j],tip)
        break
      }
      const w=width*max(.09,sin(PI*t**power)**.8),row=[]
      for(let j=0;j<cols;j++){
        const s=2*j/(cols-1)-1
        const c=mix(low,high,t*.85+.1*abs(s))
        if(!s)c.lerp(new T.Color(0xf4f0c8),rib)
        row.push(put(at.clone().addScaledVector(side,w*s).addScaledVector(normal,w*(fold*s*s+wave*sin(t*11+s*2+a*5)*abs(s))),c))
      }
      if(last)for(let j=1;j<cols;j++)quad(last[j-1],last[j],row[j],row[j-1])
      last=row
      at.addScaledVector(f,cos(e)*length/rows).addScaledVector(up,sin(e)*length/rows)
    }
  }
  function tube(c,pts,w,n=6){
    let axis=v(1,.167,.15)
    const m=pts.length-1
    for(let i=0;i<=m;i++){
      const p=pts[i],f=i/m,r=typeof w==='function'?w(f):Array.isArray(w)?w[0]+(w[1]-w[0])*f:w
      const d=pts[min(m,i+1)].clone().sub(pts[max(0,i-1)]).normalize()
      const z=axis.clone().cross(d).normalize()
      axis=d.clone().cross(z)
      for(let j=0;j<n;j++){
        const a=j*tau/n,g=put(p.clone().addScaledVector(axis,cos(a)*r).addScaledVector(z,sin(a)*r),typeof c==='function'?c(f,a):c)
        if(i){const nx=j===n-1?g-n+1:g+1;quad(g-n,g,nx,nx-n)}
      }
    }
  }
  // Turned forms. `profile` is a list of [radius, height], or a function.
  // Poles close to a point without wasted triangles.
  function lathe(c,o,profile,n,{q=null,shape=null,rows=0,glow=null}={}){
    const ring=typeof profile==='function'?Array.from({length:rows+1},(_,i)=>profile(i/rows)):profile
    ring.forEach(([r,h],i)=>{
      const t=i/(ring.length-1),shut=r<1e-4,before=i&&ring[i-1][0]<1e-4
      for(let j=0;j<n;j++){
        const a=j*tau/n,[g=1,lift=0]=shape?shape(a,t):[],p=polar(a,r*g,h+lift)
        if(q)p.applyQuaternion(q)
        const at=put(p.add(o),typeof c==='function'?c(t,a):c,glow?glow(t,a):k.glow)
        if(!i)continue
        const nx=j===n-1?at-n+1:at+1
        if(shut)tri(at-n,nx-n,at)
        else if(before)tri(at-n,nx,at)
        else quad(at-n,nx-n,nx,at)
      }
    })
  }
  // Joinery keeps its crisp arrises.
  function box(c,p,w,h,d,q=null){
    const at=i=>{const u=v(i&1?w/2:-w/2,i&2?h/2:-h/2,i&4?d/2:-d/2);if(q)u.applyQuaternion(q);return u.add(p)}
    for(const f of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]])quad(...f.map(i=>put(at(i),c)))
  }
  function geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setAttribute('craft',new T.Float32BufferAttribute(craft,3))
    g.setIndex(ix);g.computeVertexNormals()
    return g
  }
  return k
}

// Glow, sway and light through thin petals, over the shared landscape light.
function craftMaterial(clock,relief){
  const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.userData.bump=relief
  m.onBeforeCompile=s=>{
    s.uniforms.craftTime=still?{value:0}:clock
    s.vertexShader='attribute vec3 craft;varying vec2 vCraft;uniform float craftTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCraft=craft.xz;
      float gust=craftTime*1.25+position.x*.6+position.z*.8;
      transformed.xz+=craft.y*vec2(sin(gust)+.35*sin(gust*2.7),.7*cos(gust*.83));`)
    s.fragmentShader='varying vec2 vCraft;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=vColor.rgb*vCraft.x;
      #if NUM_DIR_LIGHTS > 0
        totalEmissiveRadiance+=vColor.rgb*directionalLights[0].color*vCraft.y*(.05+.3*max(0.,-dot(normal,directionalLights[0].direction)));
      #endif`)
  }
  m.customProgramCacheKey=()=>'trail-craft'
  return m
}

// ---- Lanternwick ----------------------------------------------------------
// A ribbed fruit with a dimple at each end, a corked stalk and a curled vine.
function gourd(k,o,size,c,squat,fine,r){
  const ribs=fine?10:8,lean=r(0,tau),pale=mix(c,0xffd98a,.42),deep=mix(c,0x4a1622,.52)
  k.root={y:o.y-.04,dark:.5,deep:size*.75,sway:0}
  k.lathe((t,a)=>{
    const rib=abs(cos((a+lean)*ribs/2)),streak=.5+.5*sin(a*3+lean*7)*sin(a*17)
    return mix(deep,mix(c,pale,.3*streak+.45*smooth(.55,.95,t)),.22+.78*smooth(.05,.75,rib))
  },o,t=>{
    const f=PI*(1-t),s=sin(f)
    return [size*max(0,s)**.72,size*squat*(.92+cos(f)*.94)-size*(cos(f)>0?.3:.12)*Math.exp(-((s/.34)**2))]
  },ribs*(fine>1?4:2),{rows:fine>1?10:fine?6:5,shape:a=>[.87+.15*abs(cos((a+lean)*ribs/2))**.7]})
  const top=offset(o,0,size*squat*1.5,0),tip=radial(top,lean,size*.34,size*.62)
  k.root=null
  k.tube((t,a)=>mix(mix(0x5d6a2e,0xb39a5a,t),0x39401f,.35+.35*cos(a*3)),bend([top,offset(top,0,size*.3,0),radial(top,lean,size*.13,size*.5),tip],fine?5:3),
    t=>size*(.17*(1-t)**3+.07+.03*t),fine>1?7:5)
  if(!fine)return
  k.thin=.6
  const low=0x466329,high=0x93a64a
  k.leaf(offset(top,0,.02,0),lean+2.1,size*1.25,size*.44,{rise:.42,curl:1.5,rows:fine>1?6:4,cols:fine>1?5:3,wave:.22,belly:.36,low,high,rib:.4})
  k.thin=0
  if(fine>1){
    const vine=Array.from({length:19},(_,i)=>{const t=i/18;return radial(radial(top,lean-1.4,size*(.15+.95*t),size*(.18+.25*sin(t*3)-.65*t*t)),t*17,size*.13*t)})
    k.tube(0x6d8239,vine,[.011,.004],3)
  }
}
// The last sheaves of the year, tied in blue and wine ribbon.
function sheaf(k,p,ribbon,fine,r){
  const waist=.5,girth=h=>.165+.33*(h-waist)**2+(h<waist?.27*(waist-h)**1.5:.12*(h-waist))
  k.root={y:p.y-.05,dark:.45,deep:.4,sway:.012}
  // Every second corner of the bundle is a stalk and the next a shadowed gap.
  const n=fine>1?44:fine?24:12
  k.lathe((t,a)=>{const j=round(a/tau*n);return mix(j%2?0x7d4c1c:0xeeb852,j%2?0xd99a3c:0xffdf8e,.2+.5*t+.3*sin(j*5.3))},p,
    (fine?[-.08,.12,.34,.44,.56,.74,.94,.9]:[-.08,.2,.44,.56,.92,.88]).map((h,i,all)=>[girth(h)*(i===all.length-1?.45:1),h]),n,{shape:(a,t)=>[round(a/tau*n)%2?.92:1.03,t>.8?.035*sin(a*7)+.03*sin(a*19):0]})
  const count=fine>1?40:fine?18:11
  for(let i=0;i<count;i++){
    const a=i*2.4,out=sqrt((i+.5)/count),h=r(1.04,1.22)+.16*(1-out),lean=out*r(.22,.42)
    const foot=radial(p,a,girth(.8)*(.3+.72*out),.8),neck=radial(p,a,.12+lean*.62,h),tip=radial(p,a+r(-.3,.3),.13+lean*1.4,h+.22-.24*out)
    const shade=r(),nape=neck.clone().lerp(tip,.25)
    k.tube(mix(0xc48c30,0xf7d27a,shade),fine?[foot,neck,nape]:[foot,nape],.0075,3)
    // Plump grains in opposite rows: the outline swells and pinches.
    const ear=bend([neck,nape,tip],fine>1?8:fine?5:3)
    k.thin=.9;k.glow=.06
    k.tube((t,q)=>mix(mix(0xc47a1f,0xffcf6a,.25+.6*shade),0xffe59a,.35*t+.3*cos(q*2+t*30)),ear,
      t=>sin(PI*min(.97,t*.93+.07))**.6*((fine?.0225:.027)+(fine>1?.0065*cos(t*8*PI):0)),fine>1?6:fine?4:3)
    if(fine>1)for(let j=0;j<5;j++){
      const from=ear[min(ear.length-1,1+j)],to=radial(from,a+(j-2)*.55,.05+.02*j,.13),c=mix(0xe0a13c,0xffe08a,r())
      k.tri(k.put(from,c),k.put(offset(from,.005,.004,.004),c),k.put(to,0xffe9a8))
    }
    k.thin=k.glow=0
  }
  // Dry blades hang out of the bundle and stray straw lies at its foot.
  k.thin=.5
  for(let i=0;i<(fine>1?13:fine?7:2);i++)k.leaf(radial(p,i*2.4+.7,.17,r(.6,.9)),i*2.4+.7,r(.3,.5),.021,{rise:1.1,curl:r(2,2.9),rows:fine?5:4,cols:3,fold:.5,belly:.3,low:0xb98d42,high:0xeccb7c,rib:.1,turn:r(-.6,.6)})
  k.thin=0;k.root=null
  // Cloth wound twice, a soft knot, two full loops and two notched tails.
  const dark=mix(ribbon,0x1c0d24,.42),light=mix(ribbon,0xffe6d0,.2)
  k.lathe((t,a)=>mix(dark,light,.32+.5*sin(PI*t)+.16*sin(a*13+t*4)),offset(p,0,.415,0),(fine?[[.171,0],[.206,.022],[.199,.06],[.192,.074],[.208,.095],[.2,.143],[.17,.16]]:[[.19,0],[.207,.03],[.2,.14],[.17,.16]]),fine>1?28:fine?16:10)
  if(fine)k.tube(0xf2bf5e,bend(Array.from({length:9},(_,i)=>radial(p,i*tau/8,.211,.489)),fine>1?24:14),.0085,4)
  const face=p.x>0?-1:1,knot=offset(p,face*.075,.495,.206)
  const strip=(path,width,turn)=>{
    let row
    path.forEach((q,i)=>{
      const t=i/(path.length-1),w=width(t),e=v(sin(turn(t))*.35,cos(turn(t)),.35*sin(turn(t)))
      const next=[-1,0,1].map(s=>k.put(q.clone().addScaledVector(e,w*s).add(v(0,0,(1-s*s)*w*.35)),mix(dark,light,.36+.34*s+.4*sin(t*PI))))
      if(row)for(let j=1;j<3;j++)k.quad(row[j-1],row[j],next[j],next[j-1])
      row=next
    })
  }
  for(const s of sides){
    strip(bend([knot,offset(knot,s*.07,.06,.05),offset(knot,s*.17,.055,.03),offset(knot,s*.185,-.01,.012),offset(knot,s*.09,-.015,.0),knot],fine>1?12:fine?8:5),t=>.014+.034*sin(PI*t)**.7,t=>s*t*.5)
    strip(bend([knot,offset(knot,s*.045,-.09,.045),offset(knot,s*.07,-.2,.025),offset(knot,s*.12,-.31,.06)],fine>1?8:fine?5:3),t=>.013+.024*t,t=>1.35-s*.9*t)
  }
  k.lathe(t=>mix(dark,light,.3+.6*t),offset(knot,0,-.036,.01),[[0,0],[.029,.012],[.037,.037],[.027,.062],[0,.072]].filter((_,i)=>fine||i!==1),fine>1?9:5)
}
// A half-timbered farm on the far hill: stone foot, bent thatch, lit panes.
function farm(k,o,yaw,scale,tone,mobile,chapel){
  const q=new T.Quaternion().setFromAxisAngle(up,yaw),at=(x,y,z)=>v(x,y,z).multiplyScalar(scale).applyQuaternion(q).add(o)
  const block=(c,x,y,z,w,h,d)=>k.box(c,at(x,y,z),w*scale,h*scale,d*scale,q)
  const L=chapel?1.7:2.3,W=1.45,wall=mix(0xb08a78,0x8d6a78,tone),beam=0x46303c
  block(wall,0,.6,0,L*2,3.6,W*2);block(0x6b5560,0,-1.6,0,L*2.08,1.8,W*2.1)
  // Gable ends and a roof that flares gently at the eaves.
  for(const s of sides)k.tri(k.put(at(s*L,2.4,-W),wall),k.put(at(s*L,2.4,W),wall),k.put(at(s*L,4.55,0),wall))
  const roof=[0x5a4668,0x9a4b3c,0x7b4a35][round(tone*2)]
  const line=[[-W-.62,1.72],[-W-.12,2.42],[-.05,4.72],[.05,4.72],[W+.12,2.42],[W+.62,1.72]]
  let row
  for(let i=0;i<=(mobile?1:2);i++){
    const u=i/(mobile?1:2)*2-1
    const next=line.map(([z,y],j)=>k.put(at(u*(L+.42),y-.14*(1-u*u),z),mix(roof,0xf0a878,.08+.22*(j===2||j===3)+.1*sin(i*2.7+j))))
    if(row)for(let j=1;j<6;j++)k.quad(row[j-1],row[j],next[j],next[j-1])
    row=next
  }
  if(chapel){
    block(wall,L+.55,2.2,0,1.5,7,1.5)
    k.lathe(t=>mix(roof,0xd99a7c,.3*t),at(L+.55,5.6,0),[[1.35*scale,0],[.86*scale,.7*scale],[.42*scale,2.4*scale],[0,4.6*scale]],mobile?6:8)
  }else block(0x74525a,L*.45,4.3,-.55,.62,2.1,.62)
  if(!mobile){
    for(const x of [-L,-L*.34,L*.34,L])block(beam,x,.6,W+.03,.17,3.6,.12)
    for(const y of [-.6,.85,2.3])block(beam,0,y,W+.04,L*2.04,.16,.12)
    block(beam,0,-.35,W+.05,.74,1.6,.08)
  }
  k.glow=1.05
  for(const [x,y] of chapel?[[-.7,.8],[.7,.8]]:[[-1.5,1.55],[1.5,1.55],[-1.5,.1],[1.5,.1]]){
    const c=0xffbe72,z=W+.07
    k.quad(...[[-.33,-.46],[.33,-.46],[.33,.46],[-.33,.46]].map(([a,b])=>k.put(at(x+a,y+b,z),mix(c,0xffe3ae,b>0?.5:0))))
  }
  k.glow=0
}
function harvest({ground,r,k,mobile}){
  for(const s of sides)for(const [u,z] of [[3.05,69.1],[3.06,61.92],[3.07,55.78],[5.92,30.2],[5.84,37.83],[24.91,7.9],[24.88,-6.69]]){
    const x=u*s,fine=z>66?(mobile?1:2):mobile?0:1
    sheaf(k,v(x,ground(x,z),z),s<0?0x0f6c92:0xb01f45,fine,r)
    for(const [i,[dx,dz,size]] of [[-.102,.49,.263],[-.368,.168,.169],[.411,.332,.226]].entries()){
      const a=x+s*dx,b=z+dz
      gourd(k,v(a,ground(a,b)-size*.07,b),size,[0xe8691f,0xefb045,0x6d8f68][i],[.72,.8,.6][i],fine,r)
    }
  }
  // Curled maple leaves catch against the fence and wash down side alleys.
  const tones=[0xb33929,0xe25f2c,0xf2992f,0xe9ad48,0xc3453d]
  k.thin=.35
  for(let i=0;i<(mobile?430:640);i++){
    const s=i%2?1:-1,z=r(7,75),x=s*((z<41?22:0)+r(1.95,3.56)*r()**.24)
    const a=r(0,tau),w=r(.054,.13),c=tones[i%5],crisp=!mobile&&z>58,lift=r(.12,.42),tilt=r(-.2,.2)
    const point=(t,d,h)=>{const u=x+w*d*sin(t),q=z+w*d*cos(t);return v(u,ground(u,q)+.012+w*max(0,h),q)}
    const centre=k.put(point(a,0,.1),mix(c,0xffdf6d,.4)),rim=[],add=(t,d,h,l)=>rim.push(k.put(point(t,d,h),mix(c,l>0?0xffd070:0x6a1d1c,abs(l))))
    for(let j=-2;j<=2;j++){
      const b=a+.92*j,d=1.18-.15*abs(j)
      add(b-.46,.4,.05,-.18)
      if(crisp)add(b-.2,d*.66,.14,.1)
      add(b,d,lift+tilt*j,.16)
      if(crisp)add(b+.2,d*.66,.14,.1)
    }
    for(let j=1;j<rim.length;j++)k.tri(centre,rim[j-1],rim[j])
    k.tri(k.put(point(a+PI-.12,.12,.06),0x7a3a24),k.put(point(a+PI+.12,.12,.06),0x7a3a24),k.put(point(a+PI+tilt*2,.95,.12),0x8f4a2a))
  }
  k.thin=0
  // Shadowed foothills with rows of cypress and small farms below the pass.
  for(let i=0;i<7;i++){
    const x=(i-3)*24,z=-56-8*cos(i),rise=30+7*cos(i*1.87)
    const height=(dx,dz)=>-8+rise*sqrt(max(0,1-(dx*dx+dz*dz)/841))
    k.lathe((t,a)=>mix(mix(0x4c3550,0x8a5a56,smooth(.1,.9,t)),0x9c7a4a,.34*smooth(.1,.8,sin(a*7+t*9+i)*sin(t*17+a*2))),v(x,-8,z),
      t=>[29*cos(t*PI/2),rise*sin(t*PI/2)],mobile?18:28,{rows:mobile?6:9})
    const homes=Array.from({length:5},(_,j)=>{const a=(j-2)*.52+r(-.13,.13),d=r(9.5,15);return [d*sin(a),d*cos(a)]})
    for(const [j,[dx,dz]] of homes.entries())farm(k,v(x+dx,height(dx,dz)+1.1,z+dz),-dx*.04+r(-.45,.45),r(.62,.84),r(),mobile,j===(i*2)%5&&i%2===0)
    for(let j=0;j<19;j++){
      // Most stand guard around a farm. The rest follow the brow.
      const h=homes[j%5],near=j<13,dx=near?h[0]+(j%2?1:-1)*r(2.4,3.7):r(-15,15),dz=near?h[1]+r(-2.2,.6):r(-3,6)
      const tall=r(4.6,8.8),wide=tall*r(.105,.15),phase=r(0,tau),c=mix(0x2c3a35,0x4b4a40,r())
      k.lathe((t,a)=>mix(c,0xb98a62,(.1+.34*max(0,cos(a-phase*.2+2.6)))*(.5+.5*sin(t*23+a*3+phase))+.12*t),v(x+dx,height(dx,dz)-.7,z+dz),
        t=>[wide*(t===1?0:(.35+1.3*t**.7-1.6*t**2.2)*(1+.1*sin(t*19+phase))),tall*t],mobile?5:7,{rows:mobile?4:5,shape:(a,t)=>[1+.13*sin(a*3+t*14+phase)]})
    }
  }
}

// ---- Aurorafall -----------------------------------------------------------
// One wild-rose hip on its stalk, sepals at the far end, snow on its back.
function hip(k,from,to,size,fine,snow){
  const d=to.clone().sub(from),q=along(d),root=k.root,ring=(...a)=>a.map(([w,h])=>[w*size,h*size])
  d.normalize();k.root=null
  if(fine>1)k.tube(0x8a5140,[from,to],[.006,.0045],3)
  else k.tri(k.put(offset(from,.005,0,0),0x8a5140),k.put(offset(from,-.005,0,0),0x8a5140),k.put(to,0x8a5140))
  k.glow=.12
  k.lathe((t,a)=>mix(0xa30f28,0xff5236,.12+.66*smooth(0,.8,t)+.2*cos(a*2+t)),to,
    fine>1?ring([0,-.1],[.62,.06],[.97,.5],[.98,1.1],[.66,1.65],[0,1.95]):fine?ring([0,-.1],[.95,.45],[.86,1.35],[0,1.95]):ring([0,-.1],[1,.7],[0,1.9]),fine>1?10:fine?7:5,{q})
  k.glow=0
  if(fine>1)k.lathe(0x4a2c26,to.clone().addScaledVector(d,size*1.8),ring([.34,0],[0,.6]),4,{q})
  if(snow)k.lathe(t=>mix(0xc9dcf5,0xffffff,t),to.clone().addScaledVector(d,size*.9).add(v(0,size*.52,0)),fine>1?ring([.93,0],[.76,.42],[0,.7]):ring([.93,0],[0,.72]),fine>1?10:6)
  k.root=root
}
function winter({k,r,ground,mobile}){
  // Rose hips, glazed stones and meltwater ice share the wind-carved banks.
  const groves=[[-3.02,69.88],[3.12,69.55],[-4.95,68.17],[5.51,68.53],[-2.6,66.62],[2.12,66.77],
    [-42.4,64.18],[-39.36,64.43],[-93,21],[-35.22,107],[-40.8,106.8],[72.1,93],[50.31,54.44],[54.41,54.15]]
  for(const road of roads)for(let i=16;i<road.points.length-10;i+=mobile?52:27){
    const a=road.points[i],b=road.points[i+1],d=6*(i%2?-1:1)
    groves.push([a.x+d*(b.z-a.z),a.z-d*(b.x-a.x)])
  }
  for(const [id,[x,z]] of groves.entries()){
    const o=v(x,ground(x,z)-.06,z),close=id<6,fine=close?(mobile?1:2):mobile||id%5?0:1,seat=(a,d,h=0)=>{const p=radial(o,a,d);p.y=ground(p.x,p.z)+h;return p}
    k.root={y:o.y,dark:.35,deep:.35,sway:.006}
    // Two of these bushes stand in deep drifts and need longer canes.
    const drift=id===2||id===3?.42:0,canes=close?5:mobile?3:4
    for(let j=0;j<canes;j++){
      const a=j*2.4+x,high=r(.62,1.02),reach=r(.32,.6)
      const cane=bend([radial(o,a,.05),radial(o,a+.1,.12,drift+high*.5),radial(o,a+.2,reach*.36,drift+high*.86),radial(o,a+.32,reach*.72,drift+high),radial(o,a+.42,reach,drift+high*.93)],fine>1?12:fine?5:4)
      k.tube((t,q)=>mix(mix(0x4c2a30,0x9a5347,t),0xe9f3ff,.55*smooth(.5,1,cos(q))*smooth(.2,.7,t)),cane,[.017,.0055],fine>1?5:fine?4:3)
      const nodes=fine>1?4:3
      for(let i=0;i<nodes;i++){
        const p=cane[round((.34+.66*i/(nodes-1))*(cane.length-1))],b=a+i*2.4
        for(let n=0;n<(fine>1?3-i%2:2);n++){
          const e=b+n*2.2,to=radial(p,e,r(.05,.095),r(-.05,.07))
          hip(k,p,to,r(.033,.045),fine,fine&&n===0)
        }
        // The last leaves of autumn, rimmed with frost.
        k.thin=.4
        if(i===1||fine>1)k.leaf(p,b+1.2,r(.09,.14),.028,{rise:.5,curl:1.4,rows:fine?4:3,fold:.35,low:i%2?0x6d3b32:0x5c6b4c,high:i%2?0xd9a48c:0xc6d8cc,rib:.3})
        k.thin=0
      }
    }
    // Rounded stones, bedded in the drift and capped by the same snowfall.
    for(let j=0;j<(fine>1?3:fine?2:1);j++){
      const a=j*2.1+z,size=r(.11,.2)*(close?1:1.35),phase=r(0,tau)
      const p=seat(a,r(.24,.5))
      // Bed each stone by its downhill edge.
      p.y=min(...[0,1,2,3,4,5].map(i=>ground(p.x+size*1.35*sin(i*PI/3),p.z+size*1.35*cos(i*PI/3))))-size*.3
      k.root={y:p.y+size*.2,dark:.4,deep:size*.7,sway:0}
      k.lathe((t,q)=>mix(mix(0x4b5a78,0x8494b0,.4+.4*sin(q*2+phase)+.2*sin(t*13+q*5)),0xf6faff,smooth(.52,.66,t+.05*sin(q*3+phase))),p,
        t=>[size*1.25*sin(PI*min(1,t*.93+.07))**.75*(t===1?0:1),size*1.1*(1-cos(PI*t))*.5+size*.12*smooth(.5,.75,t)],fine>1?14:fine?8:7,{rows:fine>1?8:fine?5:4,shape:q=>[1+.13*sin(q*2+phase)+.06*sin(q*3-phase)]})
    }
    // Ice left by the spray: soft, leaning fingers with frost at the crown.
    for(let j=0;j<(fine>1?4:2);j++){
      const a=j*2.4+x*1.7,height=j?r(.16,.32):r(.46,.6),heart=radial(o,x*1.7+.8,.46),p=radial(heart,a,j?.11:0),lean=j?r(.18,.36):.08,phase=r(0,tau),girth=height*.13+.03
      p.y=ground(p.x,p.z)-.05
      k.root=null;k.thin=.5
      k.lathe((t,q)=>mix(mix(0x2f86bf,0x8fdcf2,smooth(0,.75,t+.14*sin(q*3+phase))),0xf4fcff,max(.7*smooth(.72,1,t),.8*(1-smooth(.1,.2,t)))),p,
        t=>[girth*(t===1?0:(1.2-.86*t)*(1-.55*t**7)),(height+.05)*t],fine>1?11:fine?7:6,{rows:fine>1?8:fine?5:4,q:along(radial(v(0,1,0),a,lean)),
          shape:(q,t)=>[1+.17*sin(q*3+phase+t*1.2)+.05*sin(t*13+phase)],glow:t=>.08+.16*smooth(.1,.5,t)})
      k.thin=0
    }
  }
}

// ---- Hanamori -------------------------------------------------------------
// Five notched petals in one skin, cupped around a rosy throat.
function cherry(k,o,q,size,c,fine){
  const at=(a,d,h)=>v(d*sin(a),h,d*cos(a)).multiplyScalar(size).applyQuaternion(q).add(o)
  const heart=k.put(o,0xd8547c),deep=mix(c,0xf07fa4,.55)
  for(let l=0;l<5;l++){
    const a=l*tau/5,rim=[[-.5,.34,.1,deep],[-.46,.74,.28,c],[-.19,1,.36,c],[0,.86,.3,c],[.19,1,.36,c],[.46,.74,.28,c],[.5,.34,.1,deep]]
      .filter((_,i)=>fine||i%6&&i!==3).map(([b,d,h,tone])=>k.put(at(a+b*(d<.5?1:.98),d,h),tone))
    if(!fine){for(let i=1;i<rim.length;i++)k.tri(heart,rim[i-1],rim[i]);continue}
    const vein=k.put(at(a,.45,.1),deep)
    k.tri(heart,rim[0],vein);k.tri(heart,vein,rim[rim.length-1])
    for(let i=1;i<rim.length;i++)k.tri(vein,rim[i-1],rim[i])
  }
  k.glow=.35
  const pin=k.put(at(0,0,.3),0xffe79a)
  const ring=[0,1,2,3,4].map(i=>k.put(at(i*tau/5+.6,.2,.16),0xf2b04e))
  for(let i=0;i<5;i++)k.tri(pin,ring[i],ring[(i+1)%5])
  k.glow=0
}
function blossom({k,r,mobile}){
  const gold=0xe9b65c,jade=0x2d6660,fine=!mobile
  // Crooked limbs carry the two nearest cherry trees over the deck. Blossom
  // opens in small umbels, at the same scale as the crowns behind them.
  const bark=(t,a)=>mix(mix(0x3f282b,0x6e4e49,.45+.35*cos(a*2+t*5)),0x9a8078,.3*smooth(.75,1,sin(t*46+a)))
  for(const s of sides)for(const [x,z,h] of [[9.87,68,14],[11.2,55,11],[13,43.6,12]]){
    const base=v(x*s+.068*h,3.57+.267*h,z-.08*h)
    const elbow=v(s*(x-.148*h),base.y+.161*h,z-.214*h)
    const wrist=v(s*(x-.281*h),base.y+.203*h,z-.11*h)
    const end=v(s*(x-.447*h),base.y+.329*h,z-.168*h)
    const limb=bend([base,base.clone().lerp(elbow,.62),elbow.clone().lerp(wrist,.28),wrist,wrist.clone().lerp(end,.55).add(v(0,-.02*h,0)),end],fine?26:12)
    k.tube(bark,limb,t=>.25*(1-t)**1.25+.012+.006*sin(t*31)*(1-t),fine?10:6)
    const near=z>60
    for(let j=0;j<9;j++){
      const a=j*2.4+.61*s,d=h*r(.085,.14),p=limb[round((.4+.6*j/8)*(limb.length-1))]
      const twig=bend([p,radial(p,a,.36*d,r(.02,.2)),radial(p,a-.25,.72*d,r(-.05,.26)),radial(p,a-.42,d,r(-.3,.2))],fine?7:4)
      k.tube(bark,twig,[.032,.007],fine?5:4)
      const nodes=mobile||!near?3:5
      for(let i=0;i<nodes;i++){
        const from=twig[max(1,round((i+1)/nodes*(twig.length-1)))],b=a+i*2.4
        const n=near?(mobile?4:6):mobile?3:4
        k.thin=.55
        for(let m=0;m<n;m++){
          const e=b+m*2.4,spread=sqrt((m+.6)/n),out=radial(v(0,0,0),e,spread,.95-spread*r(.4,1.5)).normalize()
          const o=from.clone().addScaledVector(out,r(.07,.13)),size=r(.05,.078)
          if(fine&&near)k.tube(0x8f4a52,[from,o],[.0045,.003],3)
          else k.tri(k.put(offset(from,.005,0,0),0x8f4a52),k.put(offset(from,-.005,0,0),0x8f4a52),k.put(o,0x8f4a52))
          if(m===n-1)k.lathe(t=>mix(0xa83a5c,0xf6a6bf,t),o,[[0,-.006],[.016,.012],[.019,.03],[0,.056]],5,{q:along(out)})
          else cherry(k,o,along(out),size,mix(0xf9b4c9,0xfff0f1,r(.15,.95)),fine&&near)
        }
        if(i%2)k.leaf(from,b+.8,r(.09,.15),.026,{rise:.7,curl:1.2,rows:4,fold:.4,low:0x8a4a3c,high:0xb98a55})
        k.thin=0
      }
    }
  }
  // Match the deck's analytic arches, including the two slimmer side spans.
  for(const side of [0,-1,1]){
    const half=side?9:19,w=side?2.2:3.47,n=side?10:20
    const deck=d=>3.4+(side?1.63:3.14)*(1-d*d/(half*half))
    const p=(d,u,h)=>v(side?(17+d)*side:u,deck(d)+h,side?34+u:63+d)
    // Medallions face across the rail.
    const across=along(side?v(0,0,1):v(1,0,0))
    for(const s of sides){
      for(let i=0;i<n;i++){
        const d=(2*(i+.5)/n-1)*half,pt=(t,h,inset=0)=>p(d+t,s*(w-inset),h)
        // Open lattice around a gilded cherry crest on a jade boss.
        for(const q of sides){
          k.tube((t,a)=>mix(0x8a2a24,0xd0503c,.55+.4*sin(a)),[pt(0,.299),pt(q*.51,.511),pt(0,.726)],.03,mobile?4:5)
          k.tube((t,a)=>mix(0xa87430,0xffdc8c,.5+.45*sin(a)),[pt(0,.356),pt(q*.336,.511),pt(0,.666)],.013,mobile?3:4)
        }
        const crisp=fine&&!side&&d>-1
        k.lathe(t=>abs(t-.5)>(crisp?.3:.4)?jade:gold,pt(0,.511),crisp?[[0,-.02],[.09,-.022],[.095,-.036],[.117,0],[.095,.036],[.09,.022],[0,.02]]:[[0,-.024],[.115,0],[0,.024]],crisp?14:8,{q:across})
        for(const face of sides){
          const petal=(a,r0,out)=>v(r0*sin(a),face*out,r0*cos(a)).applyQuaternion(across).add(pt(0,.511))
          const hub=k.put(petal(0,0,.045),0xfff0b8)
          for(let j=0;j<5;j++){
            const a=j*tau/5+PI/5*(face>0?0:1)
            const rim=(crisp?[[-.56,.044,.036],[-.42,.076,.034],[-.17,.09,.034],[0,.076,.036],[.17,.09,.034],[.42,.076,.034],[.56,.044,.036]]:[[-.55,.05,.036],[-.25,.088,.034],[.25,.088,.034],[.55,.05,.036]])
              .map(([q,d0,o])=>k.put(petal(a+q,d0,o),d0>.08?0xffdc90:0xc28a3a))
            for(let i=1;i<rim.length;i++)k.tri(hub,rim[i-1],rim[i])
          }
        }
        const edge=d-half/n
        for(const h of [.241,.729,1.015])k.box(0xdb9d45,p(edge,s*w,h),.268,.1,.268)
        // A suzu bell on a woven cord, below alternate lanterns.
        if(i%5===0){
          const root=p(edge,s*(w-.173),1.221),hang=offset(root,-s*.13,-.13,0)
          k.tube((t,a)=>mix(0x7c1f35,0xe2667a,.4+.4*sin(t*60+a)),bend([offset(root,0,0,-.07),offset(root,-s*.12,-.09,-.02),offset(root,-s*.12,-.09,.02),offset(root,0,0,.07)],fine?10:4),.018,fine?5:4)
          const slit=(t,a)=>t<.36&&abs(cos(a))<.3?0x5a3418:mix(0xb57a2e,0xffdf92,smooth(.1,.9,t))
          k.lathe(slit,offset(hang,0,-.085,0),t=>[.086*sin(PI*t)**.8*(1+.07*Math.exp(-(((t-.42)/.07)**2))),.17*(1-cos(PI*t))*.5],fine?14:8,{rows:fine?8:5})
          k.tube(jade,[offset(hang,0,-.075,0),offset(hang,0,-.125,0)],.02,fine?6:3)
          for(const sign of sides){
            const tail=offset(hang,sign*.022,-.115,0),c=sign<0?0xe2526a:0x9c2440
            k.lathe((t,a)=>mix(mix(c,0x4c0d20,.35),mix(c,0xffc2c0,.4),.45+.4*sin(a*4)),offset(tail,-.012*s,-.38-.05*sign,.02),(fine?[[.034,0],[.036,.05],[.027,.17],[.021,.27],[.027,.3],[.022,.33],[.006,.36+.05*sign],[.005,.4+.05*sign]]:[[.035,0],[.03,.15],[.024,.32],[.005,.4+.05*sign]]),fine?9:5)
          }
        }
      }
      // Wind piles fallen blossom against the outer rail. Every petal is a
      // shallow cup with a notch, so the edge catches light at a low angle.
      const count=(side?270:870)*(mobile?.58:1)
      k.thin=.4
      for(let j=0;j<count;j++){
        const d=r(-half+.11,half-.11),u=s*(w-.13-r()**2*(j%6?1.18:w-.14)),near=fine&&!side&&d>3
        const a=r(0,tau),t=r(.026,.062),dy=r(.007,.018),cup=r(.18,.5)
        const pt=(x,z,h)=>p(d+t*(x*cos(a)-z*sin(a)),u+t*(x*sin(a)+z*cos(a)),dy+t*h*cup)
        const c=[0xffcbde,0xffb4c4,0xffe9ea,0xf9a4bb,0xf8919f][j%5],pale=mix(c,0xffffff,.35)
        const rim=(near?[[-.42,-.45,.2],[-.68,.12,.6],[-.52,.66,1],[-.2,.95,1],[0,.74,.7],[.2,.95,1],[.52,.66,1],[.68,.12,.6],[.42,-.45,.2]]:[[-.62,.12,.6],[-.32,.9,1],[0,.7,.7],[.32,.9,1],[.62,.12,.6]]).map(q=>k.put(pt(...q),pale))
        const root=k.put(pt(0,-.88,.1),mix(c,0xe8557f,.45))
        if(near){
          const mid=k.put(pt(0,.1,0),c)
          k.tri(root,rim[0],mid);k.tri(root,mid,rim[8])
          for(let i=1;i<9;i++)k.tri(mid,rim[i-1],rim[i])
        }else for(let i=1;i<5;i++)k.tri(root,rim[i-1],rim[i])
      }
      k.thin=0
    }
  }
}

// ---- Starleaf -------------------------------------------------------------
function starleaf({k,ground,r,mobile}){
  const petals=[0xff9f4a,0xffc25a,0xf9805f,0xffb084]
  // The second clump stands clear of the returns trolley at the arrival.
  const roots=[[2.85,68.74],[-6.1,69.2],[2.97,64.6],[-2.8,63.94],[3.71,57.12],[-3.88,51.3],[-3.69,42.6]]
  for(const road of roads)for(let i=13;i<road.points.length-9;i+=mobile?40:24){
    const a=road.points[i],b=road.points[i+1],d=5.41*(i%3?-1:1)
    roots.push([a.x+d*(b.z-a.z),a.z-d*(b.x-a.x)])
  }
  for(const [id,[x,z]] of roots.entries()){
    const root=v(x,ground(x,z)-.05,z),tint=petals[id%4],fine=id<4?(mobile?1:2):mobile?0:1
    k.root={y:root.y,dark:.5,deep:.32,sway:.016}
    // A low rosette of arching, ribbed leaves. Old ones lie outermost.
    const count=fine>1?17:fine?12:8
    k.thin=.5
    for(let i=0;i<count;i++){
      const out=i/count,a=i*2.4+x,young=out<.4
      k.glow=.09
      k.leaf(radial(root,a,.05+.05*out),a,r(.42,.6)*(.8+.35*out),r(.07,.105),{rise:1.35-.62*out,curl:1.25+.75*out,rows:fine>1?7:fine?5:4,cols:fine>1?5:3,fold:.26,roll:r(-.2,.2),belly:.46,wave:.06,turn:r(-.25,.25),
        low:young?0x5a7a22:0x40601e,high:young?0xc4cf58:[0x94ab42,0xaeb549,0x809c40][i%3],rib:.3})
    }
    k.thin=0
    for(let i=0;i<(fine||id%2?3:2);i++){
      const a=i*2.41+z,h=r(.95,1.5)*(id===1?.7:1)
      const stem=bend([radial(root,a,.03),radial(root,a,.07,h*.5),radial(root,a,.2,h*.92),radial(root,a,.36,h),radial(root,a,.47,h-.1)],fine>1?12:fine?7:5)
      k.glow=.07
      k.tube(t=>mix(0x4a6a35,0x9cae62,t),stem,[.017,.007],fine>1?6:fine?4:3)
      k.thin=.5
      for(let j=0;j<(fine>1?4:fine?3:2);j++){
        const p=stem[round((.24+.13*j)*(stem.length-1))]
        k.leaf(p,a+(j%2?1.5:-1.5)+.2*j,.2-.024*j,.034,{rise:.8,curl:1.4,rows:fine>1?5:3,fold:.35,low:0x5f7f28,high:0xbfc75a,rib:.3})
      }
      // Lantern lilies nod in turn along the arch, the youngest at the tip.
      const bells=fine>1||!mobile?3-(fine<2&&i%2):fine?2:id%2?1:2
      for(let j=0;j<bells;j++){
        const from=stem[stem.length-1-round(j*(stem.length-1)*.17)],size=(j?.8:1)*r(.88,1.1)*(j===2?.8:1)
        const crown=radial(from,a+(j%2?1.1:j?-1.1:0),j?.075:.02,j?-.05:-.035),face=along(radial(v(0,1,0),a+j,.12)),c=mix(tint,0xffe2a8,r(0,.25))
        k.glow=.05;k.tube(0xa3a84e,fine?[from,from.clone().lerp(crown,.55).add(v(0,.018,0)),crown]:[from,crown],[.0065,.006],fine>1?4:3)
        // Six fused petals: a full belly, then scalloped tips that turn out.
        const vein=q=>.5+.5*cos(q*6),bell=fine<2?[[0,0],[.058,-.028],[.08,-.09],[.083,-.155],[.119,-.205]].filter((_,l)=>fine||l!==2):[[0,.002],[.026,-.003],[.055,-.026],[.076,-.072],[.081,-.12],[.083,-.158],[.099,-.189],[.121,-.203]]
        k.thin=.4
        k.lathe((t,q)=>mix(mix(0xa8b06a,c,smooth(.04,.34,t)),mix(c,0xfff0c4,.4),.5*smooth(.55,1,t)*vein(q)+.16*vein(q)),crown,bell.map(([a0,b0])=>[a0*size,b0*size]),
          fine>1?24:12,{q:face,shape:(q,t)=>{const e=smooth(.55,1,t);return [1+.05*vein(q)*t+e*.16*vein(q),e*size*(.034-.062*vein(q))]},glow:t=>.12+.62*smooth(.1,.75,t)*(1-.25*smooth(.85,1,t))})
        k.thin=0;k.glow=1.1
        const pearl=offset(crown,0,-.15*size,0)
        k.lathe(t=>mix(0xffd98c,0xfff6d6,1-t),pearl,(fine>1?[[0,-.034],[.02,-.022],[.026,0],[.016,.024],[0,.034]]:[[0,-.034],[.026,0],[0,.034]]).map(([a0,b0])=>[a0*size,b0*size]),fine>1?8:5)
        if(fine>1)for(let l=0;l<3;l++){
          const to=radial(pearl,l*tau/3+a,.034*size,-.075*size)
          k.tube(0xffe0a0,[pearl,radial(pearl,l*tau/3+a,.02*size,-.04*size),to],.0032,3)
          k.lathe(0xd9803c,to,[[0,-.012],[.007,0],[0,.01]],5)
        }
        k.glow=0
      }
    }
    k.root=null
  }
}

// Each moth keeps its own small loop through the glade and looks where it is
// going. One draw regardless of the number of insects.
function moths({scene,ground,clock,mobile,r}){
  const skin=wings('glass',clock,{rate:22,id:'instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7',steer:`
    float t=beat+instanceMatrix[3].z*3.7;
    vec2 way=normalize(vec2(.536*cos(t*.851),-.601*sin(t*1.12))+.0001);
    float bank=-.35*sin(t*.97);
    flown=vec3(flown.x,flown.y*cos(bank)-flown.z*sin(bank),flown.y*sin(bank)+flown.z*cos(bank));
    flown.xz=mat2(way.x,way.y,-way.y,way.x)*flown.xz;objectNormal.xz=mat2(way.x,way.y,-way.y,way.x)*objectNormal.xz;
    flown+=vec3(.63*sin(t*.851),.224*cos(t*3.1)+.317*sin(t),.537*cos(t*1.12));`})
  const mesh=new T.InstancedMesh(butterfly('glass',!mobile),skin,mobile?29:58)
  mesh.name='Glasswing moths'
  const m=new T.Matrix4()
  for(let i=0;i<mesh.count;i++){
    const x=i<10?r(-4,4):r(-39,39),z=i<10?r(43,70):r(-22,44)
    mesh.setMatrixAt(i,m.makeRotationY(r(0,tau)).setPosition(x,ground(x,z)+r(1.18,3.86),z))
  }
  scene.add(mesh)
}

export function heartlands(world,index){
  const make=[harvest,winter,blossom,starleaf][index-10]
  if(!make)return
  const k=weave(),ctx={...world,k,r:dice(929+index)}
  make(ctx)
  const craft=place(world.scene,'Trail craft',k.geometry(),craftMaterial(world.clock,[.3,.22,.25,.25][index-10]))
  craft.castShadow=craft.receiveShadow=true
  if(index===13)moths(ctx)
}
