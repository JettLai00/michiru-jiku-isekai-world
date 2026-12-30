// The same cel shading as Michiru's, for the 3D models of the people.
import * as T from 'three'
import {palettes,toonUniforms} from '../../cast/toon.js'

export function figureInk(style){
  const rimDye={value:new T.Color()},shadowDye={value:new T.Color()},glow={value:1},time={value:0}
  function paint(map){
    const m=new T.MeshLambertMaterial({map})
    m.customProgramCacheKey=()=>'folkModel'
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{rimDye,shadowDye,toonPower:style,folkGlow:glow})
      s.vertexShader='attribute float kind;varying float vKind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvKind=kind;')
      s.fragmentShader='varying float vKind;uniform float folkGlow;\n'+toonUniforms+s.fragmentShader.replace('#include <opaque_fragment>',`
        // Of a coat with a lining each sheet shows on its own side only.
        if(!gl_FrontFacing&&vKind>4.5&&vKind<5.5)discard;
        vec3 viewDir=normalize(vViewPosition),key=normalize(vec3(-.62,.75,.36));
        bool skin=vKind>1.5&&vKind<2.5,hair=vKind>2.5&&vKind<3.5;
        float nl=dot(normal,key),facing=clamp(dot(normal,viewDir),0.,1.);
        float roll=mix(.19,skin?.05:.03,toonPower);
        float band=celBand(nl,skin?-.2:-.02,roll),top=celBand(nl,.71,roll),deep=1.-celBand(nl,-.52,roll);
        vec3 cool=skin?vec3(.9,.74,.74)+shadowDye*.08:vec3(.66,.63,.71)+shadowDye*.15;
        vec3 shade=mix(cool,vec3(.97,.95,.95),band)-deep*(skin?.04:.08);
        shade+=top*(vec3(.06)+rimDye*.07);if(!skin)shade*=1.+.13*smoothstep(-.6,.9,nl)-.05;
        vec3 base=outgoingLight*.3+diffuseColor.rgb*.68*folkGlow;
        if(skin)base*=vec3(1.12,1.07,1.01);vec3 half_=normalize(viewDir+key);float glint=dot(normal,half_);
        if(!skin&&!hair)shade+=celBand(glint,.95,.02)*.05;
        outgoingLight=base*shade;
        float rim=(1.-celBand(facing,.239,roll*.79))*smoothstep(-.24,.68,nl);
        outgoingLight+=rimDye*(rim*(.12+.2*toonPower)+.07*pow(1.-facing,3.4))*(skin?.55:1.);
        #include <opaque_fragment>`)
    }
    return m
  }
  const ink=new T.MeshBasicMaterial({side:T.BackSide,color:0x251d38})
  ink.onBeforeCompile=s=>{
    s.uniforms.toonPower=style
    s.vertexShader='attribute float kind;uniform float toonPower;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      #ifdef USE_SKINNING
      vec3 n=normalize(transformedNormal);
      #elif defined(USE_INSTANCING)
      // Outwards: three.js has turned the one above round already.
      vec3 n=-normalize(normalMatrix*mat3(instanceMatrix)*normal);
      #else
      vec3 n=normalize(normalMatrix*normal);
      #endif
      gl_Position.xy-=n.xy*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.)*min(.0055,.0016*gl_Position.w)*(.53+.74*toonPower)*(kind>2.5&&kind<3.5?.6:1.);
      // Behind the thin locks, or it shows between them from afar.
      gl_Position.z+=kind>2.5&&kind<3.5?.0016:.0003;
      // No line behind a veil, or it would shine through as a dark one. None for
      // the sheets of a coat: from inside it would be a dark sheet of its own.
      if(kind>4.5&&(kind<5.5||kind>6.5))gl_Position=vec4(2.,2.,2.,1.);`)
  }
  return {paint,ink,time,land(region,light=1){shadowDye.value.setHex(palettes[region][0]);rimDye.value.setHex(palettes[region][1]);glow.value=light}}
}
