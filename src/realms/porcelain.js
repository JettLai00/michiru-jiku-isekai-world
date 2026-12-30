import * as T from 'three'

// Periodic cellular relief. Bake the hide once, including tangent derivatives,
// so a distant scale converges to the average colour instead of flickering.
function hide(){
  const size=384,cols=16,buf=new Float32Array(size*size),pixels=new Uint8Array(4*size*size)
  const rand=(a,b,k)=>{
    const n=Math.sin(((a+cols)%cols)*71.73+((b+cols)%cols)*23.61+k)*349.327
    return n-Math.floor(n)
  }
  const {sin,cos,abs,sqrt,min,max}=Math
  const offset=(x,y)=>((y+size)%size)*size+(x+size)%size
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=x*cols/size,j=y*cols/size+.16*abs(sin(i*3.14159))+.055*cos(i*5.08)
    let a=10,b=10,key,xx,yy
    for(let k=Math.floor(j)-1;k<=Math.floor(j)+1;k++)for(let h=Math.floor(i)-1;h<=Math.floor(i)+1;h++){
      const u=i-(h+.24+.49*(k&1)+.25*rand(h,k,0)),v=j-(k+.5+.26*rand(h,k,1))
      const d=u*u+v*v*.77
      if(d<a){b=a;a=d;key=rand(h,k,2);xx=u;yy=v}
      else if(d<b)b=d
    }
    const d=offset(x,y),lip=T.MathUtils.smoothstep(sqrt(b)-sqrt(a),.002,.122)
    const fissure=.04*sin(154*sqrt(xx*xx+(yy+.46)**2))+.023*cos(i*11+j*105)
    const relief=lip*(.73+.17*key+fissure-.5*a-.29*yy)
    buf[d]=relief
    pixels[d*4+2]=255*min(1,max(0,relief))
    pixels[d*4+3]=255*(key*.63+.31*lip)
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=offset(x,y)*4
    pixels[i]=min(255,max(0,128+160*(buf[offset(x-1,y)]-buf[offset(x+1,y)])))
    pixels[i+1]=min(255,max(0,128+160*(buf[offset(x,y-1)]-buf[offset(x,y+1)])))
  }
  const tex=new T.DataTexture(pixels,size,size)
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=2;tex.needsUpdate=true
  return tex
}
export function elderSurfaces(tex=null){
  const map=hide(),inhale={value:0},fire={value:0}
  const material=(role)=>{
    const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    m.customProgramCacheKey=()=>role
    m.onBeforeCompile=s=>{
      s.uniforms.hornRelief={value:map};s.uniforms.weather={value:tex}
      s.uniforms.inhale=inhale;s.uniforms.fire=fire
      const header='varying vec3 localP;varying vec3 localN;varying vec2 ribbon;uniform float inhale,fire;\n'
      s.vertexShader=header+'attribute vec2 flex;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        localP=position;localN=normal;ribbon=flex;
        ${role==='body'?`float v=smoothstep(5.,22.,position.y)*(1.-smoothstep(32.,52.,position.y));
        transformed.xz+=vec2(position.x*.028,(position.z+1.)*.047)*inhale*v;
        transformed.y+=v*inhale*.61;`:''}
        ${role==='wing'?'transformed.z+=.74*inhale*sin(3.14159*flex.y)*sin(flex.x*3.14159);':''}
      `)
      s.fragmentShader=header+'uniform sampler2D hornRelief,weather;\n'+s.fragmentShader
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 osN=normalize(localN);
        vec3 blend=pow(abs(osN),vec3(6.));
        blend/=max(.0001,dot(blend,vec3(1.)));
        vec3 p=localP*vec3(.138,.111,.117);
        p+=.018*sin(localP.yzx*1.37)+.018*sin(localP.zxy*.58);
        float enamel=smoothstep(.052,.24,vColor.r-vColor.b);
        float grain=texture2D(hornRelief,(p.xy+p.z*.33)*2.35).a;
        vec4 relief=texture2D(hornRelief,p.zy)*blend.x
                   +texture2D(hornRelief,p.xz)*blend.y
                   +texture2D(hornRelief,p.xy)*blend.z;
        float height=mix(relief.b,.77+.118*sin(23.*p.y+9.*p.x+9.*p.z+grain),enamel);
        float dist=length(vViewPosition);
        // Nacre is never one white. Slate gathers in the joints, honey on the
        // worn crowns, and long rain marks run down the flanks.
        vec2 age=vec2(localP.x+localP.z*.8,localP.y-localP.z*.22);
        float cloud=texture2D(weather,age*.0031+localP.x*.0011).r,fleck=texture2D(weather,age*.027).r,streak=texture2D(weather,vec2(age.x*.021,age.y*.0028)).r;
        float worn=smoothstep(.45,.95,height),joint=1.-smoothstep(.06,.42,height);
        vec3 hideTint=diffuseColor.rgb;
        ${role==='wing'?'float sheet=step(.0001,ribbon.y)*step(ribbon.y,.9999);':'const float sheet=0.;'}
        float scaly=(1.-enamel)*(1.-sheet);
        hideTint*=mix(vec3(1.),vec3(.66,.73,.92),smoothstep(.44,.62,cloud)*.62*scaly);
        hideTint*=mix(vec3(1.),vec3(1.08,.9,.68),smoothstep(.5,.66,fleck+.3*(cloud-.5))*worn*.55*scaly);
        hideTint*=mix(vec3(1.),vec3(.5,.45,.56),smoothstep(.53,.7,streak)*.5*scaly);
        hideTint*=mix(vec3(1.),vec3(.34,.29,.42),joint*.72*scaly*(1.-.6*smoothstep(40.,130.,dist)));
        // Horn and claw: dark at the quick, ringed by the years, pale at the edge.
        float years=.5+.5*sin(localP.y*5.2+localP.z*3.7+localP.x*1.3+fleck*4.);
        hideTint=mix(hideTint,hideTint*mix(vec3(.4,.3,.27),vec3(1.12,1.04,.86),smoothstep(.12,.8,years*.45+fleck*.75)),enamel*.8*(1.-sheet));
        float fired=0.;
        ${role==='body'?`// Standing in the melt has fired the feet and tail to black glaze.
        fired=(1.-smoothstep(1.5,10.5,localP.y+11.*(cloud-.5)+7.*(fleck-.5)))*smoothstep(4.,11.,length(localP.xz-vec2(0.,-4.)));
        hideTint=mix(hideTint,vec3(.055,.036,.044)*(.5+1.5*fleck),fired*.93);
        totalEmissiveRadiance+=vec3(1.5,.24,.025)*fired*joint*(1.-smoothstep(.5,6.5,localP.y))*(.55+.9*fire);`:''}
        diffuseColor.rgb=hideTint;
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 r1=cross(dy,normal),r2=cross(normal,dx);
        float det=dot(dx,r1);
        vec3 grad=sign(det)*(dFdx(height)*r1+dFdy(height)*r2);
        float bumpStrength=${role==='wing'?'.042':'.093'}*(1.-.83*smoothstep(24.,88.,dist));
        normal=normalize(max(.0000001,abs(det))*normal-bumpStrength*grad);
      `).replace('#include <opaque_fragment>',`
        vec3 V=normalize(vViewPosition);
        float rim=pow(1.-clamp(dot(normal,V),0.,1.),3.2);
        float k=smoothstep(.03,.94,height);
        vec3 key=normalize(vec3(-.58,.58,.68));
        float light=dot(normal,key);
        vec3 finish=mix(vec3(.53,.62,.81),vec3(1.16,1.09,.99),.62*k+.19*relief.a+.19*grain);
        float sheen=pow(max(0.,dot(normal,normalize(V+key))),23.);
        float wrapLight=smoothstep(-.58,.84,light);
        vec3 pearl=mix(vec3(.13,.19,.41),vec3(1.01,.78,.42),wrapLight);
        outgoingLight=outgoingLight*(.62+.11*wrapLight)*finish;
        outgoingLight+=diffuseColor.rgb*(.11+pearl*rim*.67);
        // Horn takes a polish that the dry hide does not.
        outgoingLight+=vec3(1.,.86,.66)*enamel*smoothstep(.86,.95,max(0.,dot(normal,normalize(V+key))))*.2;
        outgoingLight+=pearl*(.041+.31*sheen)*(.29+height)*(1.-.8*fired);
        vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
        outgoingLight+=vec3(1.,.26,.06)*pow(max(0.,dot(normal,-up)),3.)*(.072+fire*.084);
        ${role==='head'?'outgoingLight+=vec3(.056,.41,.95)*fire*smoothstep(5.,12.,localP.z)*smoothstep(1.2,3.5,1.8-localP.y);':''}
        ${role==='wing'?`if(ribbon.y>0.&&ribbon.y<1.){
          float along=ribbon.x,crosswise=ribbon.y;
          // Two sizes of vessel fork across thin skin, away from each finger.
          vec2 lane=vec2(along*.4,crosswise*.17+along*.05);
          float bigVein=1.-smoothstep(.05,.42,texture2D(hornRelief,lane*vec2(.8,1.)+.018*fleck).b);
          float smallVein=1.-smoothstep(.05,.42,texture2D(hornRelief,lane*vec2(2.7,3.4)+.03*fleck).b);
          float detail=1.-smoothstep(60.,190.,dist);
          float rays=pow(max(0.,sin(crosswise*3.14159)),.47);
          float fold=.5+.5*sin(crosswise*82.+sin(along*7.)*1.3);
          float thin=rays*smoothstep(.12,.85,along)*(.62+.76*fleck);
          vec3 sheetTone=mix(vec3(.5,.45,.62),vec3(1.12,.86,.74),rays)*(.7+.5*cloud+.2*fleck);
          sheetTone*=1.-.1*fold*detail-.3*bigVein-.15*smallVein*detail;
          sheetTone=mix(sheetTone,vec3(1.08,.95,.82),smoothstep(.62,.72,fleck+.18*(cloud-.5))*.24);
          outgoingLight*=sheetTone;
          // The eclipse shines through where the skin is thinnest.
          float through=pow(max(0.,dot(-V,normalize(mat3(viewMatrix)*vec3(-.64,.5,-.6)))),1.6);
          outgoingLight+=vec3(1.05,.27,.1)*thin*(.05+.5*through)*(1.-.62*bigVein-.3*smallVein*detail);
          outgoingLight+=vec3(1.,.23,.076)*fire*.2*rays*along;
          outgoingLight*=1.-.45*smoothstep(.93,1.,along+.05*(fleck-.5));
        }`:''}
        #include <opaque_fragment>`)
    }
    return m
  }
  return {pearl:material('head'),shell:material('body'),sail:material('wing'),
    tick(t,a){inhale.value=.47*Math.sin(.94*t)+a;fire.value=a}}
}
