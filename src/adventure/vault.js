import * as T from 'three'
import {tau} from './kit.js'
import {portal} from './door.js'
import {random} from '../route.js'
import {yard,vec,place,face,stone,sweep,round,line,arch,bead,sheet,plate,opening,shard,bake,masonry,radiance,
  wall,paving,dressed,brass,crystal,cloth,glow,seal,heaven,frieze} from './vault-craft.js'

export const rooms=[[0,18,19,14],[0,1,6,22],[0,-17,24,21]]
export function vaultFloor(x,z){
  return rooms.some(([u,v,w,d])=>Math.abs(x-u)<w/2-.54&&Math.abs(z-v)<d/2-(w===6?0:.54))?9:-3
}
export const doorways=[11.16,-6.66]
const nave=w=>w>3?w-3.35:2.1
// A rider sinks toward each doorway and each aisle in time to pass beneath.
export function flightLimit(x,z){
  // The low stretch is long enough for the camera to follow her through.
  const away=Math.min(...doorways.map(d=>Math.abs(z-d))),room=inner.find(([,a,b])=>z>a&&z<b)
  const arch=.8*Math.max(0,Math.min(2.4,Math.abs(x))-1.6)*Math.max(0,Math.min(1,2-away))
  const off=room?nave(room[0])-Math.abs(x):0
  // The passage roof curves down to its walls as well.
  const aisle=!room?9:room[0]>3?2.9+1.3*Math.max(0,off):3.4+2.2*Math.max(0,off)
  return Math.min(5.45,2.5+.6*Math.max(0,away-3.4)-arch,aisle)
}
// A nave, a passage and a great chamber, cut from one indigo stone. Warm bowls
// burn on every pier. Cool crystal has broken through the walls between them.
const {sin,cos,abs,PI}=Math
const stones=[0x404a82,0x4d4b84,0x3f568c,0x37487c],pale=0x636a9f,dark=0x2c325e,bronze=0xb87a30
const gems=[0x1fb6c0,0x37d2d6,0x55acec,0x1c8fb4]
const inner=[[9.13,11.37,24.63],[2.63,-6.45,10.95],[11.63,-27.13,-6.87]],spring=14.3,rise=3.47
export const columns=[23,13,9,4,-1,-6,-10,-17,-24].map(z=>[z>=12?7:z<=-10?9:2.62,z])

export function vault(world){
  const {scene,block,sun,mobile}=world
  scene.background=new T.Color(0x0d1130)
  scene.fog=new T.FogExp2(0x16244e,.0215)
  sun.position.set(21,125,49);sun.intensity=.42
  const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const a=yard(9),air=radiance(world,still),rng=random(457),lights=[]
  const n=(fine,lite)=>mobile?lite:fine
  const both=fn=>{for(const s of [-1,1])fn(s)}
  const lamp=(tone,x,y,z,power,r)=>lights.push({tone,x,y,z,power,r})
  const cut=(w,h,d,hue,at,b=.03,kind=dressed,more)=>a.add(stone(w,h,d,b),kind,hue,at,{seed:rng(),...more})

  // Crystal grows from a wound in the masonry. The tallest stand at the heart
  // and the rest lean away from it.
  function cluster(at,size,count,spreadX=1,spreadZ=1){
    const lumps=size>.5?n(7,4):n(4,2)
    for(let i=0;i<count;i++){
      const t=i*2.4+rng(),q=i?.28+.75*Math.sqrt(i/count):0,x=cos(t)*q*spreadX,z=sin(t)*q*spreadZ
      const long=size*(i?1.02-.62*q+.25*rng():1.5)
      const m=at.clone().multiply(place(x*size*.62,-.05*size,z*size*.62,0,z*.78+.1*(rng()-.5),-x*.78+.1*(rng()-.5)))
      a.add(shard(long,long*(.115+.06*rng()),rng,!mobile),crystal,gems[Math.floor(rng()*4)],m,{shine:.62+.3*rng(),seed:rng()})
    }
    for(let i=0;i<lumps;i++){
      const t=i*tau/lumps+rng()*.5,q=size*(.5+.3*rng()),w=size*(.24+.22*rng())
      cut(w,w*.5,w*.8,stones[i%4],at.clone().multiply(place(cos(t)*q*spreadX,w*.12,sin(t)*q*spreadZ,rng()*6,.5*(rng()-.5),.6*(rng()-.5))),n(w*.1,0))
    }
  }
  function fire(x,y,z,size=1){
    air.add(3,x,y+.33*size,z,.25*size,.4*size,0xffffff,1,rng())
    air.add(2,x,y+.24*size,z,1.25*size,1.25*size,0xff8a3c,.34,rng())
  }

  // Floors, one flag bed for each chamber. The shader lays and inlays them.
  for(const [w,z0,z1] of [[9.5,11,25],[3,-6.5,11],[12,-27.5,-6.5]]){
    const p=[-w,9,z0,w,9,z0,w,9,z1,-w,9,z1]
    a.add({p,n:[0,1,0,0,1,0,0,1,0,0,1,0],r:[-w,z0,w,z0,w,z1,-w,z1],i:[0,1,2,0,2,3]},paving,0x495289)
  }
  const plinth=[[.16,0],[.16,.26],...bead(.16,.26,.05,.4,.03),[.05,.44],[0,.44]]
  const string=[[0,-.08],[.05,-.08],...bead(.05,-.08,.05,.06,.045),[.03,.1],[0,.16]]
  const cornice=[[0,0],[.06,.02],...bead(.06,.02,.16,.14,-.03),[.2,.14],[.2,.24],...bead(.2,.24,.27,.38,-.03),[.27,.44],[0,.44]]
  const gilt=(x,y)=>bead(x,y,x,y+.055,.028,n(4,2))
  // A wall between two points, with niches. u runs from o along the wall.
  function build(o,u,out,length,top,niches=[],door,gap){
    const at=face(o,u,out),seg=n(16,9)
    const holes=niches.map(k=>opening(k.u,k.a,k.sill,k.spring,k.rise,seg))
    const edge=door?[[0,0],[length/2-door.a,0],...opening(length/2,door.a,0,door.spring,door.rise,n(28,14)).slice(2).reverse(),[length/2+door.a,0],[length,0],[length,top],[0,top]]:[[0,0],[length,0],[length,top],[0,top]]
    a.add(plate(edge,holes),wall,stones[0],at,{shift:o.x*.7+o.z*.3})
    const runs=door?[[0,length/2-door.a-.42],[length/2+door.a+.42,length]]:[[0,length]]
    const mould=(profile,y,hue,kind=dressed,more)=>{for(const [i,j] of runs)if(j-i>.05)a.add(sweep(profile,line(vec(i,y,0),vec(j,y,0),vec(0,0,1))),kind,hue,at,more)}
    mould(plinth,0,dark,dressed,{shine:.55})
    if(gap)runs.splice(0,1,[0,length/2-gap],[length/2+gap,length])
    if(length>6||door){
      mould(cornice,4.96,pale,dressed,{shine:.62})
      mould(gilt(.2,5.135),0,bronze,brass)
      if(!mobile)mould(string,4.24,pale,dressed,{shine:.7})
      for(const [i,j] of runs)a.add(plate([[i,0],[j,0],[j,.56],[i,.56]]),frieze,pale,at.clone().multiply(place(0,4.4,.012)))
    }
    for(const k of niches)niche(at,k,seg)
    return at
  }
  function niche(at,{u,a:half,sill,spring:s,rise:h,size=1},seg){
    const m=at.clone().multiply(place(u,s,0)),deep=.52,frames=arch(half,h,seg,s-sill)
    a.add(sweep([[0,0],[0,-deep]],frames),dressed,stones[1],m,{shine:.3,ao:.7})
    a.add(plate(opening(0,half,sill-s,0,h,seg)),wall,stones[3],m.clone().multiply(place(0,0,-deep)),{ao:.62,shift:u})
    // Voussoirs around the head, a roll moulding inside them, a sill below.
    const count=n(11,7)
    for(let i=0;i<count;i++){
      const t=PI*(i+.5)/count,key=i===(count-1)/2,r=half+.17+(key?.05:0)
      cut(key?.42:.36,PI*(half+.17)/count*.97,key?.26:.17,i%2?pale:stones[2],m.clone().multiply(place(r*cos(t),(h+.17)*sin(t),.05,0,0,t)),n(.03,0))
    }
    a.add(sweep(gilt(-.02,.02),arch(half,h,seg)),brass,bronze,m)
    both(e=>cut(.44,.17,.3,pale,m.clone().multiply(place(e*(half+.14),-.08,.06)),.03))
    cut(half*2+.5,.2,.8,pale,at.clone().multiply(place(u,sill-.09,-.18)),.035)
    a.add(star8(.2,.075,.07),brass,0xe0a852,m.clone().multiply(place(0,h+.19,.19)))
    cluster(at.clone().multiply(place(u,sill+.02,-.2)),.62*size,n(11,5),half*1.15,.4)
    const p=vec(u,sill+.75,.12).applyMatrix4(at)
    if(p.x>0)lamp('cool',p.x,p.y,p.z,1.9*size,7.5)
    air.add(2,p.x,p.y,p.z,1.5*size,1.5*size,0x2fd9d4,.17,rng())
  }
  // A raised star of eight rays with a ridge down each.
  function star8(outer,small,deep,rays=8){
    const part={p:[],n:[],r:[],i:[]}
    for(let k=0;k<rays*2;k++){
      const t=k*PI/rays,f=t+PI/rays,r=k%2?small:outer,q=k%2?outer:small
      const u=vec(r*sin(t),r*cos(t),0),v=vec(q*sin(f),q*cos(f),0),w=vec(0,0,deep),m=v.clone().sub(u).cross(w.clone().sub(u)).normalize()
      if(m.z<0)m.negate()
      const b=part.p.length/3
      for(const e of [u,v,w]){part.p.push(e.x,e.y,e.z);part.n.push(m.x,m.y,m.z);part.r.push(e.x,e.y)}
      part.i.push(b,b+1,b+2)
    }
    return part
  }

  // Chamber walls. Each side is laid out from the visitor's left.
  both(s=>{
    const side=(k,niches,top)=>{const [x,z0,z1]=inner[k];build(vec(s*x,9,z0),vec(0,0,1),vec(-s,0,0),z1-z0,top,niches)}
    side(0,[{u:6.6,a:1.15,sill:1.05,spring:3,rise:1.1}],5.95)
    side(1,[1.5,-3.5,6.5].map(z=>({u:z+6.45,a:.92,sill:1,spring:2.9,rise:.92,size:.9})),5.35)
    side(2,[-13.5,-20.5].map(z=>({u:z+27.13,a:1.3,sill:1.05,spring:3,rise:1.2,size:1.15})),5.95)
  })
  const flank=(u,a=1)=>({u,a,sill:1.1,spring:3,rise:a,size:1.05})
  const gate={a:2.5,spring:3.5,rise:1.75}
  build(vec(-9.13,9,11.37),vec(1,0,0),vec(0,0,1),18.26,8.9,[flank(4.35),flank(13.91)],gate)
  build(vec(-2.7,9,10.95),vec(1,0,0),vec(0,0,-1),5.4,8.9,[],gate)
  build(vec(-11.63,9,-6.87),vec(1,0,0),vec(0,0,-1),23.26,8.9,[flank(4.8,1.2),flank(18.46,1.2)],gate)
  build(vec(-2.7,9,-6.45),vec(1,0,0),vec(0,0,1),5.4,8.9,[],gate)
  build(vec(-9.13,9,24.63),vec(1,0,0),vec(0,0,-1),18.26,8.9)
  build(vec(-11.63,9,-27.13),vec(1,0,0),vec(0,0,1),23.26,8.9,[flank(3.9,1.2),flank(19.36,1.2)],null,4.3)
  // The two doorways, in three receding orders.
  for(const [z,d] of [[11.37,1],[-6.87,-1]]){
    const at=place(0,9+gate.spring,z),leg=gate.spring,count=n(17,11),seg=n(28,16)
    a.add(sweep([[0,.1],[0,-.52]],arch(gate.a,gate.rise,seg,leg)),dressed,stones[1],d>0?at:at.clone().multiply(place(0,0,0,PI)),{shine:.42})
    const m=d>0?at:at.clone().multiply(place(0,0,0,PI))
    for(let i=0;i<count;i++){
      const t=PI*(i+.5)/count,key=i===(count-1)/2
      cut(key?.74:.56,PI*(gate.a*.6+gate.rise*.4+.3)/count*(1.04-.1*abs(cos(t))),key?.44:.3,i%2?pale:stones[1],m.clone().multiply(place((gate.a+.3)*cos(t),(gate.rise+.3)*sin(t),.08,0,0,Math.atan2(sin(t)*(gate.a+.3),cos(t)*(gate.rise+.3)))),.04)
    }
    both(s=>{for(let j=0;j<6;j++)cut(j%2?.5:.66,.565,.3,j%2?stones[2]:pale,m.clone().multiply(place(s*(gate.a+(j%2?.25:.33)),-leg+.3+j*.575,.08)),.035)
      cut(.8,.17,.42,pale,m.clone().multiply(place(s*(gate.a+.34),.03,.1)),.035)})
    a.add(sweep(bead(.62,.06,.74,.06,.1,n(6,3)),arch(gate.a,gate.rise,seg)),dressed,pale,m,{shine:.4})
    a.add(sweep(bead(-.02,.08,-.02,.16,.04,n(4,2)),arch(gate.a,gate.rise,seg,leg-.02)),brass,bronze,m)
    a.add(star8(.4,.13,.13),brass,0xe8b35c,m.clone().multiply(place(0,gate.rise+.33,.31)))
  }

  // Vaults: a painted shell over each nave, carried on moulded ribs.
  const curve=(x,t)=>[x*cos(PI*t),spring+rise*sin(PI*t)]
  for(const [x,z0,z1] of [[7,11.37,24.63],[2.62,-6.45,10.95],[9,-27.13,-6.87]]){
    const width=x>3?x*2.5:7.4
    a.add(sheet(n(24,14),1,(u,v)=>{const [p,y]=curve(x,1-u);return [p,y,z0+(z1-z0)*v]},[width,z1-z0]),heaven,0x3c4684,null,{shift:-width/2})
    // The underside of a shell faces down into the hall.
    if(x>3)both(s=>{
      const far=x+2.7
      const p=[s*(x-.3),14.95,z0,s*far,14.95,z0,s*far,14.95,z1,s*(x-.3),14.95,z1]
      a.add({p,n:[0,-1,0,0,-1,0,0,-1,0,0,-1,0],r:[0,z0,2.7,z0,2.7,z1,0,z1],i:[0,1,2,0,2,3]},heaven,0x343d74)
    })
    a.add(sweep([[-.16,0],[-.12,-.2],...bead(-.12,-.2,.12,-.2,-.07,4),[.16,0]],line(vec(0,spring+rise,z0),vec(0,spring+rise,z1),vec(1,0,0))),dressed,pale,null,{shine:.5})
  }
  const rib=[[-.3,-.05],[-.3,.17],[-.2,.17],...bead(-.2,.2,-.09,.27,-.05,n(4,2)),...bead(-.09,.29,.09,.29,-.1,n(6,3)),...bead(.09,.27,.2,.2,-.05,n(4,2)),[.2,.17],[.3,.17],[.3,-.05]]
  for(const [x,z] of columns){
    const count=n(26,14),frames=Array.from({length:count+1},(_,i)=>{
      const t=i/count,[p,y]=curve(x,1-t),q=cos(PI*(1-t))/x,k=sin(PI*(1-t))/rise,h=Math.hypot(q,k)
      return {o:vec(p,y,z),x:vec(0,0,1),y:vec(-q/h,-k/h,0),l:t*x*2.6}
    })
    a.add(sweep(rib,frames),dressed,pale,null,{shine:.33})
    a.add(sweep(bead(-.035,.36,.035,.36,-.045,n(4,2)),frames),brass,bronze)
    // A boss locks the crown.
    a.add(sweep([[0,-.62],[.24,-.58],[.4,-.42],[.42,-.2],[.3,0]],round(n(16,8))),dressed,stones[2],place(0,spring+rise,z))
    a.add(star8(.36,.13,.1),brass,0xe8b35c,place(0,spring+rise-.6,z,0,PI/2))
  }

  // Compound piers: attic base, clustered shaft, leaf capital.
  const seg=n(28,12),turned=round(seg)
  const base=[[.6,0],...bead(.6,0,.6,.15,.075,n(6,3)),[.55,.17],...bead(.55,.17,.49,.29,-.04,n(5,2)),[.51,.31],...bead(.51,.31,.51,.41,.05,n(5,2)),[.45,.43],[.44,.47]]
  const lobe=t=>.36+.125*Math.pow(abs(cos(t*4)),.6)
  const shaft=(y0,y1,k=1)=>sheet(n(64,24),1,(u,v)=>{const t=u*tau,r=lobe(t)*k*(1-.035*v);return [r*sin(t),y0+(y1-y0)*v,r*cos(t)]},[2.7,y1-y0])
  const swap=part=>{for(let k=0;k<part.r.length;k+=2)[part.r[k],part.r[k+1]]=[part.r[k+1],part.r[k]];return part}
  const leaf=(tall,wide)=>sheet(n(4,2),n(5,3),(u,v)=>{
    const x=(u-.5)*2,w=wide*Math.sqrt(Math.max(0,1-v))*(1+.9*v)+.012,curl=Math.max(0,v-.55)/.45
    return [x*w,tall*(v-.36*curl*curl*v),.05+.13*v*v+.2*curl*curl-.05*x*x*(1-v)+.02*(1-abs(x))]
  },[wide*2,tall])
  for(const [x,z] of columns)both(s=>{
    const at=place(s*x,9,z,rng()<.5?0:PI/2),hue=stones[Math.floor(rng()*3)],wide=x>3
    block(s*x,z,.56)
    cut(1.24,.3,1.24,dark,at.clone().multiply(place(0,.15,0)),.05)
    a.add(sweep(base,turned),dressed,pale,at.clone().multiply(place(0,.3,0)),{seed:rng()})
    a.add(sweep(gilt(.492,.77),turned),brass,bronze,at)
    a.add(swap(shaft(.76,3.42)),dressed,pale,at,{shine:.44,seed:rng()})
    for(const y of [1.93])a.add(sweep([[.4,y-.07],...bead(.47,y-.07,.47,y+.01,.03,n(5,2)),[.4,y+.03]],turned),brass,bronze,at,{seed:rng()})
    a.add(sweep([[.44,3.38],...bead(.44,3.38,.44,3.48,.055,n(5,2)),[.42,3.5],[.42,3.72],[.47,3.95],[.6,4.12],[.6,4.16]],turned),dressed,pale,at,{seed:rng()})
    a.add(sweep(gilt(.485,3.47),turned),brass,bronze,at)
    for(const [tier,count,tall] of mobile?[[0,8,.62]]:[[0,8,.44],[1,8,.68]])for(let k=0;k<count;k++){
      const t=(k+(tier?.5:0))*tau/count
      a.add(leaf(tall,.15),tier?brass:dressed,tier?0xb57a35:pale,at.clone().multiply(place(sin(t)*.4,3.5,cos(t)*.4,t)),{seed:.3,ao:.95})
    }
    cut(1.22,.13,1.22,pale,at.clone().multiply(place(0,4.21,0)),.04)
    cut(1.1,.09,1.1,stones[1],at.clone().multiply(place(0,4.32,0)),.03)
    a.add(swap(shaft(4.36,5.3,.86)),dressed,hue,at,{shine:.4,seed:rng()})
    cut(1,.12,1,pale,at.clone().multiply(place(0,5.32,0)),.04)
    // The bowl hangs over the aisle on a scrolled bracket, above head height.
    const reach=s*(wide?-.92:-.8),lx=s*x+reach,ly=11.72
    const hook=Array.from({length:n(9,6)},(_,i,l)=>{const t=i/n(8,5),e=t*PI*.62;return {o:vec(s*x-s*.4-(s*(wide?.52:.4))*t,10.96+.5*sin(e)+.12*t,z),x:vec(0,0,1),y:vec(s*sin(e*.8)*.5,cos(e*.6),0).normalize(),l:t}})
    a.add(sweep([[-.035,-.05],[.035,-.05],[.035,.05],[-.035,.05],[-.035,-.05]],hook,.2),brass,0x8f6230)
    a.add(sweep([[0,-.3],[.05,-.26],[.05,-.19],[.16,-.16],[.26,-.05],[.3,.08],[.335,.09],[.335,.13],[.29,.13],[.24,.02],[0,-.02]],round(n(18,9))),brass,bronze,place(lx,ly,z),{seed:rng()})
    for(let k=0;k<n(7,4);k++){const t=k*2.4,r=.055+.13*Math.sqrt(k/7);cut(.13,.09,.11,k%2?0xff5a14:0xff9a34,place(lx+r*cos(t),ly+.06,z+r*sin(t),k),0,glow,{shine:.42})}
    cut(.07,.34,.22,bronze,place(s*x-s*.485,11.12,z),.02,brass)
    fire(lx,ly,z)
    if(s>0)lamp('warm',lx,ly+.45,z,wide?4.4:2.9,wide?9.5:7)
    // Banners hang on the faces a visitor walks toward.
    if(!wide){
      a.add(sheet(n(8,3),n(10,5),(u,v)=>{const p=(u-.5)*.62,drop=v*2.42;return [p*(1-.05*sin(v*3)),drop-2.42-.18*(1-v)*abs(u-.5)*-2,.035*sin(u*9+v*2)*(1-v*.75)+.09]},[.62,2.42]),cloth,0x8c1f52,place(s*2.24,14.02,z+.66),{shift:-.31,seed:rng()})
      a.add(sweep(bead(-.045,0,.045,0,-.05,4).concat(bead(.045,0,-.045,0,-.05,4)),line(vec(-.4,0,0),vec(.4,0,0),vec(0,0,1))),brass,bronze,place(s*2.24,14.03,z+.75))
      cut(.07,.07,.34,bronze,place(s*2.24,14.05,z+.6),.012,brass)
    }
    // Crystal at the foot, inside the pier's own footprint.
    for(const [dx,dz,size,count] of wide?[[-s*.56,.56,.46,n(7,3)],[s*.5,-.56,.34,n(5,2)]]:[[-s*.34,.68,.42,n(6,3)],[-s*.3,-.68,.36,n(5,2)]])cluster(place(s*x+dx,9.02,z+dz,rng()*6),size,count,1,1)
  })
  // Side arcades between the piers of the two chambers.
  for(const [x,z0,z1,...posts] of [[7,11.37,24.63,13,23],[9,-27.13,-6.87,-24,-17,-10]])both(s=>{
    for(const m of [-1,1])if(m<0||!mobile){
      const at=face(vec(s*(x+m*.27),9,z0),vec(0,0,1),vec(s*m,0,0)),holes=[]
      for(let j=1;j<posts.length;j++){const mid=(posts[j]+posts[j-1])/2-z0,half=(posts[j]-posts[j-1])/2-.52;holes.push([mid,half])}
      const top=[[0,5.95],[0,4.36]]
      for(const [mid,half] of holes)for(let i=0;i<=n(18,10);i++){const t=PI-PI*i/n(18,10);top.push([mid+half*cos(t),4.36+1.02*sin(t)])}
      top.push([z1-z0,4.36],[z1-z0,5.95])
      a.add(plate(top),wall,stones[2],at)
      a.add(sweep(cornice.map(([p,q])=>[p*.8,q*.8]),line(vec(0,5.56,0),vec(z1-z0,5.56,0),vec(0,0,1))),dressed,pale,at,{shine:.6})
      if(m<0)for(const [mid,half] of holes){
        a.add(sweep([[0,0],[0,-.54]],arch(half,1.02,n(18,10))),dressed,stones[1],at.clone().multiply(place(mid,4.36,0)),{shine:.4})
        a.add(sweep(bead(.05,.0,.21,.0,.07,n(5,3)),arch(half,1.02,n(18,10))),dressed,pale,at.clone().multiply(place(mid,4.36,0)),{shine:.32})
        a.add(star8(.26,.09,.09),brass,0xe8b35c,at.clone().multiply(place(mid,5.52,.05)))
      }
    }
  })

  // The seal: a round door of brass and enamel, set in a ring of cut stone.
  const heart=place(0,13.22,-27.04),disc=round(n(96,44),1).map(({o,x,l})=>({o,x:vec(x.x,x.z,0),y:vec(0,0,1),l}))
  const flat=(r0,r1,z)=>{const p=sweep([[r1,z],[r0,z]],disc);for(let k=0;k<p.p.length;k+=3){p.r[k/3*2]=p.p[k];p.r[k/3*2+1]=p.p[k+1];p.n[k]=p.n[k+1]=0;p.n[k+2]=1}return p}
  const ring=(r,w,z,h,hue=bronze,kind=brass,more)=>a.add(sweep([[r-w,z],...bead(r-w*.8,z+h*.4,r+w*.8,z+h*.4,-h*.6,n(6,3)),[r+w,z]],disc),kind,hue,heart,more)
  a.add(flat(0,1.62,.04),seal,0xffffff,heart);a.add(flat(1.62,3.24,.12),seal,0xffffff,heart)
  a.add(flat(3.2,3.9,.05),dressed,dark,heart)
  for(const [r,w,h] of [[1.67,.09,.16],[2.52,.08,.12],[3.22,.07,.12]])ring(r,w,.1,h)
  ring(1.56,.02,.1,.05,0x35e0d8,glow,{shine:.4});ring(3.86,.1,.02,.2)
  const spokes=24
  for(let j=0;j<spokes;j++){
    const t=j*tau/spokes,major=j%3===0,m=heart.clone().multiply(place(0,0,.1,0,0,-t)).multiply(place(0,3.54,0))
    const ray=star8(major?.36:.27,.075,major?.17:.12,4)
    a.add(ray,major?brass:crystal,major?0xe8b35c:gems[j%2],m,{shine:.75,seed:rng()})
  }
  const blocks=n(26,20)
  for(let j=0;j<blocks;j++){
    const t=(j+.5)*tau/blocks,key=j%(blocks/2)===0
    cut(.56,4.2*tau/blocks*.985,.4,j%2?pale:stones[1],heart.clone().multiply(place(4.2*sin(t),4.2*cos(t),.05,0,0,PI/2-t)),n(.05,0))
  }
  const spark=heart.clone().multiply(place(0,0,.16))
  a.add(star8(1.32,.2,.3,4),crystal,0xdff6ef,spark,{shine:.95,seed:.2})
  a.add(star8(.74,.17,.24,4),crystal,0x54e6dc,spark.clone().multiply(place(0,0,-.01,0,0,PI/4)),{shine:.9,seed:.6})
  air.add(2,0,13.22,-26.5,3.1,3.1,0x38dcd8,.34,.1);air.add(2,0,13.22,-26.45,1.1,1.1,0xfff0c8,.42,.7)
  lamp('cool',0,13.3,-25.9,7.5,14)
  // Crystal has split the ring where the tide pressed hardest.
  both(s=>{for(const [t,size] of [[2.02,1],[2.34,.72],[.72,.66]]){
    const x=s*4.3*sin(t),y=13.22+4.3*cos(t)
    cluster(new T.Matrix4().makeBasis(vec(-cos(t)*s,sin(t),0),vec(s*sin(t)*.72,cos(t)*.72,.69).normalize(),vec(s*sin(t)*-.69,cos(t)*-.69,.72).normalize()).setPosition(x,y,-27.02),size,n(10,4),1,.8)
    if(s>0)lamp('cool',x,y,-26.2,1.5*size,6)
  }})

  // The chest stands on a low brass-edged ring between four crystal posts.
  a.add(sweep([[1.02,0],[1.05,.045],[1.3,.045],[1.36,0]],round(n(64,32))),dressed,pale,place(0,9,-20),{shine:.27})
  a.add(sweep([[1.3,.04],...bead(1.3,.045,1.34,.02,-.014,3)],round(n(64,32))),brass,0xe0a852,place(0,9,-20))
  for(const x of [-1,1])for(const z of [-1,1]){
    const at=place(x*1.13,9,-20+z*.74)
    a.add(sweep([[.13,0],[.13,.1],...bead(.12,.1,.09,.2,.02,3),[.05,.24],[.045,.62],...bead(.05,.62,.05,.7,.04,3),[.1,.76],[.1,.8],[0,.8]],round(n(14,8))),brass,bronze,at,{seed:rng()})
    a.add(shard(.42,.075,rng,!mobile),crystal,gems[1],at.clone().multiply(place(0,.78,0)),{shine:.95,seed:rng()})
    air.add(2,x*1.13,10,-20+z*.74,.42,.42,0x3fe6de,.3,rng())
  }
  lamp('cool',1.1,10.2,-20,1.1,4.5)

  // Star-shaped lights are cut through the crowns. Each lets down one shaft.
  for(const [z,size,power] of [[18,1.25,.8],[6.5,.62,.75],[-3.5,.62,.75],[-20,1.5,1.35]]){
    const at=place(0,spring+rise-.32,z,0,PI/2)
    a.add(star8(.95*size,.36*size,.02),glow,0xbfeaff,at,{shine:.5})
    a.add(sweep([[.98*size,0],...bead(.98*size,.02,1.16*size,.02,-.1,n(5,3)),[1.18*size,0]],disc),brass,bronze,at)
    air.add(0,0,13.4,z,1.25*size,4.5,0x8fd0ff,.2*power,rng());air.add(0,.18,13.4,z+.25,.6*size,4.5,0xd8f0ff,.2*power,rng())
    lamp('cool',0,15.2,z,2.4*power,8.5);lamp('cool',0,10.6,z,1.2*power,4.2)
  }
  for(let i=0;i<n(260,100);i++){
    const hot=i%3===0,p=columns[i%9],room=i%2
    const x=hot?p[0]*(rng()<.5?-1:1)*(.72+.2*rng()):(rng()-.5)*(room?16:4),z=hot?p[1]+(rng()-.5)*2:room?(rng()<.4?12+rng()*12:-8-rng()*18):-6+rng()*16
    air.add(1,x,9.3+rng()*6.5,z,.02+.022*rng(),.02+.022*rng(),hot?0xffb060:i%5?0x9fe8f2:0xffeec0,.9,rng())
  }

  // What visitors and time have left: keepers of the tide, offerings, wax.
  const disk=k=>round(k,1),brassRing=(at,r,w,h,m)=>a.add(sweep([[r-w,-h],...bead(r,-h,r,h,w,n(5,3)),[r-w,h]],disk(m)),brass,bronze,at)
  function keeper(x,z,yaw){
    const at=place(x,9,z,yaw,0,0,1.2);block(x,z,.6)
    cut(1.15,.3,1.05,dark,at.clone().multiply(place(0,.15,0)),.05);cut(.98,.24,.88,pale,at.clone().multiply(place(0,.42,0)),.045)
    a.add(star8(.13,.045,.04),brass,0xe8b35c,at.clone().multiply(place(0,.42,.45)))
    const on=at.clone().multiply(place(0,.54,0)),turn=n(56,24)
    // A robe that falls in folds and spreads where it meets the plinth.
    a.add(sheet(turn,n(20,9),(u,v)=>{
      const t=u*tau,fold=1+(.085*sin(t*9+v*2.2)+.04*sin(t*17-v*3))*Math.pow(1-v,.7),r=(.2+.235*Math.pow(1-v,1.7)+.075*sin(PI*Math.min(1,v*1.02))+(v>.8?-.1*(v-.8)*5*(v-.8)*5*.6:0))*fold
      return [r*sin(t)*1.06,1.55*v,r*cos(t)*.84]
    },[2.6,1.55]),dressed,pale,on,{shine:.42,seed:.4})
    // The hood: open in front, drawn to a soft point behind.
    a.add(sheet(n(32,16),n(16,8),(u,v)=>{
      const t=(.09+u*.82)*tau,e=v*PI*.5,r=.235*cos(e)+.012
      return [r*sin(t)*(1+.1*(1-v)),1.42+.36*sin(e)+.05*sin(PI*v),r*cos(t)-.03-.1*v*v]
    },[1.2,.5]),dressed,stones[1],on,{shine:.4,seed:.2})
    a.add(sheet(n(16,8),n(10,6),(u,v)=>{const t=u*tau,e=(v-.5)*PI;return [.15*cos(e)*sin(t),1.545+.19*sin(e),.02+.15*cos(e)*cos(t)]},[.8,.4]),dressed,dark,on,{shine:.2,ao:.55})
    // Two sleeves meet under a held star.
    both(s=>{
      const path=Array.from({length:n(12,7)},(_,i)=>{const t=i/n(11,6);return vec(s*(.27-.2*t*t),1.24-.34*sin(t*PI*.62)+.12*t,.06+.3*t)})
      const m=path.length-1,k=n(12,8)
      a.add(sheet(k,m,(u,v)=>{const q=Math.max(0,Math.min(m,v*m)),i=Math.min(m-1,Math.floor(q)),e=q-i,o=path[i].clone().lerp(path[i+1],e),r=.085+.055*v*v,t=u*tau;return [o.x+r*cos(t),o.y+r*1.15*sin(t)-.03*v,o.z+.03*sin(t)]},[.6,.7]),dressed,pale,on,{shine:.42,seed:.4})
    })
    a.add(star8(.17,.055,.1,4),crystal,0xc8f6ee,on.clone().multiply(place(0,1.13,.44)),{shine:.95,seed:.3})
    a.add(star8(.17,.055,-.1,4),crystal,0xc8f6ee,on.clone().multiply(place(0,1.13,.44)),{shine:.95,seed:.3})
    const halo=round(n(40,20),1).map(({o,x,l})=>({o,x:vec(x.x,x.z,0),y:vec(0,0,1),l})),crown=on.clone().multiply(place(0,1.62,-.2))
    a.add(sweep(bead(.36,0,.4,0,.03,n(5,3)).concat(bead(.4,0,.36,0,.03,n(5,3))),halo),brass,0xe0a852,crown)
    for(let k=0;k<12;k++){const t=k*tau/12;a.add(star8(k%3?.055:.1,.022,.03,4),brass,0xe8b35c,crown.clone().multiply(place(.45*sin(t),.45*cos(t),0,0,0,-t)))}
    const p=vec(0,1.13,.55).applyMatrix4(on);air.add(2,p.x,p.y,p.z,.9,.9,0x54e6dc,.3,rng());if(x>0)lamp('cool',p.x,p.y,p.z,1.1,4.5)
  }
  for(const [x,z,yaw] of [[-5.35,-26.15,.22],[5.35,-26.15,-.22],[-4.3,23.75,PI-.18],[4.3,23.75,PI+.18]])keeper(x,z,yaw)
  // Offering jars, thrown on a wheel. One has lost its neck.
  const jar=[[.0,0],[.13,0],[.14,.03],[.12,.06],...bead(.13,.07,.21,.62,.115,n(12,6)),[.12,.7],[.105,.78],...bead(.11,.79,.13,.86,.028,n(5,3)),[.09,.85],[.085,.7]]
  function urn(x,z,s,hue,broken){
    const at=place(x,9,z,rng()*6,0,0,s),turn=disk(n(30,14))
    a.add(sweep(broken?jar.slice(0,-n(9,7)):jar,turn),dressed,hue,at,{shine:.6,seed:rng()})
    for(const [r,y] of [[.205,.2],[.262,.42],...broken?[]:[[.115,.74]]])brassRing(at.clone().multiply(place(0,y,0)),r+.012,.016,.022,n(30,14))
    if(!broken)for(const e of [-1,1])a.add(sweep(bead(-.016,0,.016,0,.016,3).concat(bead(.016,0,-.016,0,.016,3)),Array.from({length:n(10,6)},(_,i)=>{const t=-.5+i/n(9,5)*3.4;return {o:vec(e*(.14+.13*sin(t)),.66+.13*cos(t),0),x:vec(0,0,1),y:vec(e*sin(t),cos(t),0),l:i*.05}}),.2),brass,bronze,at)
    block(x,z,.24*s)
  }
  both(s=>{
    urn(s*8.35,12.15,1.15,0x3b6f86);urn(s*7.75,12.05,.75,0x8a4a58);urn(s*8.4,23.9,1.05,0x7a5a86);urn(s*7.8,24.15,.7,0x3b6f86,s>0)
    urn(s*10.9,-26.35,1.35,0x3b6f86);urn(s*10.15,-26.55,.85,0x8a4a58,s<0);urn(s*10.95,-7.6,1.1,0x7a5a86);urn(s*2.28,10.25,.8,0x3b6f86)
  })
  // Candles stand in their own wax.
  function candles(x,z,count,spread=.3){
    for(let i=0;i<count;i++){
      const t=i*2.4+x,r=spread*Math.sqrt(i/count),h=.1+.26*rng(),w=.032+.02*rng(),px=x+r*cos(t),pz=z+r*sin(t)
      a.add(sweep([[w*2.1,0],[w*1.6,.012],[w*1.05,.03],[w,h*.6],[w*1.12,h-.012],[w*.9,h],[w*.45,h-.012],[0,h-.014]],disk(n(12,7))),dressed,0xe9d9b4,place(px,9,pz),{shine:.5,seed:rng()})
      fire(px,9+h-.03,pz,.2+.05*rng())
    }
    if(x>0)lamp('warm',x,9.45,z,.9,3.6)
  }
  both(s=>{candles(s*1.95,-19.1,n(6,3));candles(s*3.9,-25.7,n(9,4),.42);candles(s*6.35,-25.75,n(6,3));candles(s*5.2,23.55,n(6,3));candles(s*6.05,13.9,n(5,2),.2);candles(s*8.4,-16.1,n(6,3),.25)})
  // Coins and stones: what the tide brought in and could not take away.
  both(s=>{for(let i=0;i<n(150,45);i++){
    const r=.62*Math.sqrt(rng()),t=rng()*tau,h=.3*Math.max(0,1-r/.55)
    a.add(sweep([[0,.012],[.03,.012],[.034,.016],[.044,.016],[.046,.0],[.044,-.004]],disk(n(10,7))),brass,i%5?0xe0a852:0xd8cfb8,place(s*2.9+r*cos(t),9.012+h*rng(),-26.1+r*.6*sin(t),rng()*6,(rng()-.5)*(h>.05?1.1:.2),(rng()-.5)*(h>.05?1.1:.2)),{seed:rng()})
  }})
  for(const [x,z,count,q] of [[-8.3,16.2,7,.3],[8.5,20.1,6,.26],[-10.8,-17.2,8,.36],[10.7,-10.6,7,.32],[-2.2,-.9,4,.17],[2.25,4.4,5,.18]])for(let i=0;i<n(count,Math.ceil(count/2));i++){
    const t=i*2.4,r=q*1.6*Math.sqrt(i/count),w=q*(1-.09*i)*(.7+.5*rng())
    cut(w*1.35,w*.72,w,stones[i%4],place(x+r*cos(t),9+w*.3,z+r*sin(t),rng()*6,(rng()-.5)*.5,(rng()-.5)*.5),w*.13)
  }
  // Star lamps light the side aisles. Riders keep low there; in the naves they
  // may rise to the crown, so nothing hangs over those.
  for(const [x,z,y] of [[-8.1,18,14.42],[8.1,18,14.42],[-10.3,-13.5,14.42],[10.3,-13.5,14.42],[-10.3,-20.5,14.42],[10.3,-20.5,14.42]]){
    const roof=14.95,links=Math.floor((roof-y-.42)/n(.1,.2))
    for(let i=0;i<links;i++)a.add(sweep(bead(-.008,.0,.008,.0,.008,2).concat(bead(.008,0,-.008,0,.008,2)),Array.from({length:7},(_,k)=>{const t=k*tau/6;return {o:vec(.026*sin(t),n(.062,.115)*cos(t),0),x:vec(0,0,1),y:vec(sin(t),cos(t),0),l:k*.03}}),.2),brass,bronze,place(x,y+.46+i*n(.1,.2),z,i%2?PI/2:0))
    a.add(star8(.34,.1,.12,4),crystal,0xffe2a8,place(x,y,z),{shine:.95,seed:.5});a.add(star8(.34,.1,-.12,4),crystal,0xffe2a8,place(x,y,z),{shine:.95,seed:.5})
    a.add(star8(.34,.1,.12,4),crystal,0xffe2a8,place(x,y,z,PI/2),{shine:.95,seed:.5});a.add(star8(.34,.1,-.12,4),crystal,0xffe2a8,place(x,y,z,PI/2),{shine:.95,seed:.5})
    brassRing(place(x,y,z),.42,.022,.03,n(32,16));brassRing(place(x,y+.4,z),.06,.02,.04,n(12,8))
    for(let k=0;k<4;k++){const t=k*tau/4,l=vec(x+.42*sin(t),y+.02,z+.42*cos(t)),u=vec(x,y+.42,z);a.add(sweep([[-.007,-.007],[.007,-.007],[.007,.007],[-.007,.007],[-.007,-.007]],[{o:l,x:vec(cos(t),0,-sin(t)),y:vec(0,1,0),l:0},{o:u,x:vec(cos(t),0,-sin(t)),y:vec(0,1,0),l:.6}],.2),brass,bronze)
      a.add(shard(.17,.022,rng,false),crystal,gems[k],place(l.x,l.y-.02,l.z,0,PI),{shine:.9,seed:rng()})}
    air.add(2,x,y,z,1.9,1.9,0xffc46a,.3,rng());if(x>0)lamp('warm',x,y-.1,z,2.2,7)
  }

  const hall=a.finish(masonry(world,bake(lights,mobile),still),'Vault masonry')
  hall.frustumCulled=false;scene.add(hall,air.finish())
  // The stone has its own light. These reach the travellers, slimes and chest.
  for(const [hue,x,y,z,power,far] of [[0xffb070,-4.6,12.2,14.5,30,15],[0xffb070,0,12.6,1.5,20,14],[0xffb070,5.4,12.2,-14.5,38,17],...mobile?[]:[[0x7fe4ff,3.5,13.4,20.5,22,13],[0x62e6ee,0,12.6,-24.6,30,12]]]){
    const l=new T.PointLight(hue,power,far);l.position.set(x,y,z);scene.add(l)
  }
  portal(world,0,9,23.94,{wild:false,deep:false}).rotation.y=PI
  block(0,23.94,1.51)
}
