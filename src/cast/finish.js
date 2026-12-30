import * as T from 'three'

// One scene draw supplies both colour and depth. The glow filters run at
// quarter and eighth resolution. Ink is applied only to the near side of a
// depth break so distant fog, the night sky and luminous effects stay clean.
const vertexShader=`
  varying vec2 chartUV;
  void main(){
    chartUV=position.xy*.5+.5;
    gl_Position=vec4(position,1.);
  }
`
const uniforms=`
  varying vec2 chartUV;
  uniform sampler2D painting;
  uniform vec2 pixel;
`
const extract=uniforms+`
  vec3 lightAt(vec2 p){
    vec3 c=texture2D(painting,p).rgb;
    float bright=max(max(c.r,c.g),c.b);
    return c*smoothstep(.61,.99,bright);
  }
  void main(){
    vec2 d=pixel;
    vec3 c=lightAt(chartUV-d)+lightAt(chartUV+d)
          +lightAt(chartUV+vec2(-d.x,d.y))+lightAt(chartUV+vec2(d.x,-d.y));
    gl_FragColor=vec4(c*.25,1.);
  }
`
const spread=uniforms+`
  void main(){
    vec2 d=pixel*5.5;
    vec3 c=texture2D(painting,chartUV).rgb*4.;
    c+=texture2D(painting,chartUV+d).rgb+texture2D(painting,chartUV-d).rgb;
    c+=texture2D(painting,chartUV+vec2(d.x,-d.y)).rgb+texture2D(painting,chartUV+vec2(-d.x,d.y)).rgb;
    gl_FragColor=vec4(c*.125,1.);
  }
`
const compose=uniforms+`
  uniform sampler2D depthField,halation;
  uniform float nearPlane,farPlane,diffusion,contrastGain,toonPower;
  uniform vec3 shadowDye,rimDye;

  float zAt(vec2 uv){
    return texture2D(depthField,uv).r;
  }
  // Perspective depth is affine across planes. Opposite taps subtract the
  // slope, leaving a thin silhouette and occlusion at inside corners.
  vec2 contours(float z,float range,vec4 stepUV){
    vec4 dz=vec4(zAt(chartUV+stepUV.xy),zAt(chartUV-stepUV.xy),
                 zAt(chartUV+stepUV.zw),zAt(chartUV-stepUV.zw))-z;
    dz*=range/nearPlane;
    vec2 ridge=dz.xz+dz.yw;
    float line=smoothstep(.012,.065,max(ridge.x,ridge.y));
    float corner=smoothstep(.002,.022,-min(ridge.x,ridge.y));
    // Reject large jumps across an open silhouette for the contact term.
    vec4 span=abs(dz);
    corner*=1.-smoothstep(.068,.156,max(max(span.x,span.y),max(span.z,span.w)));
    return vec2(line,corner);
  }
  vec3 halo(vec2 d){
    return .25*(texture2D(halation,chartUV+d).rgb+texture2D(halation,chartUV-d).rgb
       +texture2D(halation,chartUV+vec2(-d.x,d.y)).rgb+texture2D(halation,chartUV+vec2(d.x,-d.y)).rgb);
  }
  void main(){
    vec3 c=texture2D(painting,chartUV).rgb;
    float z=zAt(chartUV);
    float range=nearPlane*farPlane/(farPlane*(1.-z)+nearPlane*z);
    float power=toonPower*toonPower;
    vec4 axial=vec4(pixel.x,0.,0.,pixel.y);
    vec2 marks=contours(z,range,axial);
    vec2 diagonal=contours(z,range,vec4(pixel,-pixel.x,pixel.y));
    float weight=(1.-smoothstep(23.,280.,range));
    float edge=(marks.x*.74+diagonal.x*.26)*weight;
    float occlusion=(marks.y+diagonal.y)*.5*(1.-smoothstep(8.,70.,range));
    float luma=dot(c,vec3(.245,.665,.09));
    // Vary line density with paint value and range. Avoid carving dark holes
    // in point highlights, snow and thin grass.
    float pen=(.018+.48*power)*(1.-.55*smoothstep(.47,.98,luma));
    vec3 ink=mix(c*.32,shadowDye*(.016+.049*luma),.64);
    c=mix(c,ink,edge*pen);
    c*=1.-occlusion*.19;
    vec3 glow=halo(pixel*4.4)*.63+halo(pixel*13.6)*.37;
    // Gentle shoulder and split toning. The sky retains its original whites.
    vec3 rgb=sRGBTransferOETF(vec4(max(vec3(0.),c),1.)).rgb;
    float luminance=dot(rgb,vec3(.245,.665,.09));
    float dark=1.-smoothstep(.09,.62,luminance);
    float sun=smoothstep(.53,.97,luminance);
    float chroma=1.+.078*toonPower*(1.-sun);
    rgb=mix(vec3(luminance),rgb,chroma);
    rgb+=(rgb-.47)*(contrastGain-1.)*(1.-.83*sun-.45*dark);
    rgb+=dark*(vec3(.014,.01,.016)+.024*shadowDye)+sun*.017*rimDye;
    rgb+=diffusion*glow*(1.-rgb)*1.48;
    vec2 frame=2.*chartUV-1.;
    float shade=smoothstep(.37,1.87,dot(frame,frame));
    rgb*=1.-shade*.105;
    float paper=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    gl_FragColor=vec4(rgb+(paper-.5)/255.,1.);
  }
`
function pass(fragmentShader,values){
  return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:values,depthTest:false,depthWrite:false,blending:T.NoBlending})
}

export function finishFrame({renderer,scene,mobile,pigments,party}){
  const pixel={value:new T.Vector2()}
  const frame=new T.WebGLRenderTarget(1,1,{
    colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    samples:mobile?2:4
  })
  const bright=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const haze=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const source={pixel,painting:{value:frame.texture}}
  const lights=pass(extract,source)
  const diffuse=pass(spread,{pixel,painting:{value:bright.texture}})
  const output=pass(compose,{...source,...pigments,
    nearPlane:{value:0},farPlane:{value:0},depthField:{value:frame.depthTexture},halation:{value:haze.texture}})
  const triangle=new T.BufferGeometry()
  triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const quad=new T.Mesh(triangle,output),eye=new T.Camera()
  quad.frustumCulled=false
  let supported=true,straight=false
  function ask(camera,quality,scale){
    const plain=quality==='smooth'||scale<.76
    renderer.setRenderTarget(plain?null:frame)
    renderer.compile(scene,camera)
    renderer.setRenderTarget(null)
  }
  function draw(camera,quality,scale){
    straight=!supported||quality==='smooth'||scale<.76
    if(straight){
      renderer.render(scene,camera)
      return
    }
    const {width:w,height:h}=renderer.domElement
    if(frame.width!==w||frame.height!==h){
      frame.setSize(w,h)
      bright.setSize(Math.ceil(w/4),Math.ceil(h/4))
      haze.setSize(Math.ceil(w/8),Math.ceil(h/8))
      pixel.value.set(1/w,1/h)
      renderer.setRenderTarget(frame)
      const gl=renderer.getContext()
      supported=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
      if(!supported){
        renderer.setRenderTarget(null)
        renderer.render(scene,camera)
        return
      }
    }
    output.uniforms.nearPlane.value=camera.near
    output.uniforms.farPlane.value=camera.far
    renderer.setRenderTarget(frame)
    renderer.render(scene,camera)
    // Preserve the counters for the game scene when the meter is visible.
    const auto=renderer.info.autoReset
    renderer.info.autoReset=false
    try{
      renderer.setRenderTarget(bright)
      quad.material=lights;renderer.render(quad,eye)
      renderer.setRenderTarget(haze)
      quad.material=diffuse;renderer.render(quad,eye)
      renderer.setRenderTarget(null)
      quad.material=output;renderer.render(quad,eye)
    }finally{
      renderer.info.autoReset=auto
      renderer.setRenderTarget(null)
    }
  }
  function dispose(){
    for(const item of [frame,bright,haze,lights,diffuse,output,triangle])item.dispose()
  }
  return {ask,draw,straight:()=>straight,dispose}
}
