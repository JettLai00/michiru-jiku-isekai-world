import * as T from 'three'
import {elder} from './nest-elder.js'
const {sin,cos,PI}=Math,tau=2*PI
const v=(...p)=>new T.Vector3(...p)
const tint=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),Math.max(0,Math.min(1,f)))

// Smooth rings, scales and membrane panels are packed into one indexed skin.
// The two motion channels store wing reach and tail weight, independent of LOD.
export function skin(){
  const xyz=[],rgb=[],idx=[],flex=[]
  function vertex(p,c,w=0,t=0){
    xyz.push(p.x,p.y,p.z)
    const hue=c.isColor?c:new T.Color(c)
    rgb.push(hue.r,hue.g,hue.b);flex.push(w,t)
    return xyz.length/3-1
  }
  function quad(a,b,c,d){idx.push(a,b,c,a,c,d)}
  function tube(path,width,c,n=8,w=0,t=0){
    let axis=v(1,.06,.13)
    for(let i=0;i<path.length;i++){
      const f=i/(path.length-1)
      const at=path[i]
      const dir=(path[i+1]||at).clone().sub(path[i-1]||at).normalize()
      const other=axis.clone().cross(dir).normalize()
      axis=dir.clone().cross(other)
      const r=Array.isArray(width)?width[i]:width
      for(let j=0;j<n;j++){
        const a=j*tau/n
        const p=at.clone().addScaledVector(axis,cos(a)*r).addScaledVector(other,sin(a)*r)
        const k=vertex(p,typeof c==='function'?c(f,a,i):c,w,typeof t==='function'?t(i):t)
        const next=k+1-(j===n-1?n:0)
        if(i)quad(k-n,k,next,next-n)
        if(j>1&&i===0)idx.push(k-j,k-1,k)
        if(j>1&&i===path.length-1)idx.push(k-j,k,k-1)
      }
    }
  }
  function oval(at,x,y,z,c,n=10,m=6){
    for(let i=0;i<=m;i++){
      const t=i/m,b=(t-.5)*PI
      for(let j=0;j<n;j++){
        const a=j*tau/n
        const p=at.clone().add(v(x*cos(a)*cos(b),y*sin(b),z*sin(a)*cos(b)))
        const k=vertex(p,typeof c==='function'?c(t,a):c)
        if(i)quad(k-n,k,k+1-(j===n-1?n:0),k-n+1-(j===n-1?n:0))
      }
    }
  }
  function geometry(){
    const g=new T.BufferGeometry()
    for(const [key,arr,n] of [['position',xyz,3],['color',rgb,3],['flex',flex,2]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n))
    g.setIndex(idx);g.computeVertexNormals()
    return g
  }
  return {vertex,quad,idx,position:xyz,tube,oval,geometry}
}

// Bronze, tide and amethyst broods share a skeleton. The proportions of the
// hand, crest, horns and tail vary, as do the markings along the torn edge.
const lines=[
  [0x332330,0xa3432b,0xff975f,0xfad59d,0x633144,0xf39655,0x68fbed],
  [0x141d39,0x156477,0x47cec9,0xcbe2cb,0x2d345d,0x8dc8bd,0xffbd5a],
  [0x231b3a,0x584288,0xa58fd9,0xedd7bc,0x52346b,0xe78091,0x88e9ff]
]
export function wyvern(rest,kind,near=false){
  const s=skin(),n=near?9:5
  const [dark,hide,crest,ivory,web,flame,gem]=lines[kind]
  const ink=0x0f0e21
  const pattern=(f,a)=>tint(dark,hide,.747+.23*cos(5*a)+.133*sin(f*19))
  const keratin=(f,a,i)=>tint(dark,ivory,.13+.92*f+.115*cos(i*2.49)+.08*cos(4*a))
  const edge=(f,a)=>tint(hide,crest,f+.182*cos(3*a))
  const curve=(p,N)=>new T.CatmullRomCurve3(p).getPoints(N)
  function spike(p,r,c=edge,w=0,t=0,N=5){
    const line=near?curve(p,N):p
    s.tube(line,line.map((_,i)=>r*(.012+1-i/(line.length-1))**.76),c,near?7:4,w,t)
  }
  function patch(a,b,fn){
    for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){
      const k=s.vertex(...fn(i/a,j/b))
      if(i&&j)s.quad(k-b-2,k-b-1,k,k-1)
    }
  }
  const points=rest?[
    [0,.21,-.845,.135],[0,.37,-.51,.278],[0,.47,-.18,.317],[0,.55,.115,.325],
    [0,.664,.315,.241],[0,.888,.427,.171],[0,1.116,.38,.142],
    [0,1.319,.423,.126],[0,1.445,.584,.131],[0,1.46,.75,.137]
  ]:[
    [0,.482,-.94,.125],[0,.511,-.644,.212],[0,.571,-.255,.301],[0,.579,.031,.288],
    [0,.612,.312,.227],[0,.651,.527,.157],[0,.706,.731,.139],
    [0,.716,.924,.119],[0,.675,1.125,.117],[0,.627,1.302,.128]
  ]
  const axis=new T.CatmullRomCurve3(points.map(([x,y,z])=>v(x,y,z)))
  const widths=new T.CatmullRomCurve3(points.map(([,,,r],i)=>v(r,0,i)))
  function segment(f){
    f=Math.max(0,Math.min(1,f))
    const p=axis.getPoint(f),r=widths.getPoint(f).x
    const z=v(1,0,0).cross(axis.getTangent(f)).normalize()
    return (a,h=0)=>p.clone().addScaledVector(z,(r+h)*cos(a)).add(v((r+h)*sin(a),0,0))
  }
  patch(near?29:9,near?18:8,(u,t)=>{
    const a=t*tau
    return [segment(u)(a),cos(a)>.69?tint(dark,ivory,.526+.138*sin(94*u)):pattern(u,a)]
  })
  if(near)for(let i=0;i<14;i++){
    const f=.171+.056*i
    patch(5,8,(u,t)=>{
      const x=t*2-1
      return [segment(f+.063*u+.009*x*x)(x*.758,.0195*sin(PI*u)+.003),tint(hide,ivory,.37+.478*sin(u*PI)-.118*Math.abs(x))]
    })
    for(const side of [-1,1])for(let j=0;j<5;j++){
      const a=.759+j*.461+.19*(i%2)
      patch(4,4,(u,t)=>{
        const x=t*2-1,k=sin(u*PI)**.58,h=k*(1-Math.abs(x))
        const p=segment(f+.087*u)(side*(a+x*.337*k-.047*u),.006+.025*h)
        return [p,tint(hide,j===0||j===4?crest:ivory,.056+.363*h+.114*cos(j*3+i*1.9))]
      })
    }
  }
  for(let i=0;i<(near?16:6);i++){
    const f=.094+i*(near?.054:.138),q=segment(f)(PI,-.027),h=.12+.041*sin(14*f)+.104*f
    const offset=(y,z)=>q.clone().add(v(0,y*h,z*h))
    spike([q,offset(.58,-.29),offset(1.13+.2*kind,-1.04)],h*.294,i%3?edge:keratin)
  }
  // A tapering hooked bill and jaw, with the orbit cut into the temple.
  const head=axis.getPoint(1)
  const at=(x,y,z)=>head.clone().add(v(x,y-.197*z,z))
  const sections=[[-.16,.11,.103,-.052,-.11],[-.062,.172,.153,-.061,-.138],
    [.058,.19,.16,-.059,-.148],[.144,.157,.093,-.061,-.123],
    [.212,.099,.037,-.058,-.108],[.343,.071,.028,-.042,-.086],
    [.399,.052,.014,-.054,-.081],[.457,.004,-.065,-.081,-.087]]
  const facets=[[0,1,crest],[.64,.889,hide],[.935,.533,dark],
    [1,.129,hide],[.937,.01,crest],[.909,-.134,ink],[.873,-.237,hide],[.56,-.884,ivory],[0,-1,hide]]
  for(const sign of [-1,1]){
    const H=(x,y,z)=>at(x*sign,y,z)
    const P=(x,y,z)=>v(x*sign,y,z)
    for(let i=0;i<sections.length;i++)for(let j=0;j<facets.length;j++){
      const [z,r,h,y,b]=sections[i],[x,k,c]=facets[j]
      const id=s.vertex(H(x*r,y+k*(k>0?h-y:y-b),z),c)
      if(i&&j)s.quad(id-10,id-9,id,id-1)
    }
    // Narrow emissive almond under overlapping orbital shields. The iris,
    // vertical pupil and glint all close with the lid via flex.y.
    function eye(u,t,depth,size=1){
      const x=(u-.5)*.14*size
      return H(.151+x*.644+depth,.015+x*.392+(t-.5)*.044*size*sin(PI*u)**.67,.136-x*.743+depth)
    }
    const lamp=new T.Color(gem).multiplyScalar(2.74)
    if(near)patch(16,6,(u,t)=>[eye(u,t,.007,1.36),ink])
    patch(near?16:5,near?5:2,(u,t)=>[eye(u,t,.009+.009*sin(PI*t)*sin(PI*u)),lamp,0,-1])
    if(near){
      patch(4,6,(u,t)=>[eye(.5+(u-.5)*.102*sin(PI*t)**.63,t,.021),ink,0,-1])
      patch(4,4,(u,t)=>[eye(.47+.058*(u-.5)*sin(PI*t),.68+.17*t,.023),0xffffff,0,-1])
      spike([H(.088,.033,.23),H(.165,.067,.155),H(.209,.111,.036),H(.253,.143,-.116)],.038,edge)
      spike([H(.081,-.037,.204),H(.166,-.015,.14),H(.24,.005,.03)],.019,edge)
      s.oval(H(.053,.011,.35),.011,.008,.024,ink,7,4)
      for(let j=3;j<6;j++){
        const [z,r,,y]=sections[j]
        spike([H(r*.872,y+.018,z),H(r*.977,y-.013,z),H(r*.902,y-.055,z-.014)],.0114,()=>ivory,0,0,3)
      }
      for(let j=0;j<3;j++){
        spike([H(.075+.027*j,.106,.086-j*.049),H(.14+j*.03,.168,.035-j*.064),H(.19+j*.03,.246,-.087-j*.072)],.047,edge)
        spike([H(.075,-.094,.146-j*.056),H(.078,-.144,.105-j*.071),H(.122,-.209,.003-j*.097)],.034,edge)
      }
      for(let j=0;j<2;j++){
        spike([H(.07,-.038,.313),H(.162,-.069,.3),H(.34,-.116-j*.04,.179),H(.435,-.087-j*.07,.026),H(.486,.037-j*.091,-.16)],.0086,()=>ivory,0,0,12)
      }
    }
    const rise=[.33,.224,.429][kind],span=[.319,.43,.271][kind]
    spike([H(.09,.081,.041),H(.198,.18,-.117),H(span,.212,-.322),H(span+.022,rise,-.547)],.072,keratin,0,0,15)
    if(near&&kind!==2)spike([H(.168,.113,-.073),H(.264,.16,-.19),H(.374,.16,-.349)],.039,keratin)
    for(let j=0;j<(near?5:2);j++){
      const y=.057-j*.043
      spike([H(.138,y,.084),H(.216,y+.02,.002),H(.34-.014*j,y+.112-.055*j,-.186)],.047,edge)
    }
    // Flexed thigh, reversed hock and opposing dewclaw.
    const ankle=rest?P(.361,.088,-.048):P(.197,.456,-.966)
    const leg=rest?[P(.147,.47,-.38),P(.289,.398,-.194),P(.337,.298,-.147),P(.382,.227,-.417),ankle]:
      [P(.105,.56,-.385),P(.214,.404,-.419),P(.237,.357,-.48),P(.208,.478,-.846),ankle]
    s.tube(leg,[.162,.141,.097,.062,.041],pattern,n)
    const toes=near?[-1,0,1,2]:[0]
    for(const j of toes){
      const end=ankle.clone().add(P(.089*j,-.044,rest?(j===2?-.136:.194-.034*Math.abs(j)):-.198))
      const knuckle=ankle.clone().lerp(end,.62)
      knuckle.y+=.019
      s.tube([ankle,knuckle,end],[.038,.032,.024],edge,n)
      spike([end,end.clone().add(P(.014*j,.004,.029)),end.clone().add(P(.018*j,-.057,.072))],.024,()=>ivory,0,0,3)
    }
    // The folded wing has a prominent wrist, an opposed thumb claw, and
    // five long fingers. Each interval has its own bowed trailing edge.
    const shoulder=P(.222,.641,.153)
    const elbow=rest?P(.454,.941,-.209):P(.719,.777,.001)
    const wrist=rest?P(.658+.086*kind,1.31+.147*(kind===1),.174):P(1.43,.908,.573)
    const tips=(rest?
      [[1.29+.144*kind,.822+.09*kind,-1.42],[1.182,.478,-1.316],[.924,.327,-1.21],[.626,.264,-1.152],[.379,.257,-.972],[.126,.354,-.751]]:
      [[3.72-.259*kind,.506,-.467-.249*kind],[2.947,.517,-1.027],[2.193,.588,-1.173],[1.424,.515,-1.207],[.713,.48,-1.192],[.132,.52,-.857]]).map(a=>P(...a))
    function ray(j,f){
      const k=sin(f*PI)
      return wrist.clone().lerp(tips[j],f).add(P(.076*k,k*(.33-.067*j),k*(.077-.039*j)))
    }
    for(let j=0;j<5;j++){
      patch(near?11:4,near?10:3,(t,u)=>{
        const k=sin(PI*u)
        const p=ray(j,t).lerp(ray(j+1,t),u).lerp(wrist,.201*k*t*t)
        p.y-=.078*k*sin(t*PI)
        p.z-=.061*k*sin(t*PI)
        const vein=.081*cos(11*u+2*t)
        const spot=.116*cos(16*t+.54*j+2*u)
        const c=tint(web,flame,.1+.26*k+.48*t+vein+spot)
        if(t>.87)c.lerp(new T.Color(ivory),.48*(t-.87)/.13)
        return [p,c,1+t,-2-u]
      })
    }
    for(let j=0;j<6;j++){
      const steps=near?10:2
      const path=Array.from({length:steps+1},(_,i)=>ray(j,i/steps))
      s.tube(path,path.map((_,i)=>(j?.031:.047)*(1.016-i/steps)**.69),j?pattern:edge,near?7:4,1)
      if(near)spike([path[steps-1],tips[j],tips[j].clone().add(P(.03,-.076,-.055))],.017,keratin,1)
    }
    s.tube([shoulder,elbow,elbow.clone().lerp(wrist,.62),wrist],[.11,.082,.052,.061],pattern,n,1)
    spike([wrist,wrist.clone().add(P(-.007,.107,.036)),wrist.clone().add(P(.096,.219,.011))],.062,keratin,1)
    if(near)for(let j=0;j<6;j++){
      const p=elbow.clone().lerp(wrist,j*.173)
      spike([p,p.clone().add(P(-.047,.045,.024)),p.clone().add(P(-.111,.141,-.018))],.054,edge,1)
    }
    patch(near?11:4,near?6:2,(t,u)=>{
      const arm=t<.5?wrist.clone().lerp(elbow,2*t):elbow.clone().lerp(shoulder,2*t-1)
      return [ray(5,t).lerp(arm,u),tint(web,hide,u),1]
    })
  }
  const tail=curve(rest?[axis.getPoint(0),v(.368,.22,-1.085),v(.956,.247,-.784),v(1.101,.256,-.108),v(.928,.364,.494),v(.783,.487,.688)]:
    [axis.getPoint(0),v(0,.494,-1.33),v(.12,.39,-1.89),v(.07,.471,-2.56),v(.023,.493,-3.28-.29*kind)],near?25:8)
  s.tube(tail,tail.map((_,i)=>.137-.121*i/(tail.length-1)),pattern,n,0,i=>i/(tail.length-1))
  for(let j=1;j<tail.length;j+=near?1:2){
    const u=j/(tail.length-1),p=tail[j].clone()
    p.y+=.115-.1*u
    spike([p,p.clone().add(v(0,.117-.065*u,rest?u*.11:-.098))],.036-.022*u,edge,0,u,3)
  }
  for(let side=-1;side<=1;side++){
    const p=tail.at(-1)
    spike([tail.at(-2),p.clone().add(v(.073*side,.038,0)),p.clone().add(v(.131*side,.111,rest?.164:-.25))],.054,edge,0,1)
  }
  const g=s.geometry()
  g.computeBoundingSphere();g.boundingSphere.radius+=.487
  return g
}

export function flock({scene,clock,mobile,tex},perches){
  const update=elder(scene,skin,{tex,mobile})
  const group=new T.Object3D(),flies=[],flights=[]
  const response={value:0}
  function material(rest){
    const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
    mat.onBeforeCompile=s=>{
      s.uniforms.clock=clock
      s.uniforms.answer=response
      s.vertexShader='uniform float clock,answer;attribute vec2 flex;varying vec2 sail;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float seed=${rest?'modelMatrix[3].x*.518+modelMatrix[3].z*.77':'float(gl_InstanceID)*3.86+instanceColor.b*9.'};
        float t=clock*(1.+.157*sin(seed))+seed;
        float wing=min(1.,flex.x), tail=max(0.,flex.y);
        sail=vec2(flex.x-1.,-2.-flex.y);
        float span=max(0.,abs(position.x)-.205);
        float phase=2.77*t;
        float fold=${rest?'.061*sin(t*1.61)+.32*answer+.226*pow(max(0.,cos(t*.61)),31.)':'.082+.52*sin(phase)*(.19+.81*smoothstep(-.66,.51,sin(t*.642)))'};
        float outer=${rest?'-.029*cos(t*1.56)-.085*answer':'.245*sin(phase-.86)+.114*fold'};
        float reach=max(0.,span-1.07);
        float mid=span-reach;
        transformed.y+=wing*(mid*sin(fold)+reach*sin(fold+outer));
        transformed.x+=wing*sign(position.x)*(mid*cos(fold)+reach*cos(fold+outer)-span);
        transformed.x+=tail*tail*.202*sin(t*1.47-tail*3.);
        transformed.y+=tail*tail*.087*cos(t*1.46-tail*2.);
        ${rest?`
        if(flex.y<0.&&wing==0.){
          float blink=pow(max(0.,cos(t*1.073)),365.);
          transformed.y=mix(position.y,1.445+.725*(abs(position.x)-.168),blink);
        }
        float head=smoothstep(.816,1.345,position.y)*(1.-wing);
        vec3 q=transformed-vec3(0.,1.184,.446);
        float yaw=head*(.277*sin(t*.684)+.123*sin(t*1.41));
        float nod=head*(.093*sin(t*1.39)+.283*pow(max(0.,cos(t*.521)),8.)-.234*answer);
        q.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*q.xz;
        q.yz=mat2(cos(nod),sin(nod),-sin(nod),cos(nod))*q.yz;
        transformed=q+vec3(0.,1.184,.446);
        transformed.y+=.023*smoothstep(.37,1.2,position.y)*sin(t*1.64);
        transformed.z+=.014*smoothstep(.31,.67,position.y)*sin(t*1.64);
        `:`
        transformed.y-=.057*smoothstep(.286,1.465,position.z)*sin(phase-.36);
        transformed.z-=wing*span*.12*max(0.,-sin(phase));
        `}
      `)
      s.fragmentShader='varying vec2 sail;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(sail.y>=0.){
          float u=sail.y,v=sail.x;
          float border=v+.113*sin(3.14159*u);
          float lace=cos(44.*u+.86*sin(v*9.));
          float ripple=.5+.5*sin(border*43.);
          float band=smoothstep(.82,.88,border)-smoothstep(.942,.982,border);
          float detail=1.-smoothstep(.001,.04,fwidth(u));
          outgoingLight*=1.+detail*(.19*pow(max(0.,lace),7.)+.106*ripple)-.361*band;
          outgoingLight+=diffuseColor.rgb*(.115+.195*v);
        }
        float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.1);
        outgoingLight+=diffuseColor.rgb*(.195+.45*rim)+max(vec3(0.),vColor.rgb-vec3(1.))*.73;
        #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=>rest?'nest-rest':'nest-flight'
    return mat
  }
  const brooding=material(true),soaring=material(false)
  for(let kind=0;kind<3;kind++){
    const near=wyvern(true,kind,true),far=wyvern(true,kind)
    for(let i=kind;i<perches.length;i+=3){
      const {p,scale,yaw}=perches[i]
      const lod=new T.LOD()
      lod.position.copy(p);lod.scale.setScalar(scale);lod.rotation.y=yaw
      for(const detailed of [true,false]){
        const mesh=new T.Mesh(detailed?near:far,brooding)
        mesh.name=detailed?'Brooding wyvern · scales':'Brooding wyvern'
        mesh.visible=!detailed
        mesh.castShadow=mesh.receiveShadow=true
        lod.addLevel(mesh,detailed?0:(mobile?12:18)*scale,.115)
      }
      scene.add(lod)
    }
    const mesh=new T.InstancedMesh(wyvern(false,kind),soaring,9)
    mesh.name=['Bronze brood','Tide brood','Amethyst brood'][kind]
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for(let id=0;id<9;id++){
      const i=id+9*kind
      mesh.setColorAt(id,new T.Color().setRGB(.812+.183*sin(i*13),.82+.13*cos(i*7),.82+.176*sin(i*11)))
      flies.push({mesh,id,i})
    }
    scene.add(mesh)
    flights.push(mesh)
  }
  return (t,answer)=>{
    update(t,answer)
    response.value=answer
    for(const {mesh,id,i} of flies){
      const side=i%3===2?-1:1
      const speed=side*(.072+.047*sin(i*17.7)**2)
      const a=t*speed+i*2.39996+.55
      const scale=1.71+1.59*cos(i*71)**2
      const wave=sin(2*a+i)
      const r=99+(i%6)*10+3.8*wave
      const y=53+11*(i%4)+6.14*sin(a*3+i)+.41*sin(t*2.59+i)+6.1*answer
      group.position.set(sin(a)*r,y,-17+cos(a)*r)
      group.rotation.set(-.167*side*cos(3*a+i),a+side*PI/2-.069*cos(2*a+i),side*(.246+.191*wave),'YXZ')
      group.scale.setScalar(scale);group.updateMatrix();mesh.setMatrixAt(id,group.matrix)
    }
    for(const mesh of flights)mesh.instanceMatrix.needsUpdate=true
  }
}

