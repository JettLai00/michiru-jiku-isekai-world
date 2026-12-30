import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {gates} from './network.js'
import {boulder,matter} from './road-forest.js'

// Scenic monuments sit in the land between the branches of each junction.
// All pieces are static and batched by shape within each district.
export function roadVistas({scene,ground,block,overland:f,mobile,tex,clock}){
  let seed=84731
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const {sin,cos,PI}=Math
  const round=mobile?12:20
  // Turned stone keeps a soft arris at each end instead of a knife edge.
  const turned=(profile,n)=>toCreasedNormals(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),n),.7)
  const shapes={
    volcano:caldera(mobile),
    box:new T.BoxGeometry(1,1,1),
    cone:turned([[0,-.5],[1,-.5],[.97,-.46],[0,.5]],round),
    spire:turned([[0,-.5],[1,-.5],[1.02,-.46],[.66,-.24],[.36,.06],[.13,.36],[0,.5]],round),
    shaft:turned([[0,-.5],[.96,-.5],[1,-.48],[.94,0],[.84,.48],[.8,.5],[0,.5]],round),
    rod:new T.CylinderGeometry(.82,1,1,6,1,true),
    rock:boulder(311,mobile?2:4,{squash:.9}),
    gem:toCreasedNormals(new T.OctahedronGeometry(1),.1),
    ring:new T.TorusGeometry(1,.058,mobile?5:8,mobile?28:56),
  }
  const mat=masonry(tex)
  const dummy=new T.Object3D(),col=new T.Color()
  const palettes=[
    [0xe5ca92,0xffcc53,0x5acac9], [0xba7149,0xf6bc5d,0xffe497],
    [0x765d93,0xc29bdd,0x91dcec], [0x697fa2,0xa4daeb,0xe5fbff],
    [0x517893,0x78dfd4,0x8fdafa], [0x566b86,0xb7baca,0x61b7e8],
    [0xabb56c,0xe1c66c,0xa0e5b2], [0x59618a,0xa59de3,0xd3c7ff],
    [0x392b42,0xa72e49,0xff604a], [0x69404a,0xc45039,0xffa349],
    [0x9f7650,0xf3b95c,0xffe0a1], [0x859bb4,0xa0ebe5,0xd1a0ec],
    [0xb47f8c,0xf3abc2,0xffdfb9], [0x547c6d,0xa6cf82,0xd5e8a8]
  ]
  const roots=[],flags=[],grey=new T.Color(0x89847b)
  f.monuments=[]
  for(const g of gates){
    let best=-Infinity,anchor
    // Prefer dry sites with room for the whole monument. Sampling the
    // footprint avoids placing a central foundation across a branch.
    for(let j=0;j<96;j++){
      const a=j*2.39996323,r=17+Math.floor(j/24)*6
      const x=g.x+cos(a)*r,z=g.z+sin(a)*r
      let clearance=Infinity
      for(let k=0;k<12;k++){
        const b=k*PI/6,xx=x+cos(b)*8,zz=z+sin(b)*8
        clearance=Math.min(clearance,f.road[f.cell(xx,zz)],ground(xx,zz)*2)
      }
      const score=clearance-r*.025
      if(score>best){best=score;anchor={x,z}}
    }
    const {x,z}=anchor,y=ground(x,z),[paint,trim,glow]=palettes[g.id]
    // Quarried stone with a memory of the district's pigment.
    const stone=col.set(paint).lerp(grey,.45).getHex()
    f.monuments.push({x,z,y})
    const batches=new Map()
    function part(kind,c,dx,dy,dz,sx,sy,sz,rx=0,ry=0,rz=0){
      const lit=(g.id===8&&c===0xffa54a)||(g.id===9&&c===0xff7724)||
        ([2,7,10,11,13].includes(g.id)&&c===glow)
      if(kind==='shaft'&&Math.max(sx,sz)<.24)kind='rod'
      const key=kind+(lit?':lit':kind==='volcano'||kind==='rock'?':raw':c===stone?':laid':'')
      if(!batches.has(key))batches.set(key,[])
      batches.get(key).push({c,p:[x+dx,y+dy,z+dz],s:[sx,sy,sz],r:[rx,ry,rz]})
    }
    const box=(c,a,b,d,w,h,l,rx=0,ry=0,rz=0)=>part('box',c,a,b,d,w,h,l,rx,ry,rz)
    const shaft=(c,a,b,d,r,h)=>part('shaft',c,a,b,d,r,h,r)
    const cone=(c,a,b,d,r,h)=>part('cone',c,a,b,d,r,h,r)
    const gem=(c,a,b,d,w,h)=>part('gem',c,a,b,d,w,h,w)
    const ring=(c,a,b,d,r,rx=0,ry=0,rz=0)=>part('ring',c,a,b,d,r,r,r,rx,ry,rz)
    // Low plinths mark the ground without closing the monument.
    shaft(stone,0,-5.3,0,7.2,11)
    shaft(stone,0,.1,0,6.5,1)
    part('ring',trim,0,.6,0,5.05,5.05,1.1,PI/2)
    // Keep the landing surface above the sculpture when crossing in
    // flight. The broken castle has a separate collider for each tower.
    const cap=[11,7,16,21,11,13,12,15,1,13,15,21,13,17][g.id]
    block(x,z,5.5,cap)
    function rod(c,A,B,r){
      const v=new T.Vector3(...B).sub(new T.Vector3(...A))
      const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()))
      part('shaft',c,(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,r,v.length(),r,e.x,e.y,e.z)
    }
    function wheel(cx,cy,cz,r){
      ring(stone,cx,cy,cz,r)
      ring(trim,cx,cy,cz+.13,r*.82)
      gem(glow,cx,cy,cz+.2,r*.15,r*.18)
      for(let j=0;j<8;j++){
        const a=j*PI/4
        rod(trim,[cx,cy,cz],[cx+cos(a)*r*.83,cy+sin(a)*r*.83,cz],r*.045)
        box(stone,cx+cos(a)*r,cy+sin(a)*r,cz,r*.23,r*.23,r*.22,0,0,a)
      }
    }
    if(g.id===0){
      // Lake Aster: nested armillary rings and radial meridians.
      shaft(stone,0,1.3,0,1.5,1.5)
      gem(glow,0,6.3,0,.85,1.4)
      for(let j=0;j<3;j++)ring(trim,0,6.4,0,4.5-j*.45,j*.65,j*PI/3,0)
      for(let j=0;j<12;j++){
        const a=j*PI/6
        gem(glow,cos(a)*4.7,6.4+sin(a)*4.7,0,.15,.3)
      }
    }else if(g.id===8){
      // A broken outer court surrounds a towering, ribbed central spire.
      const dark=0x211b31, brass=0xd59a55, window=0xffa54a
      function turret(xx,zz,h,r){
        shaft(stone,xx,h/2+.8,zz,r,h)
        block(x+xx,z+zz,r*1.18,h+7)
        for(const level of [.12,.48,.78,.99]){
          shaft(brass,xx,.8+h*level,zz,r*(1.17-.16*level),.21)
        }
        for(let k=0;k<8;k++){
          const a=k*PI/4,dx=cos(a),dz=sin(a)
          rod(brass,[xx+dx*r*.98,1,zz+dz*r*.98],[xx+dx*r*.81,h+.7,zz+dz*r*.81],.065)
          for(const t of [.28,.63,.87]){
            const rr=r*(1-.18*t)+.048
            box(dark,xx+dx*rr,.8+h*t,zz+dz*rr,.44,h*.13,.17,0,PI/2-a)
            box(window,xx+dx*(rr+.095),.8+h*t,zz+dz*(rr+.095),.17,h*.1,.09,0,PI/2-a)
          }
        }
        part('spire',dark,xx,h+3.6,zz,r*1.22,6,r*1.22)
        shaft(brass,xx,h+.79,zz,r*1.28,.22)
        for(let k=0;k<6;k++){
          const a=k*PI/3
          rod(brass,[xx+cos(a)*r*1.12,h+.85,zz+sin(a)*r*1.12],[xx,h+6.4,zz],.045)
        }
        gem(brass,xx,h+6.8,zz,.21,.8)
      }
      turret(0,0,31,2.05)
      for(let j=0;j<6;j++){
        const a=j*PI/3,xx=cos(a)*4.15,zz=sin(a)*4.15,h=11+(j%3)*3.3
        turret(xx,zz,h,.92)
        const b=(j+1)*PI/3,tx=cos(b)*4.15,tz=sin(b)*4.15
        if(j!==1){
          const yaw=Math.atan2(-(tz-zz),tx-xx)
          box(stone,(xx+tx)/2,4,(zz+tz)/2,Math.hypot(tx-xx,tz-zz),6,.72,0,yaw)
          box(brass,(xx+tx)/2,7,(zz+tz)/2,Math.hypot(tx-xx,tz-zz),.22,.8,0,yaw)
          for(let k=1;k<4;k++)box(stone,xx+(tx-xx)*k/4,7.5,zz+(tz-zz)*k/4,.52,.8,.7,0,yaw)
        }
        flags.push([x+xx,y+h-1.3,z+zz,j*1.7])
      }
    }else if(g.id===9){
      // Dragonfall: a steep basalt caldera with fissures down its flanks.
      const basalt=0x49343d,hot=0xff7724
      part('volcano',basalt,0,6.5,0,5.6,13,5.6)
      shaft(hot,0,13.02,0,1.4,.14)
      ring(trim,0,13.05,0,1.45,PI/2)
      for(let j=0;j<9;j++){
        const a=(j+.5)*2*PI/9
        // Fissures wander down the gullies of the cone, half sunk in the rock.
        for(let k=j%2;k<9;k++){
          const t=k/9,tt=(k+1)/9
          const p=(u,ang)=>{const r=5.6*(.24+.76*(1-u)**1.35)*.975;return [cos(ang)*r,13*u,sin(ang)*r]}
          const w=q=>a+.09*sin(q*1.9+j)+.04*sin(q*4.1),A=p(t,w(k)),B=p(tt,w(k+1))
          const v=new T.Vector3(...B).sub(new T.Vector3(...A))
          const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()))
          part('shaft',hot,(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,.07+.09*t,v.length()*1.06,.07+.09*t,e.x,e.y,e.z)
        }
      }
      // Talus at the foot breaks the smooth cone into a fractured basalt ridge.
      for(let j=0;j<22;j++){
        const a=j*2.399963,r=3.8+rand()*1.65
        part('rock',j%3?basalt:stone,cos(a)*r,.8+rand()*1.3,sin(a)*r,
          .65+rand()*.8,.7+rand()*1.5,.7+rand()*.65,rand()*.6,a,rand()*.3)
      }
      for(let j=0;j<7;j++){
        const a=j*PI*2/7
        part('rock',hot,cos(a)*4.8,.78,sin(a)*4.8,.7,.12,.48,0,a,0)
        part('rock',basalt,cos(a+.13)*4.4,2.1,sin(a+.13)*4.4,.85,1.65,.85,.1,a,.3)
      }
    }else if(g.id===11){
      // Aurorafall: long glacial crystal fans, each with a smaller satellite.
      for(let j=0;j<8;j++){
        const a=j*PI/4,xx=cos(a)*3.1,zz=sin(a)*3.1,h=7+rand()*5
        part('shaft',stone,xx,h*.35,zz,.85,h*.7,.85,0,0,-.18*cos(a))
        part('cone',glow,xx+.35*cos(a),h*.85,zz,.81,h*.3,.81,0,0,-.18*cos(a))
      }
      part('shaft',trim,0,9,0,1.5,17,1.5)
      cone(glow,0,19,0,1.5,4)
    }else if(g.id===3){
      // Skysea: buoyant broken rock shelves.
      for(let j=0;j<7;j++){
        const a=j*PI*2/7,r=j===0?0:4
        const xx=cos(a)*r,zz=sin(a)*r,h=j===0?18:9+rand()*6
        part('rock',stone,xx,h,zz,2,1.2+rand(),1.8,0,a,0)
        part('cone',stone,xx,h-2.3,zz,1.15,3.3,1.15,PI)
        gem(glow,xx,h+1.5,zz,.35,1)
      }
      ring(trim,0,7,0,4.8,PI/2)
    }else if(g.id===1){
      // The shadow-casting gnomon rises out of a radial sunburst.
      ring(trim,0,.77,0,4.9,PI/2)
      for(let j=0;j<16;j++){
        const a=j*PI/8
        box(glow,cos(a)*4,.83,sin(a)*4,1.15,.16,.19,0,-a)
        rod(trim,[cos(a)*2.1,1,sin(a)*2.1],[cos(a)*3.2,1,sin(a)*3.2],.075)
      }
      shaft(stone,0,1.4,0,1.45,1.4)
      box(trim,0,3.7,0,.46,5.3,2.2,0,0,-.5)
      gem(glow,1.2,6,0,.45,.85)
    }else if(g.id===5){
      // Cobalt Line: a suspended lattice span between two enormous clock wheels.
      for(const xx of [-3.7,3.7]){
        shaft(stone,xx,1.1,0,.8,1.8)
        box(stone,xx,5.4,0,.7,9,.85)
        wheel(xx,8.4,0,2.05)
      }
      for(const zz of [-.9,.9]){
        rod(trim,[-4,4,zz],[4,4,zz],.17)
        rod(trim,[-4,6.5,zz],[4,6.5,zz],.16)
        for(let j=0;j<4;j++){
          const xx=-4+j*2
          rod(stone,[xx,4,zz],[xx+2,6.5,zz],.14)
          rod(stone,[xx,6.5,zz],[xx+2,4,zz],.14)
        }
      }
      box(stone,0,4,0,8,.32,2.2)
      wheel(0,10.5,0,2.2)
      rod(trim,[-3.7,8.4,0],[0,10.5,0],.13)
      rod(trim,[3.7,8.4,0],[0,10.5,0],.13)
    }else if(g.id===7){
      // Starwatch: concentric inclined celestial orbits around a luminous star.
      shaft(stone,0,1.4,0,1.65,2)
      shaft(trim,0,3,0,1.1,.35)
      rod(stone,[0,3,0],[0,9,0],.48)
      ring(trim,0,10,0,4.5,.3,.1)
      ring(trim,0,10,0,3.5,1.1,.7)
      ring(trim,0,10,0,2.7,.1,1)
      gem(glow,0,10,0,1.15,1.85)
      for(let j=0;j<6;j++){
        const a=j*PI/3
        gem(glow,cos(a)*4.45,10+sin(a)*4.45,0,.28,.48)
      }
    }else if(g.id===10){
      // Lanternwick: a rising procession of suspended festival lights.
      const tops=[]
      for(let j=0;j<4;j++){
        const xx=-4.2+j*2.8,h=7+j*2.35
        shaft(stone,xx,1,0,.52,1.2)
        rod(stone,[xx,1,0],[xx,h,0],.19)
        shaft(trim,xx,h-.55,0,.33,.22)
        tops.push([xx,h,0])
      }
      for(let j=0;j<3;j++){
        const A=tops[j],B=tops[j+1]
        rod(trim,A,B,.09)
        for(let k=1;k<=2;k++){
          const t=k/3,xx=A[0]+(B[0]-A[0])*t,yy=A[1]+(B[1]-A[1])*t
          rod(trim,[xx,yy,0],[xx,yy-1.1,0],.055)
          gem(glow,xx,yy-1.85,0,.59,.8)
          cone(trim,xx,yy-1.13,0,.69,.55)
          ring(trim,xx,yy-1.48,0,.51,PI/2)
          ring(trim,xx,yy-2.18,0,.47,PI/2)
          cone(trim,xx,yy-2.6,0,.3,.42)
          for(let m=0;m<4;m++){
            const a=m*PI/2
            rod(trim,[xx+cos(a)*.5,yy-1.48,sin(a)*.5],
              [xx+cos(a)*.46,yy-2.18,sin(a)*.46],.035)
          }
        }
      }
      for(const [xx,yy] of tops)gem(glow,xx,yy+.42,0,.32,.58)
    }else if(g.id===13){
      // Starleaf: an open illuminated folio on a carved sloping lectern.
      shaft(stone,0,1.3,0,2,1.5)
      shaft(trim,0,2.05,0,1.6,.24)
      rod(stone,[0,2.1,0],[0,5.7,0],.8)
      box(stone,0,5.5,0,6.9,.45,4.7,.38)
      // Each page block is a solid wedge-like stack, with inset gilt edges.
      for(const s of [-1,1]){
        const ang=s*.26,rot=new T.Euler(.38,0,ang)
        const local=(u,v,w)=>new T.Vector3(u,v,w).applyEuler(rot).add(new T.Vector3(s*1.72,6.05,0))
        function page(c,u,v,w,ww,hh,dd){
          const p=local(u,v,w)
          box(c,p.x,p.y,p.z,ww,hh,dd,rot.x,rot.y,rot.z)
        }
        page(stone,0,-.32,0,3.65,.28,4.6)
        page(trim,0,-.13,0,3.45,.23,4.33)
        page(0xffdf9f,0,.08,0,3.35,.26,4.18)
        for(let k=0;k<7;k++)page(trim,0,.225,-1.57+k*.48,2.45-(k%3)*.26,.025,.045)
      }
      rod(trim,[0,5.8,-2.2],[0,6.5,2.2],.18)
      gem(glow,0,7,0,.36,.7)
      // Curled leaves unfurl behind the book's spine.
      for(let j=-2;j<=2;j++){
        const xx=j*1.55,yy=11+(2-Math.abs(j))*2
        const A=[0,5.8,-1.6],B=[xx*.3,yy-3,-2.8],C=[xx*.7,yy-1,-2.4]
        rod(trim,A,B,.12)
        rod(trim,B,C,.1)
        part('gem',glow,xx,yy,-2.4,.58,1.75,.46,0,0,-j*.24)
        rod(trim,C,[xx+sin(j)*.25,yy+.8,-2.4],.045)
      }
    }else{
      // Regional open stone formations. Each family has its own rhythm,
      // height profile, and crown, with carved collars and inlaid gems.
      const [count,height]=({2:[6,13],4:[4,8],6:[5,9],12:[7,10]})[g.id]
      for(let j=0;j<count;j++){
        const a=j*2*PI/count,xx=cos(a)*3.8,zz=sin(a)*3.8
        const h=height*(.72+.27*cos(a*2))
        shaft(stone,xx,.8+h/2,zz,.55,h)
        shaft(trim,xx,1.2,zz,.83,.36)
        shaft(trim,xx,h+.62,zz,.77,.36)
        gem(glow,xx,h+1.65,zz,.48,1.18)
        if(g.id===2)cone(trim,xx,h+2.6,zz,.27,1.7)
      }
      if(g.id!==2){
        ring(trim,0,height*.78,0,3.8,PI/2)
        gem(glow,0,height*.78,0,.65,1.4)
      }
      if(g.id===2){ // The Veil's fractured, leaning stone blades
        for(let j=0;j<5;j++){
          const a=j*PI*2/5
          part('shaft',stone,cos(a)*2.5,4,sin(a)*2.5,.52,7+rand()*4,.52,0,0,.2)
          gem(glow,cos(a)*2.5,9.5,sin(a)*2.5,.32,1.4)
        }
      }else if(g.id===4){ // Blue Deep's upright wave crests
        for(let j=-2;j<=2;j++){
          ring(glow,j*1.6,3.8+Math.cos(j*.65)*2,0,1.25,0,.3,0)
        }
      }else if(g.id===6){ // Crown Vale's coronet
        ring(trim,0,5.5,0,3.8,PI/2)
        for(let j=0;j<8;j++){
          const a=j*PI/4
          cone(trim,cos(a)*3.8,7.1,sin(a)*3.8,.48,3.1)
        }
      }else if(g.id===12){ // Hanamori's open blossom
        for(let j=0;j<7;j++){
          const a=j*PI*2/7
          part('gem',trim,cos(a)*2.4,5.5,sin(a)*2.4,.85,2.6,.85,0,0,-.3)
        }
      }
    }
    // Everything in one place becomes a single mesh.
    const p=[],n=[],rgb=[],kindOf=[],v=new T.Vector3(),turn=new T.Matrix3()
    for(const [key,items] of batches){
      const [kind,mode]=key.split(':'),shape=shapes[kind].index?shapes[kind].toNonIndexed():shapes[kind],a=shape.attributes
      for(const {c,p:at,s:size,r} of items){
        dummy.position.set(...at);dummy.scale.set(...size);dummy.rotation.set(...r);dummy.updateMatrix()
        turn.getNormalMatrix(dummy.matrix);col.set(c)
        for(let i=0;i<a.position.count;i++){
          v.fromBufferAttribute(a.position,i).applyMatrix4(dummy.matrix);p.push(v.x-x,v.y-y,v.z-z)
          v.fromBufferAttribute(a.normal,i).applyMatrix3(turn).normalize();n.push(v.x,v.y,v.z)
          rgb.push(col.r,col.g,col.b);kindOf.push(mode==='lit'?1:mode==='laid'?-1:mode==='raw'?-2:0)
        }
      }
      if(shape!==shapes[kind])shape.dispose()
    }
    const joined=new T.BufferGeometry()
    for(const [key,list,size] of [['position',p,3],['normal',n,3],['color',rgb,3],['glow',kindOf,1]])joined.setAttribute(key,new T.Float32BufferAttribute(list,size))
    const root=new T.Mesh(joined,mat)
    root.name='Monument '+g.id;root.position.set(x,y,z);root.castShadow=root.receiveShadow=true
    scene.add(root);roots.push({root,x,z})
  }
  for(const s of Object.values(shapes))s.dispose()
  // Six swallowtail banners in one cloth, bent by the wind in the shader.
  const cp=[],cw=[],ci=[]
  for(const [x,y,z,phase] of flags)for(let i=0;i<=9;i++)for(let j=0;j<=3;j++){
    const t=i/9,q=j/3,tail=t>.7?(t-.7)*2.2*(1-Math.abs(2*q-1)):0
    cp.push(x+(t*3.1-tail*.9),y-q*(2.4-t*.5)-t*.12,z);cw.push(t*3.1,phase,q)
    if(i&&j){const k=cp.length/3-1;ci.push(k-5,k-1,k,k-5,k,k-4)}
  }
  const cloth=new T.BufferGeometry();cloth.setAttribute('position',new T.Float32BufferAttribute(cp,3));cloth.setAttribute('sail',new T.Float32BufferAttribute(cw,3));cloth.setIndex(ci);cloth.computeVertexNormals()
  const banners=new T.Mesh(cloth,matter('banner',{vertexColors:false,color:0x9a2440,side:T.DoubleSide,uniforms:{gale:clock},vertexHead:'attribute vec3 sail;uniform float gale;varying vec3 vSail;',
    vertex:'vSail=sail;transformed.z+=sail.x*.17*sin(gale*2.8+sail.y-sail.x*1.9)+sail.x*.05*sin(gale*5.1-sail.x*3.4+sail.z*2.);transformed.y+=sail.x*.04*sin(gale*1.9+sail.y-sail.x);',
    head:'varying vec3 vSail;',paint:'float hem=smoothstep(.1,.06,min(vSail.z,1.-vSail.z));diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.2*sin(vSail.x*4.)),vec3(.62,.36,.12),hem);'}))
  banners.name='Castle banners';banners.castShadow=true;scene.add(banners)
  return (time,hero)=>{
    if(!hero)return
    for(const {root,x,z} of roots)root.visible=(hero.x-x)**2+(hero.z-z)**2<460**2
  }
}
// A cone with gullies, broken strata and a slumped lip.
function caldera(mobile){
  const n=mobile?28:52,m=mobile?9:16,p=[],ix=[]
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
    const t=j/m,a=i*Math.PI*2/n,gully=Math.sin(a*9+Math.sin(t*5)*.5)*.5+Math.sin(a*17+t*3)*.25
    const r=(.24+.76*(1-t)**1.35)*(1+gully*.085*(1-t*.5)+.02*Math.sin(t*40))
    p.push(Math.cos(a)*r,t-.5+(j===m?.02*Math.sin(a*5):0),Math.sin(a)*r)
    if(j){const k=(j-1)*n,e=(i+1)%n;ix.push(k+i,k+n+i,k+n+e,k+i,k+n+e,k+e)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals()
  return g
}
// Glow: 1 shines, 0 is metal or enamel, -1 is laid and weathered stone.
function masonry(tex){
  return matter('masonry',{side:T.DoubleSide,bump:.11,uniforms:{grit:{value:tex}},
    vertexHead:'attribute float glow;varying float vGlow;varying vec3 vAt,vUp,vLow;',
    vertex:'vGlow=glow;vAt=(modelMatrix*vec4(position,1.)).xyz;vUp=normal;vLow=position;',
    head:'varying float vGlow;varying vec3 vAt,vUp,vLow;uniform sampler2D grit;',
    paint:`float lit=step(.5,vGlow),laid=step(vGlow,-.5);vec3 w=abs(vUp);
      vec2 q=w.y>.6?vAt.xz:w.x>w.z?vAt.zy:vAt.xy;
      float a=texture2D(grit,q*.09).r,b=texture2D(grit,q*.47+.3).r,run=texture2D(grit,vec2(q.x*.35,q.y*.035)).r;
      // Courses about half a metre high, with staggered joints.
      float turn=atan(vLow.z,vLow.x)*length(vLow.xz);vec2 wall=vec2(w.y>.6?q.x:turn,w.y>.6?q.y:vAt.y)*vec2(.9,1.75);
      float row=floor(wall.y);vec2 cell=vec2(wall.x+.5*mod(row,2.)+.13*sin(row*7.),wall.y),e=abs(fract(cell)-.5);
      float px=max(fwidth(wall.x),fwidth(wall.y)),joint=smoothstep(.45-px*.5,.485,max(e.x,e.y))*laid*step(-1.5,vGlow)*(1.-smoothstep(.12,.4,px));
      float name=fract(sin(dot(floor(cell),vec2(12.99,78.23)))*43758.5);
      vec3 stone=diffuseColor.rgb*(.62+.34*a+.3*b)*mix(1.,.84+.3*name,1.-smoothstep(.12,.4,px));
      stone*=1.-.5*joint;stone*=mix(.72,1.,smoothstep(.36,.56,run+.12));
      float moss=smoothstep(.5,.72,a*.6+b*.25+.4*(1.-smoothstep(0.,4.5,vLow.y))+.18*vUp.y);
      stone=mix(stone,mix(vec3(.17,.21,.08),stone,.4)*(.7+.6*b),moss*.75);
      vec3 metal=diffuseColor.rgb*(.74+.4*b)*mix(.7,1.,smoothstep(.34,.55,run+.1));
      vec3 c=mix(metal,stone,laid);
      totalEmissiveRadiance+=diffuseColor.rgb*lit*1.25;diffuseColor.rgb=c*(1.-lit);
      relief=(b*.4+a*.3-joint*.7)*laid;`})
}
