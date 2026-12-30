import assert from 'node:assert/strict'
import * as T from 'three'
import '../realms/install.js'
import {regions} from '../regions.js'
import {locations,ground,trail,setRegion} from '../route.js'
import {sceneDetails} from '../world.js'
import {palettes,pigments} from './toon.js'

assert.equal(palettes.length,regions.length)
const finite=array=>array.every(Number.isFinite)
let batches=0,checks=0
for(const [index,region] of regions.entries()){
  setRegion(index)
  for(const mobile of [false,true]){
    const scene=new T.Scene(),clock={value:0},style={value:.76}
    const camera=new T.PerspectiveCamera()
    const tag=region.name+(mobile?' (mobile)':' (desktop)')
    let quality='auto'
    const party={style,quality:()=>quality}
    const world={scene,clock,ground,trail,mobile,party,block(x,z,r){
      assert(trail(x,z)>r+.28,tag+' obstructed trail at '+x+', '+z)
      for(const {x:u,z:v} of locations)assert(Math.hypot(x-u,z-v)>r+.28,tag+' obstructed landing')
    }}
    const color=pigments(index,style)
    assert.equal(color.toonPower,style)
    assert(finite([...color.shadowDye.value,...color.rimDye.value,color.diffusion.value,color.contrastGain.value]))
    const animate=sceneDetails(world,index)
    assert(scene.children.length,tag+' empty detail layer')
    for(const [i,{x,z}] of locations.entries()){
      clock.value=i*3.15
      camera.position.set(x,ground(x,z)+1.7,z)
      animate(clock.value,camera,{x,z})
      scene.updateMatrixWorld()
      scene.traverse(o=>{
        assert(finite(o.matrixWorld.elements),tag+' transform '+o.name)
        if(o.instanceMatrix){
          assert(o.count<=o.instanceMatrix.count,tag+' too many instances')
          assert(finite(o.instanceMatrix.array),tag+' instance '+o.name)
        }
      })
      checks++
    }
    if(index<8&&index!==4){
      const patch=scene.getObjectByName('Windward grass • close blades')
      const draw=()=>animate(clock.value,camera,locations[5])
      assert(patch.visible&&patch.count>0,tag+' empty grass patch')
      quality='smooth';draw();assert(!patch.visible)
      quality='auto';draw();assert(patch.visible)
    }
    scene.traverse(o=>{
      if(!o.isMesh)return
      const g=o.geometry,vertices=g.attributes.position.count
      assert(vertices>0,tag+' empty mesh '+o.name)
      for(const [id,a] of Object.entries(g.attributes)){
        assert.equal(a.count,vertices,tag+' '+id+' length')
        assert(finite(a.array),tag+' invalid '+id+' in '+o.name)
      }
      if(g.index)assert(g.index.array.every(i=>i<vertices),tag+' bad triangle in '+o.name)
      batches++
    })
  }
}
console.log('Scenery verified for all '+regions.length+' regions, '+checks+' desktop/mobile landings and '+batches+' mesh batches.')
