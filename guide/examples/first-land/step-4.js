// Step 4: colour and grain from noise, fixed to the world.
import {noise, patch, after, declare} from './common.js'
import {addGround, lookout} from './step-2.js'
import {addLight, addStones} from './step-3.js'

// Small helpers for the fragment shader. vViewPosition points from the surface
// to the camera. Turned back into the world it tells where on earth a pixel is.
export const worldTools = `
  uniform sampler2D noiseMap;
  vec3 toWorld(vec3 v) { return (vec4(v, 0.) * viewMatrix).xyz; }
  vec3 worldPlace() { return cameraPosition - toWorld(vViewPosition); }
  // Look from above on flat ground and from the side at walls.
  vec2 flatten(vec3 p, vec3 n) {
    n = abs(n);
    return n.y > .55 ? p.xz : n.x > n.z ? p.zy : p.xy;
  }`

// ------------------------------------------------------------- the ground
export function paintGround(land) {
  patch(land.ground.material, 'ground', shader => {
    shader.uniforms.noiseMap = {value: noise}
    declare(shader, 'vertexShader', 'attribute float way; varying float vWay;')
    after(shader, 'vertexShader', 'begin_vertex', 'vWay = way;')
    declare(shader, 'fragmentShader', worldTools + 'varying float vWay;')
    after(shader, 'fragmentShader', 'color_fragment', `
      vec3 p = worldPlace();
      float steep = 1. - normalize(toWorld(vNormal)).y;
      float broad = texture2D(noiseMap, p.xz * .009).r;      // 110 m: meadows
      float middle = texture2D(noiseMap, p.xz * .047).g;     // 21 m: patches
      // 4 and 11 m: tufts. Two layers, one of them turned, hide the repetition.
      float fine = .5 * texture2D(noiseMap, p.xz * .093).r
                 + .5 * texture2D(noiseMap, mat2(.8, .6, -.6, .8) * p.xz * .24).g;

      vec3 grass = mix(vec3(.105, .235, .045), vec3(.27, .41, .065), smoothstep(.25, .75, broad * .55 + middle * .45));
      grass = mix(grass, vec3(.40, .43, .10), .55 * smoothstep(.56, .82, middle));
      grass *= .74 + .52 * fine;

      vec3 rock = mix(vec3(.22, .22, .25), vec3(.44, .41, .38), fine);
      vec3 color = mix(grass, rock, smoothstep(.25, .36, steep + .16 * (middle - .5)));

      vec3 sand = vec3(.68, .56, .34) * (.82 + .3 * fine);
      color = mix(sand, color, smoothstep(.5, 1.5, p.y + 1.5 * (middle - .5)));
      color *= mix(.6, 1., smoothstep(-.1, .45, p.y));       // wet at the waterline

      // The path: noise pushes its edge in and out, so it is never a clean stripe.
      float side = vWay + .9 * (fine - .5) + .7 * (middle - .5);
      vec3 earth = mix(vec3(.25, .17, .105), vec3(.44, .33, .215), smoothstep(.2, .8, fine));
      color = mix(color, color * vec3(.72, .68, .7), 1. - smoothstep(1.2, 2.2, side));
      color = mix(color, earth, 1. - smoothstep(.85, 1.2, side));
      diffuseColor.rgb = color;`)
  })
}

// ------------------------------------------------------- grain for all else
// Every surface gets spots of light and dark and a little relief. The relief is
// only an idea in the light: the normal leans, the shape stays as it is.
export function addGrain(land) {
  const done = new Set()
  land.scene.traverse(({material}) => {
    if (!material?.isMeshLambertMaterial || material.userData.noGrain || done.has(material)) return
    done.add(material)
    patch(material, 'grain', shader => {
      shader.uniforms.noiseMap = {value: noise}
      if (!shader.fragmentShader.includes('worldPlace()')) declare(shader, 'fragmentShader', worldTools)
      declare(shader, 'fragmentShader', `
        float bumps(vec3 p, vec3 n) {
          vec2 q = flatten(p, n);
          return texture2D(noiseMap, q * .067).r * .2 + texture2D(noiseMap, mat2(.8, .6, -.6, .8) * q * .43).g * .04;
        }`)
      after(shader, 'fragmentShader', 'normal_fragment_maps', `{
        vec3 p = worldPlace(), n = toWorld(normal);
        float away = length(vViewPosition), fade = 1. - smoothstep(40., 190., away);
        // How far does the surface move when we go one pixel right, one pixel up?
        vec3 right = dFdx(-vViewPosition), up = dFdy(-vViewPosition);
        // How much higher are the bumps there?
        float here = bumps(p, n);
        float riseRight = bumps(p + toWorld(right), n) - here;
        float riseUp = bumps(p + toWorld(up), n) - here;
        // Lean the normal away from the rise.
        vec3 a = cross(up, normal), b = cross(normal, right);
        float area = dot(right, a);
        normal = normalize(abs(area) * normal - sign(area) * fade * (riseRight * a + riseUp * b));

        float stain = texture2D(noiseMap, flatten(p, n) * .05).r;
        float grit = texture2D(noiseMap, flatten(p, n) * .9).g;
        diffuseColor.rgb *= .76 + .28 * stain + .2 * grit;
      }`)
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
}
