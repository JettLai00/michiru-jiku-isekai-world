// Step 6: grass and flowers. Thousands of copies of one small shape, and wind.
import * as T from 'three'
import {dice, mix, smooth, noiseAt, patch, declare, after} from './common.js'
import {addGround, lookout, height, trail} from './step-2.js'
import {addLight, addStones} from './step-3.js'
import {paintGround, addGrain} from './step-4.js'
import {addToon} from './step-5.js'

// ----------------------------------------------------------- small shapes
// A shape from plain lists: points, colours and which way each point faces.
export function shapeOf(points, colors, normals) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  return g
}

// Seven curved blades out of one root. Each blade is three triangles.
function tuft() {
  const roll = dice(5), points = [], colors = [], normals = []
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4, c = Math.cos(angle), s = Math.sin(angle)
    const tall = roll(.6, 1), wide = roll(.035, .06), lean = roll(.2, .5), away = roll(0, .22)
    // side: -1 or 1 across the blade, t: 0 at the root, 1 at the tip
    const corner = (side, t) => {
      const out = away + lean * t * t, b = side * wide * (1 - t)
      points.push(c * out - s * b, tall * t, s * out + c * b)
      const light = .5 + .75 * t              // dark at the root, bright at the tip
      colors.push(light, light, light)
      normals.push(c * .3, 1, s * .3)         // up, like the ground it grows from
    }
    for (const [side, t] of [[-1, 0], [1, 0], [1, .55], [-1, 0], [1, .55], [-1, .55], [-1, .55], [1, .55], [0, 1]]) corner(side, t)
  }
  return shapeOf(points, colors, normals)
}

// A stem and five petals around a yellow middle.
function flower() {
  const points = [], colors = [], normals = []
  const corner = (x, y, z, color) => { points.push(x, y, z); colors.push(...color); normals.push(0, 1, 0) }
  const green = [.1, .3, .05], white = [1, 1, 1], gold = [1, .62, .08]
  corner(-.02, 0, 0, green); corner(.02, 0, 0, green); corner(0, 1, 0, green)
  for (let i = 0; i < 5; i++) {
    const at = (turn, out, y, color) => corner(Math.cos(i * 1.257 + turn) * out, y, Math.sin(i * 1.257 + turn) * out, color)
    at(0, 0, .98, white); at(-.5, .2, 1.04, white); at(0, .3, 1.02, white)
    at(0, 0, .98, white); at(0, .3, 1.02, white); at(.5, .2, 1.04, white)
    at(0, 0, 1.03, gold); at(-.63, .08, 1.05, gold); at(.63, .08, 1.05, gold)
  }
  return shapeOf(points, colors, normals)
}

// ------------------------------------------------------------------- wind
// Wind is one wave that rolls over the whole land. Every plant asks for the
// wind at its own root, so neighbours bow one after the other.
export function addWind(land, material, power) {
  patch(material, 'wind' + power, shader => {
    shader.uniforms.time = land.time
    declare(shader, 'vertexShader', 'uniform float time;')
    after(shader, 'vertexShader', 'begin_vertex', `
      vec3 root = instanceMatrix[3].xyz;
      float gust = sin(time * 1.6 - root.x * .38 - root.z * .23);
      float flutter = .4 * sin(time * 4.1 + root.x * 1.7 + root.z * 2.3);
      vec3 push = vec3(1., 0., .35) * (gust + flutter + .5) * ${power.toFixed(3)};
      // The copy is turned and scaled. Turn the push the other way first.
      transformed += (push * mat3(instanceMatrix)) * position.y * position.y;`)
    // Back sides would face down and go dark. Let both sides face the sky.
    after(shader, 'fragmentShader', 'normal_fragment_begin', 'normal *= faceDirection;')
  })
}

// --------------------------------------------------------------- planting
// Throws the dice until "count" good places are found.
export function scatter(seed, count, area, accept) {
  const roll = dice(seed), spots = [], [x0, x1, z0, z1] = area
  for (let i = 0; i < count * 12 && spots.length < count; i++) {
    const x = roll(x0, x1), z = roll(z0, z1), y = height(x, z)
    if (accept(x, y, z, roll)) spots.push({x, y, z, luck: roll(), turn: roll(0, 6.28)})
  }
  return spots
}

export const steepness = (x, z) => Math.hypot(height(x + .5, z) - height(x - .5, z), height(x, z + .5) - height(x, z - .5))

export function plant(land, name, shape, material, spots, set) {
  const mesh = new T.InstancedMesh(shape, material, spots.length)
  const helper = new T.Object3D(), color = new T.Color()
  spots.forEach((spot, i) => {
    helper.position.set(spot.x, spot.y, spot.z)
    helper.rotation.set(0, spot.turn, 0)
    set(spot, helper, color)
    helper.updateMatrix()
    mesh.setMatrixAt(i, helper.matrix)
    mesh.setColorAt(i, color)
  })
  mesh.name = name
  mesh.receiveShadow = true
  land.scene.add(mesh)
  return mesh
}

export function addMeadow(land) {
  const blades = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})
  blades.userData.noGrain = true
  addWind(land, blades, .16)

  // Most tufts stand beside the path, where people look and walk.
  const grass = scatter(11, land.small ? 9000 : 26000, [-85, 85, 6, 122], (x, y, z, roll) => {
    const way = trail(x, z)
    if (y < 1.1 || way < 1.15 + roll(0, .5)) return false
    if (roll() > .16 + .84 * smooth(16, 3, way)) return false
    return steepness(x, z) < .7
  })
  const dark = new T.Color(.13, .28, .05), sunny = new T.Color(.36, .5, .085)
  plant(land, 'Grass', tuft(), blades, grass, ({x, z, luck}, helper, color) => {
    const lush = noiseAt(x * .031, z * .031)
    helper.scale.set(mix(.7, 1.2, luck), mix(.3, .75, luck) * (.6 + .8 * lush), mix(.7, 1.2, luck))
    color.copy(dark).lerp(sunny, .25 + .5 * lush + .25 * luck)
  })

  // Flowers grow in drifts: noise says where, and which kind.
  const petals = blades.clone()
  addWind(land, petals, .1)
  const kinds = [0xffffff, 0xffd23e, 0xf2719f, 0x8f7bea].map(c => new T.Color(c))
  const drift = (x, z) => noiseAt(x * .021 + .37, z * .021)
  const flowers = scatter(23, 5200, [-75, 75, 10, 118], (x, y, z, roll) =>
    y > 1.4 && trail(x, z) > 1.5 && drift(x, z) > .54 + roll(0, .12) && steepness(x, z) < .6)
  plant(land, 'Flowers', flower(), petals, flowers, ({x, z, luck}, helper, color) => {
    helper.scale.setScalar(mix(.45, .85, luck))
    const kind = Math.floor(noiseAt(x * .012 + .7, z * .012 + .2) * 7.99 + luck * .8) % 4
    color.copy(kinds[kind])
  })
}

export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addMeadow(land)
  addGrain(land)
  addToon(land)
}
