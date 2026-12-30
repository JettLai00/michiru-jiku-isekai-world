import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const tau=Math.PI*2
export const V=(...p)=>new T.Vector3(...p)
export function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z);parent.add(g);return g
}
// Each articulated part gets one batch for enamel and one for self-lit inlays.
export function bench(parent,x=0,y=0,z=0){
  const node=group(parent,x,y,z),parts=[[],[]],color=new T.Color()
  function put(g,c,p,r,light){
    if(r)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...r)))
    g.translate(...p)
    if(g.index){const src=g;g=g.toNonIndexed();src.dispose()}
    const cols=new Float32Array(g.attributes.position.count*3)
    color.set(c)
    for(let j=0;j<cols.length;j+=3)color.toArray(cols,j)
    g.setAttribute('color',new T.BufferAttribute(cols,3))
    g.deleteAttribute('uv')
    parts[+!!light].push(g)
  }
  const box=(c,p,w,h,d,r,lit=false)=>put(new T.BoxGeometry(w,h,d),c,p,r,lit)
  const gem=(c,p,w,h,d,r,lit=false)=>put(new T.OctahedronGeometry(1).scale(w,h,d),c,p,r,lit)
  const orb=(c,p,w,h=w,d=w,r,lit=false)=>put(new T.SphereGeometry(1,14,10).scale(w,h,d),c,p,r,lit)
  const hoop=(c,p,r,w,rot,lit=false)=>put(new T.TorusGeometry(r,w,5,48),c,p,rot,lit)
  function rod(c,a,b,r,s=r,lit=false,n=9){
    const p=V(...a),v=V(...b).sub(p)
    const g=new T.CylinderGeometry(s,r,v.length(),n).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().normalize()))
    put(g,c,p.addScaledVector(v,.5).toArray(),null,lit)
  }
  function finish(){
    for(const [i,list] of parts.entries()){
      if(!list.length)continue
      const m=i?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):
        new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x181528})
      const mesh=new T.Mesh(mergeGeometries(list),m)
      mesh.receiveShadow=!i;node.add(mesh)
      for(const g of list)g.dispose()
      list.length=0
    }
    return node
  }
  return {node,put,box,gem,orb,hoop,rod,finish}
}
export const gold=0xe3a14e,ivory=0xffedb2,azure=0x66ffef,iron=0x292044,teal=0x137994
export function waystone(scene,x,y,z,train=false){
  const a=bench(scene,x,y,z)
  for(const [h,w,c] of [[.05,.46,iron],[.17,.38,gold],[.24,.32,teal],[.42,.23,iron],[1.91,.16,gold]]){
    a.rod(c,[0,h-.13,0],[0,h+.08,0],w,w*.81)
  }
  a.rod(iron,[0,.36,0],[0,2,0],.136,.094)
  for(const s of [-1,1]){
    const h=1.31+s*.21
    a.box(0x614230,[.22*s,h,0],1.03,.235,.135,[0,0,.045*s])
    a.box(teal,[.22*s,h,.076],.97,.19,.03)
    a.gem(gold,[.74*s,h,.02],.16,.16,.087)
    for(let j=0;j<4;j++)a.gem(ivory,[s*(.07+j*.135),h,.105],.04,.065,.014,null,true)
  }
  a.hoop(gold,[0,2.34,0],.37,.033)
  a.hoop(azure,[0,2.34,0],.32,.009,null,true)
  a.gem(train?0xff994c:azure,[0,2.34,0],.119,.277,.12,null,true)
  a.gem(ivory,[0,2.34,0],.253,.037,.037,null,true)
  a.gem(gold,[0,2.78,0],.06,.15,.06)
  if(train){
    a.box(iron,[0,.82,.16],.69,.5,.2)
    a.box(gold,[0,.82,.27],.55,.36,.05)
    a.box(iron,[0,.86,.304],.37,.069,.07)
    a.box(ivory,[0,.75,.39],.29,.22,.035,[-.58,0,0],true)
  }
  return a.finish()
}
