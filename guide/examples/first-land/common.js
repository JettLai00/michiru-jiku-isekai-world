// The small toolbox of the tutorial. Every step uses it.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// ---------------------------------------------------------------- numbers
export const mix = (a, b, t) => a + (b - a) * t

// 0 before a, 1 after b, a soft S-curve between them. Works with a > b too.
export function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Dice with a memory: the same seed always gives the same row of numbers.
// The land must look the same on every visit, so Math.random() is not used.
export function dice(seed) {
  return (low = 0, high = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return low + (high - low) * (seed / 4294967296)
  }
}

// ------------------------------------------------------------------ noise
// One square of random clouds, 256 x 256, that repeats without a seam.
// Red and green hold soft clouds of two kinds, blue holds round puffs.
const SIZE = 256
const field = new Uint8Array(SIZE * SIZE * 4)

function softClouds(seed) {
  const roll = dice(seed), sum = new Float32Array(SIZE * SIZE)
  for (let cells = 4, power = 1; cells <= 64; cells *= 2, power /= 2) {
    const corner = Array.from({length: cells * cells}, () => roll())
    const at = (i, j) => corner[(j % cells) * cells + (i % cells)]
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE * cells, v = y / SIZE * cells
      const i = Math.floor(u), j = Math.floor(v)
      const s = smooth(0, 1, u - i), t = smooth(0, 1, v - j)
      const above = mix(at(i, j), at(i + 1, j), s)
      const below = mix(at(i, j + 1), at(i + 1, j + 1), s)
      sum[y * SIZE + x] += power * mix(above, below, t)
    }
  }
  return sum
}

function roundPuffs(seed) {
  const roll = dice(seed), sum = new Float32Array(SIZE * SIZE)
  for (let cells = 5, power = 1; cells <= 20; cells *= 2, power /= 2) {
    const dot = Array.from({length: cells * cells}, () => [roll(), roll()])
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const u = x / SIZE * cells, v = y / SIZE * cells
      let near = 9
      for (let j = Math.floor(v) - 1; j <= v + 1; j++) for (let i = Math.floor(u) - 1; i <= u + 1; i++) {
        const [a, b] = dot[((j + cells) % cells) * cells + (i + cells) % cells]
        near = Math.min(near, (i + a - u) ** 2 + (j + b - v) ** 2)
      }
      sum[y * SIZE + x] += power * Math.max(0, 1 - near)
    }
  }
  return sum
}

for (const [channel, sum] of [softClouds(7), softClouds(83), roundPuffs(19)].entries()) {
  // Stretch every kind to the full range from 0 to 255.
  let low = Infinity, high = -Infinity
  for (const n of sum) { low = Math.min(low, n); high = Math.max(high, n) }
  sum.forEach((n, i) => { field[i * 4 + channel] = (n - low) / (high - low) * 255 })
}

// The same noise for JavaScript (red channel, 0 to 1) ...
export function noiseAt(u, v) {
  const x = (u - Math.floor(u)) * SIZE, y = (v - Math.floor(v)) * SIZE
  const i = Math.floor(x), j = Math.floor(y)
  const at = (i, j) => field[((j % SIZE) * SIZE + (i % SIZE)) * 4] / 255
  return mix(mix(at(i, j), at(i + 1, j), x - i), mix(at(i, j + 1), at(i + 1, j + 1), x - i), y - j)
}

// ... and for the graphics card.
export const noise = new T.DataTexture(field, SIZE, SIZE)
noise.wrapS = noise.wrapT = T.RepeatWrapping
noise.magFilter = T.LinearFilter
noise.minFilter = T.LinearMipmapLinearFilter
noise.generateMipmaps = true
noise.anisotropy = 4
noise.needsUpdate = true

// ---------------------------------------------------------------- shaders
// Add lines to a shader that three.js has written. A material can be patched
// several times: every patch first lets the earlier ones do their work.
export function patch(material, name, change) {
  const earlier = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    earlier.call(material, shader, renderer)
    change(shader)
  }
  // Materials with the same key share one program, so the name must tell them apart.
  material.customProgramCacheKey = () => key + '|' + name
}

// Put code behind one of the #include lines of a shader.
export function after(shader, stage, include, code) {
  shader[stage] = shader[stage].replace(`#include <${include}>`, `#include <${include}>\n${code}`)
}

// Put declarations in front of main().
export function declare(shader, stage, code) {
  shader[stage] = shader[stage].replace('void main() {', `${code}\nvoid main() {`)
}

// ----------------------------------------------------------------- pieces
// Collects many small shapes and turns them into ONE mesh: one draw call.
export class Pieces {
  list = []
  add(shape, color, x = 0, y = 0, z = 0, turn = 0, tilt = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape
    g.deleteAttribute('uv')
    g.rotateZ(tilt).rotateY(turn).translate(x, y, z)
    const {r, g: green, b} = new T.Color(color), count = g.attributes.position.count
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) colors.set([r, green, b], i * 3)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    this.list.push(g)
    return this
  }
  mesh(name, material = new T.MeshLambertMaterial({vertexColors: true})) {
    const mesh = new T.Mesh(mergeGeometries(this.list), material)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}

// ------------------------------------------------------------------ start
// Opens the page, lets a step build its land and draws it again and again.
export function start(build) {
  const canvas = document.getElementById('view')
  const renderer = new T.WebGLRenderer({canvas, antialias: true})
  const land = {
    canvas, renderer,
    small: matchMedia('(pointer: coarse)').matches,   // a phone: build less
    scene: new T.Scene(),
    camera: new T.PerspectiveCamera(50, 1, .3, 1600),
    time: {value: 0},                       // seconds, shared with every shader
    moves: [],                              // functions to call before each picture
    solid: [],                              // circles nobody can walk through: {x, z, r}
    draw: () => renderer.render(land.scene, land.camera),
    resize: []                              // functions to call when the window changes
  }
  build(land)

  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
    renderer.setSize(width, height, false)
    land.camera.aspect = width / height
    land.camera.updateProjectionMatrix()
    for (const f of land.resize) f()
  }
  addEventListener('resize', resize)
  resize()

  // Count everything that belongs to one picture, not only its last pass.
  renderer.info.autoReset = false
  land.picture = (time, passed) => {
    renderer.info.reset()
    land.time.value = time
    for (const move of land.moves) move(time, passed)
    land.draw()
  }
  let before = 0
  renderer.setAnimationLoop(ms => {
    if (land.hold) return
    const time = ms / 1000
    land.picture(time, Math.min(.1, time - before))
    before = time
  })
  window.land = land                        // to look around in the console
  return land
}
