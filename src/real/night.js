import * as T from 'three'
import {dither,volumeNoise} from './volume.js'

// A dark-adapted night. The band is starlight and dust seen edge on, so its
// texture comes from absorption instead of painted swirls.
export const skyTools=`
uniform sampler2D cloud;uniform float time;
float gauss(float x){return exp(-x*x);}
float field(vec2 p){return texture2D(cloud,p).r;}
float fbm(vec2 p){return field(p)*.5+field(p*2.13+.17)*.27+field(p*4.7+.41)*.15+field(p*9.9+.73)*.08;}
`
const deepNight=`
vec3 milky(vec3 d){
  vec3 axis=normalize(vec3(.48,1.,.315)),core=normalize(vec3(.16,.238,-1.));
  float b=dot(d,axis),l=dot(d,cross(axis,core));
  vec2 p=vec2(l+.06*d.z,b);
  float near=exp(-4.5*max(0.,1.-dot(d,core)));
  float big=fbm(p*.21+.3),mid=fbm(p*.62+1.7),fine=fbm(p*1.9+3.1);
  float lane=b+.17*(big-.5)+.07*(mid-.5);
  float width=.105+.12*near;
  float disk=gauss(lane/width)+.35*gauss(lane/(width*2.6));
  // Dark lanes branch off the middle and eat into the bright cloud.
  float rift=gauss((lane+.012)/(.024+.03*mid))*smoothstep(.36,.6,mid+.35*(fine-.5));
  float wisps=1.-abs(fbm(p*vec2(.8,1.5)+4.4)*2.-1.);
  float branch=smoothstep(.62,1.05,wisps+.3*(fine-.5))*gauss(lane/(width*1.5));
  float dust=clamp(rift*1.05+branch*.8,0.,.95);
  float grainy=fbm(p*6.1+2.7),knots=pow(clamp((big*.5+mid*.42+fine*.24+grainy*.2-.4)*1.75,0.,1.6),1.7);
  float light=disk*(.12+1.25*near)*(.07+1.5*knots);
  vec3 old=vec3(1.,.8,.6),young=vec3(.6,.76,1.);
  // Most of the band is unresolved starlight, smooth under the brighter knots.
  float haze=disk*(.1+.62*near)*(.55+.9*(big-.3));
  vec3 c=(light*.075+haze*.25)*mix(young,old*vec3(1.,.95,1.02),clamp(near*1.15+.25*(mid-.5),0.,1.))*(1.-dust*.93);
  c+=vec3(.42,.07,.1)*pow(max(0.,fbm(p*1.1+7.)-.56)*3.4,2.)*disk*.22*(1.-dust);
  return c;
}`
export function nightSky({scene,tex,clock}){
  const m=new T.Mesh(new T.SphereGeometry(10,48,28),new T.ShaderMaterial({
    depthWrite:false,side:T.BackSide,uniforms:{cloud:{value:tex},time:clock},
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
    fragmentShader:`varying vec3 dir;${skyTools}${dither}${deepNight}
    void main(){
      vec3 d=normalize(dir);
      float h=max(0.,d.y),low=exp(-h*7.);
      vec3 c=mix(vec3(.0052,.0088,.021),vec3(.016,.035,.07),exp(-h*3.));
      // Airglow and a far-off trace of dusk settle on the horizon.
      c+=vec3(.02,.052,.062)*low*(.7+.6*fbm(d.xz*.11));
      c+=vec3(.12,.068,.036)*exp(-h*12.)*gauss((d.x-.28)*1.5)*max(-d.z,0.);
      c+=milky(d)*smoothstep(-.01,.24,d.y);
      // Thin high cloud drifts across and takes the light of the band.
      vec2 v=d.xz/(d.y+.16);
      float veil=smoothstep(.53,.8,fbm(v*.05+vec2(time*.0011,.3)))*smoothstep(.03,.2,d.y);
      c=mix(c,vec3(.018,.028,.05)+c*.35,veil*.62);
      c*=smoothstep(-.16,.01,d.y)*.85+.15;
      c+=(grainAt(gl_FragCoord.xy)-.5)*.0016;
      gl_FragColor=vec4(max(c,0.),1.);
      #include <colorspace_fragment>
    }`}))
  m.name='Starwatch • natural night';m.frustumCulled=false;m.renderOrder=100;scene.add(m)
}
// Ranges are lit by the moon, hold snow on gentle ground and fade into air.
export function ridgeMaterial(tex,sun){
  return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{rough:{value:tex},vol:{value:volumeNoise()},moon:{value:sun.position.clone().normalize()}},
    vertexShader:`attribute vec3 color;varying vec3 at,n;varying float tone;
      void main(){at=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);tone=color.g;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
    fragmentShader:`precision highp sampler3D;varying vec3 at,n;varying float tone;uniform sampler2D rough;uniform sampler3D vol;uniform vec3 moon;
      float rock(vec3 p){
        vec3 q=p*vec3(1.,.7,1.);
        float a=1.-abs(texture(vol,q*.0023).r*2.-1.),b=1.-abs(texture(vol,q*.0067+.3).r*2.-1.);
        return a*a*42.+b*b*15.+texture(vol,q*.017).g*7.+texture(vol,q*.05).r*2.2;
      }
      void main(){
        float d=distance(at,cameraPosition),e=1.6+d*.0022;
        vec3 g=normalize(n);if(!gl_FrontFacing)g=-g;if(g.y<-.05)g=-g;
        vec3 u=normalize(cross(g,vec3(0.,1.,.01))),v=cross(g,u);
        float h=rock(at);
        vec3 k=normalize(g-(u*(rock(at+u*e)-h)+v*(rock(at+v*e)-h))/e*.62);
        float light=max(dot(k,moon),0.),sky=.5+.5*k.y;
        float snow=smoothstep(.42,.68,k.y+.25*(texture2D(rough,at.xz*.011).r-.5))*smoothstep(48.,128.,at.y+30.*(texture2D(rough,at.xz*.004).r-.5));
        vec3 stone=mix(vec3(.05,.056,.066),vec3(.125,.127,.135),texture2D(rough,at.xz*.013+at.y*.009).r);
        float wood=smoothstep(.32,.62,k.y)*(1.-smoothstep(40.,95.,at.y));
        stone=mix(stone,vec3(.016,.026,.024)*(.6+texture2D(rough,at.xz*.09).r),wood*.85);
        vec3 c=mix(stone,vec3(.56,.62,.72),snow*.9);
        c*=vec3(.42,.55,.86)*light*.62+vec3(.09,.135,.24)*sky*.72;
        // Cold air collects in the valley and lifts the farthest ranges.
        float air=1.-exp(-d*.00115-max(0.,60.-at.y)*.0032*smoothstep(120.,420.,d));
        c=mix(c,vec3(.021,.04,.078),clamp(air,0.,.93));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
}
