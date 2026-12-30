import {gates,tracks,width,depth} from './network.js'

const {sin,cos,min,max,sqrt,floor,abs}=Math
export const spacing=2,cols=width/spacing+1,rows=depth/spacing+1
function ease(a,b,v){
  const t=max(0,min(1,(v-a)/(b-a)))
  return t*t*(3-2*t)
}
// The same height grid feeds geometry, ground contact, map and prop placement.
// The roads have a gentle grade even where they become causeways over water.
export function landscape(){
  const n=cols*rows,height=new Float32Array(n),road=new Float32Array(n).fill(32)
  const biome=new Uint8Array(n),other=new Uint8Array(n),blend=new Float32Array(n)
  for(const {points} of tracks)for(const {x,z} of points){
    const u=(x+width/2)/spacing,v=(z+depth/2)/spacing
    for(let j=max(0,floor(v)-15);j<=min(rows-1,v+16);j++)
      for(let i=max(0,floor(u)-15);i<=min(cols-1,u+16);i++){
        const k=j*cols+i
        road[k]=min(road[k],spacing*sqrt((i-u)**2+(j-v)**2))
      }
  }
  for(let j=0,k=0;j<rows;j++)for(let i=0;i<cols;i++,k++){
    const x=i*spacing-width/2,z=j*spacing-depth/2
    const fold=sin(x*.06+z*.018)+cos(z*.086-x*.032)+.46*sin(x*.186+z*.085)
    let best=Infinity,second=Infinity,shelf=-Infinity
    for(const g of gates){
      const d=sqrt((x-g.x)**2+(z-g.z)**2)
      shelf=max(shelf,g.r-d)
      if(d<best){second=best;other[k]=biome[k];best=d;biome[k]=g.id}
      else if(d<second){second=d;other[k]=g.id}
    }
    blend[k]=.5*ease(56,0,second-best)
    const coast=ease(3,32,min(width/2-abs(x),depth/2-abs(z)))
    const d=road[k],land=ease(-13,19,shelf+6*fold)*coast
    const grade=5+.95*sin(x*.047+z*.035)+1.45*cos(z*.051)+.6*sin(.089*x-.02*z)
    const hills=1+4.5*fold+2*sin(z*.21)+6*cos(.04*x+.057*z)
    const wild=-2+land*(grade+2+max(-3,hills)*ease(8,32,d))
    height[k]=grade+(wild-grade)*ease(4.6,20,d)
  }
  function ground(x,z){
    if(abs(x)>=width/2||abs(z)>=depth/2)return -2
    const u=(x+width/2)/spacing,v=(z+depth/2)/spacing,i=floor(u),j=floor(v)
    const k=j*cols+i,a=u-i,b=v-j
    return height[k+1]*a+height[k+cols]*b+(a+b<1?height[k]*(1-a-b):
      (height[k+cols+1]-height[k+1]-height[k+cols])*(a+b-1))
  }
  const cell=(x,z)=>Math.round((x+width/2)/spacing)+cols*Math.round((z+depth/2)/spacing)
  return {height,road,biome,other,blend,ground,cell,width,depth}
}
