import {terrainTiles} from './terrain-tiles.js'
import * as T from 'three'
import {random,smooth,ground,trail,clearing,size,res,region,sites} from '../route.js'
import {noise} from './horizon.js'
const {sin,cos,PI}=Math
const green=new T.Color('#71a54b'),sage=new T.Color('#a5b553')
const palette={1:new T.Color(0xd88453),2:new T.Color(0x228e84),6:new T.Color(0xadd64e)}
export function land({scene,tex,party,real}){
  const g=new T.PlaneGeometry(size,size,res,res).rotateX(-PI/2),p=g.attributes.position
  const colors=new Float32Array(3*p.count),color=new T.Color()
  const verge=new Float32Array(p.count)
  const tint=palette[region]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=ground(x,z)
    p.setY(i,y)
    verge[i]=Math.min(trail(x,z),clearing(x,z)-1.55)
    color.copy(green).lerp(sage,noise(x*.064,z*.064))
    if(tint)color.lerp(tint,region===2?.56:.47)
    color.toArray(colors,i*3)
  }
  g.setAttribute('verge',new T.BufferAttribute(verge,1))
  g.setAttribute('color',new T.BufferAttribute(colors,3));g.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  const rock=new T.Color(region===5?0xded0bf:region===7?0x6e7488:region===1?0x875e77:0x9b9388)
  mat.onBeforeCompile=s=>{
    s.uniforms.noiseTex={value:tex}
    s.uniforms.rockPigment={value:rock}
    s.vertexShader='attribute float verge;varying vec4 terrain;varying float grade;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      terrain=vec4(position,verge);
      grade=normal.y;`)
    s.fragmentShader='varying vec4 terrain;varying float grade;uniform sampler2D noiseTex;uniform vec3 rockPigment;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 gravelUV=terrain.xz+terrain.y*vec2(.13,-.08);
      float field=texture2D(noiseTex,gravelUV*.0164).r;
      vec3 loam=texture2D(noiseTex,gravelUV*.092).rgb;
      float grit=texture2D(noiseTex,gravelUV*.392).r;
      vec3 grain=texture2D(noiseTex,gravelUV*.937).rgb;
      // Keep the travelled center continuous through intersections. Roughness
      // breaks up only the margins of the interpolated path field.
      float border=terrain.w+.59*(loam.r-.5)+.384*(grit-.5)+.2*(grain.r-.5);
      float pathMask=1.-smoothstep(.873,1.513,border);
      float fringe=1.-smoothstep(.0,.33,abs(border-1.27));
      float dry=smoothstep(.248,.723,field*.64+loam.r*.36);
      vec3 dirt=mix(vec3(.512,.287,.137),vec3(.823,.621,.326),dry);
      float worn=1.-smoothstep(.22,.803,border+.16*loam.r);
      dirt*=.902+.188*worn+.187*(grit-.5);
      float patches=.589+.541*loam.r+.333*field;
      vec3 meadow=diffuseColor.rgb*patches*mix(vec3(.816,1.,1.066),vec3(1.136,.985,.836),dry);
      vec3 soil=mix(meadow,dirt,pathMask);
      float cliffMask=1.-smoothstep(.229,.646,grade+.132*(loam.r-.5));
      soil=mix(soil,rockPigment*(.632+.637*grit),cliffMask*(1.-pathMask));
      float shore=1.-smoothstep(.328,1.66,terrain.y+.21*(grit-.5));
      soil=mix(soil,vec3(.858,.632,.342),shore);
      float wash=1.-smoothstep(.06,.516,terrain.y+.052*grain.b);
      float pits=smoothstep(.632,.79,grain.r+.11*(grit-.5));
      float grains=grain.g*.121+grain.b*.092+grain.r*.365+grit*.311;
      diffuseColor.rgb=soil*(.56+grains-.19*pits-.158*fringe)*(1.-.467*wash);
      // Relief tapers with the mip footprint so distant fields stay quiet.
      float closeSoil=1.-smoothstep(12.,44.,length(vViewPosition));
      // Thin, broken pigment strokes at walking distance. The shadows of
      // grass clumps cool the verge while wheel-worn dirt stays warm.
      vec2 fleckUV=gravelUV*vec2(.166,.043)+vec2(.053,.011)*loam.r;
      float marks=texture2D(noiseTex,fleckUV).g;
      float tufts=smoothstep(.69,.78,marks)*smoothstep(.22,.65,loam.r);
      float stone=smoothstep(.71,.84,grain.r+.11*loam.g);
      vec3 tuftTint=vec3(.152,.18,.032)*tufts-vec3(.036,.042,.011)*smoothstep(.56,.76,grit);
      vec3 earthTint=vec3(.128,.11,.08)*stone-vec3(.117,.079,.04)*smoothstep(.67,.89,grit);
      ${real?`
      // Living turf is a thatch of dead straw, moss and new growth over dark
      // soil. Bare earth shows wherever feet or fire have worn it away.
      vec2 turfUV=gravelUV+.35*(loam.rg-.5);
      float straw=texture2D(noiseTex,turfUV*vec2(1.9,.62)).r,moss=texture2D(noiseTex,turfUV*.27).g,fibre=texture2D(noiseTex,turfUV*vec2(3.7,5.3)).b;
      ${region===7?'float camp=length(terrain.xz-vec2(3.36,61.69)+1.1*(loam.rg-.5));pathMask=max(pathMask,(1.-smoothstep(1.1,2.7,camp+.9*(grit-.5)))*.94);':''}
      vec3 leafy=mix(vec3(.034,.052,.017),vec3(.135,.165,.052),straw*.62+field*.4);
      leafy=mix(leafy,vec3(.23,.19,.088),smoothstep(.5,.78,fibre*.45+moss*.62)*.62);
      leafy=mix(leafy,vec3(.036,.026,.017),smoothstep(.56,.8,grit*.62+fibre*.42)*.6);
      ${region===7?'':`
      // Each region dyes its own turf. Broad swathes and darker hollows keep a
      // hillside readable from the air, long after single blades have faded.
      vec3 dye=diffuseColor.rgb/max(.05,dot(diffuseColor.rgb,vec3(.25,.65,.1)));
      leafy=mix(leafy,dye*dot(leafy,vec3(.25,.65,.1)),.72)*1.75;
      float swathe=texture2D(noiseTex,gravelUV*.0061+.37).r,clump=texture2D(noiseTex,gravelUV*.051+.11).g;
      leafy*=.66+.55*smoothstep(.3,.72,swathe)+.34*smoothstep(.42,.7,clump);
      leafy=mix(leafy,leafy*vec3(1.34,1.12,.62),smoothstep(.5,.74,swathe*.5+loam.r*.5)*.55);
      // Tussocks catch the sun on one side and shade the hollow behind them.
      // The same field carries past the last real blade into the distance.
      vec2 tuftUV=gravelUV*.118+.05*(loam.rg-.5),leeward=vec2(.0125,.0085);
      float tuftA=texture2D(noiseTex,tuftUV).r,tuftB=texture2D(noiseTex,tuftUV*2.63+.21).r;
      float mound=(tuftA-texture2D(noiseTex,tuftUV+leeward).r)*.85+(tuftB-texture2D(noiseTex,tuftUV*2.63+.21+leeward*1.6).r)*.5;
      float midField=1.-smoothstep(70.,210.,length(vViewPosition));
      leafy*=clamp(1.+(mound*2.6+.5*(tuftA-.5))*midField,.55,1.6);
      leafy=mix(leafy,leafy*vec3(1.42,1.2,.66),smoothstep(.56,.74,tuftB)*.42*midField);
      // Feet stray off the path. The verge is thin, dusty and uneven, and
      // tongues of turf creep back in where few people step.
      float stray=terrain.w+1.5*(tuftA-.5)+.8*(grit-.5);
      float trodden=(1.-smoothstep(1.25,3.1,stray))*(.45+.55*smoothstep(.36,.62,loam.r));
      leafy=mix(leafy,vec3(.2,.158,.084)*(.72+.5*grit),trodden*.66);
      ${region===0||region===2||region===5?`
      float beach=1.-smoothstep(.62,1.5,terrain.y+.9*(loam.r-.5)+.4*(grit-.5));
      leafy=mix(leafy,vec3(.36,.295,.19)*(.74+.36*grit+.2*loam.g),beach);`:''}`}
      vec3 clay=mix(vec3(.058,.041,.028),vec3(.2,.152,.103),grain.r*.4+grit*.38+field*.28);
      clay=mix(clay,vec3(.27,.25,.225),smoothstep(.7,.79,grain.g*.6+grain.r*.46)*.62);
      clay*=.84+.24*smoothstep(.12,.62,terrain.w+.5*(loam.r-.5));
      ${region===7?'clay=mix(vec3(.02,.017,.015),clay,smoothstep(.45,1.5,camp));':''}
      float speck=texture2D(noiseTex,gravelUV*2.9).r,sand=texture2D(noiseTex,gravelUV*vec2(6.3,5.9)+.3).g;
      clay*=.72+closeSoil*(.42*speck+.3*sand-.2)+.2;
      leafy*=.8+closeSoil*(.5*speck+.3*sand-.35)+.2;
      vec3 crag=mix(vec3(.085,.08,.075),vec3(.27,.255,.235),grit*.5+grain.r*.5);
      ${region===5?`// Chalk lies in level beds, stained where water has run down.
      float chalkBed=texture2D(noiseTex,vec2(terrain.x*.0014,terrain.y*.043+.03*field)).r;
      float chalkRun=texture2D(noiseTex,vec2((terrain.x+terrain.z*.4)*.019,terrain.y*.003)).r;
      crag=mix(vec3(.42,.385,.32),vec3(.7,.65,.55),smoothstep(.34,.62,chalkBed)*.6+.4*grit);
      crag*=mix(.68,1.,smoothstep(.32,.52,chalkRun))*(.6+.4*smoothstep(-1.,9.,terrain.y));
      crag=mix(crag,vec3(.16,.2,.075),smoothstep(.58,.74,chalkRun*.6+chalkBed*.45)*.6);`:''}
      diffuseColor.rgb=mix(mix(leafy,clay,pathMask),crag,cliffMask*(1.-pathMask))*(.8+.42*loam.r);
      ${region===0||region===2||region===5?`// Sand darkens where the last wave has just drawn back.
      diffuseColor.rgb*=mix(1.,.46,1.-smoothstep(.07,.46,terrain.y+.24*(loam.r-.5)));`:''}`
      :'diffuseColor.rgb=max(vec3(.003),diffuseColor.rgb+closeSoil*mix(tuftTint,earthTint,pathMask));'}
      float crust=.12*loam.r+.18*grit+.059*grain.r-.034*pits;
      vec2 relief=vec2(dFdx(crust),dFdy(crust))*(1.54+.62*fringe)*closeSoil;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+vec3(relief,0.));`)
  }
  if(party)return terrainTiles(scene,g,mat,'Walking surface')
  const mesh=new T.Mesh(g,mat);mesh.name='Walking surface';mesh.receiveShadow=true;scene.add(mesh)
}
// A tiny botanical atlas. Every stalk has its own lean, flowering head and leaves.
export function atlas(){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=512
  const g=canvas.getContext('2d'),r=random(946)
  for(let n=0;n<8;n++){
    g.save();g.translate(n%4*256,(n>>2)*256)
    g.beginPath();g.rect(2,2,252,252);g.clip()
    const plume=random(179+n)
    let count=n<3?47: n===3?22:8
    for(let j=0;j<count;j++){
      let x=40+r()*176,y=254,tx=12+r()*232,ty=18+r()*148
      tx=x+(r()-.5)*69
      if(n>=3){tx=40+r()*176;ty=36+r()*131}
      const grad=g.createLinearGradient(0,250,0,ty)
      grad.addColorStop(0,n<3?'#516f36':'#445a32')
      grad.addColorStop(.57,n<3?['#a5b656','#82ae49','#6ea64f'][n]:'#8eb049')
      grad.addColorStop(1,n<3?['#dce969','#c1e478','#9adc68'][n]:'#c3d873')
      const width=n<3?1.36+plume()*2.28:1.72
      g.fillStyle=grad;g.beginPath();g.moveTo(x-width,y)
      const mid=x+(tx-x)*.21+10*(plume()-.5)
      g.quadraticCurveTo(mid-1.26*width,ty*.5+119,tx,ty);g.quadraticCurveTo(mid+1.47*width,ty*.5+121,x+width,y);g.fill()
      if(n<3){
        if(n===0&&j%9===0){
          g.fillStyle='#e5d681'
          for(let k=0;k<7;k++){
            g.beginPath();g.ellipse(tx+.81*k+(k%2?1:-1),ty+3.05*k,1.68,4.5,k%2?.44:-.511,0,PI*2);g.fill()
          }
        }
        if(n===2&&j%6===0){
          g.strokeStyle='#e9ff8a77';g.lineWidth=1.29
          g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(mid,ty*.5+120,tx,ty);g.stroke()
        }
        continue
      }
      for(let k=1;k<=3;k++){
        let u=k*.205
        g.beginPath();g.ellipse(tx*(1-u)+x*u+(k%2?8:-8),ty*(1-u)+y*u,4,14,k%2?.83:-.83,0,PI*2);g.fill()
      }
      const petals=['#f2d476','#fefff4','#ff5d36','#bd8bff','#fff5b4']
      const light=['#fff0bb','#d5e4ff','#ff9863','#9661f4','#ffbc2e']
      let s=n===3?4:7+r()*7
      for(let k=0;k<7;k++){
        const a=k/7*PI*2
        g.fillStyle=k%2?petals[n-3]:light[n-3]
        g.beginPath()
        if(n===3||n===6)g.ellipse(tx+cos(a)*s*.6,ty+k*s*.8,s*.53,s*.88,a*.2,0,PI*2)
        else g.ellipse(tx+cos(a)*s*.8,ty+sin(a)*s*.69,s*.49,s*.83,a+PI/2,0,PI*2)
        g.fill()
      }
      if(n!==3&&n!==6){
        g.fillStyle='#ffd773'
        for(let k=0;k<5;k++){
          const a=k*PI*.4+.17
          g.beginPath();g.ellipse(tx+cos(a)*s*.479,ty+sin(a)*s*.42,s*.216,s*.44,a-PI*.5,0,PI*2);g.fill()
        }
        g.fillStyle=n===5?'#73302c':'#ffb30e';g.beginPath();g.arc(tx,ty,s*.54,0,PI*2);g.fill()
      }
    }
    g.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
export function plants({scene,clock,party,mobile}){
  const compact=party&&mobile&&party.quality()!=='detail'
  const range=compact?35:49
  const r=random(1481)
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:.27,alphaToCoverage:true,map:atlas()})
  if(region===1)mat.color.setHex(0xffddbd)
  if(region===2)mat.emissive.setHex(0x052231)
  mat.onBeforeCompile=s=>{
    s.uniforms.time=clock
    s.fragmentShader='varying float petalLight;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal*=faceDirection;`).replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*petalLight;
      #include <opaque_fragment>`)
    s.vertexShader='uniform float time;varying float petalLight;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float rangeToEye=distance(cameraPosition,position);
      float blade=fract(uv.y*2.);
      float bend=blade*(1.-smoothstep(22.,51.,rangeToEye));
      float phase=time*1.57-position.x*.38-position.z*.23;
      float surge=.691+.31*sin(.71*time-position.x*.105-position.z*.081);
      float gust=surge*(.091*sin(phase)+.034*sin(phase*1.43+position.z*.76));
      float twitch=.021*sin(3.1*time+position.x*3.+position.z*2.1);
      transformed.xz+=bend*bend*vec2(gust+twitch,gust*.361-twitch*.817);
      float shortBlade=step(.5,uv.y)*(1.-step(.75,uv.x));
      transformed.y-=shortBlade*(1.-smoothstep(5.,13.,rangeToEye))*.119;
      transformed.y-=bend*abs(gust)*.096+smoothstep(${compact?'18.,33.':'26.,47.'},rangeToEye)*.829;
      float facing=max(0.,dot(normalize(position-cameraPosition),vec3(-.641,.621,-.443)));
      petalLight=blade*(.045+.063*surge+pow(facing,4.)*.293);`)
    if(party){
      s.uniforms.travellers=party.grass
      s.vertexShader='uniform vec3 travellers;\n'+s.vertexShader.replace('#include <project_vertex>',`
        vec2 d=travellers.xz-cameraPosition.xz;
        vec2 rel=position.xz-cameraPosition.xz;
        float u=clamp(dot(d,rel)/max(.001,dot(d,d)),0.,1.);
        float clearSight=1.-smoothstep(.57,1.32,length(rel-u*d));
        transformed.y-=travellers.y*clearSight*.87;
        #include <project_vertex>`)
    }
  }
  const cells=[]
  for(let i=-7;i<=6;i++)for(let j=-5;j<=7;j++){
    const x0=i*16,z0=j*16
    if(ground(x0+8,z0+8)<-2.95&&ground(x0,z0)<-2.95)continue
    let pos=[],uv=[],col=[],index=[],norm=[]
    function stalk(x,z,y,w,h,n,a,b,warm){
      const u=(n%4)*.25,v=n<4?.5:0,k=pos.length/3
      const dx=w*cos(a)*.5,dz=w*sin(a)*.5
      let ya=ground(x-dx,z-dz)-.025,yb=ground(x+dx,z+dz)-.025
      if(Math.abs(ya-yb)>.36||Math.abs(.5*(ya+yb)-y)>.148)return
      pos.push(x-dx,ya,z-dz,x+dx,yb,z+dz,x+dx,yb+h,z+dz,x-dx,ya+h,z-dz)
      uv.push(u+.002,v+.003,u+.248,v+.003,u+.248,v+.497,u+.002,v+.497)
      index.push(k,k+1,k+2,k,k+2,k+3)
      for(let l=0;l<4;l++){
        const side=l===0||l===3?-1:1
        const intensity=b*(l<2?.67:1.121)
        col.push(intensity*(1+.069*side+warm*.3),intensity*(1+warm*.06),intensity*((l<2?1.13:.975)-warm*.34))
        norm.push(side*dx*.68,.96,side*dz*.68)
      }
    }
    for(let k=0;k<(compact?1160:1580);k++){
      const x=x0+16*r(),z=z0+16*r(),y=ground(x,z)
      if(y<.57||(region===1||region>=5)&&Math.abs(ground(x+.3,z)-y)+Math.abs(ground(x,z+.3)-y)>.6)continue
      if(region===7&&((Math.abs(x-5.47)<2.12&&Math.abs(z-59.63)<2.15)||Math.hypot(x-3.36,z-61.69)<.88||Math.hypot(x-3.82,z-62.95)<1.38))continue
      const d=trail(x,z),c=clearing(x,z)
      const clump=noise(x*.32,z*.32)
      if(d<.92+r()*.69||c<2.9+r()*.64||r()>(d<6?1:.44)+clump*.18)continue
      const f=noise(x*.13+83,z*.15)*.6+clump*.4
      let n=Math.floor(r()*3)
      if(r()<(f>.49?.54:.17)&&d<8){
        const patch=noise(x*.18,z*.16)
        n=patch<.35?5:patch<.51?4:patch<.64?6:7
      }else if(r()<.07)n=3
      if((region===5||region===6)&&n>3)n=n%2?7:4
      let h=(.17+r()*.22)*(.66+clump*.72)*(n>=3?1.51:1)
      const a=r()*PI,w=n>=3?h*.82:.57
      // Neighbours share a season: some clumps are still green, some have dried.
      const warm=n<3?smooth(.42,.74,noise(x*.21+31,z*.21)*.7+noise(x*.9,z*.9)*.3)-.25:0
      stalk(x,z,y,w,h,n,a,n<3?.58+r()*.29:1.27,warm)
    }
    if(!pos.length)continue
    const g=new T.BufferGeometry()
    for(const [key,arr] of Object.entries({position:pos,uv,color:col,normal:norm}))g.setAttribute(key,new T.Float32BufferAttribute(arr,key==='uv'?2:3))
    g.setIndex(index);g.computeBoundingSphere()
    const mesh=new T.Mesh(g,mat);mesh.name='Meadow • stalks and flowers';mesh.receiveShadow=true;scene.add(mesh)
    cells.push(mesh)
  }
  return camera=>{
    for(const m of cells){
      const s=m.geometry.boundingSphere
      m.visible=camera.position.distanceTo(s.center)<range+s.radius
    }
  }
}
// Stones are drawn for the eye that sees them. Gravel exists only around the
// walker and sinks away before it leaves the list. Boulders keep every facet
// until they are a few pixels wide, then share one simple body.
export function rocks({scene,block,tex,mobile,renderer}){
  const r=random(889+region*21),m=new T.MeshLambertMaterial({vertexColors:true})
  const boulder=m.clone(),fields=[],reach=mobile?17:29
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float gone=smoothstep(${(reach*.6).toFixed(1)},${(reach*.92).toFixed(1)},distance(instanceMatrix[3].xyz,cameraPosition));
      transformed*=1.-gone;`)
  }
  function field(name,geometry,material,mats,cast){
    const mesh=new T.InstancedMesh(geometry,material,Math.max(1,mats.length))
    mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=cast
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false
    scene.add(mesh)
    return mesh
  }
  function body(variant,detail){
    const g=new T.DodecahedronGeometry(1,detail),p=g.attributes.position,colors=[]
    const n=new T.Vector3(),direction=new T.Vector3()
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=.83+.26*noise(x*4+z,y*4+variant*13)
      p.setXYZ(i,x*f+y*.15,y*f,z*f)
      const c=new T.Color('#545167').lerp(new T.Color('#afa38a'),y*.37+.45)
      if(variant>0)c.lerp(new T.Color('#839647'),smooth(.38,.88,y)*noise(x*3,z*3))
      colors.push(c.r,c.g,c.b)
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
    if(variant){
      const normals=g.attributes.normal
      for(let i=0;i<normals.count;i++){
        direction.fromBufferAttribute(p,i).normalize()
        n.fromBufferAttribute(normals,i).lerp(direction,.45).normalize()
        normals.setXYZ(i,n.x,n.y,n.z)
      }
    }
    return g
  }
  // Weathering follows the stone faces in world coordinates, so a cluster of
  // differently sized instances still shares one grain scale and moss line.
  boulder.onBeforeCompile=s=>{
    s.uniforms.fissure={value:tex}
    s.vertexShader='varying vec4 outcrop;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      // A stone about to fall below a pixel or two sinks into the turf.
      float pebble=distance(instanceMatrix[3].xyz,cameraPosition)/length(instanceMatrix[0].xyz);
      transformed*=1.-smoothstep(230.,320.,pebble);
      outcrop=vec4((instanceMatrix*vec4(position,1.)).xyz,normal.y);`)
    s.fragmentShader='varying vec4 outcrop;uniform sampler2D fissure;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 facet=outcrop.xz+outcrop.y*vec2(.81,-.49);
      float deposit=texture2D(fissure,facet*.108).r;
      float fracture=texture2D(fissure,facet*.372+deposit*.04).r;
      float sediment=texture2D(fissure,vec2(facet.x+outcrop.z,outcrop.y*2.71)*.183).r;
      float lichen=smoothstep(.877,1.116,outcrop.w*.697+deposit+.316*fracture);
      float crack=1.-smoothstep(.029,.087,abs(sediment-.363));
      vec3 mineral=diffuseColor.rgb*mix(vec3(.69,.73,.804),vec3(1.24,1.066,.901),deposit);
      mineral*=.721+.459*fracture+.165*deposit-.263*crack;
      vec3 moss=mix(vec3(.093,.149,.059),vec3(.386,.427,.129),smoothstep(.22,.77,fracture));
      diffuseColor.rgb=mix(mineral,moss,lichen*.72);
      float uneven=.28*sediment+.203*fracture-.077*crack;
      vec2 flakes=vec2(dFdx(uneven),dFdy(uneven));
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+vec3(flakes,0.)*(1.-smoothstep(9.,25.,length(vViewPosition))));`)
  }
  for(let variant=0;variant<4;variant++){
    const obj=new T.Object3D(),mats=[]
    function rock(x,z,s,sy,sz,a){
      if(s>.48&&(trail(x,z)<s+1.6||clearing(x,z)<s+3))return
      const pitch=.14*r(),roll=.22*r()
      // Reserve space behind the third-person landing camera, including
      // the hill directly behind A City in Stone. Consume the same rotation
      // samples so a rejected boulder never moves the rest of the field.
      if(s>.48&&region>=5&&region<=7&&sites.some(p=>
        Math.hypot(x-p.x,z-p.z-7)<Math.max(s,sz)+1.75))return
      // Reject rocks that would hang over a lip without moving any other
      // seeded placement, including the obstacles recorded for auto-walk.
      if(s>.48&&Math.max(Math.abs(ground(x+s*.72,z)-ground(x-s*.72,z)),
        Math.abs(ground(x,z+sz*.72)-ground(x,z-sz*.72)))>sy*1.22)return
      obj.position.set(x,ground(x,z)-.13*sy,z)
      obj.scale.set(s,sy,sz);obj.rotation.set(pitch,a,roll);obj.updateMatrix()
      mats.push(obj.matrix.clone())
      if(s>.48)block(x,z,Math.max(s,sz)*.85,Math.max(s,sz)*1.25)
    }
    if(variant===0){
      for(let j=0;j<7200;j++){
        let x=r()*148-74,z=r()*150-61,d=trail(x,z)
        if(d>2.45||clearing(x,z)<3||ground(x,z)<0)continue
        for(let k=0;k<4;k++){
          let s=.017+r()**2*.097
          rock(x+r()*.48,z+r()*.48,s,s*.35,s*(.36+r()*.54),r()*6)
        }
      }
    }else{
      if(variant===2&&!region){rock(-5.1,66,1.68,1.37,1.19,1.7);rock(-4.3,66.8,.86,.67,.8,1.9);rock(4.3,65,.75,.66,.79,1)}
      for(let j=0;j<124;j++){
        let x=r()*220-110,z=r()*188-70,y=ground(x,z)
        if(region>=5&&(y<2||Math.abs(ground(x+1,z+1)-y)>1||region===7&&Math.hypot(x-2,z-60)<11))continue
        let d=Math.min(trail(x,z),clearing(x,z)-2)
        if(d<3||y<-1.8||Math.hypot(x,z-72)<10)continue
        const s=Math.min(.25+r()**2*1.84,d*.39)
        for(let k=0;k<4;k++){
          const h=s*(1-.19*k)
          rock(x+s*.46*k,z+s*(r()-.5),h,h*(.52+r()*.69),h*.84,r()*6)
        }
      }
    }
    if(!variant)mats.sort((a,b)=>a.elements[12]-b.elements[12])
    const all=new Float32Array(mats.length*16),girth=new Float32Array(mats.length)
    mats.forEach((matrix,i)=>{matrix.toArray(all,i*16);girth[i]=matrix.getMaxScaleOnAxis()})
    fields.push({all,girth,gravel:!variant,mesh:field(variant?'Boulders • near':'Trail gravel',body(variant,variant?1:0),variant?boulder:m,mats,variant>0)})
  }
  const boulders=fields.filter(f=>!f.gravel)
  const plain=field('Boulders • far',body(2,0),boulder,{length:boulders.reduce((n,f)=>n+f.girth.length,0)},true)
  let lastX=Infinity,lastY,lastZ
  return camera=>{
    const {x,y,z}=camera.position,step=mobile?2:3
    if(Math.abs(x-lastX)<step&&Math.abs(y-lastY)<step&&Math.abs(z-lastZ)<step)return
    // The still shadow map is drawn once and must see every stone.
    const whole=!!renderer?.shadowMap.needsUpdate
    lastX=whole?Infinity:x;lastY=y;lastZ=z
    let far=0
    for(const {all,girth,gravel,mesh} of fields){
      const near=mesh.instanceMatrix.array
      let n=0
      for(let i=0,k=0;i<girth.length;i++,k+=16){
        const dx=all[k+12]-x
        if(gravel&&(dx>reach||dx<-reach))continue
        const d=Math.hypot(dx,all[k+13]-y,all[k+14]-z)
        if(gravel){if(d>reach)continue}
        else if(d>9+girth[i]*(mobile?30:46)){
          if(!whole&&d>girth[i]*420)continue
          for(let j=0;j<16;j++)plain.instanceMatrix.array[far*16+j]=all[k+j]
          far++;continue
        }
        for(let j=0;j<16;j++)near[n*16+j]=all[k+j]
        n++
      }
      mesh.count=n;mesh.visible=n>0
      mesh.instanceMatrix.needsUpdate=true
    }
    plain.count=far;plain.visible=far>0;plain.instanceMatrix.needsUpdate=true
  }
}
export function meadow(world){
  land(world)
  const stones=rocks(world),stalks=plants(world)
  return camera=>{stones(camera);stalks(camera);world.canopy?.(camera)}
}
