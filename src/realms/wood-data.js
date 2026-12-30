const {sin,cos,hypot}=Math
const site=(x,z,name,by,line,note,u,v,pitch)=>({x,z,name,by,line,note,look:{x:u,z:v},pitch})
const sites=[
  site(-4,34,'The Lending Gate','The librarian','A book flutters down and opens at the middle.','',-9,36,.08),
  site(-44,10,'The Listening Caps','The forester','A voice is whispering under the largest mushroom.','',-50,10,.22),
  site(44,17,'The Lantern Nursery','The gardener','One flower is still keeping its eyes shut.','',49,17,.09),
  site(31,-33,'The Orrery of Seeds','The seed keeper','One seed is tracing a familiar orbit.','',35,-38,.12),
  site(0,2,'The Keeper’s Desk','The librarian','My book has two endings.','',0,-3.5,.1)
]
function ramp(a,b,x){
  const u=Math.min(1,Math.max(0,(x-a)/(b-a)))
  return u*u*(3-2*u)
}
function relief(x,z){
  return 5.6+6*ramp(18,72,z)+1.03*sin(.121*x+.054*z)+.75*cos(.194*z-.047*x)+.32*cos(.286*x+.218*z)
}
export const realm={
  name:'The Starleaf Archive',subtitle:'The Lantern Walk',water:'The Violet Mist',land:'The Reading Grove',east:'The Nursery',
  homeAction:'Return to the lanterns',action:'Follow the books',
  intro:'Past the last lantern, the trees are full of windows. A book is trying to catch my sleeve.',
  epilogue:'',
  startPitch:.141,fog:[0x44408d,.0101],sun:[0x8deaff,1.91],hemi:[0xc7c4ff,0x8a5d9c,1.51],
  ride:['Follow the books','Reading balcony','Among the branches','The midnight reading room'],
  sites,roads:[
    [5,0,[.6,61],[-2.8,47]],[0,1,[-16,27],[-30,25],[-38,17]],
    [0,2,[10,30],[24,34],[36,27]],[0,4,[.2,21],[1.4,11]],
    [1,4,[-33,3],[-18,7],[-7,6]],[2,4,[31,10],[23,4],[9,5]],
    [2,3,[45,2],[39,-11],[42,-23]],[3,4,[24,-23],[22,-12],[13,-3]]
  ],
  height(x,z){
    let h=relief(x,z)
    for(const p of sites){
      const d=hypot(x-p.x,z-p.z)
      if(d<13)h+=(relief(p.x,p.z)-h)*(1-ramp(6.4,13,d))
    }
    return -3+(h+3)*(1-ramp(76,90,hypot(x,z-5)+1.5*sin(z*.23)))
  }
}
