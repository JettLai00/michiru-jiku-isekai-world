import * as T from 'three'
import {ring,swell,turn,since} from '../touch/answer.js'
import {workshop,lightMap,motes,glow,ornament} from './relics.js'

const {PI,sin,cos}=Math, tau=2*PI
const bronze=0x985037, gold=0xe69a43, brass=0xffce71, pearl=0xffedc4
const jade=0x2b9196, teal=0x0d525e, deep=0x213342, marble=0xe4d5be
const rose=0xbb4357, coral=0xff8a91, glass=0x87ffed
const at=(a,r)=>[r*cos(a),r*sin(a)]
const circle=(n,r)=>Array.from({length:n},(_,i)=>at(tau*i/n,r))

// Each joint is an independent rigid batch. No animated piece is baked
// into the stationary sun shadow.
function joint(ctx,x,y,z,build,move){
  const node=new T.Group()
  node.position.set(x,y,z)
  ctx.root.add(node)
  const k=workshop(node,ctx.materials,!move)
  build(k)
  k.finish()
  if(move)ctx.animate((t,lit,age)=>move(node,t,lit,age))
  return node
}

function foot(k,x,y,z,r=1){
  const stone=[[1,-.21],[1,.09],[.94,.159],[.825,.174],[.8,.288],[.754,.33],[.63,.347],[.58,.41],[.541,.45],[0,.45]]
  k.turn('stone',marble,stone.map(([a,b])=>[r*a,b]),x,y,z)
  for(const [a,b,c] of [[.814,.218,bronze],[.803,.27,gold],[.627,.36,teal]]){
    k.ring('metal',c,r*a,.022,x,y+b,z,0,0,PI/2)
  }
  for(let j=0;j<12;j++){
    const a=j*tau/12
    k.gem('metal',brass,.057,.058,.034,x+.814*r*sin(a),y+.234,z+.814*r*cos(a),0,a)
  }
}

// Folded wild roses and dark waxy leaves. Tint and gesture vary together
// along the stem so that the flower sprays have readable outer contours.
function petals(w,h){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0,-.58,.44,.07,0,.44,.18,.58,.44,.07,-.43,.94,.16,0,1.09,.31,.43,.94,.16
  ],3))
  g.setIndex([0,2,1,0,3,2,2,4,1,2,5,4,2,6,5,2,3,6])
  g.scale(w,h,h)
  g.computeVertexNormals()
  return g
}
function flowers({k,random},path,count){
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  k.wire('stone',0x4c5436,path,.022)
  for(let j=0;j<count;j++){
    const p=curve.getPoint((j+.5)/count),a=j*2.4,sz=.109+.147*random()
    for(let s=0;s<3;s++){
      k.add('leaf',[0x18614f,0x2a8c60,0x659442][s],petals(sz*.55,sz),p.x,p.y,p.z,a+s*1.26,random()-.5,.28)
    }
    if(j%2===0){
      const x=p.x+.071*cos(a),y=p.y+.074*sin(a),z=p.z+.05
      const c=[rose,coral,0xf983ae,0xffc8ac][Math.floor(random()*4)]
      for(let n=0;n<5;n++)k.add('leaf',c,petals(.063,.094),x,y,z,n*tau/5+a,.17*sin(a),.38)
      k.gem('light',brass,.043,.04,.033,x,y,z+.031)
    }
  }
}

// Each petal slips from a flowering ledge, turns edge-on and shrinks
// into the grass. Stable instances eliminate per-frame allocations.
function drift({root,animate,materials,random},x,y,z,w){
  const n=52,fall=new T.InstancedMesh(petals(.042,.085),materials.fall,n)
  const m=new T.Object3D()
  const seeds=Array.from({length:n},(_,i)=>{
    fall.setColorAt(i,new T.Color(i%3===0?0xffbeb7:0xff83a0))
    return {speed:(.12+.125*random())*4.1/y,off:random(),a:tau*random(),offset:w*(random()*2-1)}
  })
  fall.castShadow=false
  fall.boundingSphere=new T.Sphere(new T.Vector3(x,y/2,z),w+y+2)
  fall.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(fall)
  animate((t,lit)=>{
    for(let i=0;i<n;i++){
      const p=seeds[i],u=(t*p.speed+p.off)%1
      m.position.set(x+p.offset+u*(.6+.48*sin(t+p.a)),y*(1-u)+.037,z+.589*sin(p.a+u*4.28))
      m.rotation.set(p.a+t*1.6,t*.52+i,t*.85+p.a)
      m.scale.setScalar(Math.min(1,u*7,(1-u)*8)*(.84+.29*lit))
      m.updateMatrix()
      fall.setMatrixAt(i,m.matrix)
    }
    fall.instanceMatrix.needsUpdate=true
  })
}

function chimes(ctx){
  const {k,obstacle}=ctx
  for(const s of [-1,1]){
    const x=s*2.659
    obstacle(x,0,.859)
    foot(k,x,0,0,.862)
    k.turn('stone',marble,[[.481,.413],[.449,.67],[.377,1.21],[.286,4.613],[.452,4.901],[.45,5.04]],x)
    for(let n=0;n<8;n++){
      const a=tau*n/8
      const pos=(r,h)=>[x+r*sin(a),h,r*cos(a)]
      k.rod('stone',pearl,pos(.389,1.17),pos(.277,4.67),.052,.037)
      k.gem('metal',gold,.123,.432,.062,...pos(.407,1.742),0,a,-.029)
      k.gem('metal',teal,.064,.241,.044,...pos(.448,1.742),0,a,-.029)
    }
    for(const [y,r,c] of [[.62,.459,bronze],[.76,.444,brass],[1.129,.41,teal],[4.523,.33,gold],[4.79,.393,bronze],[4.928,.462,brass]]){
      k.ring('metal',c,r,.037,x,y,0,0,0,PI/2)
    }
    k.box('stone',marble,1.16,.328,1.09,x,5.157,0)
    k.plaque('metal',teal,[[0,0],[s*1.16,0],[0,.68]],.456,.031,x,5.337,0)
    k.gem('metal',gold,.303,.938,.276,x,5.913,0)
    k.gem('light',glass,.172,.518,.133,x,5.979,.153)
    const bracket=[[2.657,3.466],[2.237,4.342],[1.581,4.783],[.835,4.946]]
    for(const z of [-.207,.207])k.wire('metal',gold,bracket.map(([u,h])=>[u*s,h,z]),.05,7,20)
    const stem=[[2.208,5.36],[2.664,5.537],[3.113,5.37],[3.171,4.846],[3.07,4.384],[3.216,3.916],[3.142,3.507]]
    flowers(ctx,stem.map(([u,h])=>[u*s,h,.572]),34)
    flowers(ctx,[[x,.478,.329],[x+.249,.338,.62],[x+.325,.102,.821],[x+.698,.05,.795]],13)
  }
  k.box('stone',deep,5.428,.381,.614,0,5.156,0)
  for(const h of [4.973,5.319])k.box('metal',gold,5.594,.066,.7,0,h,0)
  for(const s of [-1,1]){
    const sweep=Array.from({length:29},(_,j)=>[(j-14)*.239,5.336+.366*(1-cos(j*PI/14)),.232*s])
    k.wire('metal',gold,sweep,.074,8,41)
    for(let i=-8;i<=8;i++){
      const h=5.368+.364*(1+cos(i*PI/9))
      k.gem('metal',i%2?jade:teal,.198,(h-5.279)*.57,.072,i*.311,(h+5.279)/2,s*.225)
    }
    k.plaque('metal',teal,circle(8,.351),.113,.026,0,5.877,s*.263)
    k.plaque('metal',brass,ornament(.301,.61),.108,.009,0,5.877,s*.336)
    k.gem('light',glass,.088,.156,.097,0,5.877,s*.401)
    flowers(ctx,[[-2.727,5.455,.589*s],[-1.832,5.131,.409*s],[-1.23,5.216,.409*s],[-.18,5.369,.409*s],[.826,5.199,.409*s],[1.73,5.18,.409*s],[2.72,5.456,.59*s]],48)
  }

  // The clapper and bell each pivot about their own suspension point.
  for(let i=-2;i<=2;i++){
    const x=i*.812,scale=i===0?1.07:Math.abs(i)===1?.718:.536
    const y=4.362-.129*Math.abs(i)
    k.rod('metal',bronze,[x,y+.04,0],[x,5.048,0],.028)
    for(let j=0;j<3;j++)k.gem('metal',brass,.064,.086,.064,x,4.553+j*.144,0)
    k.ring('metal',gold,.091,.036,x,y+.036,0)
    const bell=joint(ctx,x,y,0,b=>{
      b.turn('metal',gold,[[0,0],[.084,-.038],[.085,-.114],[.177,-.136],[.254,-.256],[.279,-.517],[.382,-.743],[.423,-.77],[.407,-.839],[.364,-.838],[.327,-.761],[.231,-.534],[.183,-.268],[0,-.193]].reverse())
      for(const [height,r,c] of [[-.752,.393,bronze],[-.702,.372,brass],[-.54,.291,teal],[-.265,.253,teal]]){
        b.ring('metal',c,r,.016,0,height,0,0,0,PI/2)
      }
      for(let j=0;j<10;j++){
        const a=j*tau/10
        b.gem('metal',j%2?jade:teal,.06,.111,.018,.269*sin(a),-.397,.269*cos(a),0,a,-.107)
      }
    },(node,t,lit,age)=>{node.rotation.z=(.043+.084*lit)*sin(1.722*t+i)+.52*ring(age-Math.abs(i)*.09,5.1,1.5)})
    bell.scale.setScalar(scale)
    const clapper=joint(ctx,x,y-.186*scale,0,b=>{
      b.rod('metal',bronze,[0,0,0],[0,-.778,0],.032)
      b.gem('metal',brass,.085,.114,.085,0,-.775,0)
      b.gem('metal',rose,.106,.262,.032,0,-1.072,0)
      b.gem('metal',coral,.047,.179,.02,0,-1.076,.024)
      if(i===0){
        // The silent bell's binding is marked by four stitches and a gap.
        for(let j=0;j<3;j++)b.ring('metal',pearl,.088,.016,0,-.814+j*.029,0,0,0,PI/2)
        b.plaque('metal',pearl,[[-.021,-.734],[.037,-.836],[.148,-1.296],[.241,-1.203]],.013,.002,0,0,.073)
        for(let j=0;j<4;j++)b.gem('metal',rose,.039,.011,.006,.071+j*.024,-.898-.07*j,.082,.396)
      }
    },(node,t,lit,age)=>{
      node.position.x=x+.186*scale*sin(bell.rotation.z)
      const free=(.101+.171*lit)*sin(1.722*t+i-.722)+.62*ring(age-Math.abs(i)*.09-.05,5.1,1.7)
      node.rotation.z=i===0?bell.rotation.z*(1-lit)+free*lit:free
    })
    clapper.scale.setScalar(scale)
  }
  drift(ctx,0,5.191,.382,2.873)
}

// A continental blade driven deep into breaking stone. Engraved channels
// follow the length of the blade on both sides of its faceted spine.
function sword(ctx){
  const {k,obstacle,random}=ctx,x=-2.474
  obstacle(x,0,1.135)
  for(let j=0;j<17;j++){
    const a=tau*j/17,r=.544+.393*random(),h=.37+.619*random()
    k.add('stone',j%2?0x756578:0x483e57,new T.DodecahedronGeometry(1).scale(.264,h,.26),x+r*cos(a),h*.178,r*sin(a),.16,-a)
  }
  k.add('stone',0x7c6272,new T.DodecahedronGeometry(1,1).scale(.707,.968,.716),x,.425,0)
  const blade=joint(ctx,x,.203,0,b=>{
    const outline=[[-.334,.273],[-.465,3.218],[-.573,3.477],[-.393,3.749],[.393,3.749],[.573,3.477],[.465,3.218],[.334,.273]]
    b.plaque('metal',0xbfd5e1,outline,.109,.064)
    for(const d of [-1,1]){
      b.plaque('metal',teal,[[0,.499],[.262,3.121],[.443,3.461],[0,3.766],[-.443,3.461],[-.262,3.121]],.034,.01,0,0,d*.121)
      b.gem('metal',brass,.092,1.428,.065,0,2.126,.142*d)
      for(let j=0;j<6;j++){
        const py=2.872-j*.187
        b.gem('light',glass,.039,.099,.02,0,py,d*(.208-.046*Math.abs(py-2.126)))
      }
      for(const s of [-1,1]){
        b.gem('metal',brass,.026,1.052,.039,s*.194,2.221,d*.147,-s*.083)
      }
      // Hairline fractures and a row of punched runes down the fuller.
      for(let j=0;j<9;j++){
        const radius=.313+j*.007,py=1.458+j*.161
        b.gem('metal',bronze,.056,.014,.007,radius,py,d*.12,.58)
        b.gem('metal',deep,.033,.011,.008,radius-.023,py+.043,d*.119,-.431)
      }
      const crack=[[-.473,2.35],[-.337,2.402],[-.301,2.324],[-.193,2.4],[-.137,2.388]]
      b.wire('metal',deep,crack.map(([u,v])=>[u,v,d*.119]),.014,4,9)
    }
    for(const s of [-1,1]){
      const edge=[[0,-.174],[.54,-.173],[1.071,-.099],[1.465,.473],[.844,.147],[.642,.19],[.52,.031],[0,.169]]
      b.plaque('metal',gold,edge.map(([u,v])=>[u*s,v]),.221,.041,0,3.782,0)
      for(const d of [-1,1]){
        b.gem('metal',deep,.503,.09,.057,s*.587,3.753,d*.14,.011*s)
        b.gem('light',coral,.381,.051,.043,s*.582,3.753,d*.18,.011*s)
      }
    }
    b.plaque('metal',bronze,circle(8,.516),.352,.034,0,3.786,0)
    for(const d of [-1,1]){
      b.plaque('metal',brass,ornament(.458,.702),.117,.018,0,3.769,d*.235)
      b.gem('metal',rose,.218,.317,.131,0,3.761,d*.31)
      b.gem('light',coral,.102,.169,.063,0,3.761,d*.41)
    }
    b.rod('metal',deep,[0,3.968,0],[0,5.544,0],.187,.157,21)
    for(let i=0;i<11;i++)b.ring('metal',i%5?rose:brass,.19-i*.002,.028,0,4.342+i*.111,0,0,0,PI/2+.088)
    b.ring('metal',gold,.246,.081,0,5.736,0)
    b.gem('light',coral,.131,.177,.146,0,5.734,0)
    // A painter's star is pressed into a separate brass pommel plate.
    b.plaque('metal',brass,circle(10,.203),.041,.008,0,5.736,.179)
    b.plaque('metal',bronze,ornament(.156,.177,.738,9),.023,.001,0,5.736,.213)
    b.plaque('metal',pearl,ornament(.108,.135,.36,4),.023,.001,0,5.736,.227)
    b.gem('metal',bronze,.024,.024,.012,0,5.736,.243)
    for(let i=0;i<4;i++){
      const knots=[[0,5.39],[.653,5.287],[1.011,5.563],[1.54,5.609],[2.062,5.481]]
      b.wire('leaf',i===3?brass:rose,knots.map(([u,v])=>[u,v-.04*i,.137+.023*i]),.031-i*.003)
    }
  })
  blade.rotation.z=-.338
  blade.rotation.y=-.213
  // The steel hums under her hand.
  ctx.animate((t,lit,age)=>{blade.rotation.z=-.338+.012*ring(age,52,.8);blade.rotation.x=.006*ring(age,37,1)})
  flowers(ctx,[[x-.71,.14,.652],[x-.343,.62,.721],[x+.041,1.23,.58],[x+.335,.851,.794],[x+.617,.29,.943]],27)
  drift(ctx,x,1.04,.54,1.039)
  glow(ctx,x+.833,2.47,.067,2.414,0x33c6ff)
  motes(ctx,x+.66,.7,0,.793,3.272,0xffdbb1)
}

// The polar style is fixed to its engraved dial. Behind it, two blown
// glass bulbs share a narrow neck, exchanging a thin stream of sun dust.
function hours(ctx){
  const {k,obstacle,root}=ctx,x=2.545
  obstacle(x,0,1.206)
  foot(k,x,0,0,1.155)
  k.turn('stone',jade,[[.486,.414],[.381,.759],[.392,.832],[.911,1.043],[1.091,1.066],[1.151,1.149],[1.113,1.208],[0,1.217]],x)
  for(let n=0;n<16;n++){
    const a=tau*n/16
    k.gem('metal',gold,.086,.27,.059,x+.48*sin(a),.772,.48*cos(a),0,a,.392)
  }
  for(const [y,r] of [[.558,.466],[.772,.398],[1.058,1.097],[1.194,1.132]])k.ring('metal',brass,r,.031,x,y,0,0,0,PI/2)
  k.rod('metal',deep,[x,1.196,0],[x,1.224,0],1.034,1.021,64)
  for(let i=0;i<48;i++){
    const a=i*tau/48,major=i%4===0
    k.box('metal',major?brass:gold,major?.038:.021,.023,major?.231:.108,x+.871*sin(a),1.231,.871*cos(a),0,a)
    if(major){
      const px=x+.656*sin(a),pz=.656*cos(a)
      k.gem('light',glass,.059,.03,.096,px,1.235,pz,0,a)
    }
  }
  k.plaque('metal',gold,[[-.415,0],[.381,0],[.398,.64]],.076,.009,x,1.23,0,0,PI/2)
  for(const z of [-.195,.195]){
    k.ring('metal',jade,.149,.016,x,1.24,z,0,0,PI/2)
  }
  // A fork rising past the back of the dial to support the clock.
  for(const s of [-1,1]){
    const arch=[[.697,.482,-.12],[.856,1.109,-.846],[1.113,1.484,-.831],[1.082,2.203,-.603],[.862,2.784,-.554]]
    k.wire('metal',gold,arch.map(([u,v,w])=>[x+u*s,v,w]),.086,10,28)
    k.rod('metal',bronze,[x+.688*s,2.763,-.552],[x+1.16*s,2.763,-.552],.106)
    k.gem('metal',brass,.13,.174,.182,x+1.183*s,2.763,-.552)
  }
  const crystal=new T.MeshPhongMaterial({color:0xa2ecff,specular:0xffffff,shininess:69,transparent:true,opacity:.317,depthWrite:false})
  const glassware=new T.Group()
  root.add(glassware)
  glassware.position.set(x,2.763,-.552)
  const b=workshop(glassware,{...ctx.materials,crystal},false)
  b.ring('metal',teal,.809,.061)
  b.ring('metal',brass,.871,.02)
  for(const d of [-1,1]){
    const p=[[.047,0],[.069,.079],[.226,.301],[.286,.49],[.281,.576],[.232,.634],[0,.634]]
    const body=p.map(([u,v])=>[u,v*d])
    b.turn('crystal',0xffffff,d===1?body:body.reverse())
    b.rod('metal',gold,[0,d*.632,0],[0,d*.742,0],.438,.425,44)
    b.ring('metal',d===1?pearl:rose,.352,.014,0,d*.749,0,0,0,PI/2)
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2+PI/4,u=.372*sin(a),v=.372*cos(a)
    b.rod('metal',teal,[u,-.663,v],[u,.663,v],.027)
    for(const d of [-1,1])b.gem('metal',brass,.059,.122,.051,u,.47*d,v)
  }
  b.turn('light',brass,[[.019,.04],[.207,.318],[0,.326]])
  b.turn('light',gold,[[0,-.631],[.249,-.538],[.254,-.478],[0,-.36]])
  b.rod('light',pearl,[0,-.371,0],[0,-.248,0],.008)
  b.rod('light',pearl,[0,-.07,0],[0,.053,0],.008)
  b.gem('light',glass,.044,.055,.044,0,-.156,0)
  b.finish()
  ctx.animate((t,lit,age)=>{
    glassware.rotation.x=sin(t*1.71)*.124+tau*lit+tau*turn(age,2.6)
  })
  flowers(ctx,[[x-.21,.46,.427],[x-.401,.336,.717],[x-.526,.19,.85],[x-.858,.057,.986]],18)
  glow(ctx,x,2.784,-.484,1.562,0xffc45e)
  motes(ctx,x,1.296,0,.687,2.795,0xffeeb5)
}

// Swept, tapered vanes with curved barbs and a central ridge. Successive
// plates overlap like real flight feathers on the navigator's glider.
function vane(k,h,w,tint){
  const outline=[],spine=[]
  for(let i=0;i<=18;i++){
    const u=i/18,span=w*Math.pow(Math.max(0,sin(PI*u)),.78)*(1.36-.711*u)
    const x=-u*u*.133*h,y=u*h
    outline.push([x+span,y])
    spine.push([x,y,.056])
  }
  for(let j=17;j>0;j--){
    const u=j/18,span=w*Math.pow(sin(PI*u),.872)*(1.12-.31*u)
    outline.push([-u*u*.133*h-span,u*h])
  }
  k.plaque('metal',tint,outline,.067,.01)
  k.wire('metal',gold,spine,.027,6,20)
  for(let j=4;j<=14;j+=2){
    const [x,y]=spine[j],r=w*sin(PI*j/18)
    for(const s of [-1,1]){
      const end=spine[j+2]
      k.rod('metal',s===1?gold:brass,[x,y,.044],[end[0]+.748*s*r,end[1],.044],.014,.004,5)
    }
  }
}

// A route chart clips onto the front of the glider's plinth.
// The little tree at its destination replaces the usual compass rose.
function chart(ctx,x){
  const chart=joint(ctx,x,.916,.782,b=>{
    b.box('metal',bronze,.619,.535,.063)
    b.plaque('stone',pearl,[[-.275,-.211],[.191,-.221],[.272,-.147],[.282,.217],[-.26,.222]],.012,.005,0,0,.041)
    for(const h of [-.231,.241])b.rod('metal',gold,[-.343,h,.046],[.343,h,.046],.026)
    for(const d of [-1,1]){
      b.gem('metal',jade,.035,.046,.021,.231*d,.179,.063)
      b.box('metal',bronze,.031,.088,.029,d*.231,.211,.052)
    }
    const trail=[[-.19,-.124],[-.136,-.044],[-.16,.077],[-.046,.14],[.012,.049],[.168,.058]]
    b.wire('metal',rose,trail.map(([x,y])=>[x,y,.056]),.006,5,25)
    for(const [px,py] of trail.slice(0,-1))b.gem('metal',bronze,.019,.026,.008,px,py,.056)
    b.plaque('metal',teal,[[0,.143],[-.062,.045],[-.027,.057],[-.082,0],[-.019,.017],[-.014,-.045],[.014,-.045],[.019,.017],[.082,0],[.027,.057],[.062,.045]],.01,0,.168,.011,.059)
    for(const d of [-1,1])b.rod('metal',bronze,[d*.25,-.297,-.287],[d*.25,.23,-.025],.022)
  })
  chart.rotation.x=-.253
  // It folds up towards whoever reads it.
  ctx.animate((t,lit,age)=>{const s=swell(age,.35,1.4,1.2);chart.rotation.x=-.253-.32*s;chart.position.y=.916+.22*s;chart.scale.setScalar(1+.3*s)})
}

function wing(ctx){
  const {k,obstacle}=ctx,x=-2.517
  obstacle(x,0,1.147)
  foot(k,x,0,0,1.143)
  const outline=[[-.667,.412],[.571,.412],[.425,.695],[.188,1.143],[.096,1.712],[-.425,1.876],[-.416,1.071]]
  k.plaque('stone',marble,outline,.716,.039,x)
  k.plaque('metal',teal,[[0,0],[.711,0],[.303,.333],[.102,1.367],[-.182,.264]],.793,.017,x-.28,.453)
  k.gem('metal',gold,.17,.584,.128,x-.089,1.022,.363)
  const bearing=x-.095,y=1.818
  k.rod('metal',bronze,[bearing,y,-.629],[bearing,y,.719],.317,.328,36)
  for(let i=0;i<9;i++){
    const length=[1.893,2.88,3.816,4.526,5.17,5.765,6.247,6.822,7.168][i]
    const offset=(4-i)*.11
    const start=1.725-i*.224
    const opening=.089+i*.058
    const c=[teal,jade,gold,pearl][i%4]
    joint(ctx,bearing,y,offset,b=>{
      vane(b,length,.327+i*.019,c)
      b.plaque('metal',i%2?teal:gold,[[0,.091],[-.214,.779],[-.04,1.414],[.126,.642]],.04,.01,0,0,.062)
      b.gem('metal',i%2?coral:glass,.071,.292,.042,-.033,.734,.094)
    },(node,t,lit,age)=>{
      // Feather after feather the wing opens wide, and beats once.
      node.rotation.z=start-opening*(.22+.63*lit+.086*sin(t*.536)+.85*swell(age-(8-i)*.05,.4,.7,1.7)+.2*ring(age-.3,7,.9))
    })
  }
  for(const d of [-1,1]){
    const z=d*.636
    k.plaque('metal',deep,circle(32,.568),.13,.018,bearing,y,z)
    k.ring('metal',brass,.518,.049,bearing,y,z+d*.074)
    k.plaque('metal',gold,ornament(.465,.465,.533,8),.079,.014,bearing,y,z+d*.121)
    k.gem('metal',rose,.253,.341,.149,bearing,y,z+d*.17)
    k.gem('light',coral,.133,.204,.101,bearing,y,z+d*.274)
  }
  chart(ctx,x)
  flowers(ctx,[[x+.162,.788,.382],[x+.202,.384,.646],[x+.508,.224,.822],[x+.709,.093,.914]],18)
  motes(ctx,bearing,1.436,.036,1.339,4.721,0xffebb1)
  glow(ctx,bearing,y,.804,1.195,coral)
}

// A single axis transfers rotation between the outer ray wheel and the
// opposing inner plate. Uncovered rays frame the bright disc at sunset.
function sunGate(ctx){
  const {k,obstacle}=ctx,y=5.475
  for(const s of [-1,1]){
    const x=2.964*s
    obstacle(x,0,.896)
    foot(k,x,0,0,.895)
    // Outer pierced pier. The curved support rises directly to the axle.
    const pillar=[[-.541,.422],[.554,.422],[.36,2.252],[.465,3.072],[.065,3.819],[-.208,3.241],[-.277,1.53]]
    k.plaque('stone',marble,pillar.map(([u,v])=>[u*s,v]),.772,.06,x)
    for(const d of [-1,1]){
      k.gem('metal',teal,.32,1.378,.102,x,1.907,.438*d,-s*.066)
      k.gem('metal',brass,.171,1.014,.089,x,1.947,.491*d,-s*.066)
      k.gem('light',coral,.063,.603,.059,x,1.937,.544*d,-s*.066)
      const brace=[[2.997,2.24],[2.721,2.839],[2.869,3.612],[3.197,4.429],[3.132,5.083],[2.848,y]]
      k.wire('metal',bronze,brace.map(([u,v])=>[s*u,v,.241*d]),.112,10,33)
      k.wire('metal',brass,brace.map(([u,v])=>[s*u,v,.334*d]),.041,8,33)
      for(let j=0;j<4;j++){
        const h=2.727+j*.243
        const tip=[[0,0],[.297,.068],[1.423-j*.187,1.331],[.241,.414]]
        k.plaque('metal',j%2?teal:gold,tip.map(([u,v])=>[s*u,v]),.121,.026,x,h,.173*d)
      }
    }
    k.rod('metal',bronze,[2.427*s,y,0],[3.497*s,y,0],.178,.173)
    k.gem('metal',brass,.371,.678,.387,3.279*s,y,0)
    k.gem('light',glass,.141,.37,.285,3.279*s,y,.234)
    flowers(ctx,[[x,.667,.442],[x+.247*s,.373,.479],[x+.424*s,.192,.667],[x+.625*s,.085,.669]],21)
  }
  k.ring('metal',bronze,2.536,.143,0,y,0)
  for(const d of [-1,1]){
    k.ring('metal',brass,2.576,.028,0,y,.133*d)
    k.ring('metal',jade,2.481,.046,0,y,.117*d)
  }
  for(let j=0;j<36;j++){
    const a=j*tau/36,c=j%3===0?gold:pearl
    k.gem('metal',c,j%3===0?.284:.171,.081,.177,2.587*cos(a),y+2.587*sin(a),0,a)
  }
  joint(ctx,0,y,0,b=>{
    b.ring('metal',gold,1.306,.068)
    b.ring('metal',teal,1.413,.044)
    b.ring('light',brass,2.256,.02)
    const ray=[[1.329,-.084],[1.691,-.169],[2.302,.117],[1.761,.174],[1.568,.071],[1.336,.084]]
    for(let j=0;j<16;j++){
      const a=j*tau/16
      b.plaque('metal',j%2?gold:bronze,ray,.088,.012,0,0,0,a)
      const [xx,yy]=at(a,1.783)
      b.gem('metal',pearl,.441,.049,.073,xx,yy,0,a+.217)
      const [u,v]=at(a+tau/32,1.953)
      b.gem('light',j%2?coral:glass,.311,.071,.063,u,v,0,a+tau/32)
    }
  },(node,t,lit,age)=>{node.rotation.z=.071*t+.517*lit+tau*turn(age,3.2)})
  joint(ctx,0,y,0,b=>{
    b.plaque('metal',bronze,circle(60,1.095),.255,.053)
    b.ring('metal',brass,1.119,.051)
    for(const d of [-1,1]){
      b.plaque('metal',rose,circle(48,.934),.092,.019,0,0,.164*d)
      b.ring('metal',gold,.911,.039,0,0,.217*d)
      b.plaque('metal',brass,ornament(.806,.806,.479,12),.077,.026,0,0,.252*d)
      b.add('light',0xffd88b,new T.SphereGeometry(.397,32,16).scale(1,1,.6),0,0,.309*d)
      for(let j=0;j<32;j++){
        const [u,v]=at(tau*j/32,1.019)
        b.gem('metal',j%2?brass:jade,.069,.034,.033,u,v,.18*d,tau*j/32)
      }
    }
  },(node,t,lit,age)=>{node.rotation.z=-.086*t-.26*lit-tau*turn(age,3.2);node.scale.setScalar(1+.06*swell(age,.3,.8,1.6))})
  for(const d of [-1,1])glow(ctx,0,y,d*.63,3.863,0xff8f33,1.25)
  motes(ctx,0,.036,0,1.719,5.813,0xffca6b)
}

export function buildSunRelics({scene,ground,block,clock,sites,tex,touched}){
  const materials={
    stone:new T.MeshLambertMaterial({vertexColors:true}),
    metal:new T.MeshPhongMaterial({vertexColors:true,specular:0xcaa878,shininess:34,emissive:0x29140c}),
    leaf:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    fall:new T.MeshLambertMaterial({side:T.DoubleSide,emissive:0x4c2014}),
    light:new T.MeshBasicMaterial({vertexColors:true})
  }
  if(tex)materials.stone.onBeforeCompile=s=>{
    s.uniforms.noiseTex={value:tex}
    s.vertexShader='varying vec2 weather;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nweather=position.xy+position.z*vec2(.8,.34);')
    s.fragmentShader='varying vec2 weather;uniform sampler2D noiseTex;\n'+s.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      vec3 fine=texture2D(noiseTex,weather*.261).rgb;
      float large=texture2D(noiseTex,weather*.034).r;
      diffuseColor.rgb*=.698+.29*fine.r+.085*fine.g+.18*large;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.39,.55,.49),smoothstep(.661,.766,large+.086*(fine.r-.5)));`)
  }
  const map=lightMap()
  const contact=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  const shade=new T.MeshBasicMaterial({map,color:0x311527,opacity:.71,transparent:true,depthWrite:false})
  const updates=[chimes,sword,hours,wing,sunGate].map((build,i)=>{
    const {x,z,name}=sites[i],root=new T.Group()
    root.name=name
    root.position.set(x,ground(x,z),z)
    scene.add(root)
    const k=workshop(root,materials),events=[]
    let seed=11761+i*1771,lit=0,prev=0
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    function obstacle(u,v,r){
      block(x+u,z+v,r)
      const ao=new T.Mesh(contact,shade)
      ao.position.set(u,.017,v)
      ao.scale.setScalar(r*4.65)
      root.add(ao)
    }
    build({k,root,clock,materials,map,obstacle,random,animate:f=>events.push(f)})
    k.finish()
    return (t,visited)=>{
      const target=visited?.has(i)?1:0
      lit+=(target-lit)*(1-Math.exp(-2.12*Math.max(0,t-prev)))
      prev=t
      const age=since(touched,i,t)
      for(const event of events)event(t,lit,age)
    }
  })
  return (t,visited)=>{for(const update of updates)update(t,visited)}
}
