// The script of the film "Lake Aster from an empty scene": which file makes
// which thing, when it is put into the land, and where the camera is then.
// match: how the names of its meshes begin. groups: the group they hang in.
export const aster={
  // The last card. The size is counted from the files, the screenshot was measured: Full HD, PNG.
  weight:['the 13 files that build this scene','One screenshot of it is 4.2 MB, 17 times as much'],
  title:'Lake Aster',seconds:37.4,tags:29.2,all:true,fog:.25,eye:{x:1.5,z:79},
  steps:[
    {name:'An empty scene',note:'no model files, no pictures',from:0,to:1.7,at:[0,0,0],file:'src/world.js'},
    {name:'The ground',hide:true,note:'one function knows every height',file:'src/scenery/meadow.js',match:['Walking surface'],grow:'rise',wave:.5,from:1.8,to:4.1,at:[0,37,72]},
    {name:'Mountains, far woods, floating rocks',short:'Mountains',last:[-250,46,-250],file:'src/scenery/horizon.js',match:['Mountains','Far shore','Hanging isles','Forest on the far shore'],grow:'rise',wave:.3,from:4.3,to:6.5,at:[-150,100,-150]},
    {name:'The lake',file:'src/scenery/lake.js',match:['Lake'],grow:'flood',from:6.7,to:8,at:[30,0,-105]},
    {name:'The castle',file:'src/scenery/citadel.js',match:['Cloudcourt','Crown Quay','Water gate','Sunlit passage'],grow:'pieces',wave:.84,from:8.3,to:12.3,at:[-62,88,-212]},
    {name:'The bridge',file:'src/scenery/citadel.js',match:['Crossing'],grow:'pieces',wave:.84,from:12.5,to:14.3,at:[72,29,-205]},
    {name:'Windmills and fences',short:'Windmills',file:'src/scenery/nearlands.js',match:['Dawnrise','Canvas and red reef','Verge foliage','Field poppies','Amber skippers'],grow:'pieces',wave:.8,from:14.6,to:16.8,at:[-19,27.4,36]},
    {name:'Old stone gates',file:'src/scenery/relics.js',groups:['The Watcher’s Arch','Violet Hollow','Five Seats','Moonwell Shore','The First Meridian'],grow:'pieces',wave:.7,from:16.9,to:18.2,at:[-12,26.4,40]},
    {name:'Trees',file:'src/scenery/grove.js',match:['Maple'],grow:'sprout',wave:.55,from:18.4,to:20.2,at:[6.5,41.5,64],last:[6.5,42,64]},
    {name:'Flowers and stones',short:'Flowers',hide:true,file:'src/scenery/meadow.js',match:['Trail gravel','Boulders','Meadow'],grow:'sprout',wave:.55,from:20.4,to:21.8,at:[-1,35.2,69]},
    {name:'Grass',last:[-6,34.9,66],file:'src/scenery/turf.js',match:['Windward grass'],grow:'sprout',wave:.3,from:21.9,to:22.9,at:[-.4,35.7,70.6]},
    {name:'Wheat, walls, reeds and a pier',short:'Wheat fields',file:'src/scenes/aster.js',groups:['Lake Aster • art'],grow:'sprout',wave:.6,rest:true,from:23,to:24.3,at:[24,16,24]},
    {name:'Paint',title:'Coloured shadows, soft steps',file:'src/cast/toon.js',from:24.6,to:27,at:[-20,24,20]},
    {name:'Light',title:'Sunlight, relief, cloud shade',file:'src/cast/sunlight.js',from:26.8,to:28,at:[10,22,20]},
    {name:'Air',title:'Glow, light shafts, the final picture',file:'src/real/lens.js',from:27.8,to:29,at:[-60,60,-120]}
  ],
  // Seconds, where the camera is, what it looks at.
  camera:[
    [0,[150,118,190],[0,-4,0]],[2.2,[128,96,186],[0,6,6]],[4.2,[88,74,168],[-6,24,0]],[6.4,[52,66,132],[-50,34,-120]],[8.1,[24,62,40],[-20,10,-120]],
    [9.6,[6,36,-52],[-60,42,-212]],[12.2,[-14,44,-66],[-60,56,-212]],[14,[-26,30,-70],[46,24,-205]],[15.7,[1,34.5,63],[-16,28.5,34]],[17.6,[-4,28.6,50],[-12,24.2,39]],
    [19.4,[-1.5,41.5,83],[0,36,52]],[21.2,[.6,38.6,76.5],[-3,36.6,66]],[22.6,[.9,38.4,75.2],[-1,36.8,68]],[23.8,[-3,42.5,70],[9,20,14]],[25.8,[1.4,39.8,80],[-14,33,20]],[32.6,[.4,40.4,71.5],[-24,28,-50]],[37.4,[.3,40.8,69.8],[-24,28,-50]]
  ]
}
// The same for one creature. parts: the kinds of surface that belong together
// in stag.js, in the order in which they are put on.
export const stag={
  title:'The Hollow Stag',file:'src/adventure/faded/stag.js',seconds:21,far:210,
  steps:[
    {name:'Bones',note:'21 points, each with a name and a place',from:.6,to:2.2,at:[0,1.5,-.4]},
    {name:'Body, neck and head',note:'soft lumps, melted into one skin',kinds:[0],from:2.6,to:4.4,at:[.12,1.75,.1]},
    {name:'Legs',note:'four strokes, thick at the joints',kinds:[10],from:4.4,to:6.2,at:[.14,.7,.38]},
    {name:'Ears',note:'two leaves',kinds:[9],from:6.2,to:8,at:[.25,2.27,.74]},
    {name:'Antlers',note:'ten strokes that curl at the end',kinds:[11],from:8,to:9.8,at:[.46,2.8,.52]},
    {name:'Mane and tail',note:'single locks, one over the other',kinds:[3],from:9.8,to:11.6,at:[0,1.95,.35]},
    {name:'A star in its ribs',note:'the only thing it has left',kinds:[12],from:11.6,to:13.4,at:[0,1.45,-.05]},
    {name:'Colours and an ink line',note:'worked out in the shader',from:13.6,to:15.4,at:[.12,1.6,.4]},
    {name:'Life',title:'It walks, it draws back, it runs',note:'one pose function, no animation file',from:15.6,to:19.6,at:[0,2.2,.6]}
  ]
}
// One spell, the Sun. age: [second of the film, age of the spell]. At second 10 it
// has just struck, and there it stands almost still for nearly nine seconds.
const light='src/adventure/light/'
export const sun={
  title:'The Sun, one spell',file:light+'casts.js',seconds:29.8,tags:21.8,far:130,
  weight:['the 8 files that draw all seven spells','The Sun is one function in them, 40 lines long'],
  age:[[1.4,0],[3.4,.3],[5.4,.55],[7.2,.86],[8.9,1.05],[9.3,1.15],[10,1.31],[18.7,1.43],[21.2,3.4]],again:21.9,
  // It is taken apart, and comes back piece by piece. shown: when each list returns.
  apart:[10.1,10.6],shown:{petals:12.1,crystals:12.1,motes:13.5,strokes:13.5,washes:14.9},dye:[16.2,17.2],land:[19,21.4],
  steps:[
    {name:'An empty stage',file:'src/adventure/magic.js',note:'starts every spell and runs its clock',from:.4,to:1.5,at:[0,.1,0]},
    {name:'A small sun',file:light+'motes.js',from:1.6,to:3.4,at:[0,7.6,-3.2]},
    {name:'Threads of light',file:light+'strokes.js',from:3.4,to:5.3,at:[-3.6,8.2,-3.2],left:true,far:90},
    {name:'The circle',file:light+'washes.js',from:5.3,to:7.2,at:[-4.7,.1,0],left:true,far:90},
    {name:'It holds its breath',file:light+'casts.js',note:'the timing: the Sun is 40 lines in here',from:7.2,to:9.1,until:9.2,at:[0,7.6,-3.2]},
    {name:'Dome, waves and pillar',file:light+'shells.js',from:10.6,to:12,at:[0,5.6,0],far:300},
    {name:'Flames',file:light+'solids.js',from:12,to:13.4,at:[0,2.4,0],far:300},
    {name:'Flash and sparks',file:light+'motes.js',from:13.4,to:14.8,at:[0,3.6,0],far:300},
    {name:'Glowing cracks',file:light+'washes.js',from:14.8,to:16.1,at:[0,.2,0],far:340},
    {name:'Colours',file:light+'ink.js',from:16.1,to:18,until:18.7,at:[0,5.2,0],far:300},
    {name:'The same spell at full speed',file:light+'casts.js',note:'3.4 seconds from the first light to the last',from:21.5,to:23.2,at:[0,7.6,-3.2]}
  ]
}
