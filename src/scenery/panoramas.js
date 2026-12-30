import {region} from '../route.js'
import {buildGiants} from './giants.js'
import {buildStarwatch} from './starwatch.js'
export function buildPanoramas(world){
  const animate=region===6?buildGiants(world):buildStarwatch(world)
  return (time,camera,ride)=>{
    animate?.(time,camera,ride)
    if(!ride||ride.deck)return
    const t=time-ride.since
    if(region===6){
      camera.position.set(-16+102*Math.sin(.083*t-.64),84+15*Math.sin(.084*t),64)
      camera.lookAt(-32,102,-229)
      camera.rotation.y-=ride.turn;camera.rotation.x-=.71*(ride.lift-.52)
    }else{
      camera.position.set(1.88,61.95,65.3)
      camera.rotation.set(.52+.17*Math.sin(.091*t)-ride.lift+.52,-ride.turn+.088*Math.sin(t*.045),0,'YXZ')
    }
  }
}
