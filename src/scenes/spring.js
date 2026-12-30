// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {workshop,ornament} from '../scenery/relics.js'
import {random,ground} from '../route.js'
import {stone} from '../realms/spring-air.js'
const {sin,cos,PI,abs,hypot}=Math,tau=PI*2,sides=[-1,1]
export const look={exposure:.75,glow:.1,saturation:1.05,chroma:.94,cel:.8,shaft:[.05,.036,.026]}
export const shots=[
  // Along the bridge, under the blossom and through the gate to the inn.
  {seconds:8,fov:50,rider:[[.9,7.9,76],[.4,8.5,65],[-.5,7.1,53],[0,5.3,42],[.7,6.4,36],[1.8,8.8,31]],
    camera:[[1.5,7.4,80.6],[-1.5,8.7,69],[-1.9,7.7,54.5],[-1.4,6.2,43.2]],look:[[.4,9.4,66],[-.2,8.6,46],[.4,11.5,17]]},
  // Round the upper storeys, with the lens outside her on the open air.
  {seconds:10,fov:46,rider:[[24.5,16.5,20],[20,19.5,7],[13,23.5,-4],[-2,27,-6],[-17,28,2]],
    camera:{side:5.2,up:.9,back:-2.4,swing:1.6},look:'rider'},
  // Low over the hot pool, out of the steam and up past the lanterns.
  {seconds:8,fov:52,camera:[[-36.6,4.5,38],[-36.8,4.6,33.5],[-30.5,6.6,30.5],[-19.5,9.8,33.4]],look:[[-47,5.4,33.4],[-43,5,28],[-14,9.5,17],[0,13,13]]},
  // The whole valley of blossom from above.
  {seconds:11,fov:45,camera:[[47,25,60],[16,33,76],[-24,31,72],[-49,24,50]],look:[[2,10,20],[0,11,14]]}
]

export function enrich(world){
  const {scene,tex,block,mobile}=world
  const solid=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});solid.userData.bump=.6
  const mats={solid,stone:stone(tex),light:new T.MeshBasicMaterial({vertexColors:true})}
  const root=new T.Group();root.name='Hanamori • inn life';scene.add(root)
  const k=workshop(root,mats),roll=random(6120),R=(a=0,b=1)=>a+(b-a)*roll(),pick=a=>a[Math.floor(roll()*a.length)]
  const box=(c,x,y,z,w,h,d,...a)=>k.box('solid',c,w,h,d,x,y,z,...a)
  const post=(c,x,y,z,r,h,t=r,n=10,...a)=>k.add('solid',c,new T.CylinderGeometry(t,r,h,n),x,y,z,...a)
  const slab=(c,x,y,z,r,h,t=r,n=8,...a)=>k.add('stone',c,new T.CylinderGeometry(t,r,h,n),x,y,z,...a)
  const ball=(c,x,y,z,w,h,d,n=1)=>k.add('solid',c,new T.IcosahedronGeometry(1,n).scale(w,h,d),x,y,z)
  const rod=(c,a,b,r,t=r,n=6)=>k.rod('solid',c,a,b,r,t,n)
  const cedar=0xc48a5a,dark=0x4a2a22,brass=0xd09a45,red=0xc92f26,cream=0xf6e7cc,straw=0xd9b878,grey=0x9a9396,bamboo=0xa9a55c
  const seg=mobile?10:18

  // A cooper's pail: staves, two hoops and a darker mouth.
  function pail(x,y,z,s=1,water=false){
    k.add('solid',cedar,new T.CylinderGeometry(.21*s,.18*s,.27*s,seg,1,true),x,y+.135*s,z)
    post(0x9d6a42,x,y+.03*s,z,.175*s,.02*s,.175*s,seg)
    for(const h of [.06,.2])post(brass,x,y+h*s,z,.198*s+.012*h,.022*s,.2*s+.012*h,seg)
    if(water)post(0x9fd7d2,x,y+.2*s,z,.19*s,.01,.19*s,seg)
    for(const q of sides)box(cedar,x+q*.2*s,y+.33*s,z,.035*s,.2*s,.07*s)
    rod(cedar,[x-.21*s,y+.41*s,z],[x+.21*s,y+.41*s,z],.017*s)
  }
  const flower=(x,y,z,r,c,yaw=R(0,tau),tilt=R(-.8,.8))=>k.plaque('solid',c,ornament(r,r,.55,5),0,0,x,y,z,yaw,yaw*1.7,tilt)
  function branch(x,y,z,h,lean){
    let p=[x,y,z]
    for(let i=0;i<4;i++){
      const q=[p[0]+lean*h*.14+R(-.09,.09),p[1]+h*.26,p[2]+R(-.1,.1)];rod(dark,p,q,.026-.005*i,.021-.005*i,5)
      for(let j=0;j<2;j++){
        const a=R(0,tau),e=[q[0]+cos(a)*h*.17,q[1]+R(.02,.16),q[2]+sin(a)*h*.17];rod(dark,q,e,.011,.005,4)
        for(let n=0;n<(mobile?3:5);n++){const f=R(.35,1.05);flower(q[0]+(e[0]-q[0])*f+R(-.05,.05),q[1]+(e[1]-q[1])*f+R(-.04,.07),q[2]+(e[2]-q[2])*f+R(-.05,.05),R(.05,.085),pick([0xffd9e4,0xffb9cd,0xfff0f3,0xff9dbb]))}
      }
      p=q
    }
  }

  // Beside the arrival: a celadon jar with a cut branch at each rail.
  for(const s of sides){
    const x=s*2.92,z=66.05,y=ground(x,z)
    box(dark,x,y+.05,z,.56,.1,.56);for(const q of sides)for(const t of sides)box(dark,x+q*.22,y+.02,z+t*.22,.09,.1,.09)
    k.add('solid',s>0?0x7fb3a4:0x3f5f8c,new T.LatheGeometry([[0,0],[.15,.01],[.235,.13],[.27,.29],[.23,.44],[.125,.52],[.112,.58],[.155,.62],[.13,.625],[.1,.56]].map(([r,h])=>new T.Vector2(r,h)),mobile?14:26),x,y+.1,z)
    post(cream,x,y+.55,z,.262,.03,.255,seg)
    branch(x,y+.66,z,1.55,-s*.6);branch(x,y+.62,z,1.1,s*.35)
    block(x,z,.34,1.2)
  }

  // The resting place on the landing: felt benches under a paper parasol.
  {
    const X=-6,Z=29.1,Y=3.4
    const n=mobile?16:28,top=3.02,rad=1.85
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n,m=(a+b)/2,at=(q,r,h)=>[X+cos(q)*r,Y+top-h,Z+sin(q)*r]
      const g=new T.BufferGeometry(),p=[]
      for(const [r0,h0,r1,h1] of [[.05,0,rad*.5,.27],[rad*.5,.27,rad,.72]]){const [u,v,w,t]=[at(a,r0,h0),at(b,r0,h0),at(b,r1,h1),at(a,r1,h1)],c=at(m,r1*.985,h1+.02);p.push(...u,...v,...c,...v,...w,...c,...u,...c,...t)}
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals()
      k.add('solid',i%7===3?0xf2ddc4:0xc4302a,g)
      rod(0x8d6a43,at(a,.12,.12),at(a,rad*1.02,.77),.011,.009,4)
      if(i%2===0)rod(0x8d6a43,[X,Y+top-1.05,Z],at(a,rad*.56,.36),.01,.008,3)
    }
    post(dark,X,Y+1.5,Z,.045,3.2,.036,8);post(0x2c3b5c,X,Y+top+.06,Z,.1,.2,.05,10);post(brass,X,Y+top-1.05,Z,.075,.1,.075,10)
    slab(grey,X,Y+.12,Z,.42,.24,.34,8);block(X,Z,.4,3.3)
    for(const [x,z,turn] of [[X+1.05,Z+.35,PI/2],[X-.35,Z+1.35,0]]){
      const w=turn?.78:1.9,d=turn?1.9:.78
      box(0xb3251f,x,Y+.46,z,w,.05,d);box(0x8f1a18,x,Y+.37,z,w+.012,.15,d+.012);box(cedar,x,Y+.41,z,w-.05,.05,d-.05)
      for(const q of sides)for(const t of sides)box(cedar,x+q*(w/2-.1),Y+.2,z+t*(d/2-.1),.075,.4,.075)
      block(x+(turn?0:-.5),z+(turn?-.5:0),.42,.49);block(x+(turn?0:.5),z+(turn?.5:0),.42,.49)
    }
    const x=X+1.05,z=Z+.62,y=Y+.485
    box(0x2b1917,x,y+.018,z,.44,.035,.32);box(red,x,y+.04,z,.38,.012,.26)
    for(const q of sides){post(q>0?0x5d7f6d:0xe8dcc4,x+q*.1,y+.085,z-.03,.036,.08,.05,12);post(0x7f9c3c,x+q*.1,y+.12,z-.03,.042,.004,.042,10)}
    for(let i=0;i<3;i++)ball([0xf7a9bf,0xfdf3e6,0xa9c67d][i],x-.06+i*.062,y+.075,z+.085,.031,.029,.031);rod(straw,[x-.12,y+.075,z+.085],[x+.2,y+.075,z+.085],.005)
    // Someone left their sandals.
    for(const q of sides){box(cedar,X+1.75+q*.08,Y+.045,Z+.3,.1,.02,.25,0,.12*q);for(const t of sides)box(cedar,X+1.75+q*.08,Y+.02,Z+.3+t*.06,.095,.035,.025,0,.12*q)}
  }

  // Straw-wrapped barrels, a gift for the spring festival.
  for(const [x,y,z] of [[6.75,0,28.3],[5.85,0,27.9],[6.7,0,29.3],[6.35,.72,28.15],[6.7,.72,28.95],[6.55,1.44,28.5]]){
    const Y=3.4+y
    k.add('solid',straw,new T.LatheGeometry([[0,0],[.36,0],[.415,.1],[.435,.35],[.415,.6],[.36,.69],[0,.69]].map(([r,h])=>new T.Vector2(r,h)),seg),x,Y,z)
    for(const h of [.13,.56])k.ring('solid',0x8a6a3a,.424,.02,x,Y+h,z,0,0,PI/2)
    const a=Math.atan2(-x,38-z);post(cream,x+sin(a)*.39,Y+.35,z+cos(a)*.39,.21,.1,.21,seg,0,a,PI/2)
    k.plaque('solid',red,ornament(.13,.13,.5,5),.02,0,x+sin(a)*.45,Y+.35,z+cos(a)*.45,0,a)
  }
  for(const [x,z] of [[6.75,28.3],[5.85,27.9],[6.7,29.3]])block(x,z,.44,.7)

  // Five clean robes by the door, as promised.
  {
    const y=5.62,z=23.15
    rod(bamboo,[5.75,y,z],[10.35,y,z],.035,.035,8);for(const x of [5.75,10.35]){post(dark,x,4.75,z,.045,1.85,.045,6);box(dark,x,3.87,z,.3,.07,.4)}
    const cut=[[-.17,0],[-.68,-.05],[-.7,-.46],[-.4,-.47],[-.36,-.3],[-.33,-1.42],[.33,-1.42],[.36,-.3],[.4,-.47],[.7,-.46],[.68,-.05],[.17,0],[0,-.2]]
    for(let i=0;i<5;i++){
      const x=6.4+i*.84,c=[0x33497c,0xf4e6d8,0xd97f96,0x5f8f86,0xe8dcc8][i],trim=[0xf2e4cd,0x9c3b52,0xfbeee4,0xf0e2c4,0x39486f][i]
      k.plaque('solid',c,cut.map(([u,v])=>[u*.58,v]),.05,0,x,y-.03,z,0,.09*(i-2))
      for(const q of sides)k.plaque('solid',trim,[[q*.1,0],[q*.135,0],[-q*.03,-.62],[-q*.075,-.62]],.07,0,x,y-.03,z,0,.09*(i-2))
      box(trim,x,y-.7,z,.41,.1,.075,0,.09*(i-2))
      for(let n=0;n<4;n++)flower(x+R(-.13,.13),y-R(.85,1.35),z+.036,.045,trim,R(0,tau),0)
    }
  }

  // Bath corner: wet steps down into the pool, pails, stools, folded towels.
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const g=new T.BoxGeometry(.62,.42,1.02+.06*((i+j)%2),3,1,3),p=g.attributes.position
    for(let n=0;n<p.count;n++)p.setY(n,p.getY(n)-.03*sin(n*7.1+i)*(p.getY(n)>0?1:0)-.05*(abs(p.getX(n))>.3?1:0))
    g.computeVertexNormals();k.add('stone',[0xa7a0a0,0x968e92,0xb0a8a4][(i+j)%3],g,-35.32-i*.6,3.12-i*.17,29.4+j*1.09)
  }
  for(const z of [28.7,32.2]){rod(bamboo,[-35.1,3.2,z],[-35.1,4.25,z],.05,.05,8);rod(bamboo,[-37.3,2.4,z],[-37.3,3.55,z],.05,.05,8);rod(bamboo,[-34.95,4.18,z],[-37.45,3.42,z],.045,.045,8);for(const [x,y] of [[-35.1,4.14],[-37.3,3.47]])k.ring('solid',0x3a2a22,.06,.014,x,y,z,0,PI/2,PI/2)}
  for(const [x,y,z,s,w] of [[-34.1,3.4,38.8,1.25,0],[-33.5,3.4,39.1,1.25,1],[-34,3.74,38.9,1.2,0],[-32.9,3.4,38.7,1.1,1],[-34.3,3.4,27.4,1.2,1]])pail(x,y,z,s,w)
  for(const [x,z] of [[-32.1,39],[-33.6,27.3]]){box(cedar,x,3.67,z,.46,.05,.32);for(const q of sides)box(cedar,x+q*.17,3.53,z,.05,.25,.29)}
  for(let i=0;i<4;i++)box([0xfdf3ec,0xf7c6d3,0xfdf3ec,0x9fc0c4][i],-32.1,3.73+i*.075,39,.38-.01*i,.07,.26,0,.05*i)
  block(-33.6,38.9,.7,.7);block(-32.1,39,.3,.5);block(-34.1,27.4,.5,.5)
  // Bamboo screen between the bath and the bridge.
  const canes=mobile?26:54
  for(let i=0;i<canes;i++){const x=-34.2+i*7.4/canes,h=1.75+.09*sin(i*2.7);post(pick([0xa9a55c,0x97964e,0xb9ae68,0x8f8a4a]),x,3.4+h/2,39.85,3.6/canes,h,3.6/canes,5)}
  for(const y of [3.75,4.5,5]){rod(0x8c8647,[-34.35,y,39.73],[-26.7,y,39.73],.04,.04,6);if(!mobile)for(let i=0;i<9;i++)box(0x2f2320,-33.9+i*.86,y,39.71,.05,.13,.1,.7)}
  for(let i=0;i<8;i++)block(-34+i*.95,39.85,.35,1.8)
  // Yuzu and a drinks tray, afloat.
  for(let i=0;i<(mobile?12:22);i++){const a=i*2.4,d=1.1+.42*i**.72;ball(pick([0xf6b52e,0xf2a324,0xf9c84a]),-40.6+cos(a)*d*.8,2.95,34.6+sin(a)*d,.1,.09,.1)}
  k.add('solid',cedar,new T.CylinderGeometry(.42,.4,.09,seg),-38.9,2.98,36.4);post(0x8b5836,-38.9,3.035,36.4,.38,.01,.38,seg)
  k.add('solid',0xe9e1d2,new T.LatheGeometry([[0,0],[.07,0],[.09,.08],[.05,.17],[.03,.2],[.045,.24]].map(([r,h])=>new T.Vector2(r,h)),12),-38.96,3.04,36.3);for(const q of sides)post(0x3f5f8c,-38.8+q*.06,3.06,36.55+q*.05,.028,.045,.042,10)

  // A punt moored under the blossom, half full of petals.
  {
    const boat=new T.Group();boat.position.set(12.4,3.03,29.2);boat.rotation.y=1.32;root.add(boat)
    const w=workshop(boat,mats),line=[-2.6,-2.2,-1.2,0,1.2,2.2,2.6],wide=t=>.56*(1-(abs(t)/2.75)**3.2),lift=t=>.09*abs(t)**1.5*.62
    const pos=[],idx=[]
    line.forEach((t,i)=>{const b=wide(t),y=lift(t);for(const [u,v] of [[-b,.36],[-b*.78,-.08],[b*.78,-.08],[b,.36],[b-.06,.36],[b*.74,.02],[-b*.74,.02],[-b+.06,.36]])pos.push(u,v+y,t);if(i)for(let j=0;j<8;j++){const a=(i-1)*8+j,c=(i-1)*8+(j+1)%8;idx.push(a,a+8,c,c,a+8,c+8)}})
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();w.add('solid',0x7a4a32,g)
    for(const s of sides)for(let i=0;i<line.length-1;i++)w.rod('solid',0x4a2a22,[s*wide(line[i]),.37+lift(line[i]),line[i]],[s*wide(line[i+1]),.37+lift(line[i+1]),line[i+1]],.035,.035,5)
    for(const t of [-1.5,1.4])w.box('solid',cedar,1.02,.05,.26,0,.3,t)
    w.rod('solid',bamboo,[-.35,.42,-2.4],[.3,.5,2.9],.028,.022,6)
    const heap=(x,y,z)=>w.add('solid',pick([0xffd3df,0xffb7ca,0xffe9ee]),new T.IcosahedronGeometry(1,0).scale(R(.05,.09),.02,R(.05,.09)),x,y,z,R(-.4,.4),R(0,3))
    for(let i=0;i<(mobile?60:150);i++){const t=R(-1.2,1.1),u=R(-1,1);heap(u*wide(t)*.72,.05+.12*(1-u*u)*(1-(t/1.3)**2)+R(0,.03),t)}
    w.rod('solid',dark,[0,.3,2.3],[0,1.25,2.45],.028,.022,6);w.rod('solid',dark,[0,1.25,2.45],[0,1.25,2.02],.018,.018,5)
    w.add('light',0xff9a4a,new T.CylinderGeometry(.13,.13,.27,12),0,1.02,2.05);for(const h of [.87,1.17])w.add('solid',dark,new T.CylinderGeometry(.1,.1,.035,12),0,h,2.05)
    w.finish()
  }

  // Snow-viewing lanterns on the shore and a basin by the shrine walk.
  for(const [x,z,s] of [[19.4,23.2,1.15],[-19.2,23.4,1.05],[8.6,-6.2,.95],[-26.5,12.5,1.1]]){
    const y=3.36
    for(let i=0;i<4;i++){const a=i*PI/2+.6;k.rod('stone',grey,[x+cos(a)*.52*s,y-.1,z+sin(a)*.52*s],[x+cos(a)*.3*s,y+.62*s,z+sin(a)*.3*s],.1*s,.085*s,6)}
    slab(grey,x,y+.68*s,z,.44*s,.14*s,.4*s,6);k.add('light',0xffb765,new T.CylinderGeometry(.23*s,.23*s,.3*s,6),x,y+.9*s,z)
    for(let i=0;i<6;i++){const a=i*tau/6;k.box('stone',grey,.08*s,.32*s,.08*s,x+cos(a)*.25*s,y+.9*s,z+sin(a)*.25*s,0,-a)}
    k.add('stone',0x8f898c,new T.LatheGeometry([[.3,.03],[.84,0],[.86,.05],[.62,.1],[.3,.24],[.12,.38],[.02,.42]].map(([r,h])=>new T.Vector2(r*s,h*s)),mobile?8:12),x,y+1.06*s,z)
    ball(0x8f898c,x,y+1.55*s,z,.1*s,.13*s,.1*s);block(x,z,.62*s,1.5*s)
  }
  {
    const x=-8.4,z=-5.8,y=3.36
    k.add('stone',0x8d878b,new T.LatheGeometry([[0,0],[.5,0],[.56,.25],[.52,.62],[.44,.64],[.36,.5],[0,.46]].map(([r,h])=>new T.Vector2(r,h)),mobile?9:14),x,y,z)
    post(0x8fcfc8,x,y+.56,z,.4,.01,.4,seg);rod(bamboo,[x-1,y-.1,z-.35],[x-1,y+1.15,z-.35],.055,.05,8);rod(bamboo,[x-1.08,y+1.02,z-.38],[x-.12,y+.86,z-.03],.045,.04,8)
    rod(0xcfeef0,[x-.12,y+.85,z-.03],[x-.06,y+.57,z],.012,.018,5);rod(cedar,[x-.5,y+.67,z+.2],[x+.45,y+.7,z+.1],.014,.014,5);post(cedar,x+.42,y+.7,z+.1,.07,.09,.075,10)
    for(let i=0;i<9;i++){const a=i*tau/9;k.add('stone',0x7f797e,new T.IcosahedronGeometry(1,1).scale(R(.16,.28),R(.12,.2),R(.16,.26)),x+cos(a)*.82,y+.03,z+sin(a)*.8)}
    block(x,z,.95,.65)
  }
  k.finish()

  // Water iris at the edge of the pools: sword leaves and three falls each.
  const pos=[],col=[],idx=[],c=new T.Color(),beds=[[-15,25.4],[-17.6,25.6],[-22.5,25.3],[15.2,25.5],[17.4,25.2],[22.3,25.5],[-27.6,24.6],[27.4,24.8],[-34,22.8],[33.6,20.6],[-37.5,20.8],[12.4,25.4],[-12.2,25.4],[24.8,24.2]]
  const tri=(color,...v)=>{const n=pos.length/3;for(const p of v){pos.push(...p);c.set(color);col.push(c.r,c.g,c.b)}for(let i=2;i<v.length;i++)idx.push(n,n+i-1,n+i)}
  for(const [x,z] of beds){
    if(world.trail(x,z)<2.6)continue
    for(let i=0;i<(mobile?14:30);i++){
      const a=R(0,tau),d=R(0,.75),u=x+cos(a)*d*1.5,v=z+sin(a)*d*.55,h=R(.5,1.05),lean=R(.05,.3),y=3.2,q=[cos(a),sin(a)],w=.028
      const m=[u+q[0]*lean*.4,y+h*.62,v+q[1]*lean*.4],e=[u+q[0]*lean,y+h,v+q[1]*lean]
      tri(pick([0x5f8a42,0x4b7a45,0x7a9a4a]),[u-q[1]*w,y,v+q[0]*w],[u+q[1]*w,y,v-q[0]*w],[m[0]+q[1]*w,m[1],m[2]-q[0]*w],e,[m[0]-q[1]*w,m[1],m[2]+q[0]*w])
      if(i%5===0){
        const f=[u,y+h*1.04,v],hue=pick([0x6a57c2,0x8b6fd6,0x5747ad,0xd9cdf4])
        tri(0x5f8a42,[u-.012,y,v],[u+.012,y,v],[u,f[1],v])
        for(let j=0;j<3;j++){const b=a+j*tau/3,s=[cos(b),sin(b)],t=[-s[1]*.05,s[0]*.05]
          tri(hue,f,[f[0]+s[0]*.09+t[0],f[1]+.02,f[2]+s[1]*.09+t[1]],[f[0]+s[0]*.17,f[1]-.09,f[2]+s[1]*.17],[f[0]+s[0]*.09-t[0],f[1]+.02,f[2]+s[1]*.09-t[1]])
          tri(hue,f,[f[0]-s[0]*.05+t[0]*.7,f[1]+.09,f[2]-s[1]*.05+t[1]*.7],[f[0]-s[0]*.04,f[1]+.16,f[2]-s[1]*.04])
          tri(0xf7cf4a,f,[f[0]+s[0]*.07+t[0]*.3,f[1]+.026,f[2]+s[1]*.07+t[1]*.3],[f[0]+s[0]*.07-t[0]*.3,f[1]+.026,f[2]+s[1]*.07-t[1]*.3])}
      }
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals()
  const iris=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));iris.castShadow=true;root.add(iris)
  let n=0;root.traverse(o=>{if(o.isMesh)o.name='Hanamori • '+(o===iris?'water iris':'inn life '+ ++n)})
  return null
}
