// Step 9: a sky with banks of cloud, and mountains whose feet stand in mist.
import * as T from 'three'
import {noise, noiseAt, smooth, patch, declare} from './common.js'
import {addGround, lookout} from './step-2.js'
import {addLight, addStones, SUN, HAZE} from './step-3.js'
import {paintGround, addGrain, worldTools} from './step-4.js'
import {addToon} from './step-5.js'
import {addMeadow} from './step-6.js'
import {addTrees, addForest} from './step-7.js'
import {addBuildings} from './step-8.js'

// ---------------------------------------------------------------- the dome
export function addSky(land) {
  const material = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: {time: land.time, noiseMap: {value: noise}, sun: {value: SUN}, haze: {value: new T.Color(HAZE)}},
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        // Only the turn of the camera counts, not its place: nobody reaches the sky.
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform float time;
      uniform sampler2D noiseMap;
      uniform vec3 sun, haze;

      // How deep inside a cloud is this point of the sky? Below 0 is clear air.
      // at.x goes once around the horizon from 0 to 1, at.y is the height.
      float cloud(vec2 at) {
        float drift = time * .0002;
        // The upper edge of the bank rises and falls along the horizon.
        float top = .02 + .31 * smoothstep(.42, .78, textureLod(noiseMap, vec2(at.x * 2. + .55 + drift, .37), 0.).r);
        vec2 q = vec2(at.x * 6. + drift * 3., at.y * 1.6);
        float puffs = textureLod(noiseMap, q, 0.).b * .55
                    + textureLod(noiseMap, q * 2. + .31, 0.).b * .28
                    + textureLod(noiseMap, q * 5. + .17, 0.).b * .11
                    + textureLod(noiseMap, q * 11., 0.).r * .06;
        return (top - at.y) * 3. + (puffs - .62) * 1.3;
      }

      void main() {
        vec3 d = normalize(ray);
        float up = max(d.y, 0.);

        // Pale at the horizon, deep blue above.
        vec3 color = mix(haze, vec3(.06, .34, .86), smoothstep(.01, .17, up));
        color = mix(color, vec3(.01, .13, .55), smoothstep(.12, .7, up));

        // Thin streaks, very high. Dividing by the height lays them on a flat ceiling.
        vec2 ceiling = d.xz / (up + .16);
        float streak = texture2D(noiseMap, ceiling * vec2(.05, .19) + time * .0005).r;
        color = mix(color, vec3(.86, .94, 1.), .5 * smoothstep(.5, .85, streak) * smoothstep(.1, .3, up));

        // A pale moon by day: a disc that is brightest at its rim.
        float moon = length(d - normalize(vec3(.40, .185, -1.))) / .085;
        float disc = 1. - smoothstep(.985, 1.01, moon);
        color = mix(color, vec3(.80, .93, 1.), disc * (.12 + .62 * pow(min(moon, 1.), 7.)));

        // The bank of cloud. A second look a little nearer to the sun tells
        // whether there is more cloud in the way: then this side is in shade.
        vec2 at = vec2(atan(d.x, -d.z) / 6.2832 + .5, d.y);
        float here = cloud(at);
        float toSun = cloud(at + vec2(-.008, .026));
        float cover = smoothstep(0., .04, here);
        float light = smoothstep(-.12, .22, here - toSun);
        vec3 white = mix(vec3(.42, .58, .82), vec3(1.12, 1.06, .97), light);
        // Its foot melts into the haze.
        white = mix(haze, white, smoothstep(.0, .13, up));
        color = mix(color, white, cover * .97);

        // The air glows around the sun.
        float glow = max(dot(d, sun), 0.);
        color += vec3(1., .82, .52) * (.22 * pow(glow, 12.) + 3. * smoothstep(.9993, .9997, glow));

        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`
  })
  const dome = new T.Mesh(new T.SphereGeometry(1200, 32, 20), material)
  dome.name = 'Sky'
  dome.frustumCulled = false
  dome.renderOrder = -1
  land.scene.add(dome)
}

// ----------------------------------------------------------- the mountains
// A ring around the land. Noise folded in the middle gives sharp ridges.
export function addMountains(land) {
  const around = 360, deep = 22, points = [], index = []
  const ridge = (u, v) => 1 - Math.abs(2 * noiseAt(u, v) - 1)
  for (let j = 0; j <= deep; j++) for (let i = 0; i <= around; i++) {
    const turn = i / around, across = j / deep, r = 390 + 330 * across
    const x = Math.sin(turn * 2 * Math.PI) * r, z = -Math.cos(turn * 2 * Math.PI) * r
    const big = ridge(x * .0011 + .13, z * .0011 + .4), small = ridge(x * .0043, z * .0043 + .2)
    const chain = smooth(0, .55, across) * smooth(1.15, .7, across)
    points.push(x, -6 + 128 * chain * (big ** 2 * .72 + .2 * small + .05 * ridge(x * .013, z * .013)), z)
    if (i && j) {
      const k = points.length / 3 - 1, below = k - around - 1
      index.push(below - 1, below, k - 1, below, k, k - 1)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setIndex(index)
  shape.computeVertexNormals()
  const material = new T.MeshLambertMaterial({fog: false})
  material.userData.noGrain = true
  patch(material, 'mountains', shader => {
    shader.uniforms.noiseMap = {value: noise}
    shader.uniforms.haze = {value: new T.Color(HAZE)}
    declare(shader, 'fragmentShader', worldTools + 'uniform vec3 haze;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `
        vec3 far = worldPlace();
        float level = toWorld(vNormal).y;
        float rough = texture2D(noiseMap, far.xz * .012 + far.y * .006).r;
        // Snow lies high up and where the rock is not too steep.
        float snow = smoothstep(44., 74., far.y + 30. * (rough - .5) + 40. * (level - .62));
        diffuseColor.rgb = mix(vec3(.10, .19, .29) * (.7 + .6 * rough), vec3(.92, .96, 1.), snow);`)
      // Mist fills the valleys: thick at the lake, thin at the peaks.
      .replace('#include <tonemapping_fragment>', `
        gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, mix(.96, .26, smoothstep(-5., 70., far.y)));
        #include <tonemapping_fragment>`)
  })
  const mesh = new T.Mesh(shape, material)
  mesh.name = 'Mountains'
  land.scene.add(mesh)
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
  addSky(land)
  addMountains(land)
  addGrain(land)
  addToon(land)
}
