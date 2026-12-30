import * as T from 'three'
import {volumeNoise,dither} from './volume.js'
import {skyTools} from './night.js'

// High, clean morning air. Colour comes from the length of the path that the
// light travels, so the zenith is deep and the horizon is pale.
export const airGLSL=`
vec3 airColour(vec3 d,vec3 sun){
  float h=max(d.y,0.),m=max(dot(d,sun),0.);
  vec3 c=mix(vec3(.43,.6,.8),vec3(.1,.27,.62),1.-exp(-h*5.2));
  c=mix(c,vec3(.028,.095,.33),smoothstep(.16,1.,h));
  float path=exp(-h*4.);
  c+=vec3(1.,.62,.3)*pow(m,5.)*path*.42+vec3(1.,.8,.55)*pow(m,42.)*.5+vec3(1.,.86,.66)*pow(m,420.)*1.6;
  return c;
}`
export function daySky({scene,tex,clock,sun}){
  const m=new T.Mesh(new T.SphereGeometry(5,48,28),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{cloud:{value:tex},time:clock,sun:{value:sun.position.clone().normalize()}},
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader:`varying vec3 dir;uniform vec3 sun;${skyTools}${airGLSL}${dither}
      void main(){
        vec3 d=normalize(dir);
        vec3 c=airColour(d,sun);
        float h=max(d.y,0.),m=max(dot(d,sun),0.);
        vec2 p=d.xz/(h+.11);
        // Ice cloud: long combed fibres, thin enough for blue to show through.
        vec2 w=p*mat2(.88,.47,-.47,.88)+.5*vec2(fbm(p*.03),fbm(p*.03+4.));
        float comb=fbm(w*vec2(.017,.13)-time*.0004),sheet=fbm(w*.041+.7);
        float ice=smoothstep(.42,.78,comb*.6+sheet*.5)*smoothstep(.05,.3,h);
        c=mix(c,vec3(.82,.88,.96)+vec3(.8,.55,.3)*pow(m,9.),ice*.5);
        // Fair weather cumulus drifts at one height and thickens at its base.
        vec2 u=p*.05-vec2(time*.0005,0.);
        float body=fbm(u),lit=body-fbm(u+sun.xz*.018),edge=fbm(u*5.3);
        float cover=smoothstep(.555,.66,body+.12*(edge-.5))*smoothstep(.05,.2,h);
        vec3 puff=mix(vec3(.43,.51,.65),vec3(1.24,1.16,1.03),smoothstep(-.05,.07,lit+.09*(edge-.5)));
        puff+=vec3(1.1,.8,.45)*pow(m,14.)*(1.-cover*.6);
        c=mix(c,puff,cover*.9);
        c+=vec3(60.,52.,40.)*smoothstep(.99991,.99997,dot(d,sun))+vec3(3.2,2.7,2.)*pow(m,2600.);
        // Beneath the cloud lies open sea, seen only through a gap.
        vec3 sea=mix(vec3(.006,.045,.085),vec3(.012,.12,.17),fbm(d.xz/max(-d.y,.05)*.35));
        c=mix(c,sea+vec3(.02,.05,.06)*pow(1.-abs(d.y),4.),smoothstep(0.,-.09,d.y));
        gl_FragColor=vec4(max(c,0.)+(grainAt(gl_FragCoord.xy)-.5)*.003,1.);
        #include <colorspace_fragment>
      }`}))
  m.name='Skysea • natural morning';m.frustumCulled=false;m.renderOrder=92;scene.add(m)
}
// The cloud sea is a real volume. Light is absorbed on its way in from the
// sun, which gives the towers dark sides, bright rims and blue hollows.
export function cloudSea({clock,sun,mobile}){
  const u={time:clock,vol:{value:volumeNoise()},sun:{value:sun.position.clone().normalize()},depthField:{value:null},near:{value:.1},far:{value:1000},
    eye:{value:new T.Vector3()},turn:{value:new T.Matrix3()},lens:{value:new T.Vector2()}}
  const steps=mobile?24:40
  const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,blending:T.NoBlending,uniforms:u,
    vertexShader:'varying vec2 at;void main(){at=position.xy*.5+.5;gl_Position=vec4(position,1.);}',
    fragmentShader:`precision highp sampler3D;
      varying vec2 at;uniform sampler3D vol;uniform sampler2D depthField;uniform vec3 sun,eye;uniform mat3 turn;uniform vec2 lens;uniform float time,near,far;
      ${dither}${airGLSL}
      const float LOW=-20.,TOP=16.5;
      float cloudAt(vec3 p,float far_){
        vec3 q=p+vec3(time*1.1,0.,time*.35);
        float big=texture(vol,q*vec3(.0021,.0042,.0021)).r;
        float towers=texture(vol,q*vec3(.0061,.0074,.0061)+.31).g;
        float h=(p.y-LOW)/(TOP-LOW);
        float crown=.36+.92*smoothstep(.34,.68,big*.72+towers*.4);
        float d=(crown-h)*2.1+(towers-.55)*.85;
        if(d<=0.)return 0.;
        // Light only needs the broad shape, so shadow rays stop here.
        if(far_>1.5)return clamp((d-.36*(.42+.75*h))*1.5,0.,1.);
        float fine=texture(vol,q*vec3(.021,.026,.021)-vec3(0.,time*.006,0.)).b,curl=texture(vol,q*.062).g;
        d-=((1.-fine)*.62+(1.-curl)*.3*(1.-far_))*(.42+.75*h);
        return clamp(d*1.5,0.,1.);
      }
      void main(){
        float z=texture2D(depthField,at).r,zv=near*far/(far*(1.-z)+near*z);
        vec3 v=vec3((at*2.-1.)*lens,-1.),rd=normalize(turn*v);
        float end=z>.99999?2600.:zv*length(v);
        float a=(TOP-eye.y)/rd.y,b=(LOW-eye.y)/rd.y,t0=max(min(a,b),0.),t1=max(a,b);
        if(eye.y>TOP&&rd.y>=0.){gl_FragColor=vec4(0.);return;}
        t1=min(t1,end);
        if(t1<=t0){gl_FragColor=vec4(0.);return;}
        float m=max(dot(rd,sun),0.),phase=.62+.5*pow(m,3.)+1.5*pow(m,18.);
        float span_=min(t1-t0,t0*1.2+170.),jitter=grainAt(gl_FragCoord.xy+fract(time*5.)*47.);
        vec3 sum=vec3(0.);float through=1.,where=0.,weight=0.;
        for(int i=0;i<${steps};i++){
          float f=(float(i)+jitter)/float(${steps}),t=t0+span_*f*(.35+.65*f);
          float dt=span_*(.35+1.3*f)/float(${steps});
          vec3 p=eye+rd*t;
          float far_=smoothstep(120.,420.,t),d=cloudAt(p,far_);
          if(d>.004){
            float s=0.,k=2.6;
            for(int j=0;j<${mobile?2:3};j++){s+=cloudAt(p+sun*k,2.)*k;k*=2.3;}
            float direct=exp(-s*.105)*.78+exp(-s*.024)*.3,powder=1.-.55*exp(-d*3.2);
            float h=clamp((p.y-LOW)/(TOP-LOW),0.,1.);
            vec3 lit=vec3(1.36,1.21,1.)*direct*powder*phase+mix(vec3(.12,.18,.3),vec3(.33,.44,.62),h);
            float ext=d*.17,tr=exp(-ext*dt);
            sum+=through*lit*(1.-tr);where+=t*through*(1.-tr);weight+=through*(1.-tr);through*=tr;
            if(through<.012)break;
          }
        }
        float alpha=1.-through;
        // Beyond the march the floor of cloud continues into the haze.
        if(end>t0+span_+.5&&rd.y<0.){float rest=through*smoothstep(-.0,-.02,rd.y);sum+=rest*vec3(.62,.7,.82);where+=(t0+span_)*rest;weight+=rest;alpha+=rest;}
        float away=weight>0.?where/weight:0.,air=1.-exp(-away*.00135);
        sum=mix(sum,airColour(normalize(vec3(rd.x,.015,rd.z)),sun)*alpha,air*.86);
        gl_FragColor=vec4(sum,clamp(alpha,0.,1.));
      }`})
  return {material,shelf:null,prepare(camera,depth){
    u.depthField.value=depth;u.near.value=camera.near;u.far.value=camera.far
    u.eye.value.setFromMatrixPosition(camera.matrixWorld);u.turn.value.setFromMatrix4(camera.matrixWorld)
    const t=Math.tan(camera.fov*Math.PI/360);u.lens.value.set(t*camera.aspect,t)
  }}
}
// Vertex colours still say what a face is. Its real look comes from here.
export const landscape=`
{
  vec3 wP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz,wN=(vec4(normal,0.)*viewMatrix).xyz;
  vec3 o=diffuseColor.rgb;float lum=dot(o,vec3(.25,.65,.1));
  float green=smoothstep(1.02,1.3,o.g/max(max(o.r*.98,o.b*1.4),.001)),stone=smoothstep(1.03,1.22,o.b/max(o.r,.001))*(1.-smoothstep(.36,.5,lum));
  float n0=texture2D(dayNoise,wP.xz*.013+wP.y*.004).r,n1=texture2D(dayNoise,wP.xz*.11+wP.y*.03).r,n2=texture2D(dayNoise,wP.xz*.83).g,n3=texture2D(dayNoise,wP.xz*vec2(3.1,2.7)).b;
  vec2 wall=vec2(abs(wN.x)>abs(wN.z)?wP.z:wP.x,wP.y);
  float bed=texture2D(dayNoise,vec2(wall.x*.006,wall.y*.055)).r,seam=texture2D(dayNoise,vec2(wall.x*.021,wall.y*.31)).r,drip=texture2D(dayNoise,vec2(wall.x*.16,wall.y*.011)).g,pit=texture2D(dayNoise,wall*.42).r;
  vec3 cliff=mix(vec3(.13,.112,.094),vec3(.47,.4,.31),bed*.55+seam*.5);
  cliff*=.58+.5*pit+.24*seam;
  cliff=mix(cliff,vec3(.052,.055,.05),smoothstep(.5,.74,drip)*.7);
  cliff=mix(cliff,vec3(.09,.125,.04)*(.6+n1),smoothstep(.12,.5,wN.y+.5*(n1-.5)));
  vec3 turf=mix(vec3(.066,.125,.022),vec3(.235,.32,.068),n1*.55+n0*.5-.05);
  turf=mix(turf,vec3(.33,.27,.115),smoothstep(.46,.75,n0*.55+n2*.5)*.55);
  turf*=.62+.44*n2+.34*n3;
  turf=mix(cliff,turf,smoothstep(.3,.62,wN.y+.2*(n1-.5)));
  float sandy=(1.-green)*(1.-stone)*smoothstep(.12,.24,lum)*smoothstep(1.2,1.7,o.r/max(o.b,.001))*smoothstep(.6,.85,wN.y);
  vec3 path=mix(vec3(.25,.165,.085),vec3(.6,.44,.255),n1*.5+n2*.5)*(.66+.36*n3+.3*n0);
  path=mix(path,vec3(.4,.38,.35)*(.7+.5*n3),smoothstep(.66,.74,n2*.5+n3*.52)*.8);
  diffuseColor.rgb=mix(mix(mix(o,path,sandy*landPath),cliff,stone),turf,green);
}
`
export function peakMaterial(tex,sun){
  return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{rough:{value:tex},vol:{value:volumeNoise()},sun:{value:sun.position.clone().normalize()}},
    vertexShader:'varying vec3 at,n;void main(){at=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`precision highp sampler3D;varying vec3 at,n;uniform sampler2D rough;uniform sampler3D vol;uniform vec3 sun;${airGLSL}
      float rock(vec3 p){
        vec3 q=p*vec3(1.,.62,1.);
        float a=1.-abs(texture(vol,q*.0043).r*2.-1.),b=1.-abs(texture(vol,q*.0117+.3).r*2.-1.);
        return a*a*30.+b*b*11.+texture(vol,q*.029).g*5.+texture(vol,q*.083).r*1.5;
      }
      void main(){
        float d=distance(at,cameraPosition),e=1.2+d*.003;
        vec3 g=normalize(n);if(dot(g,cameraPosition-at)<0.)g=-g;
        vec3 u=normalize(cross(g,vec3(.01,1.,.01))),v=cross(g,u);float h=rock(at);
        vec3 k=normalize(g-(u*(rock(at+u*e)-h)+v*(rock(at+v*e)-h))/e*.36);
        float light=max(dot(k,sun),0.),up=.5+.5*k.y;
        vec3 stone=mix(vec3(.075,.078,.085),vec3(.27,.255,.235),texture(vol,at*vec3(.004,.013,.004)).r*.7+texture(vol,at*.031).r*.4);
        float snow=smoothstep(.3,.56,k.y+.3*(texture(vol,at*.012).r-.5)+(at.y-120.)*.0016);
        // Settled snow buries the small breaks that bare rock keeps.
        k=normalize(mix(k,g,snow*.55));light=max(dot(k,sun),0.);up=.5+.5*k.y;
        vec3 c=mix(stone,vec3(.8,.84,.9),snow);
        c*=vec3(2.1,1.86,1.52)*light+mix(vec3(.13,.14,.17),vec3(.3,.42,.64),up);
        vec3 rd=normalize(at-cameraPosition);
        float air=1.-exp(-d*.0021-exp(-max(at.y,0.)*.024)*d*.0024);
        c=mix(c,airColour(normalize(vec3(rd.x,max(rd.y,.02)*.45,rd.z)),sun)*.92,clamp(air,0.,.96));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
}
