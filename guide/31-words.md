# 31. Words

Short explanations of the technical words in this guide.

| Word | What it means |
| --- | --- |
| **Additive blending** | Drawing something by adding its colour to what is behind it. Right for light and fire, wrong for smoke |
| **Aerial perspective** | Far things take on the colour of the air. In three.js: fog |
| **Alpha test** | Throwing away the pixels of a card that belong to the empty part, so that a square becomes a leaf |
| **Ambient occlusion, contact shading** | The soft darkness in corners and where things touch |
| **Band** | One of the few steps into which toon shading gathers the light |
| **Bloom, glow** | The soft shine around bright things, made by blurring the bright parts and adding them again |
| **Bounce** | Light that comes back from the ground |
| **Budget** | How many triangles and draw calls a part may use |
| **Bump, relief** | Making a flat surface catch the light as if it were rough |
| **Canvas texture** | A small picture that the program draws itself when the land opens |
| **Card** | A flat rectangle that carries a leaf, a flame or a puff of smoke |
| **Catmull-Rom curve** | A smooth line through a list of points. The paths are made with it |
| **Caustics** | The dancing net of light on the ground under water |
| **Depth texture** | A picture that stores how far away each pixel is |
| **Dispose** | Giving memory of the graphics card back. three.js does not do it by itself |
| **Dither** | A trace of noise that hides steps in smooth colours |
| **Draw call** | One order to the graphics card. Fewer orders, less work for the processor |
| **Exposure** | How bright the camera takes the picture |
| **Film curve, tone mapping** | Turning real brightness, which has no upper end, into what a screen can show |
| **Fragment shader** | The small program that decides the colour of each pixel |
| **Fresnel** | Surfaces mirror more when you look along them. Water at your feet is clear, far water is a mirror |
| **Grade** | The last change of colours over the whole picture |
| **HDR** | High dynamic range: a picture in which the sun may be brighter than white |
| **Height field** | A grid that stores how high the ground is |
| **Hemisphere light** | A light with one colour from above and one from below |
| **Instancing** | Drawing one shape many times with one order. All grass is made like this |
| **Level of detail** | A simpler version for things that are far away |
| **MCP** | A standard way to let an AI tool work inside another service, with your permission. ISEKAI ZERO has one, see [chapter 28](28-test-and-release.md#or-let-your-ai-do-it-the-isekai-zero-mcp) |
| **Merging** | Joining many still shapes into one, so that they need one draw call |
| **Noise** | A soft, irregular pattern without a visible repeat. The salt in every dish here |
| **Normal** | The direction in which a surface looks. It decides how the light falls on it |
| **onBeforeCompile** | The place where three.js lets you change the program of a ready-made material |
| **Post-processing** | Everything done to the picture after the scene is drawn |
| **Reduced motion** | A setting of the player: fewer flashes, no shaking, no floating camera |
| **Render target** | A picture the graphics card draws into instead of the screen |
| **Rim light** | A bright line along the edge of a shape that faces the light |
| **Seed** | The number from which a row of "random" numbers starts. The same seed gives the same land |
| **Shader** | A program that runs on the graphics card |
| **Shadow map** | A picture from the view of the sun. What the sun cannot see lies in shadow |
| **Telegraph** | The sign that shows an attack before it comes |
| **Terminator** | The line on a round thing where light turns into shadow |
| **Uniform** | A value that the program hands to a shader, such as the time |
| **Vertex colour** | A colour stored in the corners of a shape instead of in a picture |
| **Vertex shader** | The small program that decides where each corner stands. Wind is made here |
| **World space** | Positions in the land, not on the single thing. Patterns made with them never stretch and run on from one thing to the next |
| **Z-fighting** | Flicker where two surfaces lie in the same place |

**Back to:** [Contents](README.md)
