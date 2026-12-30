// The roofs of the luggage train: on foot the edge holds her, a jump leads over every gap,
// and she never flies there (train-ground.js, cast/stride.js).
import assert from 'node:assert/strict'
import {setRegion,ground,cellar} from '../route.js'
import {cars,arena,begin,carAt,onto,DOWN} from '../train-ground.js'
import {stepBody,vertical,leap,land} from '../cast/stride.js'
setRegion(5);cellar('train')
const dt=1/60,her=(x,z)=>{const h={x,z,leaps:true};land(h);return h}
assert.equal(carAt(begin.x,begin.z),0)
for(const [i,c] of cars.entries()){assert(c.rear>c.front&&(!i||cars[i-1].front>c.rear),'wagon '+i);for(const m of [0,.5,3.4,9])for(const x of [-99,0,99]){const p=onto(i,x,c.front,m);assert.equal(carAt(p.x,p.z,m?-.3:0),i,'wagon '+i+', '+m+' m from its edge')}}
// Straight ahead at a run, with a jump at the edge and a second one in the air.
function run(i,pace,twice,jump=true){
  const c=cars[i],n=cars[i+1],h=her(n.x&&c.x!==n.x?0:c.x,c.front+3);let hopped=false
  for(let t=0;t<4;t+=dt){
    stepBody(h,0,-pace*dt,ground,[],.18)
    if(jump&&!h.air&&carAt(h.x,h.z)===i&&h.z-c.front<.35)leap(h)
    if(twice&&h.air&&!hopped&&h.vy<0){hopped=true;leap(h);leap(h);assert(!h.flying,'she flies')}
    vertical(h,dt,ground,[],false,false,40)
    if(!h.air&&carAt(h.x,h.z)===i+1)return true
    if(ground(h.x,h.z)===DOWN&&h.alt<c.y-DOWN-3)return false
  }
  return false
}
for(let i=0;i<cars.length-1;i++){
  assert(!run(i,6.6,false,false),'she walks over the edge of wagon '+i)
  assert(run(i,4.2,true),'no way from wagon '+i+' with two jumps')
}
// A side edge holds her too, and off the train everything is as it was.
{const h=her(0,80);for(let k=0;k<200;k++)stepBody(h,.07,0,ground,[],.18);assert(carAt(h.x,h.z)===0&&h.x>1.4)}
{const h={x:0,z:80};land(h);leap(h);leap(h);assert(h.flying,'she cannot fly elsewhere')}
cellar(false)
console.log('The train: '+cars.length+' wagons, every gap can be jumped, no edge lets her fall on foot; the last one is '+(arena.rear-arena.front)+' m long.')
