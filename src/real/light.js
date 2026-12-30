// Natural surface response for the regions that opt out of the toon bands.
// Relief and tint come from world-space noise, so detail never slides.
export const realDeclarations=`
float realHeight(vec3 p,vec3 n){
  vec3 w=abs(n);
  vec2 q=w.y>.55?p.xz:w.x>w.z?p.zy:p.xy;
  return texture2D(dayNoise,q*.19).r*.075+texture2D(dayNoise,q*.83+.4).r*.02;
}
`
// Bump the shading normal by a height field without needing texture tangents.
export const realRelief=`
{
  vec3 rPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec3 rN=(vec4(normal,0.)*viewMatrix).xyz;
  float rD=length(vViewPosition),rFade=1.-smoothstep(30.,150.,rD);
  vec3 rX=dFdx(-vViewPosition),rY=dFdy(-vViewPosition);
  vec3 r1=cross(rY,normal),r2=cross(normal,rX);float rDet=dot(rX,r1);
  vec3 rGX=(vec4(rX,0.)*viewMatrix).xyz,rGY=(vec4(rY,0.)*viewMatrix).xyz;
  float rH=realHeight(rPos,rN),rHX=(realHeight(rPos+rGX,rN)-rH)*rFade,rHY=(realHeight(rPos+rGY,rN)-rH)*rFade;
  normal=normalize(abs(rDet)*normal-sign(rDet)*(rHX*r1+rHY*r2)*realBump);
  float rA=texture2D(dayNoise,rPos.xz*.037+rPos.y*.021).r,rB=texture2D(dayNoise,(rPos.xz+rPos.yy*vec2(.7,-.6))*.83).r;
  float rL=dot(diffuseColor.rgb,vec3(.25,.65,.1));
  diffuseColor.rgb=mix(vec3(rL),diffuseColor.rgb,realChroma)*(.62+.42*rA+.36*rB);
  // Grain and scuffs appear when the eye comes close.
  float rNear=1.-smoothstep(4.,16.,rD);
  vec2 rQ=abs(rN.y)>.55?rPos.xz:abs(rN.x)>abs(rN.z)?rPos.zy:rPos.xy;
  diffuseColor.rgb*=1.+rNear*(.5*(texture2D(dayNoise,rQ*vec2(1.9,4.)).r-.5)*.6+.42*(texture2D(dayNoise,rQ*4.7).r-.5));
}
`
export const realLight=`
  vec3 rSun=directionalLights[0].direction,rCol=directionalLights[0].color;
  float rNL=max(dot(normal,rSun),0.);
  // Open sky reaches upward faces. Undersides keep a warmer, darker bounce.
  outgoingLight+=reflectedLight.indirectDiffuse*(mix(realUnder,realOver,dUp)*mix(vec3(1.),vec3(.86,.98,1.16),realBlue*dUp)-1.);
  #ifdef USE_ALPHATEST
    // Thin leaves pass sunlight through toward the viewer.
    float rBack=pow(max(dot(-dEye,rSun),0.),3.)*.85+.16*(1.-rNL);
    outgoingLight+=diffuseColor.rgb*rCol*rBack*dCloud*vec3(.52,.6,.2)*realBack;
  #else
    float rF=pow(1.-dFacing,5.);
    outgoingLight+=dSky*rF*.16*dUp;
  #endif
  // Living toon. Keep the measured light, then gather it into painted steps
  // whose edges follow the relief. Distance hands over to plain daylight.
  float cN=dot(normal,rSun),cSpread=mix(.24,.045,toonPower);
  float cFar=1.-.6*smoothstep(60.,260.,length(vViewPosition)),cAmt=toonPower*cFar*realCel;
  float cSun=celBand(cN+dWeather*.12,.16,cSpread),cTop=celBand(cN+dWeather*.08,.66,cSpread*.85);
  float cScale=clamp((.09+.5*cSun+.4*cTop)/max(.14,cN),.42,1.7);
  outgoingLight+=reflectedLight.directDiffuse*dCloud*cAmt*(cScale-1.);
  float cShade=1.-cSun*smoothstep(.016,.2,dLit*dCloud);
  outgoingLight=totalEmissiveRadiance+max(outgoingLight-totalEmissiveRadiance,vec3(0.))*mix(vec3(1.),mix(vec3(.8),vec3(1.16),shadowDye),cAmt*cShade);
  #ifndef USE_ALPHATEST
    float cRim=(1.-celBand(dFacing,.2,cSpread*.6))*celBand(cN,-.1,.2);
    outgoingLight+=rimDye*rCol*cRim*cAmt*dCloud*(.012+.07*dLuma)*(.4+.6*dUp);
  #endif
`
