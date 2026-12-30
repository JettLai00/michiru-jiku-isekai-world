import * as T from 'three'
import {createGoblin,FACE} from '../shared/creature-goblin.js'
import {figureInk} from '../people/figure/shade.js'
import {faces} from './trader-face.js'

// One buffer for each joint that moves: the head, the potion arm, both boots,
// the belt and scarf, the trousers, and last the coat, which has its own colour.
const KIND={skin:2,hair:3}
function fairgoer(steps){
  const {root}=createGoblin(steps),parts=[],used=new Set(),blue=new T.Color(0x176777),sum=c=>c.r+c.g+c.b
  root.updateMatrixWorld(true)
  const kindOf=m=>m.material===skin?KIND.skin:m.material===hair?KIND.hair:0
  let skin,hair,coat
  root.traverse(m=>{if(m.name==='Face')skin=m.material;if(m.isMesh&&m.material.map?.name==='Locks')hair=m.material})
  root.traverse(m=>{if(m.isMesh&&m.material.name==='coat')coat=m.material})
  function gather(joint,want){
    const inv=joint.matrixWorld.clone().invert(),pos=[],nor=[],col=[],uv=[],kind=[],idx=[],v=new T.Vector3(),c=new T.Color()
    joint.traverse(m=>{
      if(!m.isMesh||m.isInstancedMesh||used.has(m)||!want(m))return
      used.add(m)
      const mat=inv.clone().multiply(m.matrixWorld),turn=new T.Matrix3().getNormalMatrix(mat),first=pos.length/3,{position:p,normal:n,color}=m.geometry.attributes,what=kindOf(m),face=m.name==='Face'
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i)
        // The front half of the head wears the painting, the back its plain rim on
        // the same side. All else is the white corner, coloured by its own dye.
        if(face&&v.z>.02)uv.push((.5+v.x/FACE.wide)/2,.5+(v.y-FACE.middle)/FACE.wide)
        else if(face)uv.push((.5+(v.x<0?-.34:.34))/2,v.y<0?.06:.94)
        else uv.push(.03,.06)
        pos.push(...v.applyMatrix4(mat).toArray());nor.push(...v.fromBufferAttribute(n,i).applyMatrix3(turn).normalize().toArray())
        c.fromBufferAttribute(color,i).multiply(m.material.color)
        if(m.material===coat)c.setScalar(Math.min(1.25,sum(c)/sum(blue)))
        col.push(c.r,c.g,c.b);kind.push(what)
      }
      for(const i of m.geometry.index.array)idx.push(first+i)
      m.geometry.dispose()
    })
    const g=new T.BufferGeometry(),put=(name,a,n)=>g.setAttribute(name,new T.Float32BufferAttribute(a,n))
    put('position',pos,3);put('normal',nor,3);put('color',col,3);put('uv',uv,2);put('kind',kind,1);g.setIndex(idx)
    parts.push({at:joint.position.clone(),g})
  }
  const named=name=>{const all=[];root.traverse(m=>{if(m.name===name)all.push(m)});return all}
  const [torso]=named('Torso'),any=()=>true
  for(const joint of [...named('Head'),...named('Flourish'),...named('Boot')])gather(joint,any)
  gather(torso,m=>m.material!==coat);gather(root,m=>m.material!==coat);gather(torso,any)
  return parts
}
const names=['head','hand','left boot','right boot','belt','trousers','coat'],coats=[0x2f8f96,0x7f63b8,0x4f9a5b,0xb8485f,0x3f6fb0]

// Eleven traders share one body. Each joint is a single instanced draw, with a
// simpler costume for anyone more than a few steps away.
export function villagers(scene,ground,{style={value:.76},small=false}={}){
  const {cos,sin,PI}=Math,walkers=[],near=small?7:11,look=figureInk(style),map=new T.Texture()
  // White until the painting is there: the clothes hang on the same picture.
  const blank=new T.DataTexture(new Uint8Array(4).fill(255),1,1);blank.colorSpace=map.colorSpace=T.SRGBColorSpace;blank.needsUpdate=true
  const picture=new Image();picture.onload=()=>{map.image=picture;map.anisotropy=small?2:4;map.needsUpdate=true;mat.map=map;blank.dispose()};picture.src=faces
  const mat=look.paint(blank);mat.vertexColors=true;mat.side=T.DoubleSide;mat.userData.own=true;look.land(10,1)
  const levels=[small?.24:.36,small?.09:.11].map((steps,l)=>fairgoer(steps).map(({at,g},i)=>{
    const o=new T.InstancedMesh(g,mat,11)
    o.name=(l?'Far':'Near')+' trader • '+names[i]
    o.frustumCulled=false;o.receiveShadow=true
    if(i===6)o.setColorAt(0,new T.Color(1,1,1))
    scene.add(o)
    // A drawn line round whoever stands close, as round everybody else.
    let line=null
    if(!l&&!small){line=new T.InstancedMesh(g,look.ink,11);line.instanceMatrix=o.instanceMatrix;line.name=o.name+' line';line.frustumCulled=false;line.renderOrder=1;scene.add(line)}
    return {at,o,line}
  }))
  const blobs=new T.InstancedMesh(new T.CircleGeometry(.41,14).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x341526,transparent:true,opacity:.28,depthWrite:false}),11)
  blobs.name='Trader shadows';blobs.frustumCulled=false;scene.add(blobs)
  const body=new T.Object3D(),chest=new T.Object3D(),part=new T.Object3D(),M=new T.Matrix4(),torso=new T.Matrix4()
  const eye=new T.Vector3(),view=new T.Vector3()
  for(const o of [body,chest,part])o.matrixAutoUpdate=false
  function actor(x,z,a,size,route,lift=0){
    const color=new T.Color(coats[walkers.length%5]),phase=walkers.length*2.713
    walkers.push((t,hero,camera,count)=>{
      t+=phase
      if(route){
        const u=t/(route*1.12),dx=route*sin(u),dz=route*cos(u)
        a=u+PI/2;body.position.set(x+dx,ground(x+dx,z+dz),z+dz)
      }else body.position.set(x,ground(x,z)+lift,z)
      const dx=hero.x-body.position.x,dz=hero.z-body.position.z,d=Math.hypot(dx,dz)
      if(d<=.62)return
      // Leave out anyone behind the lens.
      eye.copy(body.position).sub(camera.position);const away=eye.length()
      if(away>3&&eye.dot(view)<away*.2)return
      const wave=d<4?1:Math.pow(Math.max(0,sin(.94*t)),6),step=route?sin(t*6.2):0
      body.rotation.y=a;body.scale.setScalar(size);body.updateMatrix()
      const level=away>near?1:0,parts=levels[level],n=count[level]++
      const write=(i,parent)=>{part.updateMatrix();parts[i].o.setMatrixAt(n,M.multiplyMatrices(parent,part.matrix))}
      const pose=i=>{part.position.copy(parts[i].at);part.rotation.set(0,0,0)}
      for(const [i,s] of boots){
        pose(i);part.position.z=s*(step*.29+.074);part.position.y=Math.max(0,s*cos(6.2*t))*(route?.176:0);write(i,body.matrix)
      }
      pose(5);write(5,body.matrix)
      chest.position.copy(parts[4].at);chest.position.y=.027*sin(t*2.6)+.084*step*step
      chest.rotation.z=.026*cos(t*2)+.055*step;chest.updateMatrix()
      torso.multiplyMatrices(body.matrix,chest.matrix)
      parts[4].o.setMatrixAt(n,torso);parts[6].o.setMatrixAt(n,torso);parts[6].o.setColorAt(n,color)
      pose(1);part.rotation.x=-wave*(.95+.18*sin(t*6))+.23*step;write(1,torso)
      pose(0);part.rotation.y=.25*sin(1.4*t)+(d<4?.6*sin(Math.atan2(dx,dz)-a):0);part.rotation.x=.058*sin(2.5*t)-.17*wave;write(0,torso)
      blobs.setMatrixAt(count[2]++,M.makeTranslation(body.position.x,body.position.y+.028,body.position.z))
    })
  }
  const boots=[[2,-1],[3,1]],count=[0,0,0]
  for(const s of [-1,1]){
    actor(26.07*s,26+s*.93,-s*PI/2-.153,.613,0,.371)
    actor(3.8*s,36,-s*PI/2,.42)
    actor(13*s,21,0,.46,3.35)
    actor(24.63*s,-7,-s*1.72,.53)
    actor(15.55*s,10-s*.93,s*PI/2-.146,.554,0,.371)
  }
  actor(0,20,0,.4,3.69)
  return (time,hero,camera)=>{
    count.fill(0);camera.getWorldDirection(view)
    for(const move of walkers)move(time,hero,camera,count)
    // Everybody blinks at once. Nobody has ever looked at two of them for that.
    const wink=time%4.3;map.offset.x=wink<.13||wink>2.1&&wink<2.2?.5:0
    levels.forEach((parts,l)=>{for(const {o,line} of parts){
      o.count=count[l];o.visible=o.count>0;if(line){line.count=o.count;line.visible=o.visible}
      o.instanceMatrix.needsUpdate=true
      if(o.instanceColor)o.instanceColor.needsUpdate=true
    }})
    blobs.count=count[2];blobs.instanceMatrix.needsUpdate=true
  }
}
