import * as T from 'three'

// Art direction in region order. Use linear tints in both material and lens
// shaders so the same accent reaches a sleeve, a leaf and a backlit ridge.
// [shadow pigment, sunlit edge, diffusion, contrast]
export const palettes=[
  [0x8490cb,0xffdc92,.19,1.10], // Aster
  [0xa368ab,0xffad56,.24,1.08], // Sunreach
  [0x6450bc,0x50ffed,.37,1.07], // Veil
  [0x748ece,0xffe1b0,.16,1.11], // Skysea
  [0x3458bf,0x57fff0,.29,1.09], // Deep
  [0x568add,0xffedb7,.16,1.09], // Cobalt
  [0x8182af,0xffd177,.2,1.13],  // Vale
  [0x5250a2,0x8bdcff,.42,1.06], // Starwatch
  [0x654193,0xff9461,.35,1.08], // Castle
  [0x755098,0xffb36b,.3,1.11],  // Caldera
  [0x834794,0xffb447,.32,1.10], // Lanternwick
  [0x4659a5,0x6beaff,.29,1.07], // Fjord
  [0x886abe,0xffb58d,.23,1.10], // Springs
  [0x6446a8,0x50f7dc,.34,1.08]  // Archive
]

export function pigments(region,style){
  const [cool,warm,glow,contrast]=palettes[region]
  return {
    toonPower:style,shadowDye:{value:new T.Color(cool)},rimDye:{value:new T.Color(warm)},
    diffusion:{value:glow},contrastGain:{value:contrast}
  }
}

export const toonUniforms=`
uniform float toonPower;
uniform vec3 shadowDye,rimDye;
// A minimum penumbra plus the pixel footprint avoids shimmer at a distance.
float celBand(float t,float center,float softness){
  float bandWidth=max(softness,min(.21,.72*fwidth(t)));
  return smoothstep(center-bandWidth,center+bandWidth,t);
}
`

// Partition sun-facing surfaces into three values in light space. Preserve
// the shadow map and local lamps by scaling the existing irradiance instead
// of replacing it. The grain and cloud mask move the terminator slightly.
export const landscapeToon=`
  vec3 rayKey=directionalLights[0].direction;
  float facingKey=dot(normal,rayKey);
  float incidence=facingKey+dWeather*.13-(1.-dCloud)*.51;
  float spread=mix(.16,.029,toonPower);
  float sunlit=celBand(incidence,.185,spread);
  float crown=celBand(incidence,.697,spread*.82);
  float stepped=.085+.475*sunlit+.384*crown;
  float lightScale=clamp(stepped/max(.135,facingKey),.38,1.78);
  float strength=toonPower*(1.-.49*smoothstep(52.,277.,length(vViewPosition)));
  float shelter=1.-sunlit*smoothstep(.016,.194,dLit);
  vec3 inShadow=mix(vec3(.64,.64,.74),vec3(1.13,1.14,1.19),shadowDye);
  vec3 pigment=mix(vec3(1.),inShadow,strength*shelter);
  vec3 lit=outgoingLight-totalEmissiveRadiance;
  lit+=reflectedLight.directDiffuse*dCloud*strength*(lightScale-1.);
  lit*=pigment;
  lit+=rimDye*strength*crown*dCloud*dLit*.056*diffuseColor.rgb;
  // Grazing highlights are narrow bands on the lit side of a silhouette.
  float edge=(1.-celBand(dFacing,.216,spread*.7))*celBand(facingKey,-.13,.17);
  lit+=rimDye*edge*strength*dCloud*(.022+.128*dLuma)*(.48+.52*dUp);
  float fleck=celBand(dGloss,.986,.009);
  lit+=directionalLights[0].color*dCloud*dLit*strength*.044*fleck;
  outgoingLight=totalEmissiveRadiance+max(lit,vec3(0.));
`
