import * as T from 'three'
import {random,region,smooth,ground} from '../route.js'
import {workshop} from './relics.js'
import {noise,massif,spurs,timberline} from './horizon.js'
import {seabird} from './tidewing.js'
import {optics,surfaceGrid,waterCode} from './water-optics.js'
const {cos,sin,PI}=Math, tau=2*PI

export function heavens({scene,tex,clock,overland},coast){
  const m=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{tex:{value:tex},time:clock,coast:{value:+coast},horizonTint:{value:scene.fog.color},weather:{value:overland?.weather??new T.Vector4()}},
    vertexShader:`
      varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}
    `,
    fragmentShader:`
    varying vec3 ray; uniform sampler2D tex;uniform float time,coast;uniform vec3 horizonTint;uniform vec4 weather;
    void main(){
      vec3 v=normalize(ray);
      float h=max(0.,v.y);
      vec3 sun=normalize(mix(vec3(-.58,.92,-.54),vec3(-.22,.32,-1.),coast));
      float s=max(dot(v,sun),0.);
      vec3 sky=mix(vec3(.605,.838,1.),vec3(.029,.453,.865),1.-exp(-h*mix(3.85,14.,coast)));
      sky=mix(sky,vec3(.015,.17,.64),smoothstep(.085,.96,h));
      vec2 q=v.xz/(.06+h)+time*.0021;
      float cirrus=.7*texture2D(tex,q*vec2(.05,.13)).r+.3*texture2D(tex,q*vec2(.211,.72)).r;
      sky=mix(sky,vec3(.86,.92,1.),.24*smoothstep(.51,.75,cirrus));
      sky+=vec3(1.,.896,.69)*(.17*pow(s,8.)+.32*pow(s,64.)+1.4*smoothstep(.9989,.9994,s));
      if(coast<.5){
        float u=dot(normalize(v.xy+vec2(.65,-.96)),vec2(.82,.57));
        sky+=.14*pow(s,2.)*smoothstep(.39,.64,texture2D(tex,vec2(u*.33,time*.0007)).r);
      }
      ${overland?`
      float dusk=smoothstep(.03,.42,horizonTint.r-horizonTint.b);
      sky=mix(sky,mix(horizonTint,vec3(.085,.032,.125),smoothstep(0.,.54,h)),dusk*.94);
      sky=mix(horizonTint,sky,smoothstep(-.07,.11,h));
      float halo=dot(v,normalize(vec3(.86,.17,-.5)));
      sky+=dusk*vec3(1.,.56,.23)*(.39*pow(max(0.,halo),34.)+.81*smoothstep(.9975,.9979,halo));
      if(weather.x>.001){
        vec3 night=mix(horizonTint,vec3(.012,.015,.092),smoothstep(-.06,.36,h));
        vec2 field=v.xz/(.68+h);
        vec2 starCell=field*138.;
        float seed=fract(sin(dot(floor(starCell),vec2(13.763,87.497)))*5123.39);
        vec2 sp=fract(starCell)-.5;
        float star=1.-smoothstep(0.,.074+.08*seed,length(sp));
        float pulse=.79+.21*sin(seed*46.+time*1.3);
        night+=vec3(.86,.94,1.)*star*step(.84,seed)*pulse*smoothstep(.02,.3,h);
        vec2 axis=normalize(v.xz+vec2(.00001));
        float wave=axis.x*3.+axis.y*1.4;
        float latitude=.13+.047*sin(wave*2.5+time*.24)+.03*sin(wave*4.-time*.21);
        float bands=texture2D(tex,vec2(wave*.21-time*.013,v.y*.016)).r;
        float belt=smoothstep(latitude-.024,latitude+.02,h)*exp(-max(h-latitude,0.)*6.8);
        night+=mix(vec3(.35,.05,.51),vec3(.02,.84,.58),bands)*belt*(.1+.85*weather.y)*(.32+bands);
        float moon=dot(v,normalize(vec3(.31,.29,-.95)));
        night+=vec3(.81,.95,1.)*(smoothstep(.998,.9984,moon)+.34*pow(max(0.,moon),58.));
        sky=mix(sky,night,weather.x);
      }
      `:''}
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`
  })
  const sky=new T.Mesh(new T.SphereGeometry(2,32,20),m)
  sky.name='Sky';sky.frustumCulled=false;sky.renderOrder=94;scene.add(sky)
}

// Six soft density fields share one texture. The shader tears their rims with
// drifting noise and marches a few steps toward the sun, so every bank has a
// bright crown, a shaded belly and wisps, and the whole sky is a single draw.
function vapour(){
  const rand=random(3647),el=document.createElement('canvas')
  el.width=1024;el.height=768
  const c=el.getContext('2d')
  c.fillStyle='#000';c.fillRect(0,0,1024,768)
  c.globalCompositeOperation='lighter'
  for(let tile=0;tile<6;tile++){
    c.save();c.translate(tile%2*512,(tile>>1)*256)
    c.beginPath();c.rect(0,0,512,256);c.clip()
    // Towers of unequal height stand on one level base.
    const towers=Array.from({length:3+tile%3},()=>[(rand()*2-1)*.72,.4+rand()*.6,.2+rand()*.24])
    for(let i=0;i<120;i++){
      const f=(rand()+rand()-1)*.96
      let crest=.2
      for(const [u,h,w] of towers)crest=Math.max(crest,h*Math.exp(-(((f-u)/w)**2)))
      crest*=1-f*f
      const lift=rand()**.8*crest,x=256+f*200,y=196-lift*142,q=(13+rand()*25)*(.62+.6*(1-Math.abs(f)))*(1.12-.45*lift)
      const g=c.createRadialGradient(x,y,0,x,y,q)
      g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(.5,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)')
      c.fillStyle=g;c.fillRect(x-q,y-q,2*q,2*q)
    }
    c.restore()
  }
  const map=new T.CanvasTexture(el)
  map.generateMipmaps=true
  return map
}
export function clouds({scene,overland,tex,clock},coast){
  const rand=random(3647),banks=[]
  // Keep the draw order from the horizon toward the traveller.
  function puff(x,y,z,w,aspect=.5){banks.push([x,y,z,w,aspect,banks.length%6,rand()])}
  for(let j=0;j<45;j++){
    const a=tau*j/45,d=1050+rand()*183
    const h=j%3?46+rand()*86:162+rand()*200
    puff(sin(a)*d,h,-cos(a)*d,165+rand()*296)
  }
  if(coast){
    puff(327,46,-442,93);puff(-135,43,-279,49)
    puff(-185,53,-216,77);puff(-207,41,-98,84)
  }else{
    puff(510,360,-525,380);puff(-466,297,-513,275);puff(-66,330,-581,230)
  }
  banks.sort((a,b)=>Math.hypot(b[0],b[2])-Math.hypot(a[0],a[2]))
  const at=[],form=[],corner=[],index=[]
  banks.forEach(([x,y,z,w,aspect,tile,seed],i)=>{
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){at.push(x,y,z);form.push(w,w*aspect,tile,seed);corner.push(u,v)}
    index.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(at,3))
  g.setAttribute('form',new T.Float32BufferAttribute(form,4))
  g.setAttribute('uv',new T.Float32BufferAttribute(corner,2))
  g.setIndex(index)
  const tint={value:new T.Color(0xffffff)},veil={value:1},sun=new T.Vector3(...(coast?[-.22,.32,-1]:[-.58,.92,-.54])).normalize()
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{density:{value:vapour()},tex:{value:tex},time:clock,tint,veil,sun:{value:sun},air:{value:scene.fog.color}},
    vertexShader:`attribute vec4 form;uniform float time;uniform vec3 sun;
    varying vec2 at;varying vec4 bank;varying vec3 toSun;varying float low;
    void main(){
      vec3 centre=position;centre.x+=sin(.014*time+form.w*40.)*9.;
      vec3 away=normalize(centre-cameraPosition);
      vec3 right=normalize(cross(away,vec3(0.,1.,0.)));
      vec3 up=cross(right,away);
      at=uv;bank=form;
      toSun=vec3(dot(sun,right),dot(sun,up),dot(sun,-away));
      vec3 p=centre+right*(uv.x-.5)*form.x+up*(uv.y-.5)*form.y;
      low=(p.y-cameraPosition.y)/max(1.,length(p.xz-cameraPosition.xz));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`uniform sampler2D density,tex;uniform float time,veil;uniform vec3 tint,air;
    varying vec2 at;varying vec4 bank;varying vec3 toSun;varying float low;
    float mass(vec2 p){
      p=clamp(p,.008,.992);
      return texture2D(density,(p+vec2(mod(bank.z,2.),2.-floor(bank.z*.5)))*vec2(.5,.33333)).r;
    }
    void main(){
      float base=mass(at);
      if(base<.02)discard;
      vec2 p=at*vec2(1.,.5)+bank.zw*vec2(.37,1.7);
      vec2 creep=vec2(time*.0006,time*.00025);
      float a=texture2D(tex,p*.31+creep).r,b=texture2D(tex,p*.93-creep*1.6).r,c=texture2D(tex,p*2.7+creep*2.).r;
      float billow=a*.5+b*.33+c*.17;
      // Vapour is torn where it is thin and heaped where it is deep.
      float d=base*1.22+(billow-.52)*1.15*(1.-.45*base);
      float flat_=smoothstep(.1,.3,at.y+.12*(b-.5));
      float cover=smoothstep(.17,.62,d)*flat_;
      if(cover<.01)discard;
      vec2 way=normalize(toSun.xy+vec2(.0001,.35))*vec2(.5,1.);
      float ahead=mass(at+way*.055)*.5+mass(at+way*.13)*.34+mass(at+way*.24)*.24;
      float curl=(billow-texture2D(tex,p*.93-creep*1.6+way*.022).r*.33-texture2D(tex,p*.31+creep+way*.014).r*.5-c*.17);
      float light=exp(-ahead*1.7)*1.25+curl*2.9+.16*(at.y-.4);
      light=smoothstep(-.12,1.,light);
      vec3 shade=mix(vec3(.47,.58,.745),air*.92,.32),lit=vec3(1.13,1.09,1.02);
      vec3 col=mix(shade,lit,light);
      // Thin rims on the sunward side light up.
      col+=vec3(.2,.17,.11)*(1.-smoothstep(.3,.8,d))*max(0.,toSun.z*-.6+.55);
      col=mix(col,air,.3*(1.-smoothstep(.02,.24,low)));
      gl_FragColor=vec4(col*tint,cover*veil*(.72+.28*smoothstep(.35,.9,d))*smoothstep(-.01,.05,low+.02));
      #include <colorspace_fragment>
    }`})
  const mesh=new T.Mesh(g,material)
  mesh.name='Cloud banks';mesh.frustumCulled=false;mesh.renderOrder=-30
  scene.add(mesh)
  const blue=new T.Color(0x474d86),ruby=new T.Color(0xe6867c)
  return ()=>{
    if(!overland)return
    tint.value.set(0xffffff).lerp(blue,overland.weather.x).lerp(ruby,overland.weather.z*.64)
    veil.value=1-overland.weather.x*.53
  }
}

function ranges({scene,tex,mobile},coast){
  // Broken ridges with real spurs, one behind another in thickening air.
  massif(scene,tex,[0,1,2].map(band=>({
    foot:coast?[0x3f6f56,0x4a7a82,0x6d94aa][band]:[0x4d6f55,0x4f7283,0x7795ab][band],
    summit:coast?[0x7f9b72,0x7a9a9c,0x93b2c4][band]:[0x7b8a72,0x8794a0,0xa3b4c4][band],
    snow:coast?1e4:[1e4,205,172][band],
    shape(u,v,t){
      const h=coast?163:246
      const f=noise(7*-v,7*u+band)+.19*noise(25*u,24*-v+band)+.083*noise(67*u,59*-v+band)
      const open=coast?smooth(.28,.65,Math.abs(u*.99995+v*.01)):1
      const d=(coast?1380:560)+band*129+37*noise(23*u,-35*v)+t*(coast?230:210)
      const spur=spurs(u*d*(coast?.0062:.0098)+band*31,v*d*(coast?.0062:.0098))
      const lift=smooth(0,.78,t)*(1-.25*smooth(.78,1,t))
      return [d,h*(f+band*.176)*open*lift*(.6+.62*spur)-40+(1-open)*-30,spur]
    }
  })))
  if(!coast)return
  const rng=random(863),color=new T.Color()
  // Sea stacks are gathered by bearing, so half of them can be culled.
  const sides=Array.from({length:4},()=>({pos:[],rgb:[],index:[]}))
  let side=sides[0]
  function grid(n,m,fn){
    const {pos,rgb,index}=side
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const k=pos.length/3
      const [x,y,z,c,brightness]=fn(i/n,j/m)
      pos.push(x,y,z);color.setHex(c).multiplyScalar(brightness);rgb.push(...color)
      if(j&&i)index.push(k-m-2,k-m-1,k,k-m-2,k,k-1)
    }
  }
  {
    const rock=(x,z,r,h,phase,tilt,depth,n=mobile?20:32)=>{
      side=sides[Math.min(3,Math.max(0,Math.floor((Math.atan2(x,-z)+.2)/.85)))]
      grid(n,11,(u,v)=>{
        const angle=tau*u,f=noise(sin(angle)*5,cos(angle)*5+phase),i=Math.round(v*11)
        const fractured=noise(sin(angle)*24+phase,cos(angle)*24+.4*v)
        const w=r*(1+.37*f+.14*fractured)*[1.16,1.03,.935,.86,.806,.82,.74,.723,.695,.51,.26,0][i]
        const y=-5+h*([0,.07,.118,.327,.404,.449,.729,.792,.831,.912,.98,1][i]+v*(tilt*sin(angle)+f*.146+.05*fractured)*Math.min(w/r,1))
        const tint=i<2?0xffedcb:i===2?0x776e5f:i<7?0xfceed9:i===7?0xc1c871:i===8?0x8da44d:0x418049
        return [x+w*sin(angle)+h*.09*v,y,z+w*cos(angle)*depth,tint,.38+.44*f+.35*fractured]
      })
    }
    for(let i=0;i<29;i++){
      const a=i<5?.355+.127*i:.95+1.91*rng(),d=705+194*rng(),r=23+rng()**2*83
      const x=d*sin(a),z=-d*cos(a),h=r*(.51+.48*rng())
      rock(x,z,r,h,i,.23*rng(),1.24)
      for(let j=0;j<4;j++){
        const t=.132+rng()*.28
        rock(x-r*(.42+.6*rng()),z+r*(1.82*rng()-.847),r*t,h*t*(.39+1.48*rng())+7,42+i+j,.27,1.1,mobile?7:10)
      }
    }
    for(let i=0;i<18;i++){
      const a=.49+i*.129
      rock((1068+172*rng())*sin(a),-(1089+181*rng())*cos(a),121+107*rng(),32+76*rng(),72+i,.22,1.036)
    }
  }
  const stone=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  terrainGrain(stone,tex,true)
  for(const {pos,rgb,index} of sides){
    if(!index.length)continue
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(index)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,stone)
    mesh.name='Sea stacks';scene.add(mesh)
  }
}

// Weather for large natural surfaces. Chalk adds level beds, water stains and
// vertical fractures to every steep face, and leaves the turf on top alone.
function terrainGrain(m,tex,chalk=false){
  if(chalk)m.customProgramCacheKey=()=>'chalk'
  m.onBeforeCompile=s=>{
    s.uniforms.grit={value:tex}
    s.vertexShader='varying vec3 formation;varying vec3 lie;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nformation=position;lie=normal;')
    s.fragmentShader='varying vec3 formation;varying vec3 lie;uniform sampler2D grit;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 slope=formation.xz+vec2(.46,-.57)*formation.y;
      float bands=texture2D(grit,slope*.0016).r;
      float fine=texture2D(grit,slope*.0094).r;
      float sun=.29+bands*.87+fine*.46;
      diffuseColor.rgb*=sun;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.45,.64,.51),.42*smoothstep(.52,.74,bands*.75+fine*.25));
      ${chalk?`
      float steep=1.-smoothstep(.42,.74,abs(normalize(lie).y));
      float run=formation.x+formation.z*.63;
      float bed=texture2D(grit,vec2(run*.0009,formation.y*.031+.05*bands)).r;
      float crack=texture2D(grit,vec2(run*.034,formation.y*.0042)).r;
      float stain=texture2D(grit,vec2(run*.011,formation.y*.0017)+.4).r;
      vec3 face=diffuseColor.rgb*(.66+.42*smoothstep(.36,.6,bed));
      face*=mix(.68,1.,smoothstep(.3,.5,crack));
      face=mix(face,face*vec3(.66,.6,.5),smoothstep(.5,.72,stain)*.7);
      face=mix(face,vec3(.2,.27,.1)*(.7+fine),smoothstep(.62,.78,stain*.6+bed*.45)*.5);
      face*=mix(.52,1.,smoothstep(-1.,4.5,formation.y+3.*(fine-.5)));
      diffuseColor.rgb=mix(diffuseColor.rgb,face,steep);`:`
      // Copses and damp hollows keep the far pasture from reading as felt.
      float copse=texture2D(grit,slope*.0047+.2).r,dots=texture2D(grit,slope*.031).r;
      diffuseColor.rgb*=1.-.46*smoothstep(.55,.66,copse*.6+dots*.42);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.2,1.06,.72),smoothstep(.5,.66,texture2D(grit,slope*.0026+.6).r)*.6);`}`)
  }
}

function ocean(world){
  const {scene,clock,tex,renderer,mobile}=world
  const pool=optics(world,0,[-590,-1290,896,1504],mobile?672:896,mobile?1128:1504,ground,
    mesh=>mesh.name==='Salt stone viaduct'||mesh.userData.coastRock)
  const ray=seabird(scene)
  const axis=new T.Vector4()
  // Only the bridge, moving train, ray and sun lights enter this camera.
  // It never samples the water itself or the expensive grass on the bluffs.
  const mirror=new T.PerspectiveCamera(58,1,.12,680),target=new T.WebGLRenderTarget(1,1)
  let rendered=-5,lastSize=0
  const eye=new T.Vector3(),view=new T.Quaternion()
  const projection=new T.Matrix4(),direction=new T.Vector3()
  mirror.layers.set(2)
  let assigned=false
  function assign(){
    if(assigned)return
    assigned=true
    // Every light, also the one for spells that hangs deeper. A mirror with
    // fewer lights would need a second set of shaders for all it shows.
    scene.traverse(o=>{if(o.isLight)o.layers.enable(2)})
    for(const child of scene.children){
      if(/^(Salt stone|Cobalt Line|Coal tender|Coach |The line runner)/.test(child.name))
        child.traverse(o=>o.layers.enable(2))
    }
  }
  // In Performance mode the land is drawn straight to the screen with a film
  // curve, and its mirror picture is not. Ask for the plain shaders as well.
  world.alsoAsk=()=>{
    assign()
    renderer.setRenderTarget(target)
    for(const child of scene.children)if(!child.isLight&&child.layers.isEnabled(2))renderer.compile(child,mirror,scene)
    renderer.setRenderTarget(null)
  }
  let baked=false
  function reflection(camera){
    assign()
    if(!baked){baked=true;pool.bake()}
    const tier=pool.quality(),resolution=tier===0?(mobile?336:528):mobile?456:752
    if(lastSize!==resolution){
      lastSize=resolution;rendered=-5
      target.setSize(resolution,Math.round(resolution*.628))
    }
    // Reuse a stationary view between updates. Keep the previous projection
    // together with that image so a skipped update cannot slide the arches.
    const now=clock.value
    if(now>=rendered&&now-rendered<(tier===0?1/25:mobile?1/34:1/61)&&
       camera.position.distanceToSquared(eye)<.025&&Math.abs(view.dot(camera.quaternion))>.99994)return
    rendered=now;eye.copy(camera.position);view.copy(camera.quaternion)
    mirror.position.copy(camera.position);mirror.position.y*=-1
    camera.getWorldDirection(direction);direction.y*=-1
    mirror.up.set(0,-1,0)
    mirror.lookAt(direction.add(mirror.position))
    mirror.aspect=camera.aspect;mirror.fov=camera.fov;mirror.updateProjectionMatrix()
    mirror.updateMatrixWorld()
    projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const shadow=renderer.shadowMap.needsUpdate,alpha=renderer.getClearAlpha(),back=renderer.getRenderTarget()
    renderer.shadowMap.needsUpdate=false
    renderer.setClearAlpha(0)
    renderer.setRenderTarget(target)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(back)
    renderer.setClearAlpha(alpha)
    renderer.shadowMap.needsUpdate=shadow
  }
  const mat=new T.ShaderMaterial({
    uniforms:{...pool.uniforms,time:clock,tex:{value:tex},wing:{value:axis},mirrorImage:{value:target.texture},mirrorView:{value:projection}},
    vertexShader:`
      varying vec3 surface;uniform float time;
      void main(){
        surface=position;
        surface.y=.032*sin(dot(position.xz,vec2(-.095,.17))-time*.98)+.014*sin(position.z*.244+time*1.1);
        gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
      }
    `,
    fragmentShader:`
      uniform float time;uniform sampler2D tex,mirrorImage;uniform mat4 mirrorView; uniform vec4 wing; varying vec3 surface;
      ${waterCode}
      float n(vec2 p){return texture2D(tex,p).r;}
      void main(){
        vec2 p=surface.xz;
        vec3 v=normalize(cameraPosition-surface);
        float depth=length(cameraPosition-surface);
        vec2 bank=bankDepth(p);
        vec4 wave=waveField(p*vec2(.48,.73),time*.84);
        float front=cos(dot(p,vec2(-.095,.17))-time*.98);
        vec2 slope=wave.xy*vec2(.371,.456)+vec2(.011,-.02)*front;
        vec3 N=normalize(vec3(slope.x,1.,slope.y));
        vec3 ref=reflect(-v,N);
        vec3 transmitted=refract(-v,N,.751);
        vec2 bottom=p+transmitted.xz*min(8.,bank.x*.68)+wave.xy*.93;
        float reef=.64*n(bottom*.00158)+.27*n(bottom*.0056)+.09*n(bottom*.067);
        float inshore=smoothstep(-283.,8.,bottom.y+228.*(reef-.5));
        float nearRock=1.-smoothstep(.2,13.,bank.x);
        float shallow=max(inshore,nearRock*.79);
        float shelf=clamp(.23+1.31*(reef-.32)+.38*nearRock,0.,1.);
        vec3 lagoon=mix(vec3(.009,.303,.457),vec3(.022,.765,.617),shelf);
        vec3 col=mix(vec3(.004,.106,.363),lagoon,shallow);
        col=mix(col,vec3(.012,.291,.302),smoothstep(.534,.67,reef)*shallow*.77);
        vec2 drift=vec2(time*.004,-time*.006);
        float lenses=texture2D(waves,bottom*.024+wave.xy*.063+drift).a;
        col+=vec3(.107,.277,.224)*lenses*shallow*(.28+.72*shelf);
        col+=vec3(.023,.119,.157)*(wave.z-.36);
        float f=fresnelWater(v,N);
        vec3 sky=mix(vec3(.528,.786,.986),vec3(.032,.293,.784),smoothstep(.06,.541,ref.y));
        col=mix(col,sky,.058+.692*f);
        vec4 projected=mirrorView*vec4(surface,1.);
        vec2 st=.5+.5*projected.xy/max(.01,projected.w);
        vec2 ripple=vec2(.031,.098)*slope*(1.-.58*smoothstep(85.,353.,depth));
        vec4 reflected=texture2D(mirrorImage,st+ripple);
        float falloff=(1.-smoothstep(274.,581.,depth))*smoothstep(.0,.019,min(st.x,st.y))*(1.-smoothstep(.981,1.,max(st.x,st.y)));
        col=mix(col,reflected.rgb*vec3(.743,.91,.982),(.284+.59*f)*falloff*reflected.a);
        vec3 sun=normalize(vec3(-.22,.32,-1.));
        col+=glimmer(ref,sun,wave.z,.92);
        float grit=n(p*.042+drift*.85);
        float foam=foamCover(bank.x,wave,grit,1.93,time);
        float offshore=smoothstep(.58,.798,wave.z+.23*(grit-.48));
        float crest=offshore*smoothstep(.37,.76,wave.w+.38*grit);
        col*=.69+.31*smoothstep(.5,4.68,bank.x);
        col=mix(col,vec3(.809,.978,1.),max(foam*.883,crest*.684));
        vec2 local=(p-wing.xy)/26.;
        local=mat2(wing.z,wing.w,-wing.w,wing.z)*local;
        float shadow=abs(local.y-.06*abs(local.x))+.46*abs(local.x);
        col*=mix(.43,1.,smoothstep(.358,.53,shadow));
        col=mix(col,vec3(.38,.746,.984),smoothstep(418.,1100.,depth));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  const sea=new T.Mesh(surfaceGrid(3450,mobile?84:124,.048),mat)
  mat.addEventListener('dispose',()=>target.dispose())
  sea.name='Open sea';scene.add(sea)
  return (t,camera)=>{
    const p=ray(t)
    axis.set(p.position.x+p.position.y*.37,p.position.z+p.position.y*.84,cos(p.rotation.y),sin(p.rotation.y))
    reflection(camera)
  }
}

export function daylight(world){
  const coast=region===5
  if(coast)headland(world)
  flowers(world,coast)
  heavens(world,coast)
  const cloudsAt=clouds(world,coast)
  // Crown Vale draws its own mountains, pasture and mist in its scene file.
  if(coast)ranges(world,coast)
  const oceanAt=coast?ocean(world):null
  return (t,camera)=>{cloudsAt(t);oceanAt?.(t,camera)}
}

// Interlocking chalk buttresses and grassy ledges on the seaward face.
// All their attachment points come from the same sampled bluff as the trail.
function headland({scene,tex,mobile}){
  const rng=random(133),stone=new T.MeshLambertMaterial({vertexColors:true}),shrub=new T.MeshLambertMaterial({vertexColors:true})
  terrainGrain(stone,tex,true);terrainGrain(shrub,tex)
  const cliffs=workshop(scene,{stone,shrub},false),leaves=timberline()
  const face={pos:[],normal:[],color:[],index:[]}
  const rows=mobile?8:11,sides=mobile?8:11,tint=new T.Color(),turf=new T.Color(0x6f8f3c),chalk=new T.Color(0xf0e2c8),foot=new T.Color(0x8d8a76)
  // One buttress: an irregular, leaning column of beds that steps back at
  // each ledge and rounds over into turf.
  function buttress(a,b,w,seed){
    const g=new T.PlaneGeometry(1,1,sides,rows),p=g.attributes.position,colors=[]
    for(let j=0;j<=rows;j++)for(let i=0;i<=sides;i++){
      const crown=Math.max(0,j-rows+2)/2,t=Math.min(1,j/(rows-2)),q=i%sides/sides*tau,u=cos(q),v=sin(q)
      const steps=Math.floor(t*4+.6*noise(u*1.4+seed,v*1.4))/4
      const r=w*(1.5-.42*steps-.2*t)*(.68+.5*noise(u*1.9+seed,v*1.9+t*2.2)+.26*noise(u*5+seed,v*5+t*7))*(1-.12*smooth(.8,1,t))*Math.sqrt(1-crown*crown*.998)
      p.setXYZ(j*(sides+1)+i,a[0]+(b[0]-a[0])*t+u*r,a[1]+(b[1]-a[1])*t+crown*w*(.16+.2*noise(u*2+seed,v*2)),a[2]+(b[2]-a[2])*t+v*r)
      tint.copy(foot).lerp(chalk,smooth(.02,.3,t)).lerp(turf,Math.max(Math.min(1,crown*2),smooth(.93,1.02,t+.09*noise(u*4,v*4+seed))))
      const f=.8+.3*noise(u*3+seed,t*9)
      colors.push(tint.r*f,tint.g*f,tint.b*f)
    }
    g.computeVertexNormals()
    // PlaneGeometry winds the other way once it is wrapped upward.
    const n=g.attributes.normal,ix=g.index.array
    const mid=Math.floor(rows/2)*(sides+1)
    if(n.getX(mid)*(p.getX(mid)-(a[0]+b[0])/2)<0){
      for(let k=0;k<ix.length;k+=3){const s=ix[k];ix[k]=ix[k+1];ix[k+1]=s}
      for(let k=0;k<n.count;k++)n.setXYZ(k,-n.getX(k),-n.getY(k),-n.getZ(k))
    }
    for(let j=0;j<=rows;j++){
      const k=j*(sides+1),l=k+sides,x=n.getX(k)+n.getX(l),y=n.getY(k)+n.getY(l),z=n.getZ(k)+n.getZ(l),m=Math.hypot(x,y,z)||1
      n.setXYZ(k,x/m,y/m,z/m);n.setXYZ(l,x/m,y/m,z/m)
    }
    const k=face.pos.length/3
    face.pos.push(...p.array);face.normal.push(...n.array);face.color.push(...colors)
    for(const i of ix)face.index.push(k+i)
  }
  for(let j=0;j<142;j++){
    const x=(rng()-.5)*218
    const z=69.67-.00198*x*x+.51*sin(.67*x)+.8*sin(.18*x)
    const w=1.17+3.09*rng()
    const sea=z-11.47-4*rng(),height=ground(x,z+1.5)*(.24+.66*rng()),cap=z-3.6-4.5*rng()
    const dx=2*(rng()-.5)
    buttress([x,-2,sea],[x+dx,height,cap],w,j*3.7)
    if(j%3===0){
      // Wind-clipped scrub sits in the turf: a dark body under loose leaves.
      for(let k=0;k<5;k++){
        const r=w*(.3+rng()*.24),u=x+dx+w*(rng()-.5),v=cap+w*(rng()-.5)
        const g=new T.IcosahedronGeometry(1,mobile?1:2),p=g.attributes.position,n=g.attributes.normal
        for(let i=0;i<p.count;i++){
          const a=p.getX(i),b=p.getY(i),c=p.getZ(i),f=.72+.3*noise(a*2.3+j,c*2.3+b*2)+.2*noise(a*6+j,c*6+b*5)
          p.setXYZ(i,a*f*r,b*f*r*.68,c*f*r);n.setXYZ(i,a,b*1.3,c)
        }
        cliffs.add('shrub',k%2?0x3d6130:0x5b7c34,g,u,height+r*.1,v)
        for(let i=0;i<4;i++){
          const a=rng()*tau,d=r*.62*Math.sqrt(rng())
          leaves.pine(u+cos(a)*d,height-r*.12,v+sin(a)*d,r*(1.05+.6*rng()),.6,true)
        }
      }
    }
    const size=.83+rng()*2.42
    const boulder=new T.IcosahedronGeometry(size,1),p=boulder.attributes.position
    for(let i=0;i<p.count;i++){
      const a=p.getX(i)/size,b=p.getY(i)/size,c=p.getZ(i)/size,f=.7+.55*noise(a*1.7+j,c*1.7+b*2.1)
      p.setXYZ(i,a*f*size,b*f*size*.8,c*f*size)
    }
    const n=boulder.attributes.normal
    for(let i=0;i<p.count;i++){const l=Math.hypot(p.getX(i),p.getY(i)*1.5,p.getZ(i));n.setXYZ(i,p.getX(i)/l,p.getY(i)*1.5/l,p.getZ(i)/l)}
    cliffs.add('stone',0xa79d88,boulder,x,.25,sea-rng()*8,.31*j,j)
  }
  const from=scene.children.length
  cliffs.finish()
  for(const m of scene.children.slice(from)){m.userData.coastRock=true;m.name='Headland • chalk and scrub'}
  leaves.finish(scene,'Headland • leaves')
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(face.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(face.normal,3))
  g.setAttribute('color',new T.Float32BufferAttribute(face.color,3));g.setIndex(face.index)
  const wall=new T.Mesh(g,stone)
  wall.name='Headland • buttresses';wall.receiveShadow=true;wall.userData.coastRock=true;scene.add(wall)
}

// Full flower heads along the lip of the cliff and in the foreground grass.
// Each petal is a creased, cupped blade, with the gold disk proud of the center.
function flowers({scene,clock,mobile},coast){
  const rand=random(792),m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const k=workshop(scene,{bloom:m},false),positions=[]
  const N=coast?120:230,petals=mobile?9:12
  // Rows of three across, closed by a rounded tip: ten triangles.
  function blade(length,width,cup){
    const g=new T.BufferGeometry(),p=[]
    for(const [t,w] of [[0,.22],[.4,.86],[.8,.92]])for(const s of [-1,0,1])p.push(length*t,cup*length*(t*t*.5+(s?.16:0)*w),s*w*width)
    p.push(length,cup*length*.36,0)
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex([0,1,3,1,4,3,1,2,4,2,5,4,3,4,6,4,7,6,4,5,7,5,8,7,6,7,9,7,8,9])
    g.computeVertexNormals()
    return g
  }
  for(let j=0;j<N;j++){
    const side=j%2?1:-1
    const x=side*(coast?.485+rand()*4.1:1.36+rand()*10),z=coast?69.27+rand()*1.79:61+rand()*10
    const y=ground(x,z)
    if(coast&&y<60.42||positions.some(([a,b])=>Math.hypot(a-x,b-z)<.196))continue
    positions.push([x,z])
    const h=coast?.17+rand()*.31:.28+rand()*.47,dx=.18*(rand()-.5),r=coast?.041+.048*rand():.052+.064*rand()
    k.add('bloom',0x62842b,new T.CylinderGeometry(.0041,.0056,1,4,1,true).scale(1,Math.hypot(h+.048,dx),1).rotateZ(-Math.atan2(dx,h+.048)),x+dx/2,y+(h-.048)/2,z)
    for(const s of [-1,1]){
      k.add('bloom',s>0?0xa6c23d:0x6fa423,blade(.19,.021,.3).rotateZ(1.05).rotateY(s>0?0:PI),x+dx*.3,y+h*.3,z,0,x+.38*s)
    }
    const tilt=.19+.82*rand(),phase=rand()*PI
    for(let i=0;i<petals;i++){
      const a=i*tau/petals+phase,w=r*(.98+rand()*.18)
      const petal=blade(w*.86,w*.158*12/petals,.2).translate(w*.17,0,0).rotateY(a).rotateX(tilt)
      k.add('bloom',i%2?0xfff6d9:0xfffefa,petal,x+dx,y+h,z)
    }
    k.add('bloom',0xffb827,new T.SphereGeometry(r*.346,8,4).scale(1,.48,1),x+dx,y+h+.009,z,0,0,tilt)
  }
  const from=scene.children.length
  k.finish()
  for(const o of scene.children.slice(from))o.name='Trailside daisies'
}
