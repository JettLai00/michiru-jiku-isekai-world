// The great blue dragon of the East Sea. He lies on the roof of the palace. His body follows any path: path(s,at,up) gives the
// place s metres behind the neck and which way his back points there.
import * as T from 'three'
import {links,step,legs,whisker,names,rest} from './bones.js'
import {fetchShape,known,pathOf} from './files.js'
import {patient} from '../figure-files.js'
import {skin} from './skin.js'
const {sin,cos,min,max,exp}=Math,clamp=(x,a=0,b=1)=>min(b,max(a,x))
export {long,girth} from './bones.js'
export function dragon({small=false}={}){
  const root=new T.Group(),B={},look=skin(),still=new T.Matrix4();root.name='great dragon'
  const bone=(n,up)=>{const p=rest[n],q=up?rest[up]:[0,0,0];B[n]=new T.Bone();B[n].name=n;B[n].position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);(up?B[up]:root).add(B[n])}
  bone('head');for(let i=0;i<=links;i++)bone('s'+i)
  legs.forEach(({at},i)=>{for(const q of ['L','R']){bone('leg'+i+q,'s'+Math.round(at/step));bone('shin'+i+q,'leg'+i+q)}})
  for(const q of ['L','R'])for(let i=0;i<whisker.links;i++)bone('whisker'+q+i,i?'whisker'+q+(i-1):'head')
  root.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(names.map(n=>B[n])),reach=new T.Sphere(new T.Vector3(),1)
  let mesh=null,gone=false,triangles=0
  function wear(s){
    if(gone||mesh)return
    const g=new T.BufferGeometry(),list=(small?s.phone:s.desk)[1],at=new Float32Array(s.count*3);for(let i=0;i<s.count;i++)for(let k=0;k<3;k++)at[i*3+k]=s.p[i*4+k]/32767*s.reach
    g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('normal',new T.BufferAttribute(s.n,4,true));g.setAttribute('uv',new T.BufferAttribute(s.uv,2,true))
    g.setAttribute('skinIndex',new T.BufferAttribute(s.si,4));g.setAttribute('skinWeight',new T.BufferAttribute(s.sw,4,true));g.setAttribute('part',new T.BufferAttribute(s.part,4,true))
    g.setIndex(new T.BufferAttribute(list,1));triangles=list.length/3
    mesh=new T.SkinnedMesh(g,look.body);mesh.bind(skeleton,still);mesh.boundingSphere=reach;mesh.name='Great dragon';mesh.castShadow=mesh.receiveShadow=!small;root.add(mesh)
  }
  const path=typeof document==='undefined'?null:pathOf(small?'small':'skin')
  const picture=path?patient(()=>gone?Promise.resolve():new Promise((yes,no)=>new T.TextureLoader().load(path,t=>{if(gone){t.dispose();yes();return}t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=small?2:8;look.body.map=t;look.body.needsUpdate=true;yes()},undefined,()=>no(Error('The dragon’s picture could not load'))))):Promise.resolve()
  let ready
  if(known()){wear(known());ready=picture}else ready=Promise.all([fetchShape().then(wear),picture])
  ready.catch(e=>{if(typeof document!=='undefined')console.warn(e)})

  const a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3(),m=new T.Matrix4(),q=new T.Quaternion(),turn=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),low=new T.Vector3(),high=new T.Vector3()
  // He looks along +z of each joint, his back is +y.
  function frame(way,s,o,ds=.8){
    way(max(-1.2,s-ds),a,up);way(s+ds,b,up);z.subVectors(a,b).normalize();way(s,o.position,up)
    x.crossVectors(up,z).normalize();y.crossVectors(z,x);m.makeBasis(x,y,z);o.quaternion.setFromRotationMatrix(m)
  }
  // yaw and pitch turn the head away from the line of the neck. rest: how far the legs
  // are put down (1) or stream behind him (0). legs may be a function of its own.
  function pose(way,{t=0,yaw=0,pitch=0,roll=0,power=0,hurt=0,rest:down=0,breath=1,plant=null,shown=1}={}){
    low.set(1e9,1e9,1e9);high.set(-1e9,-1e9,-1e9)
    for(let i=0;i<=links;i++){
      const o=B['s'+i],s=i*step;frame(way,s,o);low.min(o.position);high.max(o.position)
      const swell=1+breath*.022*sin(t*.85-s*.06)*exp(-(((s-22)/18)**2));o.scale.set(swell,swell,1)
    }
    const h=B.head;frame(way,0,h);e.set(pitch+.02*sin(t*.85-.5),yaw+.03*sin(t*.31),roll+.02*sin(t*.4));turn.setFromEuler(e);h.quaternion.multiply(turn)
    // The first joints of the neck follow the head a little.
    for(let i=0;i<3;i++){q.identity().slerp(turn,.55-.18*i);B['s'+i].quaternion.multiply(q)}
    reach.center.addVectors(low,high).multiplyScalar(.5);reach.radius=low.distanceTo(high)*.5+10
    legs.forEach((_,i)=>{for(const n of ['L','R']){
      const k=n==='L'?1:-1,w=sin(t*1.1+i*1.7+k)*(1-down),l=B['leg'+i+n],r=B['shin'+i+n]
      l.rotation.set(.95-.95*down+.16*w,0,k*(.32+.10*down));r.rotation.set(.55-.55*down+.14*w,0,-k*.12*down);plant?.(i,n,k,l,r)
    }})
    for(const n of ['L','R'])for(let j=0;j<whisker.links;j++){
      const k=n==='L'?1:-1,w=B['whisker'+n+j]
      w.rotation.set(0,k*((j?.36:-.78)+.13*sin(t*1.05-j*.8+k)),k*((j?-.10:.30)+.16*sin(t*.9-j*.9+k*.7)))
    }
    look.u.tide.value.set(clamp(power),t%628.3,0,clamp(hurt));look.u.shown.value=shown
  }
  return {root,ready,bones:B,pose,reach,get triangles(){return triangles},land:look.land,dispose(){if(gone)return;gone=true;root.removeFromParent();look.dispose();skeleton.dispose();mesh?.geometry.dispose()}}
}
