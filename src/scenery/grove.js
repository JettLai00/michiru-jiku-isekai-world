import * as T from 'three'
import {region} from '../route.js'

const {sin,cos,PI}=Math
const circle=PI*2
const vec=(...p)=>new T.Vector3(...p)
const polar=(a,r,y=0)=>vec(r*cos(a),y,r*sin(a))
const random=seed=>(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)

// Neutral pigments tint the mesh vertex colors.
function paints(){
  const rand=random(89130)
  function paint(){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=512
    return canvas.getContext('2d')
  }
  // Four tufts of foliage. Twiglets of uneven length leave the rim ragged and
  // open, small lobed leaves overlap from shaded undersides to sunlit tips.
  const g=paint()
  g.canvas.width=g.canvas.height=1024
  function leaf(x,y,angle,size,v,warm){
    g.save()
    g.translate(x,y)
    g.rotate(angle)
    g.scale(size*rand(.72,1.08),size)
    const wash=g.createLinearGradient(0,2,0,-1)
    const tone=(k,d)=>'rgb('+[v*k+d+warm,v*k+d,v*k+d-warm].map(q=>Math.max(0,Math.min(255,Math.round(q))))+')'
    wash.addColorStop(0,tone(.62,0));wash.addColorStop(.7,tone(.7,0));wash.addColorStop(1,tone(1,12))
    g.fillStyle=wash
    g.beginPath()
    for(let l=-2;l<=2;l++){
      const a=l*.66,r=1-.13*Math.abs(l)
      for(const [d,h] of [[-.33,.46],[-.21,.66*r],[-.07,.84*r],[0,r],[.07,.84*r],[.21,.66*r],[.33,.46]])g.lineTo(sin(a+d)*h,-cos(a+d)*h)
    }
    g.lineTo(0,.12)
    g.fill()
    g.lineWidth=.045
    g.strokeStyle='rgba(255,250,215,.42)'
    g.beginPath()
    for(let l=-1;l<=1;l++){g.moveTo(0,.1);g.lineTo(sin(l*.66)*.72,-cos(l*.66)*.72)}
    g.stroke()
    g.restore()
  }
  for(let tile=0;tile<4;tile++){
    const X=256+512*(tile%2),Y=256+512*(tile>>1),sprays=[]
    g.save()
    g.beginPath();g.rect(X-251,Y-251,502,502);g.clip()
    const twigs=8+tile
    for(let i=0;i<twigs;i++){
      const a=circle*(i+rand(-.3,.3))/twigs,len=rand(118,206),turn=rand(-.5,.5)
      g.strokeStyle='#6b4a3c';g.lineWidth=3.4
      g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+cos(a)*len*.5,Y+sin(a)*len*.5,X+cos(a+turn*.4)*len,Y+sin(a+turn*.4)*len);g.stroke()
      const count=Math.round(len/7.5)
      for(let j=1;j<=count;j++){
        const t=j/count,b=a+turn*.4*t*t,side=j%2?1:-1
        const x=X+cos(b)*len*t+rand(-17,17),y=Y+sin(b)*len*t+rand(-17,17)
        sprays.push([x,y,b+PI/2+side*rand(.2,1.7),rand(23,39)*(1.08-.2*t),.36+.5*t+rand(-.3,.36)])
      }
    }
    for(let i=0;i<26;i++){
      const a=rand(0,circle),d=96*Math.sqrt(rand())
      sprays.push([X+d*cos(a),Y+d*sin(a),rand(0,circle),rand(24,38),rand(.35,1.1)])
    }
    sprays.sort((p,q)=>p[4]-q[4])
    for(const [x,y,a,size,depth] of sprays)leaf(x,y,a,size,86+168*Math.min(1,Math.max(0,depth)),rand(-7,11))
    g.restore()
  }
  const leaves=new T.CanvasTexture(g.canvas)
  leaves.premultiplyAlpha=true
  leaves.anisotropy=2
  const b=paint()
  b.fillStyle='#cdbbab'
  b.fillRect(0,0,512,512)
  for(let i=0;i<2890;i++){
    const x=rand(0,512),y=rand(0,512),h=rand(5,122),bend=rand(0,circle)
    b.lineWidth=rand(.4,1.5)+h*.036
    b.strokeStyle=rand()<.56?'#38213948':'#f6cf9a55'
    b.beginPath()
    for(let j=0;j<10;j++)b.lineTo(x+h*.05*sin(j*.33+bend)+rand(-1,1),y+j*h*.111)
    b.stroke()
  }
  // Raised ridges catch a fine warm lip. Continue the grooves across the
  // tile boundary for long branches and break the surface with lenticels.
  for(let i=0;i<153;i++){
    const x=rand(0,512),y=rand(0,512),h=rand(31,234),w=rand(.95,4.9)
    for(const offset of [0,-512]){
      if(y+offset+h<0)continue
      for(const lit of [false,true]){
        b.strokeStyle=lit?'#f8e7c384':'#27132596'
        b.lineWidth=lit?w*.41:w
        b.beginPath()
        for(let k=0;k<16;k++){
          const z=y+offset+k*h/15
          b.lineTo(x+sin((x+z)*.075)*2.1+sin(k*1.6)*1.31+(lit?w*.63:0),z)
        }
        b.stroke()
      }
    }
    const q=rand(.5,1.7)
    b.fillStyle='#44303786'
    b.beginPath();b.ellipse(x,y,q*3,q,rand(-.28,.28),0,circle);b.fill()
  }
  const wood=new T.CanvasTexture(b.canvas)
  wood.colorSpace=T.SRGBColorSpace
  wood.wrapS=wood.wrapT=T.RepeatWrapping
  return {leaves,wood}
}

// The share of a crown's tufts kept at a distance. The rest fold away in the
// vertex shader first, while those that stay spread out to hold the outline.
const crownShare=(d,mobile)=>Math.min(1,Math.max(mobile?.26:.32,1-(d-(mobile?7:13))/(mobile?40:72)))

function materials(clock,mobile){
  const {leaves,wood}=paints()
  const bark=new T.MeshLambertMaterial({map:wood,vertexColors:true})
  const crown=new T.MeshLambertMaterial({map:leaves,vertexColors:true,side:T.DoubleSide,alphaTest:.31})
  // Three fills the shadow map and alpha test from each caster. Separate
  // wood and foliage depth materials keep those shader variants stable.
  const woodDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  const leafDepth=woodDepth.clone()
  // Breeze is a continuous spatial field shared by the wood, tips and shadow pose.
  function wind(shader){
    shader.uniforms.groveTime=clock
    shader.vertexShader='uniform float groveTime; attribute vec2 sway;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float gust=groveTime*1.57-position.x*.38-position.z*.23;
      float pulse=.691+.31*sin(.71*groveTime-position.x*.105-position.z*.081);
      float tremor=sin(gust*2.37+position.z)*.032+sin(gust*3.1+position.x*2.5)*.014;
      transformed.x+=sway.x*pulse*(.133*sin(gust)+.047*sin(gust*1.43+position.y*.7));
      transformed.z+=sway.x*.047*sin(gust*1.2+position.y*.46)+tremor*sway.y;
      transformed.y+=sway.y*tremor;
    `)
  }
  woodDepth.onBeforeCompile=leafDepth.onBeforeCompile=wind
  bark.onBeforeCompile=s=>{
    wind(s)
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 ridged=texture2D(map,fract(vMapUv*vec2(.464,.239))).rgb;
      float moss=smoothstep(.521,.71,ridged.r+.142*diffuseColor.g);
      float furrow=diffuseColor.r*.62+.189*ridged.r;
      vec2 barkSlope=vec2(dFdx(furrow),dFdy(furrow));
      diffuseColor.rgb*=.876+.248*ridged.r;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.71,1.41,1.136),.68*moss);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+vec3(barkSlope,0.)*(1.-smoothstep(10.,23.,length(vViewPosition))));`)
  }
  crown.onBeforeCompile=shader=>{
    wind(shader)
    shader.vertexShader='attribute vec4 tuft,stand;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      // Fold the spare tufts of a distant crown and widen the others.
      float apart=distance(cameraPosition,stand.xyz)-stand.w;
      float share=clamp(1.-(apart-${mobile?'7.':'13.'})/${mobile?'40.':'72.'},${mobile?'.26':'.32'},1.);
      transformed+=tuft.xyz*(smoothstep(0.,.07,share-tuft.w)*pow(share,-.43)-1.);
      // Sunlight passes through the moving tips.
      float toward=max(0.,dot(normalize(position-cameraPosition),vec3(-.641,.621,-.443)));
      vColor.rgb*=.95+.08*sin(gust+position.y*.837)+pow(toward,3.)*.22*sway.y;
      #include <project_vertex>`)
    // Recover the pigment across filtered cutout edges at the lower mip levels.
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
      float footprint=max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*512.;
      // A card seen from its edge would read as a blade, so thin it out.
      float slant=abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition)));
      if(diffuseColor.a<mix(.4,.26,smoothstep(5.,46.,footprint))+.75*(1.-smoothstep(.08,.3,slant)))discard;
      diffuseColor.rgb/=diffuseColor.a;
    `).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
    // Leaves in the Veil hold a little of their own light through the night.
    // By day a crown glows a little from the sun that filters through it.
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*${region===2?'.6':'.2'};`)
  }
  return {bark,crown,woodDepth,leafDepth}
}

function batch(){
  const position=[],color=[],uv=[],sway=[],seams=[],normal=[],tuft=[],stand=[],trees=[]
  let tier
  function vertex(v,tint,u,t,bend,flutter=0){
    position.push(v.x,v.y,v.z)
    color.push(tint.r,tint.g,tint.b)
    uv.push(u,t)
    sway.push(bend,flutter)
    return position.length/3-1
  }
  function quad(a,b,c,d){tier.push(a,b,c,a,c,d)}
  // Triangles are kept per tree in order of importance, so a prefix of each
  // list is always a complete, lighter version of the same tree.
  function tree(x,y,z,h){
    const own={x,y:y+h*.6,z,r:h*.36,tiers:[[],[],[]],level:-1}
    trees.push(own);tier=own.tiers[0]
    return own
  }
  const rank=i=>{tier=trees.at(-1).tiers[i]}
  function flush(scene,material,depth,wood){
    const g=new T.BufferGeometry()
    function add(key,array,width){g.setAttribute(key,new T.Float32BufferAttribute(array,width))}
    add('position',position,3)
    add('color',color,3)
    add('uv',uv,2)
    add('sway',sway,2)
    const indices=trees.flatMap(t=>t.tiers.flat())
    g.setIndex(indices)
    if(wood){
      g.computeVertexNormals()
      const n=g.attributes.normal
      for(const [a,b] of seams){
        const v=vec().fromBufferAttribute(n,a).add(vec().fromBufferAttribute(n,b)).normalize()
        n.setXYZ(a,v.x,v.y,v.z)
        n.setXYZ(b,v.x,v.y,v.z)
      }
    }else{
      add('normal',normal,3)
      add('tuft',tuft,4)
      add('stand',stand,4)
    }
    g.index.setUsage(T.DynamicDrawUsage)
    g.computeBoundingSphere()
    g.boundingSphere.radius+=.22
    const mesh=new T.Mesh(g,material)
    mesh.name=wood?'Maple wood':'Maple sprays'
    mesh.castShadow=true
    mesh.receiveShadow=true
    mesh.customDepthMaterial=depth
    scene.add(mesh)
    // Copy the chosen part of every tree into the one shared index.
    return choose=>{
      let changed=false
      for(const t of trees){
        const level=choose(t)
        if(level!==t.level){t.level=level;changed=true}
      }
      if(!changed)return
      const out=g.index.array
      let n=0
      for(const t of trees){
        if(wood){
          for(let i=0;i<=t.level;i++){const part=t.tiers[i];for(let j=0;j<part.length;j++)out[n++]=part[j]}
        }else{
          const part=t.tiers[0],count=Math.ceil(part.length/6*t.level/24)*6
          for(let j=0;j<count;j++)out[n++]=part[j]
        }
      }
      g.setDrawRange(0,n);g.index.needsUpdate=true
    }
  }
  return {vertex,quad,seams,flush,tree,rank,normal,tuft,stand}
}

const pigments={
  orchid:[0x2b1756,0x6920a6,0xa160dd,0xffaae3],
  mint:[0x092948,0x005071,0x1e9ba5,0x75ffef],
  rose:[0x591f3d,0xb83852,0xf2716b,0xffd687],
  amber:[0x963322,0xe76516,0xffad23,0xffeb71],
  green:[0x144545,0x358547,0x8cbb36,0xd0e760],
  red:[0x70263d,0xba3030,0xfa5626,0xffaa45]
}
function grow({ground,trail,block,party,mobile},wood,leaves,[x,z,h,kind]){
  const r=random(Math.round(18411*x+73223*z+253*h))
  const simple=party&&mobile&&party.quality()!=='detail'
  const gradient=pigments[kind].map(c=>new T.Color(c))
  const y=ground(x,z),yaw=r(0,circle)
  const baseRadius=r(.039,.049)*h
  const maxReach=Math.max(baseRadius*1.2,trail(x,z)-1.5)
  wood.tree(x,y,z,h);leaves.tree(x,y,z,h)
  block(x,z,baseRadius*1.35,h)
  const bend=v=>T.MathUtils.smoothstep((v.y-y)/h,.12,1)
  const barkTint=new T.Color(0xa47868).multiplyScalar(r(.86,1.15)),lichen=new T.Color(.207,.261,.077)

  // Loft a single trunk continuously from the terrain-fitted fluted root skirt.
  // Transport the ring basis to prevent twists at an elbow in a limb.
  function branch(nodes,radii,sides,bole=false){
    if(simple)sides= Math.max(3,Math.round(sides*.7))
    let axis=vec(1,0,.18),length=0
    for(let i=0;i<nodes.length;i++){
      const p=nodes[i]
      if(i)length+=p.distanceTo(nodes[i-1])
      const dir=bole&&i<5?vec(0,1,0):(nodes[i+1]||p).clone().sub(nodes[i-1]||p).normalize()
      const side=axis.clone().cross(dir).normalize()
      axis=dir.clone().cross(side)
      const t=i/(nodes.length-1)
      for(let j=0;j<=sides;j++){
        const a=circle*j/sides
        const ridge=cos(5*a+2*t+yaw)*.072+.044*sin(8*a-4*t)
        const q=p.clone()
        let radius=radii[i]*(1+ridge)
        if(bole&&i<5){
          const reach=(5-i)/5
          const lobe=(.5+.5*cos(a*6+sin(3*a+yaw)+reach))**2
          radius+=baseRadius*(.43+2.05*lobe*(.8+.28*sin(2*a)))*reach**2
          radius=Math.min(radius,maxReach)
          q.addScaledVector(axis,cos(a)*radius).addScaledVector(side,sin(a)*radius)
          q.y+=(ground(q.x,q.z)-y)*T.MathUtils.smoothstep(reach,0,.8)
        }else q.addScaledVector(axis,cos(a)*radius).addScaledVector(side,sin(a)*radius)
        const col=barkTint.clone().multiplyScalar((.895+2.34*ridge)*(bole&&i<4?.36+i*.167:1))
        if(bole&&i<6){
          const moss=T.MathUtils.smoothstep(.46*cos(a*2.1)+.71*sin(a*4.2+yaw)-t*2.6,-.07,.891)
          col.lerp(lichen,moss*.66)
        }
        const k=wood.vertex(q,col,(bole?2:1)*j/sides,length*.83,bole&&i<5?0:bend(q))
        if(j===sides)wood.seams.push([k-j,k])
        if(i&&j)wood.quad(k-sides-2,k-1,k,k-sides-1)
      }
    }
  }
  // Bake local shelter and sunlight into both faces, so foliage also transmits
  // warm light when seen from the shaded side against the sky.
  function tint(t,power=1){
    t=T.MathUtils.clamp(t,0,.999)*3
    const i=Math.floor(t)
    const c=gradient[i].clone().lerp(gradient[i+1],t-i),grey=.3*c.r+.6*c.g+.1*c.b
    // The shared light softens pigment, so mix it a little richer.
    for(const k of ['r','g','b'])c[k]=Math.max(.002,(grey+(c[k]-grey)*1.22)*power)
    return c
  }
  // A tuft faces out of its own clump. Its normals follow the clump and the
  // whole crown, so light gathers on rounded masses rather than single cards.
  const heart=vec(x,y+h*.58,z),fronds=[]
  function spray(bud,out,size,light){
    const p=bud.clone().addScaledVector(out,size*r(.28,.62))
    const face=out.clone().add(vec(r(-.55,.55),r(-.35,.6),r(-.55,.55))).normalize()
    const side=vec(0,1,0).cross(face)
    if(side.lengthSq()<.04)side.set(1,0,.2)
    side.normalize().applyAxisAngle(face,r(-.8,.8))
    const up=face.clone().cross(side).multiplyScalar(size*r(.82,1.04))
    side.multiplyScalar(size)
    const away=p.clone().sub(heart),depth=T.MathUtils.clamp(away.length()/(h*.36),0,1)
    away.normalize()
    // Sheltered leaves inside and below the crown see less of the sky.
    const open=(.74+.68*depth**1.4)*(.9+.18*away.y)
    const round=away.multiplyScalar(.62).addScaledVector(out,.62).add(vec(0,.16,0))
    fronds.push({p,side,up,round,size,light:light+.1*out.y+r(-.1,.1),open:open*r(.9,1.1),tile:Math.floor(r(0,4))})
  }
  function layLeaves(){
    // Seeded shuffle: any leading share of the list is an even, thinner crown.
    for(let i=fronds.length-1;i>0;i--){
      const j=Math.floor(r(0,i+1))
      const f=fronds[i];fronds[i]=fronds[j];fronds[j]=f
    }
    const normal=vec(),corner=vec()
    fronds.forEach(({p,side,up,round,size,light,open,tile},n)=>{
      const k=[]
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        corner.copy(side).multiplyScalar(a).addScaledVector(up,b)
        // Rim leaves droop back toward the twig.
        corner.addScaledVector(round,-.2*size)
        normal.copy(round).addScaledVector(corner,.42/size).normalize()
        const u=(tile%2+.5+a*.49)/2,v=1-((tile>>1)+.5-b*.49)/2
        const at=corner.clone().add(p)
        k.push(leaves.vertex(at,tint(light+.09*b,open*(1+.07*b)),u,v,bend(at),.35+.3*(b+1)/2))
        leaves.normal.push(normal.x,normal.y,normal.z)
        leaves.tuft.push(corner.x,corner.y,corner.z,n/fronds.length)
        leaves.stand.push(x,y+h*.6,z,h*.36)
      }
      leaves.quad(...k)
    })
  }
  const trunk=[],radii=[],lean=r(-.082,.082)
  for(const t of [-.022,.008,.023,.046,.078,.12,.18,.25,.31,.37,.42,.47,.53,.59,.65,.71,.77,.84]){
    const p=vec(x,y+t*h,z)
    if(t>.12)p.add(polar(yaw+.62*sin(t*9),h*(t*lean+.018*sin(13*t))*T.MathUtils.smoothstep(t,.12,.29),0))
    trunk.push(p)
    radii.push(baseRadius*(1-.957*(Math.max(0,t)/.84)**1.56))
  }
  branch(trunk,radii,mobile?16:22,true)
  const spread=r(.77,1.14)
  for(let i=0;i<8;i++){
    const f=i/7
    const anchor=trunk[7+Math.round(f*9)]
    const a=yaw+i*2.4+r(-.24,.24)
    const span=h*spread*r(.205,.307)*(1-.82*f*f)
    const lift=h*r(.138,.202)*(1-.36*f)
    const path=[anchor],radii=[baseRadius*.59*(1-.66*f)]
    for(let j=1;j<=6;j++){
      const t=j/6
      path.push(anchor.clone().add(polar(a+.16*sin(t*6+i),span*t,lift*(t+.13*sin(6*t)))))
      radii.push(radii[0]*(1-.89*t))
    }
    wood.rank(0);branch(path,radii,mobile?5:7)
    for(let j=0;j<3;j++){
      const base=path[3+j]
      const b=a+[1.05,-.91,.05][j]+r(-.24,.24)
      const span=h*r(.067,.122)
      const end=base.clone().add(polar(b,span,h*r(.014,.082)))
      const elbow=base.clone().lerp(end,.42).add(polar(b+.9,.009*h,.012*h))
      const tip=elbow.clone().lerp(end,.61).add(polar(b-.8,.007*h,-.004*h))
      wood.rank(1)
      branch([base,elbow,tip,end],[.0076*h,.0054*h,.0037*h,.0014*h],4)
      wood.rank(2)
      // One hue per bough: neighbouring boughs turn at different times.
      const light=.27+.47*(end.y-y)/h-.1*cos(b-.58)-.07*cos(a-.58)+r(-.09,.09)
      for(let twig=0;twig<3;twig++){
        const origin=[elbow,tip,end][twig]
        const angle=b+(twig-1)*1.91+r(-.56,.56)
        const bud=origin.clone().add(polar(angle,h*r(.027,.061),h*r(-.012,.052)))
        if(!simple)branch([origin,bud],[.0023*h,.0006*h],3)
        const tufts=mobile?5:7,size=h*r(.066,.09)*(mobile?1.14:1)
        for(let k=0;k<tufts;k++){
          // Even directions over a ball, with the underside left thinner.
          const up=1-1.72*(k+.5)/tufts,flat=Math.sqrt(1-up*up),theta=angle+k*2.4+r(-.4,.4)
          spray(bud,vec(cos(theta)*flat,up,sin(theta)*flat),size,light)
        }
      }
    }
  }
  layLeaves()
}

// Median cuts preserve locality even on an uneven map. Vertices stay resident.
// Only the short index of a group is rewritten when one of its trees crosses a
// step in distance, after the shader has already folded what is left out.
export function buildGrove(world){
  const {scene,clock,trees}=world
  if(!trees.length)return
  const {bark,crown,woodDepth,leafDepth}=materials(clock,world.mobile),groves=[]
  function plant(group,axis){
    if(group.length>4){
      group.sort((a,b)=>a[axis]-b[axis])
      const middle=Math.floor(group.length/2)
      plant(group.slice(0,middle),1-axis)
      plant(group.slice(middle),1-axis)
      return
    }
    const wood=batch(),leaves=batch()
    for(const tree of group)grow(world,wood,leaves,tree)
    groves.push([wood.flush(scene,bark,woodDepth,true),leaves.flush(scene,crown,leafDepth,false)])
  }
  plant([...trees],0)
  const {mobile,renderer}=world,eye=vec()
  let whole=true
  const away=t=>Math.hypot(t.x-eye.x,t.y-eye.y,t.z-eye.z)-t.r
  const timber=t=>{const d=whole?0:away(t);return d<(mobile?9:20)?2:d<(mobile?42:80)?1:0}
  const foliage=t=>whole?24:Math.ceil(crownShare(away(t),mobile)*24)
  world.canopy=camera=>{
    // The still shadow map is drawn once and must see every branch.
    whole=!!renderer?.shadowMap.needsUpdate
    eye.copy(camera.position)
    for(const [wood,leaves] of groves){wood(timber);leaves(foliage)}
  }
}
