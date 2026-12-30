import * as T from 'three'
import {roads,random} from '../route.js'

const {PI,sin,cos,abs,max,min,exp}=Math, tau=2*PI
const up=new T.Vector3(0,1,0),v=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4()
const cache=new Map()
function shape(k,create){
  if(!cache.has(k))cache.set(k,create())
  return cache.get(k)
}
// Pack the masonry and the lit surfaces separately, sharing the same grid.
export function workshop(){
  const pos=[],norm=[],color=[],idx=[]
  function stamp(c,g,x,y,z,w,h,d,rot){
    const a=g.attributes,p=pos.length/3,tint=shape(c,()=>new T.Color(c))
    if(typeof rot==='number')q.setFromAxisAngle(up,rot)
    else q.copy(rot)
    m.compose(v.set(x,y,z),q,new T.Vector3(w,h,d))
    const normal=new T.Matrix3().getNormalMatrix(m)
    for(let i=0;i<a.position.count;i++){
      v.fromBufferAttribute(a.position,i).applyMatrix4(m)
      pos.push(v.x,v.y,v.z)
      v.fromBufferAttribute(a.normal,i).applyMatrix3(normal).normalize()
      norm.push(v.x,v.y,v.z)
      color.push(tint.r,tint.g,tint.b)
    }
    if(g.index)for(const i of g.index.array)idx.push(p+i)
    else for(let i=0;i<a.position.count;i++)idx.push(p+i)
  }
  function box(c,x,y,z,w,h,d,r=0){stamp(c,shape('box',()=>new T.BoxGeometry()),x,y,z,w,h,d,r)}
  function facet(c,a,b,d,e){
    const start=pos.length/3,base=shape(c,()=>new T.Color(c))
    const n=new T.Vector3().fromArray(b).sub(v.fromArray(a)).cross(v.fromArray(d).sub(new T.Vector3().fromArray(a))).normalize()
    for(const pt of e?[a,b,d,e]:[a,b,d]){
      pos.push(...pt);norm.push(n.x,n.y,n.z);color.push(base.r,base.g,base.b)
    }
    idx.push(start,start+1,start+2)
    if(e)idx.push(start,start+2,start+3)
  }
  function ball(c,x,y,z,w,h=w,d=w){stamp(c,shape('orb',()=>new T.SphereGeometry(1,12,8)),x,y,z,w,h,d,0)}
  function pillar(c,x,y,z,r,h,t=r,n=10,rot=0){
    const ratio=t/r
    stamp(c,shape('column'+ratio+':'+n,()=>new T.CylinderGeometry(ratio,1,1,n)),x,y+h/2,z,r,h,r,rot)
  }
  function rod(c,a,b,r,n=6,t=r){
    const delta=new T.Vector3().fromArray(b).sub(v.fromArray(a))
    const h=delta.length()
    if(h<.00001)return
    pillar(c,(a[0]+b[0])/2,(a[1]+b[1]-h)/2,(a[2]+b[2])/2,r,h,t,n,q.setFromUnitVectors(up,delta.normalize()))
  }
  function finish(parent,name,material){
    const g=new T.BufferGeometry()
    for(const [k,a] of [['position',pos],['normal',norm],['color',color]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
    g.setIndex(idx)
    const mesh=new T.Mesh(g,material)
    mesh.name=name
    mesh.receiveShadow=!material.isMeshBasicMaterial
    parent.add(mesh)
    return mesh
  }
  // A frost-split boulder with settled snow on its crown and lee shoulder.
  function boulder(x,y,z,r,rot,variant,cap=.42){
    const g=shape('boulder'+variant%4,()=>{
      const s=new T.SphereGeometry(1,10,7),p=s.attributes.position,e=variant%4
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i)
        const a=noise3(v.x*1.3+e*7,v.y*1.3+3,v.z*1.3+e),b=noise3(v.x*2.9+3,v.y*2.9,v.z*2.9+e*5)
        v.multiplyScalar(.74+.44*a+.17*b);v.y*=.74
        p.setXYZ(i,v.x,v.y,v.z)
      }
      s.computeVertexNormals();weld(s);return s
    })
    dust(g,x,y,z,r,r,rot,cap,.3)
  }
  function mound(x,y,z,r,h,rot){
    const g=shape('mound',()=>{
      const s=new T.SphereGeometry(1,12,5,0,tau,0,PI/2),p=s.attributes.position
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);const w=1+.4*(noise3(v.x*1.6+5,0,v.z*1.6)-.5)
        p.setXYZ(i,v.x*w,v.y*v.y,v.z*w)
      }
      s.computeVertexNormals();weld(s);return s
    })
    dust(g,x,y,z,r,h,rot,-2,0)
  }
  // Average the normals where a lathe closes on itself.
  function weld(g){
    const p=g.attributes.position,n=g.attributes.normal,sums=new Map()
    const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(t=>Math.round(t*1e4)).join()
    for(let i=0;i<p.count;i++){const s=sums.get(key(i))||[0,0,0];s[0]+=n.getX(i);s[1]+=n.getY(i);s[2]+=n.getZ(i);sums.set(key(i),s)}
    for(let i=0;i<p.count;i++){const s=sums.get(key(i)),l=Math.hypot(...s)||1;n.setXYZ(i,s[0]/l,s[1]/l,s[2]/l)}
  }
  function dust(g,x,y,z,w,h,rot,cap,grey){
    const start=color.length
    stamp(0xffffff,g,x,y,z,w,h,w,rot)
    for(let i=start;i<color.length;i+=3){
      const t=T.MathUtils.smoothstep(norm[i+1]+.18*norm[i]+.16*norm[i+2],cap-.12,cap+.14),d=.17+grey*(.35+.3*norm[i])
      color[i]=d+(.9-d)*t;color[i+1]=d*1.06+(.95-d*1.06)*t;color[i+2]=d*1.3+(1-d*1.3)*t
    }
  }
  return {box,pillar,rod,ball,facet,boulder,mound,finish}
}

import {realm} from './frost-data.js'
const snow=0xf2fbff,glacier=0x61c3ed,glass=0x2577ba,
  blue=0x153878,obsidian=0x142951,brass=0xe6aa65,gold=0xffda89,wood=0x663e35,
  goldLight=0xffb76e,heart=0xfff0c6,skyLight=0xaafaff
const {smoothstep:step}=T.MathUtils
const sides=[-1,1]
function hoop(k,c,fn,r,n=32){
  for(let j=0;j<n;j++)k.rod(c,fn(j*tau/n),fn((j+1)*tau/n),r,5)
}
function orbit(x,y,z,r,a){return [x+r*sin(a),y,z+r*cos(a)]}

function polarSky({tex,clock},gleam){
  const stars=new T.Mesh(new T.SphereGeometry(350,32,16),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,
    uniforms:{noiseMap:{value:tex},t:clock,gleam},
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec3 ray;uniform sampler2D noiseMap;uniform float t,gleam;
    float noiseAt(vec2 p){return texture2D(noiseMap,p).r;}
    vec3 curtain(vec2 p,float seed){
      float x=p.x+seed+t*.027;
      float edge=.297+.099*sin(x*2.+seed)+.051*sin(5.1*x+.19*t)+.022*sin(11.*x);
      float fold=noiseAt(vec2(x*.17,seed+.005*t));
      float y=p.y-edge-seed*.024-(fold-.5)*.097;
      float strands=noiseAt(vec2(.81*x-.044*p.y,.001*t+seed));
      float visible=smoothstep(-.023,.045,y)*exp(-max(y,0.)*(5.8+4.*strands));
      vec3 c=mix(vec3(.014,.86,.66),vec3(.19,.23,.99),smoothstep(.035,.186,y));
      c=mix(c,vec3(.93,.12,.78),smoothstep(.134,.375,y)+.41*smoothstep(.29,.68,sin(x*3.)));
      return c*visible*pow(.18+fold*.81+.62*strands,2.);
    }
    void main(){
      vec3 d=normalize(ray);
      float h=max(0.,d.y),a=atan(d.x,-d.z);
      vec3 c=mix(vec3(.129,.248,.498),vec3(.006,.014,.081),smoothstep(-.013,.45,h));
      c+=vec3(.56,.138,.225)*exp(-11.*abs(h-.078))*max(.09,.84-.33*sin(a*4.));
      vec2 p=d.xy/(1.04+abs(d.z))+.073*d.xz;
      vec2 cell=p*461.;
      vec2 seed=texture2D(noiseMap,(floor(cell)+.5)/512.).gb;
      float point=length(fract(cell)-.5);
      c+=vec3(.79,.89,1.)*smoothstep(.954,.997,seed.x)*(1.-smoothstep(.015,.29,point))*(.82+.18*sin(t+seed.y*33.))*smoothstep(.069,.29,h);
      vec2 u=vec2(a,h);
      float intensity=(.84+.7*gleam)*smoothstep(.044,.17,h)*(1.-smoothstep(.78,1.,h));
      c+=intensity*(curtain(u,0.)+.68*curtain(u,5.1)+.27*curtain(u,9.7));
      vec3 light=normalize(vec3(-.448,.471,-1.));
      float r=length(d-light);
      float moon=1.-smoothstep(.066,.068,r);
      c+=vec3(.26,.42,.56)*exp(-r*7.4)+vec3(.3,.42,.5)*exp(-max(r-.067,0.)*62.);
      vec2 disc=(d.xy/d.z-light.xy/light.z)*7.;
      float maria=noiseAt(disc*.021+.31)*.62+noiseAt(disc*.06+.1)*.38;
      vec3 face=mix(vec3(.5,.56,.68),vec3(1.12,1.12,1.08),smoothstep(.36,.62,maria));
      c=mix(c,face*(1.-.45*r*r/.0045),moon);
      vec2 q=.084*d.xz/(h+.107)+vec2(t*.0018,0.);
      float cloud=noiseAt(q)*.72+.28*noiseAt(q*4.3);
      c=mix(c,vec3(.115,.22,.438),smoothstep(.48,.79,cloud)*.61*(1.-smoothstep(.14,.37,h)));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }))
  stars.frustumCulled=false
  return stars
}

// Value noise in space. Rock, ice and snow all sample it by position, so
// neighbouring pieces agree along every seam.
const cell=(x,y,z)=>{
  let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177)
  h=Math.imul(h^h>>>13,1274126177)
  return ((h^h>>>16)>>>0)/4294967296
}
const fade=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t
export function noise3(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=fade(x-i),w=fade(y-j),s=fade(z-k)
  const row=(b,c)=>lerp(cell(i,b,c),cell(i+1,b,c),u)
  return lerp(lerp(row(j,k),row(j+1,k),w),lerp(row(j,k+1),row(j+1,k+1),w),s)
}
// Rounded swells divided by sharp creases, as frost and meltwater leave them.
const billow=(x,y,z)=>abs(2*noise3(x,y,z)-1)

// Patch a Lambert material. The shared sunlight wraps whatever is set here.
export function dress(mat,name,{uniforms={},attributes='',varying='',vertex='',head='',color='',normal=''}){
  mat.customProgramCacheKey=()=>'fjord-'+name
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms)
    s.vertexShader=attributes+varying+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vertex)
    s.fragmentShader=varying+'\n'+s.fragmentShader
      .replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+nudge+head)
      .replace('#include <color_fragment>','#include <color_fragment>\n'+color)
      .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n'+normal)
  }
  return mat
}
const nudge=`
  vec3 nudge(vec3 n,float h){
    vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),c=cross(b,n),d=cross(n,a);
    float e=dot(a,c);
    return normalize(abs(e)*n-sign(e)*(dFdx(h)*c+dFdy(h)*d)+n*1e-7);
  }`
// Tilted strata, upright joints and grit. Snow settles where the slope lets
// it, packs into the lee and leaves the windward ribs bare.
const stoneGLSL=`
  uniform sampler2D stoneTex;
  vec3 stone(vec3 p,vec3 n,float cavity,out float relief){
    // Turn and bend the lattice of the noise so no course looks laid by hand.
    float side=smoothstep(.3,.7,abs(n.x)/(abs(n.x)+abs(n.z)+.001)),bend=.5+.25*(sin(p.x*.071+p.z*.053)+sin(p.y*.093-p.x*.047+p.z*.061));
    float lay=p.y+.34*p.x+.27*p.z+6.*bend;
    vec2 a=vec2(p.x-.3*p.y+9.*bend,lay),b=vec2(p.z+.26*p.y+9.*bend,lay);
    float band=mix(texture2D(stoneTex,a*vec2(.0021,.0163)).r,texture2D(stoneTex,b*vec2(.0021,.0163)).r,side);
    float joint=mix(texture2D(stoneTex,a*vec2(.0231,.0043)).r,texture2D(stoneTex,b*vec2(.0231,.0043)).r,side);
    float grit=mix(texture2D(stoneTex,a*.061).r,texture2D(stoneTex,b*.061).r,side);
    float close=1.-smoothstep(45.,190.,distance(p,cameraPosition));
    float crack=(1.-smoothstep(.0,.06,abs(joint-.47)))*smoothstep(.5,.66,bend+.25*(grit-.5))*close;
    vec3 c=mix(vec3(.08,.08,.108),vec3(.34,.342,.4),smoothstep(.24,.76,band*.6+grit*.4));
    c=mix(c,vec3(.41,.325,.315),smoothstep(.55,.72,band)*.6);
    c*=(1.-.5*crack)*(.74+.5*grit)*mix(.36,1.18,cavity);
    relief=(band*.95+grit*.5-crack*.3)*(.25+.75*close);
    return c;
  }
  float settled(vec3 p,vec3 n,float cavity,float grit){
    float broad=texture2D(stoneTex,p.xz*.0074+p.y*.0031).r;
    float lee=dot(n.xz,vec2(.42,.6));
    return smoothstep(.5,.66,n.y+.16*lee+(broad-.5)*.5+(grit-.5)*.3-(cavity-.5)*.12);
  }`
// The aurora is a real light here: a slow green and violet wash on the snow.
const auroraGLSL=`
  uniform float skyTime;
  vec3 aurora(vec3 p,vec3 n){
    float a=texture2D(stoneTex,vec2(p.x*.0011+skyTime*.0021,p.z*.0009)).r,b=sin(p.x*.017+p.z*.011+skyTime*.13)*.5+.5;
    return mix(vec3(.006,.105,.075),vec3(.075,.028,.125),b)*smoothstep(.32,.68,a)*(.35+.65*max(n.y,0.));
  }`

// Tileable distance to the borders of two generations of ice plates.
function plates(mobile){
  const n=mobile?256:512,data=new Uint8Array(n*n*4)
  for(const [channel,cells,salt] of [[0,6,3],[1,17,11]]){
    const px=[],py=[]
    for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){px.push(i+.21+.58*cell(i,j,salt));py.push(j+.21+.58*cell(i,j,salt+1))}
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const wob=.17*sin(x*tau/n*5+3*sin(y*tau/n*3)),wab=.17*sin(y*tau/n*4+2*sin(x*tau/n*6))
      const u=x/n*cells+wob,w=y/n*cells+wab,a=Math.floor(u),b=Math.floor(w)
      let first=9,second=9,fx=0,fy=0,sx=0,sy=0
      for(let j=b-1;j<=b+1;j++)for(let i=a-1;i<=a+1;i++){
        const I=(i%cells+cells)%cells,J=(j%cells+cells)%cells,k=J*cells+I
        const dx=px[k]+i-I-u,dy=py[k]+j-J-w,d=dx*dx+dy*dy
        if(d<first){second=first;sx=fx;sy=fy;first=d;fx=dx;fy=dy}else if(d<second){second=d;sx=dx;sy=dy}
      }
      const len=Math.hypot(sx-fx,sy-fy)||1,edge=((sx+fx)*(sx-fx)+(sy+fy)*(sy-fy))/2/len
      data[(y*n+x)*4+channel]=255*min(1,edge*2.6)
      if(!channel)data[(y*n+x)*4+2]=255*cell(Math.round(fx+u)+41,Math.round(fy+w)+17,5)
    }
  }
  for(let i=3;i<data.length;i+=4)data[i]=255
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true;map.anisotropy=mobile?4:8;map.needsUpdate=true
  return map
}

// Black ice. The far shore is drawn once through a mirrored eye. Plates,
// buried fractures, wind-packed snow and a pale foot along every shore sit
// over that reflection at their own depths.
function inlet(world,distant,shore,bell){
  const {scene,ground,renderer,tex,clock,mobile}=world
  const size=mobile?448:768
  const target=new T.WebGLRenderTarget(size,size,{depthBuffer:true})
  const opposite=new T.Scene()
  opposite.fog=scene.fog
  opposite.add(distant.clone(),world.sun.clone(),new T.HemisphereLight(...realm.hemi))
  const eye=new T.PerspectiveCamera(),project=new T.Matrix4(),saved=new T.Matrix4()
  const span=480,cells=mobile?240:384,data=new Uint8Array(cells*cells*2)
  for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
    const x=((i+.5)/cells-.5)*span,z=((j+.5)/cells-.5)*span,k=2*(j*cells+i)
    data[k]=255*step(-ground(x,z),-1,3)
    data[k+1]=255*T.MathUtils.clamp(1-shore(x,z)/16,0,1)
  }
  const depth=new T.DataTexture(data,cells,cells,T.RGFormat)
  depth.minFilter=depth.magFilter=T.LinearFilter;depth.needsUpdate=true
  const mat=new T.ShaderMaterial({
    uniforms:{tex:{value:tex},sky:{value:target.texture},t:clock,probe:{value:project},shelf:{value:depth},plates:{value:plates(mobile)},bell,haze:{value:scene.fog.color}},
    vertexShader:`varying vec3 p;varying vec4 mirror;uniform mat4 probe;
      void main(){
        p=position;
        mirror=probe*vec4(p,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 p;varying vec4 mirror;uniform sampler2D tex,sky,shelf,plates;uniform float t,bell;uniform vec3 haze;
    void main(){
      vec3 v=cameraPosition-p;float far=length(v);v/=far;
      vec2 q=p.xz,s=texture2D(shelf,q/480.+.5).rg;
      float depth=s.r,rim=s.g;
      if(max(abs(q.x),abs(q.y))>238.){depth=1.;rim=0.;}
      vec2 wind=mat2(.93,.36,-.36,.93)*q;
      float broad=texture2D(tex,q*.0016+.3).r,streak=texture2D(tex,wind*vec2(.0031,.0137)).r,fine=texture2D(tex,wind*vec2(.021,.083)).r,grain=texture2D(tex,q*.31).r;
      // Buried layers slide against the surface as the eye moves.
      vec2 sink=v.xz/max(v.y,.16);
      vec4 a=texture2D(plates,q*.0121),b=texture2D(plates,(q-sink*.55)*.0121),c=texture2D(plates,mat2(.8,.6,-.6,.8)*q*.0173+.37);
      float px=max(length(fwidth(q)),.001),near=1.-smoothstep(60.,230.,far);
      float open=smoothstep(.36,.62,broad);
      float crack=(1.-smoothstep(.012,.052+px*.03,a.r))*(.45+.55*open);
      float vein=(1.-smoothstep(.03,.12+px*.05,c.g))*smoothstep(.5,.68,texture2D(tex,q*.0052).r)*near;
      float under=(1.-smoothstep(.0,.2,b.r))*(.25+.75*fine);
      float fan=(1.-smoothstep(.0,.13,a.r))*smoothstep(.42,.7,texture2D(tex,q*.05).r);
      // Reflections bend a little from plate to plate.
      vec2 warp=vec2(streak-.5,(broad-.5)*.6+(fine-.5)*.55)*.011+(a.b-.5)*vec2(.006,.004);
      vec2 uv=clamp(.5+.5*mirror.xy/mirror.w+warp*smoothstep(3.,70.,far)+warp*.3,.002,.998);
      vec2 blur=vec2(.0009,.0034)*(1.+3.*fine);
      vec3 glimpse=.4*texture2D(sky,uv).rgb+.3*texture2D(sky,uv+blur).rgb+.3*texture2D(sky,uv-blur).rgb;
      float graze=1.-max(v.y,0.);
      vec3 deep=mix(vec3(.02,.17,.2),vec3(.004,.017,.031),smoothstep(.2,.95,depth));
      deep+=vec3(.012,.085,.1)*under*(.4+.6*max(v.y,0.))+vec3(.03,.1,.12)*pow(rim,2.);
      vec3 ice=mix(deep,glimpse,clamp(.3+.62*graze*graze*graze,.0,.9)*(1.-.35*fan));
      ice+=(vec3(.17,.3,.35)+.35*glimpse)*(crack*.75+vein*.33+fan*.16);
      // Snow lies in long tongues behind every crack and against every shore.
      float bank=max(1.-smoothstep(.16,.8,depth+(fine-.5)*.42+(streak-.5)*.34),smoothstep(.36,.83,rim+(fine-.5)*.36+(streak-.5)*.5));
      float drift=smoothstep(.6,.73,streak*.67+broad*.33+.1*(fine-.5)+.07*(1.-smoothstep(0.,.3,a.r)));
      float cover=max(bank,drift*.86*(.6+.4*grain));
      float crest=texture2D(tex,(wind+vec2(.55,.2))*vec2(.021,.083)).r-fine;
      vec3 powder=vec3(.33,.47,.72)*(.78+.34*fine+.16*grain)+vec3(.17,.23,.32)*clamp(crest*2.2,-.4,1.);
      ice=mix(ice,powder,cover);
      // Loose powder runs low across the open ice.
      float gust=texture2D(tex,wind*vec2(.0042,.019)+vec2(-t*.0125,t*.0016)).r*texture2D(tex,wind*vec2(.0013,.0024)+vec2(-t*.004,0.)).r;
      ice+=vec3(.2,.27,.35)*smoothstep(.33,.52,gust)*(.12+.3*graze)*(1.-bank);
      // A struck bell sends one ring of light through the fractures.
      float ring=length(q-vec2(-95.,21.))-bell*34.;
      float wave=exp(-ring*ring*.012)*exp(-bell*.23)*step(0.,bell);
      ice+=vec3(.12,.95,1.1)*wave*(crack*1.6+under*.55+vein*.7+.035)*(1.-.7*cover);
      float mist=1.-exp(-pow(far*.0021,2.));
      gl_FragColor=vec4(mix(ice,haze*.8,mist),1.);
      #include <colorspace_fragment>
    }`
  })
  mat.addEventListener('dispose',()=>target.dispose())
  const ocean=new T.Mesh(new T.PlaneGeometry(2100,2100).rotateX(-PI/2),mat)
  ocean.name='The singing ice'
  scene.add(ocean)
  // The far shore has fewer lights than the land, so it needs programs of its own.
  world.alsoAsk=()=>{renderer.setRenderTarget(target);renderer.compile(opposite,eye);renderer.setRenderTarget(null)}
  let timestamp=-20,lastFov
  return (t,camera)=>{
    if(!renderer)return
    camera.updateMatrixWorld()
    if(saved.equals(camera.matrixWorld)&&lastFov===camera.projectionMatrix.elements[0]&&t-timestamp<.17)return
    timestamp=t;lastFov=camera.projectionMatrix.elements[0];saved.copy(camera.matrixWorld)
    eye.projectionMatrix.copy(camera.projectionMatrix)
    eye.projectionMatrix.elements[0]*=.92
    eye.projectionMatrix.elements[5]*=.92
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
    eye.position.copy(camera.position);eye.position.y*=-1
    camera.getWorldDirection(v);v.y*=-1
    eye.up.set(0,1,0).applyQuaternion(camera.quaternion);eye.up.y*=-1
    eye.lookAt(v.add(eye.position));eye.updateMatrixWorld()
    project.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
    const previous=renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    renderer.render(opposite,eye)
    renderer.setRenderTarget(previous)
  }
}

// The fjord wall in polar form around its own centre: bearing in degrees
// from north, distance to the foot, height of the brink and, behind it, the
// height of the range. The gap behind the palace stays open to the aurora.
const centre=[0,-12]
const walls=[[0,212,15,34],[12,200,17,46],[21,166,22,84],[30,156,43,128],[44.5,149,99,150],[58,150,66,176],[75.3,154,57,168],[92,152,49,190],[116,162,57,205],[139,208,40,190],
  [180,176,27,170],[-139,208,38,195],[-116,158,54,200],[-101,139,57,172],[-87,153,79,160],[-71,133,57,146],[-51.4,130,78,118],[-37,139,50,104],[-24,166,24,82],[-13,200,17,50]]
  .sort((a,b)=>a[0]-b[0])
const cataracts=[[-51.4,37,75,5],[44.5,43,96,7],[75.3,25,53,3],[-86,24,77,11],[-101.5,17,51,2]]
  .map(([a,w,h,seed])=>({a:a*PI/180,w,h,seed}))
function wallAt(angle,k){
  let d=angle*180/PI
  d-=360*Math.floor((d+180)/360)
  const n=walls.length
  let i=n-1
  while(i>=0&&walls[i][0]>d)i--
  const at=j=>{const w=walls[(j%n+n)%n];return [w[0]+360*Math.floor(j/n),w[k]]}
  const [a,b,c,e]=[at(i-1),at(i),at(i+1),at(i+2)],t=(d-b[0])/(c[0]-b[0]),t2=t*t,t3=t2*t
  // Monotone tangents keep the bays round without overshooting them.
  const slope=(p,q)=>(q[1]-p[1])/(q[0]-p[0]),s=slope(b,c),limit=v=>v*s<=0?0:abs(v)>2*abs(s)?2*s:v
  const m0=limit((slope(a,b)+s)/2)*(c[0]-b[0]),m1=limit((s+slope(c,e))/2)*(c[0]-b[0])
  return (2*t3-3*t2+1)*b[1]+(t3-2*t2+t)*m0+(3*t2-2*t3)*c[1]+(t3-t2)*m1
}
const swing=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
// Each frozen fall leaves a narrow notch and fans out on the way down.
const fan=t=>1.12-.52*Math.pow(min(1,max(0,t)),.8)
const spill=(angle,y,edge=1.4)=>{
  let best=0
  for(const f of cataracts)best=max(best,1-step(abs(swing(angle,f.a))*wallAt(f.a,1)*2/f.w/fan(y/f.h),.92,edge))
  return best
}
// Growing buffers for one displaced surface. `mark` is cavity, snow and glaze.
export function surface(){
  const pos=[],mark=[],idx=[]
  return {pos,mark,idx,
    point(x,y,z,a=1,b=0,c=0){pos.push(x,y,z);mark.push(a,b,c);return pos.length/3-1},
    grid(at,columns,rows,wrap){
      for(let j=0;j<rows-1;j++)for(let i=0;i<(wrap?columns:columns-1);i++){
        const n=(i+1)%columns,a=at(i,j),b=at(n,j),c=at(n,j+1),d=at(i,j+1)
        idx.push(a,b,c,a,c,d)
      }
    },
    geometry(){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      g.setAttribute('mark',new T.Float32BufferAttribute(mark,3))
      g.setIndex(idx);g.computeVertexNormals()
      return g
    }}
}
// A tapering icicle with a slight waist. Its root is buried in the parent.
function icicle(s,x,y,z,r,h,n=5,sway=0){
  const rows=[[.35,1.15],[-.3*h,.62],[-.68*h,.3]]
  const base=s.pos.length/3
  for(const [dy,w] of rows)for(let i=0;i<n;i++)s.point(x+r*w*sin(i*tau/n)+sway*dy*.03,y+dy,z+r*w*cos(i*tau/n),.75-.2*w,0,1)
  const tip=s.point(x-sway*h*.03,y-h,z,1,0,1)
  for(let j=0;j<2;j++)for(let i=0;i<n;i++){
    const a=base+j*n+i,b=base+j*n+(i+1)%n
    s.idx.push(a,a+n,b,b,a+n,b+n)
  }
  for(let i=0;i<n;i++)s.idx.push(base+2*n+i,tip,base+2*n+(i+1)%n)
}

function fjordWalls(world,root,crags,rng){
  const {mobile,tex,clock}=world
  const s=surface(),fringe=surface()
  // Columns crowd toward the north, where every view looks.
  const north=mobile?230:372,south=mobile?64:112,columns=[]
  for(let i=0;i<north;i++)columns.push((-112+224*i/north)*PI/180)
  for(let i=0;i<south;i++)columns.push((112+136*i/south)*PI/180)
  const levels=mobile?6:8,cut=mobile?[0,.42,.9]:[0,.34,.7,.92]
  const back=mobile?[7,18,34,58,92,140,205,290,400,560]:[5,12,22,35,51,70,92,118,148,183,224,272,330,400,490,600]
  const rows=levels*cut.length+1+back.length+1
  for(const angle of columns){
    const u=sin(angle),v=-cos(angle),R=wallAt(angle,1),fall=spill(angle,1e3),bx=centre[0]+u*R,bz=centre[1]+v*R
    // Chutes cut the brink into headlands and carry snow down to the ice.
    const chute=(1-step(billow(bx/52+3,2.2,bz/52),.07,.34))*(1-spill(angle,0,2.2)),head=noise3(bx/61+7,1.3,bz/61)-.5
    const crown=wallAt(angle,2)*(.72+.56*noise3(bx/43,3.1,bz/43))*(1-.42*chute)
    const drop=cataracts.reduce((a,b)=>abs(swing(angle,a.a))<abs(swing(angle,b.a))?a:b)
    const H=lerp(crown,drop.h+1.5,fall),lean=H*.27+3,range=wallAt(angle,3)
    let out=0,lastR=R
    const put=(r,y,a,b,c)=>s.point(centre[0]+u*r,y,centre[1]+v*r,a,b,c)
    for(let k=0;k<levels;k++){
      const seat=j=>-5+(H+5)*j/levels+(j===0||j===levels?0:((noise3(bx/33,j*3.7,bz/33)-.5)*.17+(noise3(bx/74,9.1,bz/74)-.5)*.3)*H*(1-fall))
      const y0=seat(k),y1=seat(k+1)
      cut.forEach((f,j)=>{
        const y=lerp(y0,y1,f)
        const rib=billow(bx/27,y/88,bz/27),small=billow(bx/9.5+5,y/27,bz/9.5),grain=noise3(bx/3.7,y/4.1,bz/3.7)
        const lip=j===cut.length-1?1:0,near=spill(angle,y)
        const shape=9.6*rib+3.3*small+1.5*grain+lip*.7
        const r=R+lerp(out+.13*lean*f/levels+7.5-shape-15*head+chute*(7+.2*y),8+.1*y,near)
        lastR=r
        const p=put(r,y,min(1,.14+.68*rib+.32*small),lip?.4:chute*.75,j&&!lip?step(noise3(bx/5.1,k*2.3,bz/5.1),.56,.74)*(1-.5*f):0)
        // Meltwater freezes under the lip of a ledge.
        if(lip&&near<.05&&k<levels-1&&y>5&&noise3(bx/8,k*5.1,bz/8)>.6&&cos(angle)>-.35){
          const q=3*p,many=mobile?1:2
          for(let n=0;n<many;n++)icicle(fringe,s.pos[q]-u*.35+(rng()-.5)*2.2*v,s.pos[q+1]+.1,s.pos[q+2]-v*.35-(rng()-.5)*2.2*u,.16+.3*rng(),1.2+4.6*rng()*rng(),4)
        }
      })
      // Ledges thin out and vanish along the wall.
      out+=max(.12,noise3(bx/19,k*7.7+2,bz/19)*2.5-.55)*lean/levels*(1-fall)
    }
    put(lastR+2.2,H+.7,1,.5,0)
    for(const d of back){
      const r=lerp(lastR,R+lean+6,min(1,d/16))+2.2+d,x=centre[0]+u*r,z=centre[1]+v*r
      const e1=1-billow(x/210+1,.3,z/210),e2=1-billow(x/88+4,1.7,z/88),e3=1-billow(x/36+9,2.9,z/36)
      const rise=step(d,-20,250),ridge=e1*e1*.5+e1*e2*.42+e2*e2*e3*.24
      const e4=1-billow(x/15+3,4.4,z/15),fold=min(1,d/26)
      const y=H+.7+d*.05+range*rise*(.12+.95*ridge)+(6*e3*e2+2.6*e4*e3+2.4*(noise3(x/11,5,z/11)-.5))*fold
      put(r,y,min(1,.18+.5*e2+.45*e3*e4),0,0)
    }
    put(lastR+640,-30,1,0,0)
  }
  // Remember level ground along the brink, where a fir could keep its roots.
  const perches=[],brow=levels*cut.length+1
  columns.forEach((angle,i)=>{
    for(let j=brow;j<brow+(mobile?4:6);j++){
      const p=3*(i*rows+j),q=p+3,dx=s.pos[q]-s.pos[p],dy=s.pos[q+1]-s.pos[p+1],dz=s.pos[q+2]-s.pos[p+2],run=Math.hypot(dx,dz)
      if(abs(dy)>.75*run||spill(angle,1e3,2)>.02)continue
      const many=noise3(s.pos[p]/24,6,s.pos[p+2]/24)
      for(let n=0;n<(many>.52?mobile?1:3:0);n++){const t=rng(),e=(rng()-.5)*2.4;perches.push([s.pos[p]+dx*t+cos(angle)*e,s.pos[p+1]+dy*t,s.pos[p+2]+dz*t+sin(angle)*e])}
    }
  })
  const at=(i,j)=>i*rows+j
  s.grid(at,columns.length,rows,true)
  crags.forEach(c=>crag(s,fringe,c,mobile))
  const g=s.geometry(),index=g.index.array
  const stoneMat=dress(new T.MeshLambertMaterial(),'stone',{
    uniforms:{stoneTex:{value:tex},skyTime:clock},
    attributes:'attribute vec3 mark;',varying:'varying vec3 rockP,rockN,rockM;',vertex:'rockP=position;rockN=normal;rockM=mark;',
    head:stoneGLSL+auroraGLSL,
    color:`
      vec3 sN=normalize(rockN);float relief;
      vec3 rock=stone(rockP,sN,rockM.x,relief);
      float grit=texture2D(stoneTex,(rockP.xz+rockP.yy*vec2(.7,-.4))*.027).r;
      float white=max(settled(rockP,sN,rockM.x,grit),rockM.y*smoothstep(.36,.6,grit+.2*sN.y));
      // Sea smoke has rimed the foot of the wall.
      white=max(white,(1.-smoothstep(.0,5.5,rockP.y+6.*(grit-.5)))*.85);
      float glaze=rockM.z*smoothstep(.36,.62,texture2D(stoneTex,vec2(rockP.x+rockP.z,rockP.y*.09)*.05).r)*(1.-white);
      rock=mix(rock,vec3(.32,.56,.68),glaze*.72);
      vec3 powder=mix(vec3(.6,.7,.86),vec3(.93,.96,1.),clamp(.35+.9*(grit-.2),0.,1.));
      diffuseColor.rgb=mix(rock,powder,white);
      totalEmissiveRadiance+=aurora(rockP,sN)*(.1+white)+vec3(.0,.03,.045)*glaze;`,
    normal:`float reach=length(vViewPosition),coarse=texture2D(stoneTex,rockP.xz*.0041+rockP.y*.0037).r;
      normal=nudge(normal,mix(relief*1.7,mix(grit*.8,coarse*4.5,smoothstep(50.,170.,reach)),white));`
  })
  stoneMat.userData.bump=.7
  // Four sectors of one surface share a buffer and are culled on their own.
  const sectors=[[],[],[],[]],P=s.pos
  for(let i=0;i<index.length;i+=3){
    const a=3*index[i],x=P[a]-centre[0],z=P[a+2]-centre[1]
    const w=z<-.42*abs(x)?x<0?0:1:x<0?2:3
    sectors[w].push(index[i],index[i+1],index[i+2])
  }
  // A phone's wall is light enough to send whole, in one draw.
  const parts=mobile?[sectors.flat()]:sectors
  parts.forEach((list,i)=>{
    const part=new T.BufferGeometry()
    for(const k of ['position','normal','mark'])part.setAttribute(k,g.attributes[k])
    part.setIndex(list)
    const box=new T.Box3(),p=new T.Vector3()
    for(const k of list)box.expandByPoint(p.fromArray(P,3*k))
    part.boundingBox=box;part.boundingSphere=box.getBoundingSphere(new T.Sphere())
    const mesh=new T.Mesh(part,stoneMat)
    mesh.name=mobile?'Fjord wall':'Fjord wall '+['north west','north east','south west','south east'][i];mesh.receiveShadow=true
    root.add(mesh)
  })
  brinkwood(world,root,perches,rng)
  return fringe
}
// Far firs along the brink give the walls their scale. Each is one painted
// tree on two crossed cards.
function brinkwood({mobile},root,perches,rng){
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=256
  const c=canvas.getContext('2d'),r=random(40877)
  c.lineCap='round';c.fillStyle='#1b1a20';c.fillRect(61,30,6,226)
  for(let i=0;i<46;i++){
    const t=i/46,y=16+t*214,w=6+t*52*(.78+.3*r())
    for(const s of sides){
      c.strokeStyle=['#14262a','#1c3533','#28483f'][i%3];c.lineWidth=5+4*t;c.beginPath();c.moveTo(64,y);c.quadraticCurveTo(64+s*w*.6,y+3,64+s*w,y+10+9*t);c.stroke()
      if(r()<.55){c.strokeStyle=i%2?'#aebfd6':'#7c90ab';c.lineWidth=1.6+1.7*t;c.beginPath();c.moveTo(64+s*w*.12,y-2);c.quadraticCurveTo(64+s*w*.55,y-1,64+s*w*.86,y+5+8*t);c.stroke()}
    }
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const pos=[],norm=[],uv=[],idx=[],limit=mobile?170:430
  for(let i=perches.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[perches[i],perches[j]]=[perches[j],perches[i]]}
  for(const [x,y,z] of perches.slice(0,limit)){
    const h=7+8*rng(),w=h*.27,turn=rng()*PI
    for(const a of [turn,turn+PI/2]){
      const k=pos.length/3,u=w*cos(a),q=w*sin(a)
      for(const [s,t] of [[-1,0],[1,0],[1,1],[-1,1]]){pos.push(x+s*u,y-.9+t*h,z+s*q);norm.push(s*cos(a)*.6,.8,s*sin(a)*.6);uv.push((s+1)/2,t)}
      idx.push(k,k+1,k+2,k,k+2,k+3)
    }
  }
  const g=new T.BufferGeometry()
  for(const [k,a,n] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  g.setIndex(idx)
  const mesh=new T.Mesh(g,dress(new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.3}),'brinkwood',{normal:'normal*=faceDirection;'}))
  mesh.name='Firs on the brink';root.add(mesh)
}
// A stack or foundation of the same rock, closed over the top with snow.
function crag(s,fringe,{x,z,r,h,squash=1,top=.72,flat=false},mobile){
  const n=Math.round(max(10,min(mobile?34:58,r*(mobile?1.5:2.3)+8))),levels=h>18?mobile?3:5:mobile?2:3
  const cut=[0,.45,.92],base=s.pos.length/3
  let out=0
  for(let k=0;k<levels;k++)for(const f of cut){
    const t=(k+f)/levels
    if(!f&&k)out+=(1-top)/levels*(.4+1.2*noise3(x/9,k*3.1,z/9))
    for(let i=0;i<n;i++){
      const a=i*tau/n,u=sin(a),v=cos(a),px=x+u*r,pz=z+v*r*squash
      const y=-3.5+(h+3.5)*t+(k||f?(noise3(px/8,k*4.7,pz/8)-.5)*h*.16*(flat?1-t:1):0)
      const rib=billow(px/11,y/26,pz/11),small=billow(px/4.2,y/11,pz/4.2)
      const w=r*(1-out-.06*t)+min(3.2,r*.27)*(rib-.45)+min(1.2,r*.12)*(small-.4)
      s.point(x+u*w,y,z+v*w*squash,min(1,.2+.6*rib+.3*small),f===.92?.5:0,f===.45?.4:0)
    }
  }
  const rows=levels*3,last=base+(rows-1)*n
  for(let i=0;i<n;i++){
    const a=3*(last+i),lift=flat?.35:.09*h
    s.point(lerp(s.pos[a],x,.42),max(s.pos[a+1],h)+lift*.8,lerp(s.pos[a+2],z,.42),1,.7,0)
  }
  const crown=s.point(x,h+(flat?.5:.13*h),z,1,.8,0)
  s.grid((i,j)=>base+j*n+i,n,rows+1,true)
  for(let i=0;i<n;i++)s.idx.push(last+n+i,last+n+(i+1)%n,crown)
}

// Frozen sheets grow as flutes that merge, split and lap over each other. The
// creases are deep clear blue and the ribs are milky, with powder on top.
function frozenFalls(world,root,gleam,rng,fringe){
  const {mobile,tex,clock}=world,s=surface()
  for(const {a,w,h,seed} of cataracts){
    const R=wallAt(a,1),n=Math.round(w*(mobile?1:1.75)),rows=mobile?17:27,base=s.pos.length/3
    const face=(q,y)=>{
      const arc=q*w/2,bend=(noise3(arc/9,y/33,seed)-.5)*5,edge=1-Math.pow(abs(q),3)
      const c0=billow((arc+bend)/15+.3,y/150,seed+2.5),c1=billow((arc+bend)/6.2,y/92,seed+.5),c2=billow((arc+bend*.6)/2.3,y/41,seed+4.5)
      const lap=y/h*5+1.6*noise3(arc/6,.5,seed+8),swell=Math.pow(1-(lap-Math.floor(lap)),2.2)
      const hang=step(noise3(arc/8.5,y/38,seed+13)+.42*step(y/h,.7,.93)+.6*(1-step(y/h,.02,.36)),.2,.36)
      const thick=(1.3+4.2*c0+5*c1+1.8*c2+1.5*swell+3*(1-q*q))*edge*hang+(1-hang)*-1.8
      return [thick+edge*(5*exp(-max(0,y)/3.4)+4.5*exp(-max(0,y)/15)),min(1,.04+.3*c0+.62*c1+.36*c2)*(.4+.6*hang),swell]
    }
    // The brink sags between the flutes and drops away at both banks.
    const brink=q=>1.03-.15*noise3(q*w/9,1.7,seed+21)-.2*Math.pow(abs(q),2.6)
    const put=(q,y,extra=0,snowy=0,lipped=0)=>{
      const b=a+q*w/2/R*1.04*fan(y/h),[thick,shade]=face(q,min(y,h))
      const r=R+8+.1*min(y,h)-thick+extra,k=s.point(centre[0]+sin(b)*r,y+lipped,centre[1]-cos(b)*r,shade,snowy,y/h)
      return k
    }
    for(let j=0;j<rows;j++){
      const t=j/(rows-1),y=-1+(h+1)*(t*.72+.28*t*t)
      for(let i=0;i<=n;i++)put(2*i/n-1,y*brink(2*i/n-1))
    }
    for(const [extra,lift] of [[1.8,.9],[5,1.5],[16,1.8]])for(let i=0;i<=n;i++)put(2*i/n-1,h*brink(2*i/n-1),extra,extra<2?.55:1,lift+.8*(noise3(i/3,lift,seed)-.5))
    s.grid((i,j)=>base+j*(n+1)+i,n+1,rows+3,false)
    // Daggers hang where the curtain has not yet reached the wall below it.
    for(let i=0;i<(mobile?w*.5:w*1.1);i++){
      const q=(rng()*2-1)*.9,y=h*(i%3?.42+.5*rng():.9+.06*rng()),[thick]=face(q,y),b=a+q*w/2/R*1.04*fan(y/h),r=R+8+.1*y-max(.6,thick)-.15
      icicle(s,centre[0]+sin(b)*r,y,centre[1]-cos(b)*r,.28+.5*rng(),2.5+h*.17*rng(),mobile?4:6,rng()-.5)
    }
  }
  // Ledge icicles share the ice.
  const start=s.pos.length/3
  for(const v of fringe.pos)s.pos.push(v)
  for(const v of fringe.mark)s.mark.push(v)
  for(const i of fringe.idx)s.idx.push(start+i)
  const mat=dress(new T.MeshLambertMaterial(),'ice',{
    uniforms:{stoneTex:{value:tex},skyTime:clock,iceGlow:gleam},
    attributes:'attribute vec3 mark;',varying:'varying vec3 iceP,iceN,iceM;',vertex:'iceP=position;iceN=normal;iceM=mark;',
    head:'uniform float iceGlow;\nuniform sampler2D stoneTex;'+auroraGLSL,
    color:`
      vec3 iN=normalize(iceN),iV=normalize(cameraPosition-iceP);
      float facing=abs(dot(iN,iV));
      float vein=texture2D(stoneTex,vec2(iceP.x+iceP.z*.7,iceP.y*.085)*.026).r,fine=texture2D(stoneTex,vec2(iceP.x-iceP.z*.6,iceP.y*.16)*.083).r;
      // Look a little way into the ice along the line of sight.
      vec3 inside=iceP-iV*2.6;
      float cloud=texture2D(stoneTex,vec2(inside.x+inside.z*.7,inside.y*.31)*.019).r;
      float body=clamp(iceM.x*.95+(vein-.5)*.9+(fine-.5)*.35,0.,1.);
      vec3 ice=mix(vec3(.015,.16,.27),vec3(.13,.47,.62),smoothstep(.05,.5,body));
      ice=mix(ice,vec3(.74,.89,.96),smoothstep(.4,.86,body))*mix(.5,1.12,smoothstep(.0,.55,iceM.x));
      ice=mix(ice,vec3(.05,.34,.45),smoothstep(.5,.72,cloud)*.5*(1.-body))*(.62+.5*vein+.26*fine);
      float powder=max(iceM.y,smoothstep(.46,.78,iN.y+(texture2D(stoneTex,iceP.xz*.043).r-.5)*.8));
      ice=mix(ice,vec3(.8,.89,.99)*(.8+.4*fine),powder);
      diffuseColor.rgb=ice;
      float through=(1.-powder)*(.35+.65*facing)*(1.-.55*body);
      totalEmissiveRadiance+=vec3(.006,.07,.1)*through*(.4+cloud)+aurora(iceP,iN)*(.5+powder);
      totalEmissiveRadiance+=vec3(.22,.42,.46)*pow(1.-facing,3.)*(1.-powder)*(.25+.75*max(iN.y+.4,0.));
      float pulse=exp(-pow(fract(iceP.y*.011-skyTime*.21)-.5,2.)*26.);
      totalEmissiveRadiance+=iceGlow*vec3(.05,.4,.47)*(.08+.92*pulse)*(1.-powder)*(.3+vein);`,
    normal:'normal=nudge(normal,(vein*1.1+fine*.5)*(1.-.6*powder));'
  })
  mat.userData.bump=.35
  const mesh=new T.Mesh(s.geometry(),mat)
  mesh.name='Frozen cataracts';mesh.receiveShadow=true
  root.add(mesh)
}

function panorama(world,root,gleam){
  const {mobile}=world,rng=random(74123)
  const palace=workshop(),light=workshop()
  const glow=new T.MeshBasicMaterial({vertexColors:true})
  const px=-5,pz=-164
  // The palace rock, the shoulders beside its stair, and stacks that calved
  // from the walls. They step the eye across the ice toward the keep.
  const crags=[{x:px,z:pz-6,r:58,h:20.4,squash:.72,top:.88,flat:true}]
  for(const s of sides)crags.push({x:px+s*22,z:pz+30,r:13,h:15,top:.7},{x:px+s*17,z:pz+43,r:8.5,h:9,top:.6},{x:px+s*37,z:pz+22,r:12,h:18,top:.7},{x:px+s*52,z:pz+8,r:14,h:24,top:.66},{x:px+s*15.5,z:pz+54,r:5.4,h:4.6,top:.6})
  crags.push({x:-66,z:-117,r:9,h:27,top:.55},{x:-57,z:-126,r:6,h:13,top:.55},{x:-82,z:-60,r:7.5,h:19,top:.5},{x:-90,z:-52,r:4.4,h:8,top:.5},
    {x:64,z:-121,r:9.5,h:33,top:.55},{x:54,z:-113,r:5.6,h:12,top:.5},{x:97,z:-72,r:8.4,h:22,top:.5},{x:88,z:-64,r:4.6,h:7,top:.5},{x:-46,z:-142,r:8,h:11,top:.6},{x:39,z:-139,r:8,h:12,top:.6})
  const fringe=fjordWalls(world,root,crags,rng)
  frozenFalls(world,root,gleam,rng,fringe)
  function tower(x,z,y,r,h,grand=false){
    const n=grand?12:8,a=PI/n
    const ring=(c,H,R,d,U=R)=>palace.pillar(c,x,H,z,r*R,d,r*U,n,a)
    const level=h-r*(grand?3.09:3.41)
    ring(0x8fb9d8,y,1,level-y,.93)
    ring(glass,y,1.17,4,.99)
    ring(glass,level-r*.57,.948,r*.456,1.13)
    ring(snow,level-r*.16,1.19,r*.185,1.21)
    ring(blue,level,1.243,r*.43,.954)
    ring(0x3374b6,level+r*.43,.96,h-level-.81*r,.083)
    ring(snow,level+.08*r,1.234,.09*r,1.123)
    ring(gold,h-.49*r,.14,.242*r,.079)
    ring(brass,h-.249*r,.077,r*.779,0)
    const tiers=max(1,Math.floor((level-y)/9))
    for(let j=0;j<tiers;j++){
      const H=level-r*.77-j*(level-y-3)/tiers
      ring(snow,H-5.01,1.028,.334)
      for(let i=0;i<n;i++){
        const theta=i*tau/n,u=sin(theta),v=cos(theta),d=r*cos(a)*(.98-.032*(1-j/tiers))
        const lightColor=rng()<.69?heart:skyLight
        // The fjord lies entirely south of the keep. Its northern walls
        // face the glacier, with the windows cut into the other faces.
        if(v<-.51)continue
        const p=(dx,dy,dz)=>[x+u*(d+dz)+v*dx,H+dy,z+v*(d+dz)-u*dx]
        const w=r*(grand?.253:.31)
        palace.box(blue,...p(0,-2.26,.039),w,4.67,.21,theta)
        light.box(lightColor,...p(0,-2.26,.182),w*.614,4,.11,theta)
        if(grand){
          palace.box(brass,...p(0,-2.22,.252),.099,4,.106,theta)
          if(!mobile)for(const s of sides)palace.rod(snow,p(s*w*.58,-.26,.202),p(0,.939,.21),.122,4)
        }
      }
    }
    if(grand)for(let j=0;j<n;j++){
      const b=j*tau/n+a
      const [u,,v]=orbit(x,0,z,r,b)
      palace.pillar(snow,u,y,v,r*.094,level-y-r*.21,r*.079,6)
      palace.pillar(glacier,u,level-.29*r,v,r*.143,r*.964,.001,6)
      palace.rod(j%2?glacier:gold,orbit(x,level+r*.431,z,r*.96,b),orbit(x,h-r*.4,z,r*.083,b),.148,5)
    }
    // Snow guards split the long conical roofs. A band of alternating
    // lancets sits just below the eaves on each of the larger towers.
    if(grand){
      for(const t of [.21,.48,.81]){
        const width=.96-.877*t
        ring(t===.48?brass:snow,level+.43*r+t*(h-level-.81*r),width+.048,.34,width+.02)
      }
      for(let j=0;j<n;j++){
        const dir=tau*j/n
        if(cos(dir)<-.38)continue
        const p=(H,d)=>orbit(x,level+r*H,z,r*d,dir)
        palace.rod(blue,p(-.247,1.035),p(-.845,1.041),r*.107,4,.045)
        light.rod(j%2?heart:skyLight,p(-.254,1.119),p(-.614,1.116),r*.04,4,.017)
      }
    }
  }
  tower(px,pz,21,13,131,true)
  for(const s of sides){
    tower(px+s*18,pz-7,22,8,s>0?92:103,true)
    tower(px+s*33,pz+9,19,6,s>0?93:72,true)
    tower(px+s*14,pz+25,19,6.3,65,true)
    tower(px+s*41,pz+14,16,4.2,58)
    tower(px+s*44,pz-10,14,5,s>0?68:79)
    for(let i=0;i<7;i++)tower(px+s*(9+i*4.65),pz-14-rng()*23,20,3.74,46+39*rng())
  }
  // An illuminated rose window set into the cliff-facing gallery.
  palace.box(0xaed8fa,px,35,pz+24,29,29,12)
  palace.box(snow,px,49.7,pz+24,33,.65,14)
  const rosette=(r,a)=>[px+r*sin(a),40+r*cos(a),pz+30.93]
  palace.rod(blue,rosette(0,0),[px,40,pz+30.114],7.19,32)
  for(const r of [1.03,3.2,6.79])hoop(light,skyLight,a=>rosette(r,a),.145)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    light.rod(goldLight,rosette(.82,a),rosette(6.78,a),.22,5,.069)
    for(const s of sides)light.rod(heart,rosette(5.03,a),rosette(3.2,a+s*.262),.17,6,.046)
  }
  // The lantern gallery rests on an arcaded stair descending to the
  // fjord. Layer the window recesses, snow sills and trim in depth so
  // the observatory, water reflection and moving ride all agree.
  const front=pz+30
  for(let i=-3;i<=3;i++){
    const x=px+i*2.54,H=29.2-.98*abs(i)
    palace.box(blue,x,(H+19)*.5,front+.19,2.04,H-19,.51)
    light.box(i%2?skyLight:heart,x,(H+19)*.5,front+.478,1.31,H-19,.084)
    palace.box(brass,x,(H+19)*.5,front+.559,.161,H-19,.137)
    for(const s of sides){
      palace.rod(snow,[x+s*1.067,H-.02,front+.528],[x,H+1.413,front+.528],.221,6)
      palace.pillar(glacier,x+s*1.04,20,front+.776,.196,H-19.64,.162,5)
    }
  }
  // A processional stair falls from the gallery to the ice. Every tread is
  // solid down to the rock, with a snowed cheek wall and lamps at its turns.
  for(let i=0;i<24;i++){
    const y=21.6-i*.905,w=18.6+i*.34,z=front+2.1+i*1.6
    palace.box(i%2?0x7fb4d6:0x5f9cc9,px,y/2-1.6,z,w,y+2,1.64)
    palace.box(snow,px,y-.52,z+.02,w-1.2,.17,1.5)
  }
  for(const s of sides){
    const wall=t=>[px+s*(9.6+t*4.1),21.6-t*20.8,front+2+t*37]
    palace.rod(0x4d86b8,wall(0),wall(1),1.05,8);
    for(const t of [0,.34,.67,1]){
      const [x,y,z]=wall(t)
      palace.pillar(0x7fb4d6,x,y-3,z,1.15,5.4,.92,8);palace.pillar(snow,x,y+2.36,z,1.3,.5,.62,8)
      palace.pillar(brass,x,y+2.8,z,.34,.6,.28,6);light.pillar(goldLight,x,y+3.4,z,.36,1.05,.3,6);palace.pillar(blue,x,y+4.42,z,.62,.66,.04,6)
    }
  }
  for(const s of sides){
    const P=(x,y,z=0)=>[px+x*s,y,front+z]
    for(const [x,h] of [[7.91,51.2],[10.07,48.2],[12.13,46.3]]){
      palace.pillar(glacier,...P(x,20,1.21),.94,h-20,.64,8)
      palace.pillar(snow,...P(x,h,1.21),1.37,4,.043,8)
      light.pillar(heart,...P(x,h+3.8,1.21),.333,1.61,.018,5)
    }
    // Flying buttresses linking the main keep to the outlying turrets.
    for(const [x,y,z,u,w] of [[10,84,-24,32,63],[18,66,-19,42,46]]){
      const bridge=t=>P(x+(u-x)*t,y+(w-y)*t-3.8*sin(t*PI),z+5.8*t)
      for(let i=0;i<8;i++){
        const p=bridge(i/8),q=bridge((i+1)/8)
        palace.rod(glass,p,q,.898,6)
        palace.rod(snow,[p[0],p[1]+1,p[2]],[q[0],q[1]+1,q[2]],.543,5)
        if(i%2===1)light.rod(skyLight,p,[p[0],p[1]-3.16,p[2]],.195,4,.024)
      }
    }
  }
  for(const R of [7.41,7.86])hoop(palace,R>7.64?snow:brass,a=>rosette(R,a),.211,36)
  for(let i=-4;i<=4;i++){
    const x=px+i*2.08
    palace.pillar(blue,x,49.97,pz+30,.696,9-abs(i)*1.76,.001,6)
    light.pillar(heart,x,58.69-abs(i)*1.76,pz+30,.227,1.24,0,5)
  }
  const frozen=dress(new T.MeshPhongMaterial({vertexColors:true,shininess:46,specular:0x5f9fb8}),'keep',{
    uniforms:{stoneTex:{value:world.tex},skyTime:world.clock},varying:'varying vec3 keepP,keepN;',vertex:'keepP=position;keepN=normal;',
    head:'uniform sampler2D stoneTex;'+auroraGLSL,
    color:`
      vec3 kN=normalize(keepN),kV=normalize(cameraPosition-keepP);
      float kSide=step(abs(kN.x),abs(kN.z)),kU=mix(keepP.z,keepP.x,kSide);
      float vein=texture2D(stoneTex,vec2(kU*.021,keepP.y*.0042)).r,rime=texture2D(stoneTex,vec2(keepP.x+keepP.z,keepP.y)*.037).r;
      // Blocks of lake ice, each cut from a different depth.
      vec2 block=vec2(kU*.42+.5*mod(floor(keepP.y*.52),2.),keepP.y*.52),joint=abs(fract(block)-.5);
      float seam=(1.-abs(kN.y))*smoothstep(.45,.49,max(joint.x,joint.y))*(1.-smoothstep(60.,170.,length(vViewPosition)));
      float tone=texture2D(stoneTex,(floor(block)+.5)*.0613).r;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.66,.78),.16+.2*vein)*(.62+.5*vein+.34*tone);
      diffuseColor.rgb*=1.-.45*seam;
      float dust=smoothstep(.3,.72,kN.y+(rime-.5)*.8)+smoothstep(.55,.74,rime)*.45*(1.-abs(kN.y));
      dust+=.5*(1.-smoothstep(20.,31.,keepP.y+14.*(rime-.5)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,1.),clamp(dust,0.,.93));
      float edge=pow(1.-abs(dot(kN,kV)),3.);
      totalEmissiveRadiance+=vec3(.03,.17,.2)*edge+vec3(.008,.035,.055)*(1.-dust)*(.4+vein)+aurora(keepP,kN)*clamp(dust,0.,1.)*.7;
      // Lamplight inside the walls bleeds through the thinner courses.
      totalEmissiveRadiance+=vec3(.12,.05,.014)*smoothstep(.42,.7,tone)*smoothstep(20.5,24.,keepP.y)*(1.-abs(kN.y))*(1.-smoothstep(28.,74.,keepP.y))*(1.-dust*.8);`
  })
  frozen.userData.bump=.4
  palace.finish(root,'The palace of five lights',frozen)
  light.finish(root,'Lantern gallery',glow)
  // Metres of open ice left before the nearest rock.
  return (x,z)=>{
    const dx=x-centre[0],dz=z-centre[1]
    let near=wallAt(Math.atan2(dx,-dz),1)+1-Math.hypot(dx,dz)
    for(const c of crags)near=min(near,Math.hypot(x-c.x,(z-c.z)/(c.squash??1))-c.r*.97)
    return near
  }
}

// Use exactly the terrain grid sampled by the walker. Cull triangles wholly
// beneath the ice and merge level blocks away from the path, where the four
// cells agree within a few centimetres. The path field is the trail guide's.
function snowfield({scene,ground,trail,tex,clock}){
  const n=408,geometry=new T.PlaneGeometry(272,272,n,n).rotateX(-PI/2)
  const pos=geometry.attributes.position,tone=[],tracks=roads[0].points
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),h=ground(x,z)
    pos.setY(i,h)
    // Store distance along the walk and signed cross-slope offset in the
    // snowfield's unused UVs. The impression stays flush on steep pitches.
    let along=-5,across=10
    if(x>-43&&x<3&&z>64&&z<80){
      let best=Infinity
      for(let j=0;j<tracks.length-1;j++){
        const a=tracks[j],b=tracks[j+1],u=b.x-a.x,v=b.z-a.z
        const dx=x-a.x,dz=z-a.z,w=u*u+v*v,t=(dx*u+dz*v)/w
        const d=dx*dx+dz*dz-w*t*t+w*(t-T.MathUtils.clamp(t,0,1))**2
        if(d<best){best=d;along=j+t;across=(dx*v-dz*u)/Math.sqrt(w)}
      }
    }
    geometry.attributes.uv.setXY(i,along,across)
    // Trodden snow, then lamplight, which the stations add once they stand.
    const d=h<-1?9:trail(x,z)
    tone.push(1-step(d+.18*sin(.93*x+z*.46)+.09*sin(3.7*z),.9,2.1),0,d)
  }
  geometry.computeVertexNormals()
  const S=n+1,y=k=>pos.getY(k),B=n/2,fine=new Uint8Array(B*B),indices=[]
  const add=(a,b,c)=>{if(max(y(a),y(b),y(c))>-.09)indices.push(a,b,c)}
  for(let j=0;j<B;j++)for(let i=0;i<B;i++){
    const a=2*j*S+2*i,b=a+2*S,c=b+2,d=a+2,m=a+S+1
    const off=max(abs(y(a+S)-(y(a)+y(b))/2),abs(y(b+1)-(y(b)+y(c))/2),abs(y(d+S)-(y(c)+y(d))/2),abs(y(a+1)-(y(a)+y(d))/2),abs(y(m)-(y(b)+y(d))/2))
    const away=tone[3*m+2]
    fine[j*B+i]=away<3.4||off>(away<14?.022:.055)?1:0
  }
  const split=(i,j)=>i>=0&&j>=0&&i<B&&j<B&&fine[j*B+i]
  for(let j=0;j<B;j++)for(let i=0;i<B;i++){
    const a=2*j*S+2*i,b=a+2*S,c=b+2,d=a+2,m=a+S+1
    if(fine[j*B+i]){
      for(const k of [a,a+1,a+S,a+S+1]){add(k,k+S,k+1);add(k+S,k+S+1,k+1)}
      continue
    }
    const rim=[a];if(split(i-1,j))rim.push(a+S)
    rim.push(b);if(split(i,j+1))rim.push(b+1)
    rim.push(c);if(split(i+1,j))rim.push(d+S)
    rim.push(d);if(split(i,j-1))rim.push(a+1)
    if(rim.length===4){add(a,b,d);add(b,c,d)}
    else rim.forEach((k,q)=>add(m,k,rim[(q+1)%rim.length]))
  }
  geometry.setIndex(indices)
  geometry.setAttribute('tone',new T.Float32BufferAttribute(tone,3))
  const mat=dress(new T.MeshLambertMaterial(),'powder',{
    uniforms:{stoneTex:{value:tex},skyTime:clock,lastStep:{value:tracks.length-2}},
    attributes:'attribute vec3 tone;',varying:'varying vec3 snowP,snowN,snowT;varying vec2 trailUV;',
    vertex:'snowP=position;snowN=normal;trailUV=uv;snowT=tone;',
    head:'uniform float lastStep;'+stoneGLSL+auroraGLSL,
    color:`
      vec2 field=snowP.xz;vec3 wN=normalize(snowN);
      vec2 wind=mat2(.945,.327,-.327,.945)*field;
      float broad=texture2D(stoneTex,field*.0047).r,drift=texture2D(stoneTex,wind*vec2(.0053,.019)).r;
      // Wind-carved ridges: steep on the windward lip, feathered behind it.
      float carve=texture2D(stoneTex,wind*vec2(.013,.071)+drift*.09).r,fine=texture2D(stoneTex,wind*vec2(.047,.23)+carve*.05).r;
      float powder=texture2D(stoneTex,field*.58).g;
      float crust=smoothstep(.44,.66,broad*.55+drift*.45);
      float blade=smoothstep(.4,.62,carve);
      float relief;vec3 rock=stone(snowP,wN,.55,relief);
      float cling=smoothstep(.5,.78,wN.y+.42*(carve-.5)+.3*(drift-.5));
      vec3 snow=mix(vec3(.66,.75,.9),vec3(.95,.97,1.),clamp(.28+.5*blade*crust+.65*(drift-.25)+.3*(fine-.5),0.,1.));
      snow*=.9+.14*fine;
      snow=mix(snow,vec3(.5,.56,.74)*(.8+.4*fine),snowT.x*.62);
      vec3 toCam=cameraPosition-snowP;float reach=length(toCam);
      snow+=vec3(.75,.88,1.)*smoothstep(.93,.99,powder)*(1.-smoothstep(5.,26.,reach))*step(.5,fract(powder*31.+dot(toCam/reach,vec3(17.,29.,23.))));
      diffuseColor.rgb=mix(rock,snow,cling);
      float stepID=floor(trailUV.x+.5);
      float along=(trailUV.x-stepID)*.5;
      float across=trailUV.y-.56-.224*cos(stepID*.32)-.108*cos(stepID*3.14159265);
      float toe=length(vec2(across,.74*(along-.039)));
      float heel=length(vec2(across,1.45*(along+.064)))+.009;
      float edge=min(toe,heel)+.026*(powder-.5);
      float tread=1.-smoothstep(.015,.05,length(fwidth(field)));
      if(stepID>=1.&&stepID<=lastStep&&edge<.088&&field.x> -41.&&field.x<1.&&field.y>66.&&field.y<78.){
        float dent=1.-smoothstep(.023,.063,edge);
        float rim=1.-smoothstep(.004,.017,abs(edge-.06));
        diffuseColor.rgb*=1.+tread*(.139*rim-.38*dent);
      }
      // Lamplight lies on the ridges that face it and leaves their lee blue.
      float pool=snowT.y*(.72+.5*blade);
      diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.7,.42),min(1.,pool*1.3));
      totalEmissiveRadiance+=vec3(1.,.4,.09)*pool*(.35+.65*snow.r)*.85+aurora(snowP,wN)*cling*.55;
      float calm=1.-smoothstep(70.,240.,reach);`,
    normal:'normal=nudge(normal,mix(relief*1.5,(carve*.34*(.35+crust)+fine*.055)*calm*(1.-.6*snowT.x),cling));'
  })
  mat.userData.bump=.55
  const groundMesh=new T.Mesh(geometry,mat)
  groundMesh.name='Fresh powder';groundMesh.receiveShadow=true;scene.add(groundMesh)
  return groundMesh
}

// Warm pools round every lamp, painted into the snow and what stands on it.
function lamplight(scene,lamps){
  const reach=l=>3.3+2.7*l[3]
  const at=(x,y,z)=>{
    let sum=0
    for(const l of lamps){
      const dx=x-l[0],dz=z-l[2],r=reach(l),d=dx*dx+dz*dz
      if(d>r*r||abs(y-l[1])>7)continue
      const f=1-d/(r*r);sum+=f*f*f*(l[3]>1.5?1.15:.9)
    }
    return min(1.25,sum)
  }
  for(const name of ['Fresh powder','Snow-laden fir boughs','Fir and firn','Frost flowers']){
    const mesh=scene.getObjectByName(name),p=mesh?.geometry.attributes.position
    if(!p)continue
    const c=mesh.geometry.attributes.color,tone=mesh.geometry.attributes.tone
    for(let i=0;i<p.count;i++){
      const y=p.getY(i);if(y<-1)continue
      const w=at(p.getX(i),y,p.getZ(i));if(!w)continue
      if(tone)tone.setY(i,w)
      else c.setXYZ(i,c.getX(i)*(1+2.1*w),c.getY(i)*(1+.75*w),c.getZ(i)*(1+.06*w))
    }
  }
}

// Each bough is a shallow roof of needles that sheds to both sides of its
// stem, over a hanging curtain. Painted twigs keep a ragged contour as the
// forest recedes into the mist.
function snowyBoughs(){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=512
  const c=canvas.getContext('2d'),r=random(9427)
  const needles=['#0f2320','#17352d','#22493b','#33604a','#4a7a5c']
  function stroke(x,y,dx,dy,w,color){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo(x+dx*.55,y+dy*.4,x+dx,y+dy);c.stroke()
  }
  c.lineCap='round'
  for(let i=0;i<8;i++){
    const top=i<4
    c.save();c.translate(i%4*256,top?0:256)
    c.beginPath();c.rect(2,2,252,252);c.clip()
    const axis=t=>top?128+5*sin(5*t+i):26+30*t+6*sin(4*t+i)
    const twigs=[]
    for(let j=0;j<30;j++){
      const t=j/30,side=j%2?1:-1,x=6+t*222,size=(top?112:150)*(.5+.62*sin(min(1,t*1.25+.2)*2.6))*(1-.62*t)
      if(!top&&side<0)continue
      const a=(top?.92:1.18)+.3*(r()-.5),len=size*(.72+.42*r())
      twigs.push([x,axis(t),cos(a)*len*.8,side*sin(a)*len,t])
    }
    c.lineWidth=7;c.strokeStyle='#2a211f';c.beginPath();c.moveTo(0,axis(0));for(let j=1;j<=12;j++)c.lineTo(j*20,axis(j/12));c.stroke()
    // Three passes: shaded needles, lit needles and the powder that they hold.
    for(const [x,y,dx,dy] of twigs){
      stroke(x,y,dx,dy,3,'#241d1c')
      for(let pass=0;pass<2;pass++)for(let n=0;n<(pass?16:22);n++){
        const f=.04+n/(pass?16:22),u=x+dx*f,v=y+dy*f*(.8+.2*f),s=n%2?1:-1,l=(pass?15:22)*(1.1-.5*f)*(.7+.5*r())
        const b=Math.atan2(dy,dx)+s*(.5+.35*r())
        stroke(u,v,cos(b)*l,sin(b)*l+(top?0:5),pass?2.1:4.2,needles[pass?2+Math.floor(r()*3):Math.floor(r()*2.4)])
      }
    }
    for(const [x,y,dx,dy,t] of twigs){
      const load=r()
      if(load<.12)continue
      for(let layer=0;layer<3;layer++)for(let n=0;n<10;n++){
        const f=n/10*(top?.9:.62),u=x+dx*f,v=y+dy*f*(.8+.2*f)
        const w=(top?12.5:9)*(1-.6*f)*(.62+.6*load)*(1.05-.35*t)*(layer===2?.66:1)
        c.fillStyle=['#7d95b8','#c9d8ee','#f6faff'][layer]
        c.beginPath();c.ellipse(u-(layer===2?2:0)+4*(r()-.5),v+[4,0,-2.5][layer]+4*(r()-.5),w*(1.05+.3*r()),w*(.5+.24*r()),Math.atan2(dy,dx)*.6,0,tau);c.fill()
      }
    }
    if(top)for(let j=0;j<34;j++){
      const t=j/34,w=(15-9*t)*(.7+.5*r())
      c.fillStyle=j%3?'#f1f7ff':'#d3e0f2';c.beginPath();c.ellipse(6+t*218,axis(t)+6*(r()-.5),w*1.3,w*.72,0,0,tau);c.fill()
    }
    c.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const pos=[],normal=[],colors=[],uv=[],idx=[]
  function branch(x,y,z,theta,span,drop,w,variant,steps,curtain,light){
    const a=sin(theta),b=cos(theta)
    // The stem sags under load and turns upward at the flexible tip.
    const stem=t=>drop*(1.5*t-.55*t*t)
    const put=(t,side,low,nu,v)=>{
      const d=span*t,wide=side*w*(.55+.62*t)
      pos.push(x+d*a+wide*b,y-stem(t)-low,z+d*b-wide*a)
      normal.push(.55*a+side*.42*b,.8,.55*b-side*.42*a)
      const c=(.4+.72*t)*light*nu
      colors.push(c*.98,c,c*1.03)
      uv.push((variant%4+.012+.976*t)/4,v)
    }
    for(let i=0;i<=steps;i++){
      const t=i/steps,k=pos.length/3
      put(t,-1,w*(.3+.22*t),1,.505);put(t,0,-.04*w,1,.75);put(t,1,w*(.3+.22*t),1,.995)
      if(i)idx.push(k-3,k,k-2,k-2,k,k+1,k-2,k+1,k-1,k-1,k+1,k+2)
    }
    if(curtain){
      const k=pos.length/3
      put(.05,0,0,.62,.495);put(.05,0,w*.95,.42,.01);put(.97,0,0,.7,.495);put(.97,0,w*.8,.5,.01)
      idx.push(k,k+1,k+2,k+2,k+1,k+3)
    }
    return [x+.8*span*a,y-stem(.8)-.02*w,z+.8*span*b]
  }
  function finish(scene){
    const g=new T.BufferGeometry()
    for(const [name,arr,n] of [['position',pos,3],['normal',normal,3],['color',colors,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,n))
    g.setIndex(idx)
    // Both faces keep the crown's soft outward normal, so a tree shades as
    // one rounded mass instead of flickering card by card.
    const mat=dress(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:tex,alphaTest:.32}),'bough',{normal:'normal*=faceDirection;'})
    const mesh=new T.Mesh(g,mat)
    mesh.name='Snow-laden fir boughs'
    mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
  }
  return {branch,finish}
}

function pines(world,rng){
  const {scene,ground,trail,block,sites,mobile}=world
  const k=workshop(),trees=[],boughs=snowyBoughs(),own=random(5113)
  function fir(x,z,h,lush){
    const y=ground(x,z)
    trees.push([x,z])
    // Keep the established random stream, so every tree and lamp stays put.
    for(let j=(lush?9:5)*(lush?13:8)*3;j>0;j--)rng()
    const hero=lush&&trees.length<=6,bend=[(own()-.5)*.03*h,(own()-.5)*.03*h]
    const stem=t=>[x+bend[0]*sin(t*PI),y-.6+(h+.6)*t,z+bend[1]*sin(t*PI)]
    k.rod(0x4a3a35,[x,y-1.1,z],stem(.34),h*.034,lush?8:5,h*.022)
    k.rod(0x3a302f,stem(.34),stem(.99),h*.022,lush?6:4,h*.003)
    const count=Math.round((hero?118:lush?60:30)*(mobile?.66:1)),bare=.09+.07*own()
    for(let i=0;i<count;i++){
      const t=Math.pow((i+.5*own())/count,.86),yaw=i*2.39996+.5*(own()-.5),gust=own()
      if(gust<.05&&t<.7)continue
      const reach=(1-t)*(.8+.2*sin(t*9+x)),span=h*(.245*Math.pow(reach,.82)+.022)*(.7+.46*own())*(1+.1*cos(yaw-.6))
      const at=stem(bare+(.975-bare)*t),load=own()
      const drop=span*(t>.86?-.55*(t-.8)*5:.16+.36*load+.16*(1-t))
      const tip=boughs.branch(at[0],at[1],at[2],yaw,span,drop,span*(lush?.37:.5)+.014*h,i,lush?2:1,lush?i%3<2||hero:i%2===0,.86+.2*gust)
      if(hero&&i%5===0&&t<.6)k.pillar(glacier,tip[0],tip[1]-h*.045,tip[2],.001,h*.045,h*.0045,4)
    }
    if(lush){
      // Snow shed from the lower boughs heaps up round the trunk.
      k.mound(x,y-.2*h*.09,z,h*.105,h*.05,own()*6)
    }
    block(x,z,h*.079)
  }
  for(const [x,z,h] of [[-10.8,61.7,13.4],[11.42,62.5,10.7],[-14.7,68,9.74],[16.8,67.1,14.7],[-6.9,67.3,6.92],[8.88,66.3,5.16]]){
    if(ground(x,z)>2)fir(x,z,h,true)
  }
  for(let i=0;i<486&&trees.length<(world.mobile?117:164);i++){
    const x=rng()*222-111,z=120-rng()*113
    if(ground(x,z)<1||trail(x,z)<4||abs(x)<13&&z<78||
       sites.some(p=>Math.hypot(x-p.x,z-p.z)<10)||trees.some(([u,v])=>Math.hypot(u-x,v-z)<4))continue
    fir(x,z,4.3+8.7*rng(),trail(x,z)<9&&trees.length<73)
  }
  // Glacial erratics under snow cushions. Small clusters flank the trail,
  // so the gold marker lamps are visible through the tree line.
  for(let j=0;j<290;j++){
    const x=rng()*226-113,z=rng()*114+4,y=ground(x,z),r=rng()*.95+.25
    if(y<1||trail(x,z)<2+r||sites.some(p=>Math.hypot(x-p.x,z-p.z)<8))continue
    k.boulder(x,y-.12*r,z,r,x*.78,j)
    block(x,z,r*.91)
  }
  boughs.finish(scene)
  const treesMesh=k.finish(scene,'Fir and firn',new T.MeshLambertMaterial({vertexColors:true}))
  treesMesh.castShadow=true
}

function frostFlowers({scene,ground,trail,mobile}){
  let seed=27412
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const k=workshop()
  // Knotted sedges hold a fine white crust along their windward edges.
  // Keep each tuft anchored to the sloped bank beneath its own root.
  function tuft(x,z,size,bloom=false){
    const y=ground(x,z)
    // Winter straw: slim, arching and pale, whitening toward the tip.
    for(let i=0;i<11;i++){
      const a=i*2.4+x,u=cos(a),v=sin(a)
      const d=size*(.2+.62*random()),h=size*(.45+random()*.7),w=.026*size,n=mobile?3:4
      const p=(t,s)=>{const k=w*s*(1-t)**.7;return [x+t*t*d*u+t*t*size*.3+k*v,y-.035+h*t*(1.62-.72*t),z+t*t*d*v-k*u]}
      const straw=[0x8d8a86,0x7f8b99,0xa39a88,0x8c93a6][i%4]
      for(let j=0;j<n;j++){
        const q=j/n,r=(j+1)/n,c=j/n>.55?snow:j/n>.3?0xc3d6e4:straw
        if(j===n-1)k.facet(c,p(q,-1),p(q,1),p(1,0))
        else k.facet(c,p(q,-1),p(q,1),p(r,1),p(r,-1))
      }
    }
    if(!bloom)return
    const h=size*1.19
    k.rod(0x5e7e9a,[x,y-.05,z],[x+.119,y+h,z],.004,5)
    for(let i=0;i<5;i++){
      const a=i*tau/5
      const point=(u,v,s)=>[x+.119+size*(u*sin(a)+s*cos(a)),y+h+size*v,z+size*(u*cos(a)-s*sin(a))]
      k.facet(i%2?0xc8aeff:skyLight,point(0,0,0),point(.124,.073,-.086),point(.227,.19,0),point(.124,.073,.086))
    }
    k.pillar(gold,x+.119,y+h,z,.009,.026,.005,7)
  }
  function bank(x,z,r){
    const y=ground(x,z),a=random()*tau
    k.boulder(x,y-.08*r,z,r*.94,a,Math.round(r*50),.3)
    k.mound(x-.3*r,y-.05*r,z+.55*r,r*1.35,r*.42,a)
    for(let j=0;j<8;j++){
      const u=x+(2*random()-1)*r*1.45,v=z+(.13+random())*r
      tuft(u,v,.16+.37*random(),j%3===1)
    }
  }
  for(const [x,z,r] of [[4.02,69.12,.884],[5.63,68.83,1.16],[3.19,70.19,.41],[-5.32,68.37,1.18],[-3.44,69.38,.738],[-2.91,70.16,.387],[1.84,66.51,.48],[-2.45,66.79,.335]])bank(x,z,r)
  for(let i=0;i<54;i++){
    const z=66.2+random()*4.85,x=(i%2?1:-1)*(1.47+random()*3.74)
    tuft(x,z,.11+.271*random(),i%7===0)
  }
  for(let i=0;i<(mobile?1100:1770);i++){
    const x=random()*202-101,z=random()*96+22
    const d=trail(x,z)
    if(ground(x,z)<2||d<1.83||d>3.39)continue
    tuft(x,z,.16+.34*random(),i%5===0)
    tuft(x+.27,z-.19,.1+.24*random())
  }
  const patch=k.finish(scene,'Frost flowers',new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  patch.castShadow=true
}

function flurries(world,rng){
  const {scene,clock,mobile}=world
  const p=[]
  for(let i=0;i<(mobile?1650:3600);i++)p.push(rng(),rng(),rng())
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  const snow=new T.Points(g,new T.ShaderMaterial({
    uniforms:{t:clock},transparent:true,depthWrite:false,
    vertexShader:`varying float alpha;uniform float t;
      void main(){
        float i=float(gl_VertexID);
        vec3 size=vec3(60.,32.,60.);
        vec3 fall=vec3(t*.63+sin(.83*t+i),-t*(.77+.41*position.x),t*.21+.49*sin(i*.71+t*.6));
        vec3 at=cameraPosition+mod(position*size+fall-cameraPosition+size*.5,size)-.5*size;
        vec4 eye=viewMatrix*vec4(at,1.);
        float d=length(eye.xyz);
        alpha=(1.-smoothstep(13.,29.,d))*smoothstep(.98,3.,d);
        gl_PointSize=clamp((11.+27.*position.z)/max(d,.1),1.1,6.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`varying float alpha;void main(){
      float f=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.895,.966,1.,alpha*(1.-smoothstep(.12,.5,f)));
    }`
  }))
  snow.frustumCulled=false
  scene.add(snow)
}

function stations(world,rng,glow,bell){
  const {ground,trail,block,sites,scene}=world
  const k=workshop(),lit=workshop(),lamps=[]
  const relief=new T.MeshPhongMaterial({vertexColors:true,shininess:24,specular:0x6284ab})
  const lampLight=new T.MeshBasicMaterial({vertexColors:true})
  function lamp(x,z,r){
    const y=ground(x,z)
    lamps.push([x,y+1.996*r,z,r])
    for(const [h,a,b,d,c] of [[0,.312,.28,.29,obsidian],[.29,.306,.137,.19,brass],[.48,.121,.083,1.17,wood],[1.65,.167,.273,.143,brass],[1.793,.31,.31,.057,blue],[2.24,.34,.338,.069,gold],[2.31,.399,.094,.317,blue],[2.433,.265,.05,.236,snow]]){
      k.pillar(c,x,y+h*r,z,a*r,d*r,b*r,8)
    }
    lit.pillar(heart,x,y+1.85*r,z,.239*r,.39*r,.266*r,8)
    for(let j=0;j<6;j++){
      const [u,,v]=orbit(x,0,z,.258*r,j*PI/3)
      k.pillar(brass,u,y+1.837*r,v,.026*r,.452*r,.029*r,5)
    }
    block(x,z,r*.347)
  }
  lamp(-3.96,68.29,1.05);lamp(4.77,68.12,.841)
  for(let i=0;i<460&&lamps.length<34;i++){
    const x=-105+rng()*210,z=24+rng()*93,d=trail(x,z)
    if(d<2.52||d>3.76||ground(x,z)<2||lamps.some(([u,,v])=>Math.hypot(x-u,z-v)<12)||sites.some(p=>Math.hypot(x-p.x,z-p.z)<9))continue
    lamp(x,z,.72+.23*rng())
  }
  // One bright keeper's lamp under an arched cage of hammered bronze.
  lamp(-41,63,1.88)
  for(const s of sides){
    const x=-41+s*1.57
    k.pillar(blue,x,14.49,63,.278,4.3,.157)
    k.pillar(gold,x,18.79,63,.196,.327,.149)
    k.rod(brass,[x,19.093,63],[-41,20.81,63],.124)
    lit.ball(skyLight,x,19.3,63,.167)
    block(x,63,.29)
  }
  // A frozen drop above a hexagonal basin on the western shore.
  const drop=new T.Group()
  scene.add(drop);drop.position.set(-95,6.28,21)
  const gem=workshop()
  gem.pillar(glacier,0,-.71,0,.021,.68,.531,7)
  gem.pillar(skyLight,0,-.03,0,.531,.47,.12,7)
  gem.pillar(heart,0,.44,0,.12,.41,.009,7)
  gem.finish(drop,'The last drop',lampLight)
  const low=ground(-95,21)
  k.pillar(glass,-95,low-.7,21,1.52,1.01,.88,8)
  k.pillar(snow,-95,low+.31,21,.88,.51,1.431,8)
  lit.pillar(skyLight,-95,low+.82,21,1.213,.069,1.271,8)
  block(-95,21,1.55)
  for(let j=0;j<8;j++){
    const a=j*tau/8,[u,,v]=orbit(-95,0,21,1.47,a),h=1.73+1.56*rng()
    k.rod(glacier,[u,low,v],orbit(-95,low+h,21,1.78,a),.383,6,.019)
  }
  // Snow-filled antler arch, its branching tines belled with gold.
  for(const s of sides){
    const a=1.99*s,x=-38+a
    k.pillar(wood,x,21.14,108,.303,3.81,.167)
    k.pillar(brass,x,22.132,108,.38,.337,.284)
    k.pillar(gold,x,24.86,108,.229,.23,.174)
    block(x,108,.43)
    const points=[[x,25,108],[x+.26*s,25.8,108],[x-.09*s,26.63,108],[-38+s*.89,27.21,108],[-38+s*.17,27.38,108]]
    for(let j=0;j<4;j++){
      const start=points[j],end=points[j+1]
      k.rod(0xffe5bd,start,end,.183-j*.023,8,.165-j*.041)
      k.rod(0xfff6d5,end,[end[0]+s*(.75-j*.11),end[1]+.68+j*.064,108.137],.127,6,.007)
    }
    for(let j=0;j<6;j++){
      const angle=j*PI/3
      k.rod(0xc33241,orbit(x,23.6+j*.056,108,.24,angle),orbit(x,23.65+j*.056,108,.24,angle+PI/3),.057)
    }
  }
  for(let i=-2;i<=2;i++){
    const u=-38+i*.659,h=.5+.58*cos(.8*i)
    k.pillar(0xb8233b,u,26.62-h,108,.029,h,.029,6)
    k.pillar(brass,u,26.319-h,108,.152,.348,.081,9)
    lit.ball(goldLight,u,26.28-h,108,.071)
  }
  k.box(wood,-38,26.57,108,3.974,.269,.284)
  // Tilted brass meridians and their moving planets.
  const orrery=new T.Group()
  scene.add(orrery);orrery.position.set(73,18.66,95)
  k.pillar(obsidian,73,15.664,95,1.587,1.151,.89)
  k.pillar(gold,73,16.815,95,.97,.28,.413)
  k.pillar(glass,73,17,95,.27,1.43,.16)
  block(73,95,1.6)
  const planets=workshop()
  planets.ball(glacier,0,0,0,.68)
  for(let j=0;j<3;j++){
    const a=PI*j/3,r=1.07+j*.248
    const p=b=>[r*cos(b),r*sin(b)*cos(a),r*sin(b)*sin(a)]
    hoop(planets,gold,p,.051)
    planets.ball(j===2?goldLight:snow,...p(1.91*j+.3),.147+j*.043)
  }
  planets.finish(orrery,'Winter’s orrery',relief)

  // Brass telescope with a forked equatorial mount and an open star dial.
  const station=new T.Group(),scope=new T.Group(),tube=workshop()
  station.position.set(52,29.32,53)
  station.add(scope);scene.add(station)
  const axis=(kit,c,a,b,r,u=r)=>kit.rod(c,[0,0,a],[0,0,b],r,20,u)
  axis(tube,obsidian,.91,1.45,.219,.171)
  axis(tube,brass,.32,1.07,.321,.206)
  axis(tube,blue,-1.58,.36,.472,.321)
  for(const [z,r] of [[1.47,.201],[1.088,.264],[.28,.39],[-.11,.417],[-1.32,.519],[-1.589,.544]]){
    axis(tube,gold,z-.062,z+.041,r)
  }
  axis(tube,skyLight,-1.693,-1.647,.462)
  axis(tube,glass,1.517,1.543,.153)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    tube.rod(brass,[.349*sin(a),.349*cos(a),.18],[.48*sin(a),.48*cos(a),-1.45],.024,5)
  }
  tube.finish(scope,'Astronomer’s refractor',relief)
  for(const [h,r,d,R,c] of [[-.6,1.49,.836,1.31,obsidian],[.236,1.26,.216,1.161,gold],[.452,1.07,.99,.57,blue],[1.442,.684,.128,.741,brass]]){
    k.pillar(c,52,27+h,53,r,d,R,16)
  }
  block(52,53,1.62)
  const mount=workshop()
  for(const s of sides){
    mount.pillar(brass,.64*s,-.8,0,.147,.8,.102)
    mount.rod(gold,[.28*s,0,0],[.849*s,0,0],.188)
    mount.ball(skyLight,.864*s,0,0,.149)
  }
  mount.finish(station,'Azimuth bearing',relief)
  for(const R of [1.88,2.22,4.32]){
    hoop(k,brass,a=>orbit(52,27.035,53,R,a),.045,48)
  }
  for(let j=0;j<24;j++){
    const a=j*PI/12
    lit.rod(j%3?goldLight:skyLight,orbit(52,27.058,53,2.25,a),orbit(52,27.058,53,j%3?2.66:3.92,a),.059,5,.011)
  }
  const instruments=k.finish(scene,'The route of the five lights',relief)
  instruments.castShadow=true
  lit.finish(scene,'Lantern light',lampLight)
  const glints=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;void main(){
      p=position.xy;
      vec4 eye=viewMatrix*instanceMatrix[3];
      eye.xy+=position.xy*instanceMatrix[0].x;
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader:`varying vec2 p;void main(){gl_FragColor=vec4(1.,.437,.103,pow(max(0.,1.-length(p)*2.),3.));}`
  }),lamps.length)
  lamps.forEach(([x,y,z,r],i)=>glints.setMatrixAt(i,m.makeScale(4*r,4*r,4*r).setPosition(x,y,z)))
  glints.frustumCulled=false
  scene.add(glints)
  lamplight(scene,lamps)
  // The telescope and the planets go to their new place, they do not jump there.
  let tuned=0,lastTime=0,spin=0,wound=0,aim=.259,tip=.255,active=-100
  let rang=false
  const pulse=()=>{world.chime?.();active=lastTime;rang=false},strike=()=>{pulse();rang=!matchMedia('(prefers-reduced-motion: reduce)').matches}
  const turn=()=>{tuned=(tuned+1)%3;pulse()}
  const wind=()=>{spin+=PI;pulse()}
  const targets=[.259,.659,-.31]
  return (t,hero,ride)=>{
    const ease=1-Math.exp(-2.6*Math.min(.1,Math.max(0,t-lastTime)))
    lastTime=t;wound+=(spin-wound)*ease;aim+=(targets[tuned]-aim)*ease;tip+=([.255,.417,.349][tuned]-tip)*ease
    const d=t-active
    const amount=1-step(d,3,10)
    glow.value=amount+.19*tuned
    bell.value=d
    drop.rotation.y=.83*t
    drop.position.y=6.28+.27*sin(t*1.377)+amount*.51
    orrery.rotation.y=t*.423+wound
    orrery.rotation.x=.22+.37*sin(t*.376)
    station.rotation.y=aim
    scope.rotation.x=tip
    // The drop sings, and shivers with it.
    const sung=d<4&&rang?Math.sin(d*41)*Math.exp(-d*1.3):0
    drop.scale.set(1+.06*sung,1-.04*sung,1+.06*sung)
    if(!ride){
      const near=(u,v)=>Math.hypot(hero.x-u,hero.z-v)<7.4
      if(near(52,53))world.prompt?.('Align the telescope',turn,station.position)
      else if(near(73,95))world.prompt?.('Turn the planets',wind,orrery.position)
      else if(near(-95,21))world.prompt?.('Sound the ice',strike,drop.position)
    }
    return tuned
  }
}

export function build(world){
  const {scene}=world
  // Trees and lamps grow from this state, so they keep the places they had.
  let state=1459402713
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const gleam={value:0},bell={value:99},vista=new T.Group()
  scene.add(vista)
  vista.add(polarSky(world,gleam))
  const shore=panorama(world,vista,gleam)
  world.reflect=inlet(world,vista,shore,bell)
  snowfield(world)
  pines(world,rand)
  frostFlowers(world)
  const animate=stations(world,rand,gleam,bell)
  flurries(world,rand)
  return (t,camera,ride,hero)=>{
    const target=animate(t,hero,ride)
    if(ride){
      const a=(t-ride.since)*.109
      const turn=ride.turn??0,lift=ride.lift??.52
      if(ride.deck){
        camera.position.set(52,32.15,53)
        camera.rotation.set([.255,.417,.349][target]+.52-lift,[.259,.659,-.31][target]-turn,0,'YXZ')
      }else{
        camera.position.set(48*sin(a),16+15*lift+10*sin(a*.81+.39),-15+43*cos(a))
        camera.lookAt(-5,37,-154)
        camera.rotation.reorder('YXZ')
        camera.rotation.y-=turn
        camera.rotation.x+=.52-lift
      }
    }
  }
}
