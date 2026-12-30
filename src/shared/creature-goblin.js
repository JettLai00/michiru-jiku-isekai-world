import * as T from 'three'

const V=(...p)=>new T.Vector3(...p), C=c=>new T.Color(c)
const {sin,cos,PI,sqrt,abs,exp}=Math, tau=PI*2
const clamp=x=>Math.min(1,Math.max(x,0))
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const mix=(a,b,t)=>C(a).lerp(C(b),clamp(t))
const tint=(c,v)=>C(c).multiplyScalar(v)
const bell=(x,w)=>exp(-(x*x)/(w*w))
const joint=(parent,name,x=0,y=0,z=0)=>{
  const g=new T.Group()
  g.name=name
  g.position.set(x,y,z)
  parent?.add(g)
  return g
}
function interpolate(keys,t){
  const h=clamp(t)*(keys.length-1),i=Math.floor(h),u=h-i
  const a=keys[i-1]||keys[i],b=keys[i],c=keys[i+1]||b,d=keys[i+2]||c
  return b.map((x,j)=>x+u*.5*(c[j]-a[j]+u*(2*a[j]-5*x+4*c[j]-d[j]+u*(3*(x-c[j])+d[j]-a[j]))))
}

// Fewer steps round and along make the same shapes lighter for the crowd in
// Lanternwick. What would be smaller than a coin is left out there.
let detail=1
const fewer=(n,least)=>detail<1?Math.max(least,Math.round(n*detail)):n

// One buffer for each joint/material pairing. The last angular segment
// shares vertices with the first so there is no highlight seam.
class Shell{
  constructor(parent,mat){this.parent=parent;this.mat=mat;this.p=[];this.c=[];this.idx=[];this.uv=[]}
  rings(n,m,fn,reverse=false,least=3){
    n=fewer(n,5);m=fewer(m,Math.min(m,least))
    let prev,wasPole
    for(let j=0;j<=m;j++){
      const point=fn(j/m)
      const pole=(j===0||j===m)&&point(0)[0].distanceToSquared(point(PI)[0])<1e-15
      const current=this.p.length/3
      for(let i=0;i<n;i++){
        if(!pole||i===0){
          const [p,c]=point(tau*i/n)
          this.p.push(p.x,p.y,p.z)
          const color=c.isColor?c:C(c)
          this.c.push(color.r,color.g,color.b)
          if(this.mat.map){
            if(this.mat.map.name==='Wool')this.uv.push((p.x+.83*p.z)*3.67,p.y*3.67)
            else this.uv.push(1-abs(2*i/n-1),j/m)
          }
        }
        if(!j)continue
        const a=prev+(wasPole?0:i),b=prev+(i+1)%n
        const c=current+(pole?0:i),d=current+(i+1)%n
        if(!wasPole)reverse?this.idx.push(a,c,b):this.idx.push(a,b,c)
        if(!pole){
          const v=wasPole?a:b
          reverse?this.idx.push(v,c,d):this.idx.push(v,d,c)
        }
      }
      prev=current
      wasPole=pole
    }
  }
  oval(x,y,z,w,h,d,col,n=16,m=10){
    if(detail<1&&Math.max(w,h,d)<.022)return
    this.rings(n,m,t=>{
      const q=(t-.5)*PI
      return a=>[V(x+w*cos(q)*sin(a),y+h*sin(q),z+d*cos(q)*cos(a)),typeof col==='function'?col(t,a):col]
    })
  }
  loft(rows,col,n=36,m=rows.length*2,deform){
    this.rings(n,m,t=>{
      const [y,w,d,z=0,x=0]=interpolate(rows,t)
      return a=>{
        const p=V(x+w*sin(a),y,z+d*cos(a))
        deform?.(p,a,t)
        return [p,typeof col==='function'?col(t,a,p):col]
      }
    },false,rows.length<13?rows.length:3)
  }
  pipe(points,col,n=10,m=points.length*2,side){
    if(detail<1&&Math.max(...points.map(p=>p[3]))<.0085)return
    const loop=V(...points[0]).distanceToSquared(V(...points.at(-1)))<1e-12
    let u=side?.clone(),seam
    this.rings(n,m,t=>{
      const [x,y,z,w,d=w]=interpolate(points,t)
      const axis=V(...interpolate(points,t+.001)).sub(V(...interpolate(points,t-.001))).normalize()
      if(loop&&(t===0||t===1)){
        axis.copy(V(...points[1])).sub(V(...points.at(-2))).normalize()
        if(t===1)u=seam
      }
      if(!u)u=abs(axis.x)<.8?V(1,0,0):V(0,1,0)
      const v=V().crossVectors(axis,u).normalize()
      u=V().crossVectors(v,axis)
      if(loop&&t===0)seam=u
      return a=>[V(x,y,z).addScaledVector(u,w*cos(a)).addScaledVector(v,d*sin(a)),
        typeof col==='function'?col(t,a):col]
    })
  }
  hoop(x,y,z,w,h,r,col,angle=0,n=36){
    if(detail<1&&r<.0085)return
    this.rings(10,n,t=>{
      const q=t*tau
      return a=>{
        const offset=(w+r*cos(a))*cos(q)
        return [V(x+offset*cos(angle)+r*sin(a)*sin(angle),y+(h+r*cos(a))*sin(q),z-offset*sin(angle)+r*sin(a)*cos(angle)),col]
      }
    },true,Math.min(n,18))
  }
  finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    if(this.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,this.mat)
    mesh.castShadow=mesh.receiveShadow=!this.mat.isMeshBasicMaterial
    this.parent.add(mesh)
    return mesh
  }
}
// Mipmapped, locally anchored pigment. Hair coordinates follow the
// transported frame of each lock. Cloth uses a crossed twill weave.
function fibers(wool){
  const n=128,bytes=new Uint8Array(4*n*n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*tau/n,v=y*tau/n
    const noise=sin(x*32.73+y*74.23)*2312.71%1
    const f=u*11+.47*sin(v)+.47*sin(u*5+v)+.26*sin(u*4-v)
    const value=wool ? 199+19*sin(32*u+16*v)+15*cos(32*v-16*u)+11*noise :
      183+21*sin(f)+28*sin(2*f+.53*sin(13*u))+20*cos(4*f)+10*noise
    const j=(x+y*n)*4
    bytes[j]=Math.min(255,value)
    bytes[j+1]=Math.min(255,wool?value:value*.94+7)
    bytes[j+2]=Math.min(255,wool?value:value*.85+21)
    bytes[j+3]=255
  }
  const map=new T.DataTexture(bytes,n,n)
  map.name=wool?'Wool':'Locks'
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.needsUpdate=true
  return map
}
const green=0x92bd4d,sage=0xb0cf61,pine=0x547731,blush=0xd98950
const espresso=0x341a20,cocoa=0x5c2c20,hide=0x873e22,edge=0xbd6931
const gold=0xf2ac47,bronze=0xb46127,flax=0xffda8c,ivory=0xffedbc
const red=0xce3021,coral=0xf25424,navy=0x133247,blue=0x176777

// One smooth head with full cheeks, a small nose and a chin. Eyes, brows and
// mouth are the painting on it (src/realms/trader-face.js).
function radius(y){return sqrt(Math.max(0,1-(y/.584)**2))}
function width(y){return .644*radius(y)*(1-.17*ease(-.16,-.5,y)+.041*bell(y+.118,.112))}
const relief=(x,y)=>.062*bell(abs(x)-.33,.19)*bell(y+.17,.16)+.085*bell(x,.07)*bell(y+.095,.06)+.05*bell(x,.2)*bell(y+.42,.12)
// Where the painted face lies in its picture, seen from the front.
export const FACE={wide:1.8,middle:0}
function face(skin){
  skin.rings(150,96,t=>{
    const y=.584*sin((t-.5)*PI)
    return a=>{
      const x=width(y)*sin(a),q=cos(a)
      return [V(x,y,q*.522*radius(y)+relief(x,y)*ease(.05,.6,q)),0xffffff]
    }
  })
}

function hairAndGoggles(head,mats){
  const hair=new Shell(head,mats.hair),leather=new Shell(head,mats.hide)
  const metal=new Shell(head,mats.brass),glass=new Shell(head,mats.glass),lights=new Shell(head,mats.light)
  const auburn=0x84361c
  const lock=(points,side=V(0,0,1))=>hair.pipe(points,(t,a)=>tint(mix(cocoa,auburn,t),
    .91+.21*cos(5*a+2*t)+.075*sin(11*a+t)),26,20,side)
  hair.oval(0,.118,-.173,.648,.532,.47,(t,a)=>tint(mix(espresso,cocoa,t),1+.11*sin(31*a+t*2)),74,35)
  for(let i=0;i<=19;i++){
    const a=1.13+i*(tau-2.26)/19,r=.65+.034*sin(7*i),h=.24+.072*sin(5*i)
    const p=(b,y,k,w,d)=>[r*k*sin(b),y,r*k*cos(b)-.038,w,d]
    lock([p(a+.21,.505,.44,.08,.083),p(a+.152,.354,.85,.127,.103),
      p(a,.156,.997,.132,.089),p(a-.051,-.056,1,.112,.061),p(a+.043,-h,1.038,0,0)],V(cos(a),0,-sin(a)))
  }
  for(let i=0;i<8;i++){
    const z=.299-i*.098,l=.523+.132*sin(i*1.4)
    lock([[-.488,.195,z-.035,.078,.074],[-.343,.48,z,.114,.117],
      [-.057,.626+.032*sin(i),z,.13,.133],[.212,.649,z-.038,.101,.107],[l,.75-.19*sin(i*2),z-.12,0,0]])
  }
  lock([[-.411,.361,.16,.101,.088],[-.298,.593,.246,.091,.094],
    [-.231,.766,.18,.046,.043],[-.322,.853,.127,0,0]])
  for(const s of [-1,1]){
    lock([[.33*s,.41,.266,.091,.078],[.489*s,.305,.333,.108,.092],
      [.527*s,.147,.34,.083,.067],[.589*s,-.047,.297,0,0]],V(1,0,0))
  }
  const strap=[]
  for(let i=0;i<=54;i++){
    const a=tau*i/54+1.7
    strap.push([.636*sin(a),.316+.101*cos(a),.55*cos(a)-.076,.071,.023])
  }
  leather.pipe(strap,hide,14,64,V(0,1,0))
  for(const s of [-1,1]){
    const x=.207*s,y=.454,z=.408
    leather.oval(x,y,z,.19,.181,.105,espresso,30,18)
    metal.hoop(x,y,z+.06,.17,.164,.022,bronze)
    glass.oval(x,y,z+.089,.141,.139,.07,(t,a)=>mix(0x139f9e,0x0e2039,ease(.1,.74,t)),32,20)
    metal.hoop(x,y,z+.112,.147,.145,.021,gold)
    metal.hoop(x,y,z+.127,.133,.13,.007,flax)
    for(let j=0;j<8;j++)metal.oval(x+.159*sin(PI*j/4),y+.155*cos(PI*j/4),z+.132,.01,.01,.007,bronze,8,5)
    lights.pipe([[x-.111,y+.016,z+.132,0],[x-.086,y+.062,z+.138,.008],
      [x-.044,y+.09,z+.138,.009],[x-.013,y+.104,z+.133,0]],0xbaffff,8,14)
    lights.oval(x+.071,y-.059,z+.143,.015,.014,.009,0x85f5fc)
  }
  metal.pipe([[-.06,.449,.501,.022],[0,.47,.532,.021],[.06,.449,.501,.022]],gold)
  hair.finish().castShadow=false
  metal.finish();leather.finish();glass.finish();lights.finish()
}

function legs(root,mats){
  const pants=new Shell(root,mats.cloth)
  for(const s of [-1,1]){
    const foot=joint(root,'Boot',s*.292,0,s*.074)
    foot.rotation.y=s*.37
    const boot=new Shell(foot,mats.hide),metal=new Shell(foot,mats.brass)
    pants.pipe([[s*.288,.287,s*.065,.127],[s*.287,.459,s*.074,.137],
      [s*.277,.571,s*.073+.025,.179],[s*.241,.684,s*.062,.202],
      [s*.186,.9,0,.222],[s*.138,1.057,0,.15]],(t,a)=>tint(navy,1+.15*sin(8*a+t*4)),32,30)
    boot.loft([[0,0,0,.129],[0,.185,.299,.129],[.015,.209,.323,.129],[.069,.214,.327,.129],
      [.086,.213,.327,.129],[.091,.197,.31,.129],[.095,0,0,.129]],(t)=>t>.68?edge:espresso,44,18,p=>{p.y=Math.max(0,p.y)})
    boot.loft([[.067,.195,.302,.124],[.124,.204,.318,.13],[.188,.201,.315,.137],
      [.249,.183,.287,.128],[.273,.163,.218,.069],[.31,.157,.176,.019],[.356,.169,.162,0],
      [.383,.16,.16,0],[.415,.171,.17,0],[.472,.18,.173,0]],(t,a)=>tint(mix(edge,hide,.2+.65*t-.24*cos(a)),1+.055*sin(a*7+t)),40,36)
    boot.loft([[.384,.151,.154,0],[.397,.191,.199,0],[.435,.205,.21,0],
      [.49,.211,.218,0],[.507,.19,.194,0],[.501,.135,.141,0]],(t)=>mix(cocoa,edge,t),32,14,
      (p,a)=>{p.y+=.021*cos(a+s)})
    for(let j=0;j<2;j++){
      const y=.321+j*.055
      boot.loft([[y-.027,.143,.162,0],[y-.02,.182,.196,0],[y+.02,.18,.196,0],[y+.027,.144,.154,0]],cocoa,32,9)
      metal.hoop(.09*s,y,.173,.035,.021,.008,gold,s*.51,16)
    }
    for(let i=-10;i<=10;i++){
      const a=i*.164
      boot.oval(.215*sin(a),.07,.129+.328*cos(a),.011,.005,.009,flax,7,5)
    }
    boot.finish();metal.finish()
  }
  pants.finish()
}

function tunic(body,mats){
  const coat=new Shell(body,mats.coat),cloth=new Shell(body,mats.cloth),leather=new Shell(body,mats.hide),metal=new Shell(body,mats.brass)
  const wrinkle=(p,a,t)=>{
    const f=1+(.022+.033*cos(5*t))*sin(10*a+2*t)+.018*sin(17*a-3*t)
    p.x*=f;p.z*=f;p.y+=.041*sin(3*a+t)*ease(.48,.11,t)
  }
  coat.loft([[.736,.345,.263],[.706,.469,.343],[.747,.497,.378],[.821,.48,.374],
    [1,.411,.322],[1.168,.436,.324],[1.338,.425,.312],[1.531,.437,.28],[1.63,.255,.181],[1.64,0,0]],
    (t,a)=>tint(mix(navy,blue,.4+.49*t),1+.107*cos(10*a+t*2)+.049*sin(17*a-3*t)),88,46,wrinkle)
  coat.finish()
  for(let j=0;j<2;j++){
    const cord=[]
    for(let i=0;i<=86;i++){
      const t=.22+j*.058,a=i*tau/86
      const p=V(.502*sin(a),.746+j*.037,.381*cos(a))
      wrinkle(p,a,t)
      cord.push([...p.toArray(),j?.006:.014])
    }
    cloth.pipe(cord,j?flax:0xeaa240,8,90)
  }
  leather.loft([[.921,.405,.31],[.925,.459,.355],[.937,.472,.364],[1.056,.465,.357],[1.076,.456,.348],[1.071,.4,.286]],
    t=>mix(cocoa,edge,.18+.58*abs(2*t-1)),56,17,(p,a)=>{p.y+=.038*sin(a)})
  for(let j=0;j<2;j++){
    const strap=[]
    for(let i=0;i<=40;i++){
      const a=i*tau/40
      strap.push([.465*sin(a),.948+.038*sin(a)+.105*j,.358*cos(a),.007])
    }
    leather.pipe(strap,edge,8,56)
  }
  for(let i=-10;i<=10;i++){
    if(abs(i)<2)continue
    const a=i*.301
    metal.oval(.471*sin(a),1+.038*sin(a),.362*cos(a),.014,.014,.014,bronze,8,6)
  }
  const frame=[[-.115,.963],[-.1,.915],[.093,.924],[.116,.953],[.116,1.06],[.088,1.082],[-.084,1.075],[-.115,1.049],[-.115,.963]]
  metal.pipe(frame.map(([x,y])=>[x,y,.376,.018]),gold,12,43)
  metal.pipe([[-.111,.994,.383,.011],[-.008,1,.398,.014],[.044,1.002,.371,0]],flax)
  const sling=[[-.426,1,.15],[-.322,1.114,.246],[-.166,1.228,.324],[.084,1.382,.326],
    [.32,1.532,.233],[.397,1.602,-.019],[.315,1.5,-.237],[.141,1.356,-.31]]
  leather.pipe(sling.map(p=>[...p,.064,.028]),hide,16,47,V(.53,-.83,0))
  for(let i=1;i<17;i++){
    const [x,y,z]=interpolate(sling,i/29)
    leather.oval(x-.026,y+.041,z+.018,.011,.006,.006,flax,7,5)
  }
  for(let i=0;i<3;i++)metal.oval(.157,1.35-i*.108,.312,.028,.028,.017,gold)
  // Folded wool scarf and a trailing forked end.
  cloth.loft([[1.433,.243,.242],[1.465,.347,.321],[1.524,.422,.372],[1.572,.431,.382],
    [1.608,.465,.393],[1.681,.45,.381],[1.72,.463,.398],[1.764,.447,.386],[1.815,.303,.266]],
    (t,a)=>mix(0x94201d,coral,.57+.35*cos(16*t)+.08*sin(8*a)),64,40,
    (p,a,t)=>{p.y+=.072*sin(a+2*t)-.098*cos(a)*cos(a)*cos(a)})
  cloth.oval(-.357,1.574,.248,.151,.131,.121,red,24,16)
  const gem=new Shell(body,mats.glass)
  const px=-.372,py=1.581,pz=.36
  metal.oval(px,py,pz,.106,.104,.032,bronze,24,13)
  metal.hoop(px,py,pz+.024,.088,.088,.012,gold)
  metal.hoop(px,py,pz+.035,.056,.056,.006,flax)
  gem.oval(px,py,pz+.032,.052,.052,.033,0x14b6b1,18,12)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    metal.oval(px+.073*sin(a),py+.073*cos(a),pz+.029,.009,.009,.009,gold,8,5)
  }
  gem.finish()
  for(let s=0;s<=1;s++){
    const a=[[-.38,1.598,.228,.103,.054],[-.534,1.58,.101,.109,.054],[-.633,1.503,-.171,.116,.044],
      [-.752,1.391-.137*s,-.287,.117,.042],
      [-.892+s*.107,1.431-.292*s,-.332,.104,.036],
      [-1+s*.19,1.468-.389*s,-.374,.096,.021],
      [-1.034+s*.215,1.48-.42*s,-.39,0,0]]
    cloth.pipe(a,(t,q)=>mix(red,t>.704&&t<.765?flax:coral,.56+.32*cos(6*q)),20,42,V(0,1,0))
  }
  // Pocket with a rolled flap, brass pip and stitched edge.
  for(const s of [-1,1]){
    const bag=joint(body,'Belt purse',s*.347,.916+s*.054,.253)
    bag.rotation.set(.05,s*.67,s*.09)
    const pocket=new Shell(bag,mats.hide),pin=new Shell(bag,mats.brass)
    if(s>0)bag.scale.setScalar(.77)
    pocket.loft([[-.168,0,0],[-.157,.129,.069],[-.104,.173,.09],[.047,.16,.082],[.119,.128,.062],[.122,0,0]],hide,32,18)
    pocket.loft([[-.048,0,0,.112],[-.008,.134,.027,.093],[.046,.162,.043,.061],
      [.118,.137,.067,.019],[.14,.13,.048,-.031],[.134,0,0,-.036]],edge,32,18)
    for(let j=-4;j<=4;j++)pocket.oval(j*.028,.0025*j*j-.028,.122-.0011*j*j,.008,.004,.005,flax,7,5)
    pin.oval(0,.015,.124,.029,.032,.014,gold)
    pocket.finish();pin.finish()
  }
  cloth.finish();leather.finish();metal.finish()
}

function satchel(body,mats){
  const bag=joint(body,'Tools and field notes',-.079,1.17,-.382)
  bag.rotation.set(-.062,PI+.186,.09)
  const hidework=new Shell(bag,mats.hide),brass=new Shell(bag,mats.brass),paper=new Shell(bag,mats.cloth)
  function square(p,a){
    p.x*=1.19-.19*sin(a)**2
    p.z*=1.21-.21*cos(a)**2
  }
  hidework.loft([[-.235,0,0],[-.217,.243,.105],[-.158,.314,.138],[.102,.304,.135],
    [.173,.275,.118],[.198,.196,.076],[.201,0,0]],
    (t,a)=>tint(hide,.65+.72*t+.064*cos(a*5)),44,26,square)
  const ends=[[-.042,0,0,.157],[-.027,.178,.022,.147],[.018,.292,.037,.121],
    [.112,.314,.064,.092],[.173,.302,.112,.024],[.192,.248,.103,-.02],[.163,.21,.086,-.052]]
  hidework.loft(ends,(t,a)=>mix(hide,edge,.3+.55*t+.15*cos(a*4)),44,24,square)
  for(let j=-9;j<=9;j++){
    const a=j*.1
    hidework.oval(a*.305,-.016+.048*a*a,.173-.021*a*a,.01,.005,.007,flax,7,5)
  }
  for(const s of [-1,1]){
    const x=s*.174
    hidework.pipe([[x,-.173,.111,0,0],[x,-.144,.136,.041,.015],[x,-.054,.146,.041,.018],
      [x,.072,.165,.041,.015],[x,.152,.13,.039,.013],[x,.216,.098,.038,.013],
      [x,.274,.067,.038,.012],[x,.29,.018,.039,.015],[x,.256,-.054,.039,.014],
      [x,.129,-.089,.038,.012]],cocoa,14,36,V(1,0,0))
    brass.hoop(x,-.069,.161,.052,.043,.01,gold,0,22)
    brass.oval(x,-.134,.151,.013,.013,.009,bronze,10,7)
    brass.pipe([[x,-.109,.163,.008],[x,-.091,.181,.008],[x,-.061,.17,.007]],gold)
  }
  // Rolled map threaded under both straps. The exposed ends show the spiral.
  const scroll=[]
  for(const x of [-.383,-.376,-.363,-.316,0,.305,.361,.378,.384]){
    scroll.push([x,.211,.025,abs(x)>.38?0:.076])
  }
  paper.pipe(scroll,(t,a)=>mix(0xb67535,ivory,.69+.21*cos(5*a)+.1*sin(24*t)),30,32)
  for(const s of [-1,1]){
    const spiral=[]
    for(let i=0;i<=48;i++){
      const a=i*PI/11,r=.013+.045*i/48
      spiral.push([s*.383,.211+r*sin(a),.025+r*cos(a),.0036])
    }
    hidework.pipe(spiral,0xb47d42,6,58)
  }
  brass.oval(0,.068,.163,.068,.069,.013,bronze,22,11)
  brass.hoop(0,.068,.176,.057,.057,.007,gold,0,24)
  for(let i=0;i<4;i++){
    const a=i*PI/2+.24
    brass.pipe([[0,.068,.18,.014],[.025*sin(a),.068+.025*cos(a),.183,.009],
      [.049*sin(a),.068+.049*cos(a),.181,0]],flax,8,8)
  }
  // Sling return beneath the left arm.
  hidework.pipe([[.226,.018,.014,.05,.019],[.367,-.077,-.083,.058,.024],
    [.434,-.219,-.279,.058,.024],[.414,-.241,-.447,.058,.024]],hide,14,24,V(0,1,0))
  hidework.finish();brass.finish();paper.finish()
}

function arms(body,mats){
  const cloth=new Shell(body,mats.cloth),coat=new Shell(body,mats.coat)
  for(const s of [-1,1]){
    coat.pipe([[.284*s,1.47,-.008,.108],[.413*s,1.418,0,.192],[.506*s,1.329,0,.208],
      [.561*s,1.228,.012,.157],[.596*s,1.14,.037,.134],[.598*s,1.07,.042,.089],[.6*s,1.03,.048,0]],
      (t,a)=>tint(mix(blue,navy,t),1+.16*sin(a*8+t*2)),38,27)
    cloth.pipe([[.538*s,1.278,.004,.131],[.548*s,1.255,.008,.185],[.575*s,1.197,.021,.183],[.586*s,1.175,.027,.126]],
      (t,a)=>mix(0xb27840,ivory,.46+.33*sin(t*11)+.14*cos(a*7)),32,18)
  }
  cloth.finish();coat.finish()
  const forearm=joint(body,'Flourish',.596,1.14,.037)
  const hand=joint(forearm,'Open palm',.268,.061,.448)
  const left=new Shell(body,mats.skin),right=new Shell(hand,mats.skin)
  const leather=new Shell(forearm,mats.hide),metal=new Shell(forearm,mats.brass)
  const glove=new Shell(body,mats.hide)
  left.pipe([[-.603,1.126,.037,.119],[-.65,1.024,.124,.123],[-.632,.915,.218,.106],[-.562,.815,.272,.083]],green,24,20)
  glove.pipe([[-.656,1.042,.118,.092],[-.648,1.016,.151,.133],[-.628,.922,.209,.123],
    [-.593,.851,.255,.111],[-.574,.841,.257,.079]],t=>t<.27||t>.64?edge:cocoa,28,16)
  left.oval(-.566,.785,.294,.117,.128,.094,green,23,15)
  for(let i=0;i<3;i++){
    const x=-.648+i*.066,y=.641-.039*sin(1.31*i)
    left.pipe([[x,.777,.32,.042],[x-.002,.707,.317,.042],[x+.016,y+.012,.296,.038],[x+.031,y,.282,.032],[x+.054,y,.272,0]],
      t=>mix(green,sage,t),15,18)
  }
  left.pipe([[-.54,.8,.331,.047],[-.487,.76,.368,.044],[-.462,.691,.36,.033],[-.468,.663,.336,0]],green,16,14)
  leather.pipe([[0,0,0,.113],[.052,.014,.113,.146],[.151,.033,.264,.125],[.212,.051,.375,.107],[.235,.057,.409,.075]],
    (t,a)=>tint(t<.25||t>.65?edge:hide,1+.08*cos(7*a)),30,25)
  for(const k of [.31,.74]){
    metal.pipe([k-.07,k-.034,k,k+.038].map((r,i)=>[.22*r,.05*r,.4*r,(i===0||i===3?.114:.165)-r*.052]),gold,22,10)
  }
  right.oval(-.007,-.01,-.019,.145,.087,.153,green,24,16)
  for(let i=0;i<3;i++){
    const x=(i-1)*.084,z=.132-.022*abs(i-1)
    right.pipe([[x,-.01,.017,.047],[x,-.013,z*.74,.05],[x,.033,z+.015,.044],[x,.086,z+.035,.037],
      [x-.009,.126,z+.03,.032],[x-.011,.145,z+.024,0]],t=>mix(green,sage,t),16,17)
    right.oval(x-.009,.109,z+.06,.02,.025,.011,0xd6d982,11,7)
  }
  right.pipe([[-.083,-.017,-.067,.062],[-.147,.041,-.02,.05],[-.162,.096,.01,.046],
    [-.154,.146,.048,.032],[-.147,.162,.059,0]],green,17,15)
  left.finish();glove.finish();right.finish();metal.finish();leather.finish()
  const bottle=new Shell(hand,mats.glass),frame=new Shell(hand,mats.brass),glow=new Shell(hand,mats.light)
  const cork=new Shell(hand,mats.hide)
  bottle.loft([[.046,0,0],[.057,.087,.087],[.116,.144,.144],[.203,.164,.164],
    [.274,.138,.138],[.338,.069,.069],[.376,.058,.058],[.444,.057,.057],[.445,0,0]],
    (t,a)=>mix(0x182475,0x18f9ef,bell(t-.339,.221)*(.9+.087*cos(5*a+4*t))),44,34)
  for(const [y,w,h] of [[.099,.139,.013],[.357,.084,.014],[.411,.078,.016],[.434,.089,.012]]){
    frame.loft([[y-h*1.3,w*.67,w*.67],[y-h,w*.96,w*.96],[y,w,w],[y+h,w*.98,w*.98],[y+h*1.3,w*.63,w*.63]],gold,32,12)
  }
  for(let i=0;i<5;i++){
    const a=tau*i/5
    frame.pipe([[.098,.084],[.156,.138],[.165,.211],[.137,.276],[.065,.351]].map(([r,y])=>[r*sin(a),y,r*cos(a),.008]),gold,8,20)
  }
  for(let i=0;i<21;i++){
    const a=2.4*i,y=.188+.075*sin(i*41),r=.166-.019*sin(i*41)**2,h=.004+.006*sin(i*17)**2
    glow.oval(sin(a)*r,y,cos(a)*r,h,h,h,0xc5fff3,7,5)
  }
  cork.loft([[.43,.051,.051],[.472,.06,.06],[.491,.061,.061],[.5,.054,.054],[.5,0,0]],
    (t,a)=>tint(edge,.92+.14*sin(a*13+t)),24,11)
  frame.oval(0,.498,0,.041,.013,.041,gold)
  glow.oval(0,.509,0,.026,.02,.026,0x73fff7)
  bottle.finish();frame.finish();glow.finish();cork.finish()
  return {forearm,hand}
}

export function createGoblin(steps=1){
  detail=steps
  const root=joint(null,'Brindle'),body=joint(root,'Torso'),head=joint(body,'Head',0,2.239,.011)
  const mat=(roughness,metalness=0,emissive=0)=>new T.MeshStandardMaterial({roughness,metalness,emissive,vertexColors:true})
  const mats={skin:mat(.62),brass:mat(.25,.7),cloth:mat(.84),hide:mat(.54),hair:mat(.55),
    glass:mat(.2,.31,0x002028),light:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})}
  mats.cloth.map=fibers(true)
  mats.cloth.color.multiplyScalar(1.24)
  mats.coat=mats.cloth.clone();mats.coat.name='coat'
  mats.hair.map=fibers(false)
  mats.hair.color.multiplyScalar(1.4)
  const skin=new Shell(head,mats.skin)
  face(skin)
  skin.finish().name='Face'
  const ears=[ear(head,mats,-1),ear(head,mats,1)]
  hairAndGoggles(head,mats)
  legs(root,mats)
  tunic(body,mats)
  satchel(body,mats)
  const {forearm,hand}=arms(body,mats)
  detail=1
  const motes=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({toneMapped:false}),54)
  motes.boundingBox=new T.Box3()
  motes.frustumCulled=false
  motes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(motes)
  const spark=new T.Object3D()
  for(let i=0;i<motes.count;i++)motes.setColorAt(i,C([0x16cedd,0xffbc31,0x82fff1,0x16b9bf][i%4]))
  function pose(chest,arm,palm,t,u){
    const dip=ease(0,.154,u)*(1-ease(.154,.286,u))
    const lift=ease(.136,.356,u)*(1-ease(.642,.973,u))
    const breath=sin(t*2.49)
    chest.position.y=breath*.017-.079*dip+.022*lift
    chest.rotation.set(.033*dip-.027*lift,.031*sin(t*1.25)+.1*lift,.017*breath-.037*dip+.044*lift)
    const pitch=.036*sin(t*2.49-.6)+.315*dip-1.06*lift-.111*sin(20*u)*lift
    arm.rotation.set(pitch,.064*lift,.085*lift)
    palm.rotation.set(-pitch-.07*lift,.03,-.078+.057*sin(t*2.49+.4)-.135*lift)
    return lift
  }
  const sources=Array.from({length:9},(_,i)=>({birth:.315+i*.021,point:V()}))
  const chest=new T.Object3D(),arm=new T.Object3D(),palm=new T.Object3D()
  arm.position.copy(forearm.position)
  palm.position.copy(hand.position)
  const cork=V()
  function update(t,u=0){
    const lift=pose(body,forearm,hand,t,u)
    body.updateMatrix();forearm.updateMatrix();hand.updateMatrix()
    cork.set(0,.522,0).applyMatrix4(hand.matrix).applyMatrix4(forearm.matrix).applyMatrix4(body.matrix)
    const nod=ease(.01,.16,u)*(1-ease(.16,.34,u))
    head.rotation.set(-.039+.034*sin(2.49*t-.41)+.164*nod-.135*lift,
      .109+.092*sin(t*.98)+.43*lift,-.039+.048*cos(t*1.32)-.138*lift)
    const blink=Math.max(1-ease(.012,.11,abs(t%5.3-1.73)),1-ease(0,.09,abs(t%5.3-4.82)),1-ease(.009,.048,abs(u-.159)))
    for(let i=0;i<2;i++){
      const s=i*2-1
      ears[i].rotation.z=s*(.05*sin(t*2.49-.5*i)+.143*lift-.175*nod+.085*blink)
      ears[i].rotation.y=s*(.069*sin(t*1.5+i)+.157*lift)
    }
    motes.visible=u>.315&&u<.984
    if(!motes.visible){motes.boundingBox.makeEmpty();return}
    for(let i=0;i<sources.length;i++){
      const src=sources[i]
      pose(chest,arm,palm,t-2.5*(u-src.birth),src.birth)
      chest.updateMatrix();arm.updateMatrix();palm.updateMatrix()
      src.point.set(0,.522,0).applyMatrix4(palm.matrix).applyMatrix4(arm.matrix).applyMatrix4(chest.matrix)
    }
    for(let i=0;i<motes.count;i++){
      const src=sources[i%sources.length],k=clamp((u-src.birth)/(.984-src.birth))
      const a=2.4*i+k*1.6,r=k*(.414+.246*cos(33*i))
      const w=(.021+.011*cos(23*i))*sin(PI*k)**.61
      spark.position.copy(src.point)
      spark.position.x+=r*cos(a)+.105*k
      spark.position.z+=r*sin(a)
      spark.position.y+=k*(2.66+.56*sin(47*i)-2.83*k)
      spark.rotation.set(k*4,i,a)
      spark.scale.set(w*.63,w*1.71,w*.63)
      spark.updateMatrix()
      motes.setMatrixAt(i,spark.matrix)
    }
    motes.instanceMatrix.needsUpdate=true
    motes.computeBoundingBox()
  }
  update(0)
  return {root,update,cork}
}

function ear(head,mats,s){
  const g=joint(head,'Swept ear',.51*s,-.018,-.035)
  const skin=new Shell(g,mats.skin),metal=new Shell(g,mats.brass)
  // The long tip is raised by the square of the distance from the root.
  const shape=(a,r,z)=>{
    const q=.5+.5*r*sin(a)
    return V(s*(-.085+q*.777),.19*r*cos(a)*(1.21-.73*q)-.067+q*q*(s>0?.427:.349),z-.181*q+.036*sin(5*q))
  }
  const profile=[[0,-.121,pine],[.5,-.099,green],[.84,-.048,green],[.97,-.009,green],
    [1,.026,sage],[.96,.055,sage],[.88,.067,green],[.76,.049,0xc79752],[.69,.019,0xce7650],
    [.54,-.013,0xb75b3c],[.27,-.027,0x923735],[0,-.029,0x994638]]
  skin.rings(72,profile.length-1,t=>{
    const [r,z,c]=profile[Math.round(t*(profile.length-1))]
    return a=>[shape(a,r,z*(1-.45*r*sin(a))),tint(c,.91+.14*sin(a))]
  },s>0,profile.length-1)
  skin.pipe([[.029*s,-.09,.035,.077],[.135*s,-.063,.03,.051],[.245*s,-.02,-.006,.029],[.391*s,.046,-.074,0]],t=>mix(green,blush,t),14,20)
  for(let j=0;j<(s>0?2:1);j++){
    const p=shape(3.27-j*.29,.87,.053)
    const r=j?.045:.077
    metal.oval(p.x,p.y,p.z,.026,.026,.023,gold)
    metal.hoop(p.x,p.y-r,p.z,r*.84,r,.015,gold,.73*s)
    if(!j&&s<0){
      metal.oval(p.x,p.y-2*r,p.z,.029,.026,.029,bronze)
      skin.oval(p.x,p.y-2*r-.036,p.z,.026,.041,.026,0x00ceb6)
    }
  }
  skin.finish();metal.finish()
  return g
}
