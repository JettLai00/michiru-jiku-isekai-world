// Step 7: trees. A trunk with boughs, and clouds of cards with painted leaves.
import * as T from 'three'
import {dice, mix, smooth, patch, after, declare} from './common.js'
import {addGround, lookout, height, trail, ISLAND} from './step-2.js'
import {addLight, addStones} from './step-3.js'
import {paintGround, addGrain} from './step-4.js'
import {addToon} from './step-5.js'
import {addMeadow, scatter, steepness, plant, shapeOf} from './step-6.js'

const {sin, cos, PI} = Math
const vec = (x, y, z) => new T.Vector3(x, y, z)

// ------------------------------------------------------------ leaf picture
// One tuft of leaves, painted by code. It is grey: the colour comes later.
function leafPicture() {
  const size = 256, canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const pen = canvas.getContext('2d'), roll = dice(77)
  const leaves = []
  for (let i = 0; i < 150; i++) {
    const angle = roll(0, 2 * PI), out = 98 * Math.sqrt(roll())
    leaves.push({angle, out, long: roll(17, 27), light: roll(.45, .8) + .25 * out / 98})
  }
  leaves.sort((a, b) => a.light - b.light)    // the bright ones lie on top
  for (const {angle, out, long, light} of leaves) {
    pen.save()
    pen.translate(size / 2 + cos(angle) * out, size / 2 + sin(angle) * out)
    pen.rotate(angle + roll(-.9, .9))
    const grey = Math.round(255 * Math.min(1, light))
    pen.fillStyle = `rgb(${grey} ${grey} ${grey})`
    pen.beginPath()                           // a leaf is two curves with a tip
    pen.moveTo(-long * .5, 0)
    pen.quadraticCurveTo(0, -long * .55, long * .6, 0)
    pen.quadraticCurveTo(0, long * .55, -long * .5, 0)
    pen.fill()
    pen.restore()
  }
  // Where nothing is painted the canvas is black. Smaller copies of the picture
  // would mix that black into the leaves, so fill it with leaf grey.
  const {data} = pen.getImageData(0, 0, size, size)
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] < 10) data[i] = data[i + 1] = data[i + 2] = 165
  const map = new T.DataTexture(data, size, size)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  map.anisotropy = 4
  return map
}

// ------------------------------------------------------------- a big list
const newLists = () => ({points: [], colors: [], normals: [], uvs: [], sway: []})

// Four steps of colour from deep shade to full sun.
const PAINT = {
  green: [0x17503f, 0x3f8f3c, 0x8cc63a, 0xd6ea66],
  amber: [0x9a3a1e, 0xe8781a, 0xffb52e, 0xffe878],
  red: [0x74233c, 0xc23530, 0xf8602e, 0xffb052]
}
for (const kind in PAINT) PAINT[kind] = PAINT[kind].map(c => new T.Color(c))
function paintAt(kind, t) {
  t = Math.min(.999, Math.max(0, t)) * 3
  const i = Math.floor(t)
  return PAINT[kind][i].clone().lerp(PAINT[kind][i + 1], t - i)
}

// A bent tube with rings of "sides" points. It gets thinner from ring to ring.
function limb(wood, line, radii, sides, bend) {
  const bark = new T.Color(0x6d4a3a)
  const ring = i => {
    const along = (line[i + 1] ?? line[i]).clone().sub(line[i - 1] ?? line[i]).normalize()
    const right = vec(along.y, -along.x, .01).normalize(), front = right.clone().cross(along)
    return Array.from({length: sides + 1}, (_, j) => {
      const a = j / sides * 2 * PI
      const normal = right.clone().multiplyScalar(cos(a)).addScaledVector(front, sin(a))
      return {normal, place: line[i].clone().addScaledVector(normal, radii[i] * (1 + .12 * cos(a * 5)))}
    })
  }
  for (let i = 1; i < line.length; i++) {
    const low = ring(i - 1), high = ring(i)
    for (let j = 0; j < sides; j++) for (const p of [low[j], high[j + 1], low[j + 1], low[j], high[j], high[j + 1]]) {
      wood.points.push(...p.place)
      wood.normals.push(...p.normal)
      wood.colors.push(bark.r, bark.g, bark.b)
      wood.sway.push(bend(p.place), 0)
    }
  }
}

// A round clump of cards. "heart" is the middle of the whole crown.
function clump(leaves, roll, middle, size, cards, kind, light, heart, bend) {
  for (let k = 0; k < cards; k++) {
    // Even directions over a ball, a few less below.
    const up = 1 - 1.75 * (k + .5) / cards, flat = Math.sqrt(1 - up * up), turn = k * 2.4 + roll(-.4, .4)
    const out = vec(cos(turn) * flat, up, sin(turn) * flat)
    const place = middle.clone().addScaledVector(out, size * roll(.35, .75))
    // The card faces outwards, but never exactly.
    const face = out.clone().add(vec(roll(-.5, .5), roll(-.3, .6), roll(-.5, .5))).normalize()
    const right = vec(0, 1, 0).cross(face).normalize().applyAxisAngle(face, roll(-.8, .8))
    const top = face.clone().cross(right)
    // The trick: light does not see single cards. It sees the round clump
    // and the round crown, because the normals point away from their middles.
    const normal = place.clone().sub(heart).normalize().multiplyScalar(.7).addScaledVector(out, .7)
    normal.y += .15
    normal.normalize()
    const color = paintAt(kind, light + .2 * up + roll(-.1, .1))
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      const corner = place.clone().addScaledVector(right, a * size * .8).addScaledVector(top, b * size * .8)
      leaves.points.push(...corner)
      leaves.normals.push(...normal)
      leaves.colors.push(color.r, color.g, color.b)
      leaves.uvs.push(a * .5 + .5, b * .5 + .5)
      leaves.sway.push(bend(corner), 1)
    }
  }
}

function growTree(wood, leaves, {x, z, tall, kind}) {
  const roll = dice(Math.round(x * 911 + z * 357 + tall * 53)), y = height(x, z)
  const heart = vec(x, y + tall * .6, z), thick = tall * .045
  // Nothing moves at the foot, everything moves at the top.
  const bend = p => smooth(.1, 1.1, (p.y - y) / tall)
  const lean = roll(-.1, .1), turn = roll(0, 6.28)
  const trunk = [-.03, .03, .1, .2, .32, .45, .58, .7, .8].map(t =>
    vec(x + tall * (lean * t + .02 * sin(t * 9 + turn)), y + t * tall, z + tall * .025 * sin(t * 7 + turn)))
  limb(wood, trunk, [2.1, 1.35, 1, .88, .76, .62, .46, .3, .14].map(r => r * thick), 9, bend)

  for (let i = 0; i < 9; i++) {
    const f = i / 8, from = trunk[3 + Math.round(f * 5)], a = turn + i * 2.4
    const span = tall * roll(.21, .3) * (1 - .74 * f * f), rise = tall * roll(.1, .17)
    const at = t => from.clone().add(vec(cos(a) * span * t, rise * t * (1.3 - .3 * t), sin(a) * span * t))
    limb(wood, [at(0), at(.5), at(1)], [thick * .5, thick * .32, thick * .1], 5, bend)
    for (const [t, side] of [[1, 0], [.62, 1], [.66, -1]]) {
      const middle = at(t).add(vec(cos(a + 1.57) * side, .3, sin(a + 1.57) * side).multiplyScalar(tall * .09))
      const light = .3 + .5 * (middle.y - y - tall * .35) / (tall * .6) + roll(-.08, .08)
      clump(leaves, roll, middle, tall * roll(.1, .135), 16, kind, light, heart, bend)
    }
  }
}

function crownMaterial(land) {
  const material = new T.MeshLambertMaterial({map: leafPicture(), vertexColors: true, side: T.DoubleSide, alphaTest: .42})
  material.userData.noGrain = true
  patch(material, 'leaves', shader => {
    after(shader, 'fragmentShader', 'normal_fragment_begin', 'normal *= faceDirection;')
    // Leaves are thin. A little sun always comes through them.
    after(shader, 'fragmentShader', 'emissivemap_fragment', 'totalEmissiveRadiance += diffuseColor.rgb * .2;')
  })
  return material
}

function treeWind(land, material) {
  patch(material, 'tree wind', shader => {
    shader.uniforms.time = land.time
    declare(shader, 'vertexShader', 'uniform float time; attribute vec2 sway;')
    after(shader, 'vertexShader', 'begin_vertex', `
      float gust = sin(time * 1.6 - position.x * .38 - position.z * .23);
      float shiver = sin(time * 4.3 + position.x * 2.5 + position.z * 1.9 + position.y);
      transformed.x += sway.x * .16 * gust;
      transformed.y += sway.y * .035 * shiver;
      transformed.z += sway.x * .06 * gust + sway.y * .03 * shiver;`)
  })
}

function meshOf(land, name, lists, material) {
  const shape = shapeOf(lists.points, lists.colors, lists.normals)
  shape.setAttribute('sway', new T.Float32BufferAttribute(lists.sway, 2))
  if (lists.uvs.length) shape.setAttribute('uv', new T.Float32BufferAttribute(lists.uvs, 2))
  const mesh = new T.Mesh(shape, material)
  mesh.name = name
  mesh.castShadow = mesh.receiveShadow = true
  land.scene.add(mesh)
}

export function addTrees(land) {
  // The first ones are placed by hand, because they make the picture.
  const trees = [
    {x: 24, z: 92, tall: 13, kind: 'amber'}, {x: -21, z: 88, tall: 11, kind: 'green'},
    {x: -40, z: 66, tall: 9, kind: 'red'}, {x: -14, z: 44, tall: 8, kind: 'amber'},
    {x: 26, z: 44, tall: 9, kind: 'green'}, {x: 40, z: 60, tall: 8, kind: 'red'}
  ]
  // The others find their own place, never too near to the path or to each other.
  const kinds = ['green', 'amber', 'green', 'red']
  for (const {x, z, luck} of scatter(97, 200, [-90, 90, 14, 108], (x, y, z) =>
    y > 1.8 && trail(x, z) > 5 && steepness(x, z) < .6 && !(Math.abs(x - 3) < 20 && z > 72))) {
    if (trees.length > 30) break
    if (trees.some(t => Math.hypot(t.x - x, t.z - z) < 11) || Math.hypot(x + 27, z - 56) < 11) continue
    trees.push({x, z, tall: mix(6, 11, luck), kind: kinds[trees.length % 4]})
  }
  const wood = newLists(), leaves = newLists()
  for (const tree of trees) {
    growTree(wood, leaves, tree)
    land.solid.push({x: tree.x, z: tree.z, r: tree.tall * .06})
  }
  // Bushes are clumps without a trunk.
  const roll = dice(31)
  for (const {x, y, z, luck} of scatter(53, 90, [-85, 85, 12, 112], (x, y, z) => y > 1.2 && trail(x, z) > 2.6)) {
    const size = mix(.45, 1.1, luck), heart = vec(x, y - size, z)
    for (let i = 0; i < 3; i++) {
      const middle = vec(x + roll(-1, 1) * size, y + size * .3, z + roll(-1, 1) * size)
      clump(leaves, roll, middle, size * roll(.6, 1), 10, luck > .82 ? 'red' : 'green', .28 + roll(0, .2), heart, () => .1)
    }
  }
  const bark = new T.MeshLambertMaterial({vertexColors: true}), crown = crownMaterial(land)
  treeWind(land, bark)
  treeWind(land, crown)
  meshOf(land, 'Wood', wood, bark)
  meshOf(land, 'Leaves', leaves, crown)
}

// ------------------------------------------------------------- the far wood
// 170 metres away a tree is three cones or one dented ball. Its colour does the rest.
export function addForest(land) {
  const points = [], colors = [], normals = [], sides = 7
  for (const [low, high, wide, light] of [[.08, .5, .3, .62], [.3, .74, .23, .8], [.54, 1, .16, 1]]) {
    for (let j = 0; j < sides; j++) {
      const a = j / sides * 2 * PI, b = (j + 1) / sides * 2 * PI
      for (const [angle, y, r, shade] of [[a, low, wide, .62], [(a + b) / 2, high, 0, 1.15], [b, low, wide, .62]]) {
        points.push(cos(angle) * r, y, sin(angle) * r)
        normals.push(cos(angle), .45, sin(angle))
        colors.push(light * shade, light * shade, light * shade)
      }
    }
  }
  const material = new T.MeshLambertMaterial({vertexColors: true})
  material.userData.noGrain = true
  const spots = scatter(61, 1500, [-146, 146, -110, 4], (x, y, z) => {
    const island = Math.hypot(x - ISLAND.x, z - ISLAND.z)
    return y > 2 && (island > 26 || island > 18 && z < ISLAND.z + 12)
  })
  const deep = new T.Color(0x2f6b4c), fresh = new T.Color(0x86b04a)
  const firs = spots.filter((_, i) => i % 4), round = spots.filter((_, i) => i % 4 === 0)
  plant(land, 'Far firs', shapeOf(points, colors, normals), material, firs, ({luck}, helper, color) => {
    helper.scale.set(mix(6, 9, luck), mix(5, 10.5, luck), mix(6, 9, luck))
    color.copy(deep).lerp(fresh, .8 * luck ** 2)
  }).castShadow = true

  const ball = new T.IcosahedronGeometry(1, 2), p = ball.attributes.position, tones = []
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const dent = 1 + .14 * sin(x * 5 + y * 3) + .12 * cos(z * 6 - y * 4), light = .75 + .3 * y
    p.setXYZ(i, x * dent, y * dent * .9 + .8, z * dent)
    tones.push(light, light, light)
  }
  ball.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  plant(land, 'Far round trees', ball, material, round, ({luck}, helper, color) => {
    helper.scale.setScalar(mix(1.6, 3, luck))
    color.copy(deep).lerp(fresh, .45 + .55 * luck)
  }).castShadow = true
}

export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addMeadow(land)
  addTrees(land)
  addForest(land)
  addGrain(land)
  addToon(land)
}
