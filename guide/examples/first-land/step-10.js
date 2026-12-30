// Step 10: water. It is four things at once: a mirror, a window, a colour and foam.
import * as T from 'three'
import {noise, dice} from './common.js'
import {addGround, lookout, height, EXTENT, ISLAND} from './step-2.js'
import {addLight, addStones, SUN, HAZE} from './step-3.js'
import {paintGround, addGrain} from './step-4.js'
import {addToon} from './step-5.js'
import {addMeadow} from './step-6.js'
import {addTrees, addForest} from './step-7.js'
import {addBuildings} from './step-8.js'
import {addSky, addMountains} from './step-9.js'

// A chart of the lake: how deep is it at every place? The shader reads it like a picture.
function depthChart() {
  const n = 384, data = new Uint16Array(n * n)
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const depth = -height(((i + .5) / n - .5) * EXTENT, ((j + .5) / n - .5) * EXTENT)
    data[j * n + i] = T.DataUtils.toHalfFloat(depth)     // half floats can be smoothed on every device
  }
  const chart = new T.DataTexture(data, n, n, T.RedFormat, T.HalfFloatType)
  chart.magFilter = chart.minFilter = T.LinearFilter
  chart.needsUpdate = true
  return chart
}

// The slopes of many crossing waves in one picture that repeats without a seam.
function waveSlopes() {
  const n = 256, data = new Uint8Array(n * n * 4)
  const roll = dice(9)
  const waves = Array.from({length: 34}, (_, k) => {
    // Whole numbers of waves across the picture, so that the edges fit.
    const angle = (roll() - .5) * 2, count = 4 + k * .8
    return {u: Math.round(Math.sin(angle) * count), v: Math.round(Math.cos(angle) * count), shift: roll() * 6.28, power: 1 / (3 + k * .5)}
  })
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let x = 0, y = 0, crest = 0
    for (const w of waves) {
      const a = (w.u * i + w.v * j) / n * 6.2832 + w.shift, c = Math.cos(a) * w.power * .16
      x += c * w.u; y += c * w.v; crest += Math.sin(a) * w.power
    }
    data.set([128 + 46 * x, 128 + 46 * y, 128 + 52 * crest, 255], (j * n + i) * 4)
  }
  const slopes = new T.DataTexture(data, n, n)
  slopes.wrapS = slopes.wrapT = T.RepeatWrapping
  slopes.magFilter = T.LinearFilter
  slopes.minFilter = T.LinearMipmapLinearFilter
  slopes.generateMipmaps = slopes.needsUpdate = true
  slopes.anisotropy = 8
  return slopes
}

export function addWater(land) {
  const {scene, renderer, lake} = land

  // The mirror: six pictures of the finished land, taken once from the middle
  // of the lake. Call this after everything else, or it will be missing in them.
  const eye = new T.Vector3(ISLAND.x - 2, 3, -10)
  const mirror = new T.WebGLCubeRenderTarget(1024, {type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter})
  const six = new T.CubeCamera(.5, 1500, mirror)
  six.position.copy(eye)
  lake.visible = false
  six.update(renderer, scene)
  lake.visible = true

  lake.material = new T.ShaderMaterial({
    uniforms: {
      time: land.time, noiseMap: {value: noise}, slopes: {value: waveSlopes()}, chart: {value: depthChart()},
      mirror: {value: mirror.texture}, eye: {value: eye}, sun: {value: SUN}, haze: {value: new T.Color(HAZE)}
    },
    vertexShader: `
      varying vec3 place;
      void main() {
        place = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.);
      }`,
    fragmentShader: `
      varying vec3 place;
      uniform float time;
      uniform sampler2D noiseMap, slopes, chart;
      uniform samplerCube mirror;
      uniform vec3 eye, sun, haze;

      float depthAt(vec2 p) {
        vec2 uv = p / ${EXTENT.toFixed(1)} + .5;
        vec2 edge = step(vec2(0.), uv) * step(uv, vec2(1.));
        return mix(7., texture2D(chart, uv).r, edge.x * edge.y);
      }

      void main() {
        vec2 p = place.xz;
        vec3 view = normalize(cameraPosition - place);
        float away = distance(cameraPosition, place);
        float depth = depthAt(p);

        // 1. Ripples. Three sizes run in different directions.
        vec3 a = texture2D(slopes, p * .017 + vec2(.004, -.013) * time).xyz - .5;
        vec3 b = texture2D(slopes, mat2(.8, .6, -.6, .8) * p * .045 + vec2(-.012, -.019) * time).xyz - .5;
        vec3 c = texture2D(slopes, mat2(.6, -.8, .8, .6) * p * .13 + vec2(.02, .031) * time).xyz - .5;
        vec2 slope = a.xy * .5 + b.xy * .34 + c.xy * .2;
        float crest = .5 + a.z * .7 + b.z * .5;
        // Calm near the bank and far away. Far ripples would only flicker.
        float calm = mix(.28, .06, smoothstep(20., 220., away)) * mix(.45, 1., smoothstep(0., 2.5, depth));
        vec3 normal = normalize(vec3(-slope.x * calm, 1., -slope.y * calm));

        // 2. The mirror. The pictures were taken from ONE place. Ask where the
        // ray would meet a wall 62 m around that place, and look there.
        vec3 ray = reflect(-view, normal);
        ray.y = abs(ray.y);
        vec3 from = place - eye;
        float along = dot(from, ray), room = 62. * 62. - dot(from, from);
        float reach = max(-along + sqrt(max(along * along + room, 0.)), 0.);
        vec3 reflection = textureCube(mirror, from + ray * reach, 1.).rgb;
        // Outside of that wall only the misty feet of the mountains are left to see.
        reflection = mix(reflection, haze, smoothstep(44., 66., length(from)));

        // 3. The window. Looking down you see the bed, colder and darker with depth.
        vec2 below = p - view.xz / max(view.y, .35) * depth * .5 + slope * .5;
        float bedDepth = max(depthAt(below), 0.);
        float grain = texture2D(noiseMap, below * .06).r;
        vec3 bed = vec3(.66, .56, .34) * (.7 + .5 * grain);
        // Light nets on the bed: two layers of puffs, only where they meet.
        float net = texture2D(noiseMap, below * .09 + slope * .12 + time * .006).b * texture2D(noiseMap, below * .11 - time * .005).b;
        bed += vec3(.5, .6, .4) * smoothstep(.42, .75, net) * .5;
        vec3 body = mix(vec3(.045, .46, .47), vec3(.006, .15, .31), smoothstep(.6, 6., depth + 2.5 * (texture2D(noiseMap, p * .006).r - .5)));
        body += vec3(.01, .07, .08) * (crest - .5);
        // exp() is how water takes light away: the same share with every metre.
        vec3 color = mix(body, bed * vec3(.72, .95, .88), exp(-1.15 * bedDepth));

        // Flat views mirror, steep views look inside. This is Fresnel's rule.
        float grazing = 1. - max(dot(view, normal), 0.);
        color = mix(color, reflection, .05 + .72 * pow(grazing, 4.5));

        // 4. Foam. A line at the bank and a second one that rolls in,
        // both torn by noise.
        float tear = texture2D(noiseMap, p * .16 + slope * .1 + time * .01).r;
        float line = 1. - smoothstep(.02, .16, depth + .16 * (tear - .5));
        float wave = fract(depth * .8 + time * .09 + .4 * tear);
        float rolling = smoothstep(.80, .92, wave) * (1. - smoothstep(.92, 1., wave)) * (1. - smoothstep(.5, 1.7, depth));
        float foam = clamp(line * smoothstep(.25, .5, tear) + .55 * rolling * smoothstep(.4, .65, tear), 0., 1.);
        color = mix(color, vec3(.86, .95, .95), .8 * foam);

        // The sun breaks into sparks on the crests.
        float spark = pow(max(dot(ray, sun), 0.), 420.) * smoothstep(.5, .75, crest);
        color += vec3(1., .88, .62) * spark * 5.;

        color = mix(haze, color, exp(-pow(away * .0021, 2.)));
        gl_FragColor = vec4(color, 1.);
        #include <colorspace_fragment>
      }`
  })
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
  addWater(land)
}
