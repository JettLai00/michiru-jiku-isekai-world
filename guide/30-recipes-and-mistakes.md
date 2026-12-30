# 30. Recipes and mistakes

The page to open when something looks wrong, or when you want a short answer. The first part finds the cause by what you see. The second part holds small recipes. Each points to the chapter that explains the reason.

![A camp under the stars with a lit tent, a fire and an old pine](images/land-stars.jpg)

**In short**

- Look first, then change one thing.
- When the whole picture is wrong, look at haze, sky light and exposure before you touch a material.
- When one thing is wrong, look at its normals, then its material, then its place.
- When it is slow, count draw calls, triangles and pixels before you guess.

## First aid

Do these in order. Most problems show themselves by step 4.

1. **Read the console.** A broken shader prints one long message. The first line that starts with `ERROR` names the line of the shader.
2. **Look from another side.** Fly behind the thing. Half of all "light problems" are faces that are turned the wrong way.
3. **Take the picture apart.** In the explorer press **L**. The step where the problem goes away tells you which part causes it.
4. **Show the raw value.** In a shader, end with `gl_FragColor=vec4(vec3(value),1.);` and look at the number as a grey tone. For normals: `vec4(normal*.5+.5,1.)`.
5. **Make it small.** Put only this one thing into an empty scene. Is it still wrong?
6. **Undo.** Two repairs that failed are a sign that you do not know the cause yet. Take them back before you try a third.

Three lines for the console of the explorer:

<!-- code: example -->
```js
// How much is drawn right now?
console.log(explorer.world.stats.calls, explorer.world.stats.triangles)
// Where am I, and how high is the ground here?
console.log(explorer.hero.x, explorer.hero.z, explorer.ground(explorer.hero.x, explorer.hero.z))
// What stands in this land? Every part has a name.
explorer.world.scene.traverse(part => part.isMesh && console.log(part.name))
```

## What do you see?

### The picture as a whole

| What you see | Likely cause | Chapter |
| --- | --- | --- |
| Everything looks like plastic | Plain colours, no grain, no coloured shadow | [6](06-painted-surfaces.md) |
| The world looks like a model on a table | No haze, no foreground | [5](05-light-and-shadow.md), [18](18-camera-and-composition.md) |
| Flat, although there is a sun | The sun stands behind the camera, or the sky light is too strong | [5](05-light-and-shadow.md) |
| Shadows are black or dirty grey | Sky and ground light have no colour | [5](05-light-and-shadow.md) |
| A hard line where the land meets the sky | Haze and horizon have different colours | [5](05-light-and-shadow.md), [11](11-skies-clouds-and-weather.md) |
| Too pale or too dark everywhere | sRGB applied twice, or not at all | [7](07-the-final-picture.md) |
| Everything glows, or nothing does | The glow threshold, or a target without HDR | [7](07-the-final-picture.md) |
| Stripes in a clear sky | Too few steps of colour. Add a trace of noise | [7](07-the-final-picture.md) |
| Pretty things everywhere, and still weak | No hero, or two of them | [18](18-camera-and-composition.md) |

### One thing in it

| What you see | Likely cause | Chapter |
| --- | --- | --- |
| It floats | Its height was typed in, or it has no contact shade | [4](04-ground-and-paths.md), [5](05-light-and-shadow.md) |
| It flickers when you move | Two surfaces in the same place | [13](13-buildings-and-props.md) |
| It sparkles far away | A pattern finer than a pixel | [8](08-materials-without-images.md) |
| Its pattern slides while it moves | The pattern is fixed to the world | [8](08-materials-without-images.md) |
| Long streaks on its sides | The noise is read from above only | [6](06-painted-surfaces.md) |
| Its light is plain and smooth, unlike the rest | It was added after the shared light | [2](02-how-it-is-built.md) |
| It wears the pattern of something else | Two shaders share one program | [6](06-painted-surfaces.md) |
| A tree looks like a pile of cards | Every card has its own normal | [9](09-grass-trees-and-flowers.md) |
| Leaves have dark rims | Clear pixels are black | [8](08-materials-without-images.md) |
| Water like blue plastic | No depth colour, no Fresnel | [10](10-water.md) |
| Smoke with square holes | The cards write their depth | [12](12-fire-lanterns-and-floating-things.md) |
| It disappears at the edge of the screen | The shader moves it out of its box | [20](20-fast-on-every-device.md) |
| A house looks like cardboard | Edges and windows have no thickness | [13](13-buildings-and-props.md) |

### Movement

| What you see | Likely cause | Chapter |
| --- | --- | --- |
| It is faster on a new screen | A fixed step for each frame | [2](02-how-it-is-built.md), [21](21-walking-flying-and-touch.md) |
| You run through a wall when it stutters | One large step | [21](21-walking-flying-and-touch.md) |
| You stick to walls | A blocked step is dropped as a whole | [21](21-walking-flying-and-touch.md) |
| Feet slide | The walk runs by the clock, not by the way | [15](15-animals-creatures-and-giants.md), [22](22-characters.md) |
| A giant looks small | It moves too fast | [15](15-animals-creatures-and-giants.md) |
| Everything sways like jelly | One wave for all, and the roots move too | [9](09-grass-trees-and-flowers.md) |
| A spell is pretty and has no force | Nothing slows down before the hit | [17](17-spells-and-effects.md) |
| The camera shivers near trees | In and out at the same speed, one limit for both | [18](18-camera-and-composition.md) |

### Speed

| What you see | Likely cause | Chapter |
| --- | --- | --- |
| It stands still when something appears | Its shader is prepared at that moment | [20](20-fast-on-every-device.md) |
| It stands still when a lamp is lit | The number of lights changed | [5](05-light-and-shadow.md), [20](20-fast-on-every-device.md) |
| Good on the laptop, slow on the phone | Too many pixels | [20](20-fast-on-every-device.md) |
| Slower with every land you visit | Something is never given back | [2](02-how-it-is-built.md), [20](20-fast-on-every-device.md) |
| Slow only inside smoke or light | Large see-through cards on top of each other | [12](12-fire-lanterns-and-floating-things.md) |

## Recipes

### Give a dull scene depth in ten minutes

1. Set the background and the fog to the same colour, taken from the sky near the horizon.
2. Raise the fog until the farthest thing is nearly gone and the hero keeps its colour.
3. Put something near and dark at one edge of the picture: a branch, an arch, a post.
4. Move the sun so that it shines from ahead and to the side.
5. Turn the sky light down until shadows are clearly visible, and give it a cool colour above and a warm one below.

### Choose colours for a new land

1. Pick the colour of the **air** first. It touches everything.
2. Pick the **shadow** as its darker, stronger relative: violet for warm air, deep blue for cold air.
3. Pick the **sun** opposite to the shadow: warm against cool.
4. Allow **one** loud colour, and give it to the hero or to what the player should find.
5. Look at the picture in grey (`saturation: 0`). Hero and background must still be different.

### Make a wall look built, not modelled

1. Rows of blocks, every second row moved by half a block.
2. A tone of its own for each block.
3. A dark joint, and a light upper edge.
4. Streaks under every sill, moss at the foot, chips at the corners.
5. Edges that stand out: plinth, sill, cornice.

### Scatter things so that it looks natural

1. A fixed seed.
2. Groups, not an even rain: choose a few centres and place things around them.
3. A rule for each kind: near water, on flat ground, away from the path.
4. Three sizes: a few large, more medium, many small.
5. Turn and tint each one a little.
6. Keep the first view and the path free.

### Put a new object into a land of this project

<!-- code: example -->
```js
import * as T from 'three'

// Inside enrich(world) of a file in src/scenes/
function milestone(world, x, z) {
  const stone = new T.Mesh(
    new T.CylinderGeometry(0.22, 0.3, 1.1, 7),
    new T.MeshLambertMaterial({ color: 0xb9b2a4 })
  )
  stone.name = 'Milestone'
  // Ask for the height. Sink the foot a little, so that it never floats on a slope.
  stone.position.set(x, world.ground(x, z) + 0.45, z)
  stone.rotation.y = x * 7.3
  stone.castShadow = stone.receiveShadow = true
  world.scene.add(stone)
  // Solid for the player, one metre high.
  world.block(x, z, 0.3, 1)
}
```

The shared light, the toon bands, the haze and the ink come by themselves.

### Make something glow without a lamp

1. Give the material a colour brighter than white, for example `color.multiplyScalar(2)` on a `MeshBasicMaterial`. It needs the HDR picture of [chapter 7](07-the-final-picture.md).
2. Paint a warm, soft ring on the ground and the wall beside it. That sells the light more than the lamp does.
3. Let it breathe: a slow wave, a little different for each lantern.
4. Keep real point lights for one or two places in a land.

### Turn it down for a phone

1. Fewer pixels first. Nobody sees it as quickly as missing trees.
2. Then half of the grass, at half the distance.
3. Then contact shade and the highest quality of clouds.
4. Never the haze, the shadow colour or the film curve. They are the look, and they cost next to nothing.

## Ten rules worth a note on the wall

1. Silhouette before detail.
2. One height function for feet, plants, props and map.
3. Shadows have a colour.
4. The air has a colour, and the sky ends in it.
5. No large surface is one flat colour.
6. One light and one lens for the whole world.
7. Chance only with a seed.
8. Everything touches the ground.
9. Move things in the shader, not in the loop.
10. Look at it from where the player stands, on the device the player has.

**Next:** [31. Words](31-words.md)
