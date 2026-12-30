const site=(x,z,name,by,line,note,u,v,pitch)=>({x,z,name,by,line,note,look:{x:u,z:v},pitch})
const ease=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
const {sin,cos,hypot,exp,abs,min}=Math

export const realm={
  name:'Aurorafall Fjord',subtitle:'Lantern Bluff',water:'The Singing Ice',land:'Winterpines',east:'The Starward Ridge',
  homeAction:'Return to bluff',action:'Fly the fjord',
  intro:'The water is so still that I see the palace twice. High in its reflection a lamp is burning. I look up. The same window in the palace is dark.',
  epilogue:'',
  startPitch:.097,fog:[0x527aaf,.00172],sun:[0xb7dbff,1.96],hemi:[0xa6c8ff,0x826ac6,1.32],
  ride:['Fly the fjord','Observatory','Above Aurorafall','The polar observatory'],
  sites:[
    site(-40,68,'The Keeper’s Lamp','The lamp keeper','Gold light spills over a trail of tiny boot prints.','',-41,63,.16),
    site(-91,24,'The Still Cascade','The ice listener','A single drop hangs at the lip of the falls.','',-104,17,.31),
    site(-38,103,'The Antler Gate','The gatekeeper','Someone has tied a red thread to the gate.','',-38,108,.26),
    site(68,93,'Winter’s Orrery','The clockmaker','The little blue globe has a familiar coastline.','',73,95,.17),
    site(52,58,'Polar Observatory','The astronomer','The telescope is pointed at an empty patch of sky.','',52,53,.19)
  ],
  roads:[
    [5,0,[-14,75],[-29,73]],[0,1,[-57,69],[-76,53],[-86,38]],
    [1,2,[-99,54],[-89,89],[-62,98]],[0,2,[-32,80],[-42,94]],
    [2,3,[-11,109],[14,99],[37,101],[55,96]],[3,4,[74,77],[65,63]],
    [4,5,[35,72],[16,76]],[5,3,[9,88],[27,92],[49,84]]
  ],
  height(x,z){
    const coast=62-.0079*x*x+1.1*cos(x*.21)+1.3*sin(.16*x)
    const margin=min(z-coast,121-abs(x)-1.05*sin(.149*z),127-z+2*sin(.12*x))
    if(margin< -8)return -3
    const rise=(u,v,w)=>exp(-(((x-u)**2+(z-v)**2)/(w*w)))
    let y=15+6*rise(0,72,24)+13*rise(52,58,28)+7.5*rise(-42,106,25)-11.7*rise(-91,24,42)
      +1.12*sin(z*.153+x*.069)+1.09*cos(x*.159-z*.043)+.49*sin(x*.31+z*.25)
    for(const [u,v,h] of [[-40,68,15],[-91,24,3.8],[-38,103,22],[68,93,16],[52,58,27],[0,72,21]]){
      y+=(h-y)*ease((12-hypot(x-u,z-v))/5.7)
    }
    y+=(27-y)*ease((12.5-hypot(x-52,z-54))/5.5)
    // The central snow shelf rolls away just beyond the two lamps,
    // preserving a sightline to the mirror of the palace below.
    y-=4.28*ease((70.1-z)/6.31)*ease((9.2-abs(x))/5.1)
    if(abs(x)<12&&z>60&&z<80){
      // Windrows taper into the bluff on either side of the overlook.
      const bank=(a,b,r,w)=>exp(-(((x-a)**2/(r*r)+(z-b)**2/(w*w))))
      y+=.39*bank(-4.8,69,1.69,1.18)+.47*bank(5.41,69.14,1.85,1.06)
        +.19*bank(2.93,70.42,1.41,.72)+.15*bank(-3,70.34,1.32,.71)
        +.14*bank(-1.48,67.4,1.85,.73)+.189*bank(1.99,66.66,1.77,.855)
    }
    return -3+(y+3)*ease((margin+8)/10)
  }
}
