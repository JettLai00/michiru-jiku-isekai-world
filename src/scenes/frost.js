// Scene art layer. See docs/scene-contract.md for the rules each export follows.
import * as T from 'three'
import {random} from '../route.js'
import {workshop,dress,noise3} from '../realms/frost.js'

const {PI,sin,cos,hypot,min,max}=Math,tau=2*PI
export const look={exposure:.76,glow:.1,saturation:1.05,chroma:.97}
export const shots=[
  // Arrival: over Michiru's shoulder, through the lamps and out above the ice.
  {seconds:8,fov:54,camera:[[6.8,23.4,78.2],[2.9,24.2,74],[-1.4,28,66],[-3,33,52]],look:[[-2,24,40],[-4,30,-60],[-5,33,-150]]},
  // Skim the black ice along the lantern road, under the aurora.
  {seconds:10,fov:58,rider:[[6,3.2,40],[3.4,2.1,16],[-4.4,2,-16],[-8,2.3,-46],[-5,4.6,-72]],camera:{side:2.7,up:.35,back:5,swing:-4.6},look:[[1,8,-60],[-5,22,-130],[-5,38,-160]]},
  // Past the rose window, with the keep behind her.
  {seconds:9,fov:50,rider:[[-58,16,-84],[-34,27,-100],[-4,38,-106],[30,49,-100],[58,60,-78]],camera:{side:6.4,up:-.7,back:-3.4,swing:1.8},look:'rider'},
  // Climb the eastern cataract to the brink.
  {seconds:9,fov:52,camera:[[50,5,-44],[60,20,-58],[62,48,-62],[46,82,-50]],look:[[92,10,-104],[98,34,-108],[96,66,-110],[20,58,-150]]}
]

// The road over the ice leaves the foot of the bluff and winds to the stair.
const road=t=>[7*sin(t*4.4+.55)-5*t,44-131*t]

export function enrich(world){
  const {scene,clock,ground,trail,block,mobile,tex}=world,r=random(60311),group=new T.Group()
  group.name='Winter road';scene.add(group)
  const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const craft=workshop(),ice=workshop(),lit=workshop(),lamps=[]
  const ink=0x2b2430,oak=0x6b4a38,pale=0x8d6a50,brass=0xd79a56,snow=0xeef5ff,iron=0x3a4152

  // Lantern posts, each frozen into a collar of drift.
  const pairs=mobile?8:11
  for(let i=0;i<pairs*2;i++){
    const side=i%2?1:-1,t=(Math.floor(i/2)+.12*side)/(pairs-.5),[x0,z0]=road(t),[x1,z1]=road(t+.01)
    const l=hypot(x1-x0,z1-z0),w=3.5+.5*r(),x=x0+side*w*(z0-z1)/l,z=z0-side*w*(x0-x1)/l
    if(ground(x,z)>-1.5)continue
    const lean=(r()-.5)*.11,h=1.75+.3*r(),top=[x+lean*h,h,z+lean*.6*h],arm=[top[0]-side*.42,h-.02,top[2]]
    craft.rod(oak,[x,-.2,z],top,.075,7,.055)
    craft.rod(oak,[top[0]+side*.1,h-.09,top[2]],arm,.038,5,.03)
    craft.rod(ink,[top[0]-side*.02,h-.42,top[2]],[top[0]-side*.26,h-.07,top[2]],.022,4)
    craft.mound(x,-.03,z,.62+.3*r(),.24+.14*r(),r()*6);craft.mound(top[0],h-.02,top[2],.1,.09,0)
    const [u,,v]=arm,y=h-.52
    craft.rod(ink,[u,h-.04,v],[u,y+.33,v],.009,4)
    for(const [dy,a,b,d,c] of [[-.03,.115,.1,.035,iron],[.235,.135,.035,.095,iron],[.33,.12,.02,.035,snow]])craft.pillar(c,u,y+dy,v,a,d,b,6)
    if(!mobile)for(let j=0;j<3;j++)craft.rod(brass,[u+.092*sin(j*tau/3),y,v+.092*cos(j*tau/3)],[u+.092*sin(j*tau/3),y+.24,v+.092*cos(j*tau/3)],.009,4)
    lit.pillar(0xffdf9c,u,y+.01,v,.074,.22,.066,6)
    lamps.push([u,y+.12,v,1]);block(x,z,.12,2.2)
  }
  // Plates that met and buckled. The upturned edges are clear to the core.
  for(const [ax,az,bx,bz,n] of [[-60,4,-26,-34,58],[27,-10,66,-36,50],[-52,-78,-28,-92,18],[20,-86,44,-79,18]]){
    const count=Math.round(n*(mobile?.55:1))
    for(let i=0;i<count;i++){
      const t=(i+r()*.8)/count,bow=sin(t*PI)*7+(noise3(t*9,az,2)-.5)*7,l=hypot(bx-ax,bz-az)
      const x=ax+(bx-ax)*t-(bz-az)/l*bow+(r()-.5)*2.2,z=az+(bz-az)*t+(bx-ax)/l*bow+(r()-.5)*2.2
      if(ground(x,z)>-1.2)continue
      const swell=.45+.55*sin(t*PI),s=(.7+2.2*r()*r()+.5*r())*swell,turn=Math.atan2(bx-ax,bz-az)+(r()<.5?0:PI)+(r()-.5)*1.1
      slab(ice,x,-.22*s,z,s,.24+.3*r(),turn,.45+.75*r(),r)
      if(i%2===0)craft.mound(x+.8*sin(turn),-.05,z+.8*cos(turn),1.2+1.7*r(),.2+.42*s*r(),r()*6)
    }
  }
  sled(craft,lit,lamps,ground,block,trail)
  skiff(craft,ground,r)

  const solid=(kit,name,material)=>{const m=kit.finish(group,name,material);m.castShadow=!material.isMeshBasicMaterial;return m}
  const timber=new T.MeshLambertMaterial({vertexColors:true});timber.userData.bump=.6
  solid(craft,'Winter road • posts, sled and skiff',timber)
  const clear=new T.MeshLambertMaterial({vertexColors:true})
  if(tex)dress(clear,'slab',{
    uniforms:{grainTex:{value:tex}},varying:'varying vec3 slabP,slabN;',vertex:'slabP=position;slabN=normal;',head:'uniform sampler2D grainTex;',
    color:`
      vec3 sV=normalize(cameraPosition-slabP),sN=normalize(slabN),core=slabP-sV*.5;
      float seen=abs(dot(sN,sV)),veil=texture2D(grainTex,core.xz*.05+core.y*.043).r,rime=texture2D(grainTex,slabP.xz*.11+slabP.y*.07).r;
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.35,.8,.95),vec3(.72,.88,.96),smoothstep(.42,.72,veil)*.75);
      float dusted=smoothstep(.5,.85,sN.y+(rime-.5)*.9);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.95,1.),dusted);
      totalEmissiveRadiance+=(1.-dusted)*(vec3(.008,.08,.1)*(1.1-seen)+vec3(.12,.24,.27)*pow(1.-seen,3.));`
  })
  clear.userData.bump=.3
  solid(ice,'Winter road • buckled plates',clear)
  solid(lit,'Winter road • flames',new T.MeshBasicMaterial({vertexColors:true}))
  halos(group,lamps,clock,still)
  frostSmoke(group,clock,tex,mobile)
  return null
}

// One broken plate: an uneven polygon with bevelled, tilted faces.
function slab(k,x,y,z,s,thick,turn,tilt,r){
  const n=5+Math.floor(r()*3),rim=[]
  for(let i=0;i<n;i++){const a=(i+.55*r())*tau/n,d=s*(.68+.42*r());rim.push([d*sin(a),d*cos(a)*.8])}
  const put=(u,h,w)=>{
    const Y=h*cos(tilt)+(w+s*.55)*sin(tilt),W=w*cos(tilt)-h*sin(tilt)
    return [x+u*cos(turn)+W*sin(turn),y+Y,z-u*sin(turn)+W*cos(turn)]
  }
  const mid=put(0,thick,0),low=put(0,0,0)
  for(let i=0;i<n;i++){
    const [a,b]=rim[i],[c,d]=rim[(i+1)%n],A=put(a,thick*.8,b),B=put(c,thick*.8,d),C=put(a*.9,thick,b*.9),D=put(c*.9,thick,d*.9),E=put(a*.96,0,b*.96),F=put(c*.96,0,d*.96)
    k.facet(0xc9ebf5,C,D,mid);k.facet(0xe6f7fc,A,B,D,C);k.facet(0x86cfe0,E,F,B,A);k.facet(0x4a9dbc,F,E,low)
  }
}
// The keeper's sled, unloaded beside the overlook.
function sled(k,lit,lamps,ground,block,trail){
  const X=4.1,Z=71.35,turn=-2.2,rim=.34
  if(trail(X,Z)<1.4)return
  const base=[-1,-.5,0,.5,1].map(t=>ground(X+t*sin(turn),Z+t*cos(turn))),pitch=(base[4]-base[0])/2,floor=max(...base.map((h,i)=>h-pitch*(i/2-1)))-.012
  const P=(u,h,w)=>[X+u*cos(turn)+w*sin(turn),floor+h+pitch*w,Z-u*sin(turn)+w*cos(turn)]
  const oak=0xa0714e,dark=0x7a5644,pale=0xc0946a,wool=0xb03a48,cream=0xf0e2cb
  for(const s of [-1,1]){
    const line=[[-.95,.035],[-.5,.02],[.45,.02],[.8,.06],[1.02,.2],[1.1,.38],[1.02,.5]]
    for(let i=0;i<line.length-1;i++)k.rod(dark,P(s*rim,line[i][1],line[i][0]),P(s*rim,line[i+1][1],line[i+1][0]),.026,6)
    for(const w of [-.7,-.05,.55])k.rod(oak,P(s*rim,.03,w),P(s*rim*.86,.27,w),.022,5)
    k.rod(oak,P(s*rim*.86,.28,-.92),P(s*rim*.86,.28,.72),.024,6)
    k.rod(oak,P(s*rim*.86,.28,-.86),P(s*rim*.8,.86,-1.04),.02,6)
  }
  for(const w of [-.7,-.05,.55])k.rod(oak,P(-rim*.95,.24,w),P(rim*.95,.24,w),.022,5)
  for(let i=-2;i<=2;i++){const a=P(i*.115,.315,-.1);k.box(i%2?pale:oak,...a,.098,.022,1.62,turn)}
  k.rod(pale,P(-.31,.86,-1.04),P(.31,.86,-1.04),.022,6);k.rod(dark,P(-rim,.5,1.02),P(rim,.5,1.02),.022,6)
  // Split logs under a wool blanket, lashed down.
  for(const [u,h,w] of [[-.16,.4,.08],[.02,.41,.05],[.19,.4,.1],[-.07,.55,.07],[.11,.55,.04]]){
    k.rod(0x94705c,P(u,h,w-.36),P(u,h,w+.36),.088,8);k.rod(cream,P(u,h,w+.355),P(u,h,w+.366),.074,8)
  }
  const fold=(t,w)=>P(-.33+.66*t,.35+.36*sin(PI*min(1,max(0,.06+t*.88)))+.012*sin(w*19),w)
  for(let i=0;i<8;i++)for(const [a,b,c] of [[-.18,-.08,wool],[-.08,-.03,cream],[-.03,.1,wool]])k.facet(c,fold(i/8,a),fold(i/8,b),fold((i+1)/8,b),fold((i+1)/8,a))
  for(const w of [-.22,.18])for(let i=0;i<7;i++){const q=t=>P(-.31+.62*t,.33+.34*sin(PI*(.06+t*.88)),w);k.rod(0xb79a72,q(i/7),q((i+1)/7),.012,4)}
  k.mound(...P(0,.6,.24),.21,.09,1);k.mound(...P(.02,-.05,-.75),.8,.15,2)
  // A small lamp hangs from the handle.
  const [x,y,z]=P(.31,.55,-1.05)
  k.rod(dark,[x,y+.3,z],[x,y+.2,z],.008,4);k.pillar(0x3a4152,x,y-.02,z,.07,.025,.06,6);k.pillar(0x3a4152,x,y+.15,z,.085,.07,.02,6)
  lit.pillar(0xffdf9c,x,y,z,.05,.15,.045,6);lamps.push([x,y+.08,z,.55])
  // Skis stand in the drift behind it.
  for(const [u,a] of [[-.62,.07],[-.5,-.05]]){
    const f=P(u,0,-.5),g=ground(f[0],f[2])
    for(let i=0;i<6;i++){const q=t=>[f[0]+a*t+(t>.85?(t-.85)*.5:0),g-.2+1.95*t,f[2]+.1*a*t];k.rod(i%2?0x9b3a3f:0xb06a3c,q(i/6),q((i+1)/6),.024,4,.024)}
  }
  k.mound(...(([a,,b])=>[a,ground(a,b)-.04,b])(P(-.56,0,-.5)),.36,.16,0)
  block(X,Z,.78)
}
// A ferryman's skiff that the ice closed on, heeled over and full of snow.
function skiff(k,ground,r){
  const X=12.5,Z=34,turn=.7,heel=.2
  if(ground(X,Z)>-1.5)return
  const P=(u,h,w)=>{const U=u*cos(heel)-h*sin(heel),H=h*cos(heel)+u*sin(heel);return [X+U*cos(turn)+w*sin(turn),H-.1,Z-U*sin(turn)+w*cos(turn)]}
  const hull=(t,a,skin)=>{
    const b=.78*Math.pow(max(0,1-Math.pow(Math.abs(t*1.02-.08),2.6)),.7)-skin,sheer=.66+.3*t*t
    return P(max(0,b)*sin(a),sheer-(sheer-.04-skin)*Math.pow(max(0,cos(a)),.7),t*2.15*(1-.02*skin))
  }
  const n=14,m=6
  for(let i=0;i<n;i++)for(let j=-m;j<m;j++){
    const t=i/n*1.96-.98,v=(i+1)/n*1.96-.98,a=j*PI/2/m,b=(j+1)*PI/2/m,strake=j<0?-j-1:j,c=strake>4?0x9b4038:strake%2?0x6a4a3b:0x765443
    k.facet(c,hull(t,a,0),hull(v,a,0),hull(v,b,0),hull(t,b,0))
    if(strake>1)k.facet(0x4d382f,hull(t,b,.045),hull(v,b,.045),hull(v,a,.045),hull(t,a,.045))
  }
  for(const s of [-1,1])for(let i=0;i<n;i++)k.rod(0xa77b55,hull(i/n*1.96-.98,s*PI/2,.01),hull((i+1)/n*1.96-.98,s*PI/2,.01),.034,5)
  for(const w of [-.9,.35])k.rod(0x8b6549,P(-.66,.5,w),P(.66,.5,w),.06,5)
  k.mound(...P(-.05,.2,-.1),.62,.3,1);k.mound(...P(.1,.2,.95),.5,.24,2)
  k.rod(0x9a7554,P(.25,.62,-1.5),P(1.25,.05,.9),.026,6);k.rod(0x9a7554,P(1.25,.05,.9),P(1.42,-.06,1.35),.07,5,.05)
  for(let i=0;i<9;i++){const a=i*tau/9;k.mound(X+1.15*sin(a)+.9*sin(turn)*(i%3-1),-.05,Z+1.15*cos(a)+1.5*cos(turn)*(i%3-1),.7+.7*r(),.14+.2*r(),a)}
}
// Repeat a few quads for every place, and give each corner that place's data.
function cards(corners,name,size,places){
  const g=new T.BufferGeometry(),n=corners.length/3,pos=[],data=[],idx=[]
  places.forEach((p,i)=>{
    pos.push(...corners)
    for(let j=0;j<n;j++)data.push(...p)
    for(let j=0;j<n;j+=4)idx.push(...[0,1,2,0,2,3].map(k=>k+j+i*n))
  })
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute(name,new T.Float32BufferAttribute(data,size));g.setIndex(idx)
  return g
}
// Three soft cards for every flame: the glow, its pool on the ground and,
// over ice, a long reflection that points at the viewer.
function halos(group,lamps,clock,still){
  const g=cards([0,1,2].flatMap(k=>[-1,-1,k,1,-1,k,1,1,k,-1,1,k]),'lamp',4,lamps)
  const m=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:{t:still?{value:0}:clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec4 lamp;uniform float t;varying vec3 q;varying float power;
      void main(){
        q=position;vec3 at=lamp.xyz;bool ice=lamp.y<3.;
        float flick=.9+.1*sin(t*7.+lamp.x*3.)*sin(t*4.3+lamp.z);
        power=flick*lamp.w*exp(-distance(cameraPosition,at)*.0045);
        vec2 way=normalize(cameraPosition.xz-at.xz+1e-4);
        vec4 eye;
        if(position.z<.5){eye=viewMatrix*vec4(at,1.);eye.xy+=position.xy*1.15*lamp.w;eye.z+=.12;}
        else if(position.z<1.5){eye=viewMatrix*vec4(at.x+position.x*3.4,.035,at.z-position.y*3.4,1.);if(!ice)power=0.;}
        else{
          // Mirror distance along the ground, stretched by the grain of the ice.
          float far=length(cameraPosition.xz-at.xz),spot=far*at.y/(at.y+max(cameraPosition.y,.4));
          vec2 p=at.xz+way*(spot+position.y*min(spot*.8+.25,3.4))+vec2(way.y,-way.x)*position.x*.24;
          eye=viewMatrix*vec4(p.x,.045,p.y,1.);if(!ice)power=0.;
        }
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`varying vec3 q;varying float power;
      void main(){
        float d=max(0.,1.-dot(q.xy,q.xy)),a=q.z<.5?pow(d,4.)*.55:q.z<1.5?d*d*d*.3:pow(d,2.)*.6;
        gl_FragColor=vec4(vec3(1.,.47,.13)*a*power,1.);
        #include <colorspace_fragment>
      }`}))
  m.frustumCulled=false;m.renderOrder=2;m.name='Winter road • lamplight';group.add(m)
}
// Cold air pools where the falls and the stair meet the ice.
function frostSmoke(group,clock,tex,mobile){
  if(!tex)return
  const spots=[[-91,-80,34],[94,-104,40],[-5,-84,40],[-44,-118,30],[42,-118,30],[-122,-28,30],[122,-50,30],[-70,-104,26],[72,-108,26]].slice(0,mobile?5:9)
  const g=cards([-1,0,0,1,0,0,1,1,0,-1,1,0],'spot',3,spots)
  const m=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:{t:clock,tex:{value:tex}},transparent:true,depthWrite:false,
    vertexShader:`attribute vec3 spot;varying vec2 q;varying float seed,fade;
      void main(){
        q=position.xy;seed=spot.x*.13;
        vec3 at=vec3(spot.x,0.,spot.y);vec2 away=cameraPosition.xz-at.xz;float d=length(away);away/=max(d,.1);
        at.xz+=vec2(away.y,-away.x)*position.x*spot.z;at.y=.05+position.y*spot.z*.27;
        fade=smoothstep(22.,60.,d);gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader:`varying vec2 q;varying float seed,fade;uniform float t;uniform sampler2D tex;
      void main(){
        float a=texture2D(tex,vec2(q.x*.045+seed+t*.0011,q.y*.026-t*.0007)).r,b=texture2D(tex,vec2(q.x*.12+seed-t*.0016,q.y*.07)).r;
        float body=smoothstep(.3,.78,a*.7+b*.3)*pow(clamp(1.-q.y,0.,1.),1.6)*smoothstep(0.,.09,q.y)*(1.-smoothstep(.45,1.,abs(q.x)));
        gl_FragColor=vec4(.3,.42,.58,body*.5*fade);
        #include <colorspace_fragment>
      }`}))
  m.frustumCulled=false;m.renderOrder=1;m.name='Frost smoke';group.add(m)
}
