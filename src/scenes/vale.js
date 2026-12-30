// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {herd,shrineKeeper} from '../scenery/giants.js'
import {noise} from '../scenery/horizon.js'
import {random,clearing} from '../route.js'
import {volumeNoise} from '../real/volume.js'
import {sheep,dye} from '../cast/critters.js'

export const look={exposure:.8,glow:.08,saturation:1.1,chroma:.94,cel:.8,lift:[-.004,-.002,.004],gain:[1.03,1.005,.975]}

const {sin,cos,PI,abs,min,max,hypot,atan2,pow,floor}=Math,tau=PI*2
const clamp=t=>min(1,max(0,t)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
// A point in a keeper's own space (y up, trunk towards +z) as a world point.
const near=(i,x,y,z)=>{
  const [u,v,s,a]=herd[i],c=cos(a),n=sin(a)
  return [u+s*(x*c+z*n),y*s,v+s*(z*c-x*n)]
}

export const shots=[
  // Out of the flowers by the shrine, up to the whole herd.
  {seconds:7.5,fov:50,camera:[[8.5,25.6,71],[5.5,27.4,65],[-1,33,56],[-9,42,45]],look:[[-6,32,20],[-14,58,-90],[-36,92,-230],[-46,98,-270]]},
  // Under the old one's belly, out into the sun and up past its city.
  {seconds:14,fov:56,rider:[near(0,158,40,40),near(0,104,29,20),near(0,40,24,-6),near(0,-44,27,-20),near(0,-98,52,-38),near(0,-120,100,-12),near(0,-104,152,24),near(0,-76,194,72)],camera:{side:3.4,up:1.5,back:6.4,swing:3.4},look:'rider'},
  // Along the tusks, with the great face behind her.
  {seconds:11,fov:46,rider:[[74,52,-62],[24,70,-98],[-44,96,-128],[-118,118,-160],[-196,130,-206]],camera:{side:-5.2,up:.5,back:-2.2,swing:-2.6},look:'rider'},
  // High over the lower street of the blue-roofed town.
  {seconds:9,fov:44,camera:[near(1,150,232,150),near(1,150,205,40),near(1,112,186,-70)],look:[near(1,10,150,20),near(1,8,152,0),near(1,0,150,-14)]}
]

const NOISE='precision highp sampler3D;uniform sampler3D vol;vec4 V(vec3 p){return texture(vol,p);}\n'
const BUMP=`vec3 bumped(vec3 n,float h){
  vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r=cross(b,n),q=cross(n,a);float d=dot(a,r);
  vec3 v=abs(d)*n-sign(d)*(dFdx(h)*r+dFdy(h)*q);return dot(v,v)>0.?normalize(v):n;
}\n`
// Lambert paint with solid noise. \`bend\` moves corners, \`tint\` edits \`c\` and
// may set \`h\`, a height in metres. \`P\` is the place in the world.
function paint(name,clock,{bend='',tint='',side=T.FrontSide,bump=.5}){
  const m=new T.MeshLambertMaterial({vertexColors:true,side})
  m.userData.bump=bump
  m.customProgramCacheKey=()=>'vale-'+name
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{vol:{value:volumeNoise()},time:clock})
    s.vertexShader='attribute vec4 mark;varying vec4 M;varying vec3 P,N;uniform float time;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        M=mark;
        #ifdef USE_INSTANCING
          vec3 root=(modelMatrix*instanceMatrix[3]).xyz;
        #else
          vec3 root=(modelMatrix*vec4(position,1.)).xyz;
        #endif
        ${bend}`)
      .replace('#include <project_vertex>',`#include <project_vertex>
        #ifdef USE_INSTANCING
          P=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;N=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;
        #else
          P=(modelMatrix*vec4(transformed,1.)).xyz;N=mat3(modelMatrix)*objectNormal;
        #endif`)
    s.fragmentShader=NOISE+'varying vec4 M;varying vec3 P,N;uniform float time;float h=0.;\n'+s.fragmentShader
      .replace('void main() {',BUMP+'void main() {')
      .replace('#include <color_fragment>',`#include <color_fragment>\n{vec3 c=diffuseColor.rgb;float px=length(fwidth(P));${tint}diffuseColor.rgb=c;}`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(h!=0.)normal=bumped(normal,h);')
  }
  return m
}

// Collects coloured triangles with four spare numbers per corner.
function shape(){
  const p=[],n=[],c=[],m=[],idx=[],tint=new T.Color()
  const o={
    add(g,color,mark=[0,0,0,0],matrix){
      if(matrix)g.applyMatrix4(matrix)
      const s=p.length/3,q=g.attributes.position,r=g.attributes.normal
      for(let i=0;i<q.count;i++){
        const at=[q.getX(i),q.getY(i),q.getZ(i)]
        p.push(...at);n.push(r.getX(i),r.getY(i),r.getZ(i))
        tint.set(typeof color==='function'?color(...at):color);c.push(tint.r,tint.g,tint.b)
        m.push(...(typeof mark==='function'?mark(...at,g.attributes.uv?.getX(i),g.attributes.uv?.getY(i)):mark))
      }
      if(g.index)for(const i of g.index.array)idx.push(s+i);else for(let i=0;i<q.count;i++)idx.push(s+i)
      g.dispose();return o
    },
    rod(a,b,r,top,color,sides=6,mark){
      const from=new T.Vector3(...a),to=new T.Vector3(...b),d=to.clone().sub(from),g=new T.CylinderGeometry(top,r,d.length(),sides,1)
      const turn=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
      return o.add(g,color,mark,new T.Matrix4().compose(from.lerp(to,.5),turn,new T.Vector3(1,1,1)))
    },
    done(){
      const g=new T.BufferGeometry()
      for(const [k,a,w] of [['position',p,3],['normal',n,3],['color',c,3],['mark',m,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,w))
      g.setIndex(idx);return g
    }
  }
  return o
}
const put=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(sx,sy,sz))
function blob(level,seed=0,rough=.16){
  const g=new T.IcosahedronGeometry(1,level),p=g.attributes.position,n=g.attributes.normal
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+rough*sin(x*4.7+seed*3.1+z*2.9)*cos(y*4.1+seed*1.7)+rough*.6*sin(z*7.3+seed)
    p.setXYZ(i,x*r,y*r,z*r);n.setXYZ(i,x,y,z)
  }
  return g
}

// Height of the misty pasture around the herd.
function pasture(x,z){
  let f=1
  for(const [u,v,s] of herd)f=min(f,smooth(112*s,112*s+85,hypot(x-u,z-v)))
  return (noise(x*.0061,z*.0061)*39+noise(x*.027,z*.032)*7)*f*smooth(109,295,hypot(x,z-8))-.11
}

export function enrich(world){
  const {scene,clock,mobile}=world
  const show=(mesh,name,shadow=false)=>{mesh.name='Vale • '+name;mesh.castShadow=shadow;mesh.receiveShadow=shadow;scene.add(mesh);return mesh}
  show(new T.Mesh(ranges(mobile),peaks(world)),'far ranges')
  show(woods(clock,mobile),'pine woods')
  show(pasturage(clock,mobile),'misty pasture')
  show(vapour(clock,mobile,scene.fog?.color),'mist and dust').renderOrder=-3
  shrine(world,show)
  walls(world,show)
  const graze=flock(world,show)
  thorns(world,show)
  return graze
}

function ranges(mobile){
  const n=mobile?230:420,m=mobile?15:27,p=[],idx=[]
  const ridge=(x,z)=>1-abs(noise(x,z)*2-1)
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const a=tau*i/n,b=i===n?0:a,v=j/m
    // Step back behind the great keeper on the right.
    const back=230*Math.exp(-pow(((a-.59+PI)%tau-PI)/.3,2))
    const start=640+back+60*noise(4+3*cos(b),4+3*sin(b)),r=start+470*pow(v,1.15)
    const x=sin(b)*r,z=-cos(b)*r
    const big=noise(x*.0031+9,z*.0031+4),e=pow(ridge(x*.0049+.3*big,z*.0049+7),1.7),f=ridge(x*.0127+3,z*.0127),g=ridge(x*.036,z*.036+5)
    const rise=smooth(0,.5,v)*(.75+.25*smooth(.4,.9,v)),y=-22+rise*(70+(270+170*big)*e+(86*f+27*g)*(.35+.65*e))
    p.push(x+9*(noise(x*.05,z*.05)-.5)*rise,y,z)
    if(i&&j){const k=i*(m+1)+j;idx.push(k-m-2,k,k-m-1,k-m-2,k-1,k)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals()
  return g
}
// Rock with folded beds, meadow on the lower slopes and old snow above.
// Air between the ridges keeps them apart, thickest in the valley.
function peaks({sun,scene}){
  return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{vol:{value:volumeNoise()},sun:{value:(sun?.position??new T.Vector3(-145,190,-50)).clone().normalize()},haze:{value:scene.fog?.color??new T.Color(0xc0dfef)}},
    vertexShader:'varying vec3 at,n;void main(){at=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:`${NOISE}varying vec3 at,n;uniform vec3 sun,haze;
      float rock(vec3 p){
        float a=1.-abs(V(p*vec3(.0027,.0019,.0027)).r*2.-1.),b=1.-abs(V(p*vec3(.0083,.0052,.0083)+.3).r*2.-1.);
        return a*a*34.+b*b*13.+V(p*.021).g*5.;
      }
      void main(){
        float d=distance(at,cameraPosition),e=2.+d*.003;
        vec3 g=normalize(n);if(g.y<0.)g=-g;
        vec3 u=normalize(cross(g,vec3(.01,1.,.013))),w=cross(g,u);float k=rock(at);
        vec3 s=normalize(g-(u*(rock(at+u*e)-k)+w*(rock(at+w*e)-k))/e*.44);
        float n0=V(at*.0061).r,n1=V(at*.03).r,bed=V(vec3(at.x*.0011,at.y*.013+n0*.6,at.z*.0011)).r;
        vec3 stone=mix(vec3(.12,.14,.18),vec3(.4,.38,.36),bed*.75+n1*.35)*(.75+.5*n1);
        float grass=smoothstep(.3,.72,mix(s.y,g.y,.6)+.2*(n1-.5))*smoothstep(310.,90.,at.y+120.*(n0-.5))*.85;
        stone=mix(stone,mix(vec3(.1,.17,.08),vec3(.21,.29,.13),n1),grass);
        float snow=smoothstep(.5,.72,s.y+.4*(n1-.5)+.2*(n0-.5)+(at.y-345.)*.0052);
        stone=mix(stone,vec3(.86,.9,.97),snow);
        // The same three painted steps as the land in front.
        float l=dot(s,sun),lit=.1+.52*smoothstep(.1,.24,l)+.38*smoothstep(.52,.72,l);
        vec3 c=stone*(vec3(2.05,1.83,1.5)*lit+mix(vec3(.3,.34,.46),vec3(.46,.58,.8),s.y*.5+.5));
        float air=1.-exp(-d*.00088-exp(-max(at.y,0.)*.015)*d*.0011);
        c=mix(c,mix(haze*vec3(.72,.86,1.),haze*1.03,smoothstep(150.,0.,at.y)),clamp(air,0.,.95));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
}

// Ragged spruces in stands, thinning towards the herd.
function woods(clock,mobile){
  const r=random(8854),k=shape(),sides=mobile?7:9,tiers=mobile?3:4
  k.rod([0,-.12,0],[0,.4,0],.035,.02,0x4c3b2c,mobile?3:5)
  for(let t=0;t<tiers;t++){
    const y=.12+.74*t/tiers,h=.98-y,w=(.215-.165*t/tiers),g=new T.BufferGeometry(),p=[]
    const rim=j=>{const a=tau*j/sides+t*.7,q=w*(j%2?1:.66);return [cos(a)*q,y-(j%2?.045:-.012),sin(a)*q]}
    const top=min(1,y+h*(t===tiers-1?1:.62))
    for(let j=0;j<sides;j++)p.push(...rim((j+1)%sides),...rim(j),0,top,0)
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    // Round normals, so a stand is lit as a mass and not as facets.
    const q=[];for(let i=0;i<p.length;i+=3){const l=hypot(p[i],.09,p[i+2])||1;q.push(p[i]/l,.09/l+.25,p[i+2]/l)}
    g.setAttribute('normal',new T.Float32BufferAttribute(q,3))
    k.add(g,(x,yy)=>hypot(x)<.001&&yy>y+.05?0x6d8f55:0x37573d,(x,yy)=>[yy,1,0,0])
  }
  const total=mobile?680:1500,all=[]
  for(let i=0;i<30000&&all.length<total;i++){
    const x=r()*1240-620,z=-100-r()*560+(abs(x)>210?r()*330:0),edge=noise(x*.0125+3,z*.0125)+.24*noise(x*.05,z*.05)
    if(hypot(x,z)>640||edge<.66||abs(x)<150&&z>-98||herd.some(([u,v,s])=>hypot(x-u,z-v)<104*s+16))continue
    // The herd's road stays open behind every animal.
    if(herd.some(([u,v,s,a])=>{const dx=x-u,dz=z-v,f=dx*sin(a)+dz*cos(a);return f<0&&f>-430*s&&abs(dx*cos(a)-dz*sin(a))<74*s}))continue
    all.push([x,z,7+9*r()+6*(edge-.66)*r()])
  }
  const o=new T.InstancedMesh(k.done(),paint('woods',clock,{bump:.2,
    bend:'float gust=sin(time*.9+root.x*.03+root.z*.021);transformed.x+=mark.x*mark.x*.018*gust;',
    tint:`float a=V(P*.034).r,b=V(P*.31).g;c*=(.62+.5*a+.42*b)*(M.y>.5?mix(.62,1.18,smoothstep(.1,.95,M.x)):1.);c=mix(c,c*vec3(1.25,1.12,.7),smoothstep(.5,.7,V(P*.011).r));`}),all.length)
  const m=new T.Matrix4(),tint=new T.Color()
  all.forEach(([x,z,h],i)=>{
    const w=h*(.86+.4*r())
    m.compose(new T.Vector3(x,pasture(x,z)-.3,z),new T.Quaternion().setFromEuler(new T.Euler(.05*(r()-.5),r()*tau,.05*(r()-.5))),new T.Vector3(w,h,w))
    o.setMatrixAt(i,m);o.setColorAt(i,tint.setRGB(.8+.34*r(),.86+.28*r(),.78+.3*r()))
  })
  o.computeBoundingSphere();return o
}

// Meadow in broad drifts of colour. Bare earth lies under every animal and
// runs out behind it as a track of old prints, painted into the same turf.
function pasturage(clock,mobile){
  const n=mobile?78:152,size=1720,k=shape(),g=new T.PlaneGeometry(size,size,n,n).rotateX(-PI/2),p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,pasture(p.getX(i),p.getZ(i)))
  g.computeVertexNormals();k.add(g,0xffffff,[0,0,0,0])
  // Soil pressed up into a rim around each planted foot.
  for(const [i,[,,s]] of herd.entries())for(const [fx,fz] of [[-27,52],[27,52],[-26.4,-64],[26.4,-64]]){
    const rim=new T.BufferGeometry(),pts=[],idx=[],N=mobile?14:26,R=[[17,.6],[21.5,2.3],[25,2.6],[31,1.],[41,-1.]]
    for(let j=0;j<N;j++)R.forEach(([r,h],q)=>{
      const b=tau*j/N,w=1+.13*(noise(cos(b)*2+i*3+fx,sin(b)*2+fz)-.5)*q,[X,,Z]=near(i,fx+r*w*sin(b),0,fz+r*w*cos(b))
      pts.push(X,pasture(X,Z)+h*(.55+.9*noise(cos(b)*3+fz,sin(b)*3+i))*s,Z)
      if(q){const e=j*5+q,f=((j+1)%N)*5+q;idx.push(e-1,e,f,e-1,f,f-1)}
    })
    rim.setAttribute('position',new T.Float32BufferAttribute(pts,3));rim.setIndex(idx);rim.computeVertexNormals()
    k.add(rim,0xffffff,[1,0,0,0])
  }
  const list=herd.map(([x,z,s,a])=>`vec4(${[x,z,s,a].map(v=>v.toFixed(4)).join()})`).join()
  return new T.Mesh(k.done(),paint('pasture',clock,{bump:.6,tint:`
    vec3 g=vec3(P.x,0.,P.z);float a=V(g*.0037).r,b=V(g*.019).r,e=V(g*.09).g,f=mix(.5,V(g*.43).a,1.-smoothstep(.2,1.2,px)),up=normalize(N).y;
    c=mix(vec3(.11,.22,.045),vec3(.3,.43,.1),b*.7+e*.45+a*.3-.2);
    c=mix(c,vec3(.45,.42,.15),smoothstep(.5,.68,V(g*.0068+.4).r+.16*(e-.5))*.55);
    c=mix(c,vec3(.075,.15,.05),smoothstep(.54,.7,V(g*.0091+.8).r)*.55);
    c*=.74+.34*e+.26*f;
    // Outcrops where the turf is steep, daisies in drifts.
    c=mix(c,vec3(.42,.4,.36)*(.6+.8*e),smoothstep(.84,.76,up+.07*(e-.5)));
    c=mix(c,vec3(.95,.93,.8),smoothstep(.74,.8,V(g*.23).a)*smoothstep(.54,.66,V(g*.0132+.2).r)*.45*(1.-smoothstep(.15,.8,px)));
    vec4 K[6]=vec4[6](${list});float open=0.,sunk=0.,lip=0.,gloom=0.,size=1.;
    for(int i=0;i<6;i++){
      vec2 d=P.xz-K[i].xy;float s=K[i].z;
      if(dot(d,d)>270400.*s*s)continue;
      vec2 q=vec2(d.x*cos(K[i].w)-d.y*sin(K[i].w),d.x*sin(K[i].w)+d.y*cos(K[i].w))/s;
      float wide=.55+.45*smoothstep(-210.,-60.,q.y),bare=1.-smoothstep(.45,1.,length(q/vec2(92.*wide,q.y>0.?124.:450.)))+.95*(a-.5)+.6*(b-.5)+.34*(e-.5);
      // Four prints to a stride, each sunk with a raised rim.
      float w=5.*(b-.5)+3.*(e-.5),r0=fract((q.y+30.)/118.)*118.-59.,r1=fract((q.y+96.)/118.)*118.-59.;
      float d0=length(vec2(abs(q.x)-27.,q.x>0.?r0:r1))+w,old=step(q.y,-100.)*smoothstep(-450.,-240.,q.y);
      sunk=max(sunk,(1.-smoothstep(12.,19.,d0))*old);lip=max(lip,smoothstep(13.,19.,d0)*(1.-smoothstep(20.,28.,d0))*old);
      bare=max(bare,(1.-smoothstep(15.,30.,d0))*old*(.3+a*.4));
      if(bare>open){open=bare;size=s;}
      float foot=length(vec2(abs(q.x)-27.,q.y>0.?q.y-52.:q.y+64.));
      gloom=max(gloom,max(1.-smoothstep(28.,104.,length(q*vec2(1.5,1.))),.95*(1.-smoothstep(17.,34.,foot))));
    }
    float earth=max(M.x,smoothstep(.12,.34,open));
    vec3 soil=mix(vec3(.15,.095,.052),vec3(.47,.34,.2),b*.6+e*.5)*(.76+.4*f);
    c=mix(c,soil,earth);c*=1.-.4*sunk;c*=1.+.16*lip;c*=1.-.56*gloom;
    h=e*.5+f*.12*earth+(b*.8*earth-sunk*2.4+lip*1.2)*size;`})) 
}

// Valley mist and the warm dust that rolls out from under the feet. One set
// of upright cards, each rooted in its own patch of ground.
function vapour(clock,mobile,haze){
  const r=random(5521),a=[],b=[]
  const banks=[]
  for(let i=0;i<900&&banks.length<(mobile?18:30);i++){
    const x=(r()-.5)*1150,z=-105-r()*470
    if(abs(x)>330&&z>-190||banks.some(([u,v])=>hypot(u-x,(v-z)*1.6)<92))continue
    banks.push([x,z]);a.push(x,pasture(x,z)-4,z,190+130*r());b.push(r(),r(),1,0)
  }
  for(const [i,[,,s]] of herd.entries())for(const [x,z] of [[-27,60],[27,60],[-26,-56],[26,-56]])for(let j=0;j<(mobile?1:2);j++){
    const [X,,Z]=near(i,x+(r()-.5)*36,0,z+(r()-.5)*30);a.push(X,pasture(X,Z)-1,Z,(66+34*r())*s);b.push(r(),r(),s,1)
  }
  // Far cards first, so they blend in the right order from the meadow.
  const g=new T.BufferGeometry(),corner=[],uv=[],spot=[],life=[],idx=[]
  for(const i of [...Array(a.length/4).keys()].sort((p,q)=>a[p*4+2]-a[q*4+2])){
    const n=corner.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){corner.push(u-.5,v-.5,0);uv.push(u,v);spot.push(...a.slice(i*4,i*4+4));life.push(...b.slice(i*4,i*4+4))}
    idx.push(n,n+1,n+2,n,n+2,n+3)
  }
  for(const [k,list,size] of [['position',corner,3],['uv',uv,2],['spot',spot,4],['life',life,4]])g.setAttribute(k,new T.Float32BufferAttribute(list,size))
  g.setIndex(idx)
  const o=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{vol:{value:volumeNoise()},time:clock,haze:{value:haze??new T.Color(0xc0dfef)}},
    vertexShader:`attribute vec4 spot,life;varying vec2 at;varying vec4 L;uniform float time;
      void main(){
        float t=fract(life.x+time*.021);at=uv;
        vec3 p=spot.xyz+vec3(sin(life.y*6.28),0.,cos(life.y*6.28))*(t*30.*life.z*life.w+14.*sin(time*.03+life.x*6.28)*(1.-life.w));
        vec3 side=normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x));float w=spot.w*mix(1.,.6+.75*t,life.w);
        p+=side*position.x*w*1.35+vec3(0.,(position.y+.5)*w*mix(.25,.5,life.w),0.);
        L=vec4(t,life.y,distance(p,cameraPosition),life.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`${NOISE}varying vec2 at;varying vec4 L;uniform float time;uniform vec3 haze;
      void main(){
        vec3 q=vec3(at*mix(vec2(.52,.13),vec2(.34,.2),L.w),L.y*3.+time*.012);q.x-=time*.006*(1.-L.w);
        float n=V(q).r*.62+V(q*2.7+vec3(0.,-time*.02,0.)).g*.5;
        vec2 e=abs(at-.5)*2.;float body=(1.-smoothstep(.1,1.,length(vec2(e.x,max(0.,at.y*1.5-.45)))))*smoothstep(0.,mix(.3,.16,L.w),at.y);
        float d=smoothstep(.33,.74,n*.62+body*.52)*body*mix(.5,.42*sin(3.1416*L.x),L.w)*smoothstep(mix(170.,60.,L.w),mix(380.,190.,L.w),L.z);
        vec3 tint=mix(mix(haze*vec3(.86,.95,1.02),vec3(1.02,1.,.95),n*.8+at.y*.3),mix(vec3(.58,.47,.33),vec3(.98,.87,.68),n*.6+at.y*.5),L.w);
        #ifdef TONE_MAPPING
          // Performance mode blends after the film curve and needs more cover.
          d=1.-pow(1.-d,1.7);
        #endif
        gl_FragColor=vec4(mix(tint,haze,(1.-exp(-L.z*.0011))*.8),d);
        #include <colorspace_fragment>
      }`}))
  o.frustumCulled=false;return o
}

const mossStone=`float a=V(P*.21).r,b=V(P*.83).g,f=V(P*3.1).a,up=normalize(N).y;
  c*=(.62+.5*a+.4*b)*(.86+.28*f);
  c=mix(c,vec3(.72,.71,.6)*(.7+.5*f),smoothstep(.55,.68,V(P*.57+.3).g)*.42);
  c=mix(c,vec3(.13,.18,.04)*(.7+.8*b),smoothstep(.6,.8,up*.42+a*.62+b*.12)*.85);
  h=b*.05+a*.06+f*.008;`

// The herders' shrine beside the first bend: a small keeper on worn steps,
// fresh grass in its bowl and prayer flags to the pole.
const altar={x:9.6,z:58.2,yaw:-.62}
function shrine({ground,block,trail,clock,mobile},show){
  const {x,z,yaw}=altar,y=min(...[[0,0],[1.6,0],[-1.6,0],[0,1.9],[0,-1.9]].map(([u,v])=>ground(x+u,z+v)))
  const c=cos(yaw),s=sin(yaw),to=(u,v)=>[x+u*c+v*s,z-u*s+v*c],k=shape(),r=random(77)
  const top=max(...[[0,0],[1.4,1.4],[-1.4,-1.4],[1.4,-1.4],[-1.4,1.4]].map(([u,v])=>ground(x+u,z+v)))-y
  // Each course is several worn blocks, not one box.
  const slab=(w,d,b,t,n,color)=>{
    for(let i=0;i<n;i++)for(const side of [-1,1]){
      // The joint wanders from block to block, like a bonded wall.
      const L=d/n,cut=(i%2?.12:-.1)*w,W=w/2-side*cut,g=new T.BoxGeometry(W-.014,t-b,L-.014,3,2,3),p=g.attributes.position,e=r()*9
      for(let q=0;q<p.count;q++){
        const X=p.getX(q),Y=p.getY(q),Z=p.getZ(q),edge=(abs(X)>W*.48?1:0)+(abs(Y)>(t-b)*.49?1:0)+(abs(Z)>L*.48?1:0),wear=.6+.4*sin(X*7+Y*5+Z*9+e)
        const j=(edge>1?.05:.008)*wear;p.setXYZ(q,X-Math.sign(X)*j,Y-Math.sign(Y)*j,Z-Math.sign(Z)*j)
      }
      g.computeVertexNormals()
      const [X,Z]=to(cut+side*W/2,(i+.5)*L-d/2)
      k.add(g,color+0x010101*floor(r()*14),[0,0,0,0],put(X,y+(b+t)/2+.012*r(),Z,.012*(r()-.5),yaw+.02*(r()-.5),.012*(r()-.5)))
    }
  }
  slab(3.5,4.5,-1.1,top+.2,4,0xa39c8b);slab(2.8,3.8,top+.2,top+.5,3,0xb0a894);slab(2.15,3.1,top+.5,top+1.12,3,0xbab19b)
  // Offering bowl with a wisp of green, and two lamps.
  const [bx,bz]=to(0,2.02),deck=y+top+.2
  k.add(new T.LatheGeometry([[.02,0],[.2,.02],[.17,.1],[.36,.3],[.4,.36],[.34,.36],[.1,.2]].map(([a,b])=>new T.Vector2(a,b)),14),0x9a5c34,[0,0,0,0],put(bx,deck,bz))
  for(let i=0;i<22;i++){const a=i*2.4,q=.05+.012*i;k.rod([bx+cos(a)*q*.5,deck+.24,bz+sin(a)*q*.5],[bx+cos(a)*(q+.2),deck+.52+.12*r(),bz+sin(a)*(q+.2)],.012,.002,0x86a838,3)}
  show(new T.Mesh(k.done(),paint('shrine',clock,{tint:mossStone,bump:.5})),'shrine steps',true)
  const keeper=shrineKeeper(),size=.0152
  keeper.position.set(x,y+top+1.12+.004,z);keeper.rotation.y=yaw;keeper.scale.setScalar(size)
  show(keeper,'carved keeper',true)
  block(x,z,2.3,3.4)

  // Poles and flags. The cloth hangs from its cord and lifts with the wind.
  const f=shape(),dyes=[0xc4412f,0xe7ad35,0xf0e4c8,0x2f7d8c,0x4f7f3e]
  const poles=[to(-2.6,-1.6),[x+5.4,z-4.6],[x+9.8,z-1.4]].filter(([u,v])=>trail(u,v)>.9),tops=[]
  poles.forEach(([u,v],i)=>{
    const g=ground(u,v),tall=i?3.5:4.4;tops.push([u,g+tall,v])
    f.rod([u,g-.4,v],[u+.05,g+tall+.35,v],.075,.045,0x6a4c33,7);f.add(blob(0,i,.05),0xd6a144,[0,0,0,0],put(u+.05,g+tall+.42,v,0,0,0,.1))
    if(i)block(u,v,.12,3)
  })
  const cords=[[[x,y+top+1.12+3.0,z],tops[0]],...tops.slice(1).map((t,i)=>[tops[i],t])]
  cords.forEach(([a,b],q)=>{
    const L=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=max(3,floor(L/.52)),at=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)-sin(PI*t)*L*.075,mix(a[2],b[2],t)],dir=atan2(b[0]-a[0],b[2]-a[2])
    for(let i=0;i<n;i++)f.rod(at(i/n),at((i+1)/n),.011,.011,0x6b5a45,3)
    for(let i=0;i<n;i++){
      const [X,Y,Z]=at((i+.5)/n),h=.46+.1*r(),g=new T.PlaneGeometry(.38,h,mobile?2:4,mobile?3:5).translate(0,-h/2,0)
      f.add(g,dyes[(i+q*2)%5],(px,py,pz,U,W)=>[1-W,0,U,1],put(X,Y,Z,0,dir+PI/2,0))
    }
  })
  show(new T.Mesh(f.done(),paint('flags',clock,{side:T.DoubleSide,bump:.3,
    bend:`if(mark.w>.5){float g=time*2.6+position.x*1.9+position.z*1.3,k=mark.x;
      float w=k*(.2+.13*sin(g)+.07*sin(g*2.3-k*4.)+.05*sin(g*.41));transformed+=vec3(.62,.34*k,.42)*w;M.y=sin(g-k*3.+mark.z*2.);}`,
    tint:`float b=V(P*3.).g,f=V(P*11.).a;
      if(M.w>.5){c*=(.84+.24*b)*(.9+.2*f)*(1.+.16*M.y);
        vec2 q=vec2(M.z-.5,(M.x-.5)*1.25);float ring=smoothstep(.03,.0,abs(length(q)-.25)-.02),dot_=smoothstep(.09,.07,length(q));
        c=mix(c,c*.32,max(ring,dot_)*.7);c=mix(c,c*.6,smoothstep(.06,.03,min(min(M.z,1.-M.z),1.-M.x)));}
      else c*=.6+.4*V(P*vec3(3.,.6,3.)).g+.3*f;`})),'prayer flags',true)
}

// Dry stone walls: a fold around the shrine meadow and two that climb the downs.
function walls({ground,trail,block,clock,mobile},show){
  const r=random(913),lines=[
    [[14.5,62],[17.5,57],[16.5,51],[11,47.5],[4,47.5]],
    [[-14,47],[-9,40],[1,35],[12,34],[24,38],[33,46]],
    [[-44,30],[-36,18],[-24,10],[-12,-6],[-8,-20]],
    [[46,4],[34,12],[24,6],[18,-6]]
  ],all=[]
  const step=mobile?.8:.6,rows=3
  for(const [li,line] of lines.entries()){
    const curve=new T.CatmullRomCurve3(line.map(([x,z])=>new T.Vector3(x,0,z))),L=curve.getLength(),n=floor(L/step)
    for(let i=0;i<n;i++){
      const u=(i+.5)/n,p=curve.getPointAt(u),t=curve.getTangentAt(u),yaw=atan2(t.x,t.z)
      // Fallen stretches let the flock and the path through.
      const whole=clamp((noise(p.x*.21+li*5,p.z*.21)-.24)*5)*smooth(1.35,2,trail(p.x,p.z))*smooth(0,.05,u)*smooth(1,.95,u),g=ground(p.x,p.z)
      if(trail(p.x,p.z)<1.35)continue
      const high=max(1,Math.round(rows*whole))
      if(i%3===0&&high>1)block(p.x,p.z,.42,.95)
      for(let q=0;q<high;q++){
        const cope=q===rows-1,w=(cope?.25:.33-.03*q)*(1+.3*(r()-.5)),h=(.86/rows)*(1+.25*(r()-.5))
        const side=cope?0:(q+i)%2?.12:-.12
        all.push([p.x+t.z*side+(r()-.5)*.05,g+.02+(q+.42)*.82/rows,p.z-t.x*side,yaw+(r()-.5)*.5,w,cope?h*1.25:h*.74,step*(cope?.42:.66)*(1+.3*(r()-.5)),r()])
      }
    }
  }
  const k=shape();k.add(block8(),0xffffff)
  const o=new T.InstancedMesh(k.done(),paint('walls',clock,{tint:mossStone,bump:.5}),all.length),tint=new T.Color()
  all.forEach(([x,y,z,yaw,w,h,l,t],i)=>{
    o.setMatrixAt(i,put(x,y,z,(t-.5)*.22,yaw,(t*7%1-.5)*.24,w,h,l))
    o.setColorAt(i,tint.setHex([0xa39d90,0x8d8a82,0xb3a993,0x97938c][floor(t*4)]))
  })
  o.computeBoundingSphere();show(o,'dry stone walls',true)
}
// A quarried block with uneven corners and one flat bed.
function block8(){
  const g=new T.BoxGeometry(2,2,2),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),e=x*3+y*5+z*7
    p.setXYZ(i,x*(.93+.13*sin(e*1.3)),y*(y>0?.9+.16*sin(e*2.1):1),z*(.92+.12*cos(e*1.7)))
  }
  g.computeVertexNormals();return g
}

// Valley sheep. The neck swings down from the shoulder and the head hangs from
// it, so the lips reach the grass. Every animal keeps its own hours.
export function fleece(clock){
  const m=paint('sheep',clock,{bump:.3,bend:amble,tint:coat}),inner=m.onBeforeCompile
  // Curls are drawn where the wool lies at rest, so they move with the animal.
  m.onBeforeCompile=s=>{inner(s);s.vertexShader='varying vec3 Rest;\n'+s.vertexShader;s.fragmentShader='varying vec3 Rest;\n'+s.fragmentShader}
  return m
}
const amble=`{
    Rest=position;
    float kind=floor(mark.x+.5),id=fract(root.x*.713+root.z*.391),lamb=1.-step(.7,length(instanceMatrix[0].xyz));
    float follow=kind==0.||kind==3.||kind==4.?mark.y:1.,own=step(.99,follow);vec3 q=transformed,n=objectNormal;
    // Dark, cream or brown faces. A few wear grey wool.
    vec3 face=id<.42?${dye(0x3a3038)}:id<.74?${dye(0xf0d9ba)}:${dye(0x94684a)};
    if(kind==0.||kind==4.)vColor.rgb*=fract(id*7.7)<.16?vec3(.3,.25,.24):mix(vec3(1.),vec3(.98,.9,.78),fract(id*5.3));else vColor.rgb*=face;
    // Lambs stand on longer legs, with a bigger head and less wool.
    if(kind==3.)q.y*=1.+.2*lamb;else q.y+=.1*lamb;
    if(kind==0.)q.x*=1.-.14*lamb*(1.-follow);
    vec3 joint=vec3(0.,.96+.1*lamb,.585),shoulder=vec3(0.,.72+.1*lamb,.3);
    q=mix(q,joint+(q-joint)*(1.+.3*lamb),own);
    if(kind==0.)q.xy+=n.xy*.006*sin(time*1.7+id*20.)*(1.-follow);
    float pace=time*(.2+.17*id)+id*40.,eat=smoothstep(-.35,.15,sin(pace)+.35*sin(pace*2.3+id*9.)),chew=time*(7.+2.*id)+id*30.;
    if(kind==1.){float jaw=smoothstep(.5,.85,mark.z)*smoothstep(.1,-.6,mark.w)*step(.25,fract(time*.11+id*3.));q.x+=jaw*.012*sin(chew);q.y-=jaw*.011*(.5+.5*cos(chew));}
    if(kind==2.){float flick=pow(max(0.,sin(time*(.9+id)+mark.w*1.4+id*30.)),22.)*sin(time*31.);q.yz+=mark.y*vec2(.055,-.05)*flick;q.y-=.05*mark.y*mark.y*eat;}
    if(kind==4.)q.x+=mark.w*mark.w*.06*sin(time*13.+id*9.)*smoothstep(.6,.9,sin(time*.8+id*25.));
    // Head up: look about slowly. Head down: nibble.
    float look=(1.-eat)*(.55*sin(time*.37+id*50.)+.3*sin(time*.9+id*17.)),turn=look*(.35*follow+.65*own);
    float nod=-.66*eat+.09*eat*sin(chew*.8)+.06*(1.-eat)*sin(time*1.1+id*9.);
    vec3 d=q-joint;float c=cos(nod*own),s=sin(nod*own);q=joint+vec3(d.x,d.y*c-d.z*s,d.y*s+d.z*c);n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);
    d=q-shoulder;c=cos(turn);s=sin(turn);d=vec3(d.x*c+d.z*s,d.y,d.z*c-d.x*s);n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);
    d+=follow*(1.-eat)*vec3(0.,-.045,-.03);
    float a=follow*eat*1.56;c=cos(a);s=sin(a);q=shoulder+vec3(d.x,d.y*c-d.z*s,d.y*s+d.z*c);n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c);
    if(kind==5.)M.w=id;
    transformed=q;objectNormal=n;vNormal=normalize(normalMatrix*mat3(instanceMatrix)*n);
  }`
const coat=`float kind=floor(M.x+.5),b=V(P*7.3).g;
    if(kind==0.||kind==4.){
      // The seams between the locks are dark and the crowns are clean.
      c*=mix(vec3(.5,.45,.44),vec3(1.12),smoothstep(.12,.85,M.z))*(.9+.18*b);
      vec3 g=Rest*12.5,i=floor(g),o=fract(sin(vec3(dot(i,vec3(12.9,78.2,37.7)),dot(i,vec3(39.3,11.1,83.1)),dot(i,vec3(73.1,52.2,9.1))))*4375.5)-.5,f=fract(g)-.5-.3*o;
      float ring=length(f),near=1.-smoothstep(.1,.4,px*12.5);c*=1.-.2*near*smoothstep(.075,.03,abs(ring-.27))*smoothstep(-.12,.1,f.y*.8+f.x*o.x*2.);c*=1.+.07*near*smoothstep(.27,.1,ring);
      c=mix(c,vec3(.36,.3,.2)*(.3+c),smoothstep(.1,-.7,normalize(N).y)*.45);h=b*.003;
    }else if(kind==5.){
      vec2 e=M.yz;float shut=smoothstep(.985,.997,sin(time*(.8+.5*M.w)+M.w*70.)),lid=step(mix(.62-.25*e.x*e.x,-1.2,shut),e.y);
      vec3 ball=mix(${dye(0xd98a2c)},vec3(.012,.01,.016),smoothstep(.8,.66,length(e*vec2(.95,1.2))));ball=mix(ball,vec3(.02,.015,.02),smoothstep(.82,.92,length(e)));
      ball=mix(ball,vec3(1.),smoothstep(.27,.2,length(e-vec2(.28,.3)))+.6*smoothstep(.16,.1,length(e+vec2(.3,.36))));c=mix(ball,c*.8,lid);
    }else if(kind==6.)c*=.72;
    else if(kind==3.){c*=.8+.35*b;c=mix(c,${dye(0x1d1818)},smoothstep(.79,.83,M.z));}
    else if(kind==2.){c*=.85+.3*b;c=mix(c,${dye(0xe79a8c)},.55*smoothstep(.0,.3,normalize(N).y)*step(.2,M.z)*step(M.z,.8)*step(abs(M.w),1.5));}
    else{
      c*=.82+.34*b;float nose=smoothstep(.72,.9,M.z);c=mix(c,mix(c,${dye(0xe0a898)},.5),nose);
      // Nostrils, then the line of the lips.
      c*=1.-.8*smoothstep(.035,.02,length(vec2((M.z-.915)*.7,(M.w-.18)*.11)));
      c*=1.-.72*smoothstep(.07,.03,abs(M.w+.42-.5*(1.-M.z)))*smoothstep(.66,.72,M.z);
    }`
function flock({ground,trail,clock,mobile},show){
  const r=random(4110)
  const spots=[[6.5,51,4],[1,44,5],[-30,24,6],[22,20,6],[-52,-4,5],[30,-12,5],[58,24,5]],all=[]
  for(const [x,z,n] of spots)for(let i=0,m=0;i<60&&m<(mobile?Math.ceil(n*.7):n+1);i++){
    const u=x+(r()-.5)*11,v=z+(r()-.5)*9
    if(trail(u,v)<1.3||ground(u,v)<3||clearing(u,v)<4.4||hypot(u-altar.x,v-altar.z)<3.6||all.some(([a,b])=>hypot(a-u,b-v)<1.25))continue
    all.push([u,v,r()]);m++
  }
  const up=new T.Vector3(0,1,0),n=new T.Vector3()
  const places=all.map(([x,z,t])=>{
    const s=t*7.3%1<.18?.56+.08*t:.86+.3*t,e=.5
    n.set(ground(x-e,z)-ground(x+e,z),2*e,ground(x,z-e)-ground(x,z+e)).normalize()
    const turn=new T.Quaternion().setFromUnitVectors(up,n).multiply(new T.Quaternion().setFromAxisAngle(up,t*17))
    return new T.Matrix4().compose(new T.Vector3(x,ground(x,z)-.01,z),turn,new T.Vector3(s,s,s))
  })
  const skin=fleece(clock),close=mobile?min(6,places.length):places.length
  const near=new T.InstancedMesh(sheep(mobile?1:2),skin,close);places.slice(0,close).forEach((m,i)=>near.setMatrixAt(i,m))
  near.computeBoundingSphere();show(near,'grazing flock',true)
  if(!mobile)return null
  // A phone draws the six nearest in full and the others with a simple shape.
  const far=show(new T.InstancedMesh(sheep(0),skin,places.length-close),'grazing flock far away',true)
  near.frustumCulled=far.frustumCulled=false
  const order=places.map((_,i)=>i),away=new Float32Array(places.length),seen=new T.Vector3(1e9,0,0)
  const sort=eye=>{
    seen.copy(eye)
    for(let i=0;i<order.length;i++)away[i]=(all[i][0]-eye.x)**2+(all[i][1]-eye.z)**2
    for(let i=1;i<order.length;i++){const k=order[i];let j=i-1;for(;j>=0&&away[order[j]]>away[k];j--)order[j+1]=order[j];order[j+1]=k}
    for(let i=0;i<order.length;i++)i<close?near.setMatrixAt(i,places[order[i]]):far.setMatrixAt(i-close,places[order[i]])
    near.instanceMatrix.needsUpdate=far.instanceMatrix.needsUpdate=true
  }
  sort(near.position)
  return (time,camera)=>{if(camera.position.distanceToSquared(seen)>1.5)sort(camera.position)}
}

// Hawthorns that grew up leaning away from the wind.
function thorns({ground,trail,block,clock,mobile},show){
  const k=shape(),r=random(2207),bark=0x5b4a3c,bend=[[0,-.3,0],[.12,.7,.04],[.02,1.35,.1],[.42,1.95,.06],[.86,2.35,-.04]]
  for(let i=1;i<bend.length;i++)k.rod(bend[i-1],bend[i],.19-.034*(i-1),.19-.034*i,bark,mobile?5:8)
  for(const [a,b] of [[[.02,1.35,.1],[-.5,2.1,.45]],[[.2,1.6,.08],[.5,2.2,-.62]],[[.42,1.95,.06],[.7,2.5,.6]]])k.rod(a,b,.08,.035,bark,mobile?4:6)
  const crowns=[[.75,2.5,0,1,.62,.86],[-.42,2.22,.4,.66,.46,.62],[.5,2.32,-.68,.68,.46,.6],[1.45,2.42,.22,.72,.44,.62],[.6,2.86,.5,.7,.42,.6],[1.85,2.26,-.3,.46,.3,.44]]
  crowns.forEach(([x,y,z,a,b,c],i)=>k.add(blob(1,i+1,.17),[0x56752f,0x638237,0x4c6a2c,0x6f8c3b,0x7b963f,0x5b7a31][i],[1,0,0,0],put(x,y,z,0,i,0,a,b,c)))
  const all=[]
  for(let i=0;i<4000&&all.length<(mobile?11:17);i++){
    const x=(r()-.5)*190,z=r()*165-66
    if(ground(x,z)<6||trail(x,z)<3.4||clearing(x,z)<9||hypot(x-altar.x,z-altar.z)<8||abs(x+4)<17&&z>22||all.some(([u,v])=>hypot(u-x,v-z)<13))continue
    all.push([x,z,.9+r()*.75,-.5+r()]);block(x,z,.3,4)
  }
  const o=new T.InstancedMesh(k.done(),paint('thorn',clock,{bump:.4,
    bend:'if(mark.x>.5){float g=time*1.3+root.x+root.z;transformed.x+=.035*sin(g+position.y*2.)*position.y*.5;transformed.z+=.022*sin(g*1.7+position.x*3.);}',
    tint:`float a=V(P*.62).g,b=V(P*1.9+.2).g,f=V(P*5.1).a;
      if(M.x>.5){
        float rim=dot(normalize(vNormal),normalize(vViewPosition)),far=1.-smoothstep(.02,.12,px);
        if(rim<.66*far*smoothstep(.36,.6,b*.62+f*.4)||far>.2&&b*.6+f*.45<.27)discard;
        c*=(.36+.62*a+.62*b)*mix(vec3(.6,.72,.86),vec3(1.2,1.12,.8),smoothstep(-.5,.9,normalize(N).y));
        c=mix(c,vec3(.93,.9,.84),smoothstep(.62,.72,f*.6+b*.4)*far*.8);h=b*.1+f*.02;
      }else{c*=.5+.6*V(P*vec3(2.,.5,2.)).g+.3*f;h=.05*V(P*vec3(3.,.7,3.)).g;}`}),all.length)
  all.forEach(([x,z,s,t],i)=>o.setMatrixAt(i,put(x,ground(x,z)-.04,z,0,t*.7,0,s)))
  o.computeBoundingSphere();show(o,'hawthorns',true)
}
