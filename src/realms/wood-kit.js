import * as T from 'three'
const {cos,sin,PI}=Math
export const tau=2*PI,v=(...a)=>new T.Vector3(...a),polar=(a,r,y=0)=>v(sin(a)*r,y,cos(a)*r)
export const mix=(a,b,u)=>new T.Color(a).lerp(new T.Color(b),T.MathUtils.clamp(u,0,1))
export function dice(seed){
  return (a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function place(scene,name,g,m){
  const o=new T.Mesh(g,m)
  o.name=name
  scene.add(o)
  return o
}
const up=v(0,1,0)
export function batch(){
  const xyz=[],rgb=[],ix=[]
  function put(p,c){
    const a=c.isColor?c:new T.Color(c)
    xyz.push(p.x,p.y,p.z);rgb.push(a.r,a.g,a.b)
    return xyz.length/3-1
  }
  function quad(a,b,c,d){ix.push(a,b,c,a,c,d)}
  function face(c,...pts){
    const k=put(pts[0],c)
    for(let j=1;j<pts.length;j++){
      put(pts[j],c)
      if(j>1)ix.push(k,k+j-1,k+j)
    }
  }
  function box(c,p,w,h,d,a=0){
    const q=typeof a==='number'?new T.Quaternion().setFromAxisAngle(up,a):a
    const pts=[]
    for(let i=0;i<8;i++)pts.push(v(i&1?w/2:-w/2,i&2?h/2:-h/2,i&4?d/2:-d/2).applyQuaternion(q).add(p))
    for(const ids of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]])face(c,...ids.map(i=>pts[i]))
  }
  function sweep(c,pts,w,n=6,groove=0){
    let axis=v(1,.167,.15)
    for(let i=0;i<pts.length;i++){
      const p=pts[i],f=i/(pts.length-1),r=Array.isArray(w)?w[i]:w
      const d=(pts[i+1]||p).clone().sub(pts[i-1]||p).normalize()
      const z=axis.clone().cross(d).normalize()
      axis=d.clone().cross(z)
      for(let j=0;j<n;j++){
        const a=j*tau/n,g=1+groove*(cos(5*a-f*3.1)+.4*sin(9*a+f*4.6))
        const at=p.clone().addScaledVector(axis,cos(a)*r*g).addScaledVector(z,sin(a)*r*g)
        const k=put(at,typeof c==='function'?c(f,a):c),nx=j===n-1?k-n+1:k+1
        if(i)quad(k-n,k,nx,nx-n)
      }
    }
  }
  function post(c,p,h,r,t=r,n=10){
    const k=xyz.length/3
    sweep(c,[p,p.clone().add(v(0,h,0))],[r,t],n)
    for(let i=2;i<n;i++)ix.push(k,k+i-1,k+i,k+n,k+n+i,k+n+i-1)
  }
  function orb(c,p,r,h=r,n=7,m=5){
    for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
      const a=tau*i/n,b=PI*(j/m-.5)
      const k=put(polar(a,r*cos(b),h*sin(b)).add(p),typeof c==='function'?c(j/m,a):c)
      const nx=k+1-(i===n-1?n:0)
      if(j)quad(k-n,k,nx,nx-n)
    }
  }
  function ring(c,p,r,thick,vertical=false,n=28){
    sweep(c,Array.from({length:n+1},(_,i)=>p.clone().add(vertical?v(cos(tau*i/n)*r,sin(tau*i/n)*r,0):polar(tau*i/n,r))),thick,5)
  }
  function geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.setIndex(ix);g.computeVertexNormals()
    return g
  }
  return {box,face,sweep,post,orb,ring,geometry}
}
