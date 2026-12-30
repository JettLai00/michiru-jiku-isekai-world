// Peaceful animals. They never fade and never fight.
import {creature} from './rig.js'
import {ribbonfox} from './fox.js'
import {lanternhare} from './hare.js'

const kinds={ribbonfox,lanternhare}
export function friends(kind,options){
  if(!kinds[kind])throw Error('No friend called '+kind)
  return creature(kinds[kind],options)
}
