import * as T from 'three'
import {random,smooth} from '../route.js'
import {noise} from '../scenery/horizon.js'
import {gates,distance,width,depth} from './network.js'

// One atmosphere shared by the sky, cloud banks, drifting particles and
// scene lights. Radial weights are continuous through every road junction.
export function roadWeather({scene,overland:f,sun,clock}){
  const hemi=scene.children.find(o=>o.isHemisphereLight)
  const tint=new T.Color(0x9bbaff),day=new T.Color(0xffe7bb),ember=new T.Color(0xff946f)
  const blend=f.weather??=new T.Vector4()
  const r=random(426),dots=new T.BufferGeometry(),seed=new Float32Array(590*3)
  for(let i=0;i<seed.length;i++)seed[i]=r()
  dots.setAttribute('position',new T.BufferAttribute(seed,3))
  const haze=new T.Points(dots,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{weather:{value:blend},time:clock,bed:{value:f.bed}},
    vertexShader:`
    uniform vec4 weather;uniform float time;uniform sampler2D bed;
    varying vec3 tint;varying float alpha,angle,petal;
    void main(){
      float night=weather.x,ice=weather.y,fire=weather.z;
      petal=weather.w;
      float phase=position.x*132.758+position.z*57.36;
      angle=phase+time*1.73;
      // Periodic world coordinates keep the particles in place during
      // camera turns. Wrap only outside the visible band.
      vec2 world=position.xz*44.+vec2(.46,.11)*time+vec2(sin(angle*.68),cos(angle*.47))*.44;
      vec2 rel=mod(world-cameraPosition.xz+22.,44.)-22.;
      vec2 xz=cameraPosition.xz+rel;
      vec2 uv=(xz+vec2(${width/2}.,${depth/2}.)+1.)/vec2(${width+2}.,${depth+2}.);
      float base=max(texture2D(bed,uv).r*30.-2.,0.);
      float up=fract(position.y+time*.052),down=fract(position.y-time*.093);
      float y=mix(.45+position.y*4.6+.35*sin(angle),up*8.,fire);
      float fall=max(petal,ice);
      y=mix(y,down*11.,fall);
      vec4 view=viewMatrix*vec4(xz.x,base+y,xz.y,1.);
      gl_Position=projectionMatrix*view;
      float d=length(view.xyz);
      float k=max(max(night,fire),fall);
      float size=.031+.044*petal+.018*ice;
      gl_PointSize=clamp(size*640./max(.2,d),1.,12.);
      alpha=(1.-smoothstep(12.,21.,d))*smoothstep(1.,3.,d)*(.54+.42*sin(angle*.74))*(.31+.69*k);
      alpha*=smoothstep(.04,.62,y)*(1.-smoothstep(8.,10.5,y));
      alpha*=mix(1.,1.-smoothstep(6.3,7.98,y),fire);
      tint=mix(vec3(1.,.86,.43),vec3(.37,1.,.86),night);
      tint=mix(tint,vec3(1.,.32,.06),fire);
      tint=mix(tint,vec3(.9,.97,1.),ice);
      tint=mix(tint,vec3(1.,.57,.72),petal);
    }`,
    fragmentShader:`
    varying vec3 tint;varying float alpha,angle,petal;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      vec2 u=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
      u.x*=1.+petal;
      float glow=1.-smoothstep(.03,1.,dot(u,u));
      gl_FragColor=vec4(tint,alpha*glow);
      #include <colorspace_fragment>
    }`
  }))
  haze.name='High Road motes';haze.frustumCulled=false;scene.add(haze)
  // Each district's share of the sky here. Shares fade smoothly into one
  // another, so night holds between two night districts and nothing jumps.
  const share=new Float32Array(gates.length),night=[0,0,.9,0,0,0,0,1,0,0,0,.92,0,.7]
  return hero=>{
    let near=Infinity,sum=0
    for(let i=0;i<gates.length;i++)near=Math.min(near,share[i]=distance(hero,gates[i]))
    for(let i=0;i<gates.length;i++)sum+=share[i]=Math.exp((near-share[i])/13)
    let dark=0
    for(let i=0;i<gates.length;i++)dark+=(share[i]/=sum)*night[i]
    const ice=share[11],fire=share[8]+share[9]
    blend.set(dark,ice,fire,share[12])
    sun.color.copy(day).lerp(ember,fire*.8).lerp(tint,dark)
    // A strong key and an open, modest sky, so shade has a shape.
    sun.intensity=3.5-dark*1.75-fire*.5
    hemi.intensity=1.16-dark*.3
    return share
  }
}
// Sun of the day districts, and the low sun of the warm ones. Both share the
// compass bearing of the light that casts the shadows.
const heavensCode=`
  const vec3 daySun=vec3(-.644,.624,-.443),lowSun=vec3(-.802,.205,-.561);
  float n(vec2 p){return textureLod(tex,p,0.).r;}
  // Heaped cloud, drawn in compass turns against height. Tops billow, bases sit level.
  float heap(vec2 p){
    float wide=sin(p.x*18.85+1.)*.5+sin(p.x*31.416+4.)*.35+sin(p.x*62.83)*.25;
    float base=.05+.014*sin(p.x*25.13),tall=.07+.24*clamp(wide+.3,0.,.8);
    float d=n(vec2(p.x+.13,p.y*.17))*.56+n(vec2(p.x*3.,p.y*.5+.37))*.27+n(vec2(p.x*7.,p.y*1.2+.71))*.11+.03;
    return d-mix(.365,.82,clamp((p.y-base)/tall,0.,1.4))-.05*step(wide,-.45)-smoothstep(base+.006,base-.018,p.y)*.6;
  }`
export function roadSky({scene,tex,clock,overland,mobile}){
  const weather=overland.weather
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
    uniforms:{tex:{value:tex},time:clock,haze:{value:scene.fog.color},weather:{value:weather}},
    vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader:`varying vec3 ray;uniform sampler2D tex;uniform float time;uniform vec3 haze;uniform vec4 weather;${heavensCode}
    void main(){
      vec3 v=normalize(ray);float h=max(0.,v.y),dusk=smoothstep(.03,.42,haze.r-haze.b)*(1.-weather.x);
      vec3 sun=normalize(mix(daySun,lowSun,dusk));float s=max(dot(v,sun),0.);
      vec3 sky=mix(vec3(.4,.68,.92),vec3(.05,.2,.55),smoothstep(0.,.85,pow(h,.7)));
      vec3 warm=mix(vec3(1.,.5,.2),vec3(.7,.43,.33),smoothstep(.0,.26,h));warm=mix(warm,vec3(.15,.22,.4),smoothstep(.14,.75,h));
      warm=mix(warm,warm*vec3(.85,.45,.55),weather.z);
      sky=mix(sky,warm,dusk);
      sky=mix(haze,sky,smoothstep(-.02,.2,h));
      vec3 glow=mix(vec3(1.,.93,.78),vec3(1.,.55,.22),dusk);
      sky+=glow*(.1*pow(s,5.)+.24*pow(s,42.))*(1.-weather.x);
      sky+=glow*2.2*smoothstep(mix(.9991,.99815,dusk),mix(.9995,.99855,dusk),s)*(1.-weather.x);
      if(weather.x>.001){
        vec3 night=mix(haze,vec3(.012,.017,.075),smoothstep(-.04,.4,h));
        vec2 star=v.xz/(.68+h)*138.;float seed=fract(sin(dot(floor(star),vec2(13.763,87.497)))*5123.39);
        float dot_=1.-smoothstep(0.,.074+.08*seed,length(fract(star)-.5));
        night+=vec3(.86,.94,1.)*dot_*step(.84,seed)*(.79+.21*sin(seed*46.+time*1.3))*smoothstep(.02,.3,h);
        vec2 way=normalize(v.xz+vec2(.00001));float wave=way.x*3.+way.y*1.4;
        float level=.13+.047*sin(wave*2.5+time*.24)+.03*sin(wave*4.-time*.21);
        float bands=textureLod(tex,vec2(wave*.21-time*.013,v.y*.016),1.).r;
        float belt=smoothstep(level-.03,level+.03,h)*exp(-max(h-level,0.)*6.8);
        night+=mix(vec3(.3,.05,.45),vec3(.02,.7,.5),bands)*belt*(.06+.7*weather.y)*(.32+bands);
        float moon=dot(v,normalize(vec3(-.802,.34,-.561)));
        night+=vec3(.81,.92,1.)*(1.1*smoothstep(.9983,.9987,moon)+.2*pow(max(0.,moon),58.));
        sky=mix(sky,night,weather.x);
      }
      // Clouds take light on the side toward the sun and gather it in steps.
      vec2 p=vec2(atan(v.z,v.x)/6.2831853+time*.00025,v.y);
      if(p.y>.01&&p.y<.5){
        float d=heap(p),edge=smoothstep(.0,.028,d);
        if(edge>0.){
          float side=sign(sin(atan(sun.z,sun.x)-atan(v.z,v.x)));
          float lit=d-heap(p+vec2(side*.0042,.02)),deep=d-heap(p+vec2(side*.012,.05));
          float k=.36+.3*smoothstep(-.03,.03,lit)+.34*smoothstep(-.04,.07,deep);
          vec3 shade=mix(vec3(.52,.64,.8),vec3(.5,.38,.47),dusk),light=mix(vec3(1.02,1.,.96),vec3(1.12,.78,.55),dusk);
          vec3 cloud=mix(shade,light,k);
          cloud=mix(cloud,vec3(.55,.3,.32)*(.5+.6*k),weather.z*.7);
          cloud=mix(cloud,vec3(.07,.1,.22)*(.55+k),weather.x);
          cloud+=glow*pow(s,9.)*.4*(1.-smoothstep(.0,.09,d))*(1.-weather.x);
          cloud=mix(haze,cloud,smoothstep(.02,.15,p.y)*.6+.36);
          sky=mix(sky,cloud,edge*mix(.95,.55,weather.x));
        }
      }
      // Thin streaks far above.
      vec2 q=v.xz/(.12+h)+time*.0016;
      float veil=n(q*vec2(.021,.055))*.62+n(q*vec2(.09,.27)+.4)*.38;
      sky=mix(sky,mix(sky,mix(vec3(.93,.96,1.),vec3(1.,.72,.55),dusk),.55*(1.-.8*weather.x)),smoothstep(.5,.74,veil)*smoothstep(.1,.32,h)*.6);
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`})
  const sky=new T.Mesh(new T.SphereGeometry(2,32,20),m)
  sky.name='High Road sky';sky.frustumCulled=false;sky.renderOrder=94;scene.add(sky)

  // Three ranges beyond the water. Each sits deeper in the haze than the last.
  const p=[],c=[],ix=[],turns=mobile?170:300
  for(const [layer,[radius,tall,seed]] of [[690,64,3],[930,132,17],[1240,235,41]].entries())for(let i=0;i<=turns;i++){
    const a=i/turns*Math.PI*2,u=Math.cos(a)*7,w=Math.sin(a)*7
    const ridge=noise(u*.8+seed,w*.8+seed)*.55+(1-Math.abs(2*noise(u*2.3+seed,w*2.3+9)-1))*.33+noise(u*6+seed,w*6)*.16
    const gap=smooth(.2,.55,noise(u*.6+seed*2,w*.6+3)),top=tall*Math.max(.02,ridge*1.35-.32)*(.15+.85*gap)
    for(let j=0;j<4;j++){
      const t=j/3,spur=(noise(u*5+seed,w*5+j*1.7)-.5)*radius*.05*t,R=radius+spur+t*radius*.07
      p.push(Math.cos(a)*R,-6+top*t**.8,Math.sin(a)*R*.9);c.push(layer/2,t*top/tall,noise(u*9+seed,w*9+j))
      if(i&&j){const k=p.length/3-1;ix.push(k-5,k-1,k,k-5,k,k-4)}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('tone',new T.Float32BufferAttribute(c,3));g.setIndex(ix)
  const far=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{haze:{value:scene.fog.color},weather:{value:weather}},
    vertexShader:'attribute vec3 tone;varying vec3 vTone,at;void main(){vTone=tone;at=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vTone,at;uniform vec3 haze;uniform vec4 weather;
      void main(){
        vec3 n=normalize(cross(dFdx(at),dFdy(at)));n*=sign(dot(n,cameraPosition-at));
        float light=smoothstep(-.1,.5,dot(n,normalize(vec3(-.644,.624,-.443))))+.25*(vTone.z-.5);
        vec3 body=haze*mix(vec3(.4,.52,.66),vec3(.66,.74,.84),vTone.x)*(.84+.24*light);
        
        gl_FragColor=vec4(mix(haze,body,smoothstep(.0,.42,vTone.y)*mix(.8,.5,vTone.x)),1.);
        #include <colorspace_fragment>
      }`}))
  far.name='High Road ranges';far.frustumCulled=false;scene.add(far)
}
