// Step 2: the shape of the land. One function answers "how high is it here?".
import * as T from 'three'
import {smooth, mix} from './common.js'

export const EXTENT = 300                   // metres from edge to edge
export const LAKEBED = -7                   // the water will stand at height 0
export const ISLAND = {x: 12, z: -66}

// ------------------------------------------------------------------ paths
// Every path is a soft curve through a few points [x, z].
const PATHS = [
  [[4, 112], [0, 96], [7, 80], [1, 66], [-7, 55], [0, 42], [10, 33], [10, 25]],
  [[-7, 55], [-14, 58], [-22, 59]],
  [[7, 80], [22, 72], [36, 66], [52, 50], [70, 47]]
]
const steps = PATHS.flatMap(points => {
  const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
  return curve.getSpacedPoints(Math.ceil(curve.getLength() / .6))
})

// Metres from here to the nearest path.
export function trail(x, z) {
  let best = Infinity
  for (const p of steps) best = Math.min(best, (p.x - x) ** 2 + (p.z - z) ** 2)
  return Math.sqrt(best)
}

// ----------------------------------------------------------------- height
const {sin, cos, exp, hypot, max, abs, atan2} = Math
// A round hill: 1 in its middle, almost 0 outside of its width.
const hill = (x, z, midX, midZ, wide, deep) => exp(-(((x - midX) / wide) ** 2) - ((z - midZ) / deep) ** 2)

export function height(x, z) {
  // The meadow rises from the shore to the lookout ...
  let y = 1.4 + 16 * smooth(4, 118, z)
  // ... rolls in long waves and shorter ones across them ...
  y += 1.5 * sin(x * .09 + z * .05) + 1.1 * cos(z * .13 - x * .08) + .45 * sin(x * .22 + z * .17)
  // ... and carries two knolls, one of them for the mill.
  y += 4.5 * hill(x, z, -27, 58, 15, 13) + 5 * hill(x, z, 40, 78, 20, 15)

  // The shore: a wavy line. Behind it the ground sinks to the bed of the lake.
  const shore = 14 + 7 * sin(x * .045 + .6) + 2.5 * sin(x * .13)
  y = mix(LAKEBED, y, smooth(-17, 11, z - shore))

  // Two wooded hills on the far side.
  const far = 38 * hill(x, z, -94, -58, 40, 34) + 34 * hill(x, z, 124, -78, 40, 36)
  y += far * (1 + .16 * sin(x * .11 + z * .07) + .12 * sin(z * .16 - x * .05))

  // A rocky island with a flat top. Its edge is not a perfect circle.
  const around = atan2(z - ISLAND.z, x - ISLAND.x)
  const reach = hypot(x - ISLAND.x, z - ISLAND.z) + 1.3 * sin(around * 5) + .8 * sin(around * 11 + 1)
  y = mix(y, 5, 1 - smooth(19, 24, reach))

  // Feet have worn the path a little into the ground.
  y -= .14 * (1 - smooth(.7, 1.8, trail(x, z)))
  // Past the last hills everything ends under water.
  return mix(y, LAKEBED, smooth(126, 146, max(abs(x), z)))
}

// ------------------------------------------------------------------- mesh
export function addGround(land) {
  const cells = 240                         // 300 m / 240 = one point every 1.25 m
  const shape = new T.PlaneGeometry(EXTENT, EXTENT, cells, cells).rotateX(-Math.PI / 2)
  const place = shape.attributes.position
  const colors = new Float32Array(place.count * 3), way = new Float32Array(place.count)
  const grass = new T.Color(0x76a948), path = new T.Color(0xa58a66), sand = new T.Color(0xd8c793)
  const color = new T.Color()
  for (let i = 0; i < place.count; i++) {
    const x = place.getX(i), z = place.getZ(i), y = height(x, z)
    place.setY(i, y)
    way[i] = trail(x, z)
    color.copy(grass).lerp(path, 1 - smooth(.8, 1.7, way[i])).lerp(sand, 1 - smooth(.4, 1.4, y))
    color.toArray(colors, i * 3)
  }
  shape.setAttribute('color', new T.BufferAttribute(colors, 3))
  shape.setAttribute('way', new T.BufferAttribute(way, 1))   // step 4 paints the path with it
  shape.computeVertexNormals()

  land.ground = new T.Mesh(shape, new T.MeshBasicMaterial({vertexColors: true}))
  land.ground.name = 'Ground'
  land.scene.add(land.ground)

  // A plain blue sheet keeps the place of the lake until step 10.
  land.lake = new T.Mesh(
    new T.CircleGeometry(1100, 64).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({color: 0x3f9fc4})
  )
  land.lake.name = 'Lake'
  land.scene.add(land.lake)
}

// The place this land is composed for: high above the path, looking at the lake.
export function lookout(land) {
  land.camera.position.set(5, 40, 122)
  land.camera.lookAt(3, 18, 0)
}

export function build(land) {
  land.scene.background = new T.Color(0x8ecbf0)
  lookout(land)
  addGround(land)
}
