import * as T from 'three'

// Recessed into the two window bays, leaving a clear path to the moving panels.
export function wares(k,i){
 const {sin,cos,PI}=Math
 const brass=0xd59e4e,iron=0x403544,oak=0x93502a,walnut=0x542c22,ivory=0xefd099
 const lacquer=[0x34436b,0x9b3024,0x20675a,0x573640,0x663354][i]
 for(const side of [-1,1]){
  const u=side*2.29,z=3.665
  function box(c,x,y,v,w,h,d,...rot){k.box(c,u+x,y,z+v,w,h,d,...rot)}
  function ring(c,x,y,v,r,t,rx=PI/2,ry=0){k.add(new T.TorusGeometry(r,t,6,24),c,u+x,y,z+v,rx,ry)}
  function bulb(c,x,y,v,a,b,d,ry=0){k.add(new T.SphereGeometry(1,14,9).scale(a,b,d),c,u+x,y,z+v,0,ry)}
  function post(c,x,y,v,r,b,h){k.cyl(c,u+x,y,z+v,r,b,h,16)}
  function turned(c,x,y,v,points,n=24){
   k.add(new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),n),c,u+x,y,z+v)
  }
  // The label is part of the turned profile. Sharing both seams and the
  // angular divisions keeps the glass from cutting through at oblique views.
  function jar(color,x,y,v,foot,shoulder,lo,hi){
   const r=foot.at(-1)[0],base=[r,lo],top=[r,hi]
   turned(color,x,y,v,[...foot,base])
   turned(ivory,x,y,v,[base,[r+.002,lo+.002],[r+.002,hi-.002],top])
   turned(color,x,y,v,[top,...shoulder])
  }
  k.layer('base')
  // Trestle, stretcher, carved apron and cloth runner.
  for(const a of [-1,1]){
   for(const b of [-1,1]){
    box(walnut,.58*a,.26,.197*b,.081,.56,.082)
    box(brass,.58*a,.077,.197*b,.091,.038,.093)
   }
   box(oak,.58*a,.171,0,.074,.063,.501)
  }
  box(walnut,0,.17,0,1.086,.065,.087)
  box(oak,0,.423,0,1.37,.137,.462)
  box(walnut,0,.529,0,1.482,.091,.605)
  box(lacquer,-.129,.584,0,.684,.023,.614)
  box(lacquer,-.129,.459,.316,.684,.248,.018)
  box(brass,-.129,.371,.328,.692,.022,.012)
  for(let j=-3;j<=3;j++){
   box(brass,-.129+.088*j,.468,.329,.035,.035,.011,0,0,.785)
   k.layer('fine')
   post(ivory,-.129+.088*j,.298,.32,.006,.018,.084)
  }
  k.layer('base')
  if(i===0){
   // Armillary globes in a cradle on one side, fluted crystal clusters on the other.
   for(const [x,r] of [[-.297,.239],[.308,.148]]){
    post(lacquer,x,.646,0,r*.69,r*.87,.112)
    ring(brass,x,.702,0,r*.688,.013)
    if(side<0){
     const h=.753+r
     bulb(0x215072,x,h,0,r*.865,r*.865,r*.865)
     ring(brass,x,h,0,r,.023,0)
     ring(brass,x,h,0,r*1.02,.012,1.048,.27)
     k.layer('mid')
     for(let j=-1;j<=1;j++)ring(brass,x,h+j*r*.402,0,r*(j?.789:.891),.006)
     k.layer('base')
    }else{
     for(let j=-2;j<=2;j++){
      const b=r*(j===0?1.8:1.054)+.064*cos(j*7.8)
      k.add(new T.OctahedronGeometry(.087).scale(.96,b/.087,.9),j%2?0x327dab:0x77dbef,u+x+j*.052,.707+b*.55,z+sin(j*2.4)*.077,0,0,-j*.25)
     }
    }
   }
  }else if(i===1){
   // Slatted bread trays with scored crusts. Copper jars of honey sit alongside.
   for(let n=0;n<2;n++){
    const x=n*.65-.346
    if(n&&side>0){
     for(let j=0;j<2;j++){
      const a=x+.265*j-.125
      jar(0xe78a1d,a,.591,0,[[.09,0],[.128,.028]],[[.128,.212],[.098,.244],[.097,.284]],.075,.187)
      post(lacquer,a,.875,0,.117,.118,.062)
      ring(brass,a,.859,0,.115,.01)
     }
     continue
    }
    // Set the tray bottom back beneath the raised rails. The outer faces
    // otherwise differ by only half a millimetre across the entire stall.
    box(oak,x,.631,0,.627,.07,.476)
    for(const a of [-1,1])box(0xb4662e,x,.682,.225*a,.631,.09,.041)
    for(let j=-1;j<=1;j++){
     const a=x+j*.185,h=.733+.016*sin(j*3.7+n)
     k.finish('crust')
     bulb(0xdd7c23,a,h,0,.102,.096,.225)
     k.layer('mid')
     for(let b=-1;b<=1;b++)bulb(0xffc358,a,h+(b?.083:.092),b*.093,.069,.011,.018,.42)
     k.layer('base');k.finish('auto')
    }
   }
  }else if(i===2){
   const colors=[0x279391,0xa24368,0x669142,0x564181,0x227880]
   for(let j=-2;j<=2;j++){
    const h=.6+.12*cos(j*1.64),x=.25*j,v=.105*sin(j*2.6)
    const r=.098+.021*cos(1.43*j)
    jar(colors[j*side+2],x,.596,v,[[r*.72,0],[r,.043]],
     [[r,.152],[.04,h*.399],[.04,h*.51],[.055,h*.53],[.055,h*.574],[0,h*.574]],.0695,.1505)
    post(oak,x,.598+h*.602,v,.038,.033,.062)
    ring(brass,x,.594+h*.54,v,.055,.007)
    box(lacquer,x,.707,v+r,.041,.041,.012,0,0,.785)
   }
  }else if(i===3){
   for(let j=-2;j<=2;j++){
    const x=j*.247
    if(side===1){
     for(let h=0;h<(j%2?1:2);h++){
      const c=h?0xd08839:0x8595a1
      box(c,x,.645+h*.117,0,.212,.106,.412)
      box(iron,x,.652+h*.117,.207,.039,.039,.008,0,0,.785)
     }
    }else{
     post(walnut,x,.811,0,.027,.043,.5)
     box(0x728699,x,1+.07*cos(4*j),0,.14,.137,.29)
     box(brass,x,1+.07*cos(4*j),0,.148,.145,.073)
    }
   }
   if(side<0)box(iron,0,.742,0,1.27,.201,.189)
  }else{
   const covers=[0x285968,0x9d4632,0x634984,0x40567e,0x33664b]
   for(let j=0;j<3;j++)for(let b=0;b<2+(j+1)%3;b++){
    const c=covers[(j+b)%5],x=(j-1)*.455+.023*cos(b+side),y=.639+.104*b,v=.013*sin(b)
    box(ivory,x,y,v,.363,.078,.269)
    for(const d of [-1,1])box(c,x,y+.043*d,v,.392,.017,.299)
    box(c,x,y,v+.142,.384,.093,.028)
    for(const d of [-1,1])box(brass,x+.134*d,y,v+.161,.018,.089,.009)
   }
  }
 }
 k.layer('base')
}
