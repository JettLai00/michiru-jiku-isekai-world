// Budgets and safety for every scene's art layer, on laptop and phone.
import assert from 'node:assert/strict'
import * as T from 'three'
import '../realms/install.js'
import {regions} from '../regions.js'
import {setRegion,useLandscape,ground,trail,locations,sites} from '../route.js'
import {landscape} from '../adventure/landscape.js'
import {scenes,road} from './index.js'
import {pilot,defaultShots} from '../cast/drone.js'
import {readFile} from 'node:fs/promises'
import {feed} from '../adventure/dragon/files.js'

export const budget={false:{triangles:260000,meshes:26},true:{triangles:80000,meshes:16}}
assert.equal(scenes.length,regions.length)
// The dragon on the roof counts too. The public copy of the world (guide/) is without his file.
const great=await readFile(new URL('../adventure/dragon/dragon.bin',import.meta.url)).catch(e=>{if(e.code!=='ENOENT')throw e;return null})
if(!great)console.log('Without the dragon on the palace roof: his file is not here.')
else feed(great.buffer.slice(great.byteOffset,great.byteOffset+great.length))
let frames=0,heaviest=[0,'']
const finite=a=>a.every(Number.isFinite)
// Every camera path stays finite, smooth and above the ground.
function fly(name,reel){
  for(const [n,shot] of reel.entries()){
    const tag=name+' shot '+n
    assert(shot.seconds>=4&&shot.seconds<=16,tag+' length')
    for(const path of [shot.rider,Array.isArray(shot.camera)?shot.camera:null,Array.isArray(shot.look)?shot.look:null].filter(Boolean))
      assert(path.every(p=>p.length===3&&finite(p)),tag+' path')
    assert(shot.camera,tag+' camera')
    const drone=pilot([shot],ground),camera=new T.PerspectiveCamera(50,16/9,.08,2000),last=new T.Vector3()
    drone.start(true)
    for(let f=0;f<shot.seconds*30;f++){
      drone.rider(1/30)
      if(drone.frame(camera)===false)break
      const p=camera.position
      assert(finite([...p,...camera.quaternion]),tag+' camera')
      assert(p.y>=ground(p.x,p.z)+1.2,tag+' camera under ground')
      if(f)assert(p.distanceTo(last)<2.4,tag+' camera jumps '+p.distanceTo(last).toFixed(1)+' m at '+(f/30).toFixed(1)+' s')
      last.copy(p);frames++
    }
  }
}
for(const [i,scene] of scenes.entries()){
  const name=regions[i].name
  setRegion(i)
  for(const [key,value] of Object.entries(scene.look))assert(key==='notes'||(Array.isArray(value)?value.length===3&&finite(value):Number.isFinite(value)),name+' look '+key)
  assert(scene.look.exposure>.3&&scene.look.exposure<2.2,name+' exposure')
  fly(name,scene.shots.length?scene.shots:defaultShots(sites,{x:0,z:72},ground))
  for(const mobile of [false,true]){
    const root=new T.Scene(),clock={value:0},camera=new T.PerspectiveCamera()
    const world={scene:root,clock,ground,trail,mobile,real:true,look:{...scene.look},party:null,sites,sun:new T.DirectionalLight(),
      block(x,z,r){assert(trail(x,z)>r+.28,name+' art blocks the trail at '+x+', '+z);for(const p of locations)assert(Math.hypot(x-p.x,z-p.z)>r+.28,name+' art blocks a landing')}}
    const tick=scene.enrich(world)
    assert(!tick||typeof tick==='function',name+' enrich returns an updater or null')
    for(const [n,p] of locations.entries()){
      camera.position.set(p.x,ground(p.x,p.z)+1.7,p.z);camera.updateMatrixWorld()
      clock.value=n*2.7;tick?.(clock.value,camera,{x:p.x,z:p.z,alt:0})
      let triangles=0,meshes=0
      root.traverse(o=>{
        if(!o.isMesh&&!o.isPoints)return
        const g=o.geometry,count=g.attributes.position.count
        if(!n)for(const a of Object.values(g.attributes))assert(finite(a.array),name+' geometry '+o.name)
        if(o.instanceMatrix)assert(o.count<=o.instanceMatrix.count&&finite(o.instanceMatrix.array),name+' instances '+o.name)
        assert(o.name,name+' unnamed mesh')
        meshes++
        if(o.visible)triangles+=(g.index?g.index.count:count)/3*(o.isInstancedMesh?o.count:1)
      })
      const cap=budget[mobile]
      assert(triangles<=cap.triangles,`${name} ${mobile?'phone':'laptop'} art layer draws ${Math.round(triangles)} triangles`)
      assert(meshes<=cap.meshes,`${name} ${mobile?'phone':'laptop'} art layer has ${meshes} meshes`)
      if(!mobile&&triangles>heaviest[0])heaviest=[triangles,name]
    }
  }
}
useLandscape(landscape())
fly('High Road',road.shots)
console.log(frames+' drone frames stay clear of the ground. Heaviest art layer: '+Math.round(heaviest[0])+' triangles'+(heaviest[1]&&', '+heaviest[1])+'.')
