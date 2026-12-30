// Step 1: a sky colour, a camera and something to measure with.
import * as T from 'three'

export function build(land) {
  land.scene.background = new T.Color(0x8ecbf0)

  // One unit is one metre. The eye of a grown person is about 1.7 m up.
  land.camera.position.set(0, 1.7, 0)
  land.camera.lookAt(0, 1.4, -10)

  const floor = new T.Mesh(
    new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({color: 0x7fae54})
  )
  land.scene.add(floor)

  // Four posts, each as tall as you, 5, 10, 20 and 40 metres away.
  const post = new T.BoxGeometry(.35, 1.7, .35).translate(0, .85, 0)
  const white = new T.MeshBasicMaterial({color: 0xffffff})
  for (const [x, away] of [[-1.6, 5], [-1.2, 10], [0, 20], [3, 40]]) {
    const mesh = new T.Mesh(post, white)
    mesh.position.set(x, 0, -away)
    land.scene.add(mesh)
  }
}
