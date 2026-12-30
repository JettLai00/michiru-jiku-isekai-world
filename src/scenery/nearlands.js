// The old trade route. Repeated details are collected into coloured meshes
// per material, leaving independent pivots only where something moves.
import * as T from 'three'
import {ground,trail,clearing,random,roads} from '../route.js'
import {wet} from './deep.js'
import {butterfly,wings,fish,finned} from '../cast/critters.js'
const {sin,cos,PI}=Math,tau=PI*2
const point=(...p)=>new T.Vector3(...p)
const brass=0xefaf48,blue=0x1f4471,ivory=0xffe9bf,umber=0x642f25,red=0xcb3c2c

function workshop(){
  const positions=[],indices=[],colors=[],palette=new Map()
  function face(c,...points){
    if(!palette.has(c))palette.set(c,new T.Color(c))
    const {r,g,b}=palette.get(c),k=positions.length/3
    for(const p of points){
      positions.push(p.x,p.y,p.z)
      colors.push(r,g,b)
    }
    for(let j=2;j<points.length;j++)indices.push(k,k+j-1,k+j)
  }
  function join(c,a,b){
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length
      face(Array.isArray(c)?c[j%c.length]:c,a[j],a[k],b[k],b[j])
    }
  }
  function lathe(p,n,rings,lid=true){
    let last
    for(const [h,r,c] of rings){
      const row=Array.from({length:n},(_,i)=>p(r*sin(i*tau/n),h,r*cos(i*tau/n)))
      if(last)join(c,last,row)
      last=row
    }
    if(lid)face(rings[rings.length-1][2],...last)
  }
  function beam(c,a,b,r,s=r,n=5){
    const dir=b.clone().sub(a).normalize()
    const u=point(0,1,0)
    if(Math.abs(dir.y)>.98)u.set(0,0,1)
    u.cross(dir).normalize()
    const v=dir.clone().cross(u)
    const ring=(p,w)=>Array.from({length:n},(_,i)=>p.clone().addScaledVector(u,w*cos(i*tau/n)).addScaledVector(v,w*sin(i*tau/n)))
    const A=ring(a,r),B=ring(b,s)
    join(c,A,B)
    face(c,...A.reverse())
    face(c,...B)
  }
  function mesh(scene,name,{shadow=false,count=0}={}){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    const obj=count?new T.InstancedMesh(g,m,count):new T.Mesh(g,m)
    obj.name=name
    obj.castShadow=shadow
    obj.receiveShadow=true
    scene.add(obj)
    return obj
  }
  return {face,join,lathe,beam,mesh}
}
function frame(x,y,z,s=1,a=0){
  const c=s*cos(a),d=s*sin(a)
  return (u,h,v)=>point(x+c*u+d*v,y+s*h,z+c*v-d*u)
}

function aster({scene,block}){
  const {face,lathe,beam,mesh}=workshop(),sails=[]
  // The mill at the fork and its sister on the opposite bank. Sail spars
  // turn in front of the stone so the low blade clears the swept balcony.
  for(const [x,z,s,a] of [[14.5,21,1,-.37],[-19.9,36,.795,.48]]){
    const y=ground(x,z),p=frame(x,y,z,s,a)
    block(x,z,2.46*s)
    lathe(p,16,[[-3,2.55],[.54,2.48,0x76616a],[.73,2.44,0xc98961],
      [3.86,2.05,ivory],[4.18,2.45,umber],[4.29,2.4,brass],
      [4.31,1.94,umber],[8.48,1.68,0xffe3bb],[8.7,2.04,umber],
      [8.83,2.07,brass],[9.5,1.51,red],[9.62,1.59,0x8d2928],
      [10.06,1.06,0xe14e2f],[10.14,1.15,0xa32f29],[10.9,.24,0xd34423],
      [11,.265,brass],[11.68,.03,brass]])
    for(let i=0;i<16;i++){
      const dir=i*tau/16
      const w=(r,h,t=0)=>p(r*sin(dir)+t*cos(dir),h,r*cos(dir)-t*sin(dir))
      beam(umber,w(2.31,4.2),w(2.31,5.03),.054*s)
      const end=p(2.31*sin(dir+tau/16),5,2.31*cos(dir+tau/16))
      beam(umber,w(2.31,5),end,.068*s)
      beam(0x99452d,w(2.01,4.28),w(1.77,8.6),.085*s)
      if(i%2)continue
      for(const h of [1.94,6.42]){
        const r=h>4?1.9:2.35
        const H=h<4&&i===0?-1:h-.48
        const window=(t,v)=>w(r-(v-h)*.1,v,t)
        face(0x312036,window(-.26,H),window(.26,H),window(.26,h+.35),window(0,h+.59),window(-.26,h+.35))
        beam(0xa64729,window(-.33,H),window(.33,H),s*.085)
        beam(brass,window(0,H),window(0,h+.52),s*.037)
        beam(brass,window(-.26,h+.09),window(.26,h+.09),s*.037)
      }
    }
    beam(umber,p(0,8,1.39),p(0,8,2.81),.264*s,.222*s,10)
    const wheel=workshop()
    for(let i=0;i<4;i++){
      const d=i*PI*.5
      const q=(r,t=0,h=0)=>point(r*cos(d)-t*sin(d),r*sin(d)+t*cos(d),h)
      wheel.beam(umber,q(0),q(6.29),.112,.07)
      for(let j=0;j<9;j++){
        const u=1.22+j*.55,v=u+.55
        const edge=r=>q(r,.55+r*.147,.023*r)
        wheel.face(j===6||j===8?red:ivory,q(u),q(v),edge(v),edge(u))
        wheel.beam(umber,q(v),edge(v),.038,.034,4)
        wheel.beam(0xaa6238,edge(u),edge(v),.044,.037,4)
      }
    }
    wheel.beam(brass,point(0,0,-.26),point(0,0,.31),.46,.382,12)
    wheel.beam(blue,point(0,0,.31),point(0,0,.45),.25,.14,10)
    const sail=wheel.mesh(scene,'Canvas and red reef bands')
    sail.position.copy(p(0,8,2.76))
    sail.rotation.order='YXZ'
    sail.rotation.y=a;sail.scale.setScalar(s)
    sails.push(sail)
  }
  // Alpine pasture fencing. Stake lengths follow the slope individually.
  const ivy=random(437)
  for(const line of [
    [[3.25,69.6],[5.44,69],[7.15,67.8],[8.9,66.5]],
    [[-3,69.1],[-4.78,69.7],[-6.96,69.1]],
    [[7.2,37],[9.4,36.6],[11.54,36],[13.6,35.2],[15.61,34.28]],
    [[-21.1,8],[-23.1,7],[-25.1,6],[-27.1,5]],
    [[17.53,-10],[19.6,-9],[21.64,-8],[23.56,-6.95]]
  ]){
    let prev
    for(const [x,z] of line){
      const lean=ivy()*.12-.06,extra=ivy()*.16
      const stake=frame(x,ground(x,z),z,1,x)
      const p=(u,h,v)=>stake(u+h*lean,h+extra*h,v)
      block(x,z,.12)
      lathe(p,6,[[-.19,.132],[.78,.103,0x834626],[.8,.112,0xae7337],[.85,.111,0x402e36],
        [.87,.108,0xe6aa56],[.956,.104,umber],[.985,.089,0xde9353]])
      for(const h of [.36,.724]){
        const v=p(0,h,0)
        beam(0x422832,v,v.clone().add(point(0,0,.12)),.037,.033,7)
        beam(brass,v.clone().add(point(0,0,.12)),v.clone().add(point(0,0,.132)),.022,.016)
      }
      if(prev){
        for(const h of [.36,.724]){
          beam(0x985532,prev(0,h,0),p(0,h,0),.072,.066,5)
          beam(0xc17d44,prev(0,h+.056,0),p(0,h+.056,0),.025,.02,4)
        }
        const mid=prev(0,.53,0).lerp(p(0,.53,0),.5)
        block(mid.x,mid.z,.83)
        if(z>60||ivy()>.56){
          // Fold leaves along the central vein, clustered near each stake.
          const start=p(0,.72,0),end=prev(0,.72,0)
          const vine=(t,a)=>start.clone().lerp(end,t).add(point(0,.084*sin(a),.043+.078*cos(a)))
          for(let i=0;i<17;i++){
            const t=i*.042,a=t*24
            const base=vine(t,a)
            beam(0x3d661e,base,vine(t+.042,a+1.008),.013,.012,3)
            for(let j=0;j<2;j++){
              const d=ivy()*tau,b=i<4?.136:.111
              const q=(k,h,w)=>base.clone().add(point(b*(sin(d)*k+cos(d)*w),h*b,b*(cos(d)*k-sin(d)*w+.48)))
              const tip=q(1.27,ivy()*1.82-1.21,0),vein=q(.66,.15,0)
              for(const side of [-1,1]){
                const c=side===1?0x87b349:0x518333,corner=q(.56,.07,side*.51)
                face(c,base,q(.14,-.035,side*.45),corner,vein)
                face(c,vein,corner,tip)
              }
            }
          }
        }
      }
      prev=p
    }
  }
  mesh(scene,'Dawnrise flour mills and hazel rails',{shadow:true})
  return t=>sails.forEach((s,i)=>s.rotation.z=.67+i*1.03+t*(.152+i*.037))
}

function sunreach({scene,block}){
  const {lathe,beam,face,mesh}=workshop()
  // Brass horizon observatories crowned with open solar rings. Match the
  // actual heights of the suspended islands in the sunset panorama.
  const tile=0x246b76,dark=0x562d41
  for(const [x,y,z,s] of [[92,46,-117,1],[-134,43,-146,.73],[-178,76,30,1.12],[93,79,110,.74],[23,34,176,.92]]){
    const p=frame(x,y,z,s)
    lathe(p,16,[[-1,10],[6,9,dark],[7,9.6,brass],[8.4,8.9,ivory],[8.5,7.31,brass],
      [15.8,7.3,0x6d3541],[16,8.5,brass],[17,9.48,dark],[17.5,9.65,brass],
      [19.3,8.2,tile],[21.53,7.7,tile],[24,6.69,tile],[26.5,4.15,tile],
      [28,.93,brass],[29.45,.6,brass]])
    for(let i=0;i<16;i++){
      const a=i*tau/16
      const w=(r,h)=>p(sin(a)*r,h,cos(a)*r)
      beam(ivory,w(7.72,7.4),w(7.72,16.39),s*.43,s*.32,6)
      if(i%2)continue
      let prev=w(9.64,17.6)
      for(const [r,h] of [[8.3,19.3],[7.81,21.58],[6.8,24],[4.22,26.58],[.93,28]]){
        beam(brass,prev,w(r,h),.166*s)
        prev=w(r,h)
      }
    }
    const ring=(i,r)=>p(r*cos(i*tau/28),36+r*sin(i*tau/28),r*.37*cos(i*tau/28))
    for(let i=0;i<28;i++){
      beam(brass,ring(i,7),ring(i+1,7),s*.34)
      beam(dark,ring(i,5.83),ring(i+1,5.83),s*.18)
      if(i%2===0)beam(brass,ring(i,5.83),ring(i,i%7===0?9.7:7.35),s*.42,s*.09)
    }
    lathe(p,8,[[32,.09],[36,1.77,brass],[40,.08,ivory]])
  }
  // Wind chimes in the five colours stitched on the bell keeper's ribbon.
  for(const [x,z] of [[3.3,67],[-4.6,56],[-27,26],[29,22],[-64,10],[-19,-47],[13,-22],[48,-15]]){
    if(trail(x,z)<1.9||ground(x,z)<2)continue
    block(x,z,.16)
    const p=frame(x,ground(x,z),z,1,x*.064)
    lathe(p,8,[[-.39,.2],[.38,.17,dark],[.44,.194,brass],[.67,.11,tile],[2.64,.066,umber],
      [2.69,.1,brass],[2.8,.08,red],[3,.04,brass],[3.18,.12,brass],[3.42,.01,brass]])
    beam(umber,p(-.33,2.76,0),p(1.11,2.76,0),.053)
    beam(brass,p(0,2.16,0),p(.61,2.75,0),.028)
    for(let i=0;i<5;i++){
      const u=.27+i*.187,h=1.6+.24*sin(i*1.41)
      beam(dark,p(u,2.76,0),p(u,2.4,0),.011,.01,3)
      beam(brass,p(u,h,0),p(u,2.43,0),.059,.042)
      beam(dark,p(u,h,0),p(u,h+.047,0),.063)
    }
    face(red,p(-.28,2.74,0),p(-.08,2.74,0),p(-.14,1.87,.09),p(-.29,1.68,.1))
    face(brass,p(-.27,2.35,.06),p(-.18,2.52,.06),p(-.117,2.35,.06),p(-.2,2.18,.06))
  }
  mesh(scene,'Solstice observatories and roadside chimes',{shadow:true})
}

function skysea({scene}){
  // Slow trading convoy, travelling along an outer ellipse clear of the
  // bridges and the mother tidewing. Ribbed silk gasbags above clinker hulls.
  const {beam,join,mesh,face}=workshop()
  const circle=(x,r)=>Array.from({length:20},(_,j)=>point(x,1.1*r*sin(j*tau/20),r*cos(j*tau/20)))
  let prev
  for(const [x,r,tint] of [[-13,.24],[-11,1.6,brass],[-9,3,blue],[-8.68,3.17,brass],
    [-5.24,4.14,ivory],[-5,4.19,brass],[0,4.61,ivory],[5,4.15,ivory],
    [5.28,4.07,brass],[8.59,3,ivory],[8.86,2.85,brass],[10.7,1.06,red],[11,.04,brass]]){
    const ring=circle(x,r)
    if(prev)join(tint===ivory?[ivory,ivory,red,red,ivory]:tint,prev,ring)
    prev=ring
  }
  const hull=(y,r)=>Array.from({length:16},(_,j)=>{
    const a=j*tau/16
    return point(7.65*r*sin(a),y+.93*Math.pow(sin(a),6),1.73*r*cos(a))
  })
  join(0x622d24,hull(-10,.22),hull(-8,.93))
  join(brass,hull(-8,.93),hull(-7.72,.95))
  join(blue,hull(-7.72,.95),hull(-7.19,1))
  join(brass,hull(-7.19,1),hull(-7.05,1))
  face(umber,...hull(-7.05,1))
  for(const side of [-1,1]){
    for(const x of [-5,0,5]){
      beam(umber,point(x,-7,1.1*side),point(x,-2,3.9*side),.075)
    }
    for(let i=-3;i<=3;i++){
      const z=Math.sqrt(1-(i/4)**2)
      beam(brass,point(i*1.4,-8.35,z*side),point(i*1.4,-8.35,(z+.52)*side),.21)
    }
    for(let j=0;j<2;j++){
      const v=(x,h)=>j?point(x,h*side,0):point(x,0,h*side)
      face(blue,v(-8,2.1),v(-12,4.37),v(-14,4.37),v(-12,0))
      face(brass,v(-12,4.37),v(-14,4.37),v(-14.4,4.75),v(-12.1,4.75))
    }
  }
  const fleet=mesh(scene,'Silk traders of Skysea',{count:5}),pivot=new T.Object3D()
  fleet.frustumCulled=false
  const route=[[.31,61,.68],[-.69,70,.55],[1.73,67,.54],[2.61,79,.92],[-2.24,65,.62]]
  return t=>{
    for(let i=0;i<route.length;i++){
      const [start,h,s]=route[i],a=start+.009*t
      pivot.position.set(109*sin(a),h+1.24*cos(.32*t+i),-117*cos(a))
      pivot.rotation.set(.04*sin(t*.58+i),-a,.046*cos(.49*t+i),'YXZ')
      pivot.scale.setScalar(s)
      pivot.updateMatrix()
      fleet.setMatrixAt(i,pivot.matrix)
    }
    fleet.instanceMatrix.needsUpdate=true
  }
}

// Read the path graph itself so the verge continues to lead the eye between
// discoveries. A separate seed keeps new plants independent of collision data.
function gardens({scene,mobile},region){
  const r=random(44221+region),buds=workshop(),roots=workshop()
  const night=region===2,deep=region===4
  function mooncap(p,detailed){
    const [shadow,silk,edge,spot]=r()<.42?[0x492772,0xad449d,0xe595ef,0xffdebe]:
      [0x213e70,0x177f9a,0x5fe9df,0xbbfdeb]
    const ratio=.72+.29*r(),angle=.36*r()-.21,bend=.081*r()
    const stem=(x,h,z)=>p(x+bend*sin(h*4.5),h,z)
    roots.lathe(stem,6,[[-.11,.108],[.14,.089,0x484183],[.4,.047,0x7675a4],
      [.626,.061,0x7aa1bc],[.69,.11,0x96bbc6],[.73,.071,0xdcdfcb],[.803,.069,0xd5b7ff]])
    const n=detailed?16:9
    const q=(a,w,h)=>p(w*ratio*sin(a),h+angle*w*sin(a),w*ratio*cos(a))
    const ring=(w,h)=>Array.from({length:n},(_,i)=>q(i*tau/n,w,h))
    const inside=ring(.052,.78),rim=ring(.358,.692),lip=ring(.363,.717)
    buds.join([shadow,silk],inside,rim)
    buds.join(edge,rim,lip)
    let row=lip
    const rise=.21+r()*.12
    // Bell-shaped hood. The coloured band follows the lowest scallop.
    const hood=(a,u)=>q(a,.363*cos(u),.717+rise*sin(u)**1.46)
    for(let j=1;j<=4;j++){
      const next=Array.from({length:n},(_,i)=>hood(i*tau/n,j*.38))
      buds.join(j===4?shadow:silk,row,next)
      row=next
    }
    buds.face(shadow,...row)
    if(!detailed)return
    for(let i=0;i<n;i++){
      const a=i*tau/n
      buds.face(edge,inside[i],rim[i],q(a+.061,.34,.686))
      if(i%2)continue
      // Set the flecks on the same domed profile, slightly above its facets.
      const u=.55+r()*.63,w=.043+r()*.09
      const mark=(a,u)=>hood(a,u).add(point(0,.003,0))
      buds.face(spot,...Array.from({length:6},(_,k)=>mark(a+1.36*w*cos(k*tau/6),u+w*sin(k*tau/6))))
    }
  }
  function poppy(p){
    const pigment=region===1?[0xe76b32,0xffa637,0xffdc75]:r()<.58?[0xb63136,0xf54d2c,0xff8965]:[0x9a7ec5,0xe2dfff,0xfefaff]
    const lift=.58+.16*r(),lean=.018+r()*.14,tilt=.31+r()*.46
    roots.beam(0x528536,p(0,-.065,0),p(lean*.2,.34,0),.009,.008,3)
    roots.beam(0x649736,p(lean*.2,.34,0),p(lean,lift+.019,0),.008,.006,3)
    for(let j=0;j<6;j++){
      const a=j*tau/6
      const q=(u,v,h)=>{
        const z=u*cos(a)-v*sin(a)
        return p(lean+u*sin(a)+v*cos(a),lift+h-z*sin(tilt),z*cos(tilt)+h*sin(tilt))
      }
      const l=q(.062,-.039,.016),b=q(.062,.039,.016)
      const tip=q(.124,0,.053+.018*r()),mid=q(.096,0,.026)
      buds.face(pigment[0],q(0,0,0),l,b)
      buds.face(pigment[1],l,b,mid)
      buds.face(pigment[2],l,q(.103,-.05,.043),q(.124,-.027,.051),tip,mid)
      buds.face(pigment[j%2+1],b,q(.102,.051,.041),q(.121,.026,.056),tip,mid)
      const h=.08+j*.067
      const center=h<.34?.2*(h+.065)/.405:.2+.8*(h-.34)/(lift+.019-.34)
      const leaf=(u,v,H)=>p(lean*center+u*sin(a)+v*cos(a),h+H,u*cos(a)-v*sin(a))
      for(const side of [-1,1]){
        roots.face(side<0?0x407b29:0x77a63a,leaf(0,0,0),leaf(.087,.039*side,.042),
          leaf(.187,0,.091),leaf(.104,0,.068))
      }
    }
    buds.beam(0xed8b15,p(lean,lift,0),p(lean,lift+.027,.009),.037,.03,8)
    buds.beam(0xffde63,p(lean,lift+.026,.009),p(lean,lift+.036,.011),.026,.021,6)
  }
  function shell(p){
    if(r()<.48){
      for(let j=0;j<5;j++){
        const a=j*tau/5
        const q=(u,v,h)=>p(u*sin(a)+v*cos(a),h,u*cos(a)-v*sin(a))
        const tip=q(.355,0,-.011),elbow=q(.147,0,.059),middle=q(0,0,.077)
        for(const side of [-1,1]){
          const c=side===1?0xfa7543:0xff985d,notch=q(.092,.069*side,-.018)
          const foot=q(.199,.041*side,-.014)
          buds.face(c,middle,notch,elbow)
          buds.face(c,elbow,notch,foot,tip)
        }
        buds.face(0xffddac,q(.047,-.016,.074),q(.047,.016,.074),q(.235,0,.036))
      }
    }else{
      const coral=r()<.52
      const shell=coral?0xffb5a3:0x8d7ab5,light=coral?0xffdcc0:0xb8c8df
      // Radial flutes meet at a buried hinge. Sink the entire lip into
      // the seabed, so no freestanding side triangles appear on slopes.
      const q=(a,d,h)=>p(d*sin(.198*a),h,d*cos(.198*a))
      for(let j=-5;j<5;j++){
        const hinge=p(0,-.016,0),l=q(j,.166,.067),m=q(j+.5,.18,.093),u=q(j+1,.166,.067)
        const a=q(j,.28,-.026),b=q(j+.5,.31,-.013),c=q(j+1,.28,-.026)
        buds.face(shell,hinge,l,m)
        buds.face(light,hinge,m,u)
        buds.face(shell,l,a,b,m)
        buds.face(light,m,b,c,u)
      }
    }
  }
  function cluster(x,z,scale){
    for(let i=0;i<(deep?2:night||mobile?3:5);i++){
      const u=x+i*.17*cos(i*2.4),v=z+i*.17*sin(i*2.4)
      const y=ground(u,v),s=(i?.41+.51*r():1)*scale
      if(y<1||clearing(u,v)<4.36||trail(u,v)<(deep?.88:1.47))continue
      if(Math.abs(ground(u+.3,v)-y)+Math.abs(ground(u,v+.3)-y)>.38)continue
      const p=frame(u,y,v,s,r()*tau)
      if(deep){
        // Match the tessellated floor, even on the shoulder of a bank.
        const draped=(a,b,c)=>{
          const q=p(a,b,c)
          q.y=ground(q.x,q.z)+b*s
          return q
        }
        shell(draped)
      }else if(night)mooncap(p,v>57&&Math.abs(u)<10)
      else poppy(p)
    }
  }
  for(const {points} of roads){
    for(let i=8;i<points.length-1;i+=Math.floor(12+16*r())){
      const a=points[i],b=points[i+1]
      const offset=(r()>.5?1:-1)*(deep?1.14+r()*.61:1.61+2.08*r())
      const d=offset/a.distanceTo(b)
      cluster(a.x+(b.z-a.z)*d,a.z+(a.x-b.x)*d,.51+r()*(night?.97:.45))
    }
  }
  const near=deep?[[-1.5,72.1],[1.65,71.4],[2.15,72.2],[-2.14,70],[1.33,68.8]]:[
    [-2.04,72.18],[2.39,72.3],[-2.47,70.46],[2.78,69.6],[-2.19,67.66],[3.2,66.6],
    [-4.92,64.18],[4.26,62.85],[-7.96,59.91],[2.98,58.6]]
  for(const [x,z] of near)cluster(x,z,night?.82:deep?.76:.92)
  if(!deep)roots.mesh(scene,'Verge foliage')
  const flora=buds.mesh(scene,deep?'Scallops and sun stars':night?'Moonlight caps':'Field poppies')
  if(night||deep){
    // Pigment still responds to moonlight and caustics. Only the pale
    // luminous freckles and thin rim on the caps reach full radiance.
    flora.material.customProgramCacheKey=()=>night?'moon-caps':'reef-shells'
    flora.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*${night?
          '(.27+.54*smoothstep(.22,.77,max(diffuseColor.r,diffuseColor.g)))':
          '.26'};`)
    }
  }
}

function wildlife({scene,clock,mobile,tex,web=null},region){
  const deep=region===4,night=region===2,r=random(5523+region)
  const animals=[]
  function group(x,z,count,scale){
    const baseY=ground(x,z)
    if(baseY<1)return
    for(let i=0;i<count;i++){
      const phase=r()*tau,h=deep?2+r()*1.89:.68+r()*.71
      animals.push({x,z,h,baseY,phase,radius:deep?1.8+r()*3.24:.34+.61*r(),s:scale*(.61+.46*r())})
    }
  }
  if(deep){
    group(.81,59,mobile?8:12,1.07)
    group(-6.1,54,12,1.32)
    group(0,34,21,1.86)
    group(-38,-24,23,1.87)
    group(31,7,24,1.64)
    group(44,-36,13,1.08)
  }else{
    group(2.97,68.5,3,.64)
    group(-3.64,66,3,.72)
    for(const {points} of roads)for(let i=24;i<points.length;i+=32){
      group(points[i].x+2.4,points[i].z,night?3:2,.67)
    }
  }
  // Shapes, markings and wing beats live with the other small animals.
  const kind=deep?'pennant':night?'lunar':'skipper'
  const skin=deep?finned(wet(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),{clock,tex},web,{caustic:.5,key:'pennant'}),kind,clock):wings(kind,clock)
  const body=new T.InstancedMesh(deep?fish(kind,!mobile):butterfly(kind,!mobile),skin,animals.length)
  body.name=deep?'Pennant fish':night?'Lunar moths':'Amber skippers'
  body.frustumCulled=false
  body.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(body)
  const o=new T.Object3D()
  return t=>{
    for(let i=0;i<animals.length;i++){
      const {x,z,h,baseY,phase,radius,s}=animals[i]
      const a=t*(deep?.32:1.16)+phase*(deep?.27:1)
      const u=x+radius*sin(a),v=z+radius*.59*cos(a)
      const floor=ground(u,v)
      const y=deep?Math.max(baseY+h+(z>52?2.11:.26),floor+1.21):floor+h
      o.position.set(u,y+.19*sin(.92*t+phase),v)
      o.rotation.set(.13*sin(a),Math.atan2(.59*sin(a),cos(a)),.12*cos(1.13*t+phase),'YXZ')
      o.scale.setScalar(s)
      o.updateMatrix()
      body.setMatrixAt(i,o.matrix)
    }
    body.instanceMatrix.needsUpdate=true
  }
}

export function nearlands(world,index){
  if(index<0||index>4)return
  if(index===3)return skysea(world)
  const mills=index===0&&aster(world)
  if(index===1)sunreach(world)
  gardens(world,index)
  const living=wildlife(world,index)
  return t=>{
    if(mills)mills(t)
    living(t)
  }
}
