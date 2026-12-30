// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {random} from '../route.js'
import {noise} from '../scenery/horizon.js'
import {form,wet,shelf,sanctuary} from '../scenery/deep.js'
import {fish,finned} from '../cast/critters.js'
import {buildPalace} from './palace.js'
import {roofDragon} from './roof-dragon.js'

export const look={exposure:.76,glow:.09,saturation:1.03,chroma:.9,cel:.78,lift:[0,.004,.012],gain:[1.03,1,.98]}
export const shots=[
  // Down through the light, over the arrival gardens, toward the open reef.
  {seconds:8,fov:52,camera:[[17,42,92],[11,33,82],[3.5,28,73],[-2.5,24.5,62]],look:[[-4,26,52],[-8,18,36],[-10,13,30]]},
  // Along the coral spurs with Michiru, past the scarlet fans.
  {seconds:10,fov:50,rider:[[3,26,64],[1,19.6,51],[-1.6,15,37],[-4,13.6,22],[-12,13,4]],camera:{side:4.4,up:.9,back:-3.6,swing:-1.2},look:'rider'},
  // A tidewing leads the way over the rim and out above the trench.
  {seconds:11,fov:56,rider:[[-13,13.5,-38],[-12,10.4,-62],[-10.4,5.6,-88],[-10,4,-103],[-9.6,6,-117],[-4,12,-140]],camera:{side:1.5,up:1.1,back:7,swing:-2.4},look:'rider'},
  // Over the bridge and up to the Dragon Palace, with every lantern lit.
  {seconds:10,fov:54,camera:[[24,24,-46],[33,20,-60],[41,15.5,-73],[44,13.6,-83]],look:[[44,13,-100],[44,17,-112],[44,21,-126]]}
]

const {sin,cos,PI,min,max,sqrt}=Math,tau=PI*2
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const dice=seed=>{const roll=random(seed);return (a=0,b=1)=>a+(b-a)*roll()}

// A ring of fluted columns on three worn steps, with the tide's own circle
// standing at the centre. Half of it has fallen, and coral keeps the rest.
function ruin(mobile){
  const b=form(),r=dice(733)
  const block=(at,axis,side,l,h,w,tone)=>{
    // A dressed stone with chamfered edges.
    const up=vec().crossVectors(side,axis).normalize(),e=.05+.03*r(),ring=[]
    for(const [k,c] of [[-1,1-.07],[-.94,1],[.94,1],[1,1-.07]]){
      const row=[]
      for(const [u,v] of [[-1,-1+e],[-1+e,-1],[1-e,-1],[1,-1+e],[1,1-e],[1-e,1],[-1+e,1],[-1,1-e]]){
        const p=at.clone().addScaledVector(axis,k*l/2).addScaledVector(up,v*h/2*c).addScaledVector(side,u*w/2*c)
        row.push(b.add(p.x,p.y,p.z,tone*(.82+.2*v)))
      }
      ring.push(row)
    }
    for(let k=1;k<ring.length;k++)for(let j=0;j<8;j++){const n=(j+1)%8;b.idx.push(ring[k-1][j],ring[k-1][n],ring[k][n],ring[k-1][j],ring[k][n],ring[k][j])}
    for(let j=1;j<7;j++){b.idx.push(ring[0][0],ring[0][j+1],ring[0][j]);b.idx.push(ring[3][0],ring[3][j],ring[3][j+1])}
  }
  // The pinnacle: a buttressed stump of the old shelf.
  const around=mobile?26:52,down=[0,.02,.06,.12,.2,.32,.5,.74,1]
  b.sheet(down.length-1,around,(u,v)=>{
    const k=down[Math.round(u*(down.length-1))],a=-v*tau,bed=noise(k*26,a>-3?3:3)
    const q=17.6+k*13+2.6*sin(a*3+1)*k**.4+(noise(cos(a)*4+9,sin(a)*4+k*3+9)-.5)*7*k**.35+(bed-.5)*4*(k>0)
    return [cos(a)*q,-.45-k*82,sin(a)*q,.62-.2*k+.3*(bed-.5)]
  })
  for(const [R,y,h] of [[17.7,-.45,.5],[15.9,.05,.5],[14.1,.55,.5]])b.sheet(4,mobile?28:60,(u,v)=>{
    const k=Math.round(u*4),a=-v*tau,chip=.35*smooth(.6,.75,noise(cos(a)*6+R,sin(a)*6+9))
    return [cos(a)*(k<3?R-chip*(k>0):k===3?R-1.9:0),y+(k===0?0:k===1?h-.06:h)-(k===1?.05:0),sin(a)*(k<3?R-chip*(k>0):k===3?R-1.9:0),.78+.2*(k>1)]
  })
  const floor=1.05,sides=mobile?10:20
  const column=(a,h,broken)=>{
    const R=11.2,x=cos(a)*R,z=sin(a)*R
    block(vec(x,floor+.2,z),vec(1),vec(0,0,1),2.05,.4,2.05,.86)
    const rows=[[.4,.98],[.55,1.02],[.7,.8],[.8,.86],[.95,.74],...Array.from({length:mobile?3:6},(_,i)=>[1.3+(h-2.2)*i/(mobile?2:5),.74-.12*i/(mobile?2:5)])]
    if(!broken)rows.push([h-.75,.6],[h-.6,.7],[h-.5,.66],[h-.25,1.02],[h,1.08])
    b.sheet(rows.length-1,sides,(u,v)=>{
      const k=Math.round(u*(rows.length-1)),[y,q]=rows[k],t=-v*tau,flute=k>4&&(broken||k<rows.length-5)?(Math.round(v*sides)%2?.9:1.03):1
      const jag=broken&&k===rows.length-1?.5*(noise(cos(t)*2+a*9,sin(t)*2+5)-.5)*2.4:0
      return [x+cos(t)*q*flute,floor+y+jag,z+sin(t)*q*flute,(flute<1?.6:.9)*(.86+.2*noise(y*1.3+a*4,3))]
    })
    if(broken){const c=b.add(x,floor+rows.at(-1)[0]-.25,z,.7),n=c-sides-1;for(let j=0;j<sides;j++)b.idx.push(c,n+j+1,n+j)}
  }
  const count=12,height=[1,1,1,1,.42,0,.6,.28,1,1,1,1]
  for(let i=0;i<count;i++)if(height[i])column((i+.5)*tau/count-PI/2,10.4*height[i],height[i]<1)
  // Architrave stones still span every pair that stands.
  for(let i=0;i<count;i++){
    const j=(i+1)%count
    if(height[i]<1||height[j]<1||i===count-1)continue
    const a=(i+1)*tau/count-PI/2,side=vec(cos(a),0,sin(a)),axis=vec(-sin(a),0,cos(a)),q=11.2*cos(PI/count)
    block(vec(cos(a)*q,floor+10.95,sin(a)*q),axis,side,5.76,1.1,1.7,.82)
    block(vec(cos(a)*q,floor+11.72,sin(a)*q),axis,side,6.1,.44,2.25,.96)
  }
  // Fallen drums and lintels lie where they came down.
  for(const [x,z,y,a,l,w] of [[8.5,7.6,.75,.4,4.2,1.35],[13.6,4,.35,1.2,2.6,1.35],[4.2,9.6,.8,2.3,2.2,1.4],[11.6,10.9,.1,2.7,3.4,1.5]])
    b.tube([vec(x-cos(a)*l/2,floor+y-.35,z-sin(a)*l/2),vec(x+cos(a)*l/2,floor+y-.15,z+sin(a)*l/2)],(t,q)=>w/2*(1+.05*cos(q*(mobile?4:8))),mobile?8:16,()=>.8)
  block(vec(6.4,floor+.55,5),vec(.8,.13,.58).normalize(),vec(-.58,0,.8),5.2,1,1.5,.84)
  // The tide circle: voussoirs of a full ring, open to the current.
  const n=mobile?16:26,R=6.1
  for(let i=0;i<n;i++){
    const a=(i+.5)*tau/n;if(i===Math.floor(n*.17)||i===Math.floor(n*.21))continue
    const out=vec(cos(a),sin(a),0)
    block(vec(cos(a)*R,floor+R+.5+sin(a)*R,0),vec(-sin(a),cos(a),0),vec(0,0,1),tau*R/n*.985,1.05+(i%2)*.16,1.5,.8+.12*(i%3))
    if(!mobile&&i%2)block(vec(cos(a)*(R+.72),floor+R+.5+sin(a)*(R+.72),0),out,vec(0,0,1),.36,.5,.9,1)
  }
  for(const s of [-1,1])block(vec(s*3.4,floor+.75,0),vec(1),vec(0,0,1),3,1.5,2.6,.84)
  // A broken causeway reached here from the shelf.
  for(const [z,l,y] of [[19.4,3.6,-.05],[23,3.3,-.2],[26.2,2.7,-.5]]){
    block(vec(-2,y-.35,z),vec(0,0,1),vec(1,0,0),l,.7,5,.86)
    for(const s of [-1,1])block(vec(-2+s*2.3,y+.3,z),vec(0,0,1),vec(1,0,0),l*.96,.7,.45,.95)
  }
  b.sheet(6,mobile?7:12,(u,v)=>{const a=-v*tau,q=2.1+u*u*3+.4*sin(a*4+u*9);return [-2+cos(a)*q,-.8-u*40,24.6+sin(a)*q*.8,.6-.25*u]})
  return b.done()
}

// Schools steer entirely in the vertex shader. Each fish keeps its place in a
// loose ribbon and gives way to whoever flies through it.
function school(name,count,kind,length,world,groups,seed){
  const r=dice(seed),n=groups.length,mesh=new T.InstancedMesh(fish(kind,!world.mobile),null,count),m=new T.Matrix4()
  for(let i=0;i<count;i++){
    const [x,y,z]=groups[i%n],s=r(.75,1.2)*length
    m.makeScale(s,s,s).setPosition(x,y,z);mesh.setMatrixAt(i,m)
  }
  const mat=finned(wet(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),world,world.web??null,{caustic:.5,key:'fish'}),kind,world.clock,{place:`
        vec3 lots=fract(sin(float(gl_InstanceID)*vec3(12.99,78.23,37.72)+.7)*4375.85);
        vec4 trip=vec4(lots.x,lots.yz*2.-1.,tour[gl_InstanceID%${n}]*(.93+.14*fract(lots.x*7.)));
        vec3 home=instanceMatrix[3].xyz;float size=length(instanceMatrix[0].xyz);
        float a=seaTime*(1.5/trip.w)*(home.y>4.?1.:-1.)+trip.x*1.25+home.x,way=home.y>4.?1.:-1.;
        vec3 spot=vec3(cos(a)*trip.w,sin(a*2.+home.z)*1.3,sin(a)*trip.w*.68);
        vec3 go=way*vec3(-sin(a)*trip.w,cos(a*2.+home.z)*2.6,cos(a)*trip.w*.68);
        go=normalize(go);
        spot+=vec3(go.z,0.,-go.x)*trip.y*1.5+vec3(0.,trip.z*1.25+.12*sin(seaTime*1.7+trip.x*40.),0.);
        vec3 shy=home+spot-guest;float part_=length(shy);spot+=shy/max(part_,.1)*max(0.,3.4-part_);
        vec3 across=normalize(vec3(-go.z,0.,go.x)),above=cross(across,go);
        mat3 steer=mat3(go,above,across);
        objectNormal=steer*objectNormal;swum=steer*swum+spot/size;`})
  const inner=mat.onBeforeCompile
  mat.onBeforeCompile=s=>{
    inner(s);s.uniforms.guest=guest;s.uniforms.tour={value:groups.map(q=>q[3])}
    s.vertexShader='uniform vec3 guest;uniform float tour['+n+'];\n'+s.vertexShader
  }
  mesh.material=mat;mesh.name=name;mesh.frustumCulled=false;world.scene.add(mesh)
}
const guest={value:new T.Vector3(0,-99,0)}

export function enrich(world){
  const {scene,mobile,party}=world
  const stone=wet(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),world,world.web??null,{key:'ruin',caustic:.9,paint:`{
    vec3 g=normalize(cross(dFdx(seaP),dFdy(seaP)));
    vec2 q=abs(g.y)>.6?seaP.xz:vec2(seaP.x*.8+seaP.z*.6,seaP.y);
    float a=texture2D(seaGrit,q*.03).r,b=texture2D(seaGrit,q*.12+.3).r,c=texture2D(seaGrit,q*.5).r;
    vec3 marble=mix(vec3(.5,.5,.44),vec3(.78,.74,.62),b);
    marble=mix(marble,vec3(.2,.25,.13),.62*smoothstep(.42,.74,a*.5+b*.5));
    marble=mix(marble,vec3(.55,.27,.32),.7*smoothstep(.6,.68,b*.6+c*.38));
    marble=mix(marble,vec3(.24,.22,.18),smoothstep(-3.2,-6.,seaP.y));
    marble=mix(marble,vec3(.8,.7,.5),.6*smoothstep(.75,.95,abs(g.y))*smoothstep(.4,.7,a)*step(-3.4,seaP.y));
    diffuseColor.rgb=vColor.rgb*marble*(.62+.75*c);}`})
  stone.userData.bump=1.3
  const temple=new T.Mesh(ruin(mobile),stone)
  temple.name='Sanctuary of the tide';temple.position.set(sanctuary.x,sanctuary.y,sanctuary.z);temple.castShadow=temple.receiveShadow=true
  scene.add(temple)
  const doors=buildPalace(world)
  const old=roofDragon(world)
  // Silver fusiliers stream over the drop, sunset basslets hug the reef heads.
  const y=(x,z,h)=>world.ground(x,z)+h
  school('Silver fusiliers',mobile?74:285,'fusilier',.62,world,
    [[-18,y(-18,-62,6),-66,17],[24,y(24,18,9),18,13],[-4,sanctuary.y+13,sanctuary.z,15],[32,29,-98,16],[62,20,-90,13]],91)
  school('Sunset basslets',mobile?52:190,'basslet',.3,world,
    [[-8.4,y(-8,61,3.1),61,2.6],[8.8,y(8,62,3.3),61.6,2.9],[-20,y(-20,30,2.8),30,3.6],[30,y(30,42,3),42,4],[-46,y(-46,-6,3),-6,4]],417)

  // One ray of the migration takes to company. When a rider crosses the
  // northern rim it drops in ahead and leads her out over the dark.
  const guide=scene.getObjectByName('Tidewing 3'),rider=vec(),before=vec(),heading=vec(0,0,-1),goal=vec(),from=vec(),turn=new T.Quaternion(),wild=new T.Quaternion(),mat=new T.Matrix4(),origin=vec(),up=vec(0,1,0)
  let lead=0,then=null
  return (time,camera,hero)=>{
    const dt=then===null?0:min(.1,max(0,time-then));then=time
    old.tick(time,hero);doors.tick(time,hero)
    if(party?.girl)party.girl.getWorldPosition(rider);else rider.set(hero.x,world.ground(hero.x,hero.z)+(hero.alt||0),hero.z)
    guest.value.copy(rider)
    if(!guide)return
    const jump=rider.distanceTo(before)>9
    if(!jump&&dt>0){goal.copy(rider).sub(before).setY(0);if(goal.length()>dt*2)heading.lerp(goal.normalize(),1-Math.exp(-dt*1.6)).normalize()}
    before.copy(rider)
    // Not over the palace: a ray that wide would pass through its roofs.
    const X=rider.x+heading.x*30,Z=rider.z+heading.z*30,halls=Z<-50&&X>0&&X<100||rider.z<-50&&rider.x>0&&rider.x<100
    const high=rider.y-world.ground(rider.x,rider.z),wanted=!halls&&high>2.2&&rider.z<-30&&shelf(rider.x,rider.z)>.5&&shelf(rider.x,rider.z)<1.9
    // After a cut the guide is already in place. Otherwise it glides over.
    if(jump){heading.set(0,0,-1);lead=wanted?1:0}
    lead+=((wanted?1:0)-lead)*(1-Math.exp(-dt*.7))
    if(lead<.004)return
    const k=lead*lead*(3-2*lead)
    from.copy(guide.position);wild.copy(guide.quaternion)
    goal.copy(rider).addScaledVector(heading,27);goal.y+=4.4+.8*sin(time*.6)+13*Math.exp(-((goal.x-sanctuary.x)**2+(goal.z-sanctuary.z)**2)/420);goal.x+=2.2*sin(time*.37)
    turn.setFromRotationMatrix(mat.lookAt(origin,heading,up))
    guide.position.lerpVectors(from,goal,k);guide.quaternion.slerpQuaternions(wild,turn,k)
  }
}
