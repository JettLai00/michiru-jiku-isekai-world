// The light and the colours of the Faded: the same drawn light as the people,
// a grey wash over every dye, and the flood that brings the colour back.
import * as T from 'three'
import {palettes,toonUniforms} from '../../cast/toon.js'

const shared=`
uniform vec4 mood,lips,tide;uniform vec3 stream;
`
const flow=`
vec3 drift(vec3 p,vec4 q){
  float a=tide.y*2.1+p.y*6.+p.x*4.,b=tide.y*1.6-p.z*5.;
  return q.w*(vec3(sin(a),.45*sin(b+1.),.8*cos(b))*.11*(.35+.65*q.z)+stream*q.z);
}
`
const tools=`
varying vec3 vRest,vTurn;varying vec4 vTone,vPart;
uniform vec3 dye[5],greys[2],eyeAt,eyeU,eyeV;uniform vec4 mouthAt;uniform vec2 eyeSize,gaze;uniform vec2 rise;uniform float lamp,nerve;
float cut(float d){float w=max(.0004,.75*fwidth(d));return 1.-smoothstep(-w,w,d);}
float spot(vec2 p,vec2 s){vec2 q=p/s;return exp(-dot(q,q));}
float hash1(float n){return fract(sin(n*127.1)*43758.5453);}
float hash3(vec3 p){p=fract(p*.3183+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cloud(vec3 x){
  vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
// Distance to the nearest line between the cells of a broken pattern.
float crackle(vec3 p){
  vec3 i=floor(p),f=fract(p);float a=8.,b=8.;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    vec3 g=vec3(x,y,z),o=vec3(hash3(i+g),hash3(i+g+7.3),hash3(i+g+13.7));float d=length(g+o-f);
    if(d<a){b=a;a=d;}else if(d<b)b=d;
  }
  return b-a;
}
void face(inout vec3 c,inout vec3 lit,float wet){
  float side=sign(vRest.x);vec3 q=vec3(abs(vRest.x),vRest.yz)-eyeAt,line=mix(vec3(.022,.024,.06),dye[1]*.12+vec3(.012,.008,.03),wet);
  vec2 e=vec2(dot(q,eyeU),dot(q,eyeV))/eyeSize;float front=step(-eyeSize.y*1.5,dot(q,cross(eyeU,eyeV)));
  vec2 k=vec2(abs(e.x-.35)-.0,e.y+1.42);
  float blush=spot(vec2(e.x-.55,e.y+1.38),vec2(.62,.36))*front;
  c=mix(c,mix(c*vec3(1.05,.86,.92),vec3(1.,.36,.36),.25+.55*wet),blush*lips.z);
  if(front>.5){
    float joy=step(.5,mood.z),wince=step(.5,mood.w)*(1.-joy),plain=(1.-joy)*(1.-wince);
    float cross_=mood.y,top=mix(1.02,-.72,mood.x)-cross_*(.40-.42*e.x)+.12*e.x*mood.x;
    vec2 a=abs(e);float shape=pow(pow(a.x,2.3)+pow(a.y,2.3),.4348);
    float inside=cut(shape-1.)*cut(e.y-top)*plain;
    vec2 g=e-gaze*vec2(side,1.)*.16;
    vec3 iris=mix(dye[4],vec3(.40,.46,.62),(1.-wet)*(1.-nerve));
    float up=smoothstep(-.85,.62,e.y);
    vec3 eye=mix(mix(iris*.98,iris*iris*.5,up),line,smoothstep(.1,.85,e.y)*.72);
    float iris_=length(g/vec2(.80,.84));eye=mix(eye,line,cut(.94-iris_)*.92);
    eye=mix(eye,line,cut(length(g/vec2(.36,.46))-1.)*.88);
    eye+=iris*.4*spot(g-vec2(0.,-.58),vec2(.44,.18))*(.6+.4*wet);
    vec2 s=vec2(e.x*side,e.y);
    eye=mix(eye,vec3(1.),cut(length((s-vec2(-.30,.40))/vec2(.27,.30))-1.)*(.80+.2*wet));
    eye=mix(eye,vec3(1.),cut(length((s-vec2(.34,-.40))/vec2(.13,.14))-1.)*(.45+.55*wet));
    c=mix(c,eye,inside);lit+=eye*inside*(.06+.08*wet+.5*nerve*(1.-up));
    float lash=cut(max(abs(e.y-top+.02)-(.13+.05*cross_)*(1.1-.35*a.x),max(a.x-1.1,shape-1.18)));
    c=mix(c,line,lash*plain*step(.04,mood.x+cross_+.1));
    float ring=cut(abs(shape-1.)-.07)*cut(e.y-top);c=mix(c,line,ring*plain);
    c=mix(c,line,cut(max(abs(e.y-(.42-.85*e.x*e.x))-.17*(1.15-.5*a.x),a.x-.98))*joy);
    c=mix(c,line,cut(max(abs(a.y-.55*(e.x+.72))-.16,a.x-.82))*wince);
    vec2 b=e-vec2(.02,1.52-.34*cross_+.1*mood.z);b.y+=.22*b.x*b.x*(1.-cross_)-b.x*(.50*cross_-.05*(1.-mood.z));
    c=mix(c,line,cut(max(abs(b.y)-.13*(1.2-.75*abs(b.x)),abs(b.x)-.72))*mouthAt.w*.92);
  }
  if(vRest.z>mouthAt.y){
    vec2 m=vec2(vRest.x,vRest.y-mouthAt.x)/mouthAt.z;float s=lips.x,o=lips.y;
    float d=max(abs(m.y-s*(.62*m.x*m.x-.22))-.115,abs(m.x)-1.);
    c=mix(c,line,cut(d)*step(o,.06));
    if(o>.06){
      vec2 h=vec2(m.x*.95,(m.y-.12)/(1.5*o));float b=max(length(h)-1.,m.y-.12-.16*m.x*m.x*s);
      vec3 in_=mix(vec3(.10,.035,.09),mix(vec3(.45,.36,.45),vec3(1.,.38,.42),wet),cut(length((m-vec2(0.,-1.25*o))/vec2(.62,.62*o))-1.));
      c=mix(c,mix(line,in_,cut(b+.13)),cut(b));
    }
  }
}
`
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
// Deep, light and glow follow from one colour, so every place can have its own.
export function dyesFrom(hue,{accent=.11,deep=-.05,light=.05}={}){
  const h={},base=new T.Color(hue);base.getHSL(h)
  const s=Math.max(.45,h.s),of=(dh,ds,l)=>new T.Color().setHSL((h.h+dh+2)%1,Math.min(1,Math.max(0,s*ds)),l)
  // Dark yellow turns to mud, so warm dyes darken towards red.
  if(h.h>.07&&h.h<.24)deep=-Math.abs(deep)-.03
  return [of(0,1,Math.min(.66,Math.max(.52,h.l))),of(deep,.88,.27),of(light,.95,.89),of(accent,1.08,.63),of(light*.4,1.35,.67)]
}

export function dress(spec,hue,style,small){
  const dyes=spec.dyes?spec.dyes(hue):dyesFrom(hue),face=spec.face
  const u={
    mood:{value:new T.Vector4()},lips:{value:new T.Vector4()},tide:{value:new T.Vector4()},stream:{value:V()},gaze:{value:new T.Vector2()},
    dye:{value:dyes},greys:{value:[new T.Color(spec.greys?.[0]??0x39415f),new T.Color(spec.greys?.[1]??0xaab6d0)]},
    eyeAt:{value:V(...face.eye)},eyeU:{value:V(...face.across).normalize()},eyeV:{value:V(...(face.up??[0,1,0])).normalize()},eyeSize:{value:new T.Vector2(...face.size)},
    mouthAt:{value:new T.Vector4(...face.mouth)},rise:{value:new T.Vector2(...(spec.flood??[0,spec.tall]))},lamp:{value:0},ash:{value:0},nerve:{value:spec.nerve??0},
    toonPower:style,shadowDye:{value:new T.Color(palettes[0][0])},rimDye:{value:new T.Color(palettes[0][1])},day:{value:1}
  }
  const body=new T.MeshLambertMaterial(),name=spec.name
  body.customProgramCacheKey=()=>'faded-'+name
  body.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    s.vertexShader='attribute vec4 tone,part;varying vec3 vRest,vTurn;varying vec4 vTone,vPart;\n'+shared+flow+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;vTurn=normal;vTone=tone;vPart=part;transformed+=drift(position,part);')
    s.fragmentShader=toonUniforms+'uniform float day,ash;\n'+shared+tools+(spec.tools??'')+s.fragmentShader
      .replace('#include <color_fragment>',`
        vec3 r=vRest,lit=vec3(0.);float kind=floor(vPart.x+.5),keep=.0,shine=0.,wash=0.,dull=0.;
        vec3 c=dye[0]*(1.-vTone.r-vTone.g-vTone.b)+dye[1]*vTone.r+dye[2]*vTone.g+dye[3]*vTone.b;
        ${spec.marks??''}
        c*=mix(vec3(.50,.46,.62),vec3(1.),smoothstep(.05,.95,vTone.a));
        // The flood climbs with a wandering edge and hangs back in drips.
        float h=(r.y-rise.x)/rise.y,edge=(cloud(r*7.+3.)-.5)*.16+(cloud(vec3(r.x*19.,r.y*3.,r.z*19.))-.5)*.09;
        float level=mix(-.16,1.2,smoothstep(0.,.8,tide.x)),wet=step(.001,tide.x)*cut((h+edge-level)*3.),band=0.;
        float value=dot(c,vec3(.30,.56,.14)),grain=cloud(r*46.)*.6+cloud(r*19.)*.4;
        vec3 pale=mix(greys[0],greys[1],smoothstep(.02,.62,value+wash))*(.93+.14*grain);
        float rest=smoothstep(.56,.78,cloud(r*5.2+11.))*.30*(1.-dull)+keep;
        c=mix(mix(pale,c,clamp(rest,0.,1.)),c,wet);lit*=mix(.55,1.,wet);
        if(tide.x>.001&&tide.x<.999){
          float d=level-h-edge,live=smoothstep(0.,.08,tide.x)*(1.-smoothstep(.86,1.,tide.x));
          band=exp(-pow(d/.035,2.))*live;
          c=mix(c,mix(dye[4],vec3(1.,.97,.88),.50),band);lit+=mix(dye[4],vec3(1.,.95,.8),.35)*band*.55;
          lit+=c*wet*.38*exp(-max(d,0.)*4.5)*live;
        }
        c=mix(c,vec3(.93,.96,1.),tide.w*.24);
        if(kind<.5)face(c,lit,wet);
        if(ash>0.){
          float d=h+edge*1.6-mix(-.3,1.3,ash);if(d<0.)discard;
          float glow=exp(-d*d*190.)+.35*exp(-d*7.);c=mix(c,mix(dye[4],vec3(1.,.97,.88),.45),min(1.,glow));lit+=mix(dye[4],vec3(1.,.95,.8),.35)*glow*.7;
        }
        diffuseColor.rgb=c;`)
      .replace('#include <opaque_fragment>',`
        vec3 viewDir=normalize(vViewPosition),key=normalize(vec3(-.56,.76,.40));
        float nl=dot(normal,key),facing=clamp(dot(normal,viewDir),0.,1.),roll=mix(.19,.032,toonPower);
        float light=celBand(nl,-.04,roll),top=celBand(nl,.74,roll),deep=1.-celBand(nl,-.55,roll);
        vec3 cool=mix(vec3(.60,.61,.74),vec3(.60,.52,.68),wet)+shadowDye*.14;
        vec3 shade=mix(cool,vec3(.98,.96,.95),light)-deep*.08+top*(vec3(.05)+rimDye*.07);
        shade*=1.+.15*smoothstep(-.6,.9,nl)-.06;
        // Warm light bleeds through where the shadow begins.
        shade+=dye[4]*.13*wet*exp(-pow((nl+.03)/.16,2.));
        vec3 half_=normalize(viewDir+key);float glint=dot(normal,half_);
        shade+=shine*(celBand(glint,.962,.012)*.62+celBand(glint,.86,.03)*.10+.14*celBand(1.-facing,.62,.05)*celBand(normal.y,.2,.1));
        outgoingLight=(outgoingLight*.3+diffuseColor.rgb*.70*day)*shade+lit*(.55+.45*day);
        float rim=(1.-celBand(facing,.25,roll*.8))*smoothstep(-.24,.68,nl);
        outgoingLight+=mix(rimDye,vec3(.8,.88,1.),.5*(1.-wet))*(rim*(.12+.2*toonPower)+.07*pow(1.-facing,3.4));
        #include <opaque_fragment>`)
  }
  const ink=new T.MeshBasicMaterial({side:T.BackSide,color:0xffffff}),line={value:new T.Color()},still=new T.Color(0x272c48),warm=dyes[1].clone().multiplyScalar(.30).lerp(new T.Color(0x251d38),.45)
  ink.customProgramCacheKey=()=>'faded-line'
  ink.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{toonPower:style,ash:u.ash,tide:u.tide,stream:u.stream,mood:u.mood,lips:u.lips,line,wide:{value:spec.line??1},rise:u.rise,after:{value:warm}})
    s.vertexShader='attribute vec4 part;uniform float toonPower,wide;varying float vH;\n'+shared+flow+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvH=position.y;transformed+=drift(position,part);')
      .replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 n=normalize(transformedNormal);
      gl_Position.xy-=n.xy*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.)*min(.0062*wide,.0017*gl_Position.w)*(.53+.74*toonPower)*(part.x>2.5&&part.x<3.5?.6:1.);
      gl_Position.z+=.0004*gl_Position.w;`)
    s.fragmentShader='varying float vH;uniform float ash;uniform vec3 line,after;uniform vec4 tide;uniform vec2 rise;\n'+s.fragmentShader
      .replace('#include <color_fragment>','if(ash>0.&&(vH-rise.x)/rise.y<mix(-.3,1.3,ash)+.13)discard;diffuseColor.rgb=mix(line,after,step(.001,tide.x)*step((vH-rise.x)/rise.y,mix(-.16,1.2,smoothstep(0.,.8,tide.x))));')
  }
  line.value.copy(still)
  return {body,ink,u,dyes,land(region,light=1){u.shadowDye.value.setHex(palettes[region][0]);u.rimDye.value.setHex(palettes[region][1]);u.day.value=light},dispose(){body.dispose();ink.dispose()}}
}
