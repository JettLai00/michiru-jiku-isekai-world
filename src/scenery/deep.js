import * as T from 'three'
import {random,smooth,size,res,clearing,seabed} from '../route.js'
import {palace,palaceRoom,inCourt,ledge} from '../palace-ground.js'
import {noise} from './horizon.js'

const {sin,cos,PI,abs,min,max,sqrt}=Math,tau=2*PI
const vec=(...p)=>new T.Vector3(...p),radial=(a,r,y=0)=>vec(cos(a)*r,y,sin(a)*r)
const color=hex=>new T.Color(hex)
const tint=(lo,hi,k)=>color(lo).lerp(color(hi),T.MathUtils.clamp(k,0,1))
const stream=seed=>{
  const roll=random(seed)
  return (a=0,b=1)=>a+(b-a)*roll()
}

// Lightweight batches hold all the fixed geometry for each type of material.
function batch(){
  const pos=[],rgb=[],uv=[],idx=[]
  function vertex(p,c,u=0,v=0){
    pos.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b);uv.push(u,v)
    return pos.length/3-1
  }
  function quad(a,b,c,d){idx.push(a,b,c,a,c,d)}
  function flush(scene,mat,name,pad=0,solid=false){
    const geo=new T.BufferGeometry()
    for(const [key,a,n] of [['position',pos,3],['color',rgb,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(a,n))
    geo.setIndex(idx)
    if(mat.isMeshLambertMaterial)geo.computeVertexNormals()
    geo.computeBoundingSphere();geo.boundingSphere.radius+=pad
    const mesh=new T.Mesh(geo,mat)
    mesh.name=name;mesh.castShadow=mesh.receiveShadow=solid
    scene.add(mesh)
    return mesh
  }
  return {vertex,quad,idx,flush}
}

// Periodic distance to the fold between two neighbouring wave lenses.
// Store the broad and narrow focus together so the web filters down cleanly.
export function focusMap(){
  const r=stream(51217),n=384,N=10
  const centers=Array.from({length:N*N},()=>[r(.12,.88),r(.12,.88)])
  const data=new Uint8Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n*N,y=j/n*N,X=Math.floor(x),Y=Math.floor(y)
    let first=8,second=8
    for(let v=Y-1;v<=Y+1;v++)for(let u=X-1;u<=X+1;u++){
      const c=centers[(u+N)%N+N*((v+N)%N)]
      const d=(x-u-c[0])**2+(y-v-c[1])**2
      if(d<first){second=first;first=d}else if(d<second)second=d
    }
    const gap=Math.sqrt(second)-Math.sqrt(first)
    data[j*n+i]=Math.round(142*Math.exp(-gap*gap*390)+113*Math.exp(-gap*gap*31))
  }
  const map=new T.DataTexture(data,n,n,T.RedFormat)
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true;map.needsUpdate=true
  return map
}

// Read the underside of the moving water in world space. Inside the bright
// refracted window one sees daylight. At grazing angles the deep blue returns.
function surface({scene,clock,tex},focus){
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{time:clock,grit:{value:tex},web:{value:focus},deep:{value:scene.fog.color}},
    vertexShader:`varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`varying vec3 direction;
      uniform sampler2D grit,web; uniform vec3 deep; uniform float time;
      void main(){
        vec3 d=normalize(direction);
        float h=max(.04,d.y);
        vec2 p=(cameraPosition.xz+(122.-cameraPosition.y)*d.xz/h)*.006;
        vec2 u=vec2(time*.003,-time*.005);
        vec2 v=p*vec2(1.,1.8);
        float wave=texture2D(grit,v+u).r;
        float crosswave=texture2D(grit,v.yx*1.8-u).r;
        vec2 distort=vec2(wave,crosswave)-.5;
        float scale=.68*wave+.45*crosswave+.19*texture2D(grit,3.4*v+u).r;
        float lines=texture2D(web,p+distort*.14+u).r;
        float fine=texture2D(web,v.yx*1.65-distort*.23-u).r;
        // Snell's window closes at the critical angle. A tilted surface
        // breaks the edge and sends slivers of sky between the crests.
        vec3 normal=normalize(vec3(distort.x*.32,1.,distort.y*.35));
        float incidence=max(0.,dot(d,normal));
        float daylight=smoothstep(.609,.737,incidence);
        vec3 sun=normalize(vec3(-.49,.81,-.338));
        float beam=max(0.,dot(sun,d));
        float glass=smoothstep(.639,.663,incidence)*(1.-smoothstep(.669,.711,incidence));
        float sheet=smoothstep(.09,.55,d.y);
        vec3 col=mix(deep,vec3(.005,.42,.63),smoothstep(.02,.52,h));
        col=mix(col,vec3(.25,.855,.985),daylight*.852);
        col+=vec3(.206,.314,.311)*glass*(.23+.77*lines);
        col*=1.+sheet*1.67*(scale-.64);
        col+=vec3(.38,.86,.96)*(.51*lines+.22*fine+.42*smoothstep(.76,.96,scale))*sheet;
        col+=vec3(.75,.98,1.)*(.36*pow(beam,8.)+1.6*pow(beam,70.)+.19*pow(beam,3.)*lines*sheet);
        col*=.33+.67*smoothstep(-.59,.04,d.y);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  const sky=new T.Mesh(new T.SphereGeometry(5,24,16),mat)
  sky.name='Underside of the sea';sky.frustumCulled=false;sky.renderOrder=100;scene.add(sky)
}

function shafts({scene,clock,tex}){
  const light=batch(),r=stream(682)
  function column(x,z,w,opacity){
    const c=new T.Color(w,opacity,r())
    const p=vec(x,0,z)
    const k=light.vertex(p,c,-1,0)
    light.vertex(p,c,1,0);light.vertex(p,c,1,1);light.vertex(p,c,-1,1)
    light.quad(k,k+1,k+2,k+3)
  }
  for(const [x,z,w] of [[14,6,32],[78,-35,24],[-52,-43,15],[-64,62,19],[78,105,31],[20,-96,41],[-42,128,22],[133,6,30]]){
    column(x,z,w,.16)
    for(let j=0;j<5;j++)column(x+r(-w,w),z+r(-7,7),w*r(.04,.29),r(.06,.23))
  }
  const m=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{time:clock,field:{value:tex}},
    vertexShader:`attribute vec3 color; varying vec4 bundle; varying vec3 offset;
      void main(){
        vec3 axis=vec3(-74.,122.,-51.);
        vec3 right=normalize(cross(axis,cameraPosition-position));
        vec3 p=position+axis*uv.y+uv.x*color.x*right*(1.22-.52*uv.y);
        bundle=vec4(uv,color.yz);offset=p-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform sampler2D field;uniform float time; varying vec4 bundle; varying vec3 offset;
      void main(){
        float d=length(offset);
        float u=bundle.x,w=bundle.y;
        float a=texture2D(field,vec2(u*.31+bundle.w,time*.022+w*.015)).r;
        float b=texture2D(field,vec2(u*.073+bundle.w,w*.025-time*.009)).r;
        float falloff=(1.-smoothstep(.0,1.,abs(u)))*smoothstep(4.,29.,d)*(1.-smoothstep(149.,265.,d));
        float intensity=falloff*bundle.z*(.362+w*1.13)*smoothstep(.03,.19,w);
        float scatter=clamp(dot(normalize(offset),normalize(vec3(-74.,122.,-51.))),0.,1.);
        float strands=texture2D(field,vec2(u*.46+bundle.w+.031*a,time*.014+w*.009)).r;
        intensity*=.77+.91*pow(scatter,4.);
        gl_FragColor=vec4(.486,.93,1.,intensity*(.34+1.47*smoothstep(.297,.76,.32*a+.38*b+.3*strands)));
        #include <colorspace_fragment>
      }`
  })
  light.flush(scene,m,'Refracted shafts',168)
}

// The rim of the shelf. Below 1 is reef, above it the sand spills into the
// trench. The same line shapes the ground in route.js.
export const shelf=(x,z)=>sqrt((x/119)**2+((z-26)/99)**2)+.03*sin(z*.13+x*.04)+.033*cos(x*.15+z*.06)
const drop=(x,z,s=shelf(x,z))=>{
  if(s<=1)return 0
  const n=noise(x*.06,z*.06)-.5
  return 4*smooth(1,1.05,s)+33*smooth(1.035,1.2,s+.05*n)+38*smooth(1.24,2.1,s+.2*n)
}
// Spurs of living rock run down the slope with bare sand channels between.
// The current and the depth decide where they stand, never an even scatter.
export function spur(x,z){
  const bend=9*(noise(x*.018+7,z*.022)-.5)
  const ridge=noise((x+bend*3)*.066+3,z*.021+9),broken=noise(x*.13+40,z*.1)
  return smooth(.45,.66,ridge*.74+broken*.36)*(1-smooth(.9,.985,shelf(x,z)))
}
const lawn=(x,z)=>smooth(.5,.66,noise(x*.045+60,z*.052+12)*.8+.24*noise(x*.21,z*.21))*(1-spur(x,z))
// A drowned sanctuary on its own pinnacle beyond the northern rim. Its floor
// lies level with the height field, so a rider keeps an honest clearance.
export const sanctuary={x:-10,z:-103,y:-3}

// Light under water, shared by every solid surface. Refracted light plays only
// on lit, upward faces and red fades first with distance.
export function wet(mat,{clock,tex},web,{caustic=1,sway='',head='',paint='',relief='',vary='',key=''}={}){
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{seaTime:clock,seaGrit:{value:tex},seaWeb:{value:web}})
    s.vertexShader='uniform float seaTime;varying vec3 seaP;\n'+head+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+vary+sway)
      .replace('#include <project_vertex>',`#include <project_vertex>
        vec4 seaAt=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          seaAt=instanceMatrix*seaAt;
        #endif
        seaP=(modelMatrix*seaAt).xyz;`)
    s.fragmentShader='uniform float seaTime;uniform sampler2D seaGrit,seaWeb;varying vec3 seaP;\n'+head.replace(/attribute[^;]*;/g,'')+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+paint)
      .replace('#include <normal_fragment_maps>',relief+'\n#include <normal_fragment_maps>')
      .replace('#include <tonemapping_fragment>',`{
        float far=length(vViewPosition);
        float up=(vec4(normal,0.)*viewMatrix).y;
        float lit=clamp(dot(reflectedLight.directDiffuse,vec3(.4))/(.03+dot(diffuseColor.rgb,vec3(.33))),0.,1.);
        vec2 q=seaP.xz+seaP.y*vec2(1.03,.71),t=vec2(.007,.0045)*seaTime;
        vec2 warp=vec2(texture2D(seaGrit,q*.021+t).r,texture2D(seaGrit,q.yx*.024-t).r)-.5;
        float a=texture2D(seaWeb,q*.026+warp*.1+t).r,b=texture2D(seaWeb,q.yx*.034-warp*.09+t.yx).r;
        float play=(.34*a+.22*b+1.1*a*b)*smoothstep(.36,.62,texture2D(seaGrit,q*.009+t*.4).r);
        gl_FragColor.rgb+=diffuseColor.rgb*vec3(.62,1.,.93)*play*lit*smoothstep(.2,.85,up)*smoothstep(-4.,14.,seaP.y)*exp(-far*.017)*${caustic.toFixed(2)};
        // The rune she wears gives back a little of the red that water takes.
        gl_FragColor.rgb+=diffuseColor.rgb*vec3(.46,.17,.1)*(.55+.45*up)*exp(-far*.013)*(.4+.6*lit);
        vec3 pass=exp(-vec3(.0125,.0042,.0022)*far);
        pass*=mix(vec3(.25,.42,.55),vec3(1.),smoothstep(-34.,2.,seaP.y));
        gl_FragColor.rgb=mix(vec3(.002,.095,.17),gl_FragColor.rgb,pass);
      }
      #include <tonemapping_fragment>`)
  }
  mat.customProgramCacheKey=()=>'sea '+key+caustic
  return mat
}

// Pale rippled sand, coral rubble along the spurs and a silted lawn. The far
// sea bed is left out, because the shelf now breaks away into the trench.
const soil=`
  vec3 face=normalize(cross(dFdx(seaP),dFdy(seaP)));
  vec2 p=abs(face.y)>.5?seaP.xz:vec2(seaP.x*.8+seaP.z*.6,seaP.y*1.4);
  float slow=texture2D(seaGrit,p*.0083).r,mid=texture2D(seaGrit,p*.043).r,fine=texture2D(seaGrit,p*.21).r;
  vec3 grit=texture2D(seaGrit,p*.71).rgb;
  float rubble=smoothstep(.4,.64,ground2.x+(mid-.5)*.62+(fine-.5)*.42);
  float turf=smoothstep(.34,.72,ground2.y+(mid-.5)*.5+(fine-.5)*.3)*(1.-rubble);
  float hold=(1.-rubble)*(1.-.65*turf)*(.25+.75*ground2.z);
  vec2 current=vec2(.82,.57);
  float ph=dot(p,current)*13.5+5.2*texture2D(seaGrit,p*.018).r+1.6*fine;
  float phw=1.-smoothstep(.5,1.9,fwidth(ph));
  float ph2=dot(p,vec2(.95,.31))*2.05+7.*texture2D(seaGrit,p*.0061).r;
  vec3 sand=mix(vec3(.6,.45,.29),vec3(.91,.78,.57),clamp(.18+.75*slow+.5*(mid-.5)+.3*(grit.r-.5),0.,1.));
  sand*=1.-.2*phw*hold*(.5-.5*sin(ph))-.08*hold*(.5-.5*sin(ph2));
  sand*=.93+.14*grit.g;
  // Shell grit collects along the edge of the walked sand.
  sand=mix(sand,vec3(.38,.27,.2)*(.6+.9*grit.b),.6*smoothstep(.55,.64,grit.r*.6+fine*.4)*smoothstep(.12,.4,ground2.z)*(1.-smoothstep(.6,.95,ground2.z)));
  vec3 crust=mix(vec3(.2,.19,.125),vec3(.42,.24,.25),smoothstep(.4,.66,texture2D(seaGrit,p*.087+.3).r));
  crust=mix(crust,vec3(.42,.37,.28),smoothstep(.58,.7,grit.r*.5+fine*.55));
  crust*=.62+.75*fine;
  vec3 weed=mix(vec3(.13,.17,.085),vec3(.27,.27,.13),fine);
  diffuseColor.rgb=vColor.rgb*mix(mix(sand,weed,turf*.72),crust,rubble);
`
const ripples=`{
  vec2 g=current*cos(ph)*.4*phw*hold+vec2(.95,.31)*cos(ph2)*.1*hold;
  g+=rubble*.9*(vec2(texture2D(seaGrit,p*.19+vec2(.01,0.)).r,texture2D(seaGrit,p*.19+vec2(0.,.01)).r)-fine)*(1.-smoothstep(20.,70.,length(vViewPosition)));
  normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);
}`
function floor(world,web){
  const {scene,trail,mobile}=world,ground=seabed
  const n=res,geometry=new T.PlaneGeometry(size,size,n,n).rotateX(-PI/2)
  const p=geometry.attributes.position,colors=new Float32Array(p.count*3),kind=new Float32Array(p.count*3),rim=new Float32Array(p.count)
  const c=new T.Color()
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),s=shelf(x,z),y=ground(x,z);rim[i]=s
    p.setY(i,y-drop(x,z,s))
    const walk=smooth(1.1,3.2,min(trail(x,z),clearing(x,z)-3.2)+.8*(noise(x*.7,z*.7)-.5))
    c.setScalar((.8+.34*noise(x*.05,z*.05))*(1.12-.34*walk))
    colors.set([c.r,c.g,c.b],i*3)
    kind[i*3]=max(spur(x,z)*walk*.72,smooth(.94,1.04,s))
    kind[i*3+1]=lawn(x,z)*walk;kind[i*3+2]=walk
  }
  // Full detail follows the feet: trails and landings. Elsewhere four squares
  // become one, and the edges between the two are drawn tight.
  const w=n+1,half=n/2,dense=new Uint8Array(half*half),close=mobile?2.6:4.2
  for(let j=0;j<half;j++)for(let i=0;i<half;i++){
    const k=(j*2+1)*w+i*2+1,x=p.getX(k),z=p.getZ(k)
    dense[j*half+i]=trail(x,z)<close||clearing(x,z)<7.5||Math.hypot(x,z-72)<7.5?1:0
  }
  const at=(i,j)=>i>=0&&j>=0&&i<half&&j<half?dense[j*half+i]:1
  for(let j=0;j<half;j++)for(let i=0;i<half;i++)if(!at(i,j)){
    const k=j*2*w+i*2
    if(at(i,j-1))p.setY(k+1,(p.getY(k)+p.getY(k+2))/2)
    if(at(i,j+1))p.setY(k+1+2*w,(p.getY(k+2*w)+p.getY(k+2+2*w))/2)
    if(at(i-1,j))p.setY(k+w,(p.getY(k)+p.getY(k+2*w))/2)
    if(at(i+1,j))p.setY(k+w+2,(p.getY(k+2)+p.getY(k+2+2*w))/2)
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));geometry.setAttribute('kind',new T.BufferAttribute(kind,3));geometry.computeVertexNormals()
  const mat=wet(new T.MeshLambertMaterial({vertexColors:true}),world,web,{caustic:1.15,key:'floor',
    head:'varying vec3 ground2;\n',paint:soil,relief:ripples})
  const inner=mat.onBeforeCompile
  mat.onBeforeCompile=s=>{
    inner(s)
    s.vertexShader='attribute vec3 kind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nground2=kind;')
  }
  mat.userData.bump=.45
  // Cull the shelf in blocks that share one set of vertices.
  const tiles=4,stride=half/tiles,point=new T.Vector3()
  for(let row=0;row<half;row+=stride)for(let col=0;col<half;col+=stride){
    const index=[],bounds=new T.Box3()
    const square=(k,d)=>{
      for(const v of [k,k+d*w,k+d,k+d*w,k+d*w+d,k+d]){index.push(v);bounds.expandByPoint(point.fromBufferAttribute(p,v))}
    }
    for(let j=row;j<row+stride;j++)for(let i=col;i<col+stride;i++){
      const k=j*2*w+i*2
      if(min(rim[k],rim[k+2],rim[k+2*w],rim[k+2*w+2])>1.05)continue
      if(at(i,j))for(const o of [0,1,w,w+1])square(k+o,1)
      else square(k,2)
    }
    if(!index.length)continue
    const tile=new T.BufferGeometry()
    for(const [key,attribute] of Object.entries(geometry.attributes))tile.setAttribute(key,attribute)
    tile.setIndex(new T.BufferAttribute(new Uint32Array(index),1));tile.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
    const mesh=new T.Mesh(tile,mat);mesh.name='Pearl sand';mesh.receiveShadow=true;scene.add(mesh)
  }
  // The wall of the trench: buttresses, ledges with caught sand, then darkness.
  const wall=form(),around=mobile?132:232,down=[1.015,1.035,1.05,1.075,1.09,1.105,1.12,1.14,1.165,1.2,1.25,1.33,1.46,1.7,2.1,3]
  const kinds=[]
  for(let i=0;i<=around;i++){
    const a=i%around/around*tau
    for(const [k,s] of down.entries()){
      let r=s
      for(let q=0;q<5;q++)r+=s-shelf(cos(a)*119*r,26+sin(a)*99*r)
      const x=cos(a)*119*r,z=26+sin(a)*99*r
      const rock=smooth(1.07,1.14,s)*(1-smooth(1.5,2.4,s)),fold=(abs(noise(a*31,s*2.2)-.5)*2+.6*noise(a*83,s*9)-.6)*rock*7
      const y=ground(x,z)-drop(x,z)+(-.4+.7*smooth(1.02,1.045,s))+rock*2.6*(noise(a*47,s*30)-.5)
      const v=wall.add(x+cos(a)*fold,y,z+sin(a)*fold,(.74+.5*noise(a*60,s*24))*(1-.45*smooth(1.1,1.5,s)))
      kinds.push(max(.75,rock),0,1)
      if(i&&k)wall.idx.push(v-1,v-down.length,v-down.length-1,v-1,v,v-down.length)
    }
  }
  const g=wall.done();g.setAttribute('kind',new T.Float32BufferAttribute(kinds,3))
  // The seam at the start of the circle shares one normal.
  const nn=g.attributes.normal,last=around*down.length
  for(let k=0;k<down.length;k++){const v=vec().fromBufferAttribute(nn,k).add(vec().fromBufferAttribute(nn,last+k)).normalize();nn.setXYZ(k,v.x,v.y,v.z);nn.setXYZ(last+k,v.x,v.y,v.z)}
  const mesh=new T.Mesh(g,mat);mesh.name='Shelf break';mesh.receiveShadow=true;scene.add(mesh)
}

// Collects one solid. Colours are plain tints and `flex` says how far a point
// follows the current.
export function form(){
  const pos=[],rgb=[],flex=[],idx=[],c=new T.Color()
  function add(x,y,z,tone=1,f=0,v=0){
    if(typeof tone==='number'&&tone<9)rgb.push(tone,tone,tone);else{c.set(tone);rgb.push(c.r,c.g,c.b)}
    pos.push(x,y,z);flex.push(f,v);return pos.length/3-1
  }
  // A tube along a path. `radius` and `tone` take the fraction along it.
  function tube(path,radius,sides,tone,f=()=>0,cap=true){
    let u=vec(1,.13,.07);const start=pos.length/3,last=path.length-1
    path.forEach((p,i)=>{
      const axis=(path[i+1]||p).clone().sub(path[i-1]||p).normalize(),v=axis.clone().cross(u).normalize();u=v.clone().cross(axis).normalize()
      for(let j=0;j<sides;j++){
        const a=tau*j/sides,r=radius(i/last,a)
        add(p.x+(u.x*cos(a)+v.x*sin(a))*r,p.y+(u.y*cos(a)+v.y*sin(a))*r,p.z+(u.z*cos(a)+v.z*sin(a))*r,tone(i/last,a),f(i/last))
        if(i){const k=start+i*sides,n=(j+1)%sides;idx.push(k+j-sides,k+n,k+j,k+j-sides,k+n-sides,k+n)}
      }
    })
    if(cap){const p=path[last],k=start+last*sides,e=add(p.x,p.y+radius(1,0)*.5,p.z,tone(1,0),f(1));for(let j=0;j<sides;j++)idx.push(e,k+j,k+(j+1)%sides)}
  }
  // A grid of points. `point` returns [x,y,z,tone,flex].
  function sheet(n,m,point){
    const b=pos.length/3
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      add(...point(i/n,j/m))
      if(i&&j){const k=b+i*(m+1)+j;idx.push(k-m-2,k-1,k,k-m-2,k,k-m-1)}
    }
  }
  function done(){
    const g=new T.BufferGeometry()
    for(const [key,a,n] of [['position',pos,3],['color',rgb,3],['uv',flex,2]])g.setAttribute(key,new T.Float32BufferAttribute(a,n))
    g.setIndex(idx);g.computeVertexNormals();return g
  }
  return {add,tube,sheet,done,idx,pos}
}

// Tapered rings joined in order. Radius, tint and sideways drift vary by layer.
function loft(b,p,n,rings,phase=0,rugged=0,depth=1){
  for(let i=0;i<rings.length;i++){
    const [height,radius,c,dx=0,dz=0]=rings[i]
    for(let j=0;j<n;j++){
      const a=j*tau/n+phase
      const step=sin(a*5+.41*i+phase)+.68*cos(a*3-i*.23)+.38*sin(17*a+phase)
      const r=radius*(1+rugged*step)
      const q=p.clone().add(vec(r*cos(a)+dx,height+rugged*.22*radius*sin(4*a+i),r*sin(a)*depth+dz))
      const k=b.vertex(q,c.clone().multiplyScalar(.79-.21*cos(a)+rugged*.68*step))
      const next=k+1-(j===n-1?n:0)
      if(i)b.quad(k-n,k,next,next-n)
      if(i===rings.length-1&&j>=2)b.idx.push(k-j,k,k-1)
    }
  }
}

function range({scene,mobile,clock,tex},web){
  const r=stream(4702),b=batch()
  // The playable shelf ends in a dark chasm. Needle stacks on its far side
  // emerge from the ocean floor and frame the rays' unbroken swim corridor.
  for(let i=0;i<(mobile?52:68);i++){
    const a=i*2.4,w=r(9,35),dist=r(218,275)+w
    const p=radial(a,dist,-78)
    const h=(r(92,186)-26*Math.max(0,-sin(a))**7)
    const drift=r(-18,18),shade=r(.62,1.05)
    const rings=[],steps=mobile?9:13
    for(let j=0;j<=steps;j++){
      const t=j/steps
      // Hard beds stand out as ledges, soft beds are worn back.
      const bed=noise(t*13+i*7.3,i),c=tint(0x0d2a48,0x3f7f92,t*t*.8+.35*(bed-.4)).multiplyScalar(shade)
      const width=w*(1-t*.78)*(.8+.42*bed)*(j===steps?.62:1)
      rings.push([h*(t+.018*sin(j*2.1+i)),width,c,t*drift+2*sin(t*8+i),sin(t*8)*2])
    }
    loft(b,p,mobile?9:12,rings,a,.17)
  }
  // Monumental stepped arches made of individual keyed stones.
  function gateway(x,z,radius,y,phase,broken=false){
    const stone=color(0x5c7a86),edge=color(0x86a7a6),glaze=color(0x9fd2b4)
    const center=vec(x,y,z)
    const dir=radial(phase,1),side=radial(phase+PI/2,1)
    const rock=radius*.17
    for(const sign of [-1,1]){
      const base=center.clone().addScaledVector(dir,sign*radius)
      const bands=[[-y-84,3.1,stone],[-y-17,2.4,stone],[-y*.73,1.58,stone],[-y*.72,1.96,edge],[-y*.69,1.81,stone],
        [-y*.68,1.42,stone],[-.78*radius,1.25,edge],[-.73*radius,1.39,stone],
        [-.64*radius,1.22,stone],[-.24*radius,1.18,stone],[-.18*radius,1.59,edge],
        [-.135*radius,1.5,glaze],[-.094*radius,1.55,stone],[0,1.31,edge]]
      loft(b,base,14,bands.map(([h,d,c])=>[h,d*rock,c]),phase,.036)
      for(let i=-1;i<=1;i++){
        const foot=base.clone().addScaledVector(side,i*rock*.82).addScaledVector(dir,sign*rock*1.46)
        loft(b,foot,7,[[-y-84,rock*1.2,stone],[-y-12,rock*.95,stone],[-y*.45,rock*.64,edge],
          [rock*.4,rock*.39,stone],[rock*r(1.3,4.6),rock*.09,glaze]],phase,.05)
      }
    }
    for(let j=0;j<27;j++){
      if(broken&&j>5&&j<19)continue
      const a=j*PI/27,d=(j+1)*PI/27-.003
      const scale=j===13?1.55:j%4===1?1.21:1
      const span=rock*scale
      const c=stone.clone().lerp(edge,r(.09,.74))
      const n=b.vertex
      for(const [tint,theta] of [[c,a],[c,d]]){
        const axis=dir.clone().multiplyScalar(cos(theta)).add(vec(0,sin(theta),0))
        for(const [dr,depth] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          const p=center.clone().addScaledVector(axis,radius+span*dr).addScaledVector(side,span*depth)
          const k=n(p,dr>0?edge:tint)
          if(theta===d&&dr===-1&&depth===1){
            b.quad(k-7,k-6,k-5,k-4);b.quad(k,k-1,k-2,k-3)
            for(let i=0;i<4;i++){
              const next=(i+1)%4
              b.quad(k-7+i,k-7+next,k-3+next,k-3+i)
            }
          }
        }
      }
    }
  }
  gateway(-88,-222,40,50,.19)
  gateway(85,-223,32,42,-.14,true)
  gateway(224,-42,29,57,1.52)
  gateway(-226,71,39,52,1.48,true)
  gateway(15,225,33,49,.1)
  gateway(-96,-139,13,15,.31,true)
  gateway(107,-96,11.5,15,-.41)
  const mat=wet(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),{clock,tex},web,{caustic:0,key:'ruins',paint:`
    vec2 w=abs(dFdx(seaP.y))+abs(dFdy(seaP.y))>1e-4?vec2(seaP.x+seaP.z*.8,seaP.y*2.6):seaP.xz;
    float seam=texture2D(seaGrit,w*.011).r,wear=texture2D(seaGrit,w*.05).r;
    diffuseColor.rgb*=.5+.6*seam+.5*wear;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.27,.2),.6*smoothstep(.52,.72,seam*.5+wear*.55));`})
  const inner=mat.onBeforeCompile
  mat.onBeforeCompile=s=>{
    inner(s)
    s.uniforms.waterColor={value:scene.fog.color}
    s.fragmentShader='uniform vec3 waterColor;\n'+s.fragmentShader.replace('#include <fog_fragment>',`
      vec3 haze=linearToOutputTexel(vec4(waterColor,1.)).rgb;
      float depth=1.-exp(-vFogDepth*vFogDepth*.0000165);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,depth);
    `)
  }
  b.flush(scene,mat,'Drowned colonnades')
}

// The sea fans are painted from a branching skeleton, with rows of polyps
// along the finer shoots. Each texture patch bends over a tessellated frond.
function seaFanMap(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const g=canvas.getContext('2d'),r=stream(9432)
  for(let cell=0;cell<4;cell++){
    g.save()
    g.translate(256+512*(cell%2),508+512*(cell>>1))
    g.beginPath();g.rect(-254,-505,508,507);g.clip()
    g.scale(.92,1.35)
    function twig(x,y,a,length,width,age){
      const dx=sin(a)*length,dy=-cos(a)*length
      const bend=r(-.21,.21)*length
      const X=x+dx,Y=y+dy
      const light=Math.round(226-age*19+r(-16,26))
      g.strokeStyle='rgb('+light+','+light+','+light+')'
      g.lineWidth=width;g.lineCap='round'
      g.beginPath();g.moveTo(x,y)
      g.quadraticCurveTo(x+dx*.46+bend,y+dy*.55,X,Y)
      g.stroke()
      if(age>0){
        const spread=r(.22,.58)
        twig(X,Y,a*.86-spread,length*r(.69,.99),width*.78,age-1)
        twig(X,Y,a*.83+spread,length*r(.75,.99),width*.71,age-1)
        if(age<4&&r()<.61)twig(X,Y,a*.62,length*.82,width*.64,age-1)
      }else{
        g.fillStyle='#fff'
        g.beginPath();g.arc(X,Y,width*.88+.9,0,tau);g.fill()
      }
    }
    for(let i=-3;i<=3;i++)twig(0,0,i*.331,r(55,72),r(11,16),6)
    g.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}


// ---- The living reef -------------------------------------------------------
// Every kind of growth is modelled twice, close and distant. Instances move
// between the two as the diver travels, so the whole reef stays affordable.
const lump=(x,y,z,s)=>noise(x+17.3*s,y+z*.73+s)*.5+noise(y*1.1+5.3,z-x*.61+s*9.1)*.5
// Radius of a coral boulder in a direction: lobes, hollows and an undercut foot.
function swell(x,y,z,s){
  const big=lump(x*1.55+9,y*1.55+9,z*1.55+9,s),mid=lump(x*3.7+30,y*3.7+20,z*3.7+10,s),small=lump(x*8.5+60,y*8.5+50,z*8.5+40,s)
  const ledge=sin(y*8.5+big*7+s)*.5+.5
  return (.5+.62*big+.56*abs(mid-.5)*2-.1+.15*small+.13*ledge*ledge)*(1-.26*smooth(.12,-.42,y))
}
const boulderAt=(x,y,z,s)=>{const r=swell(x,y,z,s);return vec(x*r,y*r*.82,z*r)}
function boulder(seed,detail){
  const ico=new T.IcosahedronGeometry(1,detail).attributes.position,b=form(),seen=new Map()
  for(let i=0;i<ico.count;i++){
    const x=ico.getX(i),y=ico.getY(i),z=ico.getZ(i),key=[x,y,z].map(q=>Math.round(q*2048)).join()
    if(!seen.has(key)){
      const p=boulderAt(x,y,z,seed),hollow=lump(x*3.7+30,y*3.7+20,z*3.7+10,seed)
      seen.set(key,b.add(p.x,p.y,p.z,(.44+.56*smooth(-.35,.5,y))*(.62+.62*smooth(.5,.7,abs(hollow-.5)+.42))))
    }
    b.idx.push(seen.get(key))
  }
  return b.done()
}
// Thickets of tapering branches with pale growing tips.
function staghorn(close){
  const r=stream(1371),b=form(),sides=close?4:3
  function branch(at,dir,len,w,level){
    const mid=at.clone().addScaledVector(dir,len*.55).add(vec(r(-.06,.06),.05*len,r(-.06,.06)))
    const tip=at.clone().addScaledVector(dir,len).add(vec(0,len*.22,0))
    b.tube(close?[at,mid,tip]:[at,tip],t=>w*(1-.5*t),sides,t=>level?.52+.3*t:.62+.72*t*t)
    if(level)for(let i=0;i<(close?2:1);i++){
      const turn=dir.clone().add(vec(r(-.75,.75),r(.15,.7),r(-.75,.75))).normalize()
      branch(at.clone().lerp(tip,r(.45,.95)),turn,len*r(.5,.8),w*.68,level-1)
    }
  }
  const n=close?9:6
  for(let i=0;i<n;i++){const a=i*2.4,l=.35+.65*(i/n);branch(vec(cos(a)*.16*l,-.05,sin(a)*.16*l),vec(cos(a)*l*.95,.92-.35*l,sin(a)*l*.95).normalize(),r(.34,.5),.055,close?2:1)}
  return b.done()
}
// Wide tables, each a little shelf of short upright fingers.
function table(close){
  const r=stream(81),b=form(),m=close?26:9,n=close?5:1
  for(const [x,y,z,R,lean] of [[0,.46,0,.95,.06],[.42,.24,.36,.56,-.09],[-.5,.33,.22,.42,.1]]){
    const ph=r(0,tau),edge=a=>R*(1+.11*sin(a*3+ph)+.07*sin(a*7+ph*2)+.045*sin(a*13))
    b.tube([vec(x*.35,-.12,z*.35),vec(x*.7,y*.6,z*.7),vec(x,y-.02,z)],t=>.09+.17*t*t*R+.05*(1-t),close?6:3,()=>.42,undefined,false)
    for(const top of close?[true,false]:[true])b.sheet(n,m,(u,v)=>{
      const a=(top?-v:v)*tau,q=u*edge(a),rough=close&&top?.022*sin(q*47+a*3)*sin(a*21+q*9):0
      return [x+cos(a)*q,y+(top?.035:-.02*(1-u))+.13*u*u*R+lean*cos(a)*q+rough,z+sin(a)*q,top?.62+.2*u+(u>.95?.5:0)+rough*7:.34]
    })
  }
  return b.done()
}
// Whorls of thin upright leaves around a hollow centre.
function lettuce(close){
  const r=stream(6),b=form()
  for(let i=0;i<(close?9:5);i++){
    const a=i*2.4,R=.12+.055*i,h=.34+r(0,.16)+.02*i,span=r(1.5,2.2),ph=r(0,tau)
    b.sheet(close?4:2,close?9:4,(u,v)=>{
      const t=a+(v-.5)*span,frill=.05*sin(v*17+ph)*u*u,q=R*(1+.95*u*u)+frill
      return [cos(t)*q,-.05+h*u*(1-.55*(2*v-1)**2)+frill*.6,sin(t)*q,.4+.38*u+(u>.9?.42:0)]
    })
  }
  return b.done()
}
// Hollow sponges with a rolled lip and a dark throat.
function sponge(close,barrel){
  const r=stream(barrel?9:23),b=form(),m=close?(barrel?28:10):6
  for(let j=0;j<(barrel?1:close?7:5);j++){
    const a=j*2.4,d=barrel?0:.11+.045*j,h=barrel?.95:r(.4,1)*(1-.05*j),w=barrel?.4:r(.075,.12),lx=cos(a)*.24*h,lz=sin(a)*.24*h
    const rings=barrel?[[-.12,.72],[.14,.96],[.42,1.12],[.72,1],[1,.74],[1.03,.6],[.8,.66],[.35,.5]]:[[-.12,.8],[.45,.85],[.88,1.05],[1,1.12],[1.01,.76],[.6,.6]]
    if(!close&&!barrel)rings.splice(1,2),rings.splice(2,1)
    b.sheet(rings.length-1,m,(u,v)=>{
      const k=Math.round(u*(rings.length-1)),[y,q]=rings[k],inside=k>rings.length-(close||barrel?3:2),t=-v*tau
      const rib=barrel?1+(inside?.03:.17)*sin(t*(close?7:3)+y*1.5):1+.06*sin(t*3+y*9+j)
      return barrel?[cos(t)*w*q*rib,y*h,sin(t)*w*q*rib,inside?(k===rings.length-1?.08:.24):.5+.45*y+.25*(rib-1)*6]
        :[cos(a)*d+lx*y*y+cos(t)*w*q*rib,y*h,sin(a)*d+lz*y*y+sin(t)*w*q*rib,inside?(k===rings.length-1?.1:.55):.5+.6*y]
    })
  }
  return b.done()
}
function dome(close){
  const b=form(),n=close?6:4,m=close?14:9
  b.sheet(n,m,(u,v)=>{const a=-v*tau,t=u*1.75,q=sin(t)*(1+.07*sin(a*3)+.05*cos(a*2+1));return [cos(a)*q,cos(t)*.72*(1+.05*sin(a*4)),sin(a)*q,.45+.55*cos(t)*.9+.1]})
  return b.done()
}
function fan(patch,close){
  const b=form(),uv=[]
  const n=close?5:2,m=close?5:2
  b.sheet(n,m,(t,v)=>{const s=v-.5;uv.push((patch%2)*.5+.002+v*.496,(patch<2?.5:0)+.002+t*.496);return [s*1.05,t*1.12-.06,.3*s*s-.12*t*t+.05*sin(s*9+t*4),.55+.6*t,t]})
  const g=b.done();g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g
}
// A tuft of narrow leaves, all combed by the current.
function eelgrass(close){
  const r=stream(4411),b=form()
  for(let i=0;i<(close?20:7);i++){
    const a=r(0,tau),d=sqrt(r())*.3,x=cos(a)*d,z=sin(a)*d,h=r(.45,1),w=close?.009+r(0,.005):.028,t=r(0,tau),lean=r(.05,.3),n=close?4:1
    for(let j=0;j<=n;j++){
      const u=j/n,q=w*(1-.75*u*u),X=x+cos(t)*lean*u*u,Z=z+sin(t)*lean*u*u,tone=.5+.62*u+(u>.8?.18:0)
      if(!close&&j===n){const k=b.add(X,h,Z,tone,u);b.idx.push(k-2,k-1,k);continue}
      const k=b.add(X-sin(t)*q,h*u,Z+cos(t)*q,tone,u);b.add(X+sin(t)*q,h*u,Z-cos(t)*q,tone,u)
      if(j)b.idx.push(k-2,k-1,k+1,k-2,k+1,k)
    }
  }
  return b.done()
}
// Giant kelp. Ropes rise from a gripping root. Each blade hangs from a small
// float, ruffled at its edges, and the crown trails down the current.
function kelp(close){
  const r=stream(905),b=form(),H=10
  for(let i=0;i<(close?9:0);i++){const a=i*.7,q=r(.25,.5);b.tube([vec(0,.35,0),vec(cos(a)*q*.6,.2,sin(a)*q*.6),vec(cos(a)*q,-.25,sin(a)*q)],t=>.045*(1-.5*t),4,()=>0x4b3b1c)}
  for(let s=0;s<3;s++){
    const a=s*2.1,h=H*r(.72,1),ph=r(0,tau),at=t=>vec(cos(a)*(.12+.5*t)+.3*sin(t*5+ph),h*t,sin(a)*(.12+.5*t)+.3*cos(t*4+ph))
    const n=close?10:4
    b.tube(Array.from({length:n+1},(_,j)=>at(j/n)),t=>(close?.028:.045)*(1-.45*t),close?5:3,()=>0x8f7a30)
    const blades=close?22:15
    for(let k=0;k<blades;k++){
      const t=.08+.92*((k+.5)/blades)**.86,p=at(t),turn=k*2.4+ph,crown=smooth(.8,1,t)
      const len=(close?r(1.4,2.1):1.9)*(1-.25*crown),w=(close?.115:.17)*r(.85,1.2),rise=r(.3,.62)+.3*crown,curl=r(-.5,.5),c=tint(0x747c2c,0xcfa63c,.2+.6*t+r(-.2,.2)),dark=c.clone().multiplyScalar(.62)
      if(close){const o=p.clone().add(vec(cos(turn)*.07,.03,sin(turn)*.07));b.tube([o,o.clone().add(vec(cos(turn)*.055,.05,sin(turn)*.055))],t=>.02+.022*t,4,()=>0xc7a44a,()=>.1)}
      b.sheet(close?7:2,close?2:1,(u,v)=>{
        const side=v*2-1,q=len*u,wide=w*sin(PI*min(1,.06+u*.94)**.6)*(u>.99?.05:1),ta=turn+curl*u
        const ruffle=close?abs(side)*.05*sin(u*9.5+k+side*1.6):0
        return [p.x+cos(ta)*(q*.86+.1)-sin(ta)*side*wide,p.y+.05+len*(rise*u-.52*u*u+.035*sin(u*8+k))+ruffle,p.z+sin(ta)*(q*.86+.1)+cos(ta)*side*wide,side?c:dark,u]
      })
    }
  }
  return b.done()
}

const palette={
  staghorn:[0xe0a25c,0xdc8a84,0xb9a0cf,0xe6c46e,0xe07a5a],
  table:[0xcfa76a,0xa3b886,0xd99f7e,0xb79aa8],
  lettuce:[0xdb8a66,0xc98a93,0xd0b768,0x9cbf96],
  tubes:[0xa877c0,0xf08c34,0xecc944,0xe0604a],
  barrel:[0xa07088,0x8f7a9a,0xb08a6a],
  dome:[0x8f9a4c,0xb59552,0x6f9a80,0xb37d6a],
  fan:[0xf0503f,0xd85c94,0xf59a34,0xa268c8],
  whip:[0xf2c94c,0xec6448,0xc070c0]
}
function reef(world,web){
  const {scene,trail,block,mobile}=world,ground=seabed
  const r=stream(2678)
  const kinds={}
  const solid=(key,paint='',caustic=.8,bump=1)=>{const m=wet(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),world,web,{key,paint,caustic});m.userData.bump=bump;return m}
  const crusted=wet(new T.MeshLambertMaterial({vertexColors:true}),world,web,{key:'crust',caustic:.9,paint:`{
    vec3 g=normalize(cross(dFdx(seaP),dFdy(seaP)));
    vec2 q=abs(g.y)>.6?seaP.xz:vec2(seaP.x*.8+seaP.z*.6,seaP.y);
    float a=texture2D(seaGrit,q*.035).r,b=texture2D(seaGrit,q*.13+.37).r,c=texture2D(seaGrit,q*.47).r;
    vec3 rock=mix(vec3(.24,.21,.17),vec3(.5,.43,.34),b);
    rock=mix(rock,vec3(.55,.25,.32),.8*smoothstep(.52,.6,a*.6+b*.45));
    rock=mix(rock,vec3(.24,.28,.11),.85*smoothstep(.5,.6,a*-.4+c*.35+.58)*smoothstep(.0,.6,abs(g.y)));
    rock=mix(rock,vec3(.62,.27,.09),smoothstep(.67,.71,b*.72+c*.3));
    rock=mix(rock,vec3(.5,.47,.36),smoothstep(.7,.76,texture2D(seaGrit,q*.29+.7).r)*.8);
    diffuseColor.rgb=vColor.rgb*rock*(.6+.85*c);totalEmissiveRadiance+=diffuseColor.rgb*vec3(.2,.15,.13);}`})
  crusted.userData.bump=1.7
  const polyps=solid('polyps',`{
    float a=texture2D(seaGrit,seaP.xz*.9+seaP.y*.7).r,near=1.-smoothstep(6.,26.,length(vViewPosition));
    diffuseColor.rgb*=.8+.42*a;totalEmissiveRadiance+=diffuseColor.rgb*vec3(.3,.2,.17);
    diffuseColor.rgb+=near*.14*smoothstep(.62,.8,texture2D(seaGrit,seaP.xz*2.7+seaP.y*2.1).r);}`,.8,1.3)
  // Winding valleys of a brain coral.
  const maze=solid('maze',`{
    vec3 q=seaP*2.2;float w=texture2D(seaGrit,seaP.xz*.11+seaP.y*.07).r*13.;
    float v=sin(q.x*3.+w+sin(q.z*4.+w))*sin(q.z*3.4-w+q.y*3.),near=1.-smoothstep(10.,34.,length(vViewPosition));
    diffuseColor.rgb*=mix(.9,.55+.62*smoothstep(-.22,.18,v),near);totalEmissiveRadiance+=diffuseColor.rgb*vec3(.24,.17,.14);}`)
  const drift=(amount)=>`{
    vec2 to=normalize((vec4(.82,0.,.57,0.)*instanceMatrix).xz);
    float g=seaTime*1.1+instanceMatrix[3].x*.31+instanceMatrix[3].z*.23,f=uv.x*uv.x;
    transformed.xz+=to*f*${amount}*(.7+.55*sin(g)+.2*sin(g*2.3+position.x*5.));
    transformed.y-=f*${amount}*.22*(1.+sin(g));}`
  const leaf=(key,sway,extra={})=>{const m=wet(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:.02,...extra}),world,web,{key,sway,caustic:.5,paint:`totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.7)*${extra.map?'.5':key==='kelp'?'.36':'.17'};`+(extra.map?`
    diffuseColor.a*=1.+max(0.,log2(max(fwidth(vMapUv.x),fwidth(vMapUv.y))*1024.))*.5;`:'')});return m}
  const fans=seaFanMap()
  const lace=leaf('lace',`{float g=seaTime*1.2+instanceMatrix[3].x*.4+instanceMatrix[3].z*.3,t=max(0.,position.y);
    transformed.z+=t*t*(.09*sin(g)+.05);transformed.x+=t*t*.03*sin(g*1.7+position.y*3.);}`,{map:fans,alphaTest:.4})
  const kelpy=leaf('kelp',`{
    float h=position.y,g=seaTime*.5+instanceMatrix[3].x*.19+instanceMatrix[3].z*.15;
    vec2 to=normalize((vec4(.82,0.,.57,0.)*instanceMatrix).xz);
    transformed.xz+=to*h*h*(.011+.0065*sin(g-h*.3))+vec2(-to.y,to.x)*h*h*.005*sin(g*.73-h*.42);
    transformed.y-=h*h*.0035;
    transformed+=uv.x*vec3(.1*sin(seaTime*1.5+h*2.7+position.z*3.),.09*sin(seaTime*1.9+h*2.1),.1*cos(seaTime*1.3+h*3.1));
    transformed.xz+=to*uv.x*.3;}`)
  const near=mobile?17:27
  // Small simple growth needs only one model.
  const kind=(name,hi,lo,mat,reach=near,fade=0)=>{kinds[name]={hi,lo,mat,reach:lo?reach:1e9,fade,list:[]}}
  for(let i=0;i<2;i++)kind('boulder'+i,boulder(i*3.7+1,mobile?6:9),boulder(i*3.7+1,mobile?2:3),crusted,near)
  kind('stone',boulder(4.7,mobile?1:3),mobile?null:boulder(4.7,1),crusted,near*.5)
  kind('staghorn',staghorn(true),staghorn(false),polyps,near*.8)
  kind('table',table(true),table(false),polyps)
  kind('lettuce',lettuce(true),lettuce(false),polyps)
  kind('tubes',sponge(true),sponge(false),polyps)
  kind('barrel',sponge(true,true),sponge(false,true),polyps)
  kind('dome',dome(!mobile),null,maze)
  kind('fan',fan(0,!mobile),null,lace)
  kind('whip',fan(2,!mobile),null,lace)
  kind('eelgrass',eelgrass(true),eelgrass(false),leaf('grass',drift('.34')),mobile?9:17,mobile?46:72)
  kind('kelp',kelp(true),kelp(false),kelpy,mobile?15:21)

  const up=vec(0,1,0),q=new T.Quaternion(),spin=new T.Quaternion(),tone=new T.Color()
  function put(name,p,size,dir=up,turn=r(0,tau),shade=null,tall=1){
    q.setFromUnitVectors(up,dir).multiply(spin.setFromAxisAngle(up,turn))
    const m=new T.Matrix4().compose(p,q,vec(size,size*tall,size))
    if(shade===null)tone.setScalar(1);else tone.copy(shade)
    kinds[name].list.push({m:Float32Array.from(m.elements),c:[tone.r,tone.g,tone.b],x:p.x,y:p.y,z:p.z,s:size*max(1,tall)*(name==='kelp'?10:1)})
  }
  const pick=name=>{const a=palette[name];return color(a[Math.floor(r(0,a.length))]).multiplyScalar(r(.85,1.2)).offsetHSL(r(-.025,.025),0,0)}
  const room=(x,z)=>min(palaceRoom(x,z)-.4,trail(x,z)-1.2,clearing(x,z)-5,Math.hypot(x,z-72)-4.2)
  // Growth is sorted by depth. Branching corals take the bright tops, leaves
  // and domes the shoulders, sponges and fans the shade and the deep.
  function grow(p,dir,size,high,depth){
    // Nothing leans over a path or a landing.
    if(room(p.x,p.z)<size*1.15&&p.z>-80)return
    const roll=r(),shallow=smooth(5,15,depth),facing=-.61+r(-.45,.45)
    const name=high?(roll<.44+.14*shallow?'staghorn':roll<.72?'table':roll<.88?'lettuce':'tubes')
      :roll<.27?'fan':roll<.4?'whip':roll<.58?'dome':roll<.76?'lettuce':roll<.965-.06*shallow?'tubes':'barrel'
    const lean=dir.clone().lerp(up,name==='fan'||name==='whip'?.8:name==='dome'?.15:.6).normalize()
    const s=size*({staghorn:1.15,table:1,lettuce:1.05,tubes:.95,barrel:.95,dome:.5,fan:1.5,whip:1.35})[name]
    if(mobile&&r()<.34&&size<.7)return
    put(name,p,s,lean,name==='fan'||name==='whip'?facing:undefined,pick(name),name==='tubes'?r(.8,1.35):1)
  }
  const rocks=[]
    function head(x,z,s,lush=1){
    const y=ground(x,z)
    if(y<.6||room(x,z)<s*1.05)return false
    if(rocks.some(o=>(o.x-x)**2+(o.z-z)**2<(.74*(o.s+s))**2))return false
    rocks.push({x,z,s})
    const v=Math.floor(r(0,2)),turn=r(0,tau),tall=r(.72,1.12),seed=v*3.7+1
    // Sit in the lowest ground under the rim, so no edge ever floats.
    let foot=y
    for(let i=0;i<6;i++)foot=min(foot,ground(x+cos(i*tau/6)*s*.8,z+sin(i*tau/6)*s*.8))
    const base=vec(x,mixed(y,foot,.7)+s*.16*tall,z)
    put('boulder'+v,base,s,up,turn,color(0xffffff).multiplyScalar(r(.82,1.14)),tall)
    if(s>.5)block(x,z,s,s*1.6)
    const rot=new T.Quaternion().setFromAxisAngle(up,turn)
    const n=Math.round(min(17,3+s*5)*lush)
    for(let i=0;i<n;i++){
      const yy=1-(i+.5)/n*.96,a=i*2.4+turn,w=sqrt(1-yy*yy),d=[cos(a)*w,yy,sin(a)*w]
      const p=boulderAt(...d,seed),e=.08
      const du=boulderAt(...vec(d[0]-sin(a)*e,d[1],d[2]+cos(a)*e).normalize().toArray(),seed).sub(p)
      const dv=boulderAt(...vec(d[0]-cos(a)*yy*e,d[1]+w*e,d[2]-sin(a)*yy*e).normalize().toArray(),seed).sub(p)
      const nrm=dv.cross(du).normalize();if(nrm.y<-.1&&yy>.2)nrm.negate()
      p.multiplyScalar(.965).multiply(vec(s,s*tall,s)).applyQuaternion(rot).add(base);nrm.applyQuaternion(rot)
      if(p.y<ground(p.x,p.z)-.1)continue
      grow(p,nrm,min(1.35,.36+s*.24)*r(.68,1.25),yy>.62,y)
    }
    // Smaller colonies and broken pieces gather on the lee side.
    for(let i=0;i<2+s*2.2;i++){
      const a=.61+r(-1.9,1.9),d=s*r(.98,1.55),u=x+cos(a)*d,w=z+sin(a)*d
      if(room(u,w)<.45)continue
      const at=vec(u,ground(u,w)-.05,w)
      if(r()<.55)put('stone',at,r(.12,.42),up,undefined,color(0xffffff).multiplyScalar(r(.75,1.1)))
      else grow(at,up,r(.28,.62),r()<.4,y)
    }
    return true
  }
  // Two gardens frame the first view. The water between them stays open.
  for(const [x,z,s] of [[-6.3,64.2,1.75],[-8.9,61.2,1.35],[7.6,62.4,2.05],[10.6,60.2,1.5],[-5.2,67.6,.72],[-11.4,55.6,2.3],[12.4,53,2.6],[9.3,67.4,.95],[-9.6,70.6,1.2]])head(x,z,s,1.35)
  for(let pass=0;pass<2;pass++)for(let i=0;i<(pass?2600:1500);i++){
    const x=r(-112,112),z=r(-68,118),k=spur(x,z)
    if(k<(pass?.3:.5)||abs(x)<5&&z>44)continue
    head(x,z,pass?r(.6,1.7)*(.5+.6*k):r(1.9,4.1)*(.5+.6*k),pass?.7:.85)
    if(rocks.length>(pass?290:115))break
  }
  // Coral has claimed the steps of the sanctuary too.
  for(let i=0;i<44;i++){
    const a=i*.37+.9*(i%4),d=r(12.8,17.2),x=sanctuary.x+cos(a)*d,z=sanctuary.z+sin(a)*d
    grow(vec(x,sanctuary.y+(d<14?1.02:d<15.8?.52:.02),z),up,r(.7,1.6),i%2>0,4)
  }
  // And the ledges of the palace rock, thick at the corners and thin by the gate.
  const plant=(X,z,size,y=palace.low-1.5)=>{
    const x=palace.x+X,roll=r(),name=roll<.3?'staghorn':roll<.44?'fan':roll<.54?'whip':roll<.7?'lettuce':roll<.82?'dome':roll<.94?'tubes':'table'
    put(name,vec(x,y-.12,z),size*({staghorn:1.2,table:.9,lettuce:1.05,tubes:.9,dome:.5,fan:1.6,whip:1.4})[name],up,name==='fan'||name==='whip'?r(-.5,.5):undefined,name==='staghorn'&&r()<.6?color(0xd63a34).multiplyScalar(r(.8,1.2)):pick(name))
  }
  for(let i=0,n=0;i<4000&&n<(mobile?90:230);i++){
    const X=r(-33,33),z=r(-138,-77),round=Math.hypot(X,z-palace.round.z)-palace.round.r
    const out=round>.95&&round<ledge+.9&&z>-94&&abs(X)>4.6||inCourt(X,z,ledge+.9)&&!inCourt(X,z,1)&&z>-135&&(abs(X)>12.5||z<-120)
    if(!out||noise(X*.21+8,z*.21)<.42)continue
    n++;plant(X,z,r(.5,1.25))
  }
  // Tall red coral and pale fans stand behind the halls, small colonies in the court.
  for(const [X,z,s,name,tone] of [[-30.9,-113,2.9,'staghorn',0xd63a34],[31.2,-101.5,3,'staghorn',0xd63a34],[31,-116,4.6,'fan',0xf0d9d2],[-31,-103,4.2,'fan',0xc78bd0],[-31.1,-122.5,2.2,'staghorn',0xe2503c],[31.3,-122.8,4.4,'fan',0xe8b7b0],[-17.4,-117.7,1.15,'staghorn',0xd63a34],[17.6,-117.7,1.3,'staghorn',0xe2503c],[11.6,-81.8,1.7,'staghorn',0xd63a34],[-11.3,-82.6,3.2,'fan',0xeec0b8],[-6.8,-48.6,1.2,'staghorn',0xd63a34],[7.2,-46.4,1.5,'staghorn',0xe2503c]]){
    const y=z>-60?seabed(palace.x+X,z):inCourt(X,z)?palace.low:palace.low-1.5
    put(name,vec(palace.x+X,y-.1,z),s,up,name==='fan'?.2:undefined,color(tone))
  }
  for(const s of [-1,1])for(let i=0;i<(mobile?7:16);i++)plant(s*r(9,22.5),-118.1+r(-.25,.35),r(.35,.8),palace.low)
  // Meadows of eelgrass hold the open sand between the spurs.
  const green=[color(0xa3c46e),color(0xc4cf7c),color(0x86b988)]
  for(let i=0,n=0;i<30000&&n<(mobile?2100:4600);i++){
    const x=r(-108,108),z=r(-66,116),k=lawn(x,z)
    if(k<.3||r()>k*1.1||ground(x,z)<.8||room(x,z)<-.2)continue
    if(rocks.some(o=>(o.x-x)**2+(o.z-z)**2<o.s*o.s*.8))continue
    n++;put('eelgrass',vec(x,ground(x,z)-.03,z),r(.75,1.35)*(.7+.5*k)*(mobile?1.25:1),up,undefined,green[n%3].clone().multiplyScalar(r(.85,1.2)),r(.7,1.15))
  }
  // Kelp needs a hold and moving water: groves on the outer spurs.
  const forest=(x,z,n,spread,size)=>{
    for(let i=0;i<n;i++){
      const a=i*2.4,d=spread*sqrt((i+.3)/n),u=x+cos(a)*d*.7+r(-.6,.6),w=z+sin(a)*d+r(-.6,.6)
      if(ground(u,w)<.6||room(u,w)<.9)continue
      put('kelp',vec(u,ground(u,w)-.1,w),size*r(.72,1.12),up,undefined,color(0xffffff).multiplyScalar(r(.8,1.15)))
    }
  }
  forest(-13.5,60,6,4.2,1);forest(16.5,57.5,6,4.4,1.08);forest(-9,74.5,2,1.4,.62);forest(13,71,3,2,.72)
  for(const [x,z,n,w] of [[-48,58,8,8],[52,70,8,9],[-96,34,7,8],[88,20,8,8],[-40,-6,6,6],[26,-14,6,6],[70,-30,7,8],[-62,-38,7,7],[12,-62,6,7],[78,60,6,7],[-24,96,7,8],[30,100,7,8]])forest(x,z,mobile?Math.ceil(n*.75):n,w,1.05)

  // Two instanced meshes for each kind, sharing one sorted list.
  for(const [name,k] of Object.entries(kinds)){
    const n=k.list.length
    k.meshes=[k.hi,k.lo].filter(Boolean).map((g,i)=>{
      const m=new T.InstancedMesh(g,k.mat,max(1,n));m.name=name+(i?' far':' near')
      m.setColorAt(0,tone);m.frustumCulled=false;m.receiveShadow=true;m.castShadow=name!=='eelgrass'
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;scene.add(m);return m
    })
  }
  // Sort again only after a real step or turn. The first pass keeps everything,
  // because the sun draws its one shadow map from it.
  const last=vec(1e9,0,0),aim=vec(),ahead=vec();let angle=0,first=true
  return camera=>{
    const {x,y,z}=camera.position,lens=camera.fov*camera.aspect
    ahead.set(0,0,-1).applyQuaternion(camera.quaternion)
    if(lens===angle&&(x-last.x)**2+(y-last.y)**2+(z-last.z)**2<6&&ahead.dot(aim)>.993)return
    last.set(x,y,z);aim.copy(ahead);angle=lens
    const wide=first?PI:min(PI,Math.atan(Math.tan(camera.fov*PI/360)*Math.hypot(1,camera.aspect))+.24),cw=cos(wide),sw=sin(wide)
    for(const {list,meshes,reach,fade} of Object.values(kinds)){
      let near=0,far=0
      const [A,B=A]=meshes,am=A.instanceMatrix.array,ac=A.instanceColor.array,bm=B.instanceMatrix.array,bc=B.instanceColor.array
      for(const o of list){
        const X=o.x-x,Y=o.y-y,Z=o.z-z,d=sqrt(X*X+Y*Y+Z*Z),end=fade||60+o.s*110
        if(!first){
          if(d>end)continue
          // Keep what the widened cone touches, and everything within reach.
          const along=X*aim.x+Y*aim.y+Z*aim.z,side=sqrt(max(0,d*d-along*along))
          if(d>9+o.s&&side*cw-along*sw>o.s)continue
        }
        const close=d<reach,k=close?near++:far++,at=close?am:bm
        at.set(o.m,k*16);(close?ac:bc).set(o.c,k*3)
        if(!first&&d>end*.72){const s=1-smooth(end*.72,end,d);for(let j=0;j<11;j++)at[k*16+j]*=s}
      }
      B.count=far;B.visible=far>0;A.count=near;A.visible=near>0
      for(const m of meshes)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
    }
    if(first){first=false;angle=0}
  }
}
const mixed=(a,b,t)=>a+(b-a)*t

function bubbles({scene,clock,ground}){
  const b=batch(),r=stream(3450)
  function particle(x,y,z,size,speed){
    const c=new T.Color(size,speed,r()),p=vec(x,y,z)
    const k=b.vertex(p,c,-1,-1)
    b.vertex(p,c,1,-1);b.vertex(p,c,1,1);b.vertex(p,c,-1,1)
    b.quad(k,k+1,k+2,k+3)
  }
  function vent(x,z){
    const y=ground(x,z)
    for(let j=0;j<33;j++){
      const s=r()**3
      particle(x+r(-.31,.31),y,z+r(-.31,.31),.027+.15*s,.028+.023*s+r(0,.016))
    }
  }
  vent(-3.33,67.6);vent(6.14,63.2);vent(-12.5,45)
  for(let j=0;j<45;j++)vent(r(-92,92),r(-57,104))
  for(let j=0;j<4180;j++)particle(r(-109,109),r(3,70),r(-112,118),r(.018,.091),-r(.012,.072))
  const mat=new T.ShaderMaterial({
    uniforms:{time:clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float time;attribute vec3 color;
      varying vec2 p;varying float opacity;varying float air;
      void main(){
        air=step(0.,color.y);
        float age=fract(color.z+abs(color.y)*time);
        float angle=6.28*color.z+time*1.33;
        vec3 pos=position;
        pos.x+=sin(angle+age*3.)*(.14+.26*age)+age*age*2.;
        pos.y+=mix(age*3.+.13*sin(angle),age*23.,air);
        pos.z+=.17*cos(angle-age*4.);
        float dist=distance(cameraPosition,pos);
        opacity=smoothstep(.0,.09,age)*(1.-smoothstep(.71,1.,age))*
          smoothstep(.8,2.1,dist)*(1.-smoothstep(17.,88.,dist));
        vec4 view=viewMatrix*vec4(pos,1.);
        view.xy+=uv*color.x*vec2(1.,.94+.06*sin(2.*angle))*(.74+age*.63);
        p=uv;gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`varying vec2 p;varying float opacity;varying float air;
      void main(){
        float d=dot(p,p);
        if(d>1.)discard;
        float rim=smoothstep(.45,.94,d)*(.45+.38*p.y);
        float glint=1.-smoothstep(.001,.089,dot(p-vec2(-.36,.58),p-vec2(-.36,.58)));
        float top=1.-smoothstep(.0,.29,abs(p.y+.69)+abs(p.x-.18)*.32);
        float a=mix(.56*pow(1.-d,2.),.038+rim+.85*glint+.39*top,air);
        gl_FragColor=vec4(.64,.93,1.,opacity*a);
        #include <colorspace_fragment>
      }`
  })
  b.flush(scene,mat,'Bubble vents and plankton',25)
}

export function buildDeep(world){
  const focus=focusMap()
  world.web=focus
  surface(world,focus)
  floor(world,focus)
  range(world,focus)
  const settle=reef(world,focus)
  shafts(world)
  bubbles(world)
  return (time,camera)=>settle(camera)
}
