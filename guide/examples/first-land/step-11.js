// Step 11: the picture. Draw into a hidden page first, then develop it like a photo.
import * as T from 'three'
import {addGround, lookout} from './step-2.js'
import {addLight, addStones} from './step-3.js'
import {paintGround, addGrain} from './step-4.js'
import {addToon} from './step-5.js'
import {addMeadow} from './step-6.js'
import {addTrees, addForest} from './step-7.js'
import {addBuildings} from './step-8.js'
import {addSky, addMountains} from './step-9.js'
import {addWater} from './step-10.js'

const LOOK = {exposure: .8, glow: .09, saturation: 1.14, ink: .42, gain: [1.03, 1, .97], lift: [.004, .006, .016]}

const vertexShader = `
  varying vec2 at;
  void main() { at = position.xy * .5 + .5; gl_Position = vec4(position, 1.); }`

// Half the size, four times softer. The first time only bright light passes.
const shrink = `
  varying vec2 at;
  uniform sampler2D source; uniform vec2 pixel; uniform float first;
  vec3 tap(vec2 d) {
    vec3 c = texture2D(source, at + d * pixel).rgb;
    c = c.r + c.g + c.b < 1e4 ? clamp(c, 0., 20.) : vec3(0.);   // a broken pixel must not spread
    if (first > .5) c *= smoothstep(.75, 1.5, max(c.r, max(c.g, c.b)));
    return c;
  }
  void main() {
    vec3 c = tap(vec2(0.)) * .25;
    c += (tap(vec2(-1., -1.)) + tap(vec2(1., -1.)) + tap(vec2(-1., 1.)) + tap(vec2(1., 1.))) * .125;
    c += (tap(vec2(-2., 0.)) + tap(vec2(2., 0.)) + tap(vec2(0., -2.)) + tap(vec2(0., 2.))) * .0625;
    gl_FragColor = vec4(c, 1.);
  }`

// Twice the size again, smoothed with its eight neighbours.
const grow = `
  varying vec2 at;
  uniform sampler2D source; uniform vec2 pixel;
  void main() {
    vec3 c = texture2D(source, at).rgb * 4.;
    for (int i = 0; i < 4; i++) {
      float a = float(i) * 1.5708;
      vec2 side = vec2(cos(a), sin(a)), corner = vec2(cos(a) - sin(a), sin(a) + cos(a));
      c += texture2D(source, at + side * pixel).rgb * 2. + texture2D(source, at + corner * pixel).rgb;
    }
    gl_FragColor = vec4(c / 16., 1.);
  }`

const develop = `
  varying vec2 at;
  uniform sampler2D source, depths, bloom;
  uniform vec2 pixel;
  uniform float near, far, exposure, glow, saturation, ink, time;
  uniform vec3 gain, lift;

  // The depth picture keeps small numbers in a crooked way. This makes metres of them.
  float metres(float d) { return near * far / (far - d * (far - near)); }

  // On a flat wall the depth left and right cancel out. At an outline they do not.
  float outline(vec2 p, float z) {
    float d = texture2D(depths, p).r;
    vec2 x = vec2(pixel.x, 0.), y = vec2(0., pixel.y);
    float across = texture2D(depths, p + x).r + texture2D(depths, p - x).r - 2. * d;
    float down = texture2D(depths, p + y).r + texture2D(depths, p - y).r - 2. * d;
    return smoothstep(.014, .07, max(across, down) * z / near);
  }

  // Film: dark stays dark, bright light bends softly towards white.
  vec3 film(vec3 x) {
    x *= exposure;
    return (x * (2.38 * x + .045)) / (x * (2.27 * x + .66) + .115);
  }

  void main() {
    vec3 c = texture2D(source, at).rgb;
    float z = metres(texture2D(depths, at).r);

    // Ink: the colour itself gets darker, a little towards blue. Far lines fade.
    float line = outline(at, z) * ink * (1. - smoothstep(25., 260., z));
    c = mix(c, c * .25 + vec3(.006, .008, .02), line);

    c += texture2D(bloom, at).rgb * glow;
    c = film(max(c, 0.));

    float grey = dot(c, vec3(.2126, .7152, .0722));
    c = mix(vec3(grey), c, saturation);
    c = c * gain + lift * (1. - c) * (1. - c);   // tint the lights, open the shadows
    vec2 edge = at * 2. - 1.;
    c *= 1. - .16 * smoothstep(.4, 2., dot(edge, edge));

    gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
    #include <colorspace_fragment>
    // One grain of noise hides the steps in smooth sky.
    gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy + fract(time) * 61., vec2(12.99, 78.23))) * 43758.5) - .5) * .012;
  }`

export function addLens(land) {
  const {renderer, scene, camera} = land
  const page = extra => new T.WebGLRenderTarget(1, 1, {type: T.HalfFloatType, depthBuffer: false, ...extra})
  // Half float: a pixel may be brighter than white. samples: smooth edges.
  const frame = page({depthBuffer: true, samples: 4, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType)})
  const levels = [page(), page(), page(), page(), page()]

  // One big triangle covers the whole screen.
  const triangle = new T.BufferGeometry()
  triangle.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const make = (fragmentShader, uniforms, more) => new T.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: T.NoBlending, ...more
  })
  const pixel = () => ({value: new T.Vector2()})
  const shrinking = make(shrink, {source: {value: null}, pixel: pixel(), first: {value: 0}})
  const growing = make(grow, {source: {value: null}, pixel: pixel()}, {blending: T.AdditiveBlending, transparent: true})
  const developing = make(develop, {
    source: {value: frame.texture}, depths: {value: frame.depthTexture}, bloom: {value: levels[0].texture}, pixel: pixel(),
    near: {value: camera.near}, far: {value: camera.far}, time: land.time,
    exposure: {value: LOOK.exposure}, glow: {value: LOOK.glow}, saturation: {value: LOOK.saturation}, ink: {value: LOOK.ink},
    gain: {value: new T.Vector3(...LOOK.gain)}, lift: {value: new T.Vector3(...LOOK.lift)}
  })
  land.look = developing.uniforms

  const quad = new T.Mesh(triangle, developing), still = new T.Camera()
  quad.frustumCulled = false
  const pass = (material, to, from) => {
    if (from) {
      material.uniforms.source.value = from.texture
      material.uniforms.pixel.value.set(1 / from.width, 1 / from.height)
    }
    quad.material = material
    renderer.setRenderTarget(to)
    renderer.render(quad, still)
  }

  land.resize.push(() => {
    const {width, height} = renderer.domElement
    frame.setSize(width, height)
    developing.uniforms.pixel.value.set(1 / width, 1 / height)
    levels.forEach((level, i) => level.setSize(Math.max(2, width >> i + 1), Math.max(2, height >> i + 1)))
  })

  land.draw = () => {
    renderer.setRenderTarget(frame)
    renderer.render(scene, camera)
    // Down: each page takes the one before it.
    levels.forEach((level, i) => {
      shrinking.uniforms.first.value = i ? 0 : 1
      pass(shrinking, level, i ? levels[i - 1] : frame)
    })
    // Up: add every small, wide glow to the next larger one.
    renderer.autoClear = false
    for (let i = levels.length - 1; i > 0; i--) pass(growing, levels[i - 1], levels[i])
    renderer.autoClear = true
    pass(developing, null)
  }
}

// From here on the recipe of the land is finished.
export function addEverything(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addMeadow(land)
  addTrees(land)
  addForest(land)
  addBuildings(land)
  addSky(land)
  addMountains(land)
  addGrain(land)
  addToon(land)
  addWater(land)
  addLens(land)
}

export const build = addEverything
