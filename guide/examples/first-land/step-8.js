// Step 8: buildings. Boxes, cylinders and turned profiles, poured into one mesh.
import * as T from 'three'
import {Pieces, patch, declare, after} from './common.js'
import {addGround, lookout, height, ISLAND} from './step-2.js'
import {addLight, addStones} from './step-3.js'
import {paintGround, addGrain} from './step-4.js'
import {addToon} from './step-5.js'
import {addMeadow} from './step-6.js'
import {addTrees, addForest} from './step-7.js'

const {sin, cos, PI} = Math
const box = (w, h, d) => new T.BoxGeometry(w, h, d)
const tube = (top, bottom, h, sides = 18) => new T.CylinderGeometry(top, bottom, h, sides)
// A turned profile: [radius, height] from below to above, spun around.
const turned = (profile, sides = 18) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)

const CREAM = 0xf0e4cd, STONE = 0xb7aea2, RED = 0xc8322b, WOOD = 0x7a4a34, GOLD = 0xe0a83c
const WHITE = 0xf3eee6, BLUE = 0x2f5db3, NIGHT = 0x2c3557

// ---------------------------------------------------------------- the mill
export const MILL = {x: -27, z: 56, turn: .42}

export function addMill(land) {
  const {x, z, turn} = MILL, y = height(x, z) - .4
  const mill = new Pieces()
  mill.add(tube(4.5, 4.9, 1.2), STONE, 0, .6)
  mill.add(tube(3.1, 4.2, 7.4), CREAM, 0, 4.8)
  mill.add(tube(3.9, 3.3, .5), WOOD, 0, 8.6)             // the gallery
  mill.add(tube(2.75, 3, 3.6), CREAM, 0, 10.6)
  for (let i = 0; i < 12; i++) {                         // rail and beams all around
    const a = i / 12 * 2 * PI
    mill.add(box(.14, 1, .14), WOOD, cos(a) * 3.75, 9.3, sin(a) * 3.75, -a)
    mill.add(box(.16, 3.6, .3), RED, cos(a) * 2.86, 10.6, sin(a) * 2.86, -a)
  }
  mill.add(new T.TorusGeometry(3.75, .09, 5, 24).rotateX(PI / 2), WOOD, 0, 9.8)
  mill.add(turned([[3.7, 12.1], [3.5, 12.4], [2.6, 13.6], [1.5, 15.2], [.5, 16.5], [0, 17]]), RED)
  mill.add(new T.SphereGeometry(.3, 10, 8), GOLD, 0, 17.2)
  // Everything that has a front looks towards +z before the mill is turned.
  mill.add(box(1.7, 2.7, .7), WOOD, 0, 2.5, 3.75)
  mill.add(box(1.25, 2.3, .8), 0x4b2d25, 0, 2.3, 3.78)
  for (const [side, up, out] of [[-1.6, 6, 3.2], [1.6, 6, 3.2], [0, 6.6, 3.45]]) {
    mill.add(box(.95, 1.35, .5), WOOD, side, up, out)
    mill.add(box(.65, 1.05, .56), NIGHT, side, up, out)
  }
  mill.add(tube(.34, .34, 2.2, 10).rotateX(PI / 2), WOOD, 0, 11.6, 3.6)
  const body = mill.mesh('Mill')
  body.position.set(x, y, z)
  body.rotation.y = turn

  // The sails are a mesh of their own, because they move.
  const sails = new Pieces()
  for (let arm = 0; arm < 4; arm++) {
    const a = arm * PI / 2, place = (u, v) => [cos(a) * v - sin(a) * u, sin(a) * v + cos(a) * u]
    const bar = (w, h, d, color, u, v, out) => {
      const [px, py] = place(u, v)
      sails.add(box(h, w, d), color, px, py, out, 0, a)
    }
    bar(.24, 8.6, .22, WOOD, 0, 4.4, 0)
    for (let i = 0; i < 7; i++) bar(1.75, .84, .07, i % 2 ? WHITE : RED, .85, 2.3 + i * .94, .1)
    bar(.12, 6.7, .14, WOOD, 1.75, 5.1, .1)
  }
  sails.add(new T.SphereGeometry(.55, 12, 10), GOLD, 0, 0, .1)
  const wheel = sails.mesh('Sails')
  wheel.position.set(0, 11.6, 4.9)
  wheel.castShadow = false                               // its shadow would stand still
  body.add(wheel)
  land.moves.push(time => { wheel.rotation.z = -time * .5 })
  land.scene.add(body)
  land.solid.push({x, z, r: 4.9})
}

// -------------------------------------------------------------- the castle
// [x, z, radius, height of the wall, height of the roof], measured from the island
const TOWERS = [
  [0, -2, 4.6, 30, 15], [-5.5, 1.5, 2.3, 27, 10], [5.2, 0, 2.1, 33, 11],
  [-9, -3, 2.7, 18, 9], [9.5, -2, 2.7, 20, 9], [-3.6, 5.5, 2, 18, 8], [4, 6, 2.1, 16, 8],
  [-14, 3, 2.3, 11, 7], [14, 4, 2.3, 12, 7], [-10.5, 8.5, 1.9, 9, 6], [10.5, 9, 1.9, 9, 6],
  [-3, 13, 1.7, 9.5, 5.5], [3, 13, 1.7, 9.5, 5.5]
]
const FLAGS = [[0, -2, 46], [5.2, 0, 44.3], [-5.5, 1.5, 37.3]]

export function addCastle(land) {
  const castle = new Pieces(), floor = 4.6
  const tower = (x, z, r, wall, roof) => {
    castle.add(tube(r, r * 1.08, wall, 14), WHITE, x, wall / 2, z)
    castle.add(tube(r * 1.2, r, r * .4, 14), WHITE, x, wall, z)
    castle.add(tube(r * 1.25, r * 1.25, r * .12, 14), GOLD, x, wall + r * .25, z)
    // The roof bends outwards at the eaves, like a hat.
    const top = wall + r * .3
    castle.add(turned([[r * 1.35, top], [r * 1.02, top + roof * .16], [r * .55, top + roof * .5], [r * .16, top + roof * .87], [0, top + roof]], 14), BLUE, x, 0, z)
    castle.add(new T.SphereGeometry(r * .11, 8, 6), GOLD, x, top + roof, z)
    for (let level = wall - r * 1.1, i = 0; level > 3 && i < 4; level -= 4.4, i++) for (const a of [-.75, 0, .75]) {
      castle.add(box(r * .22, r * .62, .3), NIGHT, x + sin(a) * r * 1.01, level, z + cos(a) * r * 1.01, a)
    }
  }
  for (const t of TOWERS) tower(...t)
  // Halls between the towers: a box and a roof with two slopes.
  const hall = (x, z, w, h, d) => {
    castle.add(box(w, h, d), WHITE, x, h / 2, z)
    const gable = new T.Shape([[-d / 2 - .5, 0], [d / 2 + .5, 0], [0, d * .62]].map(p => new T.Vector2(...p)))
    castle.add(new T.ExtrudeGeometry(gable, {depth: w + .6, bevelEnabled: false}).translate(0, 0, -w / 2 - .3), BLUE, x, h, z, PI / 2)
    for (let i = -1; i <= 1; i++) castle.add(box(w * .1, h * .28, .3), NIGHT, x + i * w * .3, h * .66, z + d / 2)
  }
  hall(0, 1, 15, 14, 7)
  hall(-8, 4, 9, 8, 6)
  hall(8, 4, 9, 9, 6)
  // The outer wall with its battlements, and the gate.
  for (const [x, z, w, turn] of [[-8.6, 11.4, 10.5, .3], [8.6, 11.4, 10.5, -.3], [-14.6, 5.5, 8, 1.1], [14.6, 5.5, 8, -1.1]]) {
    castle.add(box(w, 5.4, 1.2), WHITE, x, 2.7, z, turn)
    for (let i = 0; i < 6; i++) {
      const along = (i - 2.5) * w / 6
      castle.add(box(w / 12, .8, 1.3), WHITE, x + cos(turn) * along, 5.8, z - sin(turn) * along, turn)
    }
  }
  castle.add(box(5, 7.4, 2), WHITE, 0, 3.7, 13)
  castle.add(box(2.6, 4.6, 2.2), WOOD, 0, 2.3, 13.05)
  castle.add(tube(1.3, 1.3, 2.2, 16).rotateX(PI / 2), WOOD, 0, 4.6, 13.05)
  castle.add(box(5.4, .4, 2.3), GOLD, 0, 7.5, 13)
  for (const [x, y, z] of [[-1.7, 20, 2.9], [1.7, 20, 2.9], [-5, 10, 4.8], [5, 10, 4.8]]) castle.add(box(1.1, 6, .2), RED, x, y, z)
  const mesh = castle.mesh('Castle')
  mesh.position.set(ISLAND.x, floor, ISLAND.z)
  land.scene.add(mesh)

  // Flags. A wave runs through the cloth in the shader.
  const cloth = new Pieces(), poles = new Pieces()
  for (const [x, z, y] of FLAGS) {
    poles.add(tube(.08, .08, 4, 6), GOLD, x, y + 1.6, z)
    cloth.add(new T.PlaneGeometry(3.4, 1.5, 8, 1).translate(1.7, 0, 0), RED, x, y + 2.7, z)
  }
  const waving = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})
  patch(waving, 'flag', shader => {
    shader.uniforms.time = land.time
    declare(shader, 'vertexShader', 'uniform float time;')
    after(shader, 'vertexShader', 'begin_vertex', `
      transformed.z += .3 * sin(position.x * 1.9 - time * 5.);`)
  })
  mesh.add(cloth.mesh('Flags', waving), poles.mesh('Flag poles'))
}

// -------------------------------------------------------------- the bridge
export function addBridge(land) {
  const bridge = new Pieces(), deck = 9, span = 12, z = ISLAND.z - 2
  // One bay: a wall with an arch cut out of its lower side.
  const bay = new T.Shape()
  bay.moveTo(-span / 2, -deck - 7).lineTo(-span / 2, 0).lineTo(span / 2, 0).lineTo(span / 2, -deck - 7)
  bay.lineTo(span / 2 - 1.3, -deck - 7).lineTo(span / 2 - 1.3, -5.6)
  bay.absarc(0, -5.6, span / 2 - 1.3, 0, PI, false)
  bay.lineTo(-span / 2 + 1.3, -deck - 7)
  for (let i = 0; i < 6; i++) {
    const x = ISLAND.x + 24 + i * span
    bridge.add(new T.ExtrudeGeometry(bay, {depth: 5, bevelEnabled: false, curveSegments: 14}).translate(0, 0, -2.5), WHITE, x, deck, z)
    bridge.add(box(1.9, deck + 2.4, 6.2), WHITE, x + span / 2, (deck + 2.4) / 2 - 1, z)
    bridge.add(new T.ConeGeometry(1.1, 1.8, 4).rotateY(PI / 4), GOLD, x + span / 2, deck + 2.4, z + 2.4)
    for (const side of [-1, 1]) {
      bridge.add(box(span, .9, .4), WHITE, x, deck + .45, z + side * 2.5)
      bridge.add(box(span, .2, .6), GOLD, x, deck + .95, z + side * 2.5)
    }
  }
  land.scene.add(bridge.mesh('Bridge'))
}

// ------------------------------------------------------------- the landing
// Its measures stand here once. Step 12 walks on the same numbers.
export const LANDING = {x: 10, half: 1.3, top: 1.02, from: 25.4, to: 12.6}

export function addLanding(land) {
  const wood = new Pieces(), {x, half, top, from, to} = LANDING
  for (let i = 0; i < 16; i++) {
    wood.add(box(half * 2, .14, .72), i % 3 ? 0x94684a : 0x7f5840, x, top - .07, from - .4 - i * .8, .02 * sin(i * 7))
  }
  for (const z of [from - 2, (from + to) / 2, to + .4]) for (const side of [-1, 1]) {
    wood.add(tube(.13, .15, 6, 8), WOOD, x + side * (half - .1), -1.2, z)
  }
  land.scene.add(wood.mesh('Landing'))
}

export function addBuildings(land) {
  addMill(land)
  addCastle(land)
  addBridge(land)
  addLanding(land)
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
  addBuildings(land)
  addGrain(land)
  addToon(land)
}
