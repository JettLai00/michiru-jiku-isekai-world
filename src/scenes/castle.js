// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {random} from '../route.js'
import {workshop,surfaces,firelight,candle} from '../realms/castle.js'

const {PI,sin,cos,abs,min,max}=Math,tau=PI*2
const stone=0x49475a,slate=0x302e40,edge=0x787587,iron=0x1f1d2e,gold=0xd29356,copper=0x965839,blood=0x84132d,
  rock=0x3d3446,oak=0x3b2a26,steel=0x6f7184,leather=0x4a2a22
const reduced=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const look={exposure:.76,glow:.085,saturation:1.05,chroma:.94,cel:.8,lift:[.006,.003,.012]}

export const shots=[
  // Arrival. Rise from the burning gorge and find the causeway and the keep.
  {seconds:7.5,fov:50,camera:[[25,5.2,91],[19.5,9.5,79],[9.5,15.5,69],[1.2,15.2,57]],look:[[2,8,54],[0,14,24],[0,22,-6],[0,27,-13]]},
  // Down the causeway between the braziers, straight at the rose window.
  {seconds:9,fov:54,rider:[[0,11.6,78],[-1.2,12.6,58],[1.2,13.6,38],[.4,15.2,20],[0,15.6,6]],camera:{side:3.1,up:1.1,back:3.6,swing:-5.4},look:'rider'},
  // Across the front of the keep, from the belfry to the graves.
  {seconds:8,fov:50,camera:[[33,13.5,21],[17,15.5,17],[0,17,15],[-17,15,16.5]],look:[[40,14.5,2],[20,19,-14],[0,24,-14],[-32,13,-6]]},
  // Under the vaults to the empty throne.
  {seconds:8,fov:56,camera:[[2.6,11.4,-20],[-1.8,14.6,-34],[1.4,15.4,-48],[0,12.9,-60]],look:[[0,16,-46],[0,17.5,-62],[0,15.5,-76],[0,14.3,-76]]}
]

export function enrich(world){
  const {scene,clock,block,mobile,tex}=world,keep=surfaces(world),still=reduced()
  const roll=random(8421),r=(a=0,b=1)=>a+(b-a)*roll()
  const k=workshop(),lit=workshop(),y0=9
  // Objects are described upright around their own foot, then set down.
  const seat=(x,y,z,yaw=0,lean=0,size=1)=>([u,h,v])=>{
    const c=cos(lean),d=sin(lean),b=h*c-v*d,w=h*d+v*c
    return [x+size*(u*cos(yaw)+w*sin(yaw)),y+size*b,z+size*(w*cos(yaw)-u*sin(yaw))]
  }
  const boulder=i=>{
    const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position,n=new T.Vector3()
    for(let j=0;j<p.count;j++){
      n.fromBufferAttribute(p,j)
      // Cut a few flat faces, as if the block broke off a wall.
      let d=1
      for(let c=0;c<7;c++){const a=c*2.4+i,h=sin(c*1.7+i*3.1);const e=n.x*cos(a)*.9+n.y*h*.8+n.z*sin(a)*.9;if(e>.62)d=min(d,.62/e)}
      p.setXYZ(j,n.x*d,n.y*d,n.z*d)
    }
    g.computeVertexNormals();return g
  }
  const lumps=[0,1,2,3].map(boulder)
  const lump=(x,y,z,s,tone=rock,flat=.7)=>k.stamp(tone,lumps[Math.floor(roll()*4)],x,y,z,s*r(.8,1.25),s*flat*r(.8,1.2),s*r(.8,1.2),roll()*tau)

  // The gorge: basalt organ pipes, drowned rubble and one broken pier.
  const pipes=(x,z,n,h,spread)=>{
    for(let i=0;i<n;i++){
      const a=i*2.4,d=Math.sqrt(i)*spread,size=.62*spread/.95*r(.92,1.04)
      const top=h*(1-.62*(d/(Math.sqrt(n)*spread))**1.4)*r(.72,1.08)
      k.pillar(rock,x+d*cos(a),-2,z+d*sin(a),size,max(.6,top)+2,size*.97,6,.3)
    }
    for(let i=0;i<5;i++){const a=roll()*tau,d=Math.sqrt(n)*spread+r(.2,1.6);lump(x+d*cos(a),-.1,z+d*sin(a),r(.5,1.3))}
  }
  for(const [x,z,n,h] of [[17,76,26,5.6],[-19,63,34,7.2],[24,49,30,6.4],[-32,44,22,4.6],[41,64,40,9.4],[-45,72,40,10],[-15,86,18,4.2],[70,18,32,8.5],[-72,6,32,9]])pipes(x,z,mobile?Math.ceil(n*.45):n,h,mobile?1.32:.95)
  for(let i=0;i<(mobile?26:60);i++){
    const s=i%2?1:-1,x=s*r(9.5,50),z=r(33.5,92)
    lump(x,r(-.25,.1),z,r(.5,1.9),i%4?rock:stone,.6)
  }

  // The old vigil, by the left parapet a few steps from the arrival.
  const blade=(at,length,tone=steel)=>{
    const w=.055,g=length*.24
    for(const s of [-1,1])for(const f of [-1,1]){
      const q=[[s*w,g,0],[0,g,f*.014],[0,length-.12,f*.01],[s*w*.62,length-.12,0]].map(at)
      k.facet(tone,...(s*f>0?q:q.reverse()))
    }
    k.rod(tone,at([0,length-.13,0]),at([0,length,0]),w*.6,4,.003)
    k.tube(gold,[[-.19,g+.045,0],[-.1,g,0],[.1,g,0],[.19,g+.045,0]].map(at),.021,5)
    k.rod(leather,at([0,g,0]),at([0,.05,0]),.021,6);k.ball(gold,...at([0,.02,0]),.043)
  }
  const planted=(x,z,yaw,lean,length)=>{const at=seat(x,y0-.12,z,yaw,lean);blade(([u,h,v])=>at([u,length-h,v]),length)}
  const shield=(x,y,z,yaw,lean,size,field)=>{
    const at=seat(x,y,z,yaw,lean,size),n=mobile?4:7,m=mobile?5:9
    const p=(i,j)=>{const t=j/m,w=.36*Math.sqrt(max(0,1-Math.pow(t,2.6))),u=(i/n*2-1);return [u*w,.98-.96*t,.1*(1-u*u)+.02]}
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const q=[p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j)],c=abs((i+.5)/n-.5)<.1||j===Math.floor(m*.3)?gold:field
      k.facet(c,...q.map(at));k.facet(oak,...q.reverse().map(([a,b,c])=>at([a,b,c-.025])))
    }
    const rim=[];for(let j=0;j<=m;j++)rim.push(at(p(0,j)));for(let j=m-1;j>=0;j--)rim.push(at(p(n,j)))
    k.tube(iron,rim,.018*size,5,true);k.ball(steel,...at([0,.66,.125]),.075*size,.075*size,.05*size)
  }
  const helm=(x,y,z,yaw,lean)=>{
    const at=seat(x,y,z,yaw,lean)
    const ring=(h,R)=>Array.from({length:12},(_,i)=>at([R*sin(i*tau/12),h,R*1.12*cos(i*tau/12)]))
    const rows=[[0,.145],[.1,.15],[.2,.148],[.27,.12],[.315,.06],[.325,.004]].map(([h,R])=>ring(h,R))
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<12;i++){const n=(i+1)%12;k.facet(steel,rows[j][i],rows[j][n],rows[j+1][n],rows[j+1][i])}
    k.tube(gold,ring(.012,.153),.011,4,true);k.tube(gold,[at([0,.02,.176]),at([0,.17,.178]),at([0,.27,.14])],.012,4)
    for(const s of [-1,1])k.facet(0x050408,...(s>0?[[.012,.166],[.09,.166],[.09,.19],[.012,.19]]:[[.09,.19],[.09,.166],[.012,.166],[.012,.19]]).map(([u,h])=>at([s*u,h,.176-u*.42])))
  }
  const spear=(x,z,yaw,lean,l)=>{const at=seat(x,y0,z,yaw,lean);k.rod(oak,at([0,0,0]),at([0,l,0]),.023,5);k.rod(steel,at([0,l,0]),at([0,l+.31,0]),.047,4,.002);k.tube(gold,[at([0,l-.05,0]),at([0,l+.04,0])],.034,5)}
  const vigil=(x,z,s,n)=>{
    // s points from the parapet into the road.
    const yaw=s>0?PI/2:-PI/2
    shield(x-s*.4,y0,z-.72,yaw+.1,-.3,1.05,blood);shield(x-s*.36,y0,z+.12,yaw-.12,-.34,.92,0x25304f);shield(x-s*.28,y0,z+.86,yaw+.24,-.42,.84,0x2d2433)
    planted(x+s*.24,z-.42,yaw+.3,.1,1.22);planted(x+s*.12,z+.52,yaw-.5,-.13,1.12);planted(x+s*.46,z+1.12,yaw+.9,.2,1.04)
    helm(x+s*.32,y0,z+.06,yaw+.35,-.12);helm(x+s*.06,y0,z+1.33,yaw-.7,.5)
    for(const [d,l] of [[-1.24,2.35],[-1.36,2.5],[-1.1,2.2]])spear(x-s*.1,z+d,yaw+d*.2,-.21,l)
    // Ragged cloth laid under the offerings, with folds at the curb.
    const m=mobile?5:9,fold=(i,j)=>[x-s*.45+s*1.25*i/m,y0+.02+.022*(1+sin(i*2.1+j*1.7))+(i===0?.05:0),z-1.05+2.3*j/m+.06*sin(i*1.9)]
    for(let i=0;i<m;i++)for(let j=0;j<m;j++){const q=[fold(i,j),fold(i,j+1),fold(i+1,j+1),fold(i+1,j)];k.facet(blood,...(s>0?q:q.reverse()))}
    for(let i=0;i<n;i++){
      const a=i*2.4,d=.16+.13*Math.sqrt(i)
      candle(k,lit,x+s*(.5+d*cos(a)*.62),y0+.02,z-.1+d*1.9*sin(a),r(.022,.038),r(.06,.3))
    }
    // Dried roses: every guest who crossed left one.
    for(let i=0;i<7;i++){
      const at=seat(x+s*r(.35,.9),y0+.06,z+r(-.9,1.2),r(0,tau),PI/2-.08),l=r(.3,.44)
      k.tube(0x39452f,[[0,0,0],[.02,l*.5,.01],[0,l,0]].map(at),.008,4);k.ball(i%3?0x8d1730:0xc9a56b,...at([0,l+.02,0]),.043,.036,.043)
    }
    keep.torches.push([x+s*.5,y0+.25,z,.1,3.4,1])
  }
  vigil(-4.72,64.4,1,mobile?9:17)
  vigil(4.8,43.6,-1,mobile?5:10)
  block(-4.75,64.4,.8);block(4.8,43.6,.8)

  // Spiked barriers and shattered stone from the last siege.
  const barrier=(x,z,yaw,l)=>{
    const at=seat(x,y0,z,yaw)
    k.tube(oak,[at([-l/2,.72,0]),at([-l*.1,.7,.02]),at([l/2,.72,0])],t=>.13+.015*sin(t*30),7)
    const n=Math.round(l/.42)
    for(let i=0;i<n;i++){
      const u=-l/2+.22+i*(l-.44)/(n-1),f=i%2?1:-1,e=r(1.15,1.42)
      k.tube(oak,[at([u,.02,-f*.62]),at([u+.03,.72,0]),at([u,e,f*.42])],.05,5)
      k.rod(iron,at([u,e-.02,f*.42]),at([u-.01,e+.34,f*.62]),.062,5,.004)
      if(i%3===0)k.tube(leather,Array.from({length:7},(_,j)=>at([u+.06*sin(j),.72+.15*cos(j*.95),.15*sin(j*.95)])),.02,4)
    }
    for(let i=-1;i<=1;i++)block(x+cos(yaw)*l*.36*i,z-sin(yaw)*l*.36*i,.55)
  }
  barrier(-11.2,11.6,.42,4.2);barrier(11.4,11.2,-.38,4.2);barrier(-27,1.2,-.3,3.6);barrier(29.5,1.8,.34,3.6)
  const ruin=(x,z,n,size)=>{
    for(let i=0;i<n;i++){
      const a=i*2.4,d=size*.36*Math.sqrt(i),s=size*r(.24,.5)*(1-.5*i/n)
      const u=x+d*cos(a),v=z+d*sin(a)
      if(i%3===0)k.box(i%2?edge:stone,u,y0+s*.36,v,s*1.5,s*.86,s*.95,a)
      else lump(u,y0+s*.2,v,s,i%2?stone:slate,.75)
    }
    block(x,z,size*.8)
  }
  for(const s of [-1,1]){ruin(s*21.6,-9.8,mobile?7:13,1.9);ruin(s*58.5,-1.5,mobile?6:11,1.7);ruin(s*42.6,-11.4,mobile?6:10,1.4);ruin(s*9.2,26.9,mobile?6:11,1.05)}
  // A fallen column lies in three drums beside the graves.
  for(let i=0;i<3;i++){
    const x=-24.5-i*2.05,z=-4.6+i*.5,a=.2+i*.13,at=seat(x,y0+.68,z,a,0),h=.92
    const drum=(R,n)=>t=>R*(1+.045*cos(t*n))
    k.tube(edge,[-h,-h+.04,h-.04,h].map(u=>at([u,0,0])),(t,g)=>drum(.68,8)(g)*(t<.01||t>.99?.93:1),mobile?16:24)
    for(const s of [-1,1]){const ring=Array.from({length:12},(_,j)=>at([s*h,.63*sin(j*tau/12),.63*cos(j*tau/12)]));for(let j=1;j<11;j++)k.facet(stone,...(s<0?[ring[0],ring[j],ring[j+1]]:[ring[0],ring[j+1],ring[j]]))}
    block(x,z,.9)
  }

  // Dead creeper climbs the masonry. A few red leaves still hold on.
  const creeper=(at,height,n,thick=1)=>{
    const stem=(u,h,yaw,l,size,depth)=>{
      const path=[[u,h,.05]],m=mobile?5:8
      for(let i=0;i<m;i++){
        yaw+=(roll()-.5)*.75;yaw*=.9;u+=sin(yaw)*l/m;h+=cos(yaw)*l/m
        if(h>height)break
        path.push([u,h,.05+.05*roll()])
        const leaves=mobile?1:depth?Math.round(3*thick):1
        for(let j=0;j<leaves;j++){
          const a=u+r(-.3,.3),b=h+r(-.3,.3),s=r(.06,.12)*(.5+.5*thick),t=r(-.8,.8),o=r(.06,.15)
          const q=(x,y,z)=>at(a+s*(x*cos(t)-y*sin(t)),b+s*(x*sin(t)+y*cos(t)),o+z*s)
          const c=[0x70202a,0x8a3a26,0x4a2030][j%3]
          k.facet(c,q(0,-1,0),q(.75,.1,.35),q(0,.9,.12));k.facet(c,q(0,-1,0),q(0,.9,.12),q(-.75,.1,.35))
        }
        if(depth<2&&i%2)stem(u,h,yaw+(roll()>.5?1:-1)*r(.5,1),l*r(.4,.65),size*.55,depth+1)
      }
      if(path.length>1)k.tube(0x33272b,path.map(q=>at(...q)),t=>size*(1-.8*t),4)
    }
    for(let i=0;i<n;i++)stem((i-(n-1)/2)*.42,0,r(-.4,.4),height*r(.7,1),.075,0)
  }
  const front=(x,z=-13.76)=>(u,h,o)=>[x+u,y0+h,z+o]
  creeper(front(-33.2),4.4,mobile?2:5);creeper(front(52.4),4.4,mobile?2:5);creeper(front(18.4),4.4,mobile?1:3);creeper(front(-52),4.4,mobile?2:4)
  // It also spills over the parapet, on both sides of the road.
  for(const [s,z] of [[1,73.4],[-1,54.6],[1,51.6]])creeper((u,h,o)=>[s*(5.46-o*.9),y0+h*.62,z+u*1.9*s],1.05,2,.4)

  // Offerings left on the way to the gate, at the graves and by the altars.
  const cluster=(x,z,n,size)=>{
    for(let i=0;i<n;i++){const a=i*2.4,d=size*.3*Math.sqrt(i);candle(k,lit,x+d*cos(a),y0,z+d*sin(a),r(.03,.055),r(.08,.42))}
    keep.torches.push([x,y0+.4,z,.1,3.2,1])
  }
  for(const s of [-1,1]){
    cluster(s*4.1,-8.4,mobile?5:9,.8);cluster(s*8.6,-22.4,mobile?4:8,.7);cluster(s*8.8,-42.2,mobile?4:8,.7)
    for(let j=0;j<(mobile?3:6);j++)cluster(s*15.9,-23-10*j,mobile?2:5,.55)
  }
  cluster(-44.6,5.7,mobile?4:8,.65);cluster(-36,5.5,mobile?3:6,.6);cluster(44.4,5.3,mobile?3:7,.6)

  const solid=k.finish(scene,'Traces of the siege',keep.rock);solid.castShadow=true
  firelight(solid,keep.torches)
  lit.finish(scene,'Vigil candles',keep.bright)

  // Coloured light falls through the side roses in slow, dusty shafts.
  const beam=[],uv=[],index=[],form=[]
  const quad=(p,t,f)=>{const b=beam.length/3;p.forEach((q,i)=>{beam.push(...q);uv.push(...t[i]);form.push(f)});index.push(b,b+1,b+2,b,b+2,b+3)}
  for(const s of [-1,1])for(let j=0;j<6;j++){
    const z=-23-10*j,t=[[-1,-1],[1,-1],[1,1],[-1,1]]
    quad(t.map(([u,v])=>[s*(8.1+u*2.6),9.034,z+v*3.1]),t,0)
    if(mobile&&j%2)continue
    quad([[s*16.5,17.3,z-3.2],[s*16.5,17.3,z+3.2],[s*8.1,9.1,z+3.2],[s*8.1,9.1,z-3.2]],t,1)
    quad([[s*16.5,20.6,z],[s*16.5,14,z],[s*5.7,9.1,z],[s*10.6,9.1,z]],[[1,-1],[-1,-1],[-1,1],[1,1]],1)
  }
  const shafts=new T.BufferGeometry()
  for(const [n,a,w] of [['position',beam,3],['uv',uv,2],['form',form,1]])shafts.setAttribute(n,new T.Float32BufferAttribute(a,w))
  shafts.setIndex(index)
  const glass=new T.Mesh(shafts,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:clock,noiseMap:{value:tex},flash:keep.flash},
    vertexShader:`attribute float form;varying vec2 q;varying float kind;varying vec3 at;
    void main(){q=uv;kind=form;at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;varying float kind;varying vec3 at;uniform sampler2D noiseMap;uniform float t,flash;
    void main(){
      vec3 ruby=vec3(.95,.05,.1),blue=vec3(.1,.24,1.),amber=vec3(1.,.5,.12),c;float a;
      if(kind<.5){
        float r=length(q),s=atan(q.x,q.y)*1.9098593,f=abs(fract(s)-.5);
        c=r<.17?amber:r<.45?mix(blue,ruby,smoothstep(.28,.4,f)):mix(ruby,amber,smoothstep(.22,.3,f)*step(.62,r)*.8);
        float lead=smoothstep(.0,.05,abs(r-.17))*smoothstep(0.,.05,abs(r-.45))*smoothstep(0.,.05,abs(r-.7))*smoothstep(.5,.44,f);
        a=(1.-smoothstep(.86,1.,r))*(.3+.7*lead)*(.4+.9*texture2D(noiseMap,at.xz*.11).r)*.3;
      }else{
        float dust=texture2D(noiseMap,at.zy*.045+vec2(.004*t,.009*t)).r;
        c=mix(ruby,blue,smoothstep(-.6,.6,q.x+.6*(dust-.5)));
        a=pow(max(0.,1.-abs(q.x)),1.4)*(.25+1.1*dust)*.055*(1.-.55*smoothstep(-.4,1.,q.y));
      }
      gl_FragColor=vec4(c*a*(1.+flash*2.5),1.);
      #include <colorspace_fragment>
    }`
  }))
  glass.name='Light through the side roses';glass.renderOrder=2;scene.add(glass)

  // Smoke leans over the melt, lit from beneath. Soft edges hide the cards.
  const count=mobile?9:24,smoke=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{t:clock,noiseMap:{value:tex}},
    vertexShader:`varying vec2 q;varying float seed,fade;uniform float t;
    void main(){
      vec4 c=instanceMatrix*vec4(0.,0.,0.,1.);seed=c.x*.37+c.z*.11;
      c.x+=sin(t*.05+seed)*3.;
      vec3 e=(viewMatrix*c).xyz,right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
      vec2 size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
      vec3 at=c.xyz+normalize(vec3(right.x,0.,right.z))*position.x*size.x+vec3(0.,(position.y+.5)*size.y,0.);
      q=uv;float d=length(e);fade=smoothstep(7.,20.,d)*(1.-smoothstep(110.,190.,d));
      gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
    }`,
    fragmentShader:`varying vec2 q;varying float seed,fade;uniform sampler2D noiseMap;uniform float t;
    void main(){
      vec2 u=q*vec2(.13,.16)+vec2(seed,-t*.011);
      float a=texture2D(noiseMap,u).r,b=texture2D(noiseMap,u*2.3+vec2(a*.2,-t*.016)).r;
      float shape=smoothstep(0.,.3,q.x)*smoothstep(1.,.7,q.x)*smoothstep(0.,.16,q.y)*smoothstep(1.,.25,q.y);
      float d=shape*smoothstep(.36,.82,a*.65+b*.42)*fade;
      vec3 c=mix(vec3(.5,.1,.03),vec3(.085,.05,.105),smoothstep(0.,.5,q.y+.3*(b-.5)));
      gl_FragColor=vec4(c,d*.62);
      #include <colorspace_fragment>
    }`
  }),count)
  const place=new T.Matrix4()
  for(let i=0;i<count;i++){
    const s=i%2?1:-1,w=r(20,36)
    place.makeScale(w,r(11,20),1).setPosition(s*r(17,66),-.6,i%5===4?r(92,112):r(36,84))
    smoke.setMatrixAt(i,place)
  }
  smoke.frustumCulled=false;smoke.name='Smoke over the melt';smoke.renderOrder=1;scene.add(smoke)

  // Sparks climb from the open cracks on the draught beside the causeway.
  const sparks=new T.BufferGeometry(),from=[]
  for(let i=0;i<(mobile?170:460);i++){const s=i%2?1:-1;from.push(s*r(6.8,i%3?26:58),r(0,1),r(30,92))}
  sparks.setAttribute('position',new T.Float32BufferAttribute(from,3))
  const embers=new T.Points(sparks,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0}},
    vertexShader:`varying float heat;uniform float t;
    void main(){
      float s=position.x*3.1+position.z*1.7,age=fract(position.y+t*(.055+.035*fract(s)));
      vec3 p=vec3(position.x,age*(11.+7.*fract(s*1.3)),position.z);
      p.x+=sin(s+age*9.)*.8-age*age*3.;p.z+=cos(s*1.3+age*7.)*.8;
      vec4 e=modelViewMatrix*vec4(p,1.);
      heat=smoothstep(0.,.08,age)*(1.-age)*(.6+.4*sin(t*6.+s*5.))*(1.-smoothstep(45.,110.,-e.z));
      gl_PointSize=clamp(74./max(1.,-e.z),1.4,5.5);gl_Position=projectionMatrix*e;
    }`,
    fragmentShader:`varying float heat;
    void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.5,.5,.1)*heat*max(0.,1.-d*d),1.);
      #include <colorspace_fragment>
    }`
  }))
  embers.frustumCulled=false;embers.name='Sparks from the gorge';scene.add(embers)
  return (time,camera)=>{
    embers.material.uniforms.t.value=still?time*.25:time
    // Skip what the walls hide.
    const inside=camera.position.z<-17
    glass.visible=camera.position.z<4
    smoke.visible=embers.visible=!inside
  }
}
