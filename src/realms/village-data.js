const site=(x,z,name,by,line,note,u,v,pitch=0)=>({x,z,name,by,line,note,look:{x:u,z:v},pitch})

export const realm={
  name:'Lanternwick',subtitle:'Festival Hill',water:'The Lowlands',land:'Lantern Lane',east:'The Copper Quarter',
  homeAction:'Return to the hill',action:'Explore the fair',
  intro:'The whole village is staying up for the first lantern flight. I can smell bread from the top of the hill.',
  epilogue:'',
  sites:[
    site(0,26,'The Wishing Well','The lamplighter','A copper coin has been set aside for me.','',0,20,.044),
    site(-22,26,'Honeycrust','The baker','The first batch goes to the miller.','',-25,26,-.09),
    site(22,26,'The Glass Orchard','The brewer','A row of little bottles catches the sunset.','',25,26,-.09),
    site(-22,-5,'Sparrow Mill','The miller','The sails paint four long shadows across the path.','',-22,-14,.315),
    site(22,-5,'The Evening Stage','The fiddler','Three bright bells are waiting for a tune.','',22,-9,.042)
  ],
  roads:[
    [5,0,[0,57],[0,41]], [0,1,[-11,26]], [0,2,[11,26]],
    [1,3,[-22,15],[-22,2]], [2,4,[22,15],[22,2]],
    [3,4,[-11,-5],[0,-5],[11,-5]],
    [1,5,[-19,37],[-11,45],[0,51],[0,62]],
    [2,5,[19,37],[11,45],[0,51],[0,62]]
  ],
  height(x,z){
    const fade=(a,b,t)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
    const r=Math.hypot(x*1.336,z-19)
    return 5+9.5*fade(40,74,z)+fade(44,66,r)*(1.15*Math.sin(x*.165)+.88*Math.cos(z*.193))-22*fade(66,82,r)
  },
  startPitch:-.163,fog:[0xffab84,.0061],sun:[0xffbf81,2.38],hemi:[0xffdac2,0x9987b1,1.69],
  ride:['Above the fair','Over the mill','Lantern flight','Sparrow Mill']
}
