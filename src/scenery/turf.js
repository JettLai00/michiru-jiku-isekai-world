import * as T from 'three'
import {ground,region,random,trail,clearing} from '../route.js'
import {noise} from './horizon.js'

// True curved blades around the observer break the straight lower edges of the
// grass cards. The turf is laid in square sods with a seed per lattice cell, so
// it never re-rolls, sods behind the camera are culled, and walking on lays one
// new sod at a time. Farther out each tuft holds fewer, broader blades.
const sod=8
export function turf({scene,clock,party,mobile,real}){
  const r=random(721),pos=[],tint=[],normal=[],indices=[],blade=[]
  const {sin,cos}=Math
  const count=real?mobile?11:17:mobile?8:13
  for(let i=0;i<count;i++){
    const a=i*2.4,c=cos(a),s=sin(a)
    const h=.54+.46*r(),offset=.41*r(),lean=.19+r()*(real?.62:.34),w=real?.014+r()*.022:.024+r()*.04
    const j=pos.length/3
    function vertex(t,side,light){
      const x=offset+t*t*lean,b=side*w
      pos.push(c*x-s*b,t*h,s*x+c*b)
      blade.push(-s*b,c*b,i/count)
      normal.push(c*.35,.91,s*.35)
      tint.push(light*(.66+.52*t),light,light*(1.26-.43*t))
    }
    vertex(-.21,-1,.29);vertex(-.21,1,.42)
    vertex(.58,-.62,.87);vertex(.58,.78,1.05);vertex(1,0,1.39)
    indices.push(j,j+1,j+2,j+1,j+3,j+2,j+2,j+3,j+4)
  }
  const geometry=new T.BufferGeometry()
  for(const [k,attribute] of Object.entries({position:pos,normal,color:tint,blade})){
    geometry.setAttribute(k,new T.Float32BufferAttribute(attribute,3))
  }
  geometry.setIndex(indices)
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const radius=mobile?10:real?18:15,fewest=mobile?.42:.34
  // The share of blades kept at a distance. The shader folds the others away
  // before a sod stops drawing them.
  const share=d=>Math.min(1,Math.max(fewest,1-(d-3.4)/(mobile?7:9)))
  material.onBeforeCompile=s=>{
    s.uniforms.windTime=clock
    s.vertexShader='uniform float windTime;attribute vec3 blade;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      vec3 apart=root-cameraPosition;
      float range=length(apart.xz),share=clamp(1.-(range-3.4)/${mobile?'7.':'9.'},${fewest},1.);
      float full=smoothstep(0.,.08,share-blade.z);
      transformed.xz+=blade.xy*(full*inversesqrt(share)*1.06-1.);
      float keep=smoothstep(.77,1.47,range)*(1.-smoothstep(${(radius*.62).toFixed(1)},${radius.toFixed(1)},length(apart*vec3(1.,.85,1.))))*full;
      float wind=.14*sin(windTime*1.57-root.x*.38-root.z*.23)
                 +.063*sin(windTime*2.61+root.z*1.41);
      vec2 lean=vec2(wind,wind*.36)*max(0.,position.y)*position.y;
      transformed.xz+=(vec3(lean.x,0.,lean.y)*mat3(instanceMatrix)).xz*2.8;
      transformed.y=transformed.y*keep-.23*(1.-keep);
    `)
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal*=faceDirection;
    `)
  }
  const perCell=real?mobile?6:15:mobile?3:6
  const patch=new T.Group()
  patch.name='Windward grass • close blades'
  patch.count=0;patch.userData.blades=material
  scene.add(patch)
  const sods=[]
  const object=new T.Object3D(),leaf=new T.Color()
  const palette={
    1:[0x82462e,0xeeba50],2:[0x15425b,0x4eb3ac],3:[0x537132,0xb9ce5d],
    5:[0x3b7130,0xafc945],6:[0x588225,0xd1d948],7:[0x244441,0x73946a]
  }
  if(real){palette[3]=[0x33421d,0x8a8f4b];palette[7]=[0x2b3520,0x7c7a4c]}
  const [base,tip]=(palette[region]||[0x437239,0xb7cc4b]).map(c=>new T.Color(c))
  function lay(){
    const g=new T.BufferGeometry()
    for(const [k,attribute] of Object.entries(geometry.attributes))g.setAttribute(k,attribute)
    g.setIndex(geometry.index)
    const mesh=new T.InstancedMesh(g,material,sod*sod*perCell)
    mesh.name='Windward grass • sod'
    mesh.receiveShadow=true
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3),3)
    mesh.boundingSphere=new T.Sphere()
    patch.add(mesh)
    const it={mesh,u:NaN,v:NaN}
    sods.push(it)
    return it
  }
  function plant(it,u,v){
    const {mesh}=it
    it.u=u;it.v=v
    let n=0,low=Infinity,high=-Infinity
    for(let i=u;i<u+sod;i++)for(let j=v;j<v+sod;j++){
      const rand=random(Math.imul(i,15151921)^Math.imul(j,71439447)^2349)
      const lush=noise(i*.27,j*.27)
      // Tussocks crowd together and leave thin, short lawn between them.
      const crowd=Math.ceil(perCell*(.62+.76*noise(i*.61+9,j*.61)))
      for(let k=0;k<perCell;k++){
        const x=i+rand(),z=j+rand(),y=ground(x,z)
        if(y<(region===3?19:.61)||trail(x,z)<.87+rand()*.44||clearing(x,z)<2.97)continue
        if(region===3&&Math.hypot(x,z-72)<1.72)continue
        if(region===7&&Math.hypot(x-4.4,z-61)<3.88)continue
        const slope=ground(x+.14,z)-ground(x-.14,z),rise=ground(x,z+.14)-ground(x,z-.14)
        if(Math.abs(slope)+Math.abs(rise)>.27)continue
        const height=(.116+rand()*.192)*(.66+.78*lush)
        object.position.set(x,y-.012,z)
        object.rotation.set(-Math.atan(rise/.28),rand()*6.28,Math.atan(slope/.28),'ZXY')
        object.scale.set(.25+.18*rand(),height,.25+.12*rand())
        const tone=rand()
        if(k>=crowd)continue
        object.updateMatrix()
        mesh.setMatrixAt(n,object.matrix)
        leaf.copy(base).lerp(tip,.75*lush+.23*tone)
        mesh.setColorAt(n++,leaf)
        low=Math.min(low,y);high=Math.max(high,y)
      }
    }
    mesh.count=n
    if(!n)return
    mesh.boundingSphere.center.set(u+sod/2,(low+high)/2,v+sod/2)
    mesh.boundingSphere.radius=Math.hypot(sod*.7072,(high-low)/2)+.6
    mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }
  const gap=(p,a)=>Math.max(a-p,p-a-sod,0)
  let started=false
  return camera=>{
    const {x,y,z}=camera.position
    patch.visible=party?.quality()!=='smooth'&&y-ground(x,z)<radius*1.2
    if(!patch.visible)return
    for(const it of sods){
      const d=Math.hypot(gap(x,it.u),gap(z,it.v))
      it.far=Number.isNaN(d)?Infinity:d
    }
    let budget=started?1:Infinity
    const reach=radius+3,u0=Math.floor((x-reach)/sod)*sod,v0=Math.floor((z-reach)/sod)*sod
    // The outer three metres are still folded flat, which hides the laying.
    for(const inner of [true,false])for(let u=u0;u<=x+reach;u+=sod)for(let v=v0;v<=z+reach;v+=sod){
      const d=Math.hypot(gap(x,u),gap(z,v))
      if(d>reach||inner&&d>radius*.7||!inner&&budget<1)continue
      let spare,found=false
      for(const it of sods){
        if(it.u===u&&it.v===v){found=true;break}
        if(it.far>reach&&(!spare||it.far>spare.far))spare=it
      }
      if(found)continue
      spare??=lay()
      plant(spare,u,v);spare.far=d;budget--
    }
    started=true
    let total=0
    for(const {mesh,far} of sods){
      mesh.visible=far<radius&&mesh.count>0
      if(!mesh.visible)continue
      mesh.geometry.setDrawRange(0,Math.ceil(count*share(far))*9)
      total+=mesh.count
    }
    patch.count=total
  }
}
