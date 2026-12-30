// New story threads for the walk. Coordinates are local to each region.
const entry=(x,z,name,by,line,note)=>({x,z,name,by,line,note})
export const regions=[
  {name:'Lake Aster',subtitle:'Dawnrise Heights',land:'Westwind Meadow',east:'The Eastern Rise',water:'Lake Aster',homeAction:'Return to heights',intro:'On the southern shore of Ardora, five old places still remember the stars that shone above them.'},
  {name:'Sunreach Isles',subtitle:'Cloudbreak Rise',land:'The Windward Steps',east:'The Gilded Spine',water:'Cloud Sea',homeAction:'Return to rise',intro:'Five keepsakes of the old navigators lie scattered above the clouds.',
    sites:[
      entry(8,38,'The Chime Court','The wind keeper','Every bell sounds except the one above me.',''),
      entry(-56,28,'Oathfall','The knight','The broken blade points straight into the sunset.',''),
      entry(63,3,'Hours of Glass','The timekeeper','One grain of sand hangs motionless.',''),
      entry(-43,-32,'The Icarian Wing','The pilot','A feather of beaten gold turns to catch the wind.',''),
      entry(19,-55,'Gate of the Last Sun','The ferryman','The sun casts two shadows through the ring.','')
    ],epilogue:''},
  {name:'The Veil',subtitle:'Starfall Bluff',land:'The Sporewood',east:'The Night Garden',water:'Mirror Sound',homeAction:'Return to bluff',intro:'Walk the old border of the night country and listen for five voices under the World Tree.',
    sites:[
      entry(-22,45,'Ivory Crossing','The sentinel','The ivory is warm and ridged like a fingerprint.',''),
      entry(-74,-9,'Starcap Garden','The gardener','The smallest cap glows at the sound of my footsteps.',''),
      entry(47,42,'The Moon Harp','The musician','A silver string trembles in the still air.',''),
      entry(63,-23,'Beacon of Tides','The lamplighter','Two lights answer from across the water.',''),
      entry(-26,-46,'The Opal Throne','The last sovereign','The crown turns slowly above an empty seat.','')
    ],epilogue:''},
  {name:'Skysea',subtitle:'Tidewing Heights',land:'The Windward Chain',east:'The Sunlit Passage',water:'Sea of Air',homeAction:'Return to heights',intro:'High above Ardora, the tidewings follow an ocean no eye can see. Five stars shine on their backs, in the very shape that has come undone in the sky.',
    sites:[
      entry(9,35,'The Wind Loom','The weaver','Every pennant points up.',''),
      entry(-55,18,'The Sounding Horn','The caller','A note rolls up through the soles of my feet.',''),
      entry(63,9,'Sailbinder’s Rest','The captain','A little skiff strains against its moorings.',''),
      entry(-41,-39,'The Plume Atlas','The navigator','A chart of the night sky turns in broad daylight.',''),
      entry(21,-56,'Zenith Crossing','The passenger','The arch frames a second sky below the clouds.','')
    ],epilogue:''},
  {name:'Blue Deep',subtitle:'The Sunken Shelf',land:'The Coral Reach',east:'The Tidal Gardens',water:'Sapphire Trench',homeAction:'Return to shelf',intro:'A charm the tidewings gave us glows at my throat. We can breathe. Above the reef the tidewings swim with the same slow grace they had in the clouds.',
    sites:[
      entry(-10,37,'The Fan Garden','The keeper','Scarlet branches comb the light into ribbons.',''),
      entry(-68,4,'The First Pearl','The diver','The pearl reflects a sky full of clouds.',''),
      entry(53,23,'The Lost Helm','The pilot','The old wheel is still turning.',''),
      entry(44,-35,'The Singing Stones','The choir','Each stone holds a different note of the horn.',''),
      entry(-24,-50,'The Eye of the Tide','The witness','A spiral of light opens onto open water.','')
    ],epilogue:''},
  {name:'Cobalt Line',subtitle:'Daisy Cape',land:'The West Bluff',east:'Whitecliff Point',water:'Sapphire Sound',homeAction:'Return to cape',intro:'There is a railway on the ocean. A red engine races its own reflection to the horizon. A tidewing follows the train like a dog running beside a bicycle.',
    sites:[
      entry(-42,81,'The Last Ticket','The porter','The machine prints a ticket before I put a coin in.',''),
      entry(-90,63,'Whistle Point','The signalman','The great red arm drops. Something stirs below the rails.',''),
      entry(-54,109,'The Salt Bell','The conductor','A bell for passengers who have no names.',''),
      entry(38,104,'The Mail Run','The postmaster','Letters spill from a tin box with a brass wing.',''),
      entry(89,65,'Horizon Lens','The surveyor','A mountain moves across the glass.','')
    ],epilogue:''},
  {name:'Crown Vale',subtitle:'The Walking Hills',land:'The Long Meadow',east:'Crown Grasslands',water:'The Mist Basin',homeAction:'Return to hills',intro:'I wake to a sound like thunder. Across the meadow a herd of stone elephants carries the last keeps of the old kingdom on their backs.',
    sites:[
      entry(-23,41,'Shepherd’s Gate','The herder','The lintel is polished smooth by a thousand hands.',''),
      entry(-78,2,'The First Tusk','The mason','A spiral of ivory rises out of the grass.',''),
      entry(-39,-44,'Bells of Refuge','The watchwoman','Three bells mean the valley is safe.',''),
      entry(54,-29,'A City in Stone','The mapmaker','The battlements are small enough to hold in two hands.',''),
      entry(78,43,'The Crown Tree','The last gardener','A golden seed rests in a circle of branches.','')
    ],epilogue:''},
  {name:'Starwatch',subtitle:'Ember Ridge',land:'The Violet Spur',east:'Silver Pass',water:'River of Clouds',homeAction:'Return to camp',intro:'A pot of tea still steams beside the tent. Below, a river threads its way through clouds. For the first time since we set out, there is nothing we have to do tonight.',
    sites:[
      entry(0,40,'The Night Compass','The trail guide','The needle points straight up.',''),
      entry(-56,17,'Moon Lantern','The lamplighter','A blue flame burns behind the glass.',''),
      entry(-81,83,'The Sky Reader','The astronomer','The telescope is warm where someone held it.',''),
      entry(47,99,'The Fifth Cup','The host','There is a cup for Jiku after all.',''),
      entry(78,31,'Falling Garden','The stargazer','The first star lands without a sound.','')
    ],epilogue:''}
]
