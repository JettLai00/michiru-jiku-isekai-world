// Step 3: a sun, a sky that lights the shadows, and air between here and there.
import * as T from 'three'
import {dice} from './common.js'
import {addGround, height, trail, lookout} from './step-2.js'

// The direction TO the sun: from the left, over your shoulder.
export const SUN = new T.Vector3(-.72, .6, .34).normalize()
export const HAZE = 0xb9dcf2

export function addLight(land) {
  const {scene, renderer, ground} = land

  // Warm light from one side, cool light from everywhere else.
  const sun = new T.DirectionalLight(0xffe7ba, 3)
  const sky = new T.HemisphereLight(0xd8ecff, 0xb9a894, 1.3)
  sun.position.copy(SUN).multiplyScalar(220)
  scene.add(sun, sky)
  land.sun = sun

  // The shadow camera looks from the sun. It has to hold the whole land.
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(4096)
  Object.assign(sun.shadow.camera, {left: -135, right: 135, top: 110, bottom: -110, near: 40, far: 420})
  sun.shadow.bias = -.0002
  sun.shadow.normalBias = .03
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  // The sun stands still, so the shadows are drawn once and kept.
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  // The air is not empty. Far things turn towards its colour.
  scene.fog = new T.FogExp2(HAZE, .0019)
  scene.background = new T.Color(HAZE)

  // Lambert is the material that answers to light. Basic ignores it.
  ground.material = new T.MeshLambertMaterial({vertexColors: true})
  ground.castShadow = ground.receiveShadow = true
}

export function addStones(land) {
  // A ball with dents. The same place always gets the same dent,
  // so the triangles stay together.
  const shape = new T.IcosahedronGeometry(1, 3), p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const dent = 1 + .2 * Math.sin(x * 3.1 + z * 2.3) + .15 * Math.cos(y * 4.3 - x * 2.7)
    const cut = v => Math.max(-.8, Math.min(.8, v * dent))     // flat sides, like broken rock
    p.setXYZ(i, cut(x) * 1.25, cut(y), cut(z))
  }
  shape.computeVertexNormals()

  const roll = dice(41), spots = []
  for (let i = 0; i < 4000 && spots.length < 90; i++) {
    const x = roll(-95, 95), z = roll(8, 112), size = .25 + roll() ** 3 * 1.1
    if (height(x, z) < -.4 || trail(x, z) < size + 1.3) continue
    spots.push({x, z, size, turn: roll(0, 6.28)})
  }
  const stones = new T.InstancedMesh(shape, new T.MeshLambertMaterial({color: 0x9a978f}), spots.length)
  const helper = new T.Object3D()
  spots.forEach(({x, z, size, turn}, i) => {
    helper.position.set(x, height(x, z) + size * .2, z)
    helper.rotation.y = turn
    helper.scale.set(size, size * .8, size)
    helper.updateMatrix()
    stones.setMatrixAt(i, helper.matrix)
    if (size > .5) land.solid.push({x, z, r: size})
  })
  stones.name = 'Stones'
  stones.castShadow = stones.receiveShadow = true
  land.scene.add(stones)
}

export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  addStones(land)
}
