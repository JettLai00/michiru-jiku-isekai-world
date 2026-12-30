import * as T from 'three'
import {bench,gold,ivory,iron} from './kit.js'

// All coordinates are local to the arch. The crown sits above its keystone.
export function embellish(g,root){
  const a=bench(root),pi=Math.PI
  const style=g.id===8||g.id===9?'night':g.id===11?'ice':
    g.id===12||g.id===6?'bloom':g.id===1||g.id===3?'sun':'stars'
  const [base,edge,light]={
    night:[0x62243c,0xef7850,0xffb466],
    ice:[0x629cc4,0xbceef5,0xa7f8ff],
    bloom:[0x388a70,0xf5a7be,0xffe3c1],
    sun:[0xc67c37,0xffcf71,0xffe9a2],
    stars:[0x56529c,0xbba7f6,0xd5d9ff]
  }[style]
  const rod=(c,p,q,r,s=r,lit=false)=>a.rod(c,p,q,r,s,lit,6)
  // Enamel plates with a raised bronze rim, visible from either approach.
  function plate(points,z,thickness,c){
    const shape=new T.Shape()
    shape.moveTo(...points[0])
    for(const p of points.slice(1))shape.lineTo(...p)
    shape.closePath()
    a.put(new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false}),c,[0,0,z])
  }
  for(const s of [-1,1]){
    const x=s*2.65
    // Collared finials on the two original stone piers.
    rod(gold,[x,5.08,0],[x,5.2,0],.29,.24)
    if(style==='night'){
      const outline=[[.59,5.34],[1.02,5.9],[1.56,6.48],[2.24,6.74],
        [3.18,7.23],[2.93,6.56],[2.48,6.3],[2.62,5.94],
        [2.14,6.1],[1.87,5.78],[1.58,5.96],[1.16,5.43]]
      const pts=outline.map(([u,v])=>[s*u,v])
      plate(pts,-.11,.22,base)
      for(const face of [-1,1]){
        const z=face*.124
        for(let i=0;i<pts.length;i++){
          const p=pts[i],q=pts[(i+1)%pts.length]
          rod(gold,[...p,z],[...q,z],.025)
        }
        for(const [u,v] of [[2.93,6.56],[2.62,5.94],[1.87,5.78]]){
          rod(edge,[s*1.03,5.61,z],[s*u,v,z],.036,.009)
        }
      }
      rod(gold,[x,5.15,0],[s*2.22,6.55,0],.085,.039)
    }else if(style==='ice'){
      rod(edge,[x,5.18,0],[x,6.36,0],.23,0)
      a.gem(light,[x,5.72,0],.18,.51,.18,null,true)
      for(let j=0;j<4;j++){
        const u=s*(.98+j*.42),y=5.04-j*.067
        for(const face of [-1,1]){
          a.gem(edge,[u,y-.23,face*.33],.083,.24+j*.038,.071)
          a.gem(light,[u,y-.25,face*.37],.035,.16+j*.025,.043,null,true)
        }
      }
    }else if(style==='bloom'){
      const vine=[[s*2.65,5.16,0],[s*2.31,5.78,0],[s*1.76,6.15,0],[s*1.16,6.08,0]]
      for(let j=1;j<vine.length;j++)rod(base,vine[j-1],vine[j],.082,.05)
      for(let j=0;j<5;j++){
        const u=s*(1.19+j*.35),y=6.05+Math.sin(j*.73)*.32
        for(const face of [-1,1]){
          for(let k=0;k<5;k++){
            const t=k*2*pi/5
            a.gem(edge,[u+.12*Math.cos(t),y+.12*Math.sin(t),face*.13],.085,.089,.056)
          }
          a.gem(ivory,[u,y,face*.18],.053,.053,.046,null,true)
        }
      }
    }else{
      rod(gold,[x,5.2,0],[x,6.15,0],.13,.035)
      a.gem(light,[x,6.17,0],.16,.32,.16,null,true)
      for(let j=0;j<3;j++){
        const u=s*(1.1+j*.55),y=5.56+j*.16
        rod(gold,[s*.75,5.26,0],[u,y,0],.029,.014)
        a.gem(edge,[u,y,0],.09,.16,.075)
      }
    }
    if(style==='stars'||style==='sun'){
      // Short swallowtails hang outside the walking aperture.
      rod(gold,[x,4.47,0],[s*3.47,4.47,0],.047)
      const pts=[[3.03,4.42],[3.43,4.42],[3.43,3.48],[3.23,3.69],[3.03,3.48]]
        .map(([u,v])=>[s*u,v])
      plate(pts,-.035,.07,base)
      for(const face of [-1,1]){
        const z=face*.043
        for(let j=0;j<pts.length;j++)
          rod(edge,[...pts[j],z],[...pts[(j+1)%pts.length],z],.014)
        a.gem(light,[s*3.23,4.04,z],.08,.2,.026,null,true)
        a.gem(ivory,[s*3.23,4.04,z+face*.02],.14,.033,.018,null,true)
      }
    }
    // Small enamel lozenges inset on both sides of the lintel supports.
    for(const face of [-1,1])for(let j=0;j<3;j++){
      const y=1.03+j*.83
      a.gem(edge,[x,y,face*.387],.08,.15,.035)
    }
  }
  if(style==='sun'||style==='stars'){
    // Open halo above the existing central jewel.
    a.hoop(gold,[0,5.99,0],.43,.045)
    if(style==='sun'){
      rod(base,[0,5.99,-.09],[0,5.99,.09],.29,.29)
      a.gem(light,[0,5.99,0],.19,.25,.14,null,true)
    }else a.gem(light,[0,5.99,0],.18,.34,.14,null,true)
    for(let j=0;j<9;j++){
      const t=j*pi/8
      rod(edge,[.46*Math.cos(t),5.99+.46*Math.sin(t),0],
        [.63*Math.cos(t),5.99+.63*Math.sin(t),0],.038,.005)
    }
  }
  return a.finish()
}
