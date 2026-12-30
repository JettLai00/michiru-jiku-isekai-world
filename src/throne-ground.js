// The throne hall behind the great doors of the Dragon Palace. It is a room of its
// own, like the vault: more hall than the roofs outside could hold. The door is at
// +z, the shell throne at -z. scenes/throne.js builds the stones around it.
const {abs,max,min,hypot}=Math
export const throne={floor:9,half:14,door:21.6,back:-24,aisle:8,pillars:[16,8,0,-8,-16],
  dais:{half:6.4,from:-12.5,up:1.2,stairs:3.2,foot:-10.6},shell:{z:-18},pearl:{y:19.3,z:-6.6,r:1.25},
  enter:{x:0,z:14.6,pitch:.05,yaw:0}}
export function throneFloor(x,z){
  const {floor,half,door,back,dais:d}=throne,a=abs(x)
  if(a>half||z>door||z<back)return -3
  if(z<=d.from&&a<=d.half)return floor+d.up
  if(z<=d.foot&&a<=d.stairs)return floor+d.up*(d.foot-z)/(d.foot-d.from)
  return floor
}
// Wide open water in the nave. Under the beams of the aisles a rider keeps low.
export function throneCeiling(x,z){
  const nave=min(1,max(0,(8.2-abs(x))/2.4)),deep=throneFloor(x,z)-throne.floor
  return 3.4+3.6*nave-max(0,deep)
}
// How high a lens may hang: just under the beams, everywhere. Following the raised
// panel would make the camera jump each time its line grazes the edge of it.
export const throneRoof=()=>19.7
export const nearPearl=(h,reach=5.4)=>hypot(h.x,h.z-throne.shell.z)<reach&&h.z>throne.shell.z
