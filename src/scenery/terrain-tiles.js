import * as T from 'three'
import {res} from '../route.js'

const span=8
// The right triangles of one 8 by 8 block, halved along the long side down to
// a single grid step. Each row holds a, b (long side), c and their midpoint.
const levels=[[[0,0,span,span,span,0],[span,span,0,0,0,span]]]
while(levels.at(-1).length<128){
  const next=[]
  for(const [ax,ay,bx,by,cx,cy] of levels.at(-1)){
    const mx=(ax+bx)/2,my=(ay+by)/2
    next.push([cx,cy,ax,ay,mx,my],[bx,by,cx,cy,mx,my])
  }
  levels.push(next)
}

// Spend triangles only where the land bends. A coarser triangle is used while
// its edge stays within a few millimetres to centimetres of the walking height
// field, so nothing changes with distance and no seam can open: neighbours
// share the same error at every common edge, and every vertex is an original.
function tolerances(n,{position,normal,verge},slack,rim){
  const p=position.array,q=normal.array,w=n+1,error=new Float32Array(w*w)
  const phone=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches
  const fine=(phone?.024:.014)*slack,bend=(phone?.05:.034)*Math.sqrt(slack)
  function miss(a,b,m){
    const y=Math.abs((p[a*3+1]+p[b*3+1])/2-p[m*3+1])
    const tilt=Math.hypot(q[a*3]+q[b*3]-2*q[m*3],q[a*3+2]+q[b*3+2]-2*q[m*3+2])/2
    if(!verge)return Math.max(y/fine,tilt/bend)
    // Hold the painted margin of the trail and the waterline. Open pasture
    // may drift a little further from the field than the ground underfoot.
    const v=verge.array,near=Math.min(v[a],v[b],v[m]),open=Math.min(1,Math.max(0,(near-2)/9))
    const line=near<2.4?Math.abs((v[a]+v[b])/2-v[m])/.11:0
    return Math.max(y/(fine*(1+2*open)),tilt/(bend*(1+open)),line)
  }
  for(let k=levels.length-2;k>=0;k--)for(const [ax,ay,bx,by,cx,cy] of levels[k]){
    const mx=(ax+bx)/2,my=(ay+by)/2,inner=k<levels.length-2
    const A=ay*w+ax,B=by*w+bx,M=my*w+mx,L=(ay+cy)/2*w+(ax+cx)/2,R=(by+cy)/2*w+(bx+cx)/2
    for(let j=0;j<n;j+=span)for(let i=0;i<n;i+=span){
      const o=j*w+i,m=o+M
      let e=Math.max(error[m],miss(o+A,o+B,m))
      if(rim&&(i+mx===0||j+my===0||i+mx===n||j+my===n))e=9
      if(inner)e=Math.max(e,error[o+L],error[o+R])
      error[m]=e
    }
  }
  return error
}

export function terrainTiles(scene,geometry,mat,name,{grid=res,slack=1,split=4,rim=!geometry.attributes.verge}={}){
  // Cull the terrain in blocks, sharing the same normal and position buffers
  // across every edge. No vertex can diverge from the walking height field.
  const n=grid,w=n+1,point=new T.Vector3(),p=geometry.attributes.position
  const error=tolerances(n,geometry.attributes,slack,rim)
  const cut=i=>Math.round(i*n/span/split)*span
  const Index=p.count>65535?Uint32Array:Uint16Array
  for(let row=0;row<split;row++)for(let col=0;col<split;col++){
    const elements=[],tile=new T.BufferGeometry(),bounds=new T.Box3()
    function emit(ax,ay,bx,by,cx,cy){
      const mx=(ax+bx)/2,my=(ay+by)/2
      if(Number.isInteger(mx)&&Number.isInteger(my)&&error[my*w+mx]>1){
        emit(cx,cy,ax,ay,mx,my);emit(bx,by,cx,cy,mx,my)
      }else{
        elements.push(ay*w+ax,by*w+bx,cy*w+cx)
      }
    }
    for(let j=cut(row);j<cut(row+1);j+=span)for(let i=cut(col);i<cut(col+1);i+=span){
      for(const [ax,ay,bx,by,cx,cy] of levels[0])emit(i+ax,j+ay,i+bx,j+by,i+cx,j+cy)
    }
    for(const k of elements)bounds.expandByPoint(point.fromBufferAttribute(p,k))
    for(const [key,attribute] of Object.entries(geometry.attributes))tile.setAttribute(key,attribute)
    tile.boundingSphere=bounds.getBoundingSphere(new T.Sphere())
    tile.setIndex(new T.BufferAttribute(new Index(elements),1))
    const mesh=new T.Mesh(tile,mat)
    mesh.name=name;mesh.receiveShadow=true;scene.add(mesh)
  }
}
