import * as T from 'three'
import {dither} from './volume.js'
import {SHOCKS,shockGLSL,placeShocks} from './glow.js'

// A camera rather than a pen. The scene is kept in high dynamic range so a
// flame or the sun can really be brighter than the page, then exposed once.
const vertexShader='varying vec2 at,vAt;void main(){at=vAt=position.xy*.5+.5;gl_Position=vec4(position,1.);}'
const head='varying vec2 at;uniform sampler2D source;uniform vec2 pixel;\n'
// Thirteen taps on the way down and a tent on the way up give a wide, stable
// glow with no visible squares.
const down=head+`uniform float first,hasMagic,dim;uniform sampler2D magic;
  vec3 tap(vec2 d){
    vec3 c=texture2D(source,at+d*pixel).rgb;
    // One broken pixel must never spread through the glow.
    c=c.r+c.g+c.b<1e4?clamp(c,0.,24.):vec3(0.);
    if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.72,1.5,l)/(1.+l*.12);
      // Spells glow more than the land does.
      if(hasMagic>.5){vec4 m=texture2D(magic,at+d*pixel);m=m.r+m.g+m.b<1e4?clamp(m,0.,24.):vec4(0.);c=c*(1.-min(m.a,1.))*(1.-dim)+m.rgb*1.9*smoothstep(.2,1.5,max(m.r,max(m.g,m.b)))/(1.+max(m.r,max(m.g,m.b))*.16);}
    }
    return c;
  }
  void main(){
    vec3 c=tap(vec2(0.))*.125;
    c+=(tap(vec2(-1.,1.))+tap(vec2(1.,1.))+tap(vec2(-1.,-1.))+tap(vec2(1.,-1.)))*.125;
    c+=(tap(vec2(-2.,2.))+tap(vec2(2.,2.))+tap(vec2(-2.,-2.))+tap(vec2(2.,-2.)))*.03125;
    c+=(tap(vec2(0.,2.))+tap(vec2(0.,-2.))+tap(vec2(2.,0.))+tap(vec2(-2.,0.)))*.0625;
    gl_FragColor=vec4(c,1.);
  }`
const up=head+`void main(){
    vec2 d=pixel;
    vec3 c=texture2D(source,at).rgb*4.;
    c+=(texture2D(source,at+vec2(d.x,0.)).rgb+texture2D(source,at-vec2(d.x,0.)).rgb+texture2D(source,at+vec2(0.,d.y)).rgb+texture2D(source,at-vec2(0.,d.y)).rgb)*2.;
    c+=texture2D(source,at+d).rgb+texture2D(source,at-d).rgb+texture2D(source,at+vec2(d.x,-d.y)).rgb+texture2D(source,at+vec2(-d.x,d.y)).rgb;
    gl_FragColor=vec4(c/16.,1.);
  }`
const depthTools=`uniform sampler2D depthField;uniform float near,far;
  float range(vec2 p){float z=texture2D(depthField,p).r;return near*far/(far*(1.-z)+near*z);}
`
const contact=head+depthTools+dither+`uniform vec2 lens;
  vec3 place(vec2 p){float r=range(p);return vec3((p*2.-1.)*lens*r,-r);}
  void main(){
    vec3 p=place(at);
    if(-p.z>170.){gl_FragColor=vec4(1.);return;}
    // Choose the shorter neighbour on each axis to respect silhouettes.
    vec3 l=p-place(at-vec2(pixel.x,0.)),r=place(at+vec2(pixel.x,0.))-p,b=p-place(at-vec2(0.,pixel.y)),t=place(at+vec2(0.,pixel.y))-p;
    vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
    float reach=mix(.34,2.6,smoothstep(3.,60.,-p.z)),spin=grainAt(gl_FragCoord.xy)*6.283,dark=0.;
    for(int i=0;i<11;i++){
      float f=(float(i)+.6)/11.,a=spin+float(i)*2.4;
      vec2 q=at+vec2(cos(a),sin(a))*f*reach/(lens*-p.z*2.);
      vec3 v=place(q)-p;float d2=dot(v,v);
      dark+=max(0.,dot(v,n)-.012-.0022*-p.z)/(d2+.02)*max(0.,1.-d2/(reach*reach))*reach*.55;
    }
    gl_FragColor=vec4(vec3(clamp(1.-dark/11.*2.1,0.,1.)),1.);
  }`
const develop=head.replace('varying vec2 at','varying vec2 vAt')+depthTools+dither+`
  uniform sampler2D bloom,shade,volume;uniform vec2 half_;uniform float toonPower;uniform vec3 shadowDye;uniform float shading,hasVolume,exposure,glow,saturation,time;
  uniform vec3 lift,gain,sunSpot,shaft;
  uniform sampler2D magic;uniform float hasMagic,dim;
  ${shockGLSL}
  vec3 film(vec3 x){
    // A long shoulder keeps cloud and flame texture, a short toe keeps night open.
    x*=exposure;return (x*(2.38*x+.045))/(x*(2.27*x+.66)+.115);
  }
  float blurShade(vec2 at){
    float z=range(at),sum=0.,w=0.;
    for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){
      vec2 q=at+(vec2(float(i),float(j))-.5)*half_;
      float k=exp(-abs(range(q)-z)*5./(1.+.05*z));sum+=texture2D(shade,q).r*k;w+=k;
    }
    return w>.001?sum/w:1.;
  }
  // Depth is affine across a plane, so opposite taps cancel its slope and
  // leave the silhouette. Lines thin out with distance and on bright paint.
  float contour(vec2 at,float z,vec4 o){
    vec4 d=vec4(texture2D(depthField,at+o.xy).r,texture2D(depthField,at-o.xy).r,texture2D(depthField,at+o.zw).r,texture2D(depthField,at-o.zw).r)-texture2D(depthField,at).r;
    d*=z/near;vec2 ridge=d.xz+d.yw;
    return smoothstep(.014,.07,max(ridge.x,ridge.y));
  }
  void main(){
    vec2 at=vAt;
    vec3 bend=vec3(0.);
    if(shocking>.5){bend=bent(vAt);at-=bend.xy;}
    vec3 c=texture2D(source,at).rgb;
    if(bend.z>.0005){c.r=texture2D(source,at-bend.xy*.22).r;c.b=texture2D(source,at+bend.xy*.22).b;}
    float z=range(at),l=max(c.r,max(c.g,c.b));
    c*=mix(1.,blurShade(at),shading*.92*(1.-smoothstep(.55,1.6,l))*(1.-smoothstep(90.,170.,z)));
    if(toonPower>.3){
      float line=contour(at,z,vec4(pixel.x,0.,0.,pixel.y))*.72+contour(at,z,vec4(pixel,-pixel.x,pixel.y))*.28;
      float pen=(.03+.56*toonPower*toonPower)*(1.-smoothstep(20.,230.,z))*(1.-.6*smoothstep(.5,1.4,l));
      c=mix(c,mix(c*.24,shadowDye*(.012+.05*min(l,1.)),.5),line*pen);
    }
    if(hasVolume>.5){
      // Cloud is drawn small. Take it only from texels at a similar depth, so
      // it never spills over the edge of something close.
      vec2 grid=vec2(textureSize(volume,0)),base=(floor(at*grid-.5)+.5)/grid,mixing=fract(at*grid-.5);
      vec4 v=vec4(0.);float total=0.;
      for(int j=0;j<2;j++)for(int i=0;i<2;i++){
        vec2 o=vec2(float(i),float(j)),q=base+o/grid,b=mix(1.-mixing,mixing,o);
        float k=(b.x*b.y+.002)/(.02+abs(min(range(q),900.)-min(z,900.))/(1.+min(z,900.)));
        v+=texture2D(volume,q)*k;total+=k;
      }
      v/=total;
      c=c*(1.-v.a)+v.rgb;
    }
    if(shaft.r>0.){
      vec2 d=(sunSpot.xy-at)*sunSpot.z;float s=0.;
      float j=grainAt(gl_FragCoord.xy);
      for(int i=0;i<SHAFTS;i++){
        vec2 q=at+d*(float(i)+j)/float(SHAFTS)*.8;
        float open=step(.99999,texture2D(depthField,q).r);
        if(hasVolume>.5)open*=1.-texture2D(volume,q).a;
        s+=open*(1.-float(i)/float(SHAFTS))*18./float(SHAFTS);
      }
      c+=shaft*s/9.*exp(-dot(d,d)*2.6)*sunSpot.z;
    }
    if(hasMagic>.5){
      // The land steps back, most at the edges, and the light lies over it.
      vec2 e=vAt*2.-1.;c*=1.-dim*(.72+.28*smoothstep(.2,1.6,dot(e,e)));
      vec4 m=texture2D(magic,vAt);if(!(m.r+m.g+m.b<1e4))m=vec4(0.);
      c=c*(1.-min(m.a,1.))+m.rgb;
    }
    c+=texture2D(bloom,at).rgb*glow;
    c=film(max(c,0.));
    float y=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(y),c,saturation);
    c=c*gain+lift*(1.-c)*(1.-c);
    vec2 f=vAt*2.-1.;c*=1.-.15*smoothstep(.35,2.,dot(f,f));
    c=sRGBTransferOETF(vec4(clamp(c,0.,1.),1.)).rgb;
    float g=grainAt(gl_FragCoord.xy+fract(time*3.1)*117.)-.5;
    gl_FragColor=vec4(c+g*(.012-.008*y),1.);
  }`

T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',
  'vec3 CustomToneMapping(vec3 color){vec3 x=max(color,0.)*toneMappingExposure;return clamp((x*(2.38*x+.045))/(x*(2.27*x+.66)+.115),0.,1.);}')
// Hand-written sky and water shaders predate the grade. Add its hook to each.
export function gradeShaders(scene){
  const seen=new Set()
  scene.traverse(o=>{for(const m of [o.material].flat())if(m?.isShaderMaterial&&!seen.has(m)){
    seen.add(m);const hook='#include <colorspace_fragment>'
    if(!m.fragmentShader.includes('tonemapping_fragment')&&m.fragmentShader.includes(hook)){m.fragmentShader=m.fragmentShader.replace(hook,'#include <tonemapping_fragment>\n'+hook);m.needsUpdate=true}
  }})
}
export function lens(world){
  const {renderer,scene,mobile,clock,look={},volume,sun,party,pigments,glow}=world
  const quadGeo=new T.BufferGeometry();quadGeo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const target=(depth)=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,...depth})
  const frame=target({depthBuffer:true,samples:mobile?2:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  const shade=new T.WebGLRenderTarget(1,1,{depthBuffer:false}),levels=Array.from({length:mobile?3:5},()=>target()),skip=mobile?2:1,mist=volume&&target(),light_=glow&&target()
  const bends=Array.from({length:SHOCKS},()=>new T.Vector4()),tint=new T.Color()
  const make=(fragmentShader,uniforms,extra)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,...extra})
  const px=()=>({value:new T.Vector2()}),tx=()=>({value:null})
  const near={value:.1},far={value:1000},lensScale={value:new T.Vector2()},depthField={value:frame.depthTexture}
  const downM=make(down,{source:tx(),pixel:px(),first:{value:0},magic:{value:light_?.texture??null},hasMagic:{value:0},dim:{value:0}})
  const upM=make(up,{source:tx(),pixel:px()},{blending:T.AdditiveBlending,transparent:true})
  const aoM=make(contact,{source:tx(),pixel:px(),depthField,near,far,lens:lensScale})
  const out=make(develop.replaceAll('SHAFTS',mobile?'9':'18'),{toonPower:pigments?.toonPower??{value:0},shadowDye:pigments?.shadowDye??{value:new T.Color(0)},source:{value:frame.texture},pixel:px(),half_:px(),depthField,near,far,bloom:{value:levels[0].texture},shade:{value:shade.texture},
    volume:{value:mist?.texture??null},hasVolume:{value:volume?1:0},time:clock,exposure:{value:look.exposure??1},glow:{value:look.glow??.1},saturation:{value:look.saturation??1},
    shading:{value:1},magic:{value:light_?.texture??null},hasMagic:{value:0},dim:{value:0},shocks:{value:bends},shocking:{value:0},wideness:{value:1},lift:{value:new T.Color(...(look.lift??[0,0,0]))},gain:{value:new T.Color(...(look.gain??[1,1,1]))},sunSpot:{value:new T.Vector3()},shaft:{value:new T.Color(...(look.shaft??[0,0,0]))}})
  const quad=new T.Mesh(quadGeo,out),eye=new T.Camera(),spot=new T.Vector3();quad.frustumCulled=false
  let supported=true,light=false,straight=false
  // Performance mode draws straight to the screen. Give every shader the same
  // exposure and film curve there, so the picture changes in cost, not colour.
  const plain=on=>{renderer.toneMapping=on?T.CustomToneMapping:T.NoToneMapping;renderer.toneMappingExposure=look.exposure??1}
  plain(false)
  function pass(material,to){quad.material=material;renderer.setRenderTarget(to);renderer.render(quad,eye)}
  // Ask for every program the first picture needs. compile() reads the target
  // and the film curve, so both must be the ones draw() will use.
  function ask(camera,quality,scale=1){
    const direct=!supported||quality==='smooth'||mobile&&scale<.7
    plain(direct)
    renderer.setRenderTarget(direct?null:frame)
    renderer.compile(scene,camera)
    if(glow){if(!direct)renderer.setRenderTarget(light_);renderer.compile(glow.scene,camera)}
    if(!direct){
      const passes=new T.Scene()
      for(const m of [aoM,downM,upM,volume?.material])if(m)passes.add(new T.Mesh(quadGeo,m))
      renderer.compile(passes,eye)
      renderer.setRenderTarget(null)
      renderer.compile(new T.Scene().add(new T.Mesh(quadGeo,out)),eye)
    }
    renderer.setRenderTarget(null)
  }
  // Performance mode draws the spells right onto the picture.
  function lay(camera){
    if(!glow?.busy)return
    const clear=renderer.autoClear,auto=renderer.info.autoReset;glow.uniforms.hasDepth.value=0
    renderer.autoClear=renderer.info.autoReset=false;renderer.render(glow.scene,camera);renderer.autoClear=clear;renderer.info.autoReset=auto
  }
  // Otherwise they get their own picture and know how deep the land is.
  function shine(camera,w,h,lite){
    const u=glow.uniforms,s=lite?.6:1,a=Math.ceil(w*s),b=Math.ceil(h*s),alpha=renderer.getClearAlpha();renderer.getClearColor(tint)
    if(light_.width!==a||light_.height!==b)light_.setSize(a,b)
    u.depthField.value=frame.depthTexture;u.hasDepth.value=1;u.reach.value.set(camera.near,camera.far);u.page.value.set(a,b)
    renderer.setClearColor(0,0);renderer.setRenderTarget(light_);renderer.render(glow.scene,camera);renderer.setClearColor(tint,alpha)
    // The land's depth must be free again before the land is drawn into it.
    u.hasDepth.value=0
  }
  function draw(camera,quality,scale=1){
    // A struggling device keeps the look. It gets coarser cloud and no
    // contact shading. Only Performance mode falls back to the plain picture.
    const lite=scale<.8||mobile&&quality!=='detail'
    if(volume?.shelf)volume.shelf.visible=!supported||quality==='smooth'||mobile&&scale<.7
    const direct=!supported||quality==='smooth'||mobile&&scale<.7
    plain(direct);straight=direct;out.uniforms.exposure.value=look.exposure??1
    if(direct){renderer.render(scene,camera);lay(camera);return}
    const {width:w,height:h}=renderer.domElement
    if(frame.width!==w||frame.height!==h||lite!==light){
      light=lite
      frame.setSize(w,h);const a=Math.ceil(w/2),b=Math.ceil(h/2);shade.setSize(a,b)
      if(mist)mist.setSize(Math.ceil(w/(lite?4.5:3)),Math.ceil(h/(lite?4.5:3)))
      levels.forEach((l,i)=>l.setSize(Math.max(2,w>>i+skip),Math.max(2,h>>i+skip)))
      renderer.setRenderTarget(frame);const gl=renderer.getContext()
      supported=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
      renderer.setRenderTarget(null)
      if(!supported){plain(true);renderer.render(scene,camera);lay(camera);return}
    }
    near.value=camera.near;far.value=camera.far
    const t=Math.tan(camera.fov*Math.PI/360);lensScale.value.set(t*camera.aspect,t)
    renderer.setRenderTarget(frame);renderer.render(scene,camera)
    const auto=renderer.info.autoReset,additive=renderer.autoClear;renderer.info.autoReset=false
    try{
      aoM.uniforms.pixel.value.set(1/shade.width,1/shade.height);if(!lite)pass(aoM,shade)
      out.uniforms.shading.value=lite?0:1
      const magic=glow?.busy?1:0,dim=magic?glow.dim:0;if(magic)shine(camera,w,h,lite)
      for(const m of [downM,out]){m.uniforms.hasMagic.value=magic;m.uniforms.dim.value=dim}
      out.uniforms.shocking.value=magic?placeShocks(glow.shocks,camera,bends):0;out.uniforms.wideness.value=camera.aspect
      const misty=volume&&!volume.off;out.uniforms.hasVolume.value=misty?1:0
      if(misty){volume.prepare(camera,frame.depthTexture,mist);pass(volume.material,mist)}
      levels.forEach((l,i)=>{const from=i?levels[i-1]:frame;downM.uniforms.first.value=i?0:1;downM.uniforms.source.value=from.texture;downM.uniforms.pixel.value.set(1/from.width,1/from.height);pass(downM,l)})
      renderer.autoClear=false
      for(let i=levels.length-1;i>0;i--){upM.uniforms.source.value=levels[i].texture;upM.uniforms.pixel.value.set(1/levels[i].width,1/levels[i].height);pass(upM,levels[i-1])}
      renderer.autoClear=additive
      const u=out.uniforms;u.half_.value.set(1/shade.width,1/shade.height);u.pixel.value.set(1/w,1/h)
      spot.copy(sun.position).normalize().multiplyScalar(500).add(camera.position).project(camera)
      const seen=spot.z<1&&Math.abs(spot.x)<1.7&&Math.abs(spot.y)<1.9
      u.sunSpot.value.set(spot.x*.5+.5,spot.y*.5+.5,seen?1:0)
      pass(out,null)
    }finally{renderer.info.autoReset=auto;renderer.autoClear=additive;renderer.setRenderTarget(null)}
  }
  return {ask,draw,straight:()=>straight,dispose(){plain(false);for(const x of [frame,shade,mist,light_,...levels,downM,upM,aoM,out,quadGeo,volume?.material])x?.dispose()}}
}
