import * as T from 'three'
import {ring,swell,turn,since} from '../touch/answer.js'
import { workshop as bench, glow, motes, ornament, lightMap } from './relics.js'
import { pluck } from './worldtree.js'

const { PI,sin,cos }=Math, tau=2*PI
const basalt=0x273155, amethyst=0x5a4890, silver=0xd3e9ff, ivory=0xffecd1
const iris=0xc7a2ff, cyan=0x67fcfa, sky=0x8fd9ff, pink=0xffb6fb, pearl=0xe9fffe
const vec=p=>new T.Vector3(...p)
const radial=(a,y,r)=>[sin(a)*r,y,cos(a)*r]

// Phones draw the same relics from fewer segments. Thin wires and small beads
// lose the most, because nobody can count their sides at arm's length.
let compact=false
function workshop(...args){
  const k=bench(...args)
  if(!compact)return k
  const {add,wire,rod}=k
  k.wire=(t,c,points,r,sides=6,segments=points.length*3)=>wire(t,c,points,r,Math.max(3,Math.round(sides*(r<.03?.5:.7))),Math.max(6,Math.round(segments*.5)))
  k.rod=(t,c,a,b,r,top=r,n=12)=>rod(t,c,a,b,r,top,Math.max(4,Math.round(n*(r<.05?.4:.7))))
  k.ring=(t,c,r,b,...at)=>add(t,c,new T.TorusGeometry(r,b,5,Math.max(18,Math.ceil(Math.sqrt(r)*36))),...at)
  k.turn=(t,c,p,...at)=>add(t,c,new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(r,y)),28),...at)
  return k
}

function swivel(ctx,x,y,z,yaw,draw,moving=false){
  const g=new T.Group()
  ctx.root.add(g)
  g.position.set(x,y,z)
  g.rotation.y=yaw
  const k=workshop(g,ctx.materials,!moving)
  draw({...ctx,k,root:g})
  k.finish()
  return g
}

// A changing cross-section following a bending spine. Transporting the radial
// frame also gives the metal collars, ribs and inlaid wires precise anchors.
function sweep(k,type,col,points,radius,steps=32,n=20){
  if(compact){n=Math.round(n*.6)}
  const path=new T.CatmullRomCurve3(points.map(vec))
  const frame=path.computeFrenetFrames(steps,false)
  const pos=[],idx=[]
  function on(i,a,dr=0){
    const center=path.getPointAt(i/steps)
    const r=radius(i/steps)+dr
    return center.addScaledVector(frame.normals[i],r*cos(a))
      .addScaledVector(frame.binormals[i],r*sin(a)).toArray()
  }
  for(let i=0;i<=steps;i++)for(let j=0;j<n;j++){
    pos.push(...on(i,tau*j/n))
    if(i){
      const v=i*n+j,w=i*n+(j+1)%n
      idx.push(v-n,w-n,v,w-n,w,v)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  k.add(type,col,g)
  return on
}

function disk(k,m,c,r,y,z=0,x=0,b=.017){
  k.add(m,c,new T.TorusGeometry(r,b,compact?4:6,Math.max(20,Math.round(r*(compact?30:48)))),x,y,z,0,0,PI/2)
}

function foot(k,x,z,r,h){
  const cylinder=(c,base,top,a,b)=>k.rod('stone',c,[x,h*base,z],[x,h*top,z],a*r,b*r,12)
  cylinder(basalt,-.27,.13,1,.98)
  cylinder(amethyst,.13,.37,.98,.84)
  cylinder(basalt,.37,.68,.84,.7)
  cylinder(silver,.68,.76,.7,.87)
  cylinder(basalt,.76,1,.87,.72)
  for(let i=0;i<12;i++){
    const a=i*tau/12
    for(const [t,c,u,v] of [['metal',silver,.11,.23],['light',cyan,.07,.148]]){
      const d=(t==='metal'?.819:.856)*r
      k.gem(t,c,u*r,v*h,.055*r,x+d*sin(a),.39*h,z+d*cos(a),0,a,-.35)
    }
  }
}

function crossing(ctx){
  const {k,obstacle,animate}=ctx
  for(const s of [-1,1]){
    const x=s*2.21
    obstacle(x,0,.82)
    foot(k,x,0,.81,.68)
    // The two tusks pass each other at different depths, with the hanging
    // seal visible through the negative space beneath the crossing.
    const on=sweep(k,'opal',ivory,[
      [x,.59,0],[2.28*s,1.8,.02*s],[1.98*s,3.15,.11*s],[1.12*s,4.33,.22*s],
      [.02*s,5.14,.28*s],[-1.14*s,6.11,.24*s],[-1.43*s,6.89,.06*s]
    ],u=>.488*(1-.96*u)*(1+.011*cos(80*u)),54,24)
    for(const i of [1,3,9,12,20,33,46]){
      const ring=Array.from({length:25},(_,j)=>on(i,j*tau/24,.01))
      k.wire('metal',i%3?silver:amethyst,ring,i%3?.042:.075,7,32)
    }
    for(let j=0;j<3;j++){
      const path=Array.from({length:43},(_,i)=>on(i+1,tau*j/3+i*.226*s,.006))
      k.wire('light',j===1?cyan:sky,path,.015,5,57)
    }
    k.gem('metal',amethyst,.172,.462,.114,x,1.64,.432)
    k.gem('light',cyan,.091,.312,.086,x,1.64,.51)
    // Side tines spring from the carved socket above the base.
    for(const f of [-1,1]){
      const tip=[s*2.62,2.51,f*.7]
      sweep(k,'metal',silver,[[x,.48,f*.28],[s*2.52,1.04,f*.61],[s*2.68,1.9,f*.77],tip],
        u=>.147*(1-u)+.008,18,12)
      k.gem('light',sky,.054,.14,.052,...tip)
    }
    for(const f of [-1,1]){
      const line=[[1.51,4.06,.17*s*f],[1.17,3.94,.34],[.88,3.95,.27],[.43,4.31,.02]]
      k.wire('metal',silver,line.map(([u,v,w])=>[s*u,v,f*w]),.02)
      for(const [u,v,w] of line.slice(1,3)){
        k.rod('metal',silver,[s*u,v,f*w],[s*u,v-.26,f*w],.013,.013,6)
        k.gem('light',iris,.052,.132,.056,s*u,v-.338,f*w)
      }
    }
    // Small travel offerings at the foot of the crossing.
    for(let j=0;j<5;j++){
      const a=j*.29-.56,p=[x+.9*sin(a),.029,.9*cos(a)]
      k.rod('metal',j%2?ivory:amethyst,[p[0],-.08,p[2]],p,.11,.08,12)
      k.gem('opal',j%2?iris:sky,.06,.081,.064,p[0],p[1]+.036,p[2])
    }
  }
  const y=3.81
  k.rod('metal',silver,[0,5.1,-.28],[0,5.1,.28],.067,.067)
  k.rod('metal',silver,[0,4.43,0],[0,5.1,0],.039)
  k.gem('light',iris,.097,.148,.097,0,4.82,0)
  k.ring('metal',silver,.666,.053,0,y,0)
  k.ring('light',cyan,.612,.014,0,y,0)
  const seal=swivel(ctx,0,y,0,0,({k})=>{
    k.plaque('metal',amethyst,ornament(.511,.511,.51,8),.064,.012)
    k.ring('metal',silver,.294,.026)
    k.plaque('light',cyan,ornament(.392,.392,.244),.092,0)
    k.gem('opal',pearl,.124,.189,.135)
  },true)
  animate((t,lit,age)=>{seal.rotation.set(0,.46*sin(t*.53)+tau*turn(age,2),t*.206+lit*PI);seal.scale.setScalar(1+.22*swell(age,.25,.6,1.4))})
  glow(ctx,0,y,.08,2.45,cyan)
  motes(ctx,0,.05,0,1.22,3.76,cyan)
}

// The cap is revolved in two parts. Ribs terminate at the exact radius
// of the skirt. Luminous flecks follow the slope of the dome.
function starcap(k,x,z,y,r,accent,small=false){
  const n=small?compact?10:16:compact?26:44
  function lathe(type,color,profile,cy=y){
    const points=profile.map(([u,v])=>new T.Vector2(u*r,v*r))
    k.add(type,color,new T.LatheGeometry(points,n),x,cy,z)
  }
  lathe('opal',0xc8b2ec,[[.43,0],[.44,.11],[.37,.16],[.29,.21],[.23,.32]],-.026)
  const len=y/r
  lathe('opal',ivory,[[.286,.16],[.212,.42],[.137,len*.46],[.16,len*.76],[.205,len-.025],[.269,len+.177]],0)
  lathe('opal',0xe6c3f7,[[.175,-.546],[.32,-.72],[.342,-.67],[.268,-.5],[.2,-.414],[.16,-.4]])
  lathe('light',accent,[[.167,.038],[.25,.055],[.59,.042],[.93,-.09],[1,-.067]])
  const dome=[[1,-.067],[.98,.02],[.88,.192],[.72,.319],[.52,.422],[.39,.461],[.22,.5],[.11,.508],[0,.51]]
  lathe('opal',accent===cyan?0x4479cc:0xa357d3,dome)
  disk(k,'light',pearl,r*.997,y-.057*r,z,x,r*.017)
  if(small)return
  const ribs=compact?22:44
  for(let i=0;i<ribs;i++){
    const theta=i*tau/ribs
    const path=[[.19,.041],[.38,.008],[.62,-.053],[.92,-.124],[.994,-.067]]
    k.wire('opal',i%2?ivory:iris,path.map(([u,v])=>[x+u*r*sin(theta),y+v*r,z+u*r*cos(theta)]),r*.017,5,7)
  }
  for(let j=1;j<=6;j++) {
    const [u,v]=dome[j], [b,c]=dome[j+1]
    const count=Math.max(3,Math.floor(17*u))
    for(let i=0;i<count;i++){
      const theta=tau*(i/count+.274*j)
      const d=(u+b)*.5*r,h=(v+c)*.5*r
      const size=(.023+.016*(1+sin(i*7.3+j*3.3)))*r
      k.add('light',i%3?accent:pearl,new T.SphereGeometry(1,compact?6:8,compact?3:5).scale(size,r*.017,size*1.23),
        x+d*sin(theta),y+h,z+d*cos(theta),0,theta,Math.atan2(c-v,u-b))
    }
  }
  for(let i=0;i<15;i++){
    const t=i*tau/15,at=(u,v)=>[x+r*u*sin(t),y+v*r,z+r*u*cos(t)]
    const h=.30+.19*sin(i*3.9)
    const end=at(.91,-.18-h)
    k.wire('light',accent,[at(.907,-.076),at(.88,-.124-h*.42),end],r*.006,5,5)
    k.gem('light',pearl,.026*r,.059*r,.026*r,...end)
  }
}

function garden(ctx){
  const {k,obstacle,random}=ctx
  let smallest
  for(const [x,z,h,r,color] of [[-2.39,-.37,4.37,1.78,pink],[2.45,-.62,3.09,1.387,cyan]]){
    obstacle(x,z,.44*r)
    // The big cap bounces like a drum. The stem keeps its foot on the ground.
    const drum=swivel(ctx,x,0,z,0,({k})=>starcap(k,0,0,h,r,color))
    ctx.animate((t,lit,age)=>{const b=[0,.19,.38,.5,.72].reduce((a,at)=>a+ring(age-at-(x>0?.09:0),21,.16),0)*.06;drum.scale.set(1+b*.7,1-b,1+b*.7)})
    glow(ctx,x,h-.18,z+.1,r*3.12,color,.82)
    motes(ctx,x,h*.37,z,r,1.77+h*.59,color)
    const s=Math.sign(x)
    // Fruiting bodies appear in patches around the parent. Keep the taller
    // satellite stems inside their contact volume and off the route.
    for(const [u,v,a,b] of [[-.43,1.1,1.41,.64],[.74,.79,.88,.48],[-.62,-1,.91,.41]]){
      const px=x+s*u,pz=z+v
      starcap(k,px,pz,a,b,color,true)
      obstacle(px,pz,b)
    }
    for(let i=0;i<23;i++){
      const theta=2.4*i,d=r*.39+random()*.56
      const px=x+sin(theta)*d,pz=z+cos(theta)*d
      const h=.13+random()*.42
      if(!smallest||h<smallest.h)smallest={x:px,z:pz,h}
      k.rod('opal',ivory,[px,-.034,pz],[px,h,pz],.041,.017,7)
      const cap=.07+h*.13
      k.add('opal',i%3?iris:cyan,new T.SphereGeometry(cap,compact?7:10,compact?4:6,0,tau,0,1.99),px,h,pz)
      k.rod('light',i%3?pink:cyan,[px,h-.41*cap,pz],[px,h-.38*cap,pz],cap*.916,cap*.92,10)
    }
  }
  const bud=new T.Mesh(new T.SphereGeometry(.047,14,10),new T.MeshBasicMaterial({color:pink}))
  bud.position.set(smallest.x,smallest.h+.072,smallest.z)
  ctx.root.add(bud)
  glow(ctx,bud.position.x,bud.position.y,bud.position.z,.736,pink,6.42)
  ctx.animate((t,lit,age)=>{
    const pulse=.52+.47*sin(t*6.42)
    bud.scale.setScalar(.71+lit*pulse+1.6*swell(age,.1,.5,.8))
    bud.material.color.setHex(pink).multiplyScalar(.47+lit*pulse)
  })
}

// Use the same soundboard and neck curves for the string endpoints and
// their fitted sockets. Each string has a fixed node at either end.
function harp(ctx){
  const x=2.56
  ctx.obstacle(x,0,1.13)
  swivel(ctx,x,0,0,-.58,({k,root,animate})=>{
    const neck=u=>[-.98+u*1.9,3.38-1.377*u-.42*sin(PI*u+.26)+.138*sin(tau*u),0]
    const body=u=>[-.98+u*1.9,.54+1.42*u-.16*sin(PI*u),0]
    const sample=f=>Array.from({length:19},(_,j)=>f(j/18))
    k.turn('stone',basalt,[[1.052,-.08],[1.052,.097],[.972,.141],[.846,.183],[.78,.297],[0,.297]])
    disk(k,'metal',silver,.969,.14)
    disk(k,'light',iris,.775,.286)
    k.wire('metal',silver,[[-.816,.22,0],[-.215,.451,0],[.25,1.097,0]],.111,14,17)
    k.wire('metal',silver,[[.71,.216,0],[.54,.75,0],[.397,1.527,0]],.11,14,17)
    const sound=sweep(k,'opal',amethyst,sample(body),u=>.23-.098*u,38,18)
    const arm=sweep(k,'metal',silver,sample(neck),u=>.148-.052*u+.029*sin(tau*u),38,18)
    for(const track of [sound,arm]){
      for(const a of [0,PI/2,PI,PI*1.5]){
        k.wire('light',track===sound?iris:cyan,Array.from({length:37},(_,j)=>track(j+1,a,.004)),.011,5,42)
      }
    }
    const pillar=[[-.895,.325,0],[-1.054,.776,0],[-1.115,1.692,0],[-1.069,2.61,0],[-.98,3.336,0],[-.79,3.713,0]]
    const on=sweep(k,'opal',0x504580,pillar,u=>.119+.064*(1-u),36,20)
    for(let j=0;j<3;j++){
      const helix=Array.from({length:35},(_,i)=>on(i+1,j*tau/3+i*.574,.007))
      k.wire('metal',silver,helix,.019,7,55)
    }
    for(const [px,py,r] of [[-.844,.544,.292],[-.99,3.26,.25],[.93,2.077,.218],[-.78,3.714,.148]]){
      k.add('metal',silver,new T.SphereGeometry(r,22,14),px,py,0)
      for(const f of [-1,1]){
        k.ring('metal',basalt,r*.734,.024,px,py,r*.676*f)
        k.gem('light',sky,r*.44,r*.66,r*.35,px,py,r*.926*f)
      }
    }
    // A crescent in a silver bezel crowns the carved pillar.
    const crescent=[]
    const arc=.826,rr=.406,dx=.134,dy=rr*sin(arc)
    for(let j=0;j<=42;j++){
      const a=arc+(tau-2*arc)*j/42
      crescent.push([rr*cos(a),rr*sin(a)])
    }
    const r=Math.hypot(rr*cos(arc)-dx,dy),start=Math.asin(dy/r)
    for(let j=1;j<42;j++){
      const a=-start-(tau-2*start)*j/42
      crescent.push([dx+r*cos(a),r*sin(a)])
    }
    k.plaque('metal',silver,crescent,.061,.012,-.739,4.126,0,-.16)
    k.gem('light',pearl,.069,.153,.078,-.662,4.127,0)
    const geometry=new T.BufferGeometry()
    const count=16,segments=19,n=6
    const coords=[],idx=[],colors=[]
    for(let j=0;j<count;j++){
      const u=(j+1.47)/19.5
      const [x,y]=body(u),[,h]=neck(u)
      const c=new T.Color(j%4===0?pink:j%2?sky:pearl)
      for(const [v,r] of [[y,.229-.098*u],[h,.148-.052*u+.029*sin(tau*u)]]){
        k.rod('metal',basalt,[x,v,-r-.075],[x,v,r+.075],.033)
        for(const f of [-1,1])k.gem('metal',ivory,.048,.054,.034,x,v,f*(r+.078))
      }
      const base=coords.length/3
      for(let i=0;i<=segments;i++)for(let p=0;p<n;p++){
        const a=tau*p/n
        coords.push(x+.009*sin(a),y+(h-y)*i/segments,.009*cos(a))
        colors.push(c.r,c.g,c.b)
        if(i){
          const m=base+i*n+p,l=base+i*n+(p+1)%n
          idx.push(m-n,l-n,m,l-n,l,m)
        }
      }
    }
    const pos=new T.Float32BufferAttribute(coords,3)
    pos.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('position',pos)
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.setIndex(idx)
    const strings=new T.Mesh(geometry,ctx.materials.light)
    root.add(strings)
    animate((t,lit,touched)=>{
      for(let j=0;j<count;j++){
        const age=(t+.108*(count-j))%4.2
        const decay=Math.exp(-age*2.13)*(.013+lit*.028)
        // Under her hand they swing wide, the long ones first.
        const wave=sin(age*(19+j*.61))*decay+.085*ring(touched-j*.042,31+j*1.3,.75)
        for(let i=1;i<segments;i++){
          const offset=wave*sin(PI*i/segments)
          const start=(j*(segments+1)+i)*n
          for(let v=start;v<start+n;v++)pos.setZ(v,coords[v*3+2]+offset)
        }
      }
      pos.needsUpdate=true
    })
  })
  glow(ctx,x,1.88,0,2.727,iris)
  motes(ctx,x,.42,0,.764,3.15,sky)
}

// Prism shoulders and tips meet at shared vertices. The fine luminous
// filaments follow the same edges as the cut glass.
function prism(k,r,h){
  const n=8
  const low=[0,-h,0],high=[0,h,0]
  function facet(color,a,b,c){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3))
    g.computeVertexNormals()
    k.add('opal',color,g)
  }
  const section=(i,s)=>radial(tau*i/n,s*h*.42,r)
  for(let i=0;i<n;i++){
    const a=section(i,-1),b=section(i+1,-1),c=section(i,1),d=section(i+1,1)
    facet(i%2?0x514cca:0x6a46a4,b,a,low)
    facet(i%2?sky:iris,a,b,c)
    facet(i%2?0x129cb8:0x1bdbe4,c,b,d)
    facet(i%2?pearl:cyan,c,d,high)
    k.rod('light',pearl,a,c,.008,.008,6)
    k.rod('light',iris,a,low,.009,.003,6)
    k.rod('light',cyan,c,high,.009,.003,6)
  }
}

function beacon(ctx){
  const x=2.5
  ctx.obstacle(x,0,1.092)
  swivel(ctx,x,0,0,0,local=>{
    const {k,animate}=local
    foot(k,0,0,1.08,.65)
    k.turn('stone',basalt,[[.711,.63],[.633,.714],[.417,1.069],[.388,1.32],[.462,1.51],[.83,1.71],[.774,1.803],[0,1.803]])
    for(const [h,r] of [[.712,.636],[1.069,.424],[1.46,.444],[1.705,.814]]){
      disk(k,'metal',silver,r,h,0,0,.041)
    }
    disk(k,'light',cyan,.65,1.808)
    for(let j=0;j<8;j++){
      const a=tau*j/8
      k.gem('opal',iris,.115,.389,.081,...radial(a,1.144,.447),0,a,-.253)
      k.gem('light',cyan,.063,.228,.061,...radial(a,1.144,.488),0,a,-.253)
    }
    k.rod('metal',basalt,[0,1.16,.37],[0,1.16,.601],.075)
    k.plaque('metal',silver,[[-.32,.974],[0,.876],[.32,.974],[.32,1.337],[0,1.445],[-.32,1.337]],.051,.013,0,0,.604)
    for(const s of [-1,1]){
      k.gem('metal',basalt,.082,.156,.022,s*.123,1.163,.644)
      k.gem('light',cyan,.04,.091,.02,s*.123,1.163,.665)
    }
    // A bent outer rib meets its crossed tie at the light's waist.
    for(let j=0;j<4;j++){
      const a=(j+.5)*PI/2
      const points=[[.623,.91],[1.034,.85],[1.719,.75],[2.21,.971],[3.49,.895],[4.468,.75],[4.961,.186],[5.57,.034]]
      const path=points.map(([y,r])=>radial(a,y,r))
      k.wire('metal',silver,path,.068,10,38)
      for(const side of [-1,1]){
        const branch=[[1.691,.732,0],[2.292,.99,.13],[2.63,.948,.439],[3.198,.844,.785],[3.711,.851,.492],[4.46,.75,0]]
        k.wire('metal',side===1?iris:sky,branch.map(([h,r,b])=>radial(a+side*b,h,r)),.025,7,24)
      }
      const b=a+PI/4
      k.gem('metal',amethyst,.127,.238,.082,...radial(b,3.198,.856),0,b)
      k.gem('light',cyan,.052,.124,.048,...radial(b,3.198,.915),0,b)
      k.gem('light',pearl,.055,.236,.055,...radial(a,2.388,1.004),0,a,-.069)
      k.gem('metal',silver,.072,.444,.072,...radial(a,4.723,.727),0,a,.086)
    }
    disk(k,'metal',silver,.744,4.465,0,0,.063)
    k.turn('opal',amethyst,[[0,4.48],[.812,4.48],[.562,4.683],[.34,5.19],[.141,5.8],[0,6.37]])
    disk(k,'light',cyan,.345,5.19)
    k.gem('light',cyan,.109,.33,.109,0,6.272,0)
    k.rod('metal',silver,[0,4.48,0],[0,4.191,0],.09,.052)
    k.gem('light',iris,.109,.144,.11,0,4.197,0)
    const stone=swivel(local,0,3.097,0,0,({k})=>prism(k,.502,.851),true)
    animate((t,lit,age)=>{
      const s=swell(age,.2,.8,1.8)
      stone.rotation.y=t*.405+lit*PI+tau*turn(age,2.6)
      stone.position.y=3.033+.086*sin(t*1.784)+.052*lit+.16*s
      stone.scale.setScalar(1+.2*s)
    })
    glow(local,0,3.166,0,4.83,cyan)
    glow(local,0,6.257,0,2.42,sky)
    motes(local,0,1.78,0,.813,2.841,cyan)
  })
}

function ledger({k}){
  const brown=0x73427d, edge=0xffc175
  k.rod('metal',brown,[0,.867,.086],[0,.867,.473],.041,.041,10)
  for(const s of [-1,1]) {
    const tilt=.079*s
    k.box('stone',brown,.272,.023,.391,.136*s,.871,.277,tilt)
    k.box('opal',ivory,.254,.042,.368,.136*s,.901,.277,tilt)
    for(let i=0;i<7;i++){
      const z=.15+.041*i
      const pts=[]
      for(let j=0;j<11;j++){
        const u=.039+.0166*j
        pts.push([s*u,.926+(u-.136)*.08,z+.006*sin(j*2.2+i*1.83+s)+.003*cos(i*1.7+j)])
      }
      k.wire('stone',i===6?brown:basalt,pts,.0031,4,15)
    }
  }
  k.wire('metal',edge,[[0,.918,.147],[0,.92,.318],[0,.918,.472],[0,.86,.496],[.017,.751,.54]],.009)
  k.gem('light',cyan,.029,.041,.011,.016,.724,.541)
}

function throne(ctx){
  const x=-2.82
  ctx.obstacle(x,0,1.14)
  for(const s of [-1,1])ctx.obstacle(x+s*1.3*cos(.45)-.28*sin(.45),-s*1.3*sin(.45)-.28*cos(.45),.462)
  swivel(ctx,x,0,0,.45,local=>{
    const {k,animate}=local
    k.turn('stone',basalt,[[1.14,-.11],[1.14,.069],[1.041,.133],[.99,.215],[0,.215]])
    disk(k,'metal',silver,1.063,.13)
    k.box('stone',amethyst,1.341,.31,1.107,0,.393,0)
    k.box('metal',silver,1.555,.074,1.232,0,.584,0)
    k.add('opal',0x795db8,new T.SphereGeometry(1,36,18).scale(.76,.249,.63),0,.636,0)
    k.plaque('stone',basalt,[[-.68,.336],[-.58,1.48],[-.824,1.92],[0,2.537],[.824,1.92],[.58,1.48],[.68,.336]],.166,.043,0,0,-.49)
    k.add('opal',0x7263bd,new T.SphereGeometry(1,30,24).scale(.621,.873,.185),0,1.362,-.414)
    k.ring('metal',silver,.311,.046,0,1.766,-.249)
    k.plaque('metal',ivory,ornament(.266,.351,.51,8),.058,.009,0,1.767,-.198)
    k.gem('light',cyan,.102,.198,.089,0,1.767,-.139)
    for(const s of [-1,1]){
      const u=s*.686
      k.rod('metal',silver,[u,.203,.476],[u,1.285,.476],.102,.071,16)
      k.wire('opal',iris,[[u,.581,.316],[u,1.123,.541],[u,1.112,-.372],[u,1.323,-.443]],.1,15,23)
      k.gem('light',sky,.078,.178,.078,u,1.342,.476)
      k.gem('metal',silver,.16,.223,.122,u,.765,.592)
      k.gem('light',iris,.072,.122,.081,u,.765,.675)
      for(let f=0;f<2;f++){
        const depth=f===0?-.35:-.65
        k.wire('metal',silver,[[u,.444,depth],[u*.93,1.48,depth],[s*.812,1.934,depth],[0,2.534,depth]],.042,9)
      }
      // Layered feathers are anchored near the backrest. Each has a central
      // silver quill, a flared vane, and an inlaid eye at its tip.
      for(let i=0;i<7;i++){
        const a=.096+i*.112, l=2.95-i*.261
        const blade=[[-.074,0],[-.187,.41*l],[-.17,.733*l],[0,l],[.244,.707*l],[.148,.29*l],[.102,0]]
        const u=s*(.49+.062*i), y=1.014-i*.073, z=-.632+i*.078
        const axis=-s*a
        const p=(h,d)=>[u+sin(a)*s*h,y+cos(a)*h,z+d]
        k.plaque('opal',i%2?0x528dbc:0xa3b5e8,blade.map(([u,v])=>[s*u,v]),.076,.023,u,y,z,axis)
        for(const f of [-1,1]){
          k.rod('metal',silver,p(.136,.062*f),p(.968*l,.062*f),.024,.012,8)
          k.gem('metal',basalt,.117,l*.15,.047,...p(.697*l,.074*f),axis)
          k.gem('light',i%2?cyan:iris,.061,l*.083,.041,...p(.697*l,.096*f),axis)
        }
      }
    }
    ledger(local)
    const crown=swivel(local,0,2.834,0,0,({k})=>{
      disk(k,'metal',silver,.381,0,0,0,.049)
      disk(k,'light',cyan,.39,.115,0,0,.016)
      k.add('metal',amethyst,new T.CylinderGeometry(.397,.379,.124,40,1,true),0,.054,0)
      for(let i=0;i<10;i++){
        const a=i*tau/10,h=i%2?.422:.673
        k.plaque('metal',silver,[[-.099,0],[-.058,h*.53],[0,h],[.058,h*.53],[.099,0]],.055,.008,
          ...radial(a,.03,.38),0,a,.17)
        k.gem('light',i%2?pink:cyan,.044,.103,.059,...radial(a,h+.058,.38+h*.168),0,a,.17)
        k.gem('metal',ivory,.046,.068,.047,...radial(a+.314,.056,.399),0,a+.314)
      }
    },true)
    // Three leaves turn over by themselves.
    const leaves=[0,1,2].map(()=>swivel(local,0,.925,.277,0,({k})=>k.box('opal',ivory,.248,.006,.352,.13,0,0),true))
    animate((t,lit,age)=>{
      crown.position.y=2.85+.074*sin(t*1.85)+lit*.21+.2*swell(age,.3,.7,1.5)
      crown.rotation.y=t*.279+lit*1.5+tau*turn(age,2.8)
      leaves.forEach((leaf,i)=>{const a=age-.05-i*.3;leaf.visible=a>0&&a<.62;leaf.rotation.z=.08+(PI-.16)*Math.min(1,Math.max(0,a/.6));leaf.position.y=.925+i*.002})
    })
    glow(local,0,3.16,0,2.81,iris)
    motes(local,0,.932,.174,.73,2.526,sky)
  })
}

export function buildNightRelics({scene,ground,block,clock,sites,tex,touched,mobile=false}){
  compact=mobile
  pluck.value=-1e3
  const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const materials={
    stone:new T.MeshLambertMaterial({vertexColors:true,emissive:0x0d1122}),
    metal:new T.MeshPhongMaterial({vertexColors:true,shininess:37,specular:0xcee5ff,emissive:0x181936}),
    opal:new T.MeshPhongMaterial({vertexColors:true,specular:0xbce6ff,shininess:56}),
    light:new T.MeshBasicMaterial({vertexColors:true})
  }
  // Pearlescent sheen, strongest at grazing incidence. Keep the diffuse
  // color visible at night even when the player looks into deep shade.
  materials.opal.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
      outgoingLight+=diffuseColor.rgb*(.09+.13*(1.-edge))+edge*vec3(.05,.19,.29);
      #include <opaque_fragment>`)
  }
  // Moss climbs out of the turf onto each plinth, and rain has streaked and
  // chipped the dressed stone above it.
  materials.stone.onBeforeCompile=shader=>{
    shader.uniforms.wear={value:tex??null}
    shader.vertexShader='varying vec4 perch;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nperch=vec4(position,normal.y);')
    shader.fragmentShader='varying vec4 perch;uniform sampler2D wear;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float turn=atan(perch.x,perch.z);
      float broad=texture2D(wear,vec2(turn*.21,perch.y*.19)+perch.xz*.037).r,fine=texture2D(wear,perch.xz*.61+perch.y*vec2(.47,.83)).r;
      float streak=texture2D(wear,vec2(turn*.9+perch.x*.2,perch.y*.05)).r;
      diffuseColor.rgb*=.62+.5*fine+.4*smoothstep(.62,.3,streak);
      float moss=smoothstep(.5,.72,broad*.62+fine*.3+.3*perch.w+.34*(1.-smoothstep(.0,.6,perch.y))-.1);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.018,.055,.036),vec3(.09,.19,.10),fine),moss*.85);`)
  }
  materials.stone.customProgramCacheKey=()=>'mossed-plinth'
  const map=lightMap(),updates=[]
  const contact=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  const shade=new T.MeshBasicMaterial({map,transparent:true,color:0x040521,opacity:.83,depthWrite:false})
  const spill=new T.MeshBasicMaterial({map,transparent:true,color:0xffffff,blending:T.AdditiveBlending,depthWrite:false})
  const builders=[crossing,garden,harp,beacon,throne]
  for(const [i,build] of builders.entries()){
    const {x,z,name}=sites[i],root=new T.Group(),k=workshop(root,materials)
    root.position.set(x,ground(x,z),z)
    root.name=name
    scene.add(root)
    const events=[],feet=[]
    let seed=39913+i*41
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    function obstacle(u,v,r){
      block(x+u,z+v,r)
      feet.push({u,v,r})
    }
    build({root,k,obstacle,clock,map,materials,random,animate:fn=>events.push(fn)})
    k.finish()
    const ao=new T.InstancedMesh(contact,shade,feet.length)
    const pool=new T.InstancedMesh(contact,spill,feet.length)
    for(const [j,{u,v,r}] of feet.entries()){
      const d=r*4.1
      ao.setMatrixAt(j,new T.Matrix4().makeScale(d,1,d).setPosition(u,.018,v))
      pool.setMatrixAt(j,new T.Matrix4().makeScale(d*1.66,1,d*1.66).setPosition(u,.024,v))
      pool.setColorAt(j,new T.Color([cyan,pink,iris,cyan,iris][i]).multiplyScalar(.21))
    }
    root.add(ao,pool)
    let lit=0,prev=0,seen
    updates.push((t,visited)=>{
      const target=visited?.has(i)?1:0
      // The harp's first note runs out along the boughs of the World Tree.
      if(i===2){if(seen===0&&target&&!still)pluck.value=t;seen=target}
      lit=t===0?target:lit+(target-lit)*(1-Math.exp(-3*Math.max(0,t-prev)))
      prev=t
      const age=since(touched,i,t)
      for(const event of events)event(t,lit,age)
    })
  }
  return (t,visited)=>{for(const update of updates)update(t,visited)}
}
