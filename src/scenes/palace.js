// The Dragon Palace of the East Sea, seen from outside: a jade bridge over the
// trench, a round platform, the pearl gate with its two dragons, and three halls
// on their own rock. palace-ground.js says where feet can go. Everything here is
// laid out from the palace's middle line, X = x - palace.x, with z as in the land.
import * as T from 'three'
import {random,smooth} from '../route.js'
import {noise} from '../scenery/horizon.js'
import {form,wet} from '../scenery/deep.js'
import {palace,bridgeAt,inCourt,ledge} from '../palace-ground.js'
import {gate,doorFrame,palaceDoor} from './palace-door.js'

const {sin,cos,PI,abs,min,max,sqrt,sign,hypot,round}=Math,tau=PI*2
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {low,high}=palace
export const RED=0xb52f24,DEEP=0x6e1c1a,CORAL=0xd2442f,TEAL=0x2f8f86,GOLD=0xe0a83c,PALE=0xd9d3bd

// A box with crisp edges. The bottom is left out unless asked for.
export function box(b,x,y,z,w,h,d,tone=1,{turn=0,under=false,uv=null}={}){
  const c=cos(turn),s=sin(turn),p=(u,v,q)=>[x+u*w/2*c+q*d/2*s,y+v*h/2,z-u*w/2*s+q*d/2*c]
  const face=(corners,l)=>{
    const k=corners.map(([u,v,q],i)=>b.add(...p(u,v,q),tone,...(uv?uv(i,l):[0,0])))
    b.idx.push(k[0],k[1],k[2],k[0],k[2],k[3])
  }
  face([[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],w);face([[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],w)
  face([[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],d);face([[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],d)
  face([[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],w)
  if(under)face([[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],w)
}
// Rings around an upright axis: rows of [height, radius, tone]. A repeated height or
// radius gives a crisp edge, because every band keeps its own points.
export function turned(b,x,y,z,rows,sides,fluted=0){
  for(let k=1;k<rows.length;k++)b.sheet(1,sides,(u,v)=>{
    const [h,q,tone=1]=rows[k-1+round(u)],a=-v*tau,r=q*(1+fluted*cos(a*6))
    return [x+cos(a)*r,y+h,z+sin(a)*r,tone]
  })
}
export const path=(n,at)=>Array.from({length:n+1},(_,i)=>at(i/n))
// A wave curl: a tube that winds in on itself, for ridge ends and corners.
export function curl(b,at,out,size,thick,n,sides,tone=GOLD,turns=1.15){
  b.tube(path(n,t=>{
    const a=-PI/2+t*turns*tau,q=size*(1-t*.72)
    return vec(at.x+out.x*(cos(a)*q),at.y+size+sin(a)*q,at.z+out.z*(cos(a)*q))
  }),t=>thick*(1-.62*t),sides,()=>tone)
}

// A roof of fish scales. The slopes hang in a curve and the corners sweep up.
// Half sizes: w,d at the eaves, iw,id where the slope ends. With `crest` the slope
// goes on to a ridge with a gable at each end. `turn` puts the ridge front to back.
function roof(k,o){
  const {tiles,wood,gold,stone,fine}=k,{x,z,y,w,d,iw,id,h,lift=1.3,crest=0,turn=false,wall=[iw,id],curls=true}=o
  const at=(u,v,q)=>turn?[x+q,y+v,z-u]:[x+u,y+v,z+q],V=(u,v,q)=>vec(...at(u,v,q))
  const rise=t=>h*(.5*t+.5*t*t)
  const slope=(front,side,u,t)=>{
    const E=front?w:d,I=front?iw:id,O=front?d:w,N=front?id:iw
    const bend=lift*abs(u)**5*(1-t)**1.7,along=u*(E+(I-E)*t)+sign(u)*bend*.4,out=O+(N-O)*t+bend*.4
    return [front?side*along:side*out,rise(t)+bend,front?side*out:-side*along,along]
  }
  const nx=fine?18:8,nt=fine?6:3
  for(const front of [true,false])for(const side of [1,-1]){
    const run=front?d-id:w-iw,length=hypot(run,h)
    if(run<.05)continue
    tiles.sheet(nx,nt,(u,t)=>{const p=slope(front,side,u*2-1,t);return [...at(p[0],p[1],p[2]),.86+.2*t,p[3],t*length]})
    // The edge of the tiles, then the dark boards and rafters beneath.
    gold.sheet(nx,1,(u,t)=>{const p=slope(front,side,u*2-1,0);return [...at(p[0],p[1]-.17*t,p[2]),GOLD]})
    wood.sheet(nx,1,(u,t)=>{const p=slope(front,side,u*2-1,.012);return [...at(p[0],p[1]-.17-.24*t,p[2]),RED]})
    wood.sheet(nx,3,(u,t)=>{
      // The boards follow the tiles inward and then meet the wall.
      const p=slope(front,side,u*2-1,.012+t*.5),q=t<1?[p[0],p[1]-.41,p[2]]:front?[wall[0]*(u*2-1)*side,.1,wall[1]*side]:[wall[0]*side,.1,-wall[1]*(u*2-1)*side]
      return [...at(...q),t<.5?RED:DEEP,p[3],-100]
    })
  }
  const sides=fine?7:5,hips=[[1,1],[1,-1],[-1,1],[-1,-1]]
  for(const [sx,sz] of hips){
    const p=t=>{const q=slope(true,1,1,t);return V(sx*q[0],q[1]+.12,sz*q[2])}
    stone.tube(path(fine?8:5,t=>p(1-t)),t=>.17+.05*t,sides,()=>1)
    if(!curls)continue
    // The corner sweeps on past the eaves and ends in a gold wave.
    const e=p(0),n=p(.08),go=e.clone().sub(n).setY(0).normalize(),s=.55+.35*lift
    gold.tube(path(fine?6:3,t=>vec(e.x+go.x*s*t,e.y+s*.9*t*t,e.z+go.z*s*t)),t=>.24-.12*t,sides,()=>GOLD)
    if(fine)curl(gold,vec(e.x+go.x*s*.55,e.y+s*.22,e.z+go.z*s*.55),go.clone().negate(),.17+.06*lift,.1,9,5)
  }
  if(!crest)return
  const L=iw+.35,upper=t=>h+crest*(.82*t+.18*t*t),length=hypot(id,crest)
  for(const side of [1,-1])tiles.sheet(fine?6:3,fine?5:3,(u,t)=>[...at((u*2-1)*L*side,upper(t),side*id*(1-t)),.95+.12*t,(u*2-1)*L,t*length+hypot(d-id,h)])
  for(const end of [1,-1]){
    // The gable: red boards, a gold rim along the slope and a medallion.
    wood.sheet(fine?10:6,1,(u,t)=>{const v=u*2-1,top=upper(1-abs(v));return [...at(end*(iw-.12),h-.1+(top-h)*t,v*id),t>.5?RED:DEEP]})
    for(const side of [1,-1])gold.tube(path(fine?6:3,t=>V(end*L,upper(t)-.05,side*id*(1-t))),()=>.15,sides,()=>GOLD)
    if(fine)turnedAcross(gold,V(end*(iw+.02),h+crest*.36,0),V(end*(iw+.2),h+crest*.36,0),crest*.17)
    const tip=V(end*L*.93,upper(1)+.1,0),into=V(0,0,0).sub(V(end,0,0)).setY(0).normalize(),size=.3+.085*crest+.02*iw
    curl(gold,tip,into.clone().negate(),size,size*.42,fine?16:9,fine?8:5,GOLD,1.3)
    if(fine)curl(gold,V(end*L*.8,upper(1)+.16,0),into,size*.42,size*.2,9,5)
  }
  gold.tube(path(fine?10:4,t=>V((t*2-1)*L,upper(1)+.14+.22*(t*2-1)**2,0)),()=>.27,sides,()=>GOLD)
  // A pearl rests in a gold flame at the middle of the ridge.
  if(!fine&&w<5)return
  const mid=V(0,upper(1)+.75,0),q=.24+.012*iw
  k.pearl(mid.x,mid.y,mid.z,q)
  for(const s of [1,-1])gold.tube(path(fine?8:4,t=>V(s*q*2.1*cos(t*2-.5)*(1-.25*t),upper(1)+.62+q*2.1*sin(t*2-.5),0)),t=>.11*(1-.7*t),5,()=>GOLD)
}
// A flat round plate facing along the line a to b.
export function turnedAcross(b,a,c,r){b.tube([a,a.clone().lerp(c,.5),c],t=>t<.6?r:r*.8,14,()=>GOLD)}

// Columns, beams, brackets and walls with lit windows under one roof.
function hall(k,{x,z,y,cw,cd,h,nx,nz,bw=0,bd=0,front=1,doors=2.2,spiral=0,over=k.top-y,open=null}){
  const {wood,gold,stone,fine}=k,sides=fine?14:8,r=.36
  const spots=[]
  for(let i=0;i<nx;i++)for(const s of [1,-1])spots.push([-cw+2*cw*i/(nx-1),s*cd])
  for(let i=1;i<nz-1;i++)for(const s of [1,-1])spots.push([s*cw,-cd+2*cd*i/(nz-1)])
  for(const [u,v] of spots){
    // Nothing stands in front of an open gate.
    if(open&&v*front>0&&abs(u)<open.bay)continue
    turned(stone,x+u,y,z+v,[[0,r*1.75,.8],[.22,r*1.75,.95],[.22,r*1.45],[.5,r*1.25,.9]],sides)
    turned(wood,x+u,y,z+v,[[.45,r*1.02,CORAL],[h*.5,r*.96,CORAL],[h,r*.88,RED]],sides)
    turned(gold,x+u,y,z+v,[[.48,r*1.14,GOLD],[.66,r*1.1,GOLD]],sides)
    turned(gold,x+u,y,z+v,[[h-.75,r*1.08,GOLD],[h-.6,r*1.08,GOLD]],sides)
    if(spiral&&v*front>0&&abs(u)<=spiral)for(const s of [0,PI])
      wood.tube(path(fine?34:14,t=>vec(x+u+cos(t*tau*1.9+s)*r*1.12,y+.6+t*(h-1.5),z+v+sin(t*tau*1.9+s)*r*1.12)),t=>.15*(1-.45*t),5,()=>0xe8604a)
    k.solid(x+u,z+v,r*.9,Infinity,h+9)
    // Brackets carry the eaves.
    if(fine)for(let j=0;j<3;j++)box(wood,x+u,y+h+.12+j*.24,z+v,.5+.42*j,.17,.5+.42*j,j%2?TEAL:RED,{under:true})
  }
  const beam=(cx,cz,l,turn)=>{
    box(wood,cx,y+h-.22,cz,l,.44,.34,RED,{turn,under:true});box(wood,cx,y+h-.78,cz,l,.46,.16,TEAL,{turn,under:true})
    box(gold,cx,y+h-1.06,cz,l,.09,.2,GOLD,{turn,under:true});box(gold,cx,y+h-.49,cz,l,.07,.37,GOLD,{turn,under:true})
  }
  for(const s of [1,-1]){beam(x,z+s*cd,cw*2,0);beam(x+s*cw,z,cd*2,PI/2)}
  box(wood,x,y+h+.42,z,cw*2-.2,.84,cd*2-.2,DEEP)
  if(!bw)return
  if(open){
    const {half:a,top:t,deep:d}=open
    box(wood,x,y+h/2,z-front*d/2,bw*2,h,bd*2-d,DEEP);box(wood,x,y+(h+t)/2,z+front*(bd-d/2),a*2,h-t,d,DEEP,{under:true})
    for(const s of [1,-1])box(wood,x+s*(a+bw)/2,y+h/2,z+front*(bd-d/2),bw-a,h,d,DEEP)
  }else box(wood,x,y+h/2,z,bw*2,h,bd*2,DEEP)
  // Bays of lattice, warm from inside, between red posts.
  const bays=(l,cx,cz,turn,out)=>{
    const n=max(2,round(l/2.3)),step=l/n,ax=cos(turn),az=-sin(turn)
    const gap=t=>open&&out[1]===front&&abs(cx+ax*t-x)<open.bay-.1
    for(let i=0;i<=n;i++){const t=-l/2+i*step;if(!gap(t))box(wood,cx+ax*t+out[0]*.08,y+h/2,cz+az*t+out[1]*.08,.26,h,.26,RED,{turn})}
    for(let i=0;i<n;i++){
      const t=-l/2+(i+.5)*step;if(gap(t))continue
      const door=out[1]===front&&abs(cx+ax*t-x)<doors
      const lowest=door?.15:1.15,tall=h-1.35-lowest,px=cx+ax*t+out[0]*.07,pz=cz+az*t+out[1]*.07,wide=step-.34
      box(wood,px,y+lowest+tall/2,pz,wide,tall,.1,door?0xc9762d:0xffffff,{turn,uv:(j,span)=>[(j===0||j===3?0:1)*(span>.2?wide:.1),100+(j>1?tall:0)]})
      if(!door)box(wood,px,y+.62,pz,wide,.86,.12,TEAL,{turn})
      else if(fine)for(const s of [-1,1])turnedAcross(gold,vec(px+s*.22,y+1.65,pz),vec(px+s*.22+out[0]*.16,y+1.65,pz+out[1]*.16),.13)
    }
  }
  bays(bw*2,x,z+bd,0,[0,1]);bays(bw*2,x,z-bd,0,[0,-1]);bays(bd*2,x+bw,z,PI/2,[1,0]);bays(bd*2,x-bw,z,PI/2,[-1,0])
  if(y-k.ground(x,z)>1.2)return
  // Round solids in a row fill the room.
  const q=bd,n=Math.ceil((bw-q)/q)+1
  for(let i=0;i<n;i++)k.solid(x-(bw-q)+(n>1?2*(bw-q)*i/(n-1):bw-q),z,q,Infinity,over)
  for(const sx of [1,-1])for(const sz of [1,-1])k.solid(x+sx*(bw-1.2),z+sz*(bd-1.2),.9,Infinity,over)
  // Small ones close the walls between them, so neither feet nor camera slip in.
  for(const [l,m,across] of [[bw,bd,false],[bd,bw,true]]){
    const n=Math.ceil(l*2/.75)
    for(let i=0;i<=n;i++)for(const s of [1,-1]){const a=-l+l*2*i/n,b=s*(m-.05);k.solid(x+(across?b:a),z+(across?a:b),.45,Infinity,over)}
  }
}

// A front of dressed stone with a round arch through it.
function arch(k,x,y,z,W,H,a,s,depth){
  const {stone,gold,fine}=k,n=fine?20:10
  const inner=t=>{
    const arc=PI*a,l=2*s+arc,q=t*l
    if(q<s)return [-a,q];if(q>l-s)return [a,l-q]
    const g=PI-(q-s)/a;return [cos(g)*a,s+sin(g)*a]
  }
  const outer=t=>{
    const [u,v]=inner(t)
    if(v<s*.98)return [sign(u)*W,v]
    const g=Math.atan2(v-s,u),m=min(W/max(.001,abs(cos(g))),(H-s)/max(.001,sin(g)))
    return [cos(g)*m,s+sin(g)*m]
  }
  for(const f of [1,-1])stone.sheet(n,1,(t,q)=>{const p=q?outer(t):inner(t);return [x+p[0],y+p[1],z+f*depth/2,.92+.08*q]})
  // The corners the fan of the arch cuts off.
  for(const f of [1,-1])for(const e of [1,-1]){const c=[[W*.72,H],[W,H],[W,H*.74]].map(([u,v])=>stone.add(x+e*u,y+v,z+f*(depth/2-.02),1));stone.idx.push(...c)}
  stone.sheet(n,1,(t,q)=>{const p=inner(t);return [x+p[0],y+p[1],z+(q-.5)*depth,.72]})
  for(const e of [1,-1])stone.sheet(1,1,(t,q)=>[x+e*W,y+t*H,z+(q-.5)*depth,.86])
  for(const f of [1,-1])gold.tube(path(fine?26:12,t=>{const p=inner(t),g=1+.1/a;return vec(x+p[0]*g,y+p[1]+(p[1]>s?.1:0),z+f*(depth/2+.03))}),()=>.1,fine?6:4,()=>GOLD,undefined,false)
}

// A stone dragon wound around a pillar, looking out over whoever comes.
function dragon(k,x,y,z,side){
  const {stone,gold,fine}=k,n=fine?72:30,sides=fine?10:6,climb=5.3
  const at=t=>{
    const a=side*(t*tau*2.15)+PI/2-side*tau*2.15,wide=.72+.12*sin(t*PI)
    const free=smooth(.9,1,t)
    return vec(x+cos(a)*wide*(1+free*.35),y+.75+climb*t**.92+.35*free,z+sin(a)*wide*(1+free*.9))
  }
  const line=path(n,at),fat=t=>.08+.34*smooth(0,.35,t)-.08*smooth(.75,1,t)
  stone.tube(line,fat,sides,(t,a)=>.96-.16*(.5-.5*cos(a))+(round(t*n)%2?.09:-.09))
  // A crest of fins runs down the back.
  for(let i=4;i<n-2;i++){
    const p=line[i],q=line[i+1],out=vec(p.x-x,.75,p.z-z).normalize(),t=i/n,r=fat(t)
    const a=p.clone().addScaledVector(out,r*.8),c=q.clone().addScaledVector(out,r*.8),tip=q.clone().addScaledVector(out,r*1.55)
    gold.idx.push(gold.add(a.x,a.y,a.z,0xb07a24),gold.add(c.x,c.y,c.z,0xb07a24),gold.add(tip.x,tip.y+.06,tip.z,GOLD))
  }
  const neck=line[n],go=vec(-side*.32,-.1,1).normalize(),across=vec(go.z,0,-go.x).normalize(),up=across.clone().cross(go).negate()
  if(up.y<0)up.negate()
  const put=(f,u,s)=>neck.clone().addScaledVector(go,f).addScaledVector(up,u).addScaledVector(across,s)
  const S=1.55,W=vec(),MANE=0x5fa79c
  const part=(b,points,rad,tone=1,m=sides)=>b.tube(points.map(([f,u,s])=>put(f*S,u*S,s*S)),t=>rad[min(rad.length-1,round(t*(points.length-1)))]*S,m,()=>tone)
  // A rounded lump of the head: its middle and half sizes along, up and across.
  const lump=(b,f,u,s,l,h,w,tone,tilt=0)=>b.sheet(fine?7:4,fine?12:7,(p,q)=>{
    const a=p*PI,c=q*tau,F=-cos(a)*l,U=sin(a)*cos(c)*h
    W.copy(put((f+F*cos(tilt)-U*sin(tilt))*S,(u+F*sin(tilt)+U*cos(tilt))*S,(s+sin(a)*sin(c)*w)*S));return [W.x,W.y,W.z,tone]
  })
  lump(stone,.12,.1,0,.42,.31,.31,.96);lump(stone,.58,.1,0,.46,.17,.2,1,-.08);lump(stone,.96,.14,0,.15,.13,.2,1.08)
  lump(stone,.5,-.07,0,.42,.11,.15,0x7d2a26,-.18);lump(stone,.46,-.24,0,.46,.085,.16,.9,-.3)
  part(stone,[[-.1,-.2,0],[0,-.45,0],[-.14,-.72,0]],[.11,.09,.01],MANE,5)
  for(const s of [-1,1]){
    // Antlers, brows, whiskers and claws of light are gold. The mane is green jade.
    part(gold,[[.05,.34,s*.14],[-.18,.6,s*.22],[-.5,.78,s*.3],[-.72,1.06,s*.34]],[.075,.065,.05,.015],GOLD,6)
    part(gold,[[-.3,.68,s*.25],[-.3,.9,s*.34],[-.2,1.06,s*.38]],[.05,.038,.012],GOLD,5)
    lump(gold,.32,.31,s*.17,.2,.055,.09,GOLD,-.25)
    k.gem(...put(.4*S,.2*S,s*.235*S).toArray(),.062*S)
    part(gold,[[.98,.1,s*.16],[1.16,-.02,s*.36],[1.02,-.3,s*.52],[.76,-.52,s*.56]],[.034,.03,.022,.008],GOLD,4)
    lump(stone,1.04,.2,s*.1,.07,.05,.06,.9)
    if(fine)for(const [f,u] of [[.92,.0],[.7,-.02],[.5,-.02]]){const p=put(f*S,u*S,s*.13*S),q=put((f+.02)*S,(u-.13)*S,s*.12*S);stone.tube([p,q],t=>.045*(1-.9*t),4,()=>1.25)}
    for(let i=0;i<(fine?7:4);i++){
      const a=-1.15+i*(fine?.4:.75);part(stone,[[-.02,.08+.2*sin(a),s*.24],[-.36,.16+.42*sin(a),s*(.42-.02*i)],[-.7-.05*(i%2),.3+.56*sin(a),s*(.46-.03*i)]],[.1,.085,.008],MANE,5)
    }
  }
  turned(stone,x,y,z,[[0,1.05,.8],[.35,1.05,.95],[.35,.9],[.62,.72,.9]],fine?16:9)
  turned(stone,x,y,z,[[.6,.46,.8],[7.3,.42,.9]],fine?14:8)
  turned(gold,x,y,z,[[.6,.56,GOLD],[.78,.52,GOLD]],fine?14:8);turned(gold,x,y,z,[[6.95,.52,GOLD],[7.3,.6,GOLD]],fine?14:8)
}

// An open shell with fluted valves. The pearl rests on the lower one.
export function clam(k,x,y,z,size,turn,open=1.15){
  const {shell,fine}=k,n=fine?26:12,m=fine?7:4,c=cos(turn),s=sin(turn)
  for(const upper of [0,1])for(const inside of [0,1])shell.sheet(m,n,(u,v)=>{
    const a=(v-.5)*2.5,rib=cos(v*tau*6.5),q=u*(1+.055*rib*u)*(1-.1*abs(v-.5)**2),bowl=.34*sin(min(1,u*1.05)*PI*.86)*(1-.5*(2*v-1)**2)+.03*rib*u+(inside?.045:0)
    let fx=sin(a)*q,fz=cos(a)*q,fy=-bowl
    if(upper){const e=open+.15,h=bowl;fy=fz*sin(e)+h*cos(e)*.9;fz=fz*cos(e)-h*sin(e)*.9}
    const tone=inside?[0xf1dde0,0xd7e4ea,0xf6ead8][round(u*2)]:[0x9c86a4,0xd7b9c0,0xf0dcd2][round(u*2)]
    return [x+(fx*c+fz*s)*size,y+(.3+fy)*size,z+(-fx*s+fz*c)*size,tone]
  })
  k.pearl(x+s*.5*size,y+.24*size,z+c*.5*size,.17*size)
}

// The outline of the rock in one direction from its own centre.
const court={z:-116.4,reach(a,grow){
  let lo=5,hi=60
  for(let i=0;i<22;i++){const q=(lo+hi)/2,X=cos(a)*q,z=court.z+sin(a)*q;if(inCourt(X,z,grow)&&z>-135.2-grow)lo=q;else hi=q}
  return lo
}}

function build(world){
  const {mobile}=world,fine=!mobile,r=random(8112)
  const k={fine,top:high+25.3,stone:form(),wood:form(),gold:form(),tiles:form(),shell:form(),pearls:[],lamps:[],
    ground:(X,z)=>world.ground(palace.x+X,z),solid:(X,z,q,h,over)=>world.block(palace.x+X,z,q,h,over),pearl(x,y,z,q){k.pearls.push([x,y,z,q,1])},gem(x,y,z,q){k.pearls.push([x,y,z,q,0])}}
  const {stone,wood,gold}=k,lamp=(x,y,z,s=1)=>k.lamps.push([x,y,z,s])
  // Railings: posts with a round cap, a hand rail and a pierced panel.
  const gap=fine?2:4
  const rail=(points,post=gap)=>{
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],l=hypot(b.x-a.x,b.z-a.z),n=max(1,round(l/post)),turn=Math.atan2(-(b.z-a.z),b.x-a.x)
      for(let j=0;j<=n;j++){
        if(j===n&&i<points.length-1)continue
        const p=a.clone().lerp(b,j/n)
        box(stone,p.x,p.y+.55,p.z,.3,1.1,.3,.98,{turn})
        turned(stone,p.x,p.y+1.1,p.z,fine?[[0,.1,.8],[.08,.17],[.22,.19,1.1],[.38,.1,1.15],[.44,0,1.15]]:[[0,.12,.85],[.2,.2,1.1],[.43,0,1.15]],fine?7:5)
      }
      // Railings are solid. They also keep her clear of the wall beneath.
      for(let j=0,m=max(1,Math.ceil(l/.7));j<=m;j++)k.solid(a.x+(b.x-a.x)*j/m,a.z+(b.z-a.z)*j/m,.28,1.2)
      for(let j=0;j<n;j++){
        // Panels follow the slope.
        const p=a.clone().lerp(b,j/n),q=a.clone().lerp(b,(j+1)/n),nx=-(q.z-p.z)/l*n*.07,nz=(q.x-p.x)/l*n*.07
        for(const [y0,y1,w,tone] of [[.84,.98,1.4,1.05],[.08,.6,.8,.88]]){
          const c=[p,q].map(e=>[[-w,y0],[-w,y1],[w,y1],[w,y0]].map(([s,y])=>[e.x+nx*s,e.y+y,e.z+nz*s]))
          for(let m=0;m<3;m++){const v=[c[0][m],c[1][m],c[1][m+1],c[0][m+1]].map(e=>stone.add(...e,tone));stone.idx.push(v[0],v[1],v[2],v[0],v[2],v[3])}
        }
      }
    }
  }
  const P=(x,y,z)=>vec(x,y,z)

  // The bridge: a long arched deck on tall piers.
  const br=palace.bridge,wide=br.half,N=fine?40:18,z0=br.from+.6,z1=br.to-1.4,spanOf=z=>z0+(z1-z0)*z
  const piers=[-55.4,-63.2,-71]
  stone.sheet(N,2,(u,v)=>{const z=spanOf(u);return [(v*2-1)*wide,bridgeAt(z)+.01,z,1]})
  const belly=z=>{
    const e=[-46.4,...piers,-79],i=max(0,e.findIndex((q,j)=>j<e.length-1&&z<=q&&z>=e[j+1])),half=(e[i]-e[i+1])/2-.7,c=(e[i]+e[i+1])/2
    return bridgeAt(z)-.75-3.3*(1-sqrt(max(0,1-min(1,abs(z-c)/half)**2)))
  }
  for(const s of [1,-1]){
    stone.sheet(N*2,1,(u,v)=>{const z=spanOf(u);return [s*wide,v?bridgeAt(z)-.34:belly(z),z,v?.86:.62]})
    stone.sheet(N,2,(u,v)=>{const z=spanOf(u);return [s*(wide+(v<1?.16:0)),bridgeAt(z)+(v<.4?-.36:.01),z,1.05]})
    rail(path(fine?8:5,t=>{const z=br.from-.4+(br.to+.5-br.from)*t;return P(s*(wide-.18),bridgeAt(z),z)}))
  }
  stone.sheet(N*2,1,(u,v)=>{const z=spanOf(u);return [(v*2-1)*wide,belly(z),z,.5]})
  for(const z of piers){
    const top=bridgeAt(z)-3.6
    box(stone,0,top-.15,z,wide*2+.7,.5,2,.95,{under:true})
    stone.sheet(8,4,(u,v)=>{const c=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]][round(v*4)],g=1+.25*u;return [c[0]*wide*g,top-.3-u*44,z+c[1]*.75*g,.8-.45*u]})
  }

  // Terraces: paved tops, moulded walls, then living rock down into the dark.
  const around=fine?112:48,O=palace.round
  const terrace=(cx,cz,y,outline,drop,n=around)=>{
    const c=stone.add(cx,y,cz,1);let last
    for(let i=0;i<=n;i++){const a=-i/n*tau,q=outline(a),v=stone.add(cx+cos(a)*q,y,cz+sin(a)*q,1);if(i)stone.idx.push(c,last,v);last=v}
    const rows=[[0,0,1.05],[-.22,.0,1.05],[-.22,-.16,.8],[-.5,-.2,.85],[-.5,-.05,.95],[-.68,-.05,.95],[-.68,-.2,.8],[-drop+.35,-.2,.72],[-drop+.35,.1,.8],[-drop-.3,.14,.6]]
    stone.sheet(rows.length-1,n,(u,v)=>{const [h,g,t]=rows[round(u*(rows.length-1))],a=-v*tau,q=outline(a)+g;return [cx+cos(a)*q,y+h,cz+sin(a)*q,t]})
  }
  terrace(0,O.z,low,()=>O.r+palace.lip,1.5,fine?64:32)
  terrace(0,court.z,low,a=>court.reach(a,palace.lip),1.5)
  box(stone,0,low-.76,-95.6,24.2,1.5,5.4,1)
  // The floor for a fight: rings of inlay around a gold wave wheel are drawn by the stone itself.
  const U=palace.upper,back=palace.back,deep=U.from+.7-back
  box(stone,0,(low+high)/2-.02,(U.from+.7+back)/2,U.half*2+1.4,high-low+.04,deep,1)
  for(const [y,g] of [[high-.12,.16],[low+.3,.22],[low+2.6,.1]])box(stone,0,y,(U.from+.7+back)/2,U.half*2+1.4+g*2,.26,deep+g*2,1.06,{under:true})

  // Stairs with a carved spirit way up the middle.
  const st=palace.stairs,steps=fine?20:12,run=(st.from-st.to)/steps
  for(let i=0;i<steps;i++){
    const h=(high-low)*(i+1)/steps-.06
    for(const s of [1,-1])box(stone,s*4.1,low+h/2,st.from-(i+.5)*run,5.4,h,run,.9+.12*(i%2))
  }
  stone.sheet(10,3,(u,v)=>{const x=(v*2-1)*1.42;return [x,low+(high-low)*u+.08+(abs(v*2-1)>.9?0:.05),st.from-(st.from-st.to)*u,1.08]})
  for(const s of [1,-1]){
    gold.tube([P(s*1.45,low+.12,st.from),P(s*1.45,high+.12,st.to)],()=>.09,5,()=>GOLD)
    stone.sheet(1,3,(u,v)=>{const z=st.from+.3-(st.from-st.to+.3)*u,y=low+(high-low)*u;return [s*(7.15+[-.32,-.32,.32,.32][round(v*3)]),[low,y+.12,y+.12,low][round(v*3)],z,.92]})
    rail([P(s*7.15,low+.1,st.from),P(s*7.15,high+.1,st.to)])
    box(stone,s*7.15,low+.34,st.from+.2,.8,.68,.8,.98);turned(stone,s*7.15,low+.68,st.from+.2,[[0,.24,.85],[.12,.36],[.36,.4,1.1],[.6,.24,1.15],[.7,0,1.15]],fine?12:7)
  }

  // Railings around every edge, open where people walk through.
  for(const s of [1,-1]){
    const from=Math.acos(min(1,(wide-.1)/(O.r+.5))),to=-.62
    rail(path(fine?9:6,t=>{const a=from+(to-from)*t;return P(s*cos(a)*(O.r+.5),low,O.z+sin(a)*(O.r+.5))}),fine?1.6:2.8)
    const edge=palace.court.half+.42,c=palace.court.corner
    rail([P(s*8.75,low,-93.15),P(s*11.85,low,-93.15),P(s*11.85,low,-96.9),P(s*(edge-c),low,-96.9)])
    rail(path(fine?5:3,t=>P(s*(edge-c+sin(t*PI/2)*c),low,-96.9-c+cos(t*PI/2)*c)))
    rail([P(s*edge,low,-96.9-c),P(s*edge,low,-135.5)])
    rail([P(s*edge,low,-135.5),P(s*(U.half+1),low,-135.5)])
    rail([P(s*7.5,high,U.from+.45),P(s*(U.half+.4),high,U.from+.45)])
    rail([P(s*(U.half+.4),high,U.from+.45),P(s*(U.half+.4),high,-135.5)])
  }
  rail([P(-U.half-.4,high,-135.5),P(U.half+.4,high,-135.5)])

  // The pearl gate.
  const G=palace.gate
  arch(k,0,low,G,3.9,11.5,2.5,4.4,1.7)
  for(const s of [1,-1]){
    box(stone,s*5.3,low+4.1,G,2.8,8.2,1.2,.95)
    box(wood,s*5.3,low+4.2,G,2.05,6.9,1.32,DEEP);box(wood,s*5.3,low+7.6,G,2.05,.55,1.36,TEAL,{under:true})
    for(const [y,h] of [[.72,.13],[7.24,.12],[7.9,.12]])box(gold,s*5.3,low+y,G,2.2,h,1.42,GOLD,{under:true})
    for(const e of [-1.05,1.05])box(gold,s*5.3+e,low+4.3,G,.11,7.2,1.42,GOLD)
    arch(k,s*8.95,low,G,2.25,5.9,1.38,2.7,1.3)
    dragon(k,s*5.3,low,G+1.75,s)
    // Tall columns beside the great arch, inlaid with teal.
    for(const f of [1,-1]){
      turned(stone,s*3.45,low,G+f*.95,[[0,.78,.8],[.5,.78],[.5,.62,.9],[.85,.52]],fine?14:8)
      turned(stone,s*3.45,low,G+f*.95,[[.8,.48,.95],[10.2,.43,1.05],[10.5,.62],[10.9,.66],[10.9,.4]],fine?14:8)
      turned(gold,s*3.45,low,G+f*.95,[[.85,.58,GOLD],[1.05,.54,GOLD]],fine?14:8);turned(gold,s*3.45,low,G+f*.95,[[9.8,.52,GOLD],[10.1,.56,GOLD]],fine?14:8)
    }
    for(const [X,Z,q,over] of [[3.3,G,.75,16],[4.7,G,.75,16],[6,G,.75,11],[5.3,G+1.75,.95,11],[7.2,G,.4,11],[10.75,G,.4,9]])k.solid(s*X,Z,q,Infinity,over)
    roof(k,{x:s*5.5,z:G,y:low+8.3,w:2.5,d:1.75,iw:1.5,id:.75,h:.75,crest:.95,lift:.55})
    roof(k,{x:s*9.05,z:G,y:low+5.95,w:3,d:1.75,iw:1.9,id:.75,h:.75,crest:.9,lift:.7})
  }
  for(const f of [1,-1]){
    // Red panels carry the great pearl in its gold frame.
    for(const s of [1,-1])wood.sheet(fine?8:4,1,(u,v)=>{const a=PI/2-s*(u*1.28),q=2.85;return [v?cos(a)*q:s*u*2.85,v?low+4.4+sin(a)*q:low+10.9,G+f*.9,v?DEEP:RED]})
    gold.tube(path(fine?28:14,t=>P(cos(t*tau)*1.3,low+9.1+sin(t*tau)*1.3,G+f*.98)),t=>.2+.07*cos(t*tau*8),fine?7:5,()=>GOLD,undefined,false)
    for(const s of [1,-1])for(const v of [1,-1])if(fine)curl(gold,P(s*1.35,low+9.1+v*.75-.3,G+f*1),vec(s,0,0),.34,.12,11,5)
    gold.tube([P(0,low+7.6,G+f*1),P(0,low+7.15,G+f*1.05),P(0,low+6.7,G+f*1)],t=>.42-.36*t,7,()=>GOLD)
  }
  k.pearl(0,low+9.1,G,1.18)
  roof(k,{x:0,z:G,y:low+11.6,w:5.4,d:2.7,iw:3.1,id:1.25,h:1.15,crest:1.5,lift:1.15})
  box(wood,0,low+11.35,G,7.8,.5,2.1,RED,{under:true})

  // The two halls at the sides, each on its own low terrace.
  const w=palace.wing,wz=(w.from+w.to)/2,wd=(w.from-w.to)/2
  for(const s of [1,-1]){
    box(stone,s*w.x,low+w.up/2,wz,w.half*2+.9,w.up,wd*2+.9,1);box(stone,s*w.x,low+w.up-.1,wz,w.half*2+1.2,.2,wd*2+1.2,1.06,{under:true})
    for(let i=0;i<4;i++)box(stone,s*(w.x-w.half-1.78+i*.48),low+(i+1)*.125-.02,wz,.52,(i+1)*.25-.04,5.6,.94+.1*(i%2))
    const e=w.half+.2,f=wd+.2,y=low+w.up
    for(const v of [1,-1])rail([P(s*(w.x-e),y,wz+v*f),P(s*(w.x+e),y,wz+v*f)])
    rail([P(s*(w.x+e),y,wz+f),P(s*(w.x+e),y,wz-f)])
    for(const v of [1,-1])rail([P(s*(w.x-e),y,wz+v*2.95),P(s*(w.x-e),y,wz+v*f)])
  }
  const y1=low+w.up
  hall(k,{x:-w.x,z:wz,y:y1,cw:5.6,cd:4.4,h:4,nx:4,nz:3,bw:3.9,bd:3,doors:1,over:14.8})
  roof(k,{x:-w.x,z:wz,y:y1+4.6,w:8.2,d:6.9,iw:3.9,id:3,h:2.3,lift:1.5,wall:[5,3.9]})
  hall(k,{x:-w.x,z:wz,y:y1+6.7,cw:3.7,cd:2.8,h:1.9,nx:4,nz:3,bw:3.2,bd:2.3,doors:0})
  roof(k,{x:-w.x,z:wz,y:y1+9.1,w:6.1,d:5.1,iw:2.9,id:2,h:1.7,crest:2.3,lift:1.3,wall:[3.6,2.7]})
  hall(k,{x:w.x,z:wz,y:y1,cw:5.6,cd:4.4,h:4.6,nx:4,nz:3,bw:3.6,bd:2.7,doors:1.2,spiral:9,over:12.3})
  roof(k,{x:w.x,z:wz,y:y1+5.2,w:8.3,d:7,iw:5.2,id:3.2,h:2,crest:3.3,lift:1.6,wall:[5,3.9]})

  // The great hall: three roofs, with a porch in front.
  const hz=-128.4
  box(stone,0,high+.2,hz,33.6,.4,13.4,1.04);box(stone,0,high+.19,-121.2,palace.porch.half*2,.4,2,1.04)
  box(stone,0,high+.1,(-121.45+palace.hall.back)/2,34.1,.2,-121.45-palace.hall.back,.96);box(stone,0,high+.09,-120.6,palace.porch.half*2+.5,.2,1.3,.96)
  hall(k,{x:0,z:hz,y:high+.38,cw:15.8,cd:5.8,h:6.1,nx:fine?8:6,nz:3,bw:13.2,bd:4.2,open:gate})
  doorFrame(k,box,curl)
  roof(k,{x:0,z:hz,y:high+7.2,w:20.2,d:9.1,iw:12.6,id:4.3,h:3.1,lift:2.6,wall:[14.8,5]})
  hall(k,{x:0,z:hz,y:high+10,cw:12.3,cd:4.1,h:2.1,nx:fine?8:6,nz:3,bw:11.6,bd:3.4,doors:0})
  roof(k,{x:0,z:hz,y:high+12.6,w:16.2,d:7.5,iw:9.8,id:3.4,h:2.2,lift:2,wall:[11.6,3.7]})
  hall(k,{x:0,z:hz,y:high+14.6,cw:9.5,cd:3.2,h:2.3,nx:6,nz:3,bw:8.8,bd:2.6,doors:0})
  roof(k,{x:0,z:hz,y:high+17.4,w:13.4,d:6.6,iw:7.6,id:3,h:2.5,crest:4.1,lift:2.1,wall:[9,2.9]})
  // The porch turns its gable to the stairs, with a pearl in it.
  for(const s of [1,-1]){
    turned(stone,s*5.65,high+.38,-121.1,[[0,.8,.8],[.3,.8],[.3,.65],[.6,.55,.9]],fine?14:8)
    turned(wood,s*5.65,high+.38,-121.1,[[.5,.45,CORAL],[6.6,.4,RED]],fine?14:8)
    for(const q of [0,PI])wood.tube(path(fine?26:14,t=>vec(s*5.65+cos(t*tau*2.2+q)*.5,high+1+t*5.2,-121.1+sin(t*tau*2.2+q)*.5)),t=>.19*(1-.4*t),5,()=>0xe8604a)
    k.solid(s*5.65,-121.1,.5,Infinity,14)
  }
  box(wood,0,high+6.9,-121.1,12.2,.5,.5,RED,{under:true});box(gold,0,high+6.55,-121.1,12.2,.12,.56,GOLD,{under:true})
  roof(k,{x:0,z:-121.9,y:high+7.3,w:3.1,d:6.4,iw:2.5,id:3.1,h:1.3,crest:2.5,lift:1.2,turn:true,wall:[2.4,4.4]})
  k.pearl(0,high+9.55,-119.25,.62)
  gold.tube(path(fine?22:12,t=>P(cos(t*tau)*.75,high+9.55+sin(t*tau)*.75,-119.2)),()=>.15,fine?6:4,()=>GOLD,undefined,false)

  // Lanterns: along the bridge, under the eaves and on strings above the platform.
  const string=(a,b,sag,n)=>{
    const p=t=>a.clone().lerp(b,t).add(P(0,-sag*4*t*(1-t),0))
    gold.tube(path(fine?16:8,p),()=>.022,3,()=>0x7d5a2c,undefined,false)
    for(let i=0;i<n;i++){const q=p((i+.5)/n);lamp(q.x,q.y-.06,q.z,i%2?.62:.9)}
  }
  const mast=(x,y,z,h)=>{turned(stone,x,y,z,[[0,.34,.85],[.5,.3],[.5,.17,.95],[h,.13,1.05],[h,.22],[h+.18,.22,1.1],[h+.45,0,1.1]],fine?9:6);gold.tube([P(x,y+h-.1,z),P(x,y+h-.35,z)],()=>.2,6,()=>GOLD)}
  for(const s of [1,-1]){
    mast(s*(wide+.5),6.2,-49.8,5.6);k.solid(s*(wide+.5),-49.8,.3,Infinity,7)
    for(const [z,h] of [[-57.5,3.1],[-68,3.1]])mast(s*(wide-.2),bridgeAt(z),z,h)
    mast(s*(O.r-.5),low,O.z+2,4.6);k.solid(s*(O.r-.5),O.z+2,.3,Infinity,7)
    string(P(s*(wide+.5),11.7,-49.8),P(s*(wide-.2),bridgeAt(-57.5)+3.1,-57.5),1.1,3)
    string(P(s*(wide-.2),bridgeAt(-57.5)+3.1,-57.5),P(s*(wide-.2),bridgeAt(-68)+3.1,-68),.9,3)
    string(P(s*(wide-.2),bridgeAt(-68)+3.1,-68),P(s*(O.r-.5),low+4.6,O.z+2),1.2,5)
    string(P(s*(O.r-.5),low+4.6,O.z+2),P(s*10.9,low+5.3,G+.6),1,4)
    string(P(s*11,low+5.2,G-.4),P(s*14.6,y1+4,w.from-.9),.8,2)
    lamp(s*2.1,low+6.2,G+1.25,.8);lamp(s*5.3,low+6.5,G-1,.9)
    for(const x of [-4.6,0,4.6])for(const v of [1,-1])lamp(s*w.x+x,y1+(s<0?3.55:4.15),wz+v*5.3,1.05)
    for(const v of [-2.2,2.2])lamp(s*(w.x-6.6),y1+3.7,wz+v,1.05)
    lamp(s*3.12,high+4.95,-123.5,1.15)
    for(const x of [7.6,12.4,17.4])lamp(s*x,high+6.2,-121.5,1.3)
    lamp(s*18.4,high+6.1,-128.4,1.3)
    if(fine)for(const x of [4,9.6])lamp(s*x,high+12.1,-123.2,.9)
  }
  // Shells rest where the walls meet the rock and in the quiet corners.
  for(const [x,y,z,q,t,o] of [[-14.4,low,-116.8,1.3,.35,1.1],[-25.6,low,-117.4,2.1,.9,1.2],[14.6,low,-117,1.05,-.4,1.1],[26.6,low,-117.6,1.5,-.8,1.05],[-8.9,low-1.45,-79.9,1.15,.5,1.2],[10,low-1.45,-80.4,.8,-.7,1],[21.2,high,-121.3,1.3,-.5,1.1],[-21.2,high,-121.3,1.05,.6,1.1],[27,low,-129,1.9,-1.2,1.2],[-26.8,low,-131,1.3,1.3,1.1],[-5.6,6.3,-45.2,.72,1.2,1.1]]){
    clam(k,x,y,z,q,t,o);if(y>8.5)k.solid(x+sin(t)*q*.4,z+cos(t)*q*.4,q*.8,q*1.5)
  }
  k.random=r
  return k
}

function cliffs(world){
  const b=form(),fine=!world.mobile,O=palace.round
  const rows=[[1.35,-1,1],[1.42,.35,.95],[1.55,.8,.9],[2.6,1.05,.8],[4.6,.75,.75],[7,1.3,.7],[10,.5,.62],[15,.9,.55],[22,-.6,.48],[32,.4,.4],[46,-1.5,.3],[84,-3,.2]]
  const rock=(cx,cz,outline,n,seed,shrink)=>b.sheet(rows.length-1,n,(u,v)=>{
    const [d,g,tone]=rows[round(u*(rows.length-1))],a=-v*tau,X=cos(a),Z=sin(a),deep=min(1,d/14)
    // Broad buttresses, broken by level beds.
    const bulk=(noise(X*3.1+seed,Z*3.1+seed)-.5)*9+(noise(X*9+seed,Z*9+d*.05)-.5)*5
    const q=outline(a)+ledge*.75+g+bulk*(.1+.9*deep)*(d>1.4?1:.35)+(noise(d*1.7+seed,a*2)-.5)*2.2*deep-shrink*(d/84)
    return [cx+X*q,low-d+(d>1.4&&d<3?(noise(X*8+seed,Z*8)-.5)*.5:0),cz+Z*q,tone*(.82+.36*noise(X*14+d*.3,Z*14+seed))]
  })
  rock(0,O.z,()=>O.r,fine?72:36,5,3);rock(0,-96,a=>min(12.1/max(.01,abs(cos(a))),2.9/max(.01,abs(sin(a)))),fine?56:28,31,1.5);rock(0,court.z,a=>court.reach(a,0),fine?130:56,19,9)
  return b
}

const HEART=[[0,low+3,palace.gate+.4,34],[0,high+4,-121,95],[-20.5,low+3,-101.6,44],[20.5,low+3,-101.6,44],[-20.5,low+3,-111.5,30],[20.5,low+3,-111.5,30]]

const calm=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
// Materials that the outside and the throne hall share. `warm` is the light of the
// lanterns near a point, `at` moves the middle line of the building.
export const uvs={head:'varying vec2 own;\n',vary:'own=uv;'}
export const matterOf=(world,web)=>(key,paint,more={})=>{const m=wet(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),world,web,{key:'palace '+key,paint,...more});return m}
export const warmth=(list,at=0)=>`{vec3 h;float w=0.;${list.map(([x,y,z,q])=>`h=seaP-vec3(${(x+at).toFixed(1)},${y.toFixed(1)},${z.toFixed(1)});w+=exp(-dot(h,h)/${q.toFixed(1)});`).join('')}totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.58,.24)*min(w,1.2)*WARM;}`
export function finery(matter,warm){
  const lacquer=matter('lacquer',`{
    vec2 w=own;float grain=texture2D(seaGrit,vec2(seaP.x+seaP.z,seaP.y*.3)*.4).r;
    diffuseColor.rgb*=.78+.44*grain;
    if(w.y>50.){
      // Lattice windows. They glow, because somebody is at home.
      vec2 q=vec2(w.x,w.y-100.)*2.3;float px=max(fwidth(q.x),fwidth(q.y));
      vec2 d=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5),o=abs(fract(q)-.5);
      float line=max(smoothstep(.4-px,.41+px,max(d.x,d.y)),smoothstep(.43-px,.44+px,max(o.x,o.y)));
      line=mix(line,.42,smoothstep(.25,.8,px));
      vec3 light=vec3(1.,.6,.24)*(.75+.35*grain);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.75,.5,.28),vec3(.3,.06,.04),line);
      totalEmissiveRadiance+=light*(1.-line)*vColor.rgb*.62;
    }else if(w.y<-50.){
      float px=fwidth(w.x)*1.6;diffuseColor.rgb*=mix(mix(.4,1.15,smoothstep(.46-px,.5+px,abs(fract(w.x*1.6)-.5)*2.)),.75,smoothstep(.3,.9,px));
    }
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.2,.1,.09);
    ${warm.replace('WARM','.5')}}`,{caustic:.6,...uvs})
  lacquer.userData.bump=.3
  const sheen=(tone,k)=>`{float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);totalEmissiveRadiance+=${tone}*f*${k};}`
  const gilt=matter('gilt',`diffuseColor.rgb*=.8+.4*texture2D(seaGrit,vec2(seaP.x+seaP.z,seaP.y)*.35).r;totalEmissiveRadiance+=diffuseColor.rgb*vec3(.24,.19,.1);${warm.replace('WARM','.35')}`,
    {caustic:.9,relief:sheen('vec3(.5,.34,.1)','.55')})
  const nacre=matter('nacre','totalEmissiveRadiance+=diffuseColor.rgb*vec3(.2,.17,.18);',{caustic:.8,relief:`{float f=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=.09*(1.+cos(6.28*(f*1.4+vec3(0.,.33,.67))))*f;}`})
  return {lacquer,gilt,nacre}
}
export function hangPearls(world,matter,pearls,at=0,glow=''){
  // Pearls: a cool skin with a warm heart.
  const pearl=matter('pearl'+(glow?' lit':''),'',{caustic:.4,relief:`{float f=1.-abs(dot(normal,normalize(vViewPosition)));
    totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.2,.19,.17)+.2*cos(6.28*(f*1.1+vec3(.05,.3,.6)))*f);}`+glow})
  const balls=new T.InstancedMesh(new T.SphereGeometry(1,world.mobile?9:20,world.mobile?6:12),pearl,pearls.length),m=new T.Matrix4(),tone=new T.Color()
  balls.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(balls.geometry.attributes.position.count*3).fill(1),3))
  pearls.forEach(([x,y,z,q,white],i)=>{balls.setMatrixAt(i,m.makeScale(q,q,q).setPosition(x+at,y,z));balls.setColorAt(i,tone.set(white?0xfff4ea:0xffb13c))})
  balls.name='Palace pearls';balls.frustumCulled=false;world.scene.add(balls)
}
export function hangLanterns(world,matter,lamps,at=0,glow=[]){
  // Lanterns sway a little on the current.
  const m=new T.Matrix4(),tone=new T.Color(),b=form(),n=world.mobile?5:8
  turned(b,0,0,0,world.mobile?[[0,.03,0x7d5a2c],[-.18,.24,GOLD],[-.27,.22,GOLD]]:[[0,.03,0x7d5a2c],[-.14,.03,0x7d5a2c],[-.14,.1,GOLD],[-.2,.24,GOLD],[-.27,.22,GOLD]],n)
  const glows=b.pos.length/3
  turned(b,0,0,0,[[-.27,.2,0xffd489],[-.5,.27,0xffc46a],[-.76,.2,0xffb454]],n)
  const end=b.pos.length/3
  turned(b,0,0,0,[[-.76,.22,GOLD],[-.84,.18,GOLD],[-.88,.05,GOLD],[-1.2,.035,CORAL]],n)
  const lamp=b.done(),flag=lamp.attributes.uv;for(let i=glows;i<end;i++)flag.setXY(i,1,0)
  const lit=matter('lantern','totalEmissiveRadiance+=mix(diffuseColor.rgb*.3,vec3(1.,.66,.3)*1.15,own.x);',{caustic:0,...uvs,sway:calm()?'':`{float g=seaTime*.9+instanceMatrix[3].x*1.7+instanceMatrix[3].z;transformed.xz+=vec2(sin(g),cos(g*.8))*position.y*.07;}`})
  lit.userData.bump=.1
  const rows=new T.InstancedMesh(lamp,lit,lamps.length)
  // A soft halo around every light. Water carries it further than air.
  const halo=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:world.clock},
    vertexShader:`varying vec2 p;varying vec3 tone;varying float near_;uniform float time;
      void main(){p=position.xy;vec3 at=instanceMatrix[3].xyz;float size=length(instanceMatrix[0].xyz);
        vec4 v=viewMatrix*vec4(at,1.);float d=length(v.xyz);near_=smoothstep(.8,4.,d)*exp(-d*.0085)*(.93+.07*sin(time*1.6+at.x*3.+at.z));
        v.xy+=position.xy*size;v.z+=min(.6,size*.3);tone=instanceColor;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 p;varying vec3 tone;varying float near_;
      void main(){float d=length(p);if(d>1.)discard;float a=pow(1.-d,2.6);gl_FragColor=vec4(tone,a*near_);
      #include <colorspace_fragment>
      }`}),lamps.length+glow.length)
  lamps.forEach(([x,y,z,s],i)=>{
    rows.setMatrixAt(i,m.makeScale(s,s,s).setPosition(x+at,y,z))
    halo.setMatrixAt(i,m.makeScale(s*1.7,s*1.7,s*1.7).setPosition(x+at,y-.5*s,z));halo.setColorAt(i,tone.setRGB(.42,.2,.055))
  })
  for(const [i,[x,y,z,s,c]] of glow.entries()){
    halo.setMatrixAt(lamps.length+i,m.makeScale(s,s,s).setPosition(x+at,y,z));halo.setColorAt(lamps.length+i,tone.setRGB(...c))
  }
  rows.name='Palace lanterns';halo.name='Lantern light';rows.frustumCulled=halo.frustumCulled=false;halo.renderOrder=3
  world.scene.add(rows,halo)
}

export function buildPalace(world){
  const {scene}=world,k=build(world),web=world.web??null,at=palace.x
  // Light of the lanterns on whatever is near them.
  const warm=warmth(HEART,at),matter=matterOf(world,web),{lacquer,gilt,nacre}=finery(matter,warm)
  const give=(b,mat,name,shadow=true)=>{
    const m=new T.Mesh(b.isBufferGeometry?b:b.done(),mat);m.name=name;m.position.x=at;m.castShadow=m.receiveShadow=shadow;scene.add(m);return m
  }
  const jade=matter('jade',`{
    vec3 g=normalize(cross(dFdx(seaP),dFdy(seaP)));
    vec2 q=seaP.xz-vec2(${at.toFixed(1)},${palace.round.z.toFixed(2)});float flatTop=smoothstep(.93,.99,abs(g.y)),R=length(q),far=length(vViewPosition);
    vec2 s=flatTop>.5?seaP.xz:vec2(seaP.x+seaP.z,seaP.y);
    float a=texture2D(seaGrit,s*.045).r,b=texture2D(seaGrit,s*.17+.4).r,c=texture2D(seaGrit,s*.6).r;
    // White jade with green clouds and thin grey veins.
    vec3 marble=mix(vec3(.58,.68,.63),vec3(.83,.84,.77),smoothstep(.25,.7,a*.6+b*.4));
    marble=mix(marble,vec3(.5,.66,.6),.5*smoothstep(.56,.74,a));
    marble*=1.-.2*(1.-smoothstep(.0,.05,abs(a*.55+b*.45-.5)));
    // Paving: big slabs with thin joints, one tone darker here and there.
    vec2 slab=(seaP.xz-vec2(${at.toFixed(1)},0.))/1.9;slab.x+=.5*mod(floor(slab.y),2.);
    vec2 e=abs(fract(slab)-.5),px=fwidth(slab)+.0001;
    float joint=max(smoothstep(.485-px.x,.49,e.x),smoothstep(.485-px.y,.49,e.y))*(1.-smoothstep(.2,.7,max(px.x,px.y)));
    float tint=fract(sin(dot(floor(slab),vec2(12.99,78.2)))*437.6);
    float ring=step(R,${(palace.round.r-.1).toFixed(2)})*flatTop*step(abs(seaP.y-${low.toFixed(1)}),.3);
    if(ring>.5){
      float ang=atan(q.y,q.x),pr=fwidth(R)+.004;
      #define LINE(r,w) (1.-smoothstep(w,w+pr,abs(R-r)))
      float band=max(max(LINE(8.9,.07),LINE(7.7,.05)),max(LINE(4.6,.06),LINE(1.7,.06)));
      // Waves run round between the two outer rings, a pearl wheel fills the middle.
      float wave=abs(fract(ang*24./6.2832)-.5)*2.,scale_=length(vec2(wave*1.1,(R-7.75)*1.1));
      band=max(band,step(7.7,R)*step(R,8.9)*(1.-smoothstep(.05,.05+pr*2.,abs(fract(scale_*1.5)-.5)-.05))*.55);
      float petal=1.7+2.75*pow(abs(cos(ang*4.)),.6);
      band=max(band,(1.-smoothstep(.05,.05+pr*1.6,abs(R-petal)))*step(1.7,R));
      float spin=fract(ang/6.2832*3.+R*.35);band=max(band,step(R,1.7)*smoothstep(.0,.06,.12-abs(spin-.5))*.8);
      marble=mix(marble,vec3(.24,.52,.5),.55*step(1.7,R)*step(R,petal)+.5*step(7.7,R)*step(R,8.9));
      marble=mix(marble,vec3(.86,.6,.2),band*(1.-smoothstep(45.,110.,far)));
      joint*=step(4.7,R)*step(R,7.6);
    }
    marble*=1.-.42*joint*flatTop;marble*=1.-.11*tint*flatTop*(1.-ring);
    // The spirit way: a stair of carved waves in relief.
    vec2 way=vec2(abs(seaP.x-${at.toFixed(1)}),seaP.z);
    if(way.x<1.4&&seaP.z<-109.9&&seaP.z>-119.&&abs(g.y)>.5&&abs(g.y)<.97){
      vec2 n=vec2(way.x/1.4*2.,seaP.z*1.15);n.x+=.5*mod(floor(n.y),2.);float o=length(vec2(fract(n.x)-.5,(1.-fract(n.y))*.8)),w=fwidth(o)*1.5+.01;
      marble*=1.-.34*smoothstep(.3-w,.3,abs(fract(o*3.4)-.5))*step(o,.95);
    }
    // Courses of stone on the walls, algae toward the foot.
    float course=abs(fract(seaP.y*1.25)-.5);
    marble*=1.-.2*(1.-flatTop)*step(seaP.y,${low.toFixed(1)}-.7)*smoothstep(.45,.49,course);
    marble=mix(marble,vec3(.14,.3,.27),smoothstep(${(low-.6).toFixed(1)},-6.,seaP.y)*(.45+.4*b));
    diffuseColor.rgb=vColor.rgb*marble*(.9+.2*c);
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(.07,.11,.11);
    ${warm.replace('WARM','.6')}}`,{caustic:1.1})
  jade.userData.bump=.35
  const scales=matter('scales',`{
    // Rows of round scales, each lying over the one below it.
    vec2 q=own/vec2(.62,.5);float px=max(fwidth(q.x),fwidth(q.y)),fade=1.-smoothstep(.35,1.1,px);
    float row=floor(q.y),best=0.;vec2 id=vec2(0.);float edge=0.,lift_=0.;
    for(int i=1;i>=0;i--){
      float n=row+float(i);vec2 p=vec2(q.x+.5*mod(n,2.),q.y-n);float col=floor(p.x);p.x=fract(p.x)-.5;
      // The round end hangs down over the row beneath.
      float d=length(vec2(p.x*1.02,min(0.,p.y-.05)*.92));
      if(d<.52&&p.y>-.5&&best<.5){best=1.;id=vec2(col,n);edge=smoothstep(.52,.4,d);lift_=clamp(p.y+.5,0.,1.);}
    }
    float pick=fract(sin(dot(id,vec2(27.6,57.3)))*4375.5),tone=texture2D(seaGrit,seaP.xz*.05).r;
    vec3 c=mix(vec3(.035,.21,.23),vec3(.11,.42,.37),pick*.65+tone*.45);
    c=mix(c,vec3(.55,.68,.58),step(.84,pick)*.7);c=mix(c,vec3(.72,.55,.6),step(.965,pick)*.6);
    c*=mix(1.,(.5+.5*edge)*(1.18-.42*lift_),fade);
    diffuseColor.rgb=vColor.rgb*c;totalEmissiveRadiance+=diffuseColor.rgb*vec3(.1,.16,.17);}`,{caustic:1.15,...uvs,
    relief:`{float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.5);totalEmissiveRadiance+=(vec3(.3,.34,.36)+.16*cos(6.28*(f*1.3+vec3(0.,.33,.67))))*f*.26;}`})
  scales.userData.bump=.4
  const crag=matter('crag',`{
    vec3 g=normalize(cross(dFdx(seaP),dFdy(seaP)));vec2 q=abs(g.y)>.6?seaP.xz:vec2(seaP.x*.8+seaP.z*.6,seaP.y*1.5);
    float a=texture2D(seaGrit,q*.022).r,b=texture2D(seaGrit,q*.09+.3).r,c=texture2D(seaGrit,q*.37).r;
    vec3 rock=mix(vec3(.1,.13,.17),vec3(.33,.36,.37),a*.55+b*.5);
    rock=mix(rock,vec3(.2,.42,.26),smoothstep(.5,.8,abs(g.y))*smoothstep(-6.,7.,seaP.y)*(.55+.5*b));
    rock=mix(rock,vec3(.42,.2,.27),.7*smoothstep(.62,.7,b*.65+c*.35)*smoothstep(-14.,4.,seaP.y));
    // Level beds of stone, with pale grit on every edge.
    float bed=seaP.y*.34+a*2.6+b*.7,line=abs(fract(bed)-.5);
    rock*=.74+.5*fract(sin(floor(bed)*91.7)*43.7);rock*=1.-.5*smoothstep(.42,.5,line);
    rock=mix(rock,vec3(.4,.47,.45),.55*smoothstep(.55,.75,c*.5+b*.5)*smoothstep(-40.,6.,seaP.y));
    rock=mix(rock,vec3(.5,.3,.14),.6*smoothstep(.66,.74,a*.4+c*.65)*smoothstep(-10.,6.,seaP.y));
    diffuseColor.rgb=vColor.rgb*rock*(.65+.7*c);totalEmissiveRadiance+=diffuseColor.rgb*vec3(.06,.1,.12);}`,{caustic:.9})
  crag.userData.bump=1.5

  give(k.stone,jade,'Palace of white jade');give(k.wood,lacquer,'Coral pillars and lattice');give(k.gold,gilt,'Palace gold')
  give(k.tiles,scales,'Fish scale roofs');give(k.shell,nacre,'Palace shells');give(cliffs(world),crag,'Palace rock')

  hangPearls(world,matter,k.pearls,at)
  hangLanterns(world,matter,k.lamps,at,[[0,low+9.1,palace.gate,5.4,[.2,.24,.24]],[0,high+9.55,-119.2,3,[.2,.22,.2]],[0,low+3.4,palace.gate,6.5,[.2,.105,.035]],[0,high+3.4,-122.6,7,[.11,.055,.018]]])
  return palaceDoor(world,gilt,box)
}
