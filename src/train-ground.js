// The luggage train of the Cobalt Line, as a room of its own (scenes/train.js). The train
// stands still in the middle and the sea races past it, so that she can run, jump and fight
// on its roofs as on any other ground. She runs from the last wagon (+z) to the engine (-z).
const {abs,min,max}=Math
export const RAIL=18,ROOF=22.85,LOW=21.4,WIDE=20.7
// kind, rear and front end, height, half width, middle. bitten: something ate a piece of it.
const row=[]
let z=84
const add=(kind,length,y,half,gap,more)=>{row.push({kind,rear:z,front:z-length,y,half,x:0,...more});z-=length+gap}
add('coach',12.6,ROOF,1.55,1.5)
add('coach',12.6,ROOF,1.55,1.7)
add('open',13,LOW,1.95,1.7)
add('van',14,ROOF,1.65,2.1)
add('coach',5.4,ROOF,1.55,3.7,{bitten:'front'})
add('coach',5.2,ROOF,1.55,1.7,{bitten:'rear'})
add('open',15,LOW,1.95,1.8)
add('coach',12.6,ROOF,1.55,4.9,{next:'frame'})
add('van',14,ROOF,1.65,2)
// The wide wagon runs on both tracks.
add('wide',30,WIDE,3.95,1.6,{x:-1.99})
export const cars=row,arena=row[row.length-1],tail=z
export const begin={x:0,z:80,yaw:0,pitch:-.1}
export const carAt=(x,z,m=0)=>cars.findIndex(c=>z<=c.rear+m&&z>=c.front-m&&abs(x-c.x)<=c.half+m)
// The roofs are round: the same arc as roof() in scenery/sealine.js draws, with the walk of boards
// on top of it in the middle. She can stand up to 20 cm before its edge.
const arc=(x,half)=>.517*(1-Math.cos(Math.asin(min(1,x/half)*Math.sin(1.06))))/(1-Math.cos(1.06)),EAVES=.2
// Between the wagons there is only the track, far below.
export const DOWN=RAIL-.35
export function trainFloor(x,z){
  for(const c of cars)if(z<=c.rear&&z>=c.front){const u=abs(x-c.x);return u>c.half?DOWN:c.kind==='coach'||c.kind==='van'?c.y-arc(u,c.half+EAVES)-.05*max(0,min(1,(u-.8)/.15)):c.y}
  return DOWN
}
// The nearest place on a wagon, m metres from its ends, and never outside a narrow roof.
export function onto(i,x,z,m=.5){
  const c=cars[max(0,min(cars.length-1,i))],side=min(m,c.half*.6),end=min(m,(c.rear-c.front)/2)
  return {x:max(c.x-c.half+side,min(c.x+c.half-side,x)),z:max(c.front+end,min(c.rear-end,z))}
}
