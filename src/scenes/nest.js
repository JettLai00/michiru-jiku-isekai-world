// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {random,sites as landings} from '../route.js'
import {skin} from '../realms/nest-drakes.js'
import {vents} from '../realms/fumaroles.js'

export const look={exposure:.7,glow:.06,saturation:1.04,chroma:.94,cel:.86}

// The elder stands at x 0, z -17. Her face is 54 m up and reaches z +7. Her
// wings spread 75 m to each side, behind z -14.
export const shots=[
  // Over the brow of the rim, past Michiru, and the caldera opens.
  {seconds:8,fov:54,camera:[[8.8,34.4,78.5],[4.8,35.8,73.5],[-3,41,63],[-9,47,50]],look:[[.4,33,60],[1,41,20],[0,49,-8]]},
  // Along the wing and across the elder's gaze.
  {seconds:10,fov:58,rider:[[-84,42,6],[-58,47,3],[-30,52,14],[-4,55,24],[24,58,22],[44,60,12]],camera:{side:5.4,up:-.5,back:.6,swing:-1.2},look:'rider'},
  // Membrane, wrist, then the eye.
  {seconds:9,fov:46,camera:[[-66,44,12],[-48,52,12],[-28,59,19],[-11,56,27]],look:[[-56,42,-30],[-34,54,-20],[-12,57,-10],[0,54,-3]]},
  // Low beside the causeway, the white mail rising out of the melt behind her.
  {seconds:10,fov:56,rider:[[40,13,-46],[45,12,-20],[41,13,8],[27,19,32],[7,30,50],[-12,37,62]],camera:{side:-2.6,up:.9,back:-5.2,swing:1.4},look:'rider'}
]

const {sin,cos,PI,hypot,max,min}=Math,tau=2*PI
const v=(...p)=>new T.Vector3(...p)
const mix=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),min(1,max(0,f)))

// Colour and grain for props that carry their own vertex colours.
function mineral(tex,name,body,bump=1){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.userData.bump=bump
  m.onBeforeCompile=s=>{
    s.uniforms.grit={value:tex??null}
    s.vertexShader='varying vec3 at;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 place=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        place=instanceMatrix*place;
      #endif
      at=(modelMatrix*place).xyz;`)
    s.fragmentShader='varying vec3 at;uniform sampler2D grit;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float coarse=texture2D(grit,at.xz*.083+at.y*vec2(.061,.047)).r,fine=texture2D(grit,at.xy*.37+at.z*.29).r;
      ${body}`)
  }
  m.customProgramCacheKey=()=>'nest-'+name
  return m
}

// Gas has built each chimney from its own crystals: a broad terraced skirt,
// a crooked throat, and needles round the hot lip.
function chimneys({scene,ground,trail,sites,block,mobile,tex}){
  const s=skin(),r=random(8841),roll=(a,b)=>a+(b-a)*r()
  const turn=mobile?12:20,steps=mobile?7:13
  function stack(x,z,R,H){
    const lean=roll(0,tau),phase=roll(0,9),y=ground(x,z)
    for(let i=0;i<=steps;i++){
      const t=i/steps,inside=t>.86,f=inside?.86:t/.86
      for(let j=0;j<=turn;j++){
        const a=j/turn*tau
        const shelf=.075*sin(f*24+2.2*sin(a*2+phase))*(1-f)
        let q=R*(.17+.83*(1-f)**2.3+shelf)*(1+.13*sin(a*3+phase+f*2)+.08*sin(a*7-phase))
        let h=H*f**1.22+.05*H*sin(a*2+phase)*f
        if(inside){q*=1-.82*(t-.86)/.14;h=H*(.94-.5*(t-.86)/.14)+.05*H*sin(a*2+phase)}
        const u=x+cos(a)*q+cos(lean)*f*f*H*.17,w=z+sin(a)*q+sin(lean)*f*f*H*.17
        const land=ground(u,w)
        const p=v(u,(1-f**.6)*(land-.09)+f**.6*y+h,w)
        const c=inside?mix(0xb3420c,0x2b0d0a,(t-.86)/.1):mix(mix(0x7c6a5c,0xd6a01d,f*3.1+.22*sin(a*3+phase)),0xf4dc6e,(f-.5)*1.7+.2*sin(f*24+a))
        const k=s.vertex(p,c)
        if(i&&j)s.quad(k-turn-2,k-1,k,k-turn-1)
      }
    }
    const n=mobile?9:22
    for(let i=0;i<n;i++){
      const a=roll(0,tau),f=roll(.35,.97),q=R*(.17+.83*(1-f)**2.3)*1.02,len=R*roll(.09,.24)
      const p=v(x+cos(a)*q+cos(lean)*f*f*H*.17,y+H*f**1.22-.02,z+sin(a)*q+sin(lean)*f*f*H*.17)
      const dir=v(cos(a)*roll(.4,1.3),roll(.5,1.4),sin(a)*roll(.4,1.3)).normalize()
      s.tube([p,p.clone().addScaledVector(dir,len*.6),p.clone().addScaledVector(dir,len)],[len*.17,len*.13,.002],mix(0xe0a419,0xfff3ad,r()),4)
    }
  }
  for(const {x,z,size} of vents(ground,trail,sites)){
    stack(x,z,1.42*size,1.62*size)
    const a=roll(0,tau)
    stack(x+cos(a)*1.65*size,z+sin(a)*1.65*size,.72*size,.74*size)
    stack(x+cos(a+2.2)*1.5*size,z+sin(a+2.2)*1.5*size,.52*size,.42*size)
    block(x,z,1.15*size,1.7*size)
  }
  const m=mineral(tex,'sulphur',`
    diffuseColor.rgb*=.5+.6*coarse+.5*fine;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.55,.45),smoothstep(.55,.68,coarse)*.6);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.12,.02),smoothstep(.56,.4,fine)*smoothstep(.5,.38,coarse)*.7);`,2.2)
  const o=new T.Mesh(s.geometry(),m)
  o.name='Sulphur chimneys';o.castShadow=o.receiveShadow=true;scene.add(o)
}

// Cinders roll to the edge of the path and to the foot of every slope.
function cinders({scene,ground,trail,sites,mobile,tex}){
  const g=new T.IcosahedronGeometry(1,0),p=g.attributes.position,tint=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.8+.27*sin(x*7+y*3)*cos(z*5-y*4)
    p.setXYZ(i,x*k*1.12,y*k*.74,z*k)
    const shade=.72+.3*sin(Math.floor(i/3)*2.4)**2;tint.push(shade,shade,shade)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.computeVertexNormals()
  const count=mobile?900:2500,r=random(5519),o=new T.InstancedMesh(g,mineral(tex,'cinder',`diffuseColor.rgb*=.5+.75*coarse+.45*fine;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.2,.19),.55*smoothstep(.45,.95,normalize((vec4(vNormal,0.)*viewMatrix).xyz).y));`),count)
  const at=new T.Object3D(),c=new T.Color();let n=0
  for(let i=0;i<count*14&&n<count;i++){
    // A third gather round the arrival, where they are seen from close by.
    const near=i%4===0,a=r()*tau,d=near?2+r()*26:46+r()*60,x=cos(a)*d,z=near?70+sin(a)*d:sin(a)*d-17
    const gap=trail(x,z),y=ground(x,z)
    if(y<.4||gap<1.05||gap>(r()<.75?3.3:9)||sites.some(q=>hypot(x-q.x,z-q.z)<2.6)||hypot(x,z-72)<1.8)continue
    const size=(near?.022:.04)+(near?.15:.3)*r()**(near?5:4)*(gap>1.7?1.2:.6)
    at.position.set(x,y+size*.24,z);at.rotation.set(r()*.7,r()*tau,r()*.7);at.scale.set(size*(1+r()*.5),size*(.8+r()*.5),size)
    at.updateMatrix();o.setMatrixAt(n,at.matrix)
    const kind=r();o.setColorAt(n++,c.copy(kind<.18?mix(0x7d3320,0x9c4a2a,r()):mix(0x2b252d,0x75656a,r())))
  }
  o.count=n;o.name='Loose cinders';o.receiveShadow=true;scene.add(o)
}

// Blades of black glass, chipped in shells, where one flow chilled at once.
function glassware({scene,ground,trail,block,mobile,tex}){
  const s=skin(),r=random(2203),roll=(a,b)=>a+(b-a)*r()
  const spots=[[-7.6,69.4,.82],[10.8,71.2,.72],[-14.5,58.5,1.15],[19,43.6,1],[-47,51.5,1.2],[63,8,1.3],[-64,-31,1.3],[40,-66,1.4],[13,-79,1]]
  for(const [x,z,k] of spots){
    if(trail(x,z)<.75*k+.4)continue
    for(let j=0;j<(mobile?7:11);j++){
      const a=j*2.4,d=k*(j?roll(.18,.72):0),u=x+cos(a)*d,w=z+sin(a)*d,H=k*(j?roll(.35,1.05):1.5),R=H*roll(.15,.23)
      const lean=j?roll(.25,.7):.12,foot=v(u,ground(u,w)-.12,w),tip=foot.clone().add(v(cos(a)*lean*H,H,sin(a)*lean*H))
      const n=5,rings=[[0,1],[.45,.94],[.78,.6]].map(([f,q],i)=>Array.from({length:n},(_,m)=>foot.clone().lerp(tip,f).add(v(cos(m*tau/n+a+.2*i)*R*q*(m%2?1:.6),.09*H*sin(m*2.3+j),sin(m*tau/n+a+.2*i)*R*q))))
      const shade=()=>mix(0x0d0a14,0x3d3150,r()**2)
      const tri=(...q)=>{const c=shade(),b=q.map(e=>s.vertex(e,c));s.idx.push(...b)}
      for(let m=0;m<n;m++){
        const e=(m+1)%n
        for(let i=1;i<3;i++){tri(rings[i-1][m],rings[i][m],rings[i][e]);tri(rings[i-1][m],rings[i][e],rings[i-1][e])}
        tri(rings[2][m],tip,rings[2][e])
      }
    }
    block(x,z,.36*k,1.2*k)
  }
  const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:70,specular:0xb08a90});m.userData.bump=.25
  const o=new T.Mesh(s.geometry(),m)
  o.name='Black glass blades';o.castShadow=o.receiveShadow=true;scene.add(o)
}

// The elder sheds. Her old scales lie like broken shields, half in the ash.
function shed({scene,ground,trail,sites,mobile,tex}){
  const s=skin(),a=mobile?5:9,b=mobile?4:8
  for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){
    const t=i/a,x=j/b*2-1,w=(sin(PI*(.1+.86*t))**.55)*.5*(1-.24*t)
    const y=.2*(1-x*x)*sin(PI*(.08+.8*t))+.035*cos(x*9)*t
    const k=s.vertex(v(x*w,y,(t-.5)*1.35),mix(0x4a5478,0xe6d3bd,.12+.62*t+.26*cos(t*31)-.24*Math.abs(x)))
    if(i&&j)s.quad(k-b-2,k-1,k,k-b-1)
  }
  const spots=[],r=random(733)
  for(const [x,z] of [[7.4,66.6],[-6.9,66.4],[17.4,42.2],[9.3,36.2],[-30,56.6],[19.6,36.9]])spots.push([x,z])
  for(let i=0;i<900&&spots.length<(mobile?16:30);i++){
    const q=r()*tau,d=49+r()*40;spots.push([cos(q)*d,sin(q)*d-17])
    const [x,z]=spots.at(-1)
    if(trail(x,z)<1.5||trail(x,z)>6||ground(x,z)<3||sites.some(p=>hypot(x-p.x,z-p.z)<3))spots.pop()
  }
  const o=new T.InstancedMesh(s.geometry(),mineral(tex,'shed',`diffuseColor.rgb*=.62+.4*coarse+.35*fine;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.12,.12),smoothstep(.5,.66,coarse)*.6);`),spots.length),at=new T.Object3D()
  spots.forEach(([x,z],i)=>{
    const k=.42+.5*r()**1.6
    at.position.set(x,ground(x,z)+.03*k,z);at.rotation.set(-.12-.55*r(),r()*tau,(r()-.5)*.7,'YXZ');at.scale.setScalar(k);at.updateMatrix();o.setMatrixAt(i,at.matrix)
  })
  o.name='Shed scales of the elder';o.castShadow=o.receiveShadow=true;scene.add(o)
}

// Fire opal: a dark matrix, cut faces, and sparks of other colours that move
// with the eye instead of a painted gradient.
function opals({scene,tex,clock}){
  const o=scene.getObjectByName('Dragonfall • Veins of fire opal')
  if(!o||!tex)return
  o.material.onBeforeCompile=s=>{
    s.uniforms.grit={value:tex};s.uniforms.time=clock
    s.vertexShader='varying vec3 at;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nat=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 at;uniform sampler2D grit;uniform float time;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(cameraPosition-at),n=normalize(cross(dFdx(at),dFdy(at)));if(dot(n,eye)<0.)n=-n;
      vec3 deep=at-eye*.16;
      float cloud=texture2D(grit,deep.xy*.19+deep.z*.23).r,crack=texture2D(grit,at.xz*.6+at.y*.11).r;
      float facet=.5+.5*dot(n,normalize(vec3(-.64,.62,-.44))),rim=pow(1.-max(0.,dot(n,eye)),3.);
      vec3 body=pow(outgoingLight,vec3(1.22))*mix(vec3(.42,.3,.4),vec3(1.12),smoothstep(.2,.78,facet))*(.5+.95*cloud);
      vec2 pane=deep.xy+deep.zz*vec2(.7,-.6);
      float seed=texture2D(grit,pane*.34+dot(eye,vec3(.05,.03,.04))).r,turn=fract(texture2D(grit,pane*.11).r*4.+dot(eye,vec3(1.7,1.1,1.3))*.9);
      vec3 play=.5+.5*cos(6.2832*(turn+vec3(0.,.33,.62)));
      body+=play*vec3(1.,.85,.8)*smoothstep(.56,.68,seed)*.42;
      body*=1.-.35*smoothstep(.56,.7,crack);
      body+=vec3(1.,.62,.45)*(rim*.4+smoothstep(.9,.97,dot(n,normalize(eye+vec3(-.64,.62,-.44))))*.55);
      outgoingLight=body;
      #include <opaque_fragment>`)
  }
  o.material.needsUpdate=true
}

export function enrich(given){
  const world={...given,sites:given.sites??landings}
  chimneys(world)
  cinders(world)
  glassware(world)
  shed(world)
  opals(world)
  return null
}
