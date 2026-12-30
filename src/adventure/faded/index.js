// The Faded: things that lost their colour when a star thread was untied. They
// are cross, never evil. Each comes back to colour from its feet up.
import {creature} from './rig.js'
import {dab} from './dab.js'
import {moth} from './moth.js'
import {cairn} from './cairn.js'
import {stag} from './stag.js'
import {windback} from './windback.js'
import {bramble} from './bramble.js'
import {inktoad} from './inktoad.js'
import {sketchwolf} from './sketchwolf.js'
import {chalkmole} from './chalkmole.js'
import {kitecrow} from './kitecrow.js'
import {oldvarnish} from './oldvarnish.js'
import {simple} from './simple/index.js'

export const kinds={dab,moth,cairn,stag,bramble,inktoad,sketchwolf,chalkmole,kitecrow,oldvarnish,...simple}
export const all=[...Object.keys(kinds),'windback']
export function faded(kind,options={}){
  if(kind==='windback')return windback(options)
  if(!kinds[kind])throw Error('No Faded called '+kind)
  return creature(kinds[kind],options)
}
