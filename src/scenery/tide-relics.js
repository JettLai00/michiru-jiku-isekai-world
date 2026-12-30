import * as T from 'three'
import {ring,swell,turn,since} from '../touch/answer.js'
import {region,random} from '../route.js'
import {workshop,lightMap,ornament,motes,glow} from './relics.js'

const {PI,sin,cos,pow,sqrt}=Math,tau=2*PI
const ink=0x183c56,lapis=0x1d64a5,aqua=0x56eff8,chalk=0xfdf5db,sun=0xffca63,brass=0xcc7830
const bronze=0x854526,wood=0x975139,rope=0xeaba82,coral=0xf76570,rose=0xffabc5
const indigo=0x433487,lagoon=0x167679,mist=0xabffe6,kelp=0x34bfaa,amber=0xffaa61
const tealBlue=0x164768,jadeColor=0x0889a8,glassBlue=0x7cbcfc
const vec=p=>new T.Vector3(...p)
const polar=(r,a,z=0)=>[r*cos(a),r*sin(a),z]
const regular=(n,r)=>Array.from({length:n},(_,j)=>polar(r,j*tau/n))

function pivot(ctx,x,y,z,build,motion){
  const g=new T.Group()
  ctx.root.add(g)
  const k=workshop(g,ctx.materials,!motion)
  g.position.set(x,y,z)
  build(k,g)
  k.finish()
  if(motion)ctx.animate((t,lit,age)=>motion(g,t,lit,age))
  return g
}

// Sample one parametric patch. A closed angular sweep shares normals at
// the final seam. Reversing the winding also reverses the inner normals.
function patch(rows,cols,point,closed=false,flip=false){
  const g=new T.BufferGeometry(),p=[],idx=[],stride=closed?cols:cols+1
  for(let i=0;i<=rows;i++)for(let j=0;j<stride;j++){
    p.push(...point(i/rows,j/cols))
    if(i>0&&j<cols){
      const a=i*stride+j,b=i*stride+(j+1)%stride
      if(flip)idx.push(a-stride,a,b-stride,b-stride,a,b)
      else idx.push(a-stride,b-stride,a,b-stride,b,a)
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

// Sweep the taper on a transported frame. Return the sampler so the
// collar mouldings and fluting actually follow the changing cross-section.
function tube(k,m,c,points,radius,steps=25,n=10,flute=0,flip=false){
  const curve=new T.CatmullRomCurve3(points.map(vec))
  const frame=curve.computeFrenetFrames(steps,false)
  const sample=(t,a,dr=0)=>{
    const i=Math.round(t*steps)
    const r=radius(t)*(1+flute*sin(a*8))+dr
    return curve.getPointAt(t).addScaledVector(frame.normals[i],r*cos(a))
      .addScaledVector(frame.binormals[i],r*sin(a)).toArray()
  }
  k.add(m,c,patch(steps,n,(t,v)=>sample(t,tau*v),true,flip))
  return sample
}
function collar(k,sample,t,r,c,z=0,n=25){
  const path=Array.from({length:n+1},(_,j)=>sample(t,j*tau/n,z))
  k.wire('metal',c,path,r,7,n)
}
function seat(ctx,x,r){
  const {k,obstacle}=ctx
  obstacle(x,0,r)
  k.rod('stone',ink,[x,-.163,0],[x,.156,0],r,r*.958,12)
  k.rod('metal',brass,[x,.14,0],[x,.212,0],r*.955,r*.877,12)
  k.rod('stone',chalk,[x,.21,0],[x,.441,0],r*.872,r*.701,12)
  k.rod('metal',lapis,[x,.426,0],[x,.496,0],r*.715,r*.656,12)
  for(let i=0;i<12;i++){
    const a=tau*i/12
    k.gem('metal',sun,.036,.093,.046,x+r*.783*sin(a),.332,r*.783*cos(a),0,a,-.513*r)
  }
}
function shoal(ctx,x,z,r){
  const {k,rng}=ctx
  for(let i=0;i<19;i++){
    const a=i*2.397,dist=r*(.59+.291*rng()),s=(.155+rng()*.19)*r
    k.add('stone',[lagoon,ink,indigo,0x52768e][i%4],new T.DodecahedronGeometry(s).scale(.92,1.2+rng(),.815),x+dist*cos(a),s*.28,z+dist*sin(a),rng(),a)
  }
  for(let i=0;i<33;i++){
    const a=i*2.4,dist=r*(.773+.184*rng())
    const size=.361+rng()*.553
    const g=patch(8,2,(v,u)=>[
      .091*(u-.5)*sin(PI*v)+.076*sin(6*v),v*size,
      .063*(u===.5?1:0)*sin(PI*v)+.36*v*v
    ])
    k.add('leaf',i%3?kelp:lagoon,g,x+dist*cos(a),-.058,z+dist*sin(a),.38*(rng()-.5),-a+1.6)
  }
}
function streamer(ctx,origin,length,w,c,phase,hang=false,lift=false){
  const rows=22,cols=8,p=patch(rows,cols,(v,u)=>[u,v,0])
  const colors=[]
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const edge=j===1||j===cols-1||i===2||i===rows-2
    const mark=(i===6||i===10)&&j===4||(i===7||i===9)&&Math.abs(j-4)===1||i===8&&Math.abs(j-4)<=2
    const tint=new T.Color(edge?sun:mark?chalk:c)
    colors.push(tint.r,tint.g,tint.b)
  }
  p.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const flag=new T.Mesh(p,ctx.materials.leaf)
  ctx.root.add(flag)
  flag.position.set(...origin)
  p.boundingSphere=new T.Sphere(new T.Vector3(),length+w+.67)
  const pos=p.attributes.position
  pos.setUsage(T.DynamicDrawUsage)
  ctx.animate((t,lit,age)=>{
    // Pulled loose, it streams out and settles again.
    const gust=swell(age-Math.abs(phase%2)*.12,.3,.7,2.2)
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const u=j/cols-.5,v=i/rows
      const f=v*length*(1-.154*Math.abs(u)*2)
      const a=f*2.249-t*3.67+phase+.53*u
      const ripple=v*(.211*sin(a)+.084*sin(a*2.517))*(1+1.1*gust)
      const cross=u*w*(1-.588*v)
      if(hang){
        // The updraft arrives at the cord first, then lifts the tips.
        const angle=.328+(lift?2.164*lit+.192*sin(t*1.254-v):.112*sin(t+phase-v))+.55*gust*v
        pos.setXYZ(i*(cols+1)+j,cross+.175*v+ripple*.34,-f*cos(angle),f*sin(angle)+ripple)
      }else pos.setXYZ(i*(cols+1)+j,f*(.714+.109*lit)+ripple*.318,cross+(lift?.212+.151*lit:-.204)*f+ripple,.41*f+.128*v*sin(a*.912))
    }
    pos.needsUpdate=true
    p.computeVertexNormals()
  })
}

// Separately suspended wind streamers trace the passing flock.
function loom(ctx){
  const {k}=ctx
  for(const s of [-1,1]){
    const x=2.856*s
    seat(ctx,x,.838)
    k.rod('stone',chalk,[x,.426,0],[x,4.241,0],.427,.246,12)
    k.rod('metal',tealBlue,[x,4.211,0],[x,6.774,0],.248,.122,12)
    for(const [y,r] of [[.58,.484],[.772,.451],[3.994,.319],[4.213,.343],[4.354,.288],[5.684,.217],[6.506,.221]]){
      k.rod('metal',brass,[x,y-.064,0],[x,y+.064,0],r,r*.98,16)
      k.ring('metal',sun,r,.018,x,y,0,0,0,PI/2)
    }
    for(let j=0;j<6;j++){
      const a=tau*j/6
      k.gem('metal',lapis,.135,.947,.082,x+.371*sin(a),1.974,.371*cos(a),0,a,-.048)
      k.gem('light',aqua,.036,.335,.025,x+.433*sin(a),1.974,.433*cos(a),0,a,-.048)
    }
    k.gem('metal',brass,.244,.657,.216,x,6.964,0)
    k.gem('light',mist,.133,.391,.236,x,6.953,0)
    for(let j=0;j<3;j++){
      const y=4.794+j*.881
      streamer(ctx,[x+.015,y,.071],2.214+j*.713,.559,[lapis,coral,lagoon][j],j+1.68*s,false,true)
    }
    k.wire('metal',bronze,[[x,2.793,0],[x*.813,3.77,0],[x*.714,4.331,0],[x*.441,4.682,0]],.049)
  }
  const ropeY=u=>4.513+.927*u*u
  for(const s of [-1,1]){
    const knots=Array.from({length:19},(_,j)=>[(j-9)*2.856/9,ropeY((j-9)/9),s*.143])
    k.wire('metal',s===1?rope:bronze,knots,.043,7,36)
  }
  for(let j=-3;j<=3;j++){
    const x=.647*j,h=ropeY(x/2.856)
    k.rod('metal',brass,[x,h,-.203],[x,h,.197],.059)
    k.gem('light',aqua,.085,.194,.082,x,h+.061,0)
    streamer(ctx,[x,h,.136],j===0?1.425:1.144-.066*Math.abs(j),.477,[coral,ink,jadeColor,ink][Math.abs(j)],j*1.41,true,true)
  }
  const cord=[[-2.594,1.933,.315],[-2.206,1.534,.461],[-1.751,1.927,.528],[-1.427,2.398,.413],[-1.409,4.761,.113]]
  const curve=new T.CatmullRomCurve3(cord.map(vec))
  k.wire('metal',rope,cord,.023,6,31)
  for(let j=0;j<5;j++)k.gem('light',chalk,.069,.066,.075,...curve.getPoint(.131+.071*j).toArray())
  motes(ctx,0,3.172,0,1.423,2.471,mist)
}

function horn(ctx){
  const {k}=ctx,x=-2.764
  seat(ctx,x,1.33)
  // Spiral out of the narrow opening to the great bell. Both walls share
  // the flared opening, bound with a heavy round brass lip.
  const path=Array.from({length:41},(_,i)=>{
    const u=i/40,a=u*tau*1.234-PI*.627,r=.241+1.44*u
    return [x+r*cos(a),2.745+r*sin(a),-.26+.463*u]
  })
  path.push([x+1.413,2.292,.638],[x+1.357,2.675,.991],[x+1.084,3.471,1.149],[x+.614,4.283,1.581])
  const radius=t=>.083+.19*t+.681*pow(t,13)
  const profile=tube(k,'metal',brass,path,radius,96,48,.031)
  tube(k,'metal',bronze,path,t=>radius(t)-.034,96,40,.031,true)
  for(const j of [0,12,24,36,48,60,72,79,80,86,89,91,94,96]){
    collar(k,profile,j/96,j===96?.063:.032,j%3?ink:sun,j===96?-.018:.003)
  }
  for(let i=0;i<8;i++){
    const a=tau*i/8+.111
    const line=Array.from({length:17},(_,j)=>profile((80+j)/96,a,.009))
    k.wire('metal',sun,line,.013,5,16)
  }
  // A short return bends the narrow end down toward the sea.
  k.wire('metal',brass,[[x-.056,2.019,-.243],[x-.323,2.218,-.265],path[0]],.079,12,17)
  k.ring('metal',sun,.082,.023,x-.056,2.019,-.243,.92,0,PI/2)
  for(const s of [-1,1]){
    k.rod('metal',ink,[x+.741*s,.476,0],[x+.74*s,1.655,0],.12,.091)
    k.gem('metal',sun,.148,.371,.123,x+s*.741,.924,0)
    k.rod('metal',brass,[x,.561,.192],[x+s*.741,1.508,0],.081)
  }
  k.rod('metal',ink,[x,.45,0],[x,1.092,0],.291,.185)
  k.gem('metal',sun,.261,.26,.206,x,.864,.069)
  // Slim outgoing wavefronts breathe at the horn's mouth.
  const mouth=vec(path.at(-1)),dir=mouth.clone().sub(vec(path.at(-2))).normalize()
  for(let i=0;i<2;i++){
    const wave=pivot(ctx,...path.at(-1),b=>b.ring('light',i===0?mist:aqua,1,.012),(g,t,lit,since)=>{
      // Blown, the waves run out fast and wide: two more of each, without a break.
      const blow=swell(since,.12,1.7,.9),age=(t*.263+i*.5+2*turn(since,2.4))%1
      g.scale.setScalar(1.022+age*(.593+2.6*blow))
      g.position.copy(mouth).addScaledVector(dir,.11+age*(1.319+lit*.44+3.4*blow))
      g.children[0].material.opacity=.643*sin(PI*age)
    })
    wave.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir)
    const m=wave.children[0].material.clone()
    m.transparent=true;m.depthWrite=false
    wave.children[0].material=m
  }
  glow(ctx,...path.at(-1),1.871,amber)
  motes(ctx,...path.at(-1),.739,1.417,mist)
}

function skiff(ctx){
  const {k,obstacle}=ctx,x=2.391
  for(const z of [-1.756,-.583,.583,1.756])obstacle(x,z,.896)
  const rail=(v,s,t)=>{
    const q=v*2-1,r=1-q*q
    return [x+s*r*(.322+.493*t),.129+.864*t+(.349+.31*t)*q*q,2.63*q]
  }
  // Clinker planks, sheer strakes and two laminated stemposts.
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const u=j/6
      k.add('leaf',j%2?wood:bronze,patch(25,3,(v,w)=>rail(v,s,u+w/6)))
      const seam=Array.from({length:24},(_,i)=>rail(i/23,s,u))
      k.wire('metal',j===5?brass:ink,seam,.014,5,32)
    }
    const top=Array.from({length:24},(_,i)=>rail(i/23,s,1))
    k.wire('metal',sun,top,.062,7,36)
    const post=rail(s>0?1:0,0,1)
    k.wire('metal',ink,[[x,1.239,2.463*s],post,[x,1.973,2.803*s],[x,2.127,2.684*s],[x,2.046,2.552*s]],.079,8,18)
    k.gem('light',aqua,.121,.183,.113,x,1.898,s*2.639)
    k.rod('metal',brass,[x,.488,2.63*s],[x,1.666,2.63*s],.059)
  }
  k.add('leaf',wood,patch(32,6,(v,u)=>rail(v,u*2-1,0)))
  for(const z of [-1.36,-.662,.703,1.441]){
    k.box('stone',wood,1.426*(1-(z/2.63)**2),.081,.312,x,.851+.072*z*z,z)
    k.rod('stone',ink,[x,-.058,z],[x,.372,z],.15)
    k.box('stone',bronze,1.011,.121,.191,x,.153+.042*z*z,z)
  }
  // A leather ship's log lies on the forward thwart. The metal crest
  // returns on the wrecked wheel below the surface.
  const pageY=.851+.072*.703*.703+.041
  k.box('stone',ink,.392,.071,.24,x-.193,pageY+.035,.703)
  k.box('stone',chalk,.366,.054,.221,x-.193,pageY+.062,.703)
  const cover=pivot(ctx,x-.389,pageY+.094,.703,b=>{
    b.box('stone',bronze,.392,.018,.24,.196,0,0)
    b.plaque('metal',sun,ornament(.105,.086,.311,8),.008,0,.196,.011,0,0,0,PI/2)
  })
  ctx.animate((t,lit,age)=>{cover.rotation.z=2.5*swell(age,.4,1.5,.7)+.04*ring(age-.35,16,.3)})
  // Pairs of mooring ropes sag to the carved fore and aft bollards.
  for(const s of [-1,1]){
    const px=x-.697,pz=1.844*s
    k.rod('stone',bronze,[px,-.09,pz],[px,.635,pz],.111,.077,14)
    k.rod('metal',brass,[px,.637,pz],[px,.766,pz],.126,.114,14)
    for(let j=0;j<4;j++)k.ring('stone',rope,.106,.021,px,.421+j*.046,pz,0,0,PI/2)
    k.wire('stone',rope,[[px,.54,pz],[px-.018,.506,1.956*s],[x-.432,.679,2.593*s],[x,1.633,2.657*s]],.027,7,22)
    for(let j=0;j<9;j++){
      const p=rail(.139+j*.09,s,.739)
      k.gem('metal',brass,.037,.036,.031,...p)
    }
  }
  k.rod('stone',wood,[x,.119,0],[x,5.216,0],.115,.068,16)
  k.rod('metal',brass,[x,3.976,-1.654],[x,4.903,1.696],.056)
  k.rod('metal',bronze,[x,1.31,-1.926],[x,1.31,1.358],.056)
  for(const s of [-1,1])k.wire('metal',rope,[[x,5.091,0],[x,3.124,s*1.1],[x,1.721,s*2.665]],.023)
  for(const side of [-1,1])k.wire('metal',rope,[[x,5.078,0],[x+.228*side,2.918,.249],[x+side*.715,1.05,.806]],.02)
  // The sail is cut on a sloping yard, with a broad blue field.
  const sail=(v,u)=>[x-.077-.679*sin(PI*u)*sin(PI*v),1.322+v*(2.654+.927*u),-1.916+.264*v+u*(3.282+.068*v)]
  for(let i=0;i<9;i++)k.add('leaf',[sun,lapis,lapis,chalk,coral,chalk,lapis,lapis,sun][i],patch(21,4,(v,u)=>sail(v,(i+u)/9)))
  for(let j=0;j<2;j++)k.wire('metal',rope,Array.from({length:10},(_,i)=>sail(i/9,j)),.023)
  streamer(ctx,[x,5.059,0],1.682,.412,coral,1.164)
  motes(ctx,x,.113,0,1.093,1.821,aqua)
}

function atlas(ctx){
  const x=-2.679,y=3.314,{k,rng}=ctx
  seat(ctx,x,1.296)
  k.turn('stone',lapis,[[.673,.459],[.29,.723],[.276,1.291],[.491,1.552],[.132,1.716],[0,1.729]],x)
  for(let j=0;j<10;j++){
    const a=tau*j/10
    k.gem('metal',sun,.056,.367,.036,x+.3*sin(a),1.006,.3*cos(a),0,a)
  }
  k.ring('metal',brass,1.778,.081,x,y,0)
  k.ring('metal',ink,1.615,.063,x,y,0)
  for(let i=0;i<24;i++){
    const a=tau*i/24
    const [u,v]=polar(1.685,a)
    k.gem('metal',sun,i%6?.19:.408,i%6?.044:.12,.108,x+u,y+v,0,a)
    if(i%6===0)k.gem('light',aqua,.177,.062,.125,x+u,y+v,0,a)
  }
  for(const s of [-1,1]){
    const leaf=[[-.116,0],[-.351,.221],[-.181,.507],[.359,.893],[1.119,.674],[1.616,.351],[.826,.37],[.561,.197],[.209,.067]]
    k.plaque('metal',chalk,leaf.map(([u,v])=>[u*s,v]),.083,.018,x,5.137,0)
    k.wire('metal',brass,[[x,5.113,.054],[x+.328*s,5.566,.054],[x+.783*s,5.641,.056],[x+1.535*s,5.496,.056]],.029)
  }
  // Both hemispheres are readable, including the rear of the instrument.
  pivot(ctx,x,y,0,b=>{
    b.rod('stone',ink,[0,0,-.076],[0,0,.076],1.418,1.418,84)
    b.ring('metal',sun,1.417,.079)
    for(const d of [-1,1]){
      for(const r of [.279,.619,1.091,1.29]){
        b.ring('metal',r===1.29?sun:lagoon,r,.012,0,0,.078*d)
      }
      b.plaque('metal',sun,ornament(.41,.41,.214,8),.018,.006,0,0,.091*d)
      b.gem('light',mist,.132,.132,.095,0,0,d*.119)
      for(let i=0;i<64;i++){
        const a=tau*i/64,[u,v]=polar(1.247,a)
        b.box('metal',brass,i%4?.061:.142,.018,.018,u,v,.079*d,a)
      }
      for(let j=0;j<6;j++){
        let last
        for(let i=0;i<6;i++){
          const a=j*tau/6+(i-2.5)*.134+.086*rng()
          const [u,v]=polar(.62+.418*rng(),a)
          const p=[u,v,d*.091]
          if(last)b.rod('metal',jadeColor,last,p,.008,.008,5)
          b.gem('light',i===2?sun:mist,.021,.036,.023,...p)
          last=p
        }
      }
    }
  },(g,t,lit,age)=>{g.rotation.z=.092*t+PI*lit+tau*turn(age,2.6);g.scale.setScalar(1+.03*ring(age-1.6,24,.3))})
  motes(ctx,x,1.668,.168,1.02,3.619,glassBlue)
  glow(ctx,x,y,.209,1.372,aqua)
}

function crossing(ctx){
  const {k}=ctx,y=5.21
  for(const s of [-1,1]){
    const x=s*2.946
    seat(ctx,x,.871)
    const beam=[[2.946,.373],[2.715,1.577],[2.802,2.879],[2.692,3.805],[2.113,4.362],[1.471,4.851],[1.061,y]]
    const path=beam.map(([u,v])=>[s*u,v,0])
    const profile=tube(k,'stone',chalk,path,t=>.22+.222*(1-t),42,24,.026)
    for(let j=4;j<42;j+=6)collar(k,profile,j/42,.035,sun)
    for(const side of [-1,1]){
      const trim=beam.map(([u,v],i)=>[u*s,v,(.43-i*.035)*side])
      k.wire('metal',brass,trim,.039,7,43)
      k.gem('metal',ink,.204,.876,.155,s*2.729,1.565,.469*side)
      k.gem('light',aqua,.111,.647,.096,s*2.729,1.565,.558*side)
    }
    // Offset overlapping feather plaques form two open wings.
    for(let i=0;i<8;i++){
      const len=4.833-i*.29,a=s*(.491-i*.167)
      const blade=[[0,0],[.649,.377],[len*.68,.338],[len,.137],[len*.817,-.107],[len*.621,-.252],[.83,-.211]]
      const u=s*(.979+.109*i),v=y+.366-.148*i,z=-.16+.081*i
      k.plaque('metal',i%3===1?lapis:tealBlue,blade.map(([p,q])=>[p*s,q]),.049,.009,u,v,z,a)
      const p1=[u+.432*s*cos(a),v+.432*s*sin(a),z+.03]
      const p2=[u+(len-.31)*s*cos(a),v+(len-.31)*s*sin(a)+.079,z+.031]
      k.rod('metal',sun,p1,p2,.041,.009,6)
    }
  }
  // The empty oculus leaves the actual sky visible from both directions.
  k.ring('metal',ink,1.041,.139,0,y+.248,.162)
  k.ring('metal',sun,1.1,.046,0,y+.248,.291)
  k.ring('light',aqua,.91,.033,0,y+.248,.204)
  for(let i=0;i<8;i++){
    const a=i*tau/8,[u,v]=polar(1.069,a)
    k.gem('metal',sun,i%2?.206:.433,.136,.133,u,y+.248+v,.278,a)
  }
  pivot(ctx,0,y+.248,.434,b=>{
    b.plaque('metal',sun,ornament(.628,.821,.277,4),.092,.017)
    b.gem('light',aqua,.187,.379,.158,0,0,.085)
  },(g,t,lit,age)=>{g.rotation.y=lit*PI+.334*sin(t*.903)+tau*turn(age,2);g.scale.setScalar(1+.3*swell(age,.25,.6,1.4))})
  motes(ctx,0,.074,0,1.616,4.768,mist)
  glow(ctx,0,y+.248,.704,2.369,aqua)
}

// The coral fan repeats a gently branching main rib. Secondary branches
// subdivide toward the growing edge with denser, brighter terminal tips.
function coralFan(ctx,x,y,z,s,h,levels){
  const {k,rng}=ctx
  function fork(origin,a,length,r,depth){
    const dir=a+.24*(rng()-.5)
    const mid=[origin[0]+sin(a)*length*.507,origin[1]+cos(a)*length*.495,origin[2]+length*.138*(rng()-.5)]
    const end=[mid[0]+sin(dir)*length*.532,mid[1]+cos(dir)*length*.493,mid[2]+length*.145*(rng()-.5)]
    const tint=depth===0?amber:depth===1?coral:depth===2?0xf94362:0x9f2e59
    const material=depth<2?'polyp':'reef'
    k.rod(material,tint,origin,mid,r,r*.864,depth>2?9:5)
    k.rod(material,tint,mid,end,r*.864,r*.649,depth>2?9:5)
    if(depth===0){
      k.add('light',rose,new T.IcosahedronGeometry(r*.901),...end)
    }else{
      for(const hand of [-1,1]){
        const angle=dir*.693+(.31+rng()*.477)*hand
        fork(end,angle,length*(.602+.175*rng()),r*.713,depth-1)
      }
    }
  }
  fork([x,y,z],s*.284,h,.124*h,levels)
}
function fans(ctx){
  const {k,obstacle}=ctx
  for(const s of [-1,1]){
    const x=s*2.784
    obstacle(x,0,1.163)
    shoal(ctx,x,0,1.13)
    const trunk=[[2.784,.047],[2.598,1.249],[2.714,2.123],[2.338,3.372],[1.421,3.967],[.456,4.516],[-.444,4.633]]
    tube(k,'reef',0xce3d65,trunk.map(([u,v],j)=>[u*s,v,.144*s*j]),t=>.344-.297*t,29,13,.031)
    const sway=pivot(ctx,x,0,0,b=>{for(let j=1;j<5;j++){
      const [u,v]=trunk[j]
      coralFan({...ctx,k:b},u*s-x,v,.144*s*j,s,j===1?1.128:1.29,4)
    }})
    ctx.animate((t,lit,age)=>{sway.rotation.z=s*.035*ring(age-(s>0?.12:0),4.6,1);sway.rotation.x=.02*ring(age,3.7,1.1)})
    coralFan(ctx,x,.139,-.196,s,.83,3)
    glow(ctx,x,3.126,.824,2.95,coral)
  }
  const pennant=[[-2.609,1.776,.331],[-2.162,1.402,.685],[-1.924,1.168,.64]]
  const curve=new T.CatmullRomCurve3(pennant.map(vec))
  k.wire('metal',rope,pennant,.024)
  for(let i=0;i<5;i++)k.gem('light',chalk,.062,.053,.071,...curve.getPoint(.078+i*.208).toArray())
  streamer(ctx,pennant.at(-1),.89,.364,coral,1.732,true)
  motes(ctx,0,.127,0,1.894,4.611,coral)
}

function pearl(ctx){
  const x=-2.656,{k,obstacle}=ctx
  obstacle(x,0,1.32)
  shoal(ctx,x,0,1.337)
  // A pair of fluted valves, sharing hinge dimensions and lip curves.
  // The back valve opens to reveal the light, exposing its nacre.
  for(const top of [false,true]){
    const hinge=pivot(ctx,x,.766,-1.102,b=>{
      function shell(t,v,dr){
        const a=(v-.5)*2.628
        const rib=cos(13*tau*v)
        const radius=2.517-.606*Math.abs(a)**1.656+.063*rib
        const r=.128+t*radius
        const bowl=.536*sin(t*PI)*cos(a*.935)
        return [r*sin(a)*.696,dr+(.039*rib*t-bowl)*(top?-1:1),r*cos(a)]
      }
      b.add('reef',top?rose:0xb96396,patch(19,130,(t,v)=>shell(t,v,top?.083:-.083),false,top))
      b.add('nacre',top?0xe8adfa:0xffcabd,patch(19,130,(t,v)=>shell(t,v,0),false,!top))
      for(let j=0;j<14;j++){
        const rib=Array.from({length:10},(_,i)=>shell(i/9,j/13,top?.068:-.068))
        b.wire('polyp',top?0xfc95d0:0xe2849b,rib,.027,6,12)
      }
      const lip=Array.from({length:131},(_,i)=>shell(1,i/130,top?.042:-.042))
      b.wire('nacre',chalk,lip,.061,7,130)
      for(const v of [0,1])b.wire('nacre',chalk,Array.from({length:12},(_,i)=>shell(i/11,v,top?.042:-.042)),.061)
    },top?(g,t,lit,age)=>{g.rotation.x=-1.352-.226*lit+.039*sin(t*.851)+.5*swell(age,.3,.05,.5)-.22*swell(age-.6,.5,.9,1.6)}:null)
    if(!top)hinge.rotation.x=-.078
  }
  k.rod('metal',brass,[x-.382,.716,-1.101],[x+.382,.716,-1.101],.128)
  const gem=new T.Mesh(new T.SphereGeometry(.592,64,42),new T.ShaderMaterial({
    fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),clock:ctx.clock},
    vertexShader:`
      #include <fog_pars_vertex>
      varying vec3 N,V;
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal;
        V=-mvPosition.xyz;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      uniform float clock;
      varying vec3 N,V;
      void main(){
        vec3 n=normalize(N),v=normalize(V),r=reflect(-v,n);
        float rim=1.-max(0.,dot(v,n));
        float light=pow(max(0.,dot(r,normalize(vec3(-.48,.57,.45)))),11.);
        float cloud=sin(r.x*13.+r.z*7.+clock*.39)+.46*cos(r.z*18.-7.*r.x);
        vec3 sky=mix(vec3(.29,.74,1.),vec3(1.,.94,.84),smoothstep(.13,.61,cloud-r.y*2.));
        vec3 hue=.71+.27*cos(vec3(1.3,3.36,4.9)+r.y*2.93+rim*10.+.6*r.z);
        vec3 c=mix(hue,sky,.74*smoothstep(-.24,.14,r.y));
        c+=.39*light+.81*light*light+.44*rim+.23*pow(1.-rim,4.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  }))
  gem.position.set(x,1.112,.08)
  ctx.root.add(gem)
  ctx.animate((t,lit,age)=>{const s=swell(age-.45,.5,.9,1.6);gem.position.y=1.057+.173*lit+.032*sin(t*1.241)+.3*s;gem.scale.setScalar(1+.14*s)})
  glow(ctx,x,1.166,.208,3.127,0xd691fd)
  motes(ctx,x,.724,.344,1.038,2.549,mist)
}

// A steering pedestal still holds the axle amongst the broken deck
// timbers. The helm is the only part of the wreck that still moves.
function helm(ctx){
  const {k,obstacle,rng}=ctx,x=2.715,y=2.072
  obstacle(x,0,1.317)
  shoal(ctx,x,0,1.33)
  k.plaque('stone',bronze,[[-.462,-.083],[-.367,1.478],[-.149,2.288],[.198,2.301],[.359,1.369],[.591,-.09]],.676,.029,x,0,-.384)
  for(const s of [-1,1]){
    k.rod('metal',brass,[x+s*.35,.704,-.057],[x+s*.182,2.199,-.057],.048)
    k.rod('stone',wood,[x+s*.17,1.075,-.533],[x+s*.731,.087,-.43],.112)
  }
  // Splintered strakes lean into underlying ribs on the wreck's stern.
  for(let j=0;j<7;j++){
    const px=x+(j-3)*.347,h=.546+rng()*.497
    const board=[[-.16,.079],[.158,.069],[.16,h+.131],[.06,h+.028],[-.016,h+.236],[-.011,h-.023],[-.11,h+.194],[-.16,h]]
    k.plaque('stone',j%2?bronze:wood,board,.072,.009,px,-.119,-1.074,-.023,.045,-.294)
    for(const s of [-1,1])k.gem('metal',brass,.023,.022,.02,px+s*.123,.334,-1.146)
  }
  k.box('stone',ink,2.552,.185,.186,x,.302,-1.246)
  k.rod('metal',ink,[x,y,-.875],[x,y,.495],.16,.137,22)
  k.rod('stone',bronze,[x+.696,-.146,-.727],[x+1.159,3.857,-1.067],.163,.106)
  for(let i=0;i<3;i++)k.ring('stone',rope,.119,.023,x+1.108+i*.006,3.445+i*.049,-1.032,-.117,0,PI/2-.085)
  k.wire('stone',rope,[[x+1.12,3.548,-1.056],[x+.277,2.876,-.936],[x,2.655,-.856],[x-.348,2.379,-.717],[x-.726,.123,-.791]],.033,8,32)
  pivot(ctx,x,y,.398,b=>{
    b.ring('stone',wood,.997,.115)
    b.ring('metal',brass,.947,.026,0,0,.098)
    b.ring('metal',sun,1.049,.026,0,0,.098)
    b.ring('metal',ink,.994,.038,0,0,-.107)
    for(let i=0;i<10;i++){
      const a=tau*i/10
      const end=r=>polar(r,a)
      for(const [r,t,r0,r1,c] of [[.159,.391,.073,.049,bronze],[.375,.639,.081,.077,wood],[.611,1.161,.046,.061,bronze],[1.147,1.378,.081,.053,wood],[1.371,1.458,.086,.041,brass]]){
        b.rod('metal',c,end(r),end(t),r0,r1,11)
      }
      b.gem('metal',sun,.073,.111,.066,...polar(.995,a,.108),a)
      b.gem('light',i%2?amber:aqua,.04,.067,.028,...polar(.995,a,.155),a)
    }
    b.rod('stone',ink,[0,0,-.186],[0,0,.197],.239,.224,32)
    b.ring('metal',sun,.211,.033,0,0,.201)
    b.plaque('metal',brass,ornament(.171,.171,.43,8),.021,.005,0,0,.229)
    b.gem('light',mist,.071,.079,.11,0,0,.241)
  },(g,t,lit,age)=>{g.rotation.z=.123*t+.19*sin(.449*t)+1.774*lit-tau*turn(age,2.8)+.09*ring(age-1.9,9,.5)})
  coralFan(ctx,x-.76,.09,-.826,-1,.491,3)
  glow(ctx,x,y,.739,1.423,mist)
  motes(ctx,x,.281,.668,.723,2.973,mist)
}

function choir(ctx){
  const {k,obstacle}=ctx
  const tones=[]
  for(const s of [-1,1]){
    const x=2.839*s
    obstacle(x,0,1.29)
    shoal(ctx,x,0,1.27)
    for(let i=0;i<5;i++){
      const px=x+(i-2)*.441,pz=.428*cos(2.36*i),h=[2.17,3.369,4.481,3.095,2.712][i]+.47*sin(3*i+s)
      const r=i===2?.309:.218
      const shade=[0x3e66ce,0x4973cf,0x27a9ab,0x6c54ce,0xd178b6][i]
      // Six-sided, hollow crystalline resonators with an inclined mouth.
      const side=(v,u,radius)=>{
        const a=tau*u
        return [px+radius*sin(a),v*(h+.193*cos(a)),pz+radius*cos(a)]
      }
      const poly=(r,d,inv=false)=>patch(1,6,(v,u)=>side(v,u,r+d*v),true,inv).toNonIndexed()
      const outside=poly(r*.863,r*.137),inside=poly(r*.729,r*.125,true)
      outside.computeVertexNormals()
      inside.computeVertexNormals()
      k.add('reef',shade,outside)
      k.add('reef',ink,inside)
      k.add('polyp',aqua,patch(1,6,(v,u)=>side(1,u,r*(1-.146*v)),true))
      for(let j=0;j<6;j++){
        const a=tau*j/6
        k.rod('polyp',i===2?glassBlue:shade,side(.15,j/6,r*.882),side(.997,j/6,r),.021,.014,5)
        k.gem('metal',ink,.048,.291,.034,px+r*.814*sin(a+PI/6),h*.623,pz+r*.814*cos(a+PI/6),0,a+PI/6)
      }
      for(const t of [.394,.836]){
        const tubeR=r*(.863+.137*t)
        k.add('metal',brass,new T.TorusGeometry(tubeR,.023,6,6).rotateZ(PI/2),px,h*t,pz,0,0,PI/2)
      }
      k.rod('light',aqua,[px,h-.295,pz],[px,h-.261,pz],r*.862,r*.862,6)
      tones.push({px,h,pz,i,s})
    }
    motes(ctx,x,1.791,0,.964,3.462,mist)
    glow(ctx,x,4.337,0,2.328,glassBlue)
  }
  const node=new T.Object3D(),g=new T.OctahedronGeometry().scale(.089,.172,.089)
  const choir=new T.InstancedMesh(g,new T.MeshBasicMaterial(),tones.length)
  choir.boundingSphere=new T.Sphere(new T.Vector3(0,3,0),5.5)
  choir.instanceMatrix.setUsage(T.DynamicDrawUsage)
  tones.forEach(({i},j)=>choir.setColorAt(j,new T.Color(i%2?amber:mist)))
  ctx.root.add(choir)
  ctx.animate((t,lit,age)=>{
    for(let j=0;j<tones.length;j++){
      // One pipe after the other throws its note up.
      const sung=swell(age-(j%5)*.16-(j>4?.08:0),.12,.12,.7)
      const {px,h,pz,i,s}=tones[j],phase=t*(1.763+i*.246)+i+s
      node.position.set(px,h+.394+.124*sin(phase)+.139*lit+.85*sung,pz)
      node.rotation.y=.744*t+i
      node.scale.setScalar(.81+.164*cos(phase)+.16*lit+1.1*sung)
      node.updateMatrix()
      choir.setMatrixAt(j,node.matrix)
    }
    choir.instanceMatrix.needsUpdate=true
  })
}

// Ribbon spirals with a raised center rib. Gold and luminous strands
// trace the exact same curve as each carved shell, including the tips.
function spiral(k,phase,c,tip){
  const sample=(u,v)=>{
    const a=phase+u*2.421
    const width=.276*pow(Math.max(0,sin(u*PI)),.588)
    const r=1.527+.965*u+v*width
    return polar(r,a,.102*cos(.842+u*tau)+width*(1-v*v)*.42)
  }
  k.add('leaf',c,patch(34,6,(u,v)=>sample(u,2*v-1)))
  for(const q of [-1,0,1]){
    const p=Array.from({length:35},(_,i)=>sample(i/34,q))
    k.wire(q===0?'light':'metal',q===0?tip:brass,p,q===0?.025:.036,6,34)
  }
}
function eye(ctx){
  const {k,obstacle}=ctx,y=5.29
  for(const s of [-1,1]){
    const x=s*2.852
    obstacle(x,0,1.19)
    shoal(ctx,x,0,1.205)
    // Paired tapering roots curl up to the rim.
    for(const d of [-1,1]){
      const path=[[3.123,.124,.122],[2.711,.91,.256],[2.312,1.679,.373],[2.27,2.571,.383],[2.433,3.681,.198],[2.574,4.522,.041],[2.511,y,.036]]
      const rib=tube(k,'reef',d===1?0x3d4b98:0x195376,path.map(([u,v,w])=>[s*u,v,d*w]),u=>.434-.318*u,32,12,.048)
      for(const n of [5,16,24])collar(k,rib,n/32,.034,n===16?sun:kelp)
    }
    k.gem('metal',sun,.243,.852,.173,s*2.309,1.759,.626)
    k.gem('light',mist,.115,.52,.127,s*2.308,1.789,.714)
    coralFan(ctx,x,.181,.629,s,.729,3)
  }
  k.ring('reef',ink,2.569,.113,0,y,0)
  k.ring('light',aqua,2.536,.036,0,y,.104)
  for(let j=0;j<24;j++){
    const a=tau*j/24,[x,z]=polar(2.612,a)
    k.gem('metal',j%2?brass:indigo,j%3?.219:.367,.103,.167,x,y+z,0,a)
    k.gem('light',j%2?mist:rose,.096,.063,.048,x,y+z,.15,a)
  }
  pivot(ctx,0,y,.284,b=>{
    for(let j=0;j<8;j++)spiral(b,j*tau/8,j%2===0?indigo:lagoon,j%2?mist:0x83adff)
    b.ring('metal',sun,1.499,.053)
  },(g,t,lit,age)=>{g.rotation.z=t*.153+lit*1.641+tau*turn(age,3.2)})
  // A bowl of water held vertically in the ring. Its slow ripples fade
  // near the centre so the far side is always visible on approach.
  const membrane=new T.Mesh(new T.CircleGeometry(1.467,88),new T.ShaderMaterial({
    uniforms:{clock:ctx.clock},
    transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec2 v;
      void main(){
        float r=length(v);
        float a=atan(v.y,v.x);
        float w=.5+.5*sin(7.*a+r*18.+clock*1.9+.48*sin(16.*a-3.*clock));
        float l=.5+.5*cos(17.*r-2.*clock+1.71*w);
        vec3 c=mix(vec3(.18,.5,.94),vec3(.56,1.,.97),r);
        gl_FragColor=vec4(c,(.19+.36*pow(w,4.)+.344*l*l)*smoothstep(.07,.97,r));
      }`
  }))
  membrane.position.set(0,y,.237)
  ctx.root.add(membrane)
  ctx.animate((t,lit,age)=>{membrane.position.z=.237+.28*ring(age,8,.7);membrane.scale.setScalar(1+.05*ring(age,11,.7))})
  glow(ctx,0,y,.461,4.039,aqua)
  motes(ctx,0,.116,.36,1.454,5.449,mist)
}

export function buildTideRelics({scene,ground,block,clock,sites,tex,touched}){
  const submerged=region===4
  const materials={
    stone:new T.MeshLambertMaterial({vertexColors:true}),
    metal:new T.MeshPhongMaterial({vertexColors:true,specular:0xcda565,emissive:0x1b110c,shininess:29}),
    leaf:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    light:new T.MeshBasicMaterial({vertexColors:true}),
    reef:new T.MeshPhongMaterial({vertexColors:true,specular:0x5064ad,shininess:25}),
    polyp:new T.MeshBasicMaterial({vertexColors:true}),
    nacre:new T.MeshPhongMaterial({vertexColors:true,specular:0xf9f4ff,shininess:22,emissive:0x332640})
  }
  if(tex){
    for(const material of [materials.stone,materials.reef])material.onBeforeCompile=s=>{
      s.uniforms.patina={value:tex}
      s.vertexShader='varying vec2 tideP;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ntideP=position.xy+position.z*vec2(.516,.933);')
      s.fragmentShader='uniform sampler2D patina; varying vec2 tideP;\n'+s.fragmentShader.replace(
        '#include <color_fragment>',`#include <color_fragment>
        float n=texture2D(patina,tideP*.055).r;
        vec3 grit=texture2D(patina,tideP*.371).rgb;
        diffuseColor.rgb*=.671+.176*n+.339*grit.r+.103*grit.g;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.672,.634),smoothstep(.621,.776,n+.083*(grit.r-.5)));`)
    }
    if(submerged)materials.reef.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.264;')
    }
  }
  const map=lightMap(),contact=new T.PlaneGeometry(1,1).rotateX(-PI/2)
  const shade=new T.MeshBasicMaterial({map,color:0x13152d,transparent:true,opacity:.697,depthWrite:false})
  const builders=submerged?[fans,pearl,helm,choir,eye]:[loom,horn,skiff,atlas,crossing]
  const updates=builders.map((build,i)=>{
    const {x,z,name}=sites[i],root=new T.Group(),k=workshop(root,materials),events=[]
    root.position.set(x,ground(x,z),z)
    root.name=name
    scene.add(root)
    function obstacle(u,v,r){
      block(x+u,z+v,r)
      const shadow=new T.Mesh(contact,shade)
      shadow.position.set(u,.019,v)
      shadow.scale.setScalar(r*4.136)
      root.add(shadow)
    }
    build({k,root,clock,materials,map,obstacle,rng:random(i*613+317),animate:f=>events.push(f)})
    k.finish()
    let lit=0,prev=0
    return (t,visited)=>{
      lit+=((visited?.has(i)?1:0)-lit)*(1-Math.exp(-1.946*Math.max(0,t-prev)))
      prev=t
      const age=since(touched,i,t)
      for(const event of events)event(t,lit,age)
    }
  })
  return (t,visited)=>{for(const update of updates)update(t,visited)}
}
