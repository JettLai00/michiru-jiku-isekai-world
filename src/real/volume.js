import * as T from 'three'
import {random} from '../route.js'

// One tiling 3D noise block feeds the fire, its smoke and the cloud sea.
// Red holds soft billows, green rounded cells, blue fine erosion.
let block
export function volumeNoise(){
  if(block)return block
  const N=64,data=new Uint8Array(N*N*N*4),r=random(40961)
  const {floor,sqrt,min,max}=Math
  function lattice(n){return Float32Array.from({length:n*n*n},()=>r())}
  const grids=[8,16,32].map(n=>[n,lattice(n)])
  const ease=t=>t*t*(3-2*t)
  function value([n,g],x,y,z){
    x*=n;y*=n;z*=n
    const i=floor(x),j=floor(y),k=floor(z),u=ease(x-i),v=ease(y-j),w=ease(z-k)
    const at=(a,b,c)=>g[(a%n)+n*((b%n)+n*(c%n))]
    const row=(b,c)=>at(i,b,c)*(1-u)+at(i+1,b,c)*u
    const face=c=>row(j,c)*(1-v)+row(j+1,c)*v
    return face(k)*(1-w)+face(k+1)*w
  }
  const cells=[5,11,22].map(n=>[n,Array.from({length:n*n*n},()=>[r(),r(),r()])])
  function cell([n,g],x,y,z){
    x*=n;y*=n;z*=n
    const i=floor(x),j=floor(y),k=floor(z)
    let best=9
    for(let c=-1;c<2;c++)for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
      const p=g[(i+a+n)%n+n*((j+b+n)%n+n*((k+c+n)%n))]
      const X=i+a+p[0]-x,Y=j+b+p[1]-y,Z=k+c+p[2]-z,d=X*X+Y*Y+Z*Z
      if(d<best)best=d
    }
    return max(0,1-sqrt(best))
  }
  for(let k=0;k<N;k++)for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const x=i/N,y=j/N,z=k/N,q=4*(i+N*(j+N*k))
    const soft=value(grids[0],x,y,z)*.55+value(grids[1],x,y,z)*.29+value(grids[2],x,y,z)*.16
    const a=cell(cells[0],x,y,z),b=cell(cells[1],x,y,z),c=cell(cells[2],x,y,z)
    data[q]=255*min(1,soft)
    data[q+1]=255*(a*.62+b*.27+c*.11)
    data[q+2]=255*(b*.55+c*.45)
    data[q+3]=255*value(grids[2],x,y,z)
  }
  block=new T.Data3DTexture(data,N,N,N)
  block.format=T.RGBAFormat
  block.minFilter=block.magFilter=T.LinearFilter
  block.wrapS=block.wrapT=block.wrapR=T.RepeatWrapping
  block.needsUpdate=true
  // The block is shared by every visit, so a region's cleanup must not free it.
  block.dispose=()=>{}
  return block
}
export const dither='float grainAt(vec2 p){return fract(52.982919*fract(dot(p,vec2(.06711056,.00583715))));}\n'
