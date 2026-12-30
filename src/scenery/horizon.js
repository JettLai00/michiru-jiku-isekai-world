import * as T from 'three'
import {skyRealm,sunDial} from './celestial.js'
import {buildWorldTree} from './worldtree.js'
import {random,smooth,region} from '../route.js'
import {buildCitadel} from './citadel.js'
const {sin,cos,PI,abs,pow,floor}=Math
const phone=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches
const frac=x=>x-floor(x),mix=(a,b,t)=>a+(b-a)*t
const seed=random(483),table=Float32Array.from({length:65536},()=>seed())
export function noise(x,y){
  const i=floor(x),j=floor(y),u=smooth(0,1,frac(x)),v=smooth(0,1,frac(y))
  const a=(i+j*251)&65535
  return mix(mix(table[a],table[(a+1)&65535],u),mix(table[(a+251)&65535],table[(a+252)&65535],u),v)
}
export function noiseMap(){
  const a=new Uint8Array(512*512*4)
  for(let j=0;j<512;j++)for(let i=0;i<512;i++){
    let k=(i+j*512)*4,amp=126,n=0
    for(let s=16;s>=1;s/=2){
      const u=i/s,v=j/s,mask=512/s-1
      function at(x,y){return table[((x&mask)+251*(y&mask))&65535]}
      n+=amp*mix(mix(at(floor(u),floor(v)),at(floor(u)+1,floor(v)),frac(u)),mix(at(floor(u),floor(v)+1),at(floor(u)+1,floor(v)+1),frac(u)),frac(v))
      amp*=.52
    }
    a[k]=n;a[k+1]=seed()*255;a[k+2]=seed()*255;a[k+3]=255
  }
  let t=new T.DataTexture(a,512,512)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}
// One cylindrical cloud deck, with opaque sunlit edges over translucent,
// cooler interiors. Its two apparent distances have different rates of drift.
function cumulus(){
  const el=document.createElement('canvas')
  el.width=2048;el.height=256
  const c=el.getContext('2d'),rng=random(731),puffs=[]
  function lobe(x,y,r){
    puffs.push([x,y,r])
    for(let j=0;j<7;j++){
      const a=(rng()-.5)*4.48,u=r*(.66+.331*rng())
      const X=x+u*sin(a),Y=y-u*cos(a),R=r*(.18+.291*rng())
      puffs.push([X,Y,R])
      for(let k=0;k<3;k++){
        const b=a+(rng()-.5)*2.41
        puffs.push([X+R*.844*sin(b),Y-R*.846*cos(b),R*(.131+.324*rng())])
      }
    }
  }
  for(const [center,w,h] of [[169,141,105],[374,90,31],[541,114,74],[783,172,127],[1018,62,19],[1227,93,47],[1448,117,92],[1693,139,133],[1870,78,52]]){
    for(let i=0;i<13;i++){
      const t=i/6-1,base=1-t*t
      const r=h*(.155+.18*rng())*(.64+.72*base)
      lobe(center+t*w*.738,211-base*h*(.184+.47*rng()),r)
    }
  }
  // Low lobes sit in front, with patchy skylight along the crest.
  puffs.sort((a,b)=>a[1]-b[1])
  for(const [x,y,r] of puffs){
    const f=smooth(64,221,y)
    const g=c.createLinearGradient(x-r*.41,y-r*.93,x+r*.26,y+r*.91)
    g.addColorStop(0,'rgba(255,254,242,'+(.91-.38*f)+')')
    g.addColorStop(.34,'rgba('+(251-43*f)+','+(251-21*f)+',255,'+(.89-.31*f)+')')
    g.addColorStop(.82,'rgba('+(221-67*f)+','+(234-47*f)+',244,.66)')
    g.addColorStop(1,'rgba(143,182,219,.45)')
    c.fillStyle=g;c.beginPath();c.ellipse(x,y,r,r*.91,0,0,2*PI);c.fill()
  }
  const map=new T.CanvasTexture(el)
  map.wrapS=T.RepeatWrapping
  return map
}
function sky(scene,tex,clock){
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
    uniforms:{tex:{value:tex},time:clock,cloudDeck:{value:cumulus()}},
    vertexShader:`varying vec3 ray;
    void main(){ray=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`
    varying vec3 ray; uniform sampler2D tex; uniform float time;
    uniform sampler2D cloudDeck;
    vec3 cumulus(vec3 sky,vec2 uv,float weight,float light,float mottling){
      vec4 layer=texture2D(cloudDeck,uv);
      float cover=layer.a*weight*smoothstep(.014,.167,uv.y)*(1.-smoothstep(.852,.986,uv.y));
      vec3 face=layer.rgb+vec3(.049,.057,.066)*(mottling-.48);
      face+=vec3(.124,.084,.017)*(1.-layer.a+.52*light);
      return mix(sky,face,cover);
    }
    void main(){
      vec3 d=normalize(ray);
      float altitude=max(d.y,0.);
      vec3 col=mix(vec3(.91,.938,.998),vec3(.08,.48,.88),smoothstep(-.045,.32,altitude));
      col=mix(col,vec3(.035,.19,.55),smoothstep(.22,.84,altitude));
      vec3 sun=normalize(vec3(-.64,.62,-.44));
      float shine=max(dot(sun,d),0.);
      col+=vec3(.76,.52,.21)*pow(shine,7.)+vec3(1.,.9,.7)*pow(shine,65.);
      col+=vec3(2.)*smoothstep(.9991,.9996,shine);
      // A moon, with its night side tinted by the atmosphere.
      vec3 moon=normalize(vec3(.173,.292,-1.));
      vec3 dif=(d-moon)/.105;
      float l=length(dif);
      float lit=clamp(dot(normalize(dif+sqrt(max(0.,1.-l*l))*(-moon)),sun+moon*.18),0.,1.);
      float textureMoon=texture2D(tex,dif.xy*.1).r;
      col=mix(col,vec3(.93,1.,.98),(.12+lit*.76+pow(min(l,1.),9.)*.35)*(.82+textureMoon*.28)*(1.-smoothstep(.989,1.,l)));
      col+=vec3(.07,.105,.09)*exp(-l*l*.55);
      // High ice streaks above two banks of lower, solid-edged cumulus.
      vec2 p=d.xz/(.112+altitude);
      float mist=texture2D(tex,p*vec2(.022,.113)-time*.000037).r;
      float streak=texture2D(tex,p*vec2(.04,.311)+mist*.057).r;
      col=mix(col,vec3(.99,.982,1.),smoothstep(.486,.77,mist*.74+streak*.26)*.287);
      float a=atan(d.x,-d.z)*.15915494+.5;
      vec2 q=vec2(a,altitude);
      vec2 ragged=vec2(texture2D(tex,q*vec2(5.,.741)).r,texture2D(tex,q*vec2(15.,2.)).r)-.5;
      vec2 edge=vec2((ragged.x+ragged.y*.43)*.006,ragged.y*.031+ragged.x*.042);
      col=cumulus(col,vec2(a*2.+.318-.00029*time,altitude*2.48-.017)+edge,.596,shine,mist);
      col=cumulus(col,vec2(a-.000219*time,altitude*1.411+.021)+edge,.966,shine,streak);
      col=mix(vec3(.77,.88,.965),col,smoothstep(-.04,.112,d.y));
      gl_FragColor=sRGBTransferEOTF(vec4(max(col,0.),1.));
      #include <colorspace_fragment>
    }`})
  const obj=new T.Mesh(new T.SphereGeometry(10,36,24),m)
  obj.name='Sky';obj.frustumCulled=false;obj.renderOrder=100;scene.add(obj)
}
// Rock, scree and snow for every range. Fine crags bend the normal, so the
// shared light finds buttresses and gullies that the mesh is too coarse to hold.
function mountainSurface(tex){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
    s.uniforms.strata={value:tex}
    s.vertexShader='attribute vec2 range;varying vec4 ridge;varying vec2 tier;varying vec3 face;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      face=normal;tier=range;
      ridge=vec4(position,abs(normal.y));`)
    s.fragmentShader='varying vec4 ridge;varying vec2 tier;varying vec3 face;uniform sampler2D strata;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=ridge.xz+ridge.y*vec2(.23,-.67);
      // Look along each face, so gullies run down the slope on every side.
      float along=dot(ridge.xz,normalize(vec2(-face.z,face.x)+vec2(.0001)));
      float wash=texture2D(strata,q*.0028).r;
      vec2 gully=vec2(along*.0105+.03*wash,ridge.y*.0031);
      float crag=texture2D(strata,gully).r,cragB=texture2D(strata,gully*2.7+.31).r;
      float cragX=texture2D(strata,gully+vec2(.0065,0.)).r,cragY=texture2D(strata,gully*2.7+.31+vec2(.008,.004)).r;
      float scree=texture2D(strata,q*.038).r;
      vec2 chisel=vec2((crag-cragX)*2.4+(cragB-cragY)*1.5,cragB-.5);
      float slope=smoothstep(.2,.8,ridge.w+.5*(crag-.5));
      vec3 cliff=mix(vec3(.075,.105,.16),vec3(.27,.31,.37),wash*.6+crag*.4);
      diffuseColor.rgb=mix(cliff,diffuseColor.rgb,.22+.72*slope);
      // tier.y is the height above the neighbouring ground: gullies are dark.
      diffuseColor.rgb*=(.5+.72*tier.y)*(.72+.34*crag+.26*scree);
      float snowline=ridge.y+31.*slope+46.*(wash-.5)+42.*(crag-.5)+22.*(scree-.5)+24.*(tier.y-.5);
      float snow=smoothstep(tier.x,tier.x*1.24,snowline);
      snow*=smoothstep(.27,.5,ridge.w+.55*(cragB-.5)+.2*(tier.y-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.5,.63,.84),vec3(.95,.955,.97),smoothstep(.3,.75,tier.y+.5*(crag-.5))),snow);
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 across=normalize(vec3(-face.z,0.,face.x)+vec3(.0001,0.,0.));
      normal=normalize(normal+(viewMatrix*vec4(across*chisel.x+vec3(0.,chisel.y*.5,0.),0.)).xyz*1.15);`)
    .replace('#include <opaque_fragment>',`
      // Valley air gathers at the foot of a range and thins toward the summits.
      #ifdef USE_FOG
      float away=length(vViewPosition);
      float foothills=(1.-smoothstep(-6.,92.,ridge.y))*smoothstep(110.,430.,away);
      float drift=texture2D(strata,vec2(along*.0011,ridge.y*.004)).r;
      outgoingLight=mix(outgoingLight,fogColor,clamp(.2+.8*drift,0.,1.)*.52*foothills);
      #endif
      #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=>'alpine-relief'
  return mat
}
const crest=v=>1-abs(2*v-1)
// Spurs run down from a crest. Sharp ridges sit over broad valleys, and every
// finer octave grows only from the one above it.
export function spurs(x,z){
  const A=crest(noise(x,z+3)),B=crest(noise(x*2.1+7,z*2.1)),C=crest(noise(x*4.4,z*4.4+11)),D=crest(noise(x*9.3+5,z*9.3))
  return A*.46+A*B*.3+B*C*.15+C*D*.12
}
// All ranges share one mesh per wedge of the horizon, so whatever stands
// behind the traveller is never drawn. Each range gives its foot and summit
// pigments, the height of its snow line and shape(u,v,t): distance, height, spur.
export function massif(scene,tex,ranges){
  const wedges=6,n=(phone?42:84)*wedges,m=phone?13:22,across=n/wedges
  const material=mountainSurface(tex)
  const parts=Array.from({length:wedges},()=>({pos:[],cols:[],range:[],index:[]}))
  const c=new T.Color()
  for(const {foot,summit,snow=1e4,shape} of ranges){
    const low=new T.Color(foot),high=new T.Color(summit)
    parts.forEach(({pos,cols,range,index},w)=>{
      for(let j=0;j<=m;j++)for(let i=0;i<=across;i++){
        const a=(w*across+i)/n*2*PI,u=sin(a),v=-cos(a),t=j/m,[d,y,spur]=shape(u,v,t),k=pos.length/3
        c.copy(low).lerp(high,t*.7+spur*.4)
        pos.push(u*d,y,v*d);cols.push(c.r,c.g,c.b);range.push(snow,Math.min(1,spur*1.35))
        if(i&&j)index.push(k-across-2,k-across-1,k,k-across-2,k,k-1)
      }
    })
  }
  // Average the normals over the joints between wedges.
  const joints=new Map(),key=(p,i)=>Math.round(p[i*3]*20)+'_'+Math.round(p[i*3+1]*20)+'_'+Math.round(p[i*3+2]*20)
  const built=parts.map(({pos,cols,range,index})=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
    g.setAttribute('range',new T.Float32BufferAttribute(range,2))
    g.setIndex(index);g.computeVertexNormals()
    const q=g.attributes.normal
    for(let i=0;i<q.count;i++)if(i%(across+1)===0||i%(across+1)===across){
      const id=key(pos,i),v=joints.get(id)??new T.Vector3()
      joints.set(id,v.add(new T.Vector3().fromBufferAttribute(q,i)))
    }
    return [g,pos]
  })
  for(const [g,pos] of built){
    const q=g.attributes.normal
    for(let i=0;i<q.count;i++)if(i%(across+1)===0||i%(across+1)===across){
      const v=joints.get(key(pos,i));const l=v.length()||1
      q.setXYZ(i,v.x/l,v.y/l,v.z/l)
    }
    const land=new T.Mesh(g,material)
    land.name='Mountains • ranges'
    scene.add(land)
  }
}
function mountains(scene,tex){
  massif(scene,tex,[490,341,217].map((R,layer)=>({
    foot:[0x5f88a4,0x4f7a88,0x3b6a5f][layer],summit:[0x8c9fbb,0x6b8a92,0x6a8c68][layer],snow:[108,86,1e4][layer],
    shape(u,v,t){
      const offset=layer*71
      const h=noise(u*5+offset,v*5)*.6+noise(u*21+offset,v*21)*.29+noise(u*68+offset,v*68)*.11
      const nearCity=(1-smooth(.04,.47,abs(u+.18)))*(v<0?1:0)
      const H=[.366,.245,.138][layer]*(.3+h*1.08)*(1-(layer===2?.66:.53)*nearCity)
      const r=R*(.57+t*.72+.085*noise(u*21+t*2,v*21+offset))+(layer===2?116*(1-smooth(-.15,.15,v)):0)
      const spur=spurs(u*r/R*4.1+offset,v*r/R*4.1),lift=smooth(0,.8,t)*(1-.3*smooth(.8,1,t))
      return [r,(region===1?.58:1)*R*H*lift*(.5+.6*spur)-17+R*.03*spur*smooth(0,.2,t),spur]
    }
  })))
}
// A single sheet of fir, hemlock, cedar and broad-leaved crowns for the
// far bank. Fine twigs merge to a soft, stable silhouette at smaller mips.
export function timberline(){
  const el=document.createElement('canvas')
  el.width=1024;el.height=256
  const c=el.getContext('2d'),rng=random(16271)
  function wash(v){
    const f=Math.min(255,Math.round(v))
    c.fillStyle='rgb('+f+','+f+','+f+')'
  }
  for(let kind=0;kind<8;kind++){
    c.save();c.translate(64+128*kind,0)
    c.beginPath();c.rect(-61,3,122,250);c.clip()
    const lean=(rng()-.5)*11
    function trunk(y){return lean*(1-y/256)+sin(y*.043+kind)*1.94}
    wash(91);c.beginPath()
    for(const side of [-1,1])for(let j=0;j<=16;j++){
      const y=side<0?8+j*15.5:256-j*15.5
      c.lineTo(trunk(y)+side*(.51+y*.013),y)
    }
    c.fill()
    if(kind<6){
      const width=[.77,.84,.91,.86,.98,1][kind]
      const fall=[.45,.184,.26,.083,-.072,.06][kind]
      const levels=[29,28,25,23,19,18][kind]
      for(let j=levels;j>=0;j--){
        const f=j/levels
        for(const side of [-1,1]){
          const y=11+f*(kind>3?183:213)+rng()*6
          const x=trunk(y)
          const span=(5+width*55*pow(f,kind>3?.53:.81))*(.65+rng()*.45)
          const drop=span*(fall+.206*(rng()-.5))+3.2
          const b=151+36*rng()-f*32-side*18
          wash(b-33)
          c.beginPath();c.moveTo(x,y-7)
          c.quadraticCurveTo(x+span*.56*side,y+drop*.66+6,x+span*side,y+drop)
          c.quadraticCurveTo(x+span*.47*side,y+drop*.68+15,x,y+12)
          c.fill()
          for(let k=0;k<=10;k++){
            const t=k*.1,L=(1-t*.42)*(7+13*rng())
            const u=x+side*t*span,Y=y+drop*t+4.6*sin(PI*t)+rng()*5
            wash(b+48*rng()+26*t)
            c.beginPath();c.moveTo(u-side*6,Y+6)
            c.lineTo(u+side*(3+6*t),Y-L)
            c.lineTo(u+side*2,Y-2)
            c.lineTo(u+side*11,Y-4-rng()*5)
            c.lineTo(u+side*6,Y+6)
            c.fill()
          }
        }
      }
    }else{
      // Irregular sunlit lobes bring broad crowns into the lower glades.
      for(let j=0;j<29;j++){
        const a=j*2.4,d=Math.sqrt(rng()),f=kind===6?.88:1
        const y=125+71*sin(a)*d,x=39*cos(a)*d*f
        wash(117)
        c.beginPath();c.moveTo(trunk(y+33)-4,y+54);c.lineTo(x,y)
        c.lineTo(trunk(y+33)+5,y+49);c.fill()
        for(let k=0;k<17;k++){
          const b=k*2.4,t=Math.sqrt(rng()),r=4+rng()*9
          wash(149+rng()*67-.39*x-37*sin(b))
          c.beginPath();c.ellipse(x+13*t*cos(b),y+t*29*sin(b),r,r*1.55,0,0,2*PI);c.fill()
        }
      }
    }
    c.restore()
  }
  const map=new T.CanvasTexture(el)
  map.premultiplyAlpha=true
  const pos=[],rgb=[],uv=[],side=[],norm=[],idx=[]
  const rand=random(2473),color=new T.Color()
  const spruce=new T.Color(0x24555b),fir=new T.Color(0x478565)
  const larch=new T.Color(0x97ae60),mist=new T.Color(0x6593ae)
  function pine(x,y,z,h,wet,leaf=false){
    const kind=leaf?6+(rand()>.5?1:0):Math.floor(rand()*6)
    const w=h*(leaf?.948:.304+.037*kind)*(.881+.35*rand())
    const light=rand(),lean=w*(rand()-.5)*.193
    color.copy(spruce).lerp(fir,.14+.666*wet+.325*rand())
    if(leaf)color.lerp(larch,.19+.586*rand())
    color.lerp(mist,.057+.088*rand()+.075*(1-wet))
    const k=pos.length/3
    for(let i=0;i<4;i++){
      const t=i>>1,d=i%2
      pos.push(x,y+h*t,z)
      side.push(w*(d-.5)+t*lean)
      norm.push(d?.135:-.143,.92,.263)
      uv.push((kind+.018+.964*d)/8,.007+.986*t)
      const b=(.419+.951*t)*(.82+.49*light)*(d?.89:1.16)
      rgb.push(color.r*b,color.g*b,color.b*b)
    }
    idx.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  function finish(scene,name='Forest on the far shore'){
    const g=new T.BufferGeometry()
    for(const [key,array,n] of [['position',pos,3],['normal',norm,3],['color',rgb,3],['uv',uv,2],['flank',side,1]])g.setAttribute(key,new T.Float32BufferAttribute(array,n))
    g.setIndex(idx)
    const mat=new T.MeshLambertMaterial({map,alphaTest:.246,vertexColors:true,side:T.DoubleSide})
    mat.onBeforeCompile=s=>{
      s.vertexShader='attribute float flank;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed+=flank*vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);`)
      s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        diffuseColor.rgb/=max(.33,diffuseColor.a);
      `).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
    }
    const obj=new T.Mesh(g,mat)
    obj.name=name
    scene.add(obj)
  }
  return {pine,finish}
}
function cliffMaterial(tex,floating){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=s=>{
    s.uniforms.shale={value:tex}
    s.vertexShader='varying vec4 bank;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      bank=vec4(position,abs(normal.y));`)
    s.fragmentShader='uniform sampler2D shale;varying vec4 bank;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 shore=bank.xz+.331*bank.y;
      float spread=texture2D(shale,shore*.0031).r;
      float veins=texture2D(shale,vec2(shore.x+shore.y,bank.y*1.21)*.026).r;
      float rough=texture2D(shale,shore*.064).r;
      float meadow=smoothstep(.61,.879,bank.w+.44*(rough-.5));
      vec3 granite=mix(vec3(.048,.079,.141),vec3(.26,.27,.29),spread*.66+veins*.39);
      diffuseColor.rgb=mix(granite,diffuseColor.rgb,${floating?'.39+.61*meadow':'meadow'});
      diffuseColor.rgb*=.481+.455*spread+.36*rough+.281*veins;
      ${floating?'':`
        float shoreBand=1.-smoothstep(.27,1.96,bank.y+2.91*(rough-.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.301,.289,.246)*(.379+veins),shoreBand);
      `}
    `)
  }
  mat.customProgramCacheKey=()=>floating?'basalt':'shore-rock'
  return mat
}
function foreshore(scene,tex,pine){
  const rand=random(907),m=15
  const pos=[],col=[],idx=[]
  function patch(x,z,w,d,h,j){
    const k=pos.length/3,count=76
    // The same moisture field sets the understory color and the probability
    // of a stand taking root. Open ridges alternate with dense, dark ravines.
    function damp(x,z){return .68*noise(x*.033,z*.035)+.32*noise(x*.169,z*.139)}
    function point(i,t){
      const a=i/count*PI*2,u=t*cos(a),v=t*sin(a)
      let r=.74+.38*noise(u*4+j,v*4)+.09*noise(u*17+j,v*17)
      return [x+w*r*u,h*(1-t*t)*(.604+.544*noise(u*3,v*3+j)+.084*noise(u*11,v*11))-1,z+d*r*v]
    }
    for(let j=0;j<=m;j++)for(let i=0;i<count;i++){
      const p=point(i,j/m),c=new T.Color(0x648e61).lerp(new T.Color(0x153d4e),smooth(.29,.73,damp(p[0],p[2])))
      pos.push(...p);col.push(c.r,c.g,c.b)
      let a=k+j*count+i,b=k+j*count+(i+1)%count
      if(j)idx.push(a-count,b-count,b,a-count,b,a)
    }
    // Sample the exact triangulated surface, including the wrap across north.
    // Continuous noise alone can leave a trunk floating off a steep lip.
    function onBank(u,v){
      const a=(1+Math.atan2(v,u)/(2*PI))%1*count,t=Math.min(m-.0001,Math.hypot(u,v)*m)
      const i=floor(a),j=floor(t),f=a-i,g=t-j
      const A=(k+j*count+i)*3,B=(k+j*count+(i+1)%count)*3,C=A+count*3,D=B+count*3
      const weights=f>g?[A,B,D,1-f,f-g,g]:[A,C,D,1-g,g-f,f]
      function coord(l){
        return pos[weights[0]+l]*weights[3]+pos[weights[1]+l]*weights[4]+pos[weights[2]+l]*weights[5]
      }
      return [coord(0),coord(1),coord(2)]
    }
    const countClusters=Math.min(341,Math.ceil(w*d/21))
    for(let cluster=0;cluster<countClusters;cluster++){
      const theta=2*PI*rand(),radius=Math.sqrt(rand())*.94
      const cx=cos(theta)*radius,cz=sin(theta)*radius
      const center=point(theta/(2*PI)*count,radius)
      const wet=damp(center[0],center[2])
      if(wet<.321&&rand()<.8)continue
      const open=rand(),broad=open<.192
      const trees=2+Math.floor(8*smooth(.2,.72,wet)+rand()*2.5)
      for(let tree=0;tree<trees;tree++){
        const az=tree*2.4+cluster,dist=Math.sqrt(tree/trees)*(6+8*rand())
        const u=cx+cos(az)*dist/w,v=cz+sin(az)*dist/d
        const [a,b,c]=onBank(u,v)
        if(b<.93)continue
        const leaf=broad||rand()<.095
        const h=(5.34+rand()*5.69)*(1-.55*tree/trees)*(.75+.62*wet)*(leaf?.736:1)
        pine(a,b-Math.min(.586,h*.126),c,h,wet,leaf)
      }
    }
  }
  patch(-193,-147,83,93,33,9);patch(197,-135,82,64,32,77)
  patch(20,-296,155,44,33,5);patch(-221,69,60,81,18,41);patch(212,32,57,95,23,19)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals()
  const bank=new T.Mesh(g,cliffMaterial(tex,false))
  bank.name='Far shore • wooded banks';scene.add(bank)
}
function skyIsles(scene,tex,pine){
  const rand=random(717)
  const pos=[],col=[],idx=[]
  const stone=new T.Color(0x334465),blue=new T.Color(0x6585a1),top=new T.Color(0x97b963)
  // Hanging rock: fluted, with worn ledges, under an overhanging lip of turf.
  function spire(x,y,z,r,h,lean,n=phone?7:8,m=phone?4:5){
    const k=pos.length/3,turn=rand()*7
    for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
      const t=j/m,a=i/n*2*PI,u=cos(a),v=sin(a)
      const ledge=.94+.12*noise(t*7+turn,u*.8+turn)
      const flute=.7+.46*noise(u*2.3+turn,v*2.3+t*1.3)+.24*noise(u*6.1+turn,v*6.1+t*3.1)
      const rad=r*pow(sin(t*1.79),.8)*flute*ledge*(j===m?.72:1)
      const c=stone.clone().lerp(blue,t*.7+.35*(flute-1))
      if(t>.8)c.lerp(top,j===m?1:.6)
      pos.push(x+rad*u+lean*(1-t),y-h*(1-t)+(j===m?r*.05*noise(u*3+turn,v*3):rand()*r*.05),z+rad*v)
      col.push(c.r,c.g,c.b)
      const b=k+j*n+i,d=k+j*n+(i+1)%n
      if(j)idx.push(b-n,b,d,b-n,d,d-n)
      if(j===m&&i>0&&i<n-1)idx.push(k+m*n,d,b)
    }
  }
  const more=region===1?[[92,46,-117,28],[-134,43,-146,22],[67,105,-158,9],[57,71,-167,8],[-109,20,-40,12],[-178,76,30,34],[93,79,110,19],[23,34,176,27]]:[]
  for(const [x,y,z,r] of [...more,[113,96,-202,17],[85,83,-187,4],[138,112,-222,6],[-157,91,-166,14],[-124,81,-174,4],[172,73,185,16],[-176,110,66,10]]){
    const lean=sin(x+z),depth=1.26+.83*abs(cos(x))
    spire(x,y,z,r,r*depth,.31*r*lean,phone?18:30,phone?9:15)
    for(let j=0;j<42;j++){
      const a=j*2.4,d=Math.sqrt(rand())*.563*r,wet=.491+.38*cos(a*2.16+x)
      pine(x+d*cos(a),y-r*.031,z+d*sin(a),r*(.173+.31*rand())*(.76+.42*wet),wet,rand()<.15)
    }
    for(let j=0;j<9;j++){
      const a=j/9*PI*2+x
      spire(x+r*cos(a)*.57,y-r*.2,z+r*sin(a)*.57,r*(.12+rand()*.13),r*(.62+rand()*.89),r*(rand()-.5)*.3)
    }
    for(let j=0;j<10;j++){
      const a=j/10*PI*2+z
      spire(x+r*cos(a)*.82,y+r*(rand()*.22-.18),z+r*sin(a)*.83,r*(.13+rand()*.32),r*(.37+rand()*1.24),-cos(a)*r*.24)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals()
  const isles=new T.Mesh(g,cliffMaterial(tex,true))
  isles.name='Hanging isles';scene.add(isles)
}
export function horizon(scene,tex,clock,party){
  if(region)skyRealm(scene,tex,clock)
  else sky(scene,tex,clock)
  mountains(scene,tex)
  const trees=timberline()
  if(region!==1)foreshore(scene,tex,trees.pine)
  if(region!==2)skyIsles(scene,tex,trees.pine)
  trees.finish(scene)
  if(region===2)return buildWorldTree(scene,clock)
  if(region===1)return sunDial(scene)
  return buildCitadel(scene,clock,party)
}
