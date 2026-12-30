import * as aster from './aster.js'
import * as sunreach from './sunreach.js'
import * as veil from './veil.js'
import * as skysea from './skysea.js'
import * as deep from './deep.js'
import * as rail from './rail.js'
import * as vale from './vale.js'
import * as stars from './stars.js'
import * as castle from './castle.js'
import * as nest from './nest.js'
import * as village from './village.js'
import * as frost from './frost.js'
import * as spring from './spring.js'
import * as wood from './wood.js'
import * as road from './road.js'

// Region order. The High Road is kept apart because it has no region index.
export const scenes=[aster,sunreach,veil,skysea,deep,rail,vale,stars,castle,nest,village,frost,spring,wood]
export {road}
export const sceneOf=(region,overland)=>overland?road:scenes[region]
