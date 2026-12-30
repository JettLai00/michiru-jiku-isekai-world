// The Dragon Palace of the East Sea stands on its own rock beyond the northern rim
// of Blue Deep. This is where feet can go. The stones above it are in
// scenes/palace.js, and both use these measures. X counts from its middle line.
// A floor reaches as far as its stone is drawn. The railings are solid and keep
// everybody inside.
const {abs,hypot,max,min,sin,round,ceil,PI}=Math
export const palace={x:44,low:9,high:14,lip:.7,back:-135.9,
  bridge:{from:-47,to:-78.4,half:4,start:6.6,rise:1.9},
  round:{z:-87.5,r:9.7},gate:-98.6,link:{half:12.1,from:-92.9},
  court:{half:29.6,from:-97.2,corner:3.6},
  stairs:{half:7.47,from:-110,to:-118.3},
  upper:{half:23.6,from:-119},
  // The great hall and its porch stand one step higher.
  hall:{z:-128.4,half:16.8,front:-121.7,back:-135.1,up:.4},porch:{half:6.6,front:-120.2},
  wing:{x:20.5,half:7.2,from:-100.05,to:-112.35,up:1,lip:.45}}
export const ledge=1.7
export function bridgeAt(z){
  const {from,to,start,rise}=palace.bridge,t=min(1,max(0,(z-from)/(to-from)))
  return start+(palace.low-start)*t+rise*sin(PI*t)
}
// The front corners of the court are round.
export function inCourt(X,z,grow=0){
  const {half,from,corner:r}=palace.court,a=abs(X)-grow,b=z-grow
  if(a>half||b>from)return false
  return a<=half-r||b<=from-r||hypot(a-half+r,b-from+r)<=r
}
// The height of a floor of the palace, or null where the sea bed is all there is.
export function palaceFloor(x,z){
  const {low,high,lip,back,bridge:b,round:o,link,stairs:s,upper:u,hall,porch,wing:w}=palace
  if(z>b.from||z<back||x<12||x>76)return null
  const X=x-palace.x,a=abs(X)
  if(z>=b.to&&a<=b.half)return bridgeAt(z)
  if(z>-77)return null
  if(z<=s.from&&z>s.to&&a<=s.half)return low+(high-low)*(s.from-z)/(s.from-s.to)
  if(z<=u.from+lip&&a<=u.half+lip){
    const out=min(max(a-hall.half,z-hall.front,hall.back-z),max(a-porch.half,z-porch.front,hall.back-z))
    return high+hall.up*min(1,max(0,1-out/.5))
  }
  if(inCourt(X,z,lip)){
    if(z<=w.from+w.lip&&z>=w.to-w.lip&&abs(a-w.x)<=w.half+w.lip)return low+w.up
    // Shallow steps lead up to each side hall.
    const run=a-(w.x-w.half-2)
    if(abs(z-(w.from+w.to)/2)<=2.8&&run>0&&a<w.x)return low+w.up*run/(2-w.lip)
    return low
  }
  if(hypot(X,z-o.z)<=o.r+lip||a<=link.half&&z<=link.from)return low
  // The living rock shows as a ledge around the walls. Only a flier gets there.
  if(inCourt(X,z,ledge)||hypot(X,z-o.z)<=o.r+ledge)return low-1.5
  return null
}
// True on the stone itself, false on the ledge and everywhere else.
export function onPalace(x,z){
  const y=palaceFloor(x,z)
  return y!==null&&(y>=palace.low||z>=palace.bridge.to&&abs(x-palace.x)<=palace.bridge.half)
}
// How far a plant of the reef is from the bridge and its foot, in metres.
export const palaceRoom=(x,z)=>max(abs(x-palace.x)-palace.bridge.half-.5,palace.bridge.to-z,z-palace.bridge.from-4)

// The way from anywhere on the stone to the sand at the foot of the bridge, as
// points half a metre apart. No road runs here, so it is searched for when asked.
export const mainland={x:palace.x,z:-41}
export function palaceWay(start,ground,obstacles){
  const step=.5,west=palace.x-32,north=-136,n=129,m=192,free=new Uint8Array(n*m).fill(1),y=new Float32Array(n*m)
  const at=k=>({x:west+k%n*step,z:north+(k/n|0)*step})
  for(let k=0;k<n*m;k++){const p=at(k);y[k]=ground(p.x,p.z);if(y[k]<=.18)free[k]=0}
  for(const o of obstacles){
    // Closed where she cannot stand, and dear close by, so that she keeps to the middle.
    const r=o.r+.08,near=o.r+.6,i=(o.x-west)/step,j=(o.z-north)/step,q=ceil(near/step)
    for(let v=max(0,round(j)-q);v<=min(m-1,round(j)+q);v++)for(let u=max(0,round(i)-q);u<=min(n-1,round(i)+q);u++){
      const k=v*n+u,d=hypot(u-i,v-j)*step
      if(free[k]&&d<near&&y[k]<o.top)free[k]=d<r?0:4
    }
  }
  const next=new Int32Array(n*m).fill(-1),nearest=(p,reached)=>{
    let best=-1,d=1.6
    for(let k=0;k<n*m;k++)if(free[k]&&(!reached||next[k]>=0)){const q=at(k),e=hypot(q.x-p.x,q.z-p.z);if(e<d&&abs(y[k]-ground(p.x,p.z))<.8){best=k;d=e}}
    return best
  }
  const to=nearest(mainland)
  if(to<0)return null
  // Search from the far end, so that the links lead her forward. The lists hold the
  // cells by what it costs to reach them, in whole numbers.
  const cost=new Int32Array(n*m).fill(1e9),lists=[[to]];next[to]=to;cost[to]=0
  const open=(a,b,l)=>free[b]&&abs(y[a]-y[b])<=1.2*l*step
  for(let c=0;c<lists.length;c++)for(const k of lists[c]||[]){
    if(cost[k]<c)continue
    const i=k%n,j=k/n|0
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const e=i+u,g=j+v,w=g*n+e
      if(e<0||g<0||e>=n||g>=m||!open(k,w,hypot(u,v)))continue
      if(u&&v&&!(open(k,j*n+e,1)&&open(k,g*n+i,1)))continue
      const all=c+(u&&v?7:5)*free[w]
      if(all<cost[w]){cost[w]=all;next[w]=k;(lists[all]??=[]).push(w)}
    }
  }
  const from=nearest(start,true)
  if(from<0)return null
  const way=[]
  for(let k=from;;k=next[k]){way.push(at(k));if(k===to)return way}
}
