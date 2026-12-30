const {sin,cos,hypot}=Math
function ramp(a,b,t){
  const f=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return f*f*(3-2*f)
}
const sites=[
  {x:-33,z:51,name:'The Shell Garden',by:'The hatchling',line:'A shell taps back when I brush it with my fingers.',note:'',look:{x:-38,z:53.6},pitch:-.18},
  {x:-71,z:-12,name:'The Brooding Cliffs',by:'The dam',line:'A bronze dragon lifts a wing to let me pass.',note:'',look:{x:-77,z:-11},pitch:.02},
  {x:2,z:-87,name:'The Singing Vent',by:'The mountain',line:'The mountain is breathing in time with the great wings.',note:'',look:{x:7,z:-92},pitch:.14},
  {x:72,z:-3,name:'Ashwing Roost',by:'The courier',line:'A scrap of paper is caught on a folded wing.',note:'',look:{x:78,z:-2},pitch:-.035},
  {x:14,z:38,name:'The Elder’s Threshold',by:'The white elder',line:'Two eyes open in the rising heat.',note:'',look:{x:0,z:-17},pitch:.53}
]
function raw(x,z){
  const d=hypot(x,z+17),a=d+.96*sin(.24*x+.16*z)+1.12*cos(.33*z-.24*x)
  const v=sin(x*.13+z*.06)+1.2*cos(z*.15-x*.04)+.59*sin(x*.245-z*.23)
  const south=ramp(-48,64,z)
  const level=6.7+.47*Math.max(0,d-54)+9.2*south+v+.11*cos(.56*x-.47*z)
  return -3+(3+level)*ramp(43,52,a)*(1-ramp(107,116,a))
}
function height(x,z){
  let h=raw(x,z)
  // A shallow viewing shelf at the trailhead keeps the following camera
  // above the rock while framing the elder's face and the nearby hatchlings.
  if(z>72)h-=(h-raw(x,72))*.69*(1-ramp(5.8,18,hypot(x,z-72)))
  for(const p of sites){
    const d=hypot(x-p.x,z-p.z)
    if(d<19)h+=(raw(p.x,p.z)-h)*(1-ramp(5.8,19,d))
  }
  return h
}
export const realm={
  name:'Dragonfall Caldera',subtitle:'The Cinder Rim',land:'The Nesting Ring',east:'Ashwing Ridge',water:'The Molten Heart',
  homeAction:'Return to the rim',startPitch:.125,
  intro:'Every dragon in the caldera returns here to lay its eggs. In the lake of fire below, a white elder keeps watch.',
  epilogue:'',
  sites,roads:[
    [5,0,[-10,63],[-21,56]],
    [0,1,[-48,42],[-60,26],[-69,7]],
    [1,2,[-70,-30],[-61,-52],[-41,-73],[-18,-83]],
    [2,3,[27,-83],[52,-65],[68,-48],[74,-24]],
    [3,4,[64,12],[52,24],[33,35]],
    [4,5,[10,50],[4,59]],
    [0,4,[-18,44],[-2,42]]
  ],
  height,fog:[0xe79088,.0037],sun:[0xffdac0,2.05],hemi:[0xc5d9ff,0xff855b,1.52],
  ride:['Fly over the crater','Meet the elder','The great migration','The white elder'],action:'Call the dragons'
}
