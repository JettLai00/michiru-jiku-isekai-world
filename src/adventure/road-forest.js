import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {random} from '../route.js'

// Scatter, matter and trees for the High Road. Everything that repeats is
// drawn from a few shared models, one call per model and level of detail.
const {sin,cos,PI,min,max,hypot,floor,abs,pow,exp}=Math,tau=PI*2
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const mix=(a,b,t)=>a+(b-a)*t
const dice=seed=>{const r=random(seed);return (a=0,b=1)=>a+(b-a)*r()}

// Attach code to a Lambert material. `relief` in `paint` becomes real shading.
export function matter(name,{vertexHead='',dye='',vertex='',head='',paint='',bump=0,flat=false,uniforms={},...rest}){
  const m=new T.MeshLambertMaterial({vertexColors:true,...rest})
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms)
    s.vertexShader=vertexHead+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex)
    if(dye)s.vertexShader=s.vertexShader.replace('#include <color_vertex>',dye)
    let f=s.fragmentShader.replace('void main() {',`${head}
      vec3 raised(vec3 n,float h){
        vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),p=cross(b,n),q=cross(n,a);float d=dot(a,p);
        vec3 v=abs(d)*n-sign(d)*(dFdx(h)*p+dFdy(h)*q);return dot(v,v)>0.?normalize(v):n;
      }
      void main() {float relief=0.;`)
      .replace('#include <color_fragment>','#include <color_fragment>\n{'+paint+'}')
    if(bump)f=f.replace('#include <normal_fragment_maps>',`normal=raised(normal,relief*${bump.toFixed(3)});\n#include <normal_fragment_maps>`)
    // Leaves and blades are lit as one soft mass, whichever side is seen.
    if(flat)f=f.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;')
    s.fragmentShader=f
  }
  m.customProgramCacheKey=()=>'road-'+name
  return m
}

// One material for all built things. The glow attribute marks lamplight.
export const crafted=()=>matter('crafted',{side:T.DoubleSide,emissive:0x0c0a14,uniforms:{},
  vertexHead:'attribute float glow;varying float vGlow;varying vec3 vAt;',
  vertex:`vGlow=glow;
    #ifdef USE_INSTANCING
      vAt=(instanceMatrix*vec4(transformed,1.)).xyz;
    #else
      vAt=(modelMatrix*vec4(transformed,1.)).xyz;
    #endif`,
  head:'varying float vGlow;varying vec3 vAt;',
  paint:'totalEmissiveRadiance+=diffuseColor.rgb*vGlow*1.35;diffuseColor.rgb*=1.-vGlow;'})
// Join every part below a node into one geometry in the node's own space.
export function fuse(node,weld=true){
  const p=[],n=[],c=[],glow=[]
  node.updateMatrixWorld(true)
  const inverse=node.matrixWorld.clone().invert(),m=new T.Matrix4(),v=vec(),k=new T.Matrix3(),tone=new T.Color()
  node.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,a=g.attributes,lit=o.material.isMeshBasicMaterial?1:0
    m.multiplyMatrices(inverse,o.matrixWorld);k.getNormalMatrix(m)
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(m);p.push(v.x,v.y,v.z)
      v.fromBufferAttribute(a.normal,i).applyMatrix3(k).normalize();n.push(v.x,v.y,v.z)
      if(a.color)c.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i));else c.push(...tone.copy(o.material.color))
      glow.push(lit)
    }
    if(g!==o.geometry)g.dispose()
    o.geometry.dispose();o.material.dispose()
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('glow',new T.Float32BufferAttribute(glow,1))
  if(!weld)return g
  const packed=mergeVertices(g,1e-4);g.dispose()
  return packed
}

// Instances are sorted into cells once. Each frame picks the cells in view and
// their level, and copies whole cells only when that choice changes.
const cellSize=48
export const fieldOf=world=>world.field??=scatter(world)
export function scatter({scene}){
  const kinds=[],cells=new Map(),frustum=new T.Frustum(),view=new T.Matrix4(),o=new T.Object3D(),tone=new T.Color()
  let list=null
  function kind(name,{lods,at=[],reach,caster}){
    kinds.push({name,lods,at,reach,caster,total:0,cells:[]});return kinds.length-1
  }
  function add(k,{x,y,z,size=1,tall=size,deep=size,yaw=0,lean=0,roll=0,color=0xffffff,snow=0}){
    const key=floor(x/cellSize)+','+floor(z/cellSize)
    let cell=cells.get(key)
    if(!cell)cells.set(key,cell={items:new Map(),box:new T.Box3(),dist:0,seen:false})
    if(!cell.items.has(k)){cell.items.set(k,{matrices:[],colors:[],level:-1});kinds[k].cells.push([cell,cell.items.get(k)])}
    const s=cell.items.get(k)
    o.position.set(x,y,z);o.rotation.set(lean,yaw,roll,'YXZ');o.scale.set(size,tall,deep);o.updateMatrix()
    s.matrices.push(...o.matrix.elements);tone.set(color);s.colors.push(tone.r,tone.g,tone.b+snow*4)
    const r=max(size,deep,1)
    cell.box.expandByPoint(o.position.set(x-r,y-1,z-r));cell.box.expandByPoint(o.position.set(x+r,y+tall*1.1+1,z+r))
    kinds[k].total++
  }
  function finish(){
    list=[...cells.values()]
    for(const c of list)for(const s of c.items.values()){s.matrices=new Float32Array(s.matrices);s.colors=new Float32Array(s.colors)}
    const instanced=(name,[g,m],n)=>{
      const mesh=new T.InstancedMesh(g,m,n)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3),3);mesh.instanceColor.setUsage(T.DynamicDrawUsage)
      mesh.name=name;mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;scene.add(mesh)
      return mesh
    }
    for(const k of kinds){
      if(!k.total)continue
      k.meshes=k.lods.map((parts,i)=>parts.map((p,j)=>{
        const mesh=instanced(k.name+' '+i+(j?'b':''),p,k.total);mesh.receiveShadow=true;return mesh
      }))
      if(k.caster){
        // Drawn in the shadow pass only. The picture pass sees no instances.
        const mesh=k.shadow=instanced(k.name+' shade',k.caster,k.total)
        mesh.visible=true;mesh.castShadow=true;mesh.userData.n=0
        mesh.onBeforeShadow=()=>{mesh.count=mesh.userData.n}
        mesh.onAfterShadow=()=>{mesh.count=0}
      }
    }
  }
  function fill(meshes,k,level){
    let n=0
    const [first]=meshes
    for(const [,s] of k.cells)if(s.level===level||level<0&&s.cast){
      first.instanceMatrix.array.set(s.matrices,n*16);first.instanceColor.array.set(s.colors,n*3);n+=s.matrices.length/16
    }
    for(const mesh of meshes){
      if(mesh!==first){mesh.instanceMatrix=first.instanceMatrix;mesh.instanceColor=first.instanceColor}
      if(level>=0){mesh.count=n;mesh.visible=n>0}else mesh.userData.n=n
    }
    for(const [a,size] of [[first.instanceMatrix,16],[first.instanceColor,3]]){a.clearUpdateRanges();a.addUpdateRange(0,n*size);a.needsUpdate=true}
  }
  function update(eye,camera){
    if(!list)finish()
    if(camera)frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const c of list){
      c.dist=hypot(max(0,c.box.min.x-eye.x,eye.x-c.box.max.x),max(0,c.box.min.z-eye.z,eye.z-c.box.max.z))
      c.seen=c.dist<450&&(!camera||frustum.intersectsBox(c.box))
    }
    for(const k of kinds){
      if(!k.total)continue
      let dirty=0
      for(const [c,s] of k.cells){
        let level=-1
        if(c.seen&&c.dist<k.reach){level=0;while(level<k.at.length&&c.dist>=k.at[level])level++}
        if(level!==s.level){dirty|=1<<s.level+1|1<<level+1;s.level=level}
      }
      for(let i=0;i<k.lods.length;i++)if(dirty&2<<i)fill(k.meshes[i],k,i)
    }
  }
  function cast(x,z,radius){
    if(!list)finish()
    for(const c of list)c.cast=hypot(max(0,c.box.min.x-x,x-c.box.max.x),max(0,c.box.min.z-z,z-c.box.max.z))<radius
    for(const k of kinds)if(k.shadow){for(const [c,s] of k.cells)s.cast=c.cast;fill([k.shadow],k,-1)}
  }
  return {kind,add,update,cast}
}

// ---- Leaves --------------------------------------------------------------
// Four painted sprays share a texture: broad leaves, needles, blossom, fans.
// Clear texels keep a middle grey, so no dark fringe appears at a distance.
export function sprays(){
  if(typeof document==='undefined')return null
  const size=1024,half=size/2,el=document.createElement('canvas');el.width=el.height=size
  const g=el.getContext('2d',{willReadFrequently:true}),r=dice(9127)
  const grey=v=>{const n=Math.round(max(0,min(255,v)));return 'rgb('+n+','+n+','+n+')'}
  const leaf=(x,y,a,l,w,v)=>{
    g.save();g.translate(x,y);g.rotate(a);g.fillStyle=grey(v)
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(w,-l*.38,0,-l);g.quadraticCurveTo(-w,-l*.38,0,0);g.fill()
    g.fillStyle=grey(v*1.16);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(w,-l*.38,0,-l);g.lineTo(0,0);g.fill();g.restore()
  }
  const twig=(x,y,a,b,w)=>{g.strokeStyle=grey(92);g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()}
  const cell=(i,j,fn)=>{g.save();g.beginPath();g.rect(i*half+4,j*half+4,half-8,half-8);g.clip();g.translate((i+.5)*half,(j+.5)*half);fn();g.restore()}
  cell(0,0,()=>{
    for(let i=0;i<9;i++){const a=i*tau/9+r(-.2,.2);twig(0,0,sin(a)*165,-cos(a)*165,5)}
    for(let i=0;i<92;i++){const t=pow((i+.5)/92,.55),a=i*2.39996+r(-.2,.2),d=(1-t)*0+t*178;leaf(sin(a)*d,-cos(a)*d,a+r(-.9,.9),r(48,74),r(24,37),mix(150,224,1-t*.4)*r(.78,1.12))}
  })
  cell(1,0,()=>{
    // A flat fir spray, base at the bottom edge.
    twig(0,236,0,-214,9)
    for(let i=0;i<9;i++)for(const s of [-1,1]){
      const y=206-i*47+s*9,l=(1-pow(abs(i-2.2)/7.6,1.5))*196*r(.78,1.05)+16,x=s*l,b=y-l*r(.42,.72)
      twig(0,y,x,b,4)
      for(let k=0;k<30;k++){const t=(k+.6)/30;for(const q of [-1,1])leaf(x*t,mix(y,b,t),Math.atan2(x,y-b)+q*r(.5,.95),r(24,37)*(1-.4*t),r(2.6,4.2),r(140,238))}
      leaf(x*.97,mix(y,b,.97),Math.atan2(x,y-b),34,7,235)
    }
  })
  cell(0,1,()=>{
    for(let i=0;i<7;i++){const a=i*tau/7+r(-.2,.2);twig(0,0,sin(a)*150,-cos(a)*150,4)}
    for(let i=0;i<62;i++){
      const t=pow((i+.5)/62,.55),a=i*2.39996+r(-.3,.3),x=sin(a)*t*205,y=-cos(a)*t*205,s=r(15,27),v=r(196,250),turn=r(0,tau)
      for(let k=0;k<5;k++){g.fillStyle=grey(v*(.9+.1*(k%2)));g.beginPath();g.ellipse(x+sin(turn+k*tau/5)*s*.58,y+cos(turn+k*tau/5)*s*.58,s*.5,s*.4,-(turn+k*tau/5)+PI/2,0,tau);g.fill()}
      g.fillStyle=grey(150);g.beginPath();g.arc(x,y,s*.17,0,tau);g.fill()
    }
  })
  cell(1,1,()=>{
    for(let i=0;i<8;i++){const a=i*tau/8+r(-.2,.2);twig(0,0,sin(a)*180,-cos(a)*180,4)}
    for(let i=0;i<150;i++){const t=pow((i+.5)/150,.6),a=i*2.39996+r(-.3,.3);leaf(sin(a)*t*200,-cos(a)*t*200,r(0,tau),r(30,45),r(18,27),r(140,245))}
  })
  const image=g.getImageData(0,0,size,size).data,data=new Uint8Array(image.length)
  for(let i=0;i<data.length;i+=4){
    const a=image[i+3],v=a>8?image[i]:178
    data[i]=data[i+1]=data[i+2]=v;data[i+3]=a
  }
  // One opaque corner serves the wood that shares this material.
  for(let y=0;y<4;y++)for(let x=0;x<4;x++)data[(y*size+x)*4+3]=255
  const map=new T.DataTexture(data,size,size)
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
  return map
}
// Fewer leaves grow wider as they recede. Every level runs the same rule, so
// a crown looks the same on both sides of a change of model.
const thinning=reach=>`float away=distance(cameraPosition,instanceMatrix[3].xyz),share=clamp(pow(${reach.toFixed(1)}/away,1.1),.1,1.);`
export function foliage(clock,map,reach,name='leaf'){
  return matter(name,{map,side:T.DoubleSide,alphaTest:.4,alphaToCoverage:true,flat:true,uniforms:{gale:clock},
    vertexHead:'attribute vec4 heart;uniform float gale;varying float vWood;',
    dye:`vWood=step(heart.w,-.5);
      vColor=vec4(color,1.);
      #ifdef USE_INSTANCING_COLOR
        float snow=step(3.,instanceColor.b);vec3 dye=instanceColor-vec3(0.,0.,4.*snow);
        vColor.rgb*=mix(dye,vec3(1.),vWood);
        float cap=smoothstep(.62,1.02,normalize(mat3(instanceMatrix)*normal).y*.55+.55*fract(heart.w*37.))*smoothstep(.5,.95,color.g)*snow*(1.-vWood);
        vColor.rgb=mix(vColor.rgb,vec3(.72,.83,.93)*(.55+.5*color.g),cap);
      #endif`,
    vertex:`#ifdef USE_INSTANCING
        ${thinning(reach)}
        float keep=heart.w<0.?1.:clamp((share*1.08-heart.w)/.08,0.,1.)*pow(share,-.44)*smoothstep(1.,3.2,distance(cameraPosition,(instanceMatrix*vec4(heart.xyz,1.)).xyz));
        transformed=mix(heart.xyz,transformed,keep);
        float beat=gale*1.35-dot(instanceMatrix[3].xz,vec2(.09,.055)),bough=max(transformed.y,0.);
        transformed.xz+=vec2(1.,.45)*(sin(beat)*.011+.006)*bough*bough;
        transformed+=(1.-vWood)*.0045*(1.-smoothstep(20.,70.,away))*vec3(sin(beat*2.7+heart.x*31.),sin(beat*3.3+heart.z*29.),cos(beat*2.9+heart.y*23.));
      #endif`,
    head:'varying float vWood;',
    paint:`vec2 px=vMapUv*1024.;float far=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));
      diffuseColor.a=mix(diffuseColor.a*(1.+far*.34),1.,vWood);
      if(vWood>.5)diffuseColor.rgb=vColor.rgb;`})
}
export function bark(tex){
  return matter('bark',{bump:.05,uniforms:{grit:{value:tex}},vertexHead:'attribute vec4 heart;varying vec2 vGrain;varying float vPale;',
    dye:'vColor=vec4(color,1.);',vertex:'vGrain=heart.xy;vPale=heart.z;',head:'varying vec2 vGrain;varying float vPale;uniform sampler2D grit;',
    paint:`// Boughs dissolve before they can fill the lens.
      if(smoothstep(1.2,3.4,length(vViewPosition))<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
      float a=texture2D(grit,vGrain*vec2(.34,.085)).r,b=texture2D(grit,vGrain*vec2(.9,.21)+.3).r;
      float fissure=smoothstep(.36,.62,a*.6+b*.4);
      vec3 rough=diffuseColor.rgb*mix(.42,1.2,fissure);
      float scar=smoothstep(.61,.68,texture2D(grit,vGrain*vec2(.09,.62)).r);
      diffuseColor.rgb=mix(rough,diffuseColor.rgb*(.86+.24*b)*(1.-.8*scar),vPale);
      relief=mix(fissure,.3-scar*.3,vPale);`})
}

// ---- Growth --------------------------------------------------------------
// A tree is grown in a unit of its own height: bent limbs carry leaf masses,
// and each mass is a loose ball of painted sprays with its own round light.
function grow(seed,{cell=0,limbs,wood=0x65564a,pale=0,scale=1}){
  const r=dice(seed),cards=[],high=mesh(),low=mesh(),least=mesh(),tone=new T.Color(wood).multiplyScalar(scale)
  function mesh(){return {p:[],n:[],c:[],h:[],uv:[],i:[]}}
  function push(b,p,n,c,h,uv){b.p.push(p.x,p.y,p.z);b.n.push(n.x,n.y,n.z);b.c.push(...c);b.h.push(...h);b.uv.push(...uv);return b.p.length/3-1}
  function tube(b,path,radius,sides,steps,flare=0,plain=false){
    const start=b.p.length/3,u=vec(1,.02,.11),v=vec(),axis=vec(),point=vec(),next=vec(),n=vec()
    let along=0
    for(let i=0;i<=steps;i++){
      const t=i/steps;path(t,point);path(min(1,t+.03),next);if(t>.97){path(.96,n);next.copy(point).multiplyScalar(2).sub(n)}
      axis.copy(next).sub(point).normalize();v.crossVectors(axis,u).normalize();u.crossVectors(v,axis).normalize()
      if(i)along+=.62*point.distanceTo(path(t-1/steps,n))*10
      for(let k=0;k<sides;k++){
        const a=k*tau/sides,root=flare*exp(-max(0,point.y+.01)/.032)*(1+.75*cos(a*5+seed)*.7)
        const q=radius(t)*(1+root+.09*sin(a*3+t*9))
        n.copy(u).multiplyScalar(cos(a)).addScaledVector(v,sin(a))
        const light=mix(.72,1.05,min(1,max(0,point.y*2.2)))
        push(b,point.clone().addScaledVector(n,q),n,[tone.r*light,tone.g*light,tone.b*light],
          plain?[a/tau*6,along,pale,0]:[point.x,point.y,point.z,-1],[.002,.002])
        if(i){const s=start+i*sides,m=(k+1)%sides;b.i.push(s+k-sides,s+m,s+k,s+k-sides,s+m-sides,s+m)}
      }
    }
  }
  function limb(points,r0,r1,{flare=0,sides=8,steps=7,trunk=false}={}){
    const curve=new T.CatmullRomCurve3(points,false,'centripetal'),path=(t,to)=>curve.getPoint(t,to),radius=t=>mix(r0,r1,pow(t,.8))
    tube(high,path,radius,sides,steps,flare,true)
    if(trunk){tube(low,path,radius,6,5,flare);tube(least,path,radius,3,2,flare*.5)}
    else if(r0>.006)tube(low,path,radius,3,2)
    return curve
  }
  function card(at,facing,upward,size,normal,shadeAt,atlas=cell,aspect=1){
    cards.push({at,facing:facing.normalize(),upward,size,normal:normal.normalize(),shade:shadeAt,atlas,aspect,rank:0})
  }
  // One leaf mass. `core` is the middle of the whole crown.
  function mass(center,radius,count,core,spread,{flat=.8,size=.92}={}){
    for(let i=0;i<count;i++){
      const y=1-2*(i+.5)/count,a=i*2.39996+r(-.3,.3),ring=Math.sqrt(1-y*y),d=vec(cos(a)*ring,y,sin(a)*ring)
      const reach=radius*mix(.42,1,pow(r(),.55)),at=center.clone().add(vec(d.x*reach,d.y*reach*flat,d.z*reach))
      const out=at.clone().sub(core).divide(spread),outer=min(1,out.length())
      const normal=d.clone().multiplyScalar(.78).add(out.multiplyScalar(.42)).add(vec(0,.16,0))
      const shade=min(1,max(0,.1+.38*outer*(reach/radius)+.27*(d.y*.5+.5)+.33*(at.y-core.y+spread.y)/(2*spread.y)))
      card(at,d.clone().multiplyScalar(.75).add(vec(r(-1,1),r(-.7,.9),r(-1,1)).multiplyScalar(.75)),r(0,tau),radius*size*r(.78,1.22),normal,shade)
    }
  }
  limbs({r,limb,mass,card,vec})
  // Thin the crown evenly: the ranks follow a low-discrepancy sequence.
  const order=cards.map((c,i)=>[c,(i*.6180339+.13)%1]);for(const [c,k] of order)c.rank=k
  cards.sort((a,b)=>a.rank-b.rank)
  const side=vec(),top=vec(),dark=[.33,.4,.56],bright=[1.2,1.13,.96]
  function leaves(b,limit,grown=1){
    for(const c of cards){
      if(c.rank>limit)break
      side.set(0,1,0).cross(c.facing);if(side.lengthSq()<.01)side.set(1,0,0);side.normalize();top.crossVectors(c.facing,side)
      const s=c.size*.5*grown,ca=cos(c.upward),sa=sin(c.upward),at=b.p.length/3
      const col=dark.map((v,i)=>mix(v,bright[i],c.shade)*(c.atlas===2?mix(1.75,.94,c.shade):1))
      const ux=(c.atlas%2)*.5,uy=floor(c.atlas/2)*.5
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const x=(u*ca-v*sa)*s*c.aspect,y=(u*sa+v*ca)*s
        push(b,c.at.clone().addScaledVector(side,x).addScaledVector(top,y),c.normal,col,[c.at.x,c.at.y,c.at.z,c.rank],[ux+(u*.485+.5)*.5,uy+(.5-v*.485)*.5])
      }
      b.i.push(at,at+1,at+2,at,at+2,at+3)
    }
    return b
  }
  function geometry(b){
    const g=new T.BufferGeometry()
    for(const [k,a,n] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['heart',b.h,4],['uv',b.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
    g.setIndex(b.i);return g
  }
  const copy=b=>Object.fromEntries(Object.entries(b).map(([k,a])=>[k,[...a]]))
  return {wood:geometry(high),near:geometry(leaves(mesh(),1)),middle:geometry(leaves(copy(low),.45)),far:geometry(leaves(copy(least),.18)),shade:geometry(leaves(least,.2,1.9))}
}
const crown=(n,core,spread,{r},lowest=-.55)=>Array.from({length:n},(_,i)=>{
  const y=mix(1,lowest,(i+.35)/n),a=i*2.39996+r(-.35,.35),ring=Math.sqrt(1-y*y)*r(.78,1)
  return vec(core.x+cos(a)*ring*spread.x,core.y+y*spread.y*r(.8,1),core.z+sin(a)*ring*spread.z)
})
const models={
  oak:(seed,cell=0)=>grow(seed,{cell,limbs(k){
    const {r,limb,mass}=k,core=vec(r(-.03,.03),.66,r(-.03,.03)),spread=vec(.3,.23,.3)
    limb([vec(0,-.09,0),vec(.012,.12,-.01),vec(-.016,.3,.014),core.clone().setY(.56)],.036,.014,{flare:1.3,sides:11,steps:11,trunk:true})
    for(const c of crown(17,core,spread,k)){
      const fork=r(.26,.5),a=vec(c.x*.05,fork,c.z*.05)
      limb([a,vec(mix(a.x,c.x,.55),mix(fork,c.y,.38),mix(a.z,c.z,.55)),c.clone().add(vec(0,-.03,0))],.0125,.003,{sides:5,steps:5})
      mass(c,r(.105,.145),32,core,spread.clone().addScalar(.13))
    }
    mass(core,.17,16,core,spread.clone().addScalar(.13))
  }}),
  // A low, layered crown on several bent stems.
  spreading:(seed,cell=0,wood=0x5f4d45)=>grow(seed,{cell,wood,limbs(k){
    const {r,limb,mass}=k,core=vec(0,.62,0),spread=vec(.4,.2,.4)
    limb([vec(0,-.09,0),vec(.02,.1,.01),vec(-.01,.24,-.02)],.04,.026,{flare:1.2,sides:11,steps:8,trunk:true})
    for(let j=0;j<5;j++){
      const a=j*tau/5+r(-.3,.3),d=r(.22,.34),end=vec(cos(a)*d,r(.5,.72),sin(a)*d)
      const stem=limb([vec(-.01,.21,-.02),vec(cos(a+.4)*d*.42,.38,sin(a+.4)*d*.42),end],.021,.006,{sides:7,steps:7})
      for(let i=0;i<4;i++){
        const b=a+r(-.9,.9),q=i?r(.07,.15):0,c=end.clone().add(vec(cos(b)*q,r(-.05,.09),sin(b)*q))
        if(i)limb([stem.getPoint(r(.55,.8)),c.clone().lerp(end,.5).add(vec(0,-.02,0)),c],.0075,.0025,{sides:4,steps:3})
        mass(c,r(.1,.14),27,core,spread.clone().addScalar(.12),{flat:.62})
      }
    }
    mass(vec(0,.74,0),.16,26,core,spread.clone().addScalar(.12),{flat:.6})
  }}),
  birch:(seed,cell=3)=>grow(seed,{cell,wood:0xcfc6b6,pale:1,limbs(k){
    const {r,limb,mass}=k,core=vec(0,.64,0),spread=vec(.15,.36,.15)
    const lean=r(-.03,.03),stem=limb([vec(0,-.09,0),vec(.01,.2,0),vec(lean,.55,-lean),vec(lean*1.6,.95,-lean)],.021,.004,{flare:.8,sides:9,steps:11,trunk:true})
    for(let i=0;i<17;i++){
      const t=(i+.5)/17,y=mix(.3,.97,t),a=i*2.39996+r(-.3,.3),d=.155*pow(sin(PI*mix(.22,.97,t)),.75)*r(.6,1.1),root=stem.getPoint(max(.1,y-.12)),c=vec(root.x+cos(a)*d,y,root.z+sin(a)*d)
      limb([root,c.clone().lerp(root,.4).add(vec(0,-.01,0)),c],.0065,.0018,{sides:4,steps:3})
      mass(c,r(.075,.1),25,core,spread.clone().addScalar(.08),{flat:1.05})
    }
  }}),
  fir:(seed,slim=1)=>grow(seed,{cell:1,wood:0x54423a,limbs(k){
    const {r,limb,card}=k
    limb([vec(0,-.09,0),vec(.004,.3,0),vec(-.004,.7,.004),vec(0,.99,0)],.024,.002,{flare:1,sides:9,steps:9,trunk:true})
    for(let i=0;i<17;i++){
      const t=i/16,y=mix(.21,.95,pow(t,.92)),reach=(.265*pow(1-t,.82)+.018)*slim,n=Math.round(mix(11,5,t))
      for(let j=0;j<n;j++){
        const a=j*tau/n+i*1.13+r(-.22,.22),l=reach*r(.8,1.12),d=vec(cos(a),0,sin(a)),droop=mix(.34,.02,t)*l*1.2
        if(i%2===0&&l>.09)limb([vec(0,y+.012,0),d.clone().multiplyScalar(l*.5).setY(y-droop*.2),d.clone().multiplyScalar(l*.9).setY(y-droop)],.0045,.0015,{sides:3,steps:2})
        const q=l>.17?4:l>.09?3:2
        for(let m=0;m<q;m++){
          const f=(m+.72)/q,at=d.clone().multiplyScalar(l*f).setY(y-droop*f*f+r(-.006,.006)),s=mix(.088,.058,t)*(q>2?1:.85)*r(.85,1.2)*(m===q-1?1:1.12)
          // Sprays lie along the bough and hang a little at the tips.
          const facing=vec(d.x*(.45+.5*f),1,d.z*(.45+.5*f)).add(vec(r(-.6,.6),0,r(-.6,.6)))
          const normal=d.clone().multiplyScalar(.45+.5*f).add(vec(0,.5+.2*(m===0),0))
          spray(card,at,facing,d,s*1.35,normal,min(1,.12+.62*f+.2*t+r(0,.1)))
        }
      }
    }
    for(let j=0;j<4;j++){const a=j*PI/4*1.03;card(vec(0,.965,0),vec(cos(a),.1,sin(a)),0,.085,vec(cos(a)*.5,.8,sin(a)*.5),.95)}
  }}),
  // Storm-bent and nearly bare, for the ash country.
  gaunt:seed=>grow(seed,{cell:3,wood:0x4a3b3d,limbs(k){
    const {r,limb,mass}=k,core=vec(0,.65,0),spread=vec(.34,.28,.34)
    const stem=limb([vec(0,-.09,0),vec(.05,.16,.02),vec(-.035,.36,-.03),vec(.05,.6,.04),vec(.02,.86,.06)],.034,.005,{flare:1.5,sides:10,steps:12,trunk:true})
    for(let j=0;j<9;j++){
      const t=mix(.32,.88,j/9),a=j*2.4+r(-.3,.3),d=mix(.34,.13,j/9)*r(.8,1.1),p=stem.getPoint(t),e=vec(p.x+cos(a)*d,p.y+r(.05,.2),p.z+sin(a)*d)
      const arm=limb([p,vec(mix(p.x,e.x,.45),p.y+r(-.02,.05),mix(p.z,e.z,.45)),e],mix(.014,.006,j/9),.002,{sides:5,steps:6})
      for(let i=0;i<3;i++){const q=arm.getPoint(r(.4,.9)),b=a+r(-1.3,1.3),l=r(.05,.12);limb([q,vec(q.x+cos(b)*l*.6,q.y+l*.35,q.z+sin(b)*l*.6),vec(q.x+cos(b)*l,q.y+l*.9,q.z+sin(b)*l)],.0045,.001,{sides:3,steps:3})}
      if(j%2===0)mass(e,r(.055,.085),18,core,spread,{size:1.05})
    }
  }}),
  bush:(seed,cell=0)=>grow(seed,{cell,wood:0x5d4a3a,limbs(k){
    const {r,mass,limb}=k,core=vec(0,.3,0),spread=vec(.55,.42,.55)
    limb([vec(0,-.15,0),vec(.03,.2,0),vec(0,.4,.03)],.03,.01,{sides:4,steps:2,trunk:true})
    for(let j=0;j<7;j++){const a=j*2.4,d=j?r(.26,.46):0;mass(vec(cos(a)*d,j?r(.18,.4):.52,sin(a)*d),r(.24,.32),18,core,spread.clone().addScalar(.25),{flat:.85,size:.9})}
  }})
}
// Lay a fir spray along its bough: the texture's axis follows `along`.
function spray(card,at,facing,along,size,normal,shade){
  facing.normalize()
  const side=vec(0,1,0).cross(facing);if(side.lengthSq()<.01)side.set(1,0,0);side.normalize()
  const top=vec().crossVectors(facing,side)
  card(at,facing,Math.atan2(-along.dot(side),along.dot(top)),size,normal,shade)
}

// District planting: [model weights, foliage pigments, bush pigments, snow]
export const planting=[
  [{oak:5,oakB:3,birch:2},[0x6f9a3e,0x86a945,0x5d8b45,0xa3b454],[0x6c9448,0x89a24b]],
  [{maple:5,oak:3,birch:2},[0xc96f2c,0xdd9238,0xb5542d,0xd9ad48,0x9f9a45],[0xb98f3f,0x9a8f45]],
  [{fir:4,oak:4,birch:1},[0x5e5b96,0x4f7f86,0x7b69a8,0x477a72],[0x59728a,0x6f679c]],
  [{maple:4,oakB:3,firB:2},[0x5f9c86,0x79ab83,0x4d8a88,0x9cbc83],[0x6fa389,0x86ae85]],
  [{maple:4,oakB:3},[0x4f9a76,0x6dac7c,0x3f8a7a],[0x5e9f7d,0x7aae7a]],
  [{birch:6,oak:3},[0xd0a23c,0xb9ab48,0xc98834,0x91a04a],[0xa39b47,0xb58c3f]],
  [{oak:6,oakB:3,birch:2},[0x7aa03c,0x93ac44,0x668f3f,0xb0b552],[0x7b9b43,0x93a64a]],
  [{fir:6,firB:4},[0x46657a,0x54728a,0x3d5c6b,0x64809a],[0x54717f,0x4d6b7c]],
  [{gaunt:5,fir:3,firB:2},[0x6e3a40,0x573a44,0x84453f,0x4d3a46],[0x5f434a,0x704a48]],
  [{gaunt:4,firB:4,fir:2},[0x7a4a34,0x8f5a38,0x5b4036,0xa0703f],[0x75503a,0x866244]],
  [{birch:5,oak:4,maple:2},[0xd5b03f,0xb7a945,0xc79a3a,0x8f9f45],[0xaaa348,0xc09c42]],
  [{fir:6,firB:4},[0x5f8590,0x6f96a0,0x547884],[0x7b9aa3,0x6d8f98],1],
  [{cherry:7,maple:1,firB:2},[0xf0b0c1,0xf6c8d1,0xea9fb6,0xf9dadd],[0x86a765,0xdf9db0]],
  [{fir:5,firB:3,oak:3},[0x41765a,0x568a5f,0x386a5c,0x76995c],[0x4f8060,0x6d935c]]
]
export function roadForest(world,trees,bushes){
  const field=fieldOf(world),{mobile,clock,tex}=world,map=sprays(),reach=mobile?11.5:25,r=random(5077)
  const leaves=foliage(clock,map,reach),wood=bark(tex)
  const shade=new T.MeshBasicMaterial({map,alphaTest:.4,colorWrite:false,depthWrite:false,side:T.DoubleSide})
  const list={oak:models.oak(3),oakB:models.oak(71,3),maple:models.spreading(19),cherry:models.spreading(43,2,0x5a4244),birch:models.birch(7),fir:models.fir(11),firB:models.fir(29,.76),gaunt:models.gaunt(37),bush:models.bush(5),bushB:models.bush(57,3)}
  const kinds={}
  for(const [name,g] of Object.entries(list)){
    const small=name.startsWith('bush')
    kinds[name]=field.kind('Road '+name,{at:[reach*2.35,reach*5.4],reach:small?mobile?95:190:mobile?370:440,
      lods:[small?[[g.near,leaves]]:[[g.near,leaves],[g.wood,wood]],[[g.middle,leaves]],[[g.far,leaves]]],
      caster:small&&mobile?null:[g.shade,shade]})
  }
  const pick=(mix_)=>{let n=0;for(const w of Object.values(mix_))n+=w;n*=r();for(const [k,w] of Object.entries(mix_))if((n-=w)<=0)return k;return Object.keys(mix_)[0]}
  const c=new T.Color(),d=new T.Color()
  const dye=(list,i)=>c.set(list[floor(i*list.length)%list.length]).lerp(d.set(list[floor(r()*list.length)]),.35).multiplyScalar(.9+r()*.22)
  for(const {x,y,z,id,h} of trees){
    const [kindsHere,tones,,snow]=planting[id],name=pick(kindsHere)
    const wide=h*(.94+r()*.16)
    field.add(kinds[name],{x,y,z,size:wide,tall:h*(name==='maple'||name==='cherry'?.92:1.04),yaw:r()*tau,lean:(r()-.5)*.07,roll:(r()-.5)*.07,color:dye(name.startsWith('fir')&&id===12?[0x5f8a63,0x4f7d5c]:tones,r()),snow})
  }
  for(const {x,y,z,id,h} of bushes){
    const [,,tones,snow]=planting[id]
    field.add(kinds[r()<.55?'bush':'bushB'],{x,y:y-h*.05,z,size:h*(.95+r()*.5),tall:h*(.75+r()*.3),yaw:r()*tau,color:dye(tones,r()),snow})
  }
}

// ---- Rock ----------------------------------------------------------------
// Cut a sphere by random joints, soften the breaks, then wear ledges into it.
export function boulder(seed,detail,{squash=.8,ledges=.05,cuts=11,tall=1}={}){
  const r=dice(seed),planes=Array.from({length:cuts},(_,i)=>{
    const y=1-2*(i+.5)/cuts,a=i*2.4+r(-.5,.5),q=Math.sqrt(1-y*y)
    return [vec(cos(a)*q,y,sin(a)*q),r(.6,.95)]
  }),wave=Array.from({length:7},()=>[vec(r(-1,1),r(-1,1),r(-1,1)).multiplyScalar(r(2,7)),r(0,tau)])
  const raw=new T.IcosahedronGeometry(1,detail);raw.deleteAttribute('normal');raw.deleteAttribute('uv')
  const g=mergeVertices(raw,1e-4);raw.dispose()
  const p=g.attributes.position,v=vec(),color=[]
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).normalize()
    let sum=0;for(const [n,d] of planes)sum+=pow(max(.001,v.dot(n)/d),13)
    let q=min(1.12,pow(sum,-1/13)),w=0
    for(const [k,o] of wave)w+=sin(v.dot(k)+o)
    q*=1+w*.013
    const h=v.y*q,step=sin(h*17+w*.5),inset=1+ledges*step*(1-abs(v.y))
    p.setXYZ(i,v.x*q*inset,h*squash*tall,v.z*q*inset)
    const shade=mix(.66,1.06,min(1,max(0,h*.6+.55)))*(1+.09*step)
    color.push(shade,shade,shade)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.computeVertexNormals()
  return g
}
// A squared fieldstone for dry walling: flat beds, worn corners.
export function fieldstone(seed,detail){
  const r=dice(seed),raw=new T.IcosahedronGeometry(1,detail);raw.deleteAttribute('normal');raw.deleteAttribute('uv')
  const g=mergeVertices(raw,1e-4),p=g.attributes.position,v=vec(),c=[],k=Array.from({length:4},()=>[vec(r(-1,1),r(-1,1),r(-1,1)).multiplyScalar(r(2,4)),r(0,tau)]);raw.dispose()
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);let q=pow(abs(v.x)**7+abs(v.y)**7+abs(v.z)**7,-1/7);for(const [a,b] of k)q*=1+.022*sin(v.dot(a)+b)
    p.setXYZ(i,v.x*q,v.y*q,v.z*q);const l=mix(.72,1.04,v.y*.5+.5);c.push(l,l,l)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g
}
export function rocks(world){
  const field=fieldOf(world),{tex,mobile}=world
  const stone=matter('stone',{bump:.13,uniforms:{grit:{value:tex}},vertexHead:'varying vec3 vAt,vUpward;',
    vertex:`#ifdef USE_INSTANCING
      vAt=(instanceMatrix*vec4(transformed,1.)).xyz;vUpward=normalize(mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2]))));
      #endif`,
    head:'varying vec3 vAt,vUpward;uniform sampler2D grit;',
    paint:`vec3 w=abs(vUpward);vec2 q=w.y>.6?vAt.xz:w.x>w.z?vAt.zy:vAt.xy;
      float a=texture2D(grit,q*.11).r,b=texture2D(grit,q*.43+.2).r,bed=texture2D(grit,vec2(q.x*.045,q.y*.52)).r;
      float crack=smoothstep(.055,.0,abs(texture2D(grit,q*.063+.41).r-.5))*smoothstep(.45,.6,b+.12);
      float moss=smoothstep(.42,.78,vUpward.y+.75*(a-.5)+.3*(b-.5))*.58;
      float lichen=smoothstep(.66,.72,texture2D(grit,q*.31+.7).r);
      diffuseColor.rgb*=(.66+.4*a+.28*bed)*(1.-.55*crack);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.55,.4)*(.6+.6*b),lichen*.45);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.16,.21,.07),diffuseColor.rgb*vec3(.8,1.05,.6),.45)*(.7+.6*b),moss*step(.0,vUpward.y));
      relief=a*.5+bed*.55+b*.22-crack*.5+moss*.12;`})
  world.stone=stone
  const shade=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
  const make=(name,seed,o)=>field.kind('Road '+name,{at:mobile?[12,50]:[22,95],reach:330,lods:(mobile?[5,2,0]:[10,4,1]).map(d=>[[boulder(seed,d,o),stone]]),caster:[boulder(seed,1,o),shade]})
  const kinds=[make('boulder',5,{}),make('outcrop',23,{squash:.62,ledges:.085,cuts:14}),make('crag',47,{squash:1.25,ledges:.06,cuts:9})]
  const pebble=field.kind('Road stones',{at:[mobile?6:9],reach:mobile?34:56,lods:[[[boulder(91,mobile?1:2,{cuts:8}),stone]],[[boulder(91,0,{cuts:8}),stone]]]})
  return {kinds,pebble}
}
