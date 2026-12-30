import * as T from 'three'
import {ground,region} from '../route.js'
import {optics,surfaceGrid,waterCode} from './water-optics.js'

export function lake(world){
  const {renderer,scene,tex,clock,mobile}=world
  const night=region===2,n=mobile?512:768
  const pool=optics(world,0,[-224,-286,448,448],n,n,ground,m=>!m.name.startsWith('Pilot'))
  pool.bake()
  // The gate and the islands share a cached reflection. Reproject rays
  // against the far shore rather than pinning the palace to the camera.
  const probe=new T.WebGLCubeRenderTarget(mobile?320:512,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  const camera=new T.CubeCamera(.4,1300,probe)
  camera.position.set(0,1,-64)
  camera.update(renderer,scene)
  const mat=new T.ShaderMaterial({
    uniforms:{...pool.uniforms,time:clock,tex:{value:tex},probe:{value:probe.texture}},
    vertexShader:`varying vec3 pos;uniform float time;
    void main(){
      pos=position;
      pos.y=.053*sin(dot(pos.xz,vec2(.21,.46))-time*1.23)+.027*sin(dot(pos.xz,vec2(-.51,.28))-time*.91);
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`,
    fragmentShader:`varying vec3 pos;uniform float time;
    uniform sampler2D tex;uniform samplerCube probe;
    ${waterCode}
    void main(){
      vec2 p=pos.xz;
      vec3 v=normalize(cameraPosition-pos);
      float rangeToEye=distance(cameraPosition,pos);
      vec2 bed=bankDepth(p);
      vec4 wave=waveField(p*vec2(1.26,1.81),time);
      vec2 swell=vec2(.21,.46)*.053*cos(dot(p,vec2(.21,.46))-time*1.23)
                +vec2(-.51,.28)*.027*cos(dot(p,vec2(-.51,.28))-time*.91);
      float shelter=mix(.48,1.,smoothstep(0.,6.5,bed.x));
      // Ripples crowd together with distance. Lower them there, or the far
      // shore breaks into scribbles instead of lying in long soft bands.
      float calm=mix(.6,.27,smoothstep(14.,150.,rangeToEye));
      vec3 n=normalize(vec3(.215*calm*wave.x-swell.x*.7,1.,.258*calm*wave.y-swell.y*.7)*vec3(shelter,1.,shelter));
      vec3 r=reflect(-v,n);
      float travel=mix(165.,clamp((-215.-p.y)/min(-.02,r.z),18.,310.),smoothstep(.17,.79,-r.z));
      vec3 corrected=pos-vec3(0.,1.,-64.)+r*travel;
      vec3 refl=textureCube(probe,corrected,.8).rgb;
      float f=fresnelWater(v,n);
      vec3 refr=refract(-v,n,.751);
      float optical=min(bed.y,.36+.46*bed.x)/max(.48,-refr.y);
      vec2 under=p+refr.xz*optical+wave.xy*.46;
      vec2 bottom=bankDepth(under);
      vec2 sand=texture2D(tex,under*.043).rg;
      float fine=texture2D(tex,under*.153).r;
      float band=texture2D(tex,p*.0043).r;
      float d=mix(optical,min(bottom.y,.36+.46*bottom.x),.28);
      float caustic=texture2D(waves,under*.055+wave.xy*.044+time*.0036).w;
      vec3 sediment=mix(vec3(.27,.412,.254),vec3(.826,.727,.458),.72*sand.x+.28*fine);
      sediment*=.81+.38*sand.y;
      sediment+=vec3(.392,.655,.474)*caustic*(.52+.48*wave.z);
      // Water takes the red out of the light first. The colour falls from wet
      // sand through clear green to a deep, quiet blue well off the bank.
      float offshore=smoothstep(3.,30.,bed.x+9.*(band-.5));
      vec3 c=mix(vec3(.105,.49,.425),vec3(.014,.252,.352),smoothstep(.4,2.7,d));
      c=mix(c,vec3(.007,.108,.226),offshore*(.68+.32*smoothstep(.35,.7,band)));
      c=mix(c,sediment*mix(vec3(.62,.7,.66),vec3(1.),smoothstep(.02,.5,d)),exp(-1.55*d)*.92);
      c+=vec3(.026,.09,.095)*(wave.z-.4)+vec3(.052,.16,.11)*caustic*exp(-.8*d);
      c=mix(c,refl,.07+.8*f);
      vec3 sun=normalize(vec3(-.64,.62,-.44));
      c+=glimmer(r,sun,wave.z,.92);
      float grit=texture2D(tex,p*.071+vec2(.0021,-.009)*time).r;
      float foam=foamCover(bed.x,wave,grit,.86,time*.811);
      float brim=1.-smoothstep(.0,.62,bed.x);
      ${night?`
      // Moonlit water: a dark bed shows only at the brim, and a few drifting
      // motes wake where the ripple breaks. The bank itself stays quiet.
      vec3 abyss=mix(vec3(.012,.06,.105),vec3(.006,.018,.068),smoothstep(.3,2.4,d));
      abyss=mix(abyss,vec3(.034,.046,.062)*(.6+.8*sand.x),exp(-2.1*d)*.9);
      c=mix(abyss,refl,.16+.62*f);
      c+=vec3(.012,.075,.088)*caustic*exp(-1.1*d);
      float mote=smoothstep(.72,.93,texture2D(tex,p*.61+wave.xy*.08+time*.004).g)*smoothstep(.45,.7,wave.w+.3*grit);
      c+=foam*(vec3(.036,.1,.125)+vec3(.05,.42,.46)*mote);
      c+=vec3(.105,.281,.467)*max(0.,wave.z-.69);
      c=mix(c,vec3(.027,.032,.183),smoothstep(155.,480.,rangeToEye));`:`
      c=mix(c,vec3(.78,.9,.9),.7*foam);
      c=mix(c,sediment*.5,brim*.45*(1.-foam));
      c=mix(c,vec3(.522,.724,.871),smoothstep(156.,477.,rangeToEye));`}
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`})
  const surface=new T.Mesh(surfaceGrid(450,mobile?72:116,.17),mat)
  surface.name='Lake • rippled shallows'
  surface.onBeforeRender=pool.quality
  scene.add(surface)
  return ()=>probe.dispose()
}
