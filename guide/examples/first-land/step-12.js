// Step 12: walk on it. Keys, eyes, the ground under your feet and things in the way.
import {mix} from './common.js'
import {height} from './step-2.js'
import {LANDING} from './step-8.js'
import {addEverything} from './step-11.js'

const EYE = 1.7, WALK = 4.2, RUN = 9

// What carries you: the ground, or the planks of the landing above it.
function floor(x, z) {
  const planks = Math.abs(x - LANDING.x) < LANDING.half && z > LANDING.to && z < LANDING.from
  return planks ? Math.max(LANDING.top, height(x, z)) : height(x, z)
}

// May somebody stand here, coming from there?
function free(land, x, z, fromX, fromZ) {
  const y = floor(x, z), step = Math.hypot(x - fromX, z - fromZ)
  if (y < -.35) return false                               // the lake: only wet feet
  if (y - floor(fromX, fromZ) > Math.max(.15, step * 1.2)) return false  // too steep to climb
  return true
}

export function addWalker(land) {
  const {canvas, camera} = land
  const you = {x: 1, z: 101, turn: .02, tilt: -.03, up: 0, speedX: 0, speedZ: 0, path: 0}
  const keys = new Set()
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    keys.add(e.code)
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  })
  addEventListener('keyup', e => keys.delete(e.code))
  addEventListener('blur', () => keys.clear())             // or you would walk on forever

  // Drag to look around, with the mouse or a finger.
  canvas.addEventListener('pointerdown', e => canvas.setPointerCapture(e.pointerId))
  canvas.addEventListener('pointermove', e => {
    if (!canvas.hasPointerCapture(e.pointerId)) return
    you.turn += e.movementX * .003
    you.tilt = Math.max(-1.3, Math.min(1.3, you.tilt - e.movementY * .003))
  })

  function move(dx, dz) {
    // Short steps, so that nobody jumps through a thin tree.
    const parts = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .1))
    for (let i = 0; i < parts; i++) {
      let x = you.x + dx / parts, z = you.z + dz / parts
      for (const o of land.solid) {
        const away = Math.hypot(x - o.x, z - o.z), least = o.r + .35
        // Push out of the circle. Along its edge you keep sliding.
        if (away < least && away > 0) {
          x = o.x + (x - o.x) / away * least
          z = o.z + (z - o.z) / away * least
        }
      }
      // If the way is closed, try the two halves of the step alone.
      if (free(land, x, z, you.x, you.z)) { you.x = x; you.z = z }
      else if (free(land, x, you.z, you.x, you.z)) you.x = x
      else if (free(land, you.x, z, you.x, you.z)) you.z = z
      else break
    }
  }

  land.moves.push(function walk(time, passed) {
    const down = (...codes) => codes.some(code => keys.has(code)) ? 1 : 0
    const ahead = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown')
    const side = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft')
    const pace = (down('ShiftLeft', 'ShiftRight') ? RUN : WALK) / Math.max(1, Math.hypot(ahead, side))
    const s = Math.sin(you.turn), c = Math.cos(you.turn)

    // Do not jump to full speed. This also works the same at 60 and 120 pictures a second.
    const soft = 1 - Math.exp(-passed * 11)
    you.speedX = mix(you.speedX, (s * ahead + c * side) * pace, soft)
    you.speedZ = mix(you.speedZ, (-c * ahead + s * side) * pace, soft)
    move(you.speedX * passed, you.speedZ * passed)

    // Hold Space to rise and see the land from above.
    you.up = mix(you.up, down('Space') * 24, 1 - Math.exp(-passed * 1.6))
    you.path += Math.hypot(you.speedX, you.speedZ) * passed
    const bob = .035 * Math.sin(you.path * 4.1)
    camera.position.set(you.x, floor(you.x, you.z) + EYE + bob + you.up, you.z)
    camera.rotation.set(you.tilt, -you.turn, 0, 'YXZ')
  })
  land.you = you
}

export function build(land) {
  addEverything(land)
  addWalker(land)
}
