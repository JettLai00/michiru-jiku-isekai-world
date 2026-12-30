import {DataTexture,RedFormat,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping,MeshLambertMaterial} from 'three'

// Bake a small orthographic depth field of the town. The landscape shadow
// camera stops at the opposite shore. This one covers the citadel only,
// at a resolution chosen for the view from the nearest playable headland.
export function cloudcourt(){
  const n=640,depth=new Uint8Array(n*n)
  const sun=new DataTexture(depth,n,n,RedFormat)
  sun.magFilter=sun.minFilter=LinearFilter
  sun.needsUpdate=true
  function expose(mesh){
    const {attributes,index}=mesh.geometry
    const v=attributes.position,ids=index.array
    const c=Math.cos(mesh.rotation.y),s=Math.sin(mesh.rotation.y)
    const projected=new Float32Array(v.count*3)
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
      projected[3*i]=3*(mesh.position.x+62+92+c*x+s*z+.83*y)-.5
      projected[3*i+1]=3*(mesh.position.z+215+105+c*z-s*x-.61*y)-.5
      projected[3*i+2]=Math.max(0,y*2)
    }
    for(let i=0;i<ids.length;i+=3){
      const a=3*ids[i],b=3*ids[i+1],d=3*ids[i+2]
      const x=projected[a],y=projected[a+1],z=projected[a+2]
      const X=projected[b],Y=projected[b+1],Z=projected[b+2]
      const u=projected[d],v=projected[d+1],w=projected[d+2]
      const dx=X-x,dy=Y-y,du=u-x,dv=v-y,det=dx*dv-du*dy
      if(Math.abs(det)<.0001)continue
      const l=Math.max(0,Math.ceil(Math.min(x,X,u))),r=Math.min(n-1,Math.floor(Math.max(x,X,u)))
      const t=Math.max(0,Math.ceil(Math.min(y,Y,v))),f=Math.min(n-1,Math.floor(Math.max(y,Y,v)))
      for(let row=t;row<=f;row++)for(let col=l;col<=r;col++){
        const q=((col-x)*dv-(row-y)*du)/det
        const p=((row-y)*dx-(col-x)*dy)/det
        if(q<0||p<0||q+p>1)continue
        const k=col+row*n
        depth[k]=Math.max(depth[k],Math.round(z+q*(Z-z)+p*(w-z)))
      }
    }
  }
  const material=new MeshLambertMaterial({vertexColors:true})
  material.sunAtlas=sun
  material.grain=grainTile()
  // The masonry carries its own joints and relief, so the shared bump stays low.
  material.userData.bump=.35
  material.onBeforeCompile=s=>{
    s.uniforms.townShadow={value:sun}
    s.uniforms.townGrain={value:material.grain}
    s.vertexShader='attribute float matter;varying vec3 towerPoint,towerNormal,towerLocal;varying float towerMatter;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      towerPoint=(modelMatrix*vec4(position,1.)).xyz+vec3(62.,0.,215.);
      towerNormal=mat3(modelMatrix)*normal;
      towerLocal=position;towerMatter=matter;
    `)
    s.fragmentShader=`varying vec3 towerPoint,towerNormal,towerLocal;varying float towerMatter;uniform sampler2D townShadow,townGrain;
      float townHash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.85);}
      float townLayer(float x){float i=floor(x),f=x-i;return mix(townHash(vec2(i,1.7)),townHash(vec2(i+1.,1.7)),f*f*(3.-2.*f));}
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 tN=normalize(towerNormal),tP=towerPoint;
      float tKind=floor(towerMatter+.5),tRelief=0.;
      {
        vec3 c=diffuseColor.rgb;
        vec2 along=normalize(vec2(-tN.z,tN.x)+vec2(1e-4,0.));
        float level=step(.72,abs(tN.y)),run=dot(tP.xz,along);
        vec2 wall=mix(vec2(run,tP.y),tP.xz,level);
        float wide=texture2D(townGrain,tP.xz*.011+tP.y*.017).r,mid=texture2D(townGrain,wall*.071+.3).r,fine=texture2D(townGrain,wall*.41).g;
        float streak=texture2D(townGrain,vec2(wall.x*.13,wall.y*.011)+wide*.05).g;
        float damp=1.-smoothstep(.5,5.2,tP.y+4.*(mid-.5));
        if(tKind==1.||tKind==7.||tKind==10.){
          // Dressed blocks in staggered courses. No two have quite the same tone.
          vec2 size=mix(vec2(1.62,.78),vec2(1.7,1.7),level),q=wall/size;
          float row=floor(q.y);q.x+=.5*mod(row,2.)+.31*townHash(vec2(row,3.));
          vec2 id=vec2(floor(q.x),row),f=fract(q),w=fwidth(wall/size);
          float seen=(1.-smoothstep(.16,.62,max(w.x,w.y)))*step(tKind,9.);
          // Some neighbours were cut as one long block.
          float pair=step(.66,townHash(vec2(floor(q.x*.5),row+31.))),half_=mod(id.x,2.);
          if(pair>.5){f.x=(f.x+half_)*.5;id.x-=half_;}
          vec2 rim=min(f,1.-f)*size*vec2(1.+pair,1.);
          float edge=min(rim.x,rim.y)+.05*(fine-.5),joint=1.-smoothstep(.006,.06,edge);
          float tone=townHash(id),group=townHash(floor(id/vec2(3.,4.))+7.);
          c*=mix(1.,.84+.24*tone,seen)*(.86+.2*group);
          c=mix(c,c*vec3(1.05,.95,.8),.6*step(.72,townHash(id+9.))*seen);
          c=mix(c,c*vec3(.45,.41,.4),joint*seen*(.35+.6*mid));
          tRelief=(smoothstep(0.,.11,edge)*.075+tone*.02)*seen+mid*.04+fine*.022;
          // Rain carries soot down the wall. Lichen takes the quiet corners.
          c*=mix(vec3(1.),vec3(.5,.5,.54),smoothstep(.45,.75,streak)*(1.-level)*.75);
          c=mix(c,c*vec3(.98,.86,.56),smoothstep(.52,.7,wide*.6+mid*.42)*.5);
          c*=.84+.3*mid;
          c=mix(c,c*vec3(.36,.42,.36),damp*.8);
          c=mix(c,vec3(.03,.055,.026)*(.5+fine),(1.-smoothstep(.5,1.5,tP.y+(mid-.5)*1.6))*.86);
          if(tKind==7.){
            float ivy=texture2D(townGrain,vec2(run*.019,.37)).r*1.4+.7*(mid-.5)+.5*(fine-.5);
            float reach=smoothstep(.77,.86,ivy-.035*max(0.,mod(tP.y-1.,12.)-3.));
            vec3 leaves=mix(vec3(.018,.05,.014),vec3(.15,.23,.045),fine*.75+.35*mid);
            leaves=mix(leaves,vec3(.33,.1,.03)*(.5+fine),smoothstep(.55,.7,wide)*.7);
            c=mix(c,leaves,reach*(1.-level));tRelief=mix(tRelief,fine*.3,reach);
          }
        }else if(tKind==2.){
          // Tilted beds, split by upright cracks, with moss on every ledge.
          float lie=tP.y+run*.13+5.*wide+1.1*mid;
          float bed=townLayer(lie*.62),seam=townLayer(lie*2.3);
          float split=smoothstep(.02,.2,abs(townLayer(run*.33+tP.y*.06+2.*mid)-.5));
          float body=dot(c,vec3(.3,.5,.2));
          c=mix(vec3(.075,.073,.078),vec3(.36,.315,.262),clamp(bed*.7+seam*.55-.12,0.,1.))*(.42+4.6*body)*(.55+.45*split)*(.7+.5*fine);
          float moss=smoothstep(.2,.62,tN.y+.7*(mid-.5));
          c=mix(c,vec3(.1,.155,.03)*(.45+1.1*fine),moss*.85);
          c=mix(c,c*vec3(.33,.38,.36),damp*.85);
          tRelief=bed*.42+seam*.2+split*.34+fine*.12;
        }else if(tKind==3.){
          vec2 turn_=mat2(.8,.6,-.6,.8)*(tP.xz+tP.y*vec2(.83,-.71));
          float leaf=.5*texture2D(townGrain,turn_*.31).g+.5*texture2D(townGrain,turn_*.47).g,mass=texture2D(townGrain,turn_*.12).r;
          c*=.34+.62*smoothstep(.25,.7,mass)+.7*smoothstep(.36,.68,leaf);
          c=mix(c,c*vec3(1.7,.95,.45),smoothstep(.56,.72,wide)*.45);
          tRelief=mass*.3+leaf*.1;
        }else if(tKind==4.){
          // Fired tiles, each a little different, bleached along the ridges.
          float pitch=tP.y*1.55,row=floor(pitch),q=run*1.7+.5*mod(row,2.);
          float seen=1.-smoothstep(.2,.8,max(fwidth(pitch),fwidth(run*1.7)));
          float f=fract(pitch),g=abs(fract(q)-.5)*2.,lip=1.-smoothstep(.04,.2,f-.09*g*g);
          float tone=townHash(vec2(floor(q),row));
          c*=mix(1.,.72+.5*tone,seen);
          c=mix(c,c*vec3(1.5,1.25,.95)+vec3(.018,.02,.022),step(.86,tone)*seen*.7);
          c*=1.-seen*(.5*lip+.22*smoothstep(.86,.98,g));
          c=mix(c,c*vec3(1.6,1.32,1.02)+vec3(.02),smoothstep(.45,.75,wide)*.45);
          c=mix(c,vec3(.07,.1,.045),smoothstep(.56,.75,streak)*.4);
          tRelief=(f*.09-.05*smoothstep(.8,1.,g)+tone*.02)*seen+mid*.02;
        }else if(tKind==5.){
          c*=.5+.55*mid+.2*fine;
          c=mix(c,vec3(.09,.2,.16),smoothstep(.55,.75,streak*.7+mid*.35)*.55);
          tRelief=mid*.03;
        }else if(tKind==8.){
          vec2 q=mat2(1.,1.,-1.,1.)*wall*1.9;float w=fwidth(q.x)+fwidth(q.y);vec2 f=abs(fract(q)-.5);
          c*=.8+.5*townHash(floor(q))*(1.-smoothstep(.3,1.,w));c*=1.-.7*smoothstep(.42,.47,max(f.x,f.y))*(1.-smoothstep(.12,.5,w));
        }else if(tKind==9.){
          float fold=sin(run*6.2+tP.y*.35+3.*mid);c*=(.72+.22*fold)*(.82+.3*fine);tRelief=fold*.045;
        }else if(tKind==6.){
          vec3 L=towerLocal;float plank=L.y*3.1,seen=1.-smoothstep(.2,.7,fwidth(plank));
          float g=texture2D(townGrain,vec2((L.x+L.z)*.09,L.y*.9)).g,gap=1.-smoothstep(.03,.12,min(fract(plank),1.-fract(plank)));
          c*=(.62+.62*g)*(1.-.5*gap*seen);tRelief=g*.05-gap*seen*.05;
        }
        diffuseColor.rgb=c;
      }`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {
        vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r1=cross(b,normal),r2=cross(normal,a);
        float det=dot(a,r1),soft=1.-smoothstep(90.,330.,length(vViewPosition));
        vec3 v=abs(det)*normal-sign(det)*(dFdx(tRelief)*r1+dFdy(tRelief)*r2)*soft;
        if(dot(v,v)>0.)normal=normalize(v);
      }`).replace('#include <opaque_fragment>',`
      vec3 P=towerPoint, N=inverseTransformDirection(normal,viewMatrix),ald=diffuseColor.rgb;
      vec2 st=(P.xz+P.y*vec2(.83,-.61)+vec2(92.,105.))*(3./640.);
      float h=texture2D(townShadow,st).r*127.5;
      float shade=1.-smoothstep(.58,1.37,h-P.y)*step(st.x,.996);
      vec3 tRay=normalize(vec3(-.83,1.,.61));
      float nl=dot(N,tRay);
      float sunFace=shade*smoothstep(-.06,.51,nl);
      vec3 bounce=ald*(vec3(.29,.345,.454)+.095*N.y);
      outgoingLight=.37*outgoingLight+(tKind==8.?.75:.56)*bounce+ald*sunFace*vec3(.74,.572,.382);
      // Glazed tiles and gilding answer the sun only where they face it.
      vec3 tHalf=normalize(tRay+normalize(cameraPosition+vec3(62.,0.,215.)-P));
      float tGloss=max(dot(N,tHalf),0.);
      if(tKind==4.)outgoingLight+=(vec3(.05,.075,.12)*pow(tGloss,9.)*shade+vec3(.004,.014,.034))*(.6+.4*shade);
      if(tKind==5.)outgoingLight+=ald*(.14+.42*N.y*N.y+2.1*pow(tGloss,14.)*shade);
      if(P.y<3.)outgoingLight*=.71+.29*smoothstep(.08,2.35,P.y);
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey=()=>'cloudcourt-masonry'
  return {material,expose}
}
// Two octaves of soft, repeating noise. Red is broad and green is finer.
function grainTile(){
  const n=256,data=new Uint8Array(n*n*4)
  let seed=90217
  const roll=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  for(const [channel,first] of [[0,8],[1,16]]){
    const sum=new Float32Array(n*n)
    let weight=1
    for(let cells=first;cells<=128;cells*=2,weight*=.55){
      const grid=Float32Array.from({length:cells*cells},roll),step=n/cells
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const x=i/step,y=j/step,a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),t=v*v*(3-2*v)
        const at=(p,q)=>grid[p%cells+q%cells*cells]
        sum[j*n+i]+=weight*((at(a,b)*(1-s)+at(a+1,b)*s)*(1-t)+(at(a,b+1)*(1-s)+at(a+1,b+1)*s)*t)
      }
    }
    let low=Infinity,high=-Infinity
    for(const v of sum){low=Math.min(low,v);high=Math.max(high,v)}
    for(let i=0;i<n*n;i++){data[4*i+channel]=255*(sum[i]-low)/(high-low);data[4*i+3]=255}
  }
  const map=new DataTexture(data,n,n)
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter
  map.anisotropy=4;map.generateMipmaps=map.needsUpdate=true
  return map
}
