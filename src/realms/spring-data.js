const site=(x,z,name,by,line,note,u,v,pitch=0)=>({x,z,name,by,line,note,look:{x:u,z:v},pitch})
export const realm={
  name:'Hanamori Springs',subtitle:'Blossom Pass',water:'The Mirror Pool',land:'Petal Walk',east:'Tea Garden',
  homeAction:'Return to the bridge',action:'Explore the springs',
  intro:'Steam rises between the cherry trees. Someone at the old inn has hung clean robes by the door. One of them is very small.',
  epilogue:'',
  startPitch:.103,fog:[0xfad9dd,.00682],sun:[0xffdfb4,2.47],hemi:[0xfff0ea,0xada5ce,1.76],
  ride:['Over the springs','Poolside view','Above the blossoms','Drifting through steam'],
  sites:[
    site(0,34,'Lantern Landing','The innkeeper','Small paper lanterns wait at the water’s edge.','',0,16,.181),
    site(-31,34,'The Cedar Bath','The bath keeper','A waterfall is filling a pool among the rocks.','',-42,34,.034),
    site(31,34,'Plum Tea Pavilion','The tea master','There’s an extra cup on the tray.','',35,34,-.062),
    site(0,13,'The Lantern Inn','The night clerk','A little bell on the counter calls for the keeper.','',-5,13,-.055),
    site(0,-31,'The Petal Shrine','The shrine keeper','Wishes flutter in the branches like pale leaves.','',0,-40,.163)
  ],
  roads:[
    [5,0,[0,61],[0,45]],[0,1,[-13,34],[-24,34]],[0,2,[13,34],[24,34]],
    [0,3,[0,23],[0,18]],[3,4,[0,-4],[0,-19]],
    [1,4,[-31,20],[-32,-1],[-23,-18],[-10,-29]],
    [2,4,[31,20],[32,-1],[23,-18],[10,-29]]
  ],
  height(x,z){
    const u=Math.abs(x)
    if(z>44&&z<=82&&u<=3.67)return 3.4+3.14*(1-((z-63)/19)**2)
    if(z>26&&u>8&&u<=26&&Math.abs(z-34)<2.37)return 3.4+1.63*(1-((u-17)/9)**2)
    if(z<=44&&z>=24&&u<=8||u>=26&&u<=35&&z>=24&&z<=40)return 3.4
    if(z<=26&&Math.hypot(x/59,(z+4)/55)<1&&Math.hypot((u-43)/11,(z-32)/11)>1)return 3.4
    return -3
  }
}
