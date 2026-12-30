import * as T from 'three'
import {skin,flock} from './nest-drakes.js'
import {fumaroles,vents} from './fumaroles.js'
import {noise} from '../scenery/horizon.js'
import {hatch} from './hatch.js'
const {sin,cos,PI,hypot,abs}=Math,tau=2*PI
const v=(...p)=>new T.Vector3(...p)
const radial=(a,r,y=0)=>v(cos(a)*r,y,sin(a)*r)
const mix=(a,b,f)=>new T.Color(a).lerp(new T.Color(b),T.MathUtils.clamp(f,0,1))
function dice(seed){
  return (a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function add(scene,name,g,mat,shadow=false){
  const o=new T.Mesh(g,mat)
  o.name=name;o.receiveShadow=o.castShadow=shadow;scene.add(o)
  return o
}

// Air low over the lava glows, and the violet zenith drains into it.
const air=`vec3 emberAir(float h){
  vec3 c=mix(vec3(1.,.35,.16),vec3(.29,.06,.206),smoothstep(-.07,.269,h));
  return mix(c,vec3(.024,.021,.112),smoothstep(.13,.75,h));
}`

function sky({scene,clock,tex}){
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
    uniforms:{cloud:{value:tex},time:clock},
    vertexShader:`varying vec3 direction;void main(){
      direction=position;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position.z=gl_Position.w;
    }`,
    fragmentShader:`
    ${air}
    varying vec3 direction;uniform sampler2D cloud;uniform float time;
    float ash(vec2 p){return texture2D(cloud,p*.138).r*.76+texture2D(cloud,p*.47).r*.24;}
    void main(){
      vec3 d=normalize(direction);
      float h=max(.0,d.y);
      vec3 light=normalize(vec3(-.715,.53,-1.));
      float radius=length(d-light);
      float corona=exp(-radius*4.);
      vec3 c=emberAir(h);
      c+=vec3(1.,.47,.19)*corona;
      c+=vec3(1.,.2,.034)*exp(-abs(radius-.092)*48.);
      c=mix(vec3(.068,.019,.097),c,smoothstep(.087,.091,radius));
      c+=vec3(1.9,1.,.62)*(1.-smoothstep(.002,.007,abs(radius-.092)));
      c+=vec3(.61,.26,.18)*pow(max(dot(d,light),0.),4.)*smoothstep(.088,.16,radius);
      vec2 p=d.xz/(h+.085)+time*vec2(.003,-.002);
      float n=ash(p);
      float edge=ash(p*1.015+vec2(.007,0.));
      float wisp=texture2D(cloud,p*.73).r;
      float density=n+.094*wisp-.02*h;
      vec3 shade=mix(vec3(.09,.038,.125),vec3(.64,.17,.19),(1.-smoothstep(.08,.47,h)));
      vec3 smoke=mix(shade,vec3(1.,.48,.21),smoothstep(.04,.143,edge-n)+.47*(1.-smoothstep(.52,.65,density)));
      // Thick hearts, thin combed margins. No cloud ends at a cut edge.
      float strand=texture2D(cloud,p*vec2(.34,.8)+.3).r;
      smoke*=.82+.42*smoothstep(.3,.7,strand)*(1.-.5*smoothstep(.55,.7,density));
      c=mix(c,smoke,.9*smoothstep(.455,.64,density+.11*(strand-.5))*smoothstep(.012,.15,radius));
      c+=vec3(.32,.11,.022)*corona*pow(max(wisp,.01),3.);
      c=mix(vec3(.65,.162,.094),c,smoothstep(-.05,.064,d.y));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })
  const dome=add(scene,'The burning eclipse',new T.SphereGeometry(10,34,15),m)
  dome.frustumCulled=false;dome.renderOrder=100
}

// Three broken walls stand behind each other. Talus, a sheer face, a ledge and
// a second face give the profile, and gullies cut back between the buttresses.
function crater({scene,clock,tex,mobile},pulse){
  const xyz=[],face=[],idx=[],r=dice(7185)
  const around=(a,k,o)=>noise(90+o+cos(a)*k,90+o*1.7+sin(a)*k)
  const ridge=n=>1-abs(2*n-1)
  const falls=[.62,1.31,2.32,3.62,4.5,5.42]
  const profile=[[0,.64],[.13,.725],[.27,.785],[.42,.803],[.6,.823],[.66,.862],[.82,.879],[1,.906],[.72,1.03]]
  const at=t=>{
    const f=t*(profile.length-2),i=Math.min(profile.length-3,Math.floor(f)),k=f-i
    return profile[i].map((q,n)=>q+(profile[i+1][n]-q)*k)
  }
  for(const [layer,[R,n,m,H]] of [[213,mobile?230:430,mobile?10:18,96],[338,mobile?150:270,mobile?6:9,150],[575,mobile?120:200,mobile?4:6,205]].entries()){
    const start=xyz.length/3
    for(let i=0;i<=n;i++){
      const a=tau*i/n,o=layer*13.7
      const mass=around(a,2.1,o),teeth=ridge(around(a,6.3,o+4)),needle=ridge(around(a,19,o+8))
      // Old flows end in sheer steps, so the skyline is cut rather than wavy.
      const rise=(.12+.95*mass+.38*around(a,7.7,o+50))*4.6,tread=Math.floor(rise),drop=T.MathUtils.smoothstep(rise-tread,.62,.9)
      const crest=H*((tread+drop)/4.6*.86+.12*teeth**4+.17*Math.max(0,needle-.55)+.1*(around(a,31,o)-.5)+.05*(around(a,66,o)-.5)+r(-.014,.014))
      const gully=ridge(around(a,8.2,o+21))**2.2,groove=ridge(around(a,27,o+30))**1.6,tilt=.34*(around(a,4.1,o+70)-.5)
      for(let j=0;j<=m;j++){
        const [h0,q]=j===m?profile.at(-1):at(j/(m-1)),h=h0+tilt*sin(PI*Math.min(1,h0))
        const mid=sin(PI*Math.min(1,h*.93+.05))
        const crumble=(noise(a*34+o,h*9+o)-.5)*(j===m?0:1)
        const d=R*q+R*mid*(.12*gully+.03*groove)+R*.02*crumble-(h<.3?R*.045*around(a,14,o+3)*(1-h/.3):0)
        xyz.push(cos(a)*d,-24+(crest+24)*h+H*.03*crumble,sin(a)*d-17*(layer===0))
        const fall=layer?0:Math.max(...falls.map(f=>1-abs(atanWrap(a-f))*R/7))
        face.push(a/tau*[3,5,8][layer],h,layer,Math.max(-1,fall))
        if(i&&j){const k=start+i*(m+1)+j;idx.push(k-m-2,k-1,k,k-m-2,k,k-m-1)}
      }
    }
  }
  function atanWrap(a){return Math.atan2(sin(a),cos(a))}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('face',new T.Float32BufferAttribute(face,4))
  g.setIndex(idx);g.computeVertexNormals()
  const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{rough:{value:tex},time:clock,pulse},
    vertexShader:`attribute vec4 face;varying vec4 rock;varying vec3 at,n;
      void main(){at=position;n=normal;rock=face;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D rough;uniform float time,pulse;varying vec4 rock;varying vec3 at,n;
      ${air}
      // Upright flutes, broken blocks and the thin shadow under each bed.
      float relief(vec2 p){
        return texture2D(rough,p*vec2(3.,.62)).r*.95+texture2D(rough,p*vec2(5.,4.)+.3).r*.42;
      }
      void main(){
        float layer=rock.z,scale=layer<.5?.00226:layer<1.5?.00236:.0022;
        vec2 p=vec2(rock.x,at.y*scale);
        vec3 g=normalize(n);
        vec3 side=normalize(cross(vec3(0.,1.,0.),g)+vec3(1e-4));
        float d=distance(at,cameraPosition),e=.0011+.0000025*d;
        float h=relief(p),hx=relief(p+vec2(e,0.))-h,hy=relief(p+vec2(0.,e))-h;
        float bed=texture2D(rough,vec2(p.x*.5,p.y*7.)).r,zone=texture2D(rough,p*vec2(1.,.8)+.61).r;
        // The arc runs against the side vector, so the slope keeps its sign.
        vec3 k=normalize(g+(side*hx-vec3(0.,1.,0.)*hy)*(.0105/e)*.36+vec3(0.,(bed-.5)*.3,0.));
        vec3 c=mix(vec3(.034,.022,.04),vec3(.2,.098,.078),smoothstep(.3,.72,bed*.7+zone*.4));
        c=mix(c,vec3(.3,.13,.06),smoothstep(.58,.68,zone+.2*(bed-.5))*.6);
        c*=.45+.95*h;
        float dust=smoothstep(.5,.85,k.y+.7*(zone-.5)+.3*(h-.7))*(1.-smoothstep(.72,.93,rock.y));
        c=mix(c,vec3(.235,.15,.14)*(.5+.65*h),dust*.6);
        float nl=dot(k,normalize(vec3(-.64,.62,-.44)));
        float lit=.55*smoothstep(-.02,.13,nl)+.45*smoothstep(.42,.56,nl);
        vec3 light=vec3(3.1,1.72,1.12)*lit+mix(vec3(.78,.24,.15),vec3(.52,.4,.86),.5+.5*k.y);
        c*=light;
        float low=exp(-max(at.y+3.,0.)*.052);
        c+=vec3(.95,.19,.04)*low*(.35+.5*h)*(.8+.6*pulse);
        // Lava finds the gullies and drops in thin, crusted ropes.
        if(rock.w>-.9){
          float run=texture2D(rough,vec2(rock.x*13.,p.y*2.2+time*.0075)).r;
          float braid=rock.w+1.5*(run-.62)-.38*rock.y;
          float hot=smoothstep(.05,.42,braid)*(1.-smoothstep(.74,.86,rock.y));
          c+=vec3(.75,.1,.012)*smoothstep(-.7,.5,rock.w-.4*rock.y)*(1.-rock.y)*.55;
          c=mix(c,mix(vec3(1.15,.13,.012),vec3(2.6,1.1,.26),smoothstep(.2,.75,braid)),hot);
        }
        vec3 ray=(at-cameraPosition)/d;
        float veil=1.-exp(-d*(.00085+.0021*exp(-max(at.y,0.)*.019)));
        float toward=pow(max(0.,dot(normalize(ray.xz),normalize(vec2(-.715,-1.)))),6.);
        vec3 haze=emberAir(max(0.,ray.y*.8+.012))*.8+vec3(.34,.14,.07)*toward;
        c=mix(c,haze,clamp(veil+.13*layer,0.,.93));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
  add(scene,'Cinder cones',g,m)
}

// A seamless tiled field measuring distance to the nearest raft of cooled
// crust. Different channels hold narrow cracks and broad glowing seams.
function fissures(){
  const r=dice(228),n=384,N=12
  const centers=Array.from({length:N*N},()=>[r(.08,.92),r(.08,.92)])
  const data=new Uint8Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*n**-1*N,y=j*n**-1*N,X=Math.floor(x),Y=Math.floor(y)
    let a=9,b=9
    for(let u=X-1;u<=X+1;u++)for(let w=Y-1;w<=Y+1;w++){
      const q=centers[(u+N)%N+N*((w+N)%N)]
      const d=(u+q[0]-x)**2+(w+q[1]-y)**2
      if(d<a){b=a;a=d}else if(d<b)b=d
    }
    data[j*n+i]=Math.round(255*Math.exp(-7.3*(Math.sqrt(b)-Math.sqrt(a))))
  }
  const map=new T.DataTexture(data,n,n,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.needsUpdate=true
  return map
}

function caldera({scene,ground,trail,clock,tex,mobile,sites},pulse){
  const seams=fissures(),cells=mobile?232:344,row=cells+1,salts=vents(ground,trail,sites)
  const g=new T.PlaneGeometry(248,248,cells,cells).rotateX(-PI/2).translate(0,0,-17)
  const p=g.attributes.position,cols=[],idx=[]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=ground(x,z)
    p.setY(i,y)
    let mineral=0
    for(const s of salts)mineral=Math.max(mineral,1-hypot(x-s.x,z-s.z)/(3.7*s.size))
    cols.push(trail(x,z),mineral)
    if(i>=row&&i%row&&Math.max(y,p.getY(i-1),p.getY(i-row),p.getY(i-row-1))>-.28){
      idx.push(i-row-1,i-1,i-row,i-row,i-1,i)
    }
  }
  g.setIndex(idx);g.computeVertexNormals()
  g.setAttribute('land',new T.Float32BufferAttribute(cols,2))
  const terrain=new T.MeshLambertMaterial({map:seams})
  terrain.userData.bump=.7
  terrain.onBeforeCompile=s=>{
    s.uniforms.grit={value:tex};s.uniforms.time=clock;s.uniforms.pulse=pulse
    s.vertexShader='attribute vec2 land;varying vec3 bed;varying vec2 lie;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      bed=position;lie=land;`)
    s.fragmentShader=`varying vec3 bed;varying vec2 lie;uniform sampler2D grit;uniform float time,pulse;
      float gritAt(vec2 p){return texture2D(grit,p).r;}
      `+s.fragmentShader.replace('#include <map_fragment>',`
      vec3 slope=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
      vec2 q=bed.xz;
      float away=length(vViewPosition),close=1.-smoothstep(9.,46.,away);
      float zone=gritAt(q*.0021+.13),mid=gritAt(q*.012),grain=gritAt(q*.09),fine=gritAt(q*.47);
      // Rafts of cooled crust, four metres wide, crazed into smaller plates.
      vec2 w=q+vec2(mid-.5,gritAt(q*.012+.5)-.5)*6.;
      float raft=texture2D(map,w*.021).r,chip=texture2D(map,w*.087+.21).r;
      float smoothFlow=smoothstep(.5,.6,gritAt(q*.0043+.6)+.12*(mid-.5));
      float rope=0.;
      { // Ropy skin, folded by a slow bend. It fades before it can shimmer.
        float bend=dot(q,vec2(.81,.59))*5.4+texture2D(grit,q*.0085,3.).r*30.+texture2D(grit,q*.03,2.).r*5.;
        rope=mix(.5+.5*sin(bend),.5,smoothstep(.22,.8,fwidth(bend)));
      }
      float relief=.62*(1.-smoothstep(.2,.92,raft))+.3*(1.-smoothstep(.15,.9,chip))*(1.-.7*smoothFlow)+.24*rope*smoothFlow+.42*mid+.2*grain;
      vec3 c=mix(vec3(.024,.02,.032),vec3(.088,.068,.078),.75*mid+.75*grain-.28);
      float glass=smoothFlow;
      float clinker=smoothstep(.45,.56,zone+.3*(mid-.5));
      c=mix(c,mix(vec3(.085,.055,.052),vec3(.225,.142,.12),grain),clinker*(1.-.6*smoothFlow));
      c=mix(c,vec3(.29,.078,.034)*(.45+grain),smoothstep(.53,.66,gritAt(q*.0051+.37)+.28*(grain-.5))*.72);
      c*=1.-.6*smoothstep(.3,.85,raft)-.34*smoothstep(.4,.95,chip)*(1.-.6*smoothFlow);
      // Ash settles on the lee of each raft and leaves the high rims bare.
      float drift=smoothstep(.47,.6,gritAt(q*.0034+.71)+.36*(mid-.5)-.14*(relief-.95));
      drift*=smoothstep(.72,.95,slope.y);
      c=mix(c,mix(vec3(.13,.1,.1),vec3(.3,.225,.2),.6*fine+.5*mid),drift*.8);
      // Sheer ground breaks into upright joints, like the shore below.
      float sheer=1.-smoothstep(.52,.74,slope.y+.1*(mid-.5));
      if(sheer>0.){
        float a=atan(q.x,q.y+17.)*39.1521+.5*(mid-.5),lane=abs(fract(a)-.5)*2.,tone=fract(sin(floor(a)*12.9898)*43758.5453);
        float joint=1.-smoothstep(.0,.1,abs(fract(bed.y*.21+tone)-.5));
        float groove=smoothstep(.7,1.,lane)*(1.-smoothstep(.2,.7,fwidth(a)));
        vec3 wall=mix(vec3(.042,.03,.045),vec3(.17,.105,.1),.35*tone+.75*gritAt(vec2(a*.02,bed.y*.021)));
        wall=mix(wall,vec3(.33,.15,.06),smoothstep(.55,.7,gritAt(vec2(a*.004,bed.y*.0052)))*.5)*(1.-.75*groove-.1*joint);
        c=mix(c,wall,sheer);relief=mix(relief,1.-groove*.8+.25*tone,sheer);drift*=1.-sheer;glass*=1.-sheer;
      }
      // Sulphur crowds the vents. A paler skin of salt runs out beyond it.
      float salt=lie.y*1.05+1.25*(mid-.5)+.8*(grain-.5)-.22*(1.-raft);
      float brim=smoothstep(.3,.54,salt),rime=smoothstep(.04,.2,salt)*(1.-brim);
      c=mix(c,vec3(.47,.4,.36)*(.55+.75*fine),rime*.62);
      c=mix(c,mix(vec3(.36,.15,.02),vec3(.7,.5,.1),.8*grain+.7*fine-.25),brim*step(.001,lie.y)*.82);
      // Feet and claws have ground the path to cinder. Its margin stays loose.
      float edge=lie.x+1.5*(mid-.5)+1.05*(grain-.5)+.5*(chip-.4);
      float sand=1.-smoothstep(.72,1.5,edge),verge=(1.-smoothstep(1.2,2.7,edge))*(1.-sand);
      vec3 tread=mix(vec3(.215,.145,.108),vec3(.44,.315,.23),.55*mid+.6*fine);
      tread*=1.-.42*smoothstep(.45,.95,chip)*smoothstep(.25,1.1,lie.x)-.16*smoothstep(.55,.9,raft);
      tread=mix(tread,vec3(.075,.055,.06),step(.665,fine*.62+grain*.42)*.65);
      c=mix(c,c*.45+vec3(.05,.034,.03),verge*.6);
      c=mix(c,tread,sand);
      relief=mix(relief,.55+.3*fine+.2*mid-.16*smoothstep(.45,.95,chip),sand);glass*=(1.-sand)*(1.-drift)*(1.-brim);
      c*=mix(1.,.62+.78*fine,.35+.65*close);
      diffuseColor.rgb=c;
      // Deep joints still hold fire. The elder's breath wakes them outward.
      float ember=smoothstep(.5,.62,gritAt(q*.0047+.24)+.18*(mid-.5)+.2*pulse)*(1.-sand)*(1.-sheer)*(1.-.8*drift);
      float ripple=pulse*(1.-smoothstep(0.,14.,length(q-vec2(0.,-17.))-44.-74.*pulse));
      float breathe=.82+.18*sin(time*.9+mid*21.);
      float core=smoothstep(.83,.975,raft+.1*(grain-.5)),halo=smoothstep(.42,.95,raft);
      vec3 heat=(mix(vec3(1.05,.1,.008),vec3(2.6,.95,.16),core*core)*core+vec3(.34,.03,.004)*halo*halo)*ember*breathe*(1.+2.6*ripple);
      heat+=vec3(1.,.13,.015)*exp(-.52*max(0.,bed.y+1.3*(mid-.5)))*(.45+.8*raft)*(1.+.6*pulse);
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=heat;`)
    .replace('#include <normal_fragment_maps>',`{
        vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,normal),r2=cross(normal,a);
        float det=dot(a,r1),k=.17*(1.-smoothstep(16.,90.,away))*smoothstep(.06,.42,dot(normal,normalize(vViewPosition)));
        normal=normalize(abs(det)*normal-sign(det)*k*(dFdx(relief)*r1+dFdy(relief)*r2));
      }
      #include <normal_fragment_maps>`)
    .replace('#include <opaque_fragment>',`
      #if NUM_DIR_LIGHTS > 0
      { // Fresh flows cool to a skin of black glass.
        vec3 eye=normalize(vViewPosition);
        float spark=max(0.,dot(normal,normalize(eye+directionalLights[0].direction)));
        outgoingLight+=glass*(vec3(.95,.52,.36)*smoothstep(.9,.97,spark)*.16+vec3(.3,.17,.4)*pow(1.-max(0.,dot(normal,eye)),4.)*.22);
      }
      #endif
      #include <opaque_fragment>`)
  }
  const floor=add(scene,'Obsidian path',g,terrain);floor.receiveShadow=true
  const lava=new T.ShaderMaterial({
    uniforms:{web:{value:seams},grit:{value:tex},time:clock,pulse},
    vertexShader:`uniform float time;varying vec3 p;
      void main(){
        p=position;
        p.y+=.071*sin(p.x*.61+p.z*.33-time*1.1)+.046*cos(p.z*.84+time*.8);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform float time,pulse;uniform sampler2D web,grit;varying vec3 p;
      void main(){
        vec2 q=p.xz+vec2(0.,17.);
        float reach=length(q),away=distance(p,cameraPosition);
        vec2 flow=q*.0042+time*vec2(.00042,.00031);
        vec2 bend=vec2(texture2D(grit,flow).r,texture2D(grit,flow.yx*1.23-time*.0006).r)-.5;
        float n=texture2D(grit,q*.013+bend*.22-time*.0009).r,fine=texture2D(grit,q*.071+bend*.4).r;
        // Black rafts ride on the melt. They part where the elder stirs it.
        float raft=texture2D(web,q*.0135+bend*.17+time*.0006).r;
        float craze=texture2D(web,q*.052+bend*.42+time*.0011).r;
        float churn=1.-smoothstep(13.,37.,reach+13.*(n-.5));
        float skin=smoothstep(.36,.52,texture2D(grit,flow*.8+.4).r+.42*(n-.5)-.13*churn-.24*pulse);
        float open=.56+1.05*(n-.5)+.55*(fine-.5)+.16*churn+.2*raft;
        float joint=smoothstep(.42,.97,raft)*.95+smoothstep(.55,1.,craze)*.36+.1*fine;
        float power=mix(open,joint,skin*.94);
        power+=.3*pulse*(.51+.49*sin(reach*.65-time*5.));
        vec3 c=mix(vec3(.026,.014,.022)*(.5+1.5*fine),vec3(.62,.035,.005),smoothstep(.12,.4,power));
        c=mix(c,vec3(1.65,.33,.014),smoothstep(.36,.74,power));
        c=mix(c,vec3(2.3,1.2,.32),smoothstep(.7,1.12,power));
        float fogRadius=length(q-vec2(4.,36.));
        float ice=1.-smoothstep(9.,18.,fogRadius+6.*n);
        c=mix(c,vec3(.11,.67,.94)*(.53+.61*n+.7*craze),smoothstep(.51,.94,pulse)*ice);
        c=mix(c,vec3(.62,.17,.1),smoothstep(70.,330.,away)*.86);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
  add(scene,'Lava lake',new T.PlaneGeometry(530,530,mobile?40:72,mobile?40:72).rotateX(-PI/2),lava)
}

function outcrops({scene,ground,trail,block,sites,tex,clock,mobile},pulse){
  const r=dice(11579),rock=skin(),glow=skin(),beds=[]
  const cinder=0x3b343e,light=0x7d727a,salts=vents(ground,trail,sites)
  // Cooled lava splits into six-sided columns. Faces keep their own corners,
  // so every arris stays crisp and the tops weather at their own slant.
  const up=v(0,1,0)
  function facet(points,color){
    const k=points.map(p=>rock.vertex(p,color))
    for(let i=2;i<k.length;i++)rock.idx.push(k[0],k[i-1],k[i])
  }
  // What was built since "from" stops her where she would touch it: it is cut at the knee,
  // the waist and the shoulder, and the circle goes round those cuts. A sharp corner may
  // stand out a hand's width, less than her own half breadth.
  const height=[]
  function solid(from,slip=.12){
    const pos=rock.position,high=i=>height[i]??=pos[i*3+1]-ground(pos[i*3],pos[i*3+2]),cut=[]
    for(let i=from;i<rock.idx.length;i+=3)for(const h of [.45,.95,1.5])for(let k=0;k<3;k++){
      const a=rock.idx[i+k],b=rock.idx[i+(k+1)%3],s=high(a)-h,t=high(b)-h
      if(s*t<0){const f=s/(s-t);cut.push([pos[a*3]+(pos[b*3]-pos[a*3])*f,pos[a*3+2]+(pos[b*3+2]-pos[a*3+2])*f])}
    }
    if(!cut.length)return
    const [x,z,q]=round(cut);if(q>slip+.1)block(x,z,q-slip)
  }
  function column(foot,radius,h,angle,axis=up,slant=.12,sides=6){
    const u=v(cos(angle),0,sin(angle));u.addScaledVector(axis,-u.dot(axis)).normalize()
    const w=u.clone().cross(axis),lean=r(0,tau),tone=r(.05,.8),chip=Math.min(.16*radius,h*.3)
    const ring=(at,k)=>Array.from({length:sides},(_,i)=>{
      const a=i*tau/sides,q=radius*k
      return foot.clone().addScaledVector(u,cos(a)*q).addScaledVector(w,sin(a)*q)
        .addScaledVector(axis,at+(at>0?radius*slant*cos(a-lean):0))
    })
    // Upright feet go deep enough to meet a steep bank on its low side.
    const low=ring(-radius*(axis.y<.5?.5:1.9),1.03),high=ring(h-chip,1),top=ring(h,.84)
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides,side=mix(cinder,light,tone+r(-.09,.09))
      facet([low[i],high[i],high[j],low[j]],side)
      facet([high[i],top[i],top[j],high[j]],mix(cinder,light,tone+.34))
    }
    facet([...top].reverse(),mix(cinder,light,tone+.16))
    if(axis.y<.5)facet(low,mix(cinder,light,tone+.25))
  }
  function colonnade(p,radius,h,angle,tall){
    const size=Math.max(.24,radius*(tall?.4:.43)),away=hypot(p.x,p.z+17),axis=v(p.x/away*.2+r(-.09,.09),1,(p.z+17)/away*.2+r(-.09,.09)).normalize(),fall=r(0,tau)
    const spots=[[0,0]],from=rock.idx.length
    for(let i=0;i<6;i++)spots.push([1,i*tau/6])
    if(tall)for(let i=0;i<6;i++)spots.push([1.732,(i+.5)*tau/6])
    for(const [n,[d,a]] of spots.entries()){
      if(n>6&&r()<.45)continue
      const q=p.clone().add(radial(a+angle,d*size*1.76))
      q.y=ground(q.x,q.z)
      // One side of the stack has collapsed into steps.
      const crown=h*(n?Math.max(.1,.8-.22*d+.34*cos(a+angle-fall)*d*.6+r(-.14,.12)):1)
      column(q,size*r(.96,1.03),Math.max(size*.5,crown),angle+tau/12,axis,.2)
    }
    // Fallen drums lie where the frost and the heat threw them.
    solid(from)
    if(tall)for(let i=0;i<3;i++){
      const a=r(0,tau),q=p.clone().add(radial(a,radius*r(1.35,1.9)))
      if(trail(q.x,q.z)<2.6)continue
      q.y=ground(q.x,q.z)+size*.5
      const drum=size*r(1.7,3.4),lies=radial(a+r(.8,2.2),1,r(-.1,.16)).normalize();column(q,size*.86,drum,0,lies,.3)
      // One as high as her chest is solid: a row of circles, none of them in the way of a path.
      if(size>.62){const long=drum+size*.43,n=Math.max(1,Math.round(long/(size*1.7)));for(let j=0;j<n;j++){const p=q.clone().addScaledVector(lies,(j+.5)*long/n-size*.43);if(trail(p.x,p.z)>size*.9+1.7)block(p.x,p.z,size*.9)}}
    }
  }
  // A split block: an uneven footprint, a sheared shoulder and a slanted top.
  function boulder(p,radius,h,angle){
    const n=5+Math.floor(r(0,2.99)),bias=r(0,tau),tone=r(0,.62),shift=radial(r(0,tau),radius*r(.05,.3))
    const wobble=Array.from({length:n},()=>r(.78,1.17))
    const ring=(k,y,tilt)=>wobble.map((q,i)=>{
      const a=angle+i*tau/n+.22*sin(i*5+bias)
      return p.clone().add(radial(a,radius*q*k,y+tilt*radius*cos(a-bias))).addScaledVector(shift,Math.max(0,y/h))
    })
    const rows=[ring(1.12,-radius*1.25,0),ring(1,h*r(.42,.6),.24),ring(r(.52,.72),h,.3)]
    for(let k=1;k<3;k++)for(let i=0;i<n;i++){
      const j=(i+1)%n,color=mix(cinder,light,tone+r(-.12,.14)+.1*k)
      facet([rows[k-1][i],rows[k][i],rows[k][j]],color)
      facet([rows[k-1][i],rows[k][j],rows[k-1][j]],color)
    }
    facet([...rows[2]].reverse(),mix(cinder,light,tone+.2))
  }
  function nest(x,z,scale,yaw,eggsOnly=false){
    const y=ground(x,z)
    const a=v(x,y,z),s=scale
    const from=rock.idx.length
    // The clutch rests on a broken stump of columns, cut level by old claws.
    column(a,1.36*s,.6*s,.54,up,0,9)
    for(let j=0;j<13;j++)column(a.clone().add(radial(j*tau/13+.2,1.33*s)),r(.3,.37)*s,r(.24,.6)*s,j,up,.1)
    const top=a.clone().add(v(0,.622*s,0))
    rock.oval(top,1.29*s,.12*s,1.29*s,0x56272b,16,5)
    if(!eggsOnly)beds.push({p:top.clone().add(v(0,.091*s,0)),scale,yaw})
    for(let j=0;j<33;j++){
      const angle=j*2.4,len=r(.51,1.03),w=r(.043,.08)*s
      const path=[]
      for(let i=0;i<5;i++){
        const k=j*.083+i*.69
        path.push(top.clone().add(radial(angle+len*i*.25,s*r(1.07,1.36),s*(.063+(j%5)*.042+.071*sin(k)))))
      }
      rock.tube(path,[.022*s,w,w,w,.021*s],mix(0x4c302d,0xd18240,r()),4)
    }
    solid(from)
    if(eggsOnly)return top
    for(let j=0;j<4;j++){
      const angle=PI/2-yaw+(j-1.5)*.54
      const q=top.clone().add(radial(angle,eggsOnly?.53*s:.85*s,r(.21,.275)*s))
      const size=s*r(.156,.221)
      glow.oval(q,size,size*1.42,size,(t,a)=>mix(0xeb4f19,0xffed99,.21+.74*t+.28*sin(17*t+sin(a*6))),12,9)
    }
    return top
  }
  // Perches are independent of path masks. Their raised tops are also
  // the contact plane used by the feet of each folded-wing adult.
  const nursery=nest(-38,53.6,1.19,1.1,true)
  nest(-77,-11,1.65,1.72)
  const courier=nest(78,-2,1.58,-1.69)
  rock.tube([courier.clone().add(v(-.65,.78,.5)),courier.clone().add(v(-.27,.81,.56))],.076,0xffc481)
  for(const args of [
    [7.8,63,1.23,-.67],[-11,68,1.82,1.16],[-58,-43,1.45,.84],[-77,26,1.97,1.65],
    [52,-72,1.39,-.71],[85,-27,2.18,-1.47],[66,48,1.94,-2.36],[-6,-69,1.49,.19],[27,63,1.44,-2.39]
  ])nest(...args)
  const geyser=v(7,ground(7,-92),-92)
  for(let i=0;i<17;i++){
    const a=i*2.4,height=r(.88,3.77)
    const p=geyser.clone().add(radial(a,r(.74,1.31)))
    column(p,.42,height,a,v(.16*cos(a),1,0).normalize(),.2)
    const crystal=p.clone().add(v(.16*cos(a)*height,height*.73,0))
    glow.tube([crystal,crystal.clone().add(v(.12,.65,0)),crystal.clone().add(v(.16,.81,0))],[.19,.133,.001],
      f=>mix(0xff5805,0xfffd90,f),6)
  }
  block(7,-92,1.81)
  const threshold=sites[4]
  for(const sign of [-1,1]){
    const x=threshold.x+sign*3,z=threshold.z-3.8,p=v(x,ground(x,z),z)
    const path=[]
    for(let j=0;j<=14;j++){
      const f=j/14
      path.push(p.clone().add(v(sign*(.51*sin(PI*f)-1.38*f**3),4.98*f,-.86*f)))
    }
    rock.tube(path,path.map((_,i)=>.54*(1-i/14.11)),f=>mix(0x5d3b2c,0xf3dcab,.12+f*1.1),12)
    for(const j of [1,3,5]){
      const a=path[j],b=path[j+1]
      glow.tube([a.clone().lerp(b,.1),a.clone().lerp(b,.2)],.553*(1-(j+.15)/14.11),0xff7a2c,12)
      rock.tube([a.clone().lerp(b,.3),a.clone().lerp(b,.46)],.585*(1-(j+.38)/14.11),0xa9793f,12)
    }
    block(x,z,.56)
  }
  for(let i=0;i<1050;i++){
    const a=r(0,tau),d=r(48,111),x=cos(a)*d,z=sin(a)*d-17
    const y=ground(x,z),gap=trail(x,z)
    if(y<1||gap<2||hypot(x,z-72)<11||sites.some(p=>hypot(x-p.x,z-p.z)<9)||beds.some(b=>hypot(x-b.p.x,z-b.p.z)<6))continue
    if(salts.some(p=>hypot(x-p.x,z-p.z)<3.6*p.size))continue
    const size=Math.min((gap-1.7)*.47,.23+r()**3*2.48)
    const high=size>1&&gap>6&&d>86
    const h=size*(high?r(1.5,4.4):r(.69,1.82))
    if(high)colonnade(v(x,y,z),size,h,a,true)
    else if(size>.62&&r()<.4)colonnade(v(x,y,z),size,h,a)
    else{const from=rock.idx.length;boulder(v(x,y,z),size,h*.82,a);if(h>.57)solid(from)}
  }
  // The shore of the lake is one long causeway stepping down into the melt.
  for(let k=0;k<5;k++){
    const R=40.4+k*1.72,n=Math.round(tau*R/1.985)
    for(let i=0;i<n;i++){
      const a=(i+.5*(k%2))*tau/n
      const swell=noise(40+cos(a)*4.3,40+sin(a)*4.3)*.62+noise(70+cos(a)*13,70+sin(a)*13)*.38
      if(swell<.37+.05*(4-k)+r(-.05,.05))continue
      const p=radial(a,R+r(-.1,.1),-.5).add(v(0,0,-17)),land=ground(p.x,p.z)
      const h=(swell-.3)*(3.1+2.7*k)+r(-.34,.42)
      if(land>h+.1)continue
      p.y=Math.max(-.7,land-.9);column(p,1.12,h-p.y,-a+PI/6,up,.1)
      // Out in the melt nobody walks. On the bank a stone as high as her waist is one to go round,
      // also from above: whoever steps down onto one would be shut in between its neighbours.
      if(land>.1&&h-land>.8&&trail(p.x,p.z)>2.7)block(p.x,p.z,1)
    }
  }
  const basaltRock=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  basaltRock.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex};s.uniforms.pulse=pulse
    s.vertexShader='varying vec3 crag;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncrag=position;')
    s.fragmentShader='uniform sampler2D grain;uniform float pulse;varying vec3 crag;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 plane=normalize((vec4(vNormal,0.)*viewMatrix).xyz);if(!gl_FrontFacing)plane=-plane;
      vec2 q=abs(plane.y)>.72?crag.xz:abs(plane.x)>abs(plane.z)?crag.zy:crag.xy;
      float mass=texture2D(grain,crag.xz*.0061+crag.y*.004).r,flakes=texture2D(grain,q*.052).r,fine=texture2D(grain,q*vec2(.31,.43)).r;
      // Twigs, horn and shell are warm. Only the cool vertex colours are stone.
      float stone=1.-smoothstep(.12,.36,(vColor.r-vColor.b)/max(vColor.r,.01));
      float cut=texture2D(grain,vec2(q.x*.021,q.y*.34)).r;
      vec3 rockTint=diffuseColor.rgb*(.5+.72*flakes+.5*fine)*(1.-.5*smoothstep(.55,.72,cut)*(1.-step(.72,abs(plane.y))));
      rockTint=mix(rockTint,vec3(.27,.085,.04)*(.4+1.1*flakes),smoothstep(.5,.66,mass+.3*(flakes-.5))*.62);
      float rest=smoothstep(.5,.9,plane.y+.7*(flakes-.5));
      rockTint=mix(rockTint,vec3(.25,.19,.18)*(.55+.8*fine),rest*.66);
      diffuseColor.rgb=mix(diffuseColor.rgb*(.55+.45*flakes+.45*fine),rockTint,stone);
      float shore=exp(-max(0.,crag.y+.25)*1.25)*stone;
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(1.1,.16,.02)*shore*(.35+1.2*flakes)*(1.+pulse);`)
  }
  add(scene,'Basalt columns and rookeries',rock.geometry(),basaltRock,true)
  // Embers inside the shell show through where it is thin.
  const warm=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  warm.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex};s.uniforms.time=clock;s.uniforms.pulse=pulse
    s.vertexShader='varying vec3 crag;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncrag=position;')
    s.fragmentShader='uniform sampler2D grain;uniform float time,pulse;varying vec3 crag;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 ember=diffuseColor.rgb;
      float spots=texture2D(grain,crag.xy*.52+crag.z*.43).r+.35*(texture2D(grain,crag.zy*.19).r-.5),glow=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
      diffuseColor.rgb*=mix(vec3(.42,.2,.13),vec3(.86,.8,.72),smoothstep(.34,.43,spots));
      totalEmissiveRadiance+=ember*vec3(1.,.55,.26)*(.2+.62*glow*glow)*(1.+.16*sin(time*1.6+crag.x+crag.z)+.9*pulse);`)
  }
  add(scene,'Heated shells',glow.geometry(),warm)
  return {beds,nursery}
}

// World-space cinders and hot bubbles. The vents warm when the player calls.
function fire({scene,clock,mobile},pulse){
  const r=dice(32904),xyz=[],coords=[],traits=[],idx=[]
  function particle(p,size,rate,kind){
    const k=xyz.length/3
    for(const [u,w] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      xyz.push(p.x,p.y,p.z);coords.push(u*size,w*size);traits.push(kind,rate,p.x*1.13+p.z*7.73+r(0,0))
    }
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  for(let j=0;j<(mobile?800:1500);j++){
    const p=radial(r(0,tau),r(21,48)).add(v(0,0,-17))
    particle(p,r(.04,.2),r(.05,.25),0)
  }
  for(let j=0;j<20;j++){
    const p=radial(j*2.4,39).add(v(0,0,-17))
    for(let i=0;i<(mobile?26:44);i++)particle(p.clone().add(radial(i*2.4,r(.1,2.61))),r(.04,.17),r(.24,.56),1)
    particle(p.clone().add(v(0,1,0)),12,.024,2)
  }
  for(let i=0;i<74;i++)particle(v(r(6.56,7.54),17.4,r(-92.5,-91.6)),r(.03,.13),r(.2,.49),1)
  const g=new T.BufferGeometry()
  for(const [key,data,n] of [['position',xyz,3],['uv',coords,2],['traits',traits,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,n))
  g.setIndex(idx)
  const m=new T.ShaderMaterial({
    uniforms:{time:clock,pulse},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 traits;varying vec2 disc;varying vec4 heat;varying float lift;uniform float time,pulse;
      void main(){
        vec3 p=position;
        float age=fract(traits.z+time*traits.y);
        float force=sin(age*3.14159);
        vec2 s=uv;
        if(traits.x<.5){
          p.x+=age*7.+1.4*sin(time*1.46+traits.z);
          p.y+=age*(28.+19.*pulse);
          p.z+=sin(age*5.+traits.z);
          heat=vec4(1.,.37,.08,force);
        }else if(traits.x<1.5){
          float h=2.+4.*fract(traits.z*.71)+3.*sin(.53*time+traits.z*.022)+7.*pulse;
          p.y+=max(1.,h)*age*(1.-age)*4.;
          p.x+=age*4.*sin(traits.z);p.z+=age*3.*cos(traits.z);
          s.y*=1.+3.6*abs(1.-2.*age);
          heat=vec4(1.6,mix(.95,.3,age),mix(.3,.03,age),1.-age*age);
        }else heat=vec4(1.,.23,.02,.33+.05*sin(time+traits.z));
        disc=sign(uv);
        // A broad glow thins out before it meets the lake, so no edge shows.
        lift=traits.x<1.5?9.:p.y+s.x*viewMatrix[1][0]+s.y*viewMatrix[1][1];
        vec4 view=viewMatrix*vec4(p,1.);view.xy+=s;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`varying vec2 disc;varying vec4 heat;varying float lift;
      void main(){
        gl_FragColor=vec4(heat.rgb,heat.a*pow(max(0.,1.-dot(disc,disc)),2.)*smoothstep(.1,6.,lift));
        #include <colorspace_fragment>
      }`
  })
  const sparks=add(scene,'Fire fountains',g,m)
  sparks.frustumCulled=false
}

// The smallest circle around points on the ground, near enough: it walks toward the
// farthest one in ever smaller steps.
export function round(points){
  let [x,z]=points[0],far
  for(let i=0;i<120;i++){
    far=points[0];let most=-1
    for(const p of points){const d=(p[0]-x)**2+(p[1]-z)**2;if(d>most){most=d;far=p}}
    x+=(far[0]-x)/(i+2);z+=(far[1]-z)/(i+2)
  }
  return [x,z,points.reduce((m,p)=>Math.max(m,hypot(p[0]-x,p[1]-z)),0)]
}
export function build(world){
  const {scene,prompt}=world
  const pulse={value:0}
  sky(world)
  crater(world,pulse)
  caldera(world,pulse)
  const {beds,nursery}=outcrops(world,pulse)
  fire(world,pulse)
  fumaroles(world,pulse)
  const animate=flock(world,beds)
  const visitShell=hatch(world,nursery)
  const rim=new T.DirectionalLight(0xaccfff,1.78)
  rim.position.set(45,67,64)
  scene.add(rim)
  const heat=new T.PointLight(0xff692b,1350,95,2)
  heat.position.set(0,8,12)
  scene.add(heat)
  let called=-99
  return (time,camera,ride,hero)=>{
    const elapsed=time-called
    const answer=elapsed<7?sin(PI*elapsed/7)**2:0
    pulse.value=answer
    animate(time,answer)
    heat.intensity=1350+2200*answer+130*sin(time*2.59)
    if(ride){
      const t=time-ride.since
      const close=ride.deck,aspect=Math.min(1,camera.aspect)
      const a=close?.33*sin(t*.119)+.096-ride.turn:t*.091-ride.turn
      const distance=close?40+26*sin(a)**4+18*(1-aspect):85+9*(1-aspect)
      const height=close?54+21*(ride.lift-.52)+2.3*sin(t*.33):63+40*(ride.lift-.52)+5*sin(t*.3)
      camera.position.set(sin(a)*distance,height,-17+cos(a)*distance)
      camera.lookAt(close?-2:0,close?54:32,-17+(close?13:0))
    }else if(hero&&elapsed>7&&hypot(hero.x,hero.z+17)<95){
      prompt?.('Call the dragons',()=>{called=time;world.roar?.()},[hero.x+(0-hero.x)*.35,world.ground(hero.x,hero.z)+6.5,hero.z+(-17-hero.z)*.35])
    }
    visitShell(time,hero,ride)
  }
}
