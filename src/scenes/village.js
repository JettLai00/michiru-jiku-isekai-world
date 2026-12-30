// Scene art layer. See docs/scene-contract.md for the rules each export follows.
// Lanternwick on the last evening of harvest: carts, crates, washing and signs.
import * as T from 'three'
import {mason,surface as S,townMaterial} from '../realms/village.js'
import {random} from '../route.js'
import {pigeon,stork,plumed,necks} from '../cast/plumage.js'

export const look={exposure:.8,glow:.085,saturation:1.05,chroma:.9,cel:.78,lift:[.004,.002,.006],gain:[1.03,1,.97]}

export const shots=[
  // Out from under the first lanterns, over the brow of the hill to the town.
  {seconds:7,fov:50,camera:[[1.6,16.3,71],[.7,15.9,64],[-.6,18.6,54],[0,22.5,43]],look:[[0,15.6,50],[0,12,20],[0,15,-8],[0,17,-15]]},
  // Between the rooftops of the west lane, then across the face of the clock.
  {seconds:14,fov:48,rider:[[-21,17,44],[-21.5,14.8,29],[-20.8,15,14],[-16,18,2],[-7,20.6,-5],[4,21.3,-6.2],[13.5,20.4,-3],[20.5,18.4,8],[21,17,22]],camera:[[-18,18,45.5],[-18,16.7,24],[-14.6,18.2,10.5],[-8,20.4,4],[1.5,21.1,1.4],[10,21.4,4],[14.5,20.2,17]],look:'rider'},
  // At shoulder height round the wishing well.
  {seconds:9,fov:46,camera:[[3.6,6.8,36],[1.6,7,31.5],[-3.6,7.8,29],[-6.6,9.6,26.5]],look:[[0,7.6,20],[0,8.6,17],[1,10.4,6],[2.5,12.5,-6]]},
  // The whole fair from the lake side, with the sun behind it.
  {seconds:10,fov:48,rider:[[31,23,33],[18,21,31],[4,20.5,33],[-9,21.6,31.5],[-19,23,28]],camera:[[32,24.5,40],[16,23,39],[1,22.6,40.5],[-12,24.4,37]],look:'rider'}
]

const {sin,cos,PI,hypot,min,max}=Math,tau=2*PI
const oak=0x8a5636,iron=0x3a2d2e,rope=0xb08a5c

// Perched birds glance about in quick turns, peck, bow and settle their wings.
const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches?'0.':'1.'
const chance='float chance(float n){return fract(sin(n*12.9898)*43758.5453);}'
export function pigeons(list,clock,small){
  const mesh=new T.InstancedMesh(pigeon(!small),plumed('pigeon',{neck:necks.pigeon,glow:.12,uniforms:{coo:clock},head:'uniform float coo;'+chance,move:`
      float id=fract(instanceMatrix[3].x*.731+instanceMatrix[3].z*.417)*61.,b=coo*(.5+.004*id)+id,k=floor(b),f=b-k;
      float look=mix(chance(k+id)-.5,chance(k+1.+id)-.5,smoothstep(0.,.10,f)),mood=chance(k*1.7+id);
      float peck=step(.72,mood)*(smoothstep(.2,.32,f)-smoothstep(.62,.8,f)),nod=step(mood,.35)*sin(f*18.85)*step(.2,f);
      turnHead(at,lean,${still}*vec2(look*1.9*(1.-peck),-1.05*peck-.12*peck*sin(f*62.)+.13*nod));
      float shrug=${still}*step(.45,mood)*step(mood,.6)*smoothstep(.1,.25,f)*(1.-smoothstep(.6,.8,f))*max(0.,-limb);
      at.x+=sign(at.x)*shrug*(.010+.006*sin(coo*31.));at.y+=shrug*.006*sin(coo*31.+1.);`}),list.length),m=new T.Matrix4(),tone=new T.Color()
  list.forEach(([x,y,z,a,warm,i],n)=>{mesh.setMatrixAt(n,m.makeRotationY(a).setPosition(x,y,z));mesh.setColorAt(n,tone.set(warm?i%2?0xfff4e6:0xe0b79a:i%3?0xffffff:0xc2c8d6))})
  mesh.name='Rooftop pigeons';mesh.computeBoundingSphere()
  return mesh
}
export function nester([x,y,z,a],clock,small){
  const mesh=new T.Mesh(stork(!small),plumed('stork',{neck:necks.stork,glow:.12,uniforms:{coo:clock},head:'uniform float coo;',move:`
      // A slow look round, and now and then the bill thrown back to clatter.
      float call=smoothstep(.93,.96,sin(coo*.21))*${still},look=sin(coo*.31)+.6*sin(coo*.83+1.);
      turnHead(at,lean,vec2(${still}*.45*look*(1.-call),call*(.95+.05*sin(coo*44.))+${still}*.05*sin(coo*.7)));
      at.x+=sign(at.x)*max(0.,-limb)*.006*sin(coo*1.6)*${still};`}))
  mesh.name='Chimney stork';mesh.position.set(x,y,z);mesh.rotation.y=a
  return mesh
}

export function enrich(world){
  const {scene,ground,trail,block,mobile,clock}=world,material=world.town??townMaterial(world)
  const r=random(6107),R=(a,b)=>a+(b-a)*r(),yard=mason(r),lit=mason(r),cloth=mason(r)
  const m=yard,sides=[-1,1]
  // Build one prop on level ground, then let it follow the slope below it.
  function put(x,z,a,fn,radius=0){
    if(radius&&trail(x,z)>radius+.7)block(x,z,radius,4.5)
    const y=ground(x,z),from=m.corners;m.at(x,y,z,a);fn();m.settle(from,(u,v)=>ground(u,v)-y);m.at()
  }
  const ring=(kind,color,rad,tube,x,y,z,rx=0,ry=0,n=mobile?12:20)=>m.add(kind,color,new T.TorusGeometry(rad,tube,mobile?4:5,n),x,y,z,0,ry,rx,1,rad*6)

  function barrel(x,z,h=.92,full){
    const n=mobile?9:14,R0=h*.33
    m.add(S.boards,oak,new T.LatheGeometry([[0,.03],[.82,.03],[.84,0],[.97,.22],[1.03,.5],[.97,.78],[.84,1],[.78,1],[.76,.93],[0,.93]].map(([u,v])=>new T.Vector2(u*R0,v*h)),n),x,0,z,0,0,0,h,R0*6)
    for(const t of [.1,.3,.7,.9])m.add(S.metal,iron,new T.CylinderGeometry(R0*(1.015-.75*(t-.5)**2),R0*(1.015-.75*(t-.5)**2),h*.055,n,1,true),x,h*t,z)
    if(full)heap(x,h*.92,z,R0*.68,full,mobile?7:16)
  }
  // Fruit piled in a shallow dome.
  function heap(x,y,z,rad,color,n,size=.075){
    for(let i=0;i<n;i++){
      const a=i*2.4,d=rad*Math.sqrt((i+.5)/n),f=.75+.5*r()
      m.add(0,new T.Color(color).multiplyScalar(f),new T.IcosahedronGeometry(size*(.85+.3*r()),mobile?0:1),x+sin(a)*d,y+(1-(d/rad)**2)*rad*.5+size*.3,z+cos(a)*d)
    }
  }
  function crate(x,y,z,a,w=.72,h=.42,d=.5,fruit){
    m.within(x,y,z,a,()=>{
      const c=new T.Color(0xa87850).multiplyScalar(.75+.45*r())
      for(let i=0;i<3;i++)for(const s of sides){m.box(S.timber,c,0,h*(.17+i*.33),s*d/2,w,h*.27,.022);m.box(S.timber,c,s*w/2,h*(.17+i*.33),0,.022,h*.27,d)}
      for(const s of sides)for(const q of sides)m.box(S.timber,c,s*(w/2-.03),h/2,q*(d/2-.03),.05,h,.05)
      m.box(S.timber,c,0,.03,0,w,.03,d)
      if(fruit){m.box(0,new T.Color(fruit).multiplyScalar(.35),0,h*.72,0,w*.93,.02,d*.9)
        const nx=mobile?4:6,nz=mobile?3:4
        for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)m.add(0,new T.Color(fruit).multiplyScalar(.7+.55*r()),new T.IcosahedronGeometry(w/nx*.56,mobile?0:1),(i+.5-nx/2)*w*.92/nx+R(-.01,.01),h*.80+R(0,.05),(j+.5-nz/2)*d*.9/nz)}
    })
  }
  function sack(x,z,s=1,a=0,c=0xc9a878){
    m.add(S.cloth,c,new T.LatheGeometry([[0,0],[.24,.01],[.29,.12],[.28,.34],[.2,.5],[.09,.57],[.06,.6],[.13,.69],[0,.66]].map(([u,v])=>new T.Vector2(u*s,v*s)),mobile?8:12).scale(1,1,.8),x,0,z,.06,a)
    m.add(S.timber,rope,new T.TorusGeometry(.075*s,.017*s,4,9),x,.6*s,z,0,0,PI/2)
  }
  function pumpkin(x,y,z,s,c=0xd9702a){
    const g=new T.SphereGeometry(s,mobile?12:24,mobile?6:10),p=g.attributes.position
    for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),k=1-.09*(.5+.5*cos(a*9));p.setXYZ(i,p.getX(i)*k,p.getY(i)*.74,p.getZ(i)*k)}
    g.computeVertexNormals();m.add(0,new T.Color(c).multiplyScalar(.8+.4*r()),g,x,y+s*.7,z,0,r()*6)
    m.tube(S.bark,0x5d6a35,[[x,y+s*1.3,z],[x+s*.1,y+s*1.6,z],[x+s*.32,y+s*1.72,z]],t=>s*(.12-.05*t),5)
  }
  function wheel(x,y,z,rad,rx=0){
    ring(S.timber,0x6d4630,rad,.05,x,y,z,rx,PI/2,mobile?14:26);ring(S.metal,iron,rad+.045,.018,x,y,z,rx,PI/2,mobile?14:26)
    m.add(S.timber,0x6d4630,new T.CylinderGeometry(.09,.09,.24,9),x,y,z,PI/2,0,0,.24,.5)
    for(let i=0;i<10;i++){const a=i/10*tau;m.box(S.timber,0x7d5238,x,y+cos(a)*rad*.5,z+sin(a)*rad*.5,.045,rad,.055,0,0,a)}
  }
  function cart(load){
    for(const s of sides)wheel(s*.74,.56,.1,.52)
    m.box(S.timber,iron,0,.56,.1,1.5,.07,.07)
    for(let i=-2;i<=2;i++)m.box(S.timber,0x94643f,i*.235,.74,0,.225,.045,1.9)
    for(const s of sides){
      m.box(S.timber,0x7d5238,s*.42,.68,.35,.08,.09,3);m.box(S.timber,0x7d5238,s*.42,.34,1.3,.07,.7,.07,0,0,.08)
      for(const h of [.9,1.1])m.box(S.boards,0x9a3f33,s*.61,h,0,.035,.15,1.9)
      for(const v of [-.9,0,.9])m.box(S.timber,0x7d5238,s*.64,.95,v,.05,.52,.06)
      m.box(S.boards,0x9a3f33,0,1,s*.95,1.24,.32,.035)
    }
    load?.()
  }
  function bench(w=1.7){
    m.box(S.timber,0x9c6b45,0,.46,-.1,w,.06,.19);m.box(S.timber,0x93623f,0,.46,.12,w,.06,.19)
    m.box(S.timber,0x9c6b45,0,.86,-.26,w,.17,.045,0,0,-.16)
    for(const s of sides){m.box(S.timber,iron,s*(w/2-.2),.22,0,.08,.44,.36);m.box(S.timber,iron,s*(w/2-.2),.66,-.22,.07,.5,.05,0,0,-.16)}
  }
  function bale(x,y,z,a){
    m.box(S.bark,0xd9ab55,x,y+.24,z,1.05,.48,.55,0,a)
    for(const s of sides)m.box(S.timber,0x8d5b34,x+cos(a)*s*.27,y+.24,z-sin(a)*s*.27,.03,.495,.565,0,a)
  }
  function logs(w,rows){
    for(let j=0;j<rows;j++)for(let i=0;i<Math.floor(w/.19)-j%2;i++){
      const x=(i-(Math.floor(w/.19)-1-j%2)/2)*.19,y=.1+j*.165,d=.082+.018*r()
      m.add(S.bark,0x6b4a35,new T.CylinderGeometry(d,d,.62,mobile?5:7,1,true),x,y,0,0,0,PI/2,.6,.5);m.add(S.timber,0xc99763,new T.CircleGeometry(d,mobile?5:7),x,y,.31)
    }
    for(const s of sides)m.box(S.timber,oak,s*(w/2+.06),rows*.085+.06,0,.08,rows*.17+.2,.08)
  }

  // The harvest cart by the first bend, still being unloaded.
  put(-5.05,68.7,.42,()=>{
    cart(()=>{
      crate(-.28,.77,-.5,.05,.56,.34,.62,0xb92f2b);crate(.32,.77,-.52,-.04,.56,.34,.62,0xd98f2c)
      for(const [x,z,s,c] of [[-.3,.28,.25],[.22,.2,.29,0xe08a33],[.02,.66,.22,0xc9a24a],[-.36,.7,.17]])pumpkin(x,.77,z,s,c)
    })
  },1.0)
  put(-4.35,66.1,.2,()=>{barrel(0,0,.92,0xb8322b);sack(.62,.1,1);sack(.55,.56,.82,.8,0xb99468)},.55)
  put(5.1,70.7,-.5,()=>{crate(0,0,0,.1,.78,.44,.54,0xc23a2c);crate(.1,0,.66,-.2,.7,.4,.5,0xd8a035);crate(.02,.45,.05,-.12,.66,.36,.48,0x8d9b3a);pumpkin(-.62,0,.35,.26);pumpkin(-.7,0,-.12,.17,0xcfa648)},.75)

  // Doorsteps and shop fronts round the fair.
  for(const s of sides){
    put(s*14.1,13.1,s*.1,()=>{barrel(0,0,.9);barrel(s*.68,.1,.9);m.box(S.timber,oak,s*.34,.95,.05,1.5,.06,.62)
      for(const u of [0,.3,.7]){m.add(S.metal,0xc9a25a,new T.CylinderGeometry(.05,.06,.14,8),s*u,1.05,.02+.14*sin(u*9))}},.9)
    put(s*8.3,12.6,0,()=>bench(1.8),.7)
    put(s*5.3,14.4,-s*.7+PI,()=>bench(1.9),.7)
    put(s*28.6,20.9,-s*1.2,()=>{crate(0,0,0,0,.8,.44,.55,s<0?0xd9a05a:0x5f8f7a);crate(.85,0,.1,.25,.7,.4,.5,s<0?0xc88a48:0x7a5c92);crate(.36,.45,.02,.1,.7,.38,.5);sack(-.75,.1,1.05);sack(-1.2,.35,.9,1)},.9)
    put(s*28.3,31.4,-s*1.4,()=>{barrel(0,0,1);barrel(.74,.12,.92,s<0?0xc78442:0x6c9a4c);sack(-.62,.2,.95);sack(1.4,.2,.8,2)},.9)
    put(s*30.4,8.1,s*.05,()=>logs(1.8,mobile?4:6),.75)
    put(s*30.6,-12,s*PI/2,()=>{cart(()=>{for(let i=0;i<3;i++)bale(0,.77+i*.2*(i>1),i*.62-.62,.1*i)})},1)
    put(s*14.4,-9.3,0,()=>{bale(0,0,0,.2);bale(.2,0,.66,-.1);bale(.1,.48,.3,.5);barrel(-1,.2,.8)},.95)
    put(s*6.4,39.4,-s*.3,()=>{crate(0,0,0,0,.8,.42,.5,0xc23a2c);barrel(.86,.08,.86,0xd98f2c);pumpkin(-.62,0,.2,.27);pumpkin(-.4,0,.56,.19,0xcfa648)},.85)
    put(s*31.2,28,-s*PI/2,()=>bench(1.6),.7)
  }
  put(-17.2,-10.2,.5,()=>{sack(0,0,1.1);sack(.52,.12,1,.6);sack(.22,.5,.95,1.4);sack(-.5,.2,.9,2)},.75)

  // Gilt signs on iron arms. Each house faces its lane.
  const sign=(x,z,a,y,front,u,shape,color)=>{
    m.at(x,ground(x,z),z,a);m.within(u,y,front,0,()=>{
      m.box(S.metal,iron,0,.5,.62,.05,.05,1.25);m.box(S.metal,iron,0,.18,.34,.04,.04,.95,0,0,-.75)
      ring(S.metal,iron,.13,.018,0,.36,.34,0,PI/2,12);m.add(S.metal,0xd9a043,new T.SphereGeometry(.05,8,6),0,.5,1.27)
      for(const s of sides)m.box(S.metal,iron,0,.36,.78+s*.27,.02,.25,.02)
      m.add(S.boards,color,new T.CylinderGeometry(.42,.42,.07,mobile?14:24),0,-.16,.78,PI/2,0,0,.4,2)
      ring(S.metal,0xd9a043,.42,.035,0,-.16,.78,0,PI/2,mobile?14:24)
      const g=new T.ExtrudeGeometry(new T.Shape(shape.map(([p,q])=>new T.Vector2(p*.29,q*.29))),{depth:.12,bevelEnabled:false}).translate(0,0,-.06)
      m.add(S.metal,0xe0ad4c,g,0,-.16,.78,0,PI/2)
    });m.at()
  }
  const star=Array.from({length:10},(_,i)=>[sin(i*PI/5)*(i%2?.42:1),cos(i*PI/5)*(i%2?.42:1)])
  const mug=[[-.6,-.8],[.4,-.8],[.4,-.45],[.85,-.45],[.85,.35],[.4,.35],[.4,.8],[-.6,.8]]
  const loaf=Array.from({length:16},(_,i)=>[sin(i*PI/8)*.95,cos(i*PI/8)*.55-.08*cos(i*PI/2)])
  const key=[[-.18,-1],[.42,-1],[.42,-.72],[.12,-.72],[.12,-.5],[.36,-.5],[.36,-.25],[.12,-.25],[.12,.05],[.5,.4],[.35,.85],[0,1],[-.35,.85],[-.5,.4],[-.18,.05]]
  const boot=[[-.5,1],[.2,1],[.2,-.1],[.9,-.45],[.9,-.85],[-.5,-.85]]
  sign(-11,8,0,3.7,3.66,2.1,mug,0x7d2a2c);sign(11,8,0,3.7,3.66,-2.1,star,0x28526b)
  for(const [z,f,s,c] of [[23,loaf,-1,0x7a3b22],[33,key,-1,0x2f5a4c],[13,boot,-1,0x3c4a78],[23,mug,1,0x5a3566],[33,star,1,0x7d2a2c],[13,key,1,0x3c4a78]])sign(s*35,z,-s*PI/2,3.6,3.66,-2.05*s,f,c)

  // Washing lines across the alleys and between upstairs windows.
  const line=(a,b,sag,count,seed)=>{
    const P=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t]
    m.tube(S.timber,rope,Array.from({length:9},(_,i)=>P(i/8)),()=>.014,3)
    const L=hypot(b[0]-a[0],b[2]-a[2]),dx=(b[0]-a[0])/L,dz=(b[2]-a[2])/L,tints=[0xf2e4cd,0xb9524a,0x5f8ca3,0xe9c27a,0xd9d6dc,0x7f9a68,0xc78a9d]
    for(let i=0;i<count;i++){
      const t=(i+.6+.3*r())/(count+.4),w=R(.4,.8),h=R(.55,.95),q=P(t),shirt=(i+seed)%3===0,c=tints[(i*3+seed)%7]
      const strip=(o,wide,drop)=>cloth.sheet(S.cloth,c,mobile?3:5,mobile?2:4,(u,v)=>{
        const s=(u-.5)*wide+o,k=P(t+s/L);return [q[0]+dx*s,k[1]-.01-v*drop,q[2]+dz*s]
      },(u,v)=>[i*3+u*wide,v*drop],false,seed+i)
      if(shirt){strip(0,.46,h);strip(-.36,.28,.3);strip(.36,.28,.3)}else strip(0,w,h)
      for(const s of [-.4,.4]){const k=P(t+s*w/L);m.box(S.timber,0xd0a36c,k[0],k[1],k[2],.03,.1,.03)}
    }
  }
  for(const s of sides){
    for(const [z,y] of [[-2,8.7],[8,9],[18,8.6],[28,9.1],[38,8.7]]){
      const x=s*33.3;line([x,y,z-1.42],[x,y+.15,z+1.42],.12,2,z+40)
      if(!mobile)line([s*35.6,y+1.7,z-1.42],[s*35.6,y+1.6,z+1.42],.1,2,z+43)
    }
    line([s*8.6,9.75,4.35],[s*8.4,9.6,-10.4],.55,mobile?6:10,s>0?2:5)
  }

  // Weather vanes, a stork on her nest and pigeons along the ridges.
  const ridge=levels=>levels*3.12+3.84
  for(const [x,z,l,a] of [[-11,8,2,0],[35,23,2,PI/2],[-35,33,3,PI/2],[16,-27,3,0]]){
    m.at(x,ground(x,z)+ridge(l)-.1,z,a);const e=3.3
    m.box(S.metal,iron,0,.6,e,.04,1.3,.04);m.box(S.metal,iron,0,.85,e,.62,.03,.03);m.box(S.metal,iron,0,.85,e,.03,.03,.62)
    m.within(0,1.22,e,.5,()=>{
      const cock=[[-.5,.02],[-.42,.3],[-.2,.12],[.08,.16],[.2,.36],[.32,.34],[.42,.24],[.28,.18],[.2,-.08],[.02,-.2],[-.24,-.16]]
      m.add(S.metal,0xd9a043,new T.ExtrudeGeometry(new T.Shape(cock.map(q=>new T.Vector2(...q))),{depth:.03,bevelEnabled:false}),0,.08,0)
      m.box(S.metal,iron,0,-.08,0,1.1,.03,.03)
    });m.at()
  }
  // Birds keep their own meshes, so that they can move. The spare draws hold
  // the rest of the town where it always was.
  const perched=[],spare=n=>{while(n--)r()}
  // The ridge sags as realms/village.js builds it. Houses east of the square face the other way.
  const crest=(x,l,z)=>{const p=.5+z/(8.24+.4*(l-1)),k=1-(2*p-1)**2;return (mobile?.115:.147)-.217*k-.05*sin(p*9+x)*k}
  for(const [x,z,l,a] of [[11,8,2,0],[-11,-14,2,.22],[-35,13,2,PI/2],[35,3,3,PI/2],[10,34,1,PI]]){
    for(let i=0;i<(mobile?3:6);i++){
      const w=i*.55-1.8+R(-.12,.12),turn=(i%2?1:-1)*PI/2+R(-.5,.5)
      perched.push([x+w*sin(a),ground(x,z)+ridge(l)+crest(x,l,x===35?-w:w),z+w*cos(a),a+turn,r()<.4,i]);spare(4)
    }
  }
  // The stork has the baker's chimney.
  m.at(-35,ground(-35,23),23,PI/2);const top=2*3.12+.34+3.62+.32
  for(let i=0;i<(mobile?26:60);i++){const a=i*2.4,q=.46+.12*r();m.box(S.timber,i%3?0x7a5a3e:0xa68457,2.44+sin(a)*q*.8,top+.5+.26*r(),-1.72+cos(a)*q*.8,.62,.03,.03,R(-.3,.3),a+R(-.4,.4))}
  spare(5);m.at()
  scene.add(pigeons(perched,clock,mobile),nester([-35-1.72,ground(-35,23)+top+.62,23-2.44,PI/2+.7],clock,mobile))

  // A hanging lamp over each shop door, and candles in paper bags on the steps.
  for(const s of sides)for(const z of [13,23,33]){
    m.at(s*35,ground(s*35,z),z,-s*PI/2);lit.at(s*35,ground(s*35,z),z,-s*PI/2)
    for(const e of sides){m.box(0,0xf2c27c,e*1.32,.2,4.5,.2,.32,.2);lit.box(0,0xffb04a,e*1.32,.2,4.5,.15,.25,.215);lit.box(0,0xffb04a,e*1.32,.2,4.5,.215,.25,.15)}
  }
  m.at();lit.at()

  // A cup of straw for the stork to stand in.
  m.at(-35,ground(-35,23),23,PI/2)
  m.add(S.timber,0x9c7b48,new T.LatheGeometry([[0,.4],[.36,.46],[.5,.6],[.44,.68],[.26,.63],[0,.61]].map(q=>new T.Vector2(...q)),mobile?9:16),2.44,top,-1.72,0,0,0,3,3);m.at()

  const props=yard.mesh('Harvest props',material);scene.add(props)
  scene.add(lit.mesh('Paper bag candles',new T.MeshBasicMaterial({vertexColors:true}),false))
  const linen=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});linen.userData.bump=.5
  linen.onBeforeCompile=s=>{
    s.uniforms.breeze=clock
    s.vertexShader='attribute vec4 surf;uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float free=surf.z*surf.z;
      vec3 out_=normalize(vec3(normal.x,0.,normal.z)+1e-4);
      transformed+=out_*free*(.17+.13*sin(breeze*1.7+position.x*.9+position.z*1.3)+.06*sin(breeze*4.1+surf.y*7.));`)
  }
  linen.customProgramCacheKey=()=>'lanternwick-linen'
  scene.add(cloth.mesh('Washing',linen))
  return null
}
