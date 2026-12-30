// How the great dragon is painted: head and legs carry their picture, the scales of
// the long body are drawn here, row by row, so they stay sharp at any size.
import * as T from 'three'
import {palettes,toonUniforms} from '../../cast/toon.js'
export function skin(){
  const u={
    // tide: power 0 to 1, the clock, unused, hurt.
    tide:{value:new T.Vector4()},toonPower:{value:.6},shadowDye:{value:new T.Color(palettes[4][0])},rimDye:{value:new T.Color(palettes[4][1])},day:{value:1},
    // How much of him is there, from the nose back: 0 nothing, 1 all.
    shown:{value:1}
  }
  const body=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide})
  body.customProgramCacheKey=()=>'dragon-body'
  body.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    s.vertexShader=`varying vec3 vRest;varying vec4 vPart;attribute vec4 part;uniform vec4 tide;
      vec3 drift(vec3 p,vec4 q){
        float kind=floor(q.x*255.+.5),t=tide.y;
        if(kind<.5)return q.y*vec3(sin(t*1.5+p.y*1.1+p.z*.9),.5*sin(t*1.2+p.z*1.3+p.x),.7*cos(t*1.35+p.x*1.2))*.26;
        if(kind>1.5&&kind<2.5)return vec3(q.y*q.y*.16*sin(t*1.6+p.z*.55),0.,0.);
        if(kind>2.5&&kind<3.5)return q.y*vec3(sin(t*1.3-q.y*4.+q.z*20.),.7*cos(t*1.1-q.y*3.5+q.z*31.),0.)*1.3;
        return vec3(0.);
      }
      `+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;vPart=part;transformed+=drift(position,part);')
    s.fragmentShader=toonUniforms+`uniform float day,shown;uniform vec4 tide;varying vec3 vRest;varying vec4 vPart;
      // How deep a point lies on its own scale: x from middle to rim, y a number of the scale.
      vec2 scales(vec2 p){
        float row=floor(p.y);vec2 best=vec2(1.,0.);
        for(int k=0;k<2;k++){
          float r=row-float(k),x=p.x+.5*mod(r,2.),i=floor(x);vec2 d=vec2(fract(x)-.5,(p.y-r)*.62);
          float l=length(d*vec2(1.,.86))/.60;if(l<1.){best=vec2(l,fract(sin(i*12.9+r*78.2)*437.5));break;}
        }
        return best;
      }
      `+s.fragmentShader
      .replace('#include <color_fragment>',`
        float here=9.;if(shown<.999){here=shown*132.-9.+vRest.z+1.6*sin(vRest.x*3.+vRest.y*4.)*sin(vRest.y*3.-vRest.z*1.7);if(here<0.)discard;}
        vec3 c=diffuseColor.rgb,lit=vec3(.25,.85,1.)*2.2*exp(-here*1.6)*step(here,8.9);float kind=floor(vPart.x*255.+.5),shine=0.,power=tide.x;
        vec3 bolt=vec3(.50,.80,1.);
        if(kind<.5){
          float warm=c.r-c.b;c=pow(c,vec3(1.12))*1.02;
          float metal=smoothstep(.06,.22,warm)*step(c.g,c.r);shine=max(metal,.45);
          vec3 r=vRest/8.2+vec3(0.,.40,-.33);
          float eye=smoothstep(.10,.30,warm)*exp(-dot((vec2(abs(r.x),r.y)-vec2(.105,.440))/vec2(.034,.020),(vec2(abs(r.x),r.y)-vec2(.105,.440))/vec2(.034,.020)))*step(.12,r.z);
          lit+=vec3(1.,.72,.16)*eye*(.7+1.3*power);
          float pearl=1.-smoothstep(.022,.034,length(r.xy-vec2(0.,.528)));pearl*=step(.05,r.z);
          lit+=mix(vec3(.62,.86,.95),bolt,power)*pearl*(.30+.12*sin(tide.y*1.6)+1.4*power);
          lit+=vec3(1.,.66,.20)*metal*step(.60,r.y)*power*(.45+.35*sin(tide.y*3.-r.y*30.));
        }else if(kind<1.5){
          float s=-vRest.z,a=atan(vRest.x,vRest.y+.08),belly=smoothstep(2.02,2.14,abs(a));
          vec2 q=scales(vec2(a*16./6.2832,s/.60));float edge=smoothstep(.62,.97,q.x);
          vec3 deep=mix(vec3(.022,.085,.40),vec3(.050,.18,.60),q.y*.7+.3*(1.-q.x)),rim=mix(vec3(.06,.34,.70),vec3(.09,.58,.62),smoothstep(.7,1.9,abs(a)));
          c=mix(deep,rim,edge*(.45+.5*smoothstep(.5,1.9,abs(a))));c*=1.-.45*smoothstep(.965,1.,q.x);
          float plate=fract(s/.95);vec3 cream=mix(vec3(.80,.74,.60),vec3(.93,.89,.78),smoothstep(0.,.8,plate));cream*=1.-.38*smoothstep(.90,1.,plate);
          c=mix(c,cream,belly);shine=.42*(1.-belly);
          // Power runs down his whole length.
          float run=fract(s*.012-tide.y*.55);lit+=vec3(.10,.62,.95)*edge*(1.-belly)*power*(.22+1.3*exp(-pow((run-.5)*7.,2.)));
        }else if(kind<2.5){
          float t=vPart.y;c=mix(vec3(.10,.44,.78),mix(vec3(.30,.78,.80),vec3(.90,.97,.96),smoothstep(.55,1.,t)),smoothstep(.05,.7,t));lit+=bolt*power*t*.35;
        }else if(kind<3.5){
          c*=.90+.24*vPart.z;c=mix(c,vec3(.28,.72,.74),smoothstep(.55,1.,vPart.y)*.7);lit+=bolt*power*vPart.y*.25;
        }else{c=mix(vec3(.80,.52,.14),vec3(1.,.82,.42),vPart.y);shine=.5;lit+=vec3(1.,.66,.2)*power*.35;}
        c=mix(c,vec3(1.,.86,.84),tide.w*.30);
        diffuseColor.rgb=c;`)
      .replace('#include <opaque_fragment>',`
        vec3 viewDir=normalize(vViewPosition),key=normalize(vec3(-.42,.80,.42));
        float nl=dot(normal,key),facing=clamp(dot(normal,viewDir),0.,1.),roll=mix(.19,.045,toonPower);
        float light=celBand(nl,.02,roll),top=celBand(nl,.70,roll),deep=1.-celBand(nl,-.5,roll);
        vec3 shade=mix(vec3(.44,.50,.68)+shadowDye*.14,vec3(1.05,1.04,1.02),light)-deep*.08+top*.10;shade*=.95+.14*smoothstep(-.6,.9,nl);
        float glint=dot(normal,normalize(viewDir+key));shade+=shine*(celBand(glint,.95,.015)*.55+celBand(glint,.84,.04)*.16);
        outgoingLight=(outgoingLight*.28+diffuseColor.rgb*.86*day)*shade+lit*(.7+.3*day);
        float rim=(1.-celBand(facing,.28,roll))*smoothstep(-.5,.6,-nl+.55*normal.y+.35);
        outgoingLight+=vec3(.28,.78,1.)*rim*(.14+.14*power)+rimDye*pow(1.-facing,3.)*.12;
        #include <opaque_fragment>`)
  }
  return {body,u,land(region,light=1){u.shadowDye.value.setHex(palettes[region][0]);u.rimDye.value.setHex(palettes[region][1]);u.day.value=light},dispose(){body.map?.dispose();body.dispose()}}
}
