// Step 5: gather the light into painted steps.
import * as T from 'three'
import {noise, patch, declare} from './common.js'
import {addGround, lookout} from './step-2.js'
import {addLight, addStones} from './step-3.js'
import {paintGround, addGrain, worldTools} from './step-4.js'

// The two colours of the look: what shadows are dyed with, and the lit edge.
const SHADOW = new T.Color(0x8490cb), EDGE = new T.Color(0xffdc92)

// Walk through the finished scene once and teach every material the same light.
// Call it last. What is added later would keep the plain light.
export function addToon(land, strength = .8) {
  // Shared with every shader. Type land.toon.value = 0 into the console to compare.
  land.toon = {value: strength}
  const done = new Set()
  land.scene.traverse(({material}) => {
    if (!material?.isMeshLambertMaterial || done.has(material)) return
    done.add(material)
    patch(material, 'toon', shader => {
      Object.assign(shader.uniforms, {
        noiseMap: {value: noise}, time: land.time, strength: land.toon,
        shadowDye: {value: SHADOW}, edgeDye: {value: EDGE}
      })
      if (!shader.fragmentShader.includes('worldPlace()')) declare(shader, 'fragmentShader', worldTools)
      declare(shader, 'fragmentShader', `
        uniform float time, strength;
        uniform vec3 shadowDye, edgeDye;
        // A step from 0 to 1 at "edge". It is never sharper than one pixel,
        // or it would flicker in the distance.
        float band(float value, float edge, float soft) {
          float width = max(soft, min(.2, .7 * fwidth(value)));
          return smoothstep(edge - width, edge + width, value);
        }`)
      // opaque_fragment writes the finished light into the picture. Work on it before.
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `{
        vec3 p = worldPlace(), sunColor = directionalLights[0].color;
        float facing = dot(normal, directionalLights[0].direction);

        // Did the sun reach this pixel? Compare the light that came with the
        // light that would have come without any shadow.
        vec3 direct = reflectedLight.directDiffuse;
        vec3 full = diffuseColor.rgb * sunColor * max(facing, .02) * RECIPROCAL_PI;
        float reached = clamp(dot(direct, vec3(1.)) / dot(full, vec3(1.)), 0., 1.);

        // Shadows of clouds drift over the land.
        float cloud = 1. - .42 * smoothstep(.52, .72, texture2D(noiseMap, p.xz * .0042 + time * .0011).g);

        // Two steps instead of a slope. Noise makes their edge look brushed.
        float brush = facing + .16 * (texture2D(noiseMap, flatten(p, toWorld(normal)) * .15).r - .5);
        float lit = band(brush, .14, .03), bright = band(brush, .6, .03);
        float painted = .05 + .47 * lit + .42 * bright;
        direct *= mix(1., clamp(painted / max(.14, facing), .4, 1.7), strength) * cloud;

        // What the sun does not reach is dyed, not just dark.
        float shade = 1. - lit * smoothstep(.05, .4, reached) * cloud;
        vec3 light = direct + reflectedLight.indirectDiffuse;
        light *= mix(vec3(1.), mix(vec3(.66), vec3(1.2), shadowDye), strength * shade);

        // A thin warm line where a form turns away from you.
        float rim = 1. - band(clamp(dot(normal, normalize(vViewPosition)), 0., 1.), .2, .03);
        light += edgeDye * sunColor * rim * band(facing, -.1, .2) * strength * cloud * .07;
        outgoingLight = light + totalEmissiveRadiance;
      }
      #include <opaque_fragment>`)
    })
  })
}

export function build(land) {
  lookout(land)
  addGround(land)
  addLight(land)
  paintGround(land)
  addStones(land)
  addGrain(land)
  addToon(land)
}
