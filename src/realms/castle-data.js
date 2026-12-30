const site=(x,z,name,by,line,note,u,v,pitch)=>({x,z,name,by,line,note,look:{x:u,z:v},pitch})

export const realm={
  name:'The Hollow Castle',hint:'The boss room is at The Unclaimed Throne.',subtitle:'The Ashen Bridge',water:'The Black Keep',land:'Ashfall Court',east:'The Belfry',
  homeAction:'Return to bridge',action:'Circle the keep',
  intro:'The bridge over the abyss is still warm. Someone has been lighting the braziers ahead of me, one at a time.',
  epilogue:'',
  startPitch:.205,fog:[0x6b527b,.0047],sun:[0xb9c8ff,1.59],hemi:[0xb5c4ff,0xb75d74,1.24],
  ride:['Circle the keep','Throne room','Above the battlements','The empty throne'],
  sites:[
    site(0,23,'The Last Vigil','The gatekeeper','Something stirs behind the iron teeth.','',0,-14,.28),
    site(-42,9,'Graves of the Nameless','The gardener','The rain has washed a name into view.','',-46,5,.08),
    site(42,9,'The Mourning Bell','The bell ringer','The bell swings against the wind.','',42,3,.31),
    site(-9,-43,'Chapel of Glass','The glazier','In the glass, two friends are painting the sky.','',-17,-43,.48),
    site(0,-68,'The Unclaimed Throne','The lamp keeper','A voice behind me asks if she is coming.','',0,-74,.22)
  ],
  roads:[
    [5,0,[0,50],[0,33]],[0,1,[-14,21],[-28,13]],[0,2,[14,21],[28,13]],
    [0,3,[0,2],[0,-19],[-3,-33]],[3,4,[-7.75,-49],[-7.75,-54],[-4.87,-59],[-1.8,-62]],[0,4,[0,-8],[0,-28],[0,-54]]
  ],
  height(x,z){
    const u=Math.abs(x)
    return z>=-84&&z<=84&&u<=(z>30?6:62)?9:-3
  }
}
