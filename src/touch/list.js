// Everything in the world that can be pressed, and how it feels: what Michiru does
// (cast/gestures.js), what is heard (sounds/), how the light answers
// (adventure/light/touches.js), in which colour and how big in metres. The last one is
// where the thing is, seen from the middle of its keepsake.
// A new thing to press needs a line here. check-touch.js finds the ones without.
const row=(move,sound,way,tone,size=1,at)=>({move,sound,way,tone,size,at})
export const touches={
  // Lake Aster
  'Trace the notches':row('read','stone','stars',0x5fe0b8,.8,[-1.54,1.7,.4]),
  'Tune the crystal':row('pluck','crystal','notes','moon',1.2,[-2.16,2.2,0]),
  'Read the map in the ash':row('read','embers','flame','ember',1,[-2.17,.6,0]),
  'Turn the silver moon':row('turn','moon','wheel','dust',1.15,[1.95,2.36,.1]),
  'Trace the names':row('read','stone','stars','sun',1.6,[0,5.11,0]),
  // Sunreach
  'Ring the last bell':row('pull','lastbell','ring','sun',1.3,[0,3.7,.2]),
  'Read the oath':row('read','blade','stars','star',1.1,[-1.64,2.47,.2]),
  'Turn the hourglass':row('turn','sand','wheel','nova',.95,[2.55,2.76,-.55]),
  'Unfold the flight chart':row('read','wings','pages','star',1.4,[-2.6,2.2,.6]),
  'Touch the shadow':row('reach','sun','wheel','nova',1.8,[0,5.47,.4]),
  // The Veil
  'Follow the little lights':row('toss','fairy','stars','star',1,[0,3.81,.1]),
  'Tap out a rhythm':row('tap','drum','notes','rose',1.5,[-2.39,4.4,-.3]),
  'Pluck the moon harp':row('pluck','harp','notes','moon',1.2,[2.56,2,0]),
  'Light a second lamp':row('lift','lamp','flame','star',.95,[2.5,3.1,0]),
  'Read the ledger':row('read','pages','pages','moon',.8,[-2.7,1.1,.25]),
  // Skysea
  'Unwind a ribbon':row('pull','cloth','petals','star',1.3,[0,4.4,.2]),
  'Sound the horn':row('call','horn','ring','sun',1.2,[-2.15,4.28,1.6]),
  'Read the logbook':row('read','pages','pages','nova',.75,[2.2,1.05,.7]),
  'Turn the atlas':row('turn','gears','wheel','star',1.4,[-2.68,3.31,.2]),
  'Follow the five stars':row('lift','fairy','stars','sun',1.3,[0,5.46,.5]),
  // The Blue Deep
  'Brush the coral':row('pluck','bubbles','petals','rose',1.3,[-2,3.3,.6]),
  'Warm the pearl':row('reach','pearl','ring','moon',1,[-2.66,1.2,.3]),
  'Hold the helm':row('turn','helm','wheel','sun',1.1,[2.71,2.07,.5]),
  'Listen to the stones':row('listen','choir','notes','star',1.3,[2.84,4.2,0]),
  'Reach into the tide':row('reach','splash','splash','star',1.5,[0,5.29,.4]),
  // The Cobalt Line
  'Punch the ticket':row('tap','ticket','pages','nova',.75,[0,1,.6]),
  'Answer the whistle':row('call','whistle','ring','star',1.1,[.5,3.2,.3]),
  'Ring the salt bell':row('pull','saltbell','ring','sun',1.15,[0,2.1,0]),
  'Sort the letters':row('toss','pages','pages','rose',.9,[0,2,.7]),
  'Look through the lens':row('turn','scope','stars','star',1.1,[0,2.4,0]),
  // Crown Vale
  'Call the herd':row('call','herd','earth','nova',1.4,[0,2.4,0]),
  'Touch the tusk':row('reach','roots','earth','sun',1.15,[-.5,2.1,0]),
  'Ring the bells':row('pull','bells','ring','sun',1.25,[0,2.4,0]),
  'Look into the city':row('reach','fairy','stars','nova',1.1,[0,2.9,0]),
  'Listen at the roots':row('listen','roots','earth',0x7fdc6a,1.2,[0,2.5,0]),
  // Starwatch
  'Set the compass':row('turn','gears','wheel','sun',1.25,[0,2.69,.1]),
  'Light the lantern':row('lift','lamp','flame','star',1,[0,2.3,0]),
  'Read the sky':row('lift','scope','stars','dust',1.2,[0,2.5,0]),
  'Pour a fifth cup':row('pour','pour','splash','nova',.8,[0,1.6,0]),
  'Wish on a star':row('lift','wish','stars','star',1.4,[0,3,0]),
  // The Hollow Castle
  'Ring the mourning bell':row('pull','mourning','ring','moon',1.7),
  'Reach for the crown':row('lift','crown','wheel','moon',1.6),
  'Take the Crown of Dawn':row('lift','crown','wheel','sun',.7),
  'Challenge Vesper again':row('lift','crown','wheel','moon',1.6),
  'Enter the boss room':row('push','door','gate','moon',1.4),
  // Dragon's Nest
  'Call the dragons':row('call','dragons','flame','ember',3.2),
  'Coax the egg to hatch':row('tap','egg','frost','nova',1.1),
  'Wave to the hatchling':row('wave','hatchling','petals','sun',.9),
  // Lanternwick
  'Toss a copper coin':row('toss','coin','splash','star',1.4),
  'Bake a loaf':row('push','oven','flame','sun',.8),
  'Brew a tonic':row('pour','potion','splash',0x31edcd,.7),
  'Brew rose tea':row('pour','potion','splash','rose',.7),
  'Brew stardust':row('pour','potion','splash','moon',.7),
  'Stop the mill':row('pull','brake','earth','nova',1.2),
  'Release the brake':row('pull','brake','earth','nova',1.2),
  'Ring again':row('pull','bells','ring','sun',1.25),
  // Aurorafall Fjord
  'Align the telescope':row('turn','scope','stars','star',1.4),
  'Turn the planets':row('turn','gears','wheel','sun',1.5),
  'Sound the ice':row('tap','ice','frost','star',1.3),
  // Hanamori
  'Launch a lantern':row('lift','lamp','flame','sun',.9),
  'Close the sluice':row('turn','sluice','splash','star',1.1),
  'Release the spring':row('turn','sluice','splash','star',1.1),
  'Pour plum tea':row('pour','pour','petals','rose',.8),
  'Ring for the keeper':row('tap','deskbell','ring','sun',.7),
  'Tie a paper wish':row('lift','cloth','petals','rose',1.1),
  // The Starleaf Archive
  'Summon the books':row('lift','books','pages','nova',1.6),
  'Borrow a book':row('reach','pages','pages','nova',1),
  'Wake the caps':row('tap','drum','notes','star',1.3),
  'Light the nursery':row('lift','fairy','flame','rose',1.2),
  'Turn the orrery':row('turn','gears','wheel','sun',1.4),
  'Open the last book':row('read','books','pages','moon',1.3),
  // Ways in and out
  'Travel to another land':row('reach','teleporter','gate','star',1.2),
  'Enter the Vault of Tides':row('push','tidedoor','gate','star',1.2),
  'Return to daylight':row('push','tidedoor','gate','nova',1.2),
  'Enter the throne hall':row('push','door','gate','sun',1.4),
  'Travel back':row('push','door','gate','sun',1.2),
  'Go back outside':row('push','door','gate','sun',1.4),
  'Climb onto the train':row('reach','whistle','gate','star',1.2),
  'Leave the train':row('reach','whistle','gate','nova',1.2),
  // The vault and the throne hall
  'Open the gilded chest':row('push','chest','flame','sun',1.3),
  'Touch the pearl':row('reach','pearl','wheel','star',1.5),
  // The High Road, should it ever open again
  'Ring the bell':row('pull','saltbell','ring','moon',1),
  'Hear it again':row('pull','saltbell','ring','moon',1),
  'The High Road':row('push','wings','gate','nova',1.2),
  // Without a word of their own: talk is for every person, gate for every arch.
  talk:row('greet','hello','hello','nova',1),
  gate:row('push','wings','gate','nova',1.3)
}
// For a moment the words tell what just happened. A second press does it once more.
const same={'Wish sent':'Toss a copper coin','Fresh from the oven':'Bake a loaf','Tonic bottled':'Brew a tonic','Sails slowing':'Stop the mill','Sails turning':'Release the brake','Evening song':'Ring the bells','Lantern afloat':'Launch a lantern','Tea is ready':'Pour plum tea','Room key delivered':'Ring for the keeper','Wish tied':'Tie a paper wish'}
for(const k in same)touches[k]=touches[same[k]]
// What each land needs is fetched when she gets there. These are heard everywhere.
export const always=['thread','hello','pick','teleporter','wings','ouch1','ouch2','ouch3','ouchbig1','ouchbig2','thud','crash']
export const PLACES={0:['stone','crystal','embers','moon','tidedoor'],1:['lastbell','blade','sand','sun'],2:['fairy','drum','harp','lamp','pages'],3:['cloth','horn','pages','gears','fairy'],4:['bubbles','pearl','helm','choir','splash','door'],
  5:['ticket','whistle','saltbell','pages','scope'],6:['herd','roots','bells','fairy'],7:['gears','lamp','scope','pour','wish'],8:['mourning','crown','door','tidedoor'],9:['dragons','egg','hatchling'],10:['coin','oven','potion','brake','bells'],
  11:['scope','gears','ice'],12:['lamp','sluice','pour','deskbell','cloth'],13:['books','pages','drum','fairy','gears'],vault:['tidedoor','chest'],throne:['door','pearl']}
