// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {noise} from '../scenery/horizon.js'
import {random,smooth,clearing} from '../route.js'
import {parts,river,bank,valleyFloor} from '../scenery/starwatch.js'

export const look={exposure:1.02,glow:.1,saturation:1.02,chroma:.76,cel:.72,lift:[.003,.005,.011]}

const {sin,cos,PI,abs,min,max,hypot,exp,atan2}=Math,tau=PI*2
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=vec(0,1,0)
const mix=(a,b,t)=>a+(b-a)*t
function dice(seed){const roll=random(seed);return (a=0,b=1)=>a+(b-a)*roll()}

export const shots=[
  // Arrival: over the shoulder of the ridge, down to the one warm tent.
  {seconds:7.5,fov:50,camera:[[-25,69,83],[-17,66,75],[-9,64,69.5],[-3.4,62.7,66]],look:[[20,65,42],[7,64,52],[4.4,62.3,59.6]]},
  // Past the camp, then out toward the lights with the lens swinging behind.
  {seconds:9,fov:48,rider:[[25,64.6,73],[13,63.9,69.4],[3,63.3,67.7],[-6,63.6,64.5],[-16,64.6,54],[-29,67,36],[-40,69,16]],camera:{side:-4.6,up:.9,back:1.8,swing:1},look:'rider'},
  // Down the valley, above the mist, toward the lights by the river.
  {seconds:9,fov:54,rider:[[-40,78,14],[-50,76,-14],[-62,74,-44],[-76,73,-76]],camera:{side:1.9,up:1.9,back:6.2,swing:1},look:[[-112,46,-220],[-132,36,-330]]},
  // From the fire into the galaxy.
  {seconds:10,fov:54,camera:[[1.7,61.75,64.5],[1.5,62.6,65.4],[.6,65.5,67.6],[-.4,71,70]],look:[[3.4,61.1,61.4],[3.8,62.4,58],[3,76,30],[0,99,12]]}
]

// Triangles with a colour per corner. `n` is optional, for soft crowns.
function mould(){
  const pos=[],col=[],nor=[],idx=[]
  const put=(p,c,n)=>(pos.push(p.x,p.y,p.z),col.push(c[0],c[1],c[2]),n&&nor.push(n.x,n.y,n.z),pos.length/3-1)
  const tri=(a,b,c)=>idx.push(a,b,c)
  function face(points,c){const k=pos.length/3;for(const p of points)put(p,c);for(let i=2;i<points.length;i++)tri(k,k+i-1,k+i)}
  function build(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    g.setIndex(idx)
    if(nor.length)g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));else g.computeVertexNormals()
    return g
  }
  return {put,tri,face,build,pos}
}

// Mountain pine. Whorls of drooping boughs, each a folded, ragged frond.
function pineShape(whorls,arms,steps){
  const m=mould(),r=dice(411),bark=[.085,.062,.05]
  const sides=steps>2?7:5,trunk=[]
  for(let j=0;j<=4;j++)for(let i=0;i<sides;i++){
    const t=j/4,a=tau*i/sides,w=(.024*(1-t)+.002)*(j?1:1.7),out=vec(cos(a),.1,sin(a))
    trunk.push(m.put(vec(cos(a)*w+.012*sin(t*6),t*.98-(j?0:.05),sin(a)*w),bark.map(c=>c*(1.2-.6*t)),out))
    if(j){const k=j*sides+i,n=j*sides+(i+1)%sides;m.tri(trunk[k-sides],trunk[k],trunk[n]);m.tri(trunk[k-sides],trunk[n],trunk[n-sides])}
  }
  for(let w=0;w<whorls;w++){
    const t=w/(whorls-1),y=mix(.13,.965,t**.9),reach=.225*(1.03-t)**.82*(w%2?1:.84)+.012,n=max(3,Math.round(arms*(1-.45*t)))
    for(let i=0;i<n;i++){
      const a=tau*(i+(w%2)*.5)/n+r(-.25,.25)+w*.7,long=reach*r(.72,1.14),drop=mix(.42,-.45,t)+r(-.1,.1)
      if(t<.3&&r()<.2)continue
      const out=vec(cos(a),0,sin(a)),side=vec(-sin(a),0,cos(a)),light=r(.8,1.2)
      const at=s=>vec(.01*sin(y*6),y,0).addScaledVector(out,long*s).add(vec(0,long*(-drop*s+.42*s*s*(1-t*.6)),0))
      const tone=s=>{const f=light*mix(.2,1,s**.8)*mix(.75,1.1,t);return [.105*f+.035*s,.16*f+.045*s,.105*f+.03*s]}
      const soft=s=>out.clone().multiplyScalar(.75).add(vec(0,.55+.35*s,0)).normalize()
      let last=m.put(at(.04),tone(0),soft(0))
      for(let j=1;j<=steps;j++){
        const s=j/steps,next=m.put(at(s),tone(s),soft(s)),q=(j-.35)/steps
        for(const d of [-1,1]){
          const width=long*((steps>2?.62:.8)*(1-q*.62))*r(.75,1.2)
          const tip=m.put(at(min(1.04,q+.42/steps+.1)).addScaledVector(side,d*width).add(vec(0,-width*.34,0)),tone(.55+.45*q),soft(q).addScaledVector(side,d*.5).normalize())
          const root=m.put(at(max(.02,q-.75/steps)),tone(q*.6),soft(q))
          d>0?m.tri(root,next,tip):m.tri(next,root,tip)
        }
        last=next
      }
    }
  }
  return m.build()
}
// Bedded stone: slabs of uneven thickness lie on one another. Joints run down
// through all of them, so the pile still reads as a single broken block.
function crag(beds,corners){
  const m=mould(),r=dice(3307),plan=Array.from({length:corners},(_,i)=>{
    const a=(i+r(-.3,.3))/corners*tau,k=1/max(abs(cos(a)),abs(sin(a)))
    return [cos(a),sin(a),mix(1,k,.25)*r(.7,1.02)]
  })
  let y=-1
  for(let b=0;b<beds;b++){
    const t=b/(beds-1),h=(2/beds)*r(.55,1.45),inset=(1-.34*t*t)*r(.86,1.06),dx=r(-.06,.06)-.1*t,dz=r(-.06,.06)
    const own=plan.map(([u,v,k])=>{const w=k*inset*r(.92,1.05);return [u*w+dx,v*w+dz,r(-.03,.03)]})
    const at=(i,k,q)=>{const [u,v,d]=own[i%corners];return vec(u*k,q+d*h*2,v*k)}
    const tone=r(.72,1.1),side=[.98*tone,.95*tone,.9*tone],lip=side.map(c=>c*1.22),cap=[.72,.8,.6]
    const low=y,high=y+h,bevel=h*.16
    for(let i=0;i<corners;i++){
      m.face([at(i,.93,low),at(i,1,high-bevel),at(i+1,1,high-bevel),at(i+1,.93,low)],side.map(c=>c*(i%2?.92:1.04)))
      m.face([at(i,1,high-bevel),at(i,.955,high),at(i+1,.955,high),at(i+1,1,high-bevel)],lip)
      m.face([at(i,.955,high),vec(dx,high+.01,dz),at(i+1,.955,high)],b===beds-1?cap:lip.map(c=>c*.8))
    }
    y=high-h*.03
  }
  return m.build()
}
function instances(scene,name,g,mat,list){
  const o=new T.InstancedMesh(g,mat,list.length),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),s=vec(),p=vec(),c=new T.Color()
  list.forEach((d,i)=>{
    m.compose(p.set(d.x,d.y,d.z),q.setFromEuler(e.set(d.tx??0,d.yaw??0,d.tz??0)),s.set(d.sx,d.sy,d.sz??d.sx))
    o.setMatrixAt(i,m);o.setColorAt(i,c.setRGB(...(d.c??[1,1,1])))
  })
  o.name=name;o.computeBoundingSphere();scene.add(o)
  return o
}

// Turf on the ridge: dew-silvered crowns, dark heather in the hollows, straw
// on the dry shoulders. The cliffs show their beds.
function dressLand(scene,tex){
  const seen=new Set()
  scene.traverse(o=>{
    const m=o.name==='Walking surface'&&o.material
    if(!m||seen.has(m))return
    seen.add(m)
    const before=m.onBeforeCompile
    m.onBeforeCompile=function(s,r){
      before.call(this,s,r)
      const hook='#include <normal_fragment_maps>'
      s.fragmentShader=s.fragmentShader.replace(hook,`
      {
        vec3 P=terrain.xyz;
        float wide=texture2D(noiseTex,P.xz*.0007+.13).r,mid=texture2D(noiseTex,P.xz*.0031+.4).r,near_=texture2D(noiseTex,P.xz*.021).r;
        float open=(1.-pathMask)*(1.-cliffMask);
        float heath=smoothstep(.5,.6,wide*.55+mid*.5+.12*(near_-.5)),straw_=smoothstep(.53,.62,texture2D(noiseTex,P.xz*.0011+.71).r*.6+mid*.42);
        vec3 dew=mix(vec3(.062,.092,.058),vec3(.15,.185,.128),near_*.55+grit*.45);
        vec3 turf_=mix(dew,vec3(.21,.17,.085)*(.55+.8*near_),straw_*.8);
        turf_=mix(turf_,mix(vec3(.036,.028,.04),vec3(.115,.072,.115),grit*.6+near_*.4),heath*.85);
        diffuseColor.rgb=mix(diffuseColor.rgb,turf_*(.7+.6*near_),open*.78);
        // Beds of pale and dark stone run through the whole ridge.
        float bed=P.y*.17+P.x*.021+P.z*.012+1.9*texture2D(noiseTex,P.xz*.0009).r+.5*texture2D(noiseTex,(P.xz+P.y)*.006).r;
        float layer=texture2D(noiseTex,vec2(floor(bed)*.137,.37)).r,edge=smoothstep(0.,.1,fract(bed))*(1.-.35*smoothstep(.5,1.,fract(bed)));
        vec3 stone_=mix(vec3(.085,.084,.09),vec3(.19,.185,.175),smoothstep(.3,.7,layer))*(.55+.45*edge)*(.32+.8*texture2D(noiseTex,vec2((P.x+P.z)*.011,P.y*.004)).r);
        float worn_=dot(diffuseColor.rgb,vec3(.3,.6,.1));
        diffuseColor.rgb=mix(diffuseColor.rgb,worn_*vec3(1.02,1.,.86),pathMask*.55);
        diffuseColor.rgb=mix(diffuseColor.rgb,stone_,cliffMask*.85);
        // Below the ridge lies the shadowed valley wood, soft under the mist.
        float under=smoothstep(14.,-1.,P.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.02,.02)*(.5+near_),under);
      }
      ${hook}`)
    }
    m.customProgramCacheKey=()=>'ember-ridge-land'
  })
}

// Cold air lies in the valley like water. Each sheet fades where it meets
// the ground, so there is no cut line along the cliff.
function mist(world){
  const {scene,clock,ground,mobile,tex}=world,pos=[],info=[],idx=[]
  const levels=mobile?[[9,.62],[21,.42]]:[[6,.6],[13,.5],[21,.42],[30,.3]]
  const rings=mobile?9:15,spokes=mobile?56:96
  for(const [n,[y,a]] of levels.entries()){
    const start=pos.length/3
    for(let j=0;j<=rings;j++)for(let i=0;i<spokes;i++){
      const t=j/rings,q=tau*i/spokes+n*.4,r=1/max(abs(cos(q))/119,abs(sin(q)/(sin(q)>0?66:62)))
      const d=r*.97+(j?300*(j/rings)**1.7:0),x=cos(q)*d,z=61+sin(q)*d
      const h=y+3*noise(x*.02+n*9,z*.02+5)
      const shore=max(smooth(1,11,h-ground(x,z)),0)
      // The hills across the gap rise through the sheet, so thin it there.
      const fade=shore*(1-smooth(.62,1,t))*(z<-140?1-smooth(-140,-205,z)*.75:1)
      pos.push(x,h,z);info.push(a*fade,n,y)
      if(j){const k=start+j*spokes+i,m=start+j*spokes+(i+1)%spokes;idx.push(k-spokes,k,m,k-spokes,m,m-spokes)}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('info',new T.Float32BufferAttribute(info,3));g.setIndex(idx)
  const o=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time:clock,vapor:{value:tex??null}},
    vertexShader:'attribute vec3 info;varying vec3 at,q;void main(){at=position;q=info;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 at,q;uniform float time;uniform sampler2D vapor;
      void main(){
        vec2 p=at.xz*.00052+q.y*.31+vec2(time*.00016,time*.00007);
        float n=texture2D(vapor,p).r*.62+texture2D(vapor,p*2.6-time*.00021).r*.27+texture2D(vapor,p*6.3).r*.11;
        float e=texture2D(vapor,p+vec2(.006,.004)).r*.62+texture2D(vapor,p*2.6-time*.00021+vec2(.012,.008)).r*.27+.055;
        float body=smoothstep(.3,.62,n);
        vec3 eye=cameraPosition-at;float d=length(eye),flat_=abs(eye.y)/d;
        // Seen edge on a sheet would be a line, so it thins out there.
        float a=q.x*body*smoothstep(.0,.09,flat_)*smoothstep(6.,40.,d);
        float lit=clamp(.45+(n-e)*3.2,0.,1.);
        vec3 c=mix(vec3(.022,.038,.07),vec3(.16,.215,.31),lit*.7+.3*body);
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`}))
  o.name='Ember Ridge • valley mist';o.renderOrder=1;o.frustumCulled=false;scene.add(o)
}

// Thin wisps cross the ridge at walking distance.
function wisps({scene,clock,ground,trail,mobile,tex}){
  const r=dice(631),pos=[],uv=[],seed=[],idx=[]
  for(let i=0,n=0;n<(mobile?12:30)&&i<400;i++){
    const x=r(-104,104),z=r(12,118),y=ground(x,z)
    // Air settles in hollows, never over the camp.
    if(hypot(x-3,z-62)<17||y>58.5&&r()<.8||trail(x,z)<3)continue
    const w=r(7,15),h=r(1.1,2.3),k=pos.length/3,s=r()
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){pos.push(x,y+h*.75,z);uv.push(u*w,v*h);seed.push(s)}
    idx.push(k,k+1,k+2,k,k+2,k+3);n++
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('seed',new T.Float32BufferAttribute(seed,1));g.setIndex(idx)
  const o=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock,vapor:{value:tex??null}},
    vertexShader:`attribute float seed;uniform float time;varying vec2 p;varying float far,s;
      void main(){p=sign(uv);s=seed;vec4 v=viewMatrix*vec4(position+vec3(3.*sin(time*.05+seed*40.),0.,0.),1.);far=length(v.xyz);v.xy+=uv;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 p;varying float far,s;uniform float time;uniform sampler2D vapor;
      void main(){
        float n=texture2D(vapor,p*vec2(.11,.035)+s*7.-vec2(time*.006,0.)).r*.7+texture2D(vapor,p*vec2(.31,.09)+s*3.-time*.004).r*.3;
        float a=smoothstep(1.,.1,dot(p,p)+(n-.5)*1.1)*(1.-p.y*p.y)*smoothstep(9.,24.,far)*(1.-smoothstep(90.,150.,far))*.2;
        gl_FragColor=vec4(mix(vec3(.05,.08,.14),vec3(.17,.225,.32),n),a);
        #include <colorspace_fragment>
      }`}))
  o.name='Ember Ridge • drifting wisps';o.renderOrder=3;o.frustumCulled=false;scene.add(o)
}

// Boughs move with the same slow wind as the old pine by the tent.
function boughs(clock){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:.01})
  m.onBeforeCompile=s=>{
    s.uniforms.wind=clock
    s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;float reach=length(position.xz)*2.+position.y*position.y*.3;
      transformed.xz+=vec2(sin(wind*.9+root.x*.2+position.y*3.),cos(wind*.7+root.z*.2+position.x*9.))*.012*reach;`)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
  }
  return m
}
function growth(world){
  const {scene,clock,ground,trail,block,mobile}=world,r=dice(9241),trees=[],stones=[]
  const clear=(x,z,gap,room)=>trail(x,z)>gap&&clearing(x,z)>room&&hypot(x,z-72)>room+2&&hypot(x-3,z-61)>15
  // Copses: [x,z,spread,count]. Sight lines to the tent and river stay open.
  const copses=[[39,51,9,13],[27,42,5,5],[-31,97,10,9],[24,118,9,7],[-93,48,9,9],[100,66,9,9],[60,64,7,6],[-28,9,8,6],[92,14,9,8],[-101,104,9,7],[38,7,8,6],[-46,54,5,4]]
  for(const [x,z,w,n] of copses)for(let i=0;i<n*(mobile?.5:1);i++){
    const a=i*2.4+r(-.4,.4),d=w*((i+.4)/n)**.55,u=x+cos(a)*d,v=z+sin(a)*d
    const y=ground(u,v),tall=r(5.2,8.4)*(1-.35*d/w)*(r()<.2?.55:1)
    if(y<38||!clear(u,v,1.7,5.5))continue
    trees.push({x:u,y:y-.12,z:v,yaw:r(0,tau),tx:r(-.04,.04),tz:r(-.05,.05),sx:tall*r(.92,1.15),sy:tall,c:[r(.85,1.15),r(.9,1.12),r(.85,1.1)]})
    block(u,v,.24)
  }
  // Ledges break through the turf in the direction the beds are tilted.
  const ledges=[[-13,54,2.2],[16.5,50,2.6],[-17,82,2],[22,79,2.2],[-40,62,3],[48,44,3.2],[-74,46,3],[88,48,3],[10,24,2.6],[-30,20,2.8],[66,112,2.8],[-60,108,2.8],[30,30,2.5],[-9.5,103,2.4]]
  for(const [x,z,w] of ledges)for(let i=0;i<(mobile?2:5);i++){
    const u=x+(i?r(-1,1)*w*1.25:0),v=z+(i?r(-1,1)*w*.8:0),s=w*(i?r(.2,.55):.72),y=ground(u,v)
    if(!clear(u,v,s+1.1,s+4.2))continue
    stones.push({x:u,y:y-s*.16,z:v,yaw:.5+r(-.25,.25),tx:.1,tz:-.16+r(-.05,.05),sx:s*r(.95,1.3),sy:s*r(.36,.52),sz:s*r(.7,.95),c:[r(.85,1.1),r(.85,1.05),r(.85,1.05)]})
    if(s>.5)block(u,v,s*.72,s*.5)
  }
  // Wide slabs break out along the lip of the cliff, so the turf has an edge.
  const rim=mobile?20:46
  for(let i=0;i<rim;i++){
    const t=(i+r(.1,.9))/rim*3,k=Math.floor(t),f=t-k
    const [x,z]=k===0?[-r(105,110),mix(14,116,f)]:k===1?[mix(-104,104,f),r(7,11.5)]:[r(105,110),mix(14,116,f)]
    const y=ground(x,z),s=r(2.4,5),h=r(.8,1.7)
    if(!clear(x,z,s+1.1,s+4))continue
    stones.push({x,y:y-h*.5,z,yaw:r(-.5,.5)+(k===1?0:PI/2),tx:.08+r(-.05,.05),tz:-.1+r(-.06,.06),sx:s*r(.9,1.3),sy:h,sz:s*r(.5,.8),c:[r(.75,1),r(.76,1),r(.74,1)]})
  }
  const wood=instances(scene,'Ember Ridge • mountain pines',mobile?pineShape(12,7,2):pineShape(19,9,3),boughs(clock),trees)
  wood.castShadow=true
  const stone=new T.MeshLambertMaterial({color:0x8a8064,vertexColors:true});stone.userData.bump=1.7
  const rock=instances(scene,'Ember Ridge • bedded ledges',crag(mobile?4:6,mobile?7:11),stone,stones)
  rock.castShadow=rock.receiveShadow=true
}

// Hollin, the hamlet by the river. Its people know the lamp on the ridge.
function hamlet({scene,clock,mobile,tex}){
  const r=dice(1187),m=mould(),glow=[],homes=[]
  const lit=[2.6,1.35,.46],dark=[.018,.022,.032]
  function house(x,y,z,yaw,w,d,h,opt={}){
    const X=vec(cos(yaw),0,-sin(yaw)),Z=vec(sin(yaw),0,cos(yaw)),at=(u,v,q)=>vec(x,y+v,z).addScaledVector(X,u).addScaledVector(Z,q)
    const wall=[.42,.38,.33].map(c=>c*1.5*r(.75,1.15)),roof=[.24,.235,.25].map(c=>c*r(.8,1.3)),top=h+w*(opt.steep??.52)
    for(const s of [-1,1]){
      m.face([at(-w/2*s,-2.5,d/2*s),at(w/2*s,-2.5,d/2*s),at(w/2*s,h,d/2*s),at(0,top,d/2*s),at(-w/2*s,h,d/2*s)],wall)
      m.face([at(w/2*s,-2.5,d/2*s),at(w/2*s,-2.5,-d/2*s),at(w/2*s,h,-d/2*s),at(w/2*s,h,d/2*s)],wall)
      const e=w*.09,o=d/2+.45
      m.face([at(s*(w/2+.5),h-e*2.2,o*s),at(s*(w/2+.5),h-e*2.2,-o*s),at(0,top+.16,-o*s),at(0,top+.16,o*s)],roof)
      m.face([at(s*(w/2+.5),h-e*2.2-.3,-o*s),at(s*(w/2+.5),h-e*2.2-.3,o*s),at(0,top-.2,o*s),at(0,top-.2,-o*s)],dark)
    }
    if(!opt.bare){const u=w*.2;m.face([at(u-.5,h,.5),at(u+.5,h,.5),at(u+.5,top+1.2,.5),at(u-.5,top+1.2,.5)],wall);m.face([at(u+.5,h,.5),at(u+.5,h,-.5),at(u+.5,top+1.2,-.5),at(u+.5,top+1.2,.5)],wall)}
    const pane=(u,v,q,sx,sy,end)=>{
      const c=r()<.72?lit.map(a=>a*r(.45,1.15)):dark
      m.face(end?[at(u-sx,v-sy,q),at(u+sx,v-sy,q),at(u+sx,v+sy,q),at(u-sx,v+sy,q)]:[at(q,v-sy,u+sx),at(q,v-sy,u-sx),at(q,v+sy,u-sx),at(q,v+sy,u+sx)],c)
    }
    for(const s of [-1,1])pane(s*w*.23,h*.5,d/2+.06,.55,.72,true)
    if(h>4)pane(0,h*1.02,d/2+.06,.5,.6,true)
    for(let i=0;i<3;i++)pane((i-1)*d*.29,h*.52,w/2+.06,.5,.68,false)
    homes.push([x,y+h*.5,z])
  }
  for(let i=0;i<46;i++){
    const side=i%2?1:-1,z=-286-i*2.75+r(-3,3),row=i%5<3?0:1,width=8+row*17+r(0,7)
    if(z<-334&&z>-347&&!row)continue
    const {x,y}=valleyFloor(z,side,width)
    house(x,y+.3,z,r(-.35,.35)+(side>0?-.35:.35),r(5.6,7.6),r(7.5,11),r(3.4,5.4))
  }
  // The chapel keeps its bell lamp burning.
  {const {x,y}=valleyFloor(-322,1,31);house(x,y+.5,-322,-.2,9,17,7,{steep:.8,bare:true});house(x-1,y+.5,-312,-.2,5,5,16,{steep:1.5,bare:true});glow.push([x-1,y+15.5,-309,5.2,1])}
  // A stone bridge of three arches, with a lamp on every pier.
  {
    const z=-340,x=river(z),w=bank(z)+9,deck=t=>30.6+2.2*(1-t*t),n=18,stone=[.33,.32,.31]
    for(let i=0;i<n;i++){
      const a=i/n*2-1,b=(i+1)/n*2-1,arch=t=>{const f=abs(((t+1)*1.5)%1-.5)*2;return 27+(1-f**2.6)*3.4*(1-.25*t*t)}
      for(const s of [-1,1])m.face([vec(x+a*w,arch(a),z+s*2.4),vec(x+b*w,arch(b),z+s*2.4),vec(x+b*w,deck(b)+.9,z+s*2.4),vec(x+a*w,deck(a)+.9,z+s*2.4)],stone)
      m.face([vec(x+a*w,deck(a),z+2.4),vec(x+b*w,deck(b),z+2.4),vec(x+b*w,deck(b),z-2.4),vec(x+a*w,deck(a),z-2.4)],stone.map(c=>c*.8))
    }
    for(const t of [-1,-.34,.34,1])glow.push([x+t*w,deck(t)+3,z+2.4,2.6,1])
  }
  // Lamps along both banks. Their reflections reach toward the ridge.
  for(let i=0;i<22;i++){
    const side=i%2?1:-1,z=-272-i*6.6,{x,y}=valleyFloor(z,side,2.5)
    glow.push([x,y+3,z,2.1,1])
    glow.push([x-side*4.6,27.25,z+4,0,2])
  }
  for(const [x,y,z] of homes)if(r()<.6)glow.push([x,y,z+4,r(3.4,5.6),.55])
  // Farms and shepherds, ever fewer up the valley.
  for(let i=0;i<34;i++){
    const z=-420-r(0,1)**1.4*560,side=r()<.5?-1:1,{x,y}=valleyFloor(z,side,r(14,150))
    glow.push([x,y+3,z,r(2.2,3.8)*(1+(-z-420)/900),r(.5,1)])
  }
  const town=new T.Mesh(m.build(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  // A window is any corner brighter than plaster can be. It glows by itself.
  town.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(vColor.r>1.){totalEmissiveRadiance+=vColor.rgb*1.3;diffuseColor.rgb=vec3(.01);}')}
  town.name='Hollin • houses and bridge';scene.add(town)

  const pos=[],uv=[],info=[],idx=[]
  for(const [x,y,z,size,power] of glow){
    const k=pos.length/3,phase=r(0,6.28)
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const flat=power===2
      pos.push(x+(flat?u*1.1+v*4.5:0),y,z+(flat?(v+1)*9:0));uv.push(u,v);info.push(flat?0:size,flat?.5:power,phase)
    }
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('info',new T.Float32BufferAttribute(info,3));g.setIndex(idx)
  const lamps=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{time:clock,vapor:{value:tex??null}},
    vertexShader:`attribute vec3 info;uniform float time;varying vec2 p;varying vec3 q,w;
      void main(){p=uv;q=info;w=position;vec4 v=viewMatrix*vec4(position,1.);v.xy+=uv*info.x;v.z+=info.x;
        q.y*=.9+.1*sin(time*(1.+.2*info.z)+info.z*9.);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 p;varying vec3 q,w;uniform float time;uniform sampler2D vapor;
      void main(){
        float d=dot(p,p),a;
        if(q.x>0.)a=exp(-d*34.)*2.4+exp(-d*5.)*.2*(1.-d);
        else a=exp(-p.x*p.x*4.)*(1.-smoothstep(-.6,1.,p.y))*smoothstep(-1.,-.85,p.y)*smoothstep(.25,.7,texture2D(vapor,vec2(w.x*.002,w.z*.02-time*.004)).r)*.8;
        gl_FragColor=vec4(vec3(1.,.55,.2)*max(a,0.)*q.y,1.);
        #include <colorspace_fragment>
      }`}))
  lamps.name='Hollin • lamplight';lamps.renderOrder=2;lamps.frustumCulled=false;scene.add(lamps)

  // Spruce woods stand on both banks and give the valley its scale.
  const s=mould(),tone=t=>[.04+.05*t,.066+.07*t,.052+.05*t],sides=mobile?4:6
  for(let j=0;j<3;j++){
    const y=.16+j*.24,w=.2-.052*j,tip=s.put(vec(0,y+.42-.02*j,0),tone(1),up)
    let first
    for(let i=0;i<=sides;i++){
      const a=tau*i/sides+j,k=s.put(vec(cos(a)*w*(i%2?.8:1.1),y-(i%2?0:.05),sin(a)*w*(i%2?.8:1.1)),tone(.1),vec(cos(a),.4,sin(a)).normalize())
      if(i)s.tri(tip,k,k-1);first??=k
    }
  }
  const list=[],want=mobile?170:620
  for(let i=0;i<9000&&list.length<want;i++){
    const z=-190-r()**1.5*620,side=r()<.5?-1:1,width=9+r()**1.5*230,{x,y}=valleyFloor(z,side,width)
    if(noise(x*.021+40,z*.021+80)<.5||z<-268&&z>-420&&width<46)continue
    const h=r(8,15)*(1-z/2600);list.push({x,y:y-.8,z,yaw:r(0,tau),sx:h*r(.9,1.2),sy:h,c:[r(.7,1.2),r(.75,1.15),r(.8,1.15)]})
  }
  instances(scene,'Hollin • river woods',s.build(),new T.MeshLambertMaterial({vertexColors:true}),list)
}

// Small signs that somebody is expected at the fire tonight.
function welcome({scene,ground,trail,block,mobile}){
  const {tube,oval,draw}=parts(),light=parts(),r=dice(4471)
  const on=(x,z,h=0)=>vec(x,ground(x,z)+h,z),ring=(c,w,h=0,n=17)=>Array.from({length:n},(_,i)=>c.clone().add(vec(cos(i/(n-1)*tau)*w,h,sin(i/(n-1)*tau)*w)))
  const bark=0x4d3324,cut=0xc79a62,sides=mobile?8:14
  // A round of pine with a folded wool blanket: the empty seat.
  {
    const x=1.5,z=60.75,c=on(x,z)
    tube([c.clone().add(vec(0,-.12,0)),c.clone().add(vec(0,.02,0)),c.clone().add(vec(.005,.17,0)),c.clone().add(vec(0,.315,0))],[.31,.272,.247,.255],bark,sides+4)
    tube([c.clone().add(vec(0,.31,0)),c.clone().add(vec(0,.326,0))],.23,cut,sides+4)
    for(const w of [.07,.13,.19])tube(ring(c,w,.328),.004,0x8b6238,4)
    for(let j=0;j<3;j++)oval(c.clone().add(vec(.012*j,.345+j*.036,-.01*j)),.185,.027,.135,[0x5a4a63,0x77667a,0x5a4a63][j],sides+4,.35)
    for(const u of [-.09,.09])tube(Array.from({length:9},(_,i)=>{const a=PI*(i/8);return c.clone().add(vec(u*.94-.05*cos(a),.36+.085*sin(a)**.4,u*.35+.135*cos(a)))}),.009,0xd6b070,5)
    block(x,z,.3)
  }
  // Two cups, a loaf and a honey jar on a flat stone between seat and fire.
  {
    const x=1.98,z=61.62,c=on(x,z)
    oval(c.clone().add(vec(0,.05,0)),.33,.135,.24,0x5f5a55,sides+4,.5)
    for(const [u,v,h] of [[-.12,.05,0x3f7f8c],[.1,.09,0xb6503a]]){
      const k=c.clone().add(vec(u,.18,v));tube([k,k.clone().add(vec(0,.055,0)),k.clone().add(vec(0,.1,0))],[.036,.048,.053],h,sides)
      light.oval(k.clone().add(vec(0,.101,0)),.046,.003,.046,0x4a2410,sides)
      tube(Array.from({length:8},(_,i)=>k.clone().add(vec(-.05-.032*sin(i/7*PI),.052+.034*cos(i/7*PI),0))),.007,h,5)
    }
    oval(c.clone().add(vec(.02,.222,-.09)),.115,.052,.066,0xb87538,sides,.4)
    for(const u of [-.05,0,.05])tube([c.clone().add(vec(.02+u-.02,.268,-.13)),c.clone().add(vec(.02+u+.02,.268,-.05))],.007,0xe0b57a,5)
  }
  // Split wood, stacked for a long night, with the hatchet left in the block.
  {
    const x=7.35,z=62.2,yaw=.62,base=on(x,z),X=vec(cos(yaw),0,sin(yaw)),Z=vec(-sin(yaw),0,cos(yaw))
    for(let row=0;row<4;row++)for(let i=0;i<7-row;i++){
      const w=r(.062,.082),u=(i-(6-row)/2)*.158+r(-.01,.01),l=r(.23,.29),p=base.clone().addScaledVector(X,u);p.y=ground(p.x,p.z)+.05+row*.132
      tube([p.clone().addScaledVector(Z,-l),p.clone().addScaledVector(Z,l)],w,r()<.4?0x7a5233:bark,7)
      for(const s of [-1,1])tube([p.clone().addScaledVector(Z,s*l),p.clone().addScaledVector(Z,s*(l+.004))],w*.86,r()<.5?cut:0xb58450,7)
    }
    const b=on(8.05,63.05);tube([b.clone().add(vec(0,-.1,0)),b.clone().add(vec(0,.34,0))],[.25,.21],bark,sides+2);tube([b.clone().add(vec(0,.338,0)),b.clone().add(vec(0,.35,0))],.19,cut,sides+2)
    tube([b.clone().add(vec(.02,.41,.03)),b.clone().add(vec(-.2,.62,.16)),b.clone().add(vec(-.32,.72,.24))],[.017,.015,.02],0xa2703f,8)
    oval(b.clone().add(vec(.03,.385,.02)),.085,.06,.018,0x59636d,8,-.5)
    block(x,z,.52);block(8.05,63.05,.25)
  }
  // Paper lights hang from the tent to a crooked hazel pole.
  {
    const foot=on(7.1,64.15),top=foot.clone().add(vec(.1,2.28,-.06)),a=vec(4.29,ground(5.47,59.63)+2.3,60.52)
    tube([foot.clone().add(vec(0,-.25,0)),foot.clone().add(vec(.07,.8,.03)),foot.clone().add(vec(-.02,1.6,-.03)),top],[.045,.036,.03,.02],0x5d4430,8)
    tube([top,foot.clone().add(vec(.95,.02,.75))],.008,0xb99a68,5);tube([foot.clone().add(vec(.93,-.1,.74)),foot.clone().add(vec(1,.2,.8))],.02,0x6e4d30,7)
    const line=t=>a.clone().lerp(top,t).add(vec(0,-.52*4*t*(1-t)*.62,0))
    tube(Array.from({length:23},(_,i)=>line(i/22)),.007,0xc9ab78,5)
    for(let i=0;i<7;i++){
      const p=line((i+.8)/7.6),h=[.095,.075,.1,.08,.098,.07,.088][i],w=h*.72,c=[0xffb45a,0xff8d4a,0xffd08a,0xff9a5a][i%4]
      tube([p,p.clone().add(vec(0,-.06,0))],.004,0x3a2a20,4)
      light.oval(p.clone().add(vec(0,-.06-h,0)),w,h,w,c,sides)
      for(const q of [-.06,-.06-2*h])tube([p.clone().add(vec(0,q-.008,0)),p.clone().add(vec(0,q+.008,0))],w*.42,0x4a2f20,8)
      if(!mobile)for(const q of [.35,.7,1,1.3,1.65])tube(ring(p.clone().add(vec(0,-.06-h*q,0)),w*Math.sqrt(max(.05,1-(q-1)**2))*1.01,0,13),.0022,0x8a4a22,3)
    }
    block(7.1,64.15,.09)
  }
  // Candle jars set out along the last steps, from the trail to the fire.
  for(const [x,z] of [[1.95,67.05],[2.35,65.95],[1.15,64.75],[1.05,63.75]]){
    if(trail(x,z)<.95)continue
    const c=on(x,z);tube(ring(c,.055,.13,13),.007,0x7d8a92,5);tube([c.clone().add(vec(0,-.02,0)),c.clone().add(vec(0,.03,0))],[.062,.058],0x6b5a48,sides)
    light.oval(c.clone().add(vec(0,.085,0)),.05,.062,.05,0xff9c3f,sides)
    light.oval(c.clone().add(vec(0,.1,0)),.014,.036,.014,0xfff0b8,6)
  }
  draw(scene,'Ember Ridge • places set for a guest',true)
  const glowing=light.draw(scene,'Ember Ridge • candles and paper lights',false)
  glowing.material.color.setRGB(1.25,1.08,.92)
}

export function enrich(world){
  dressLand(world.scene,world.tex)
  mist(world);wisps(world);growth(world);hamlet(world);welcome(world)
  return null
}
