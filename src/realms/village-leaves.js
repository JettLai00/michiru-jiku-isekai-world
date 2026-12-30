import * as T from 'three'
const {PI,sin,cos}=Math
// One alpha-tested atlas for the canopy, two meadow plants and native speedwell.
// Express leaves in their own coordinates for a tapered tip and midrib.
function botanicalAtlas(rnd,sakura){
  // Everything is drawn in 256 unit tiles at twice that resolution.
  const S=2,res=512*S,bytes=new Uint8Array(4*res*res)
  let tile=0
  function brush(x,y,rx,ry,a,col,point=false){
    x*=S;y*=S;rx*=S;ry*=S
    const s=sin(a),c=cos(a),px=rx*Math.abs(c)+ry*Math.abs(s),py=rx*Math.abs(s)+ry*Math.abs(c)
    for(let j=Math.max(3,Math.floor(y-py));j<=Math.min(256*S-4,y+py);j++)for(let i=Math.max(3,Math.floor(x-px));i<=Math.min(256*S-4,x+px);i++){
      const u=((i-x)*c+(j-y)*s)/rx,v=((j-y)*c-(i-x)*s)/ry
      if(u*u+(point?Math.abs(v)**1.45:v*v)>1)continue
      let k=4*(i+256*S*(tile%2)+(j+(tile>1?256*S:0))*res)
      const t=point?1+.21*u+(v>.05?.084:v<-.05?-.134:.19):1+.14*u
      for(let n=0;n<3;n++)bytes[k++]=Math.min(255,col[n]*t)
      bytes[k]=255
    }
  }
  function stem(x,y,u,v,w,c){
    brush((u+x)/2,(v+y)/2,.53*Math.hypot(u-x,v-y),w,Math.atan2(v-y,u-x),c)
  }
  // The crown has its own seed. Keep the caller's sequence where it was, since
  // the same numbers go on to place trees, fences and flower beds.
  for(let i=0;i<1159;i++)rnd()
  let seed=4728
  const r=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  // Uneven twigs leave a torn rim. Small leaves or blossoms overlap along them,
  // from shaded ones underneath to sunlit ones on top.
  const sprays=[]
  for(let j=0;j<13;j++){
    const a=j*2.4+r(-.3,.3),d=r(66,114),turn=r(-.45,.45),count=Math.round(d/(sakura?4.6:6))
    stem(128,128,128+cos(a)*d*.95,128+sin(a)*d*.95,1.1,[82,58,54])
    for(let l=1;l<=count;l++){
      const t=l/count,b=a+turn*t*t
      sprays.push([128+cos(b)*d*t+r(-9,9),128+sin(b)*d*t+r(-9,9),b+(l%2?1:-1)*r(.2,1.35),.3+.5*t+r(-.3,.4)])
    }
  }
  for(let i=0;i<(sakura?95:30);i++){const a=r(0,2*PI),d=(sakura?84:52)*Math.sqrt(r());sprays.push([128+d*cos(a),128+d*sin(a),r(0,2*PI),r(.2,1)])}
  sprays.sort((a,b)=>a[3]-b[3])
  for(const [x,y,a,depth] of sprays){
    const lit=Math.min(1,Math.max(0,depth))
    if(sakura){
      // Five notched petals, a blushing heart and a few pale stamens.
      const w=r(.3,.54),L=168+87*lit
      for(let j=0;j<5;j++){
        const b=a+2*j*PI/5,q=L*(.93+.07*sin(b))
        for(const side of [-1,1])brush(x+8.4*w*cos(b+side*.25),y+8.4*w*sin(b+side*.25),7.6*w,4.5*w,b+side*.25,[q,q*.95,q*.985])
        brush(x+4*w*cos(b),y+4*w*sin(b),4.6*w,1*w,b,[L*.95,L*.62,L*.7])
      }
      for(let j=0;j<5;j++)brush(x+4.6*w*cos(a+1.257*j+.6),y+4.6*w*sin(a+1.257*j+.6),1*w,1*w,0,[255,226,150])
      brush(x,y,2*w,2*w,0,[226,128,120])
    }else{
      const L=78+156*lit,size=r(.8,1.2)
      brush(x+7*size*cos(a),y+7*size*sin(a),9.5*size,4.2*size,a,[L,L,L*.96],true)
      brush(x+5*size*cos(a),y+5*size*sin(a),7*size,.5,a,[Math.min(255,L*1.2),L*1.16,L])
    }
  }
  for(tile=1;tile<4;tile++){
    for(let n=0;n<56;n++){
      const a=PI*(.17+rnd()*.66),h=22+rnd()*121
      brush(128+(rnd()-.5)*120+.5*h*cos(a),.47*h*sin(a),h*.57,2+rnd()*4.8,a,[85+rnd()*67,107+rnd()*76,36+rnd()*37],true)
    }
    if(tile>1)for(let i=0;i<5;i++){
      const x=39+i*43+rnd()*18,y=136+rnd()*88
      stem(x, y, 128+(x-128)*.68,1,2.17,[74,112,50])
      for(let j=0;j<6;j++){
        const angle=PI/2+(j%2?1:-1)*.914
        brush(x+(128-x)*(.36-.044*j)+14*cos(angle),42+j*(y-54)*.151,18,7,angle,[104,160,68],true)
      }
      const f=.53+rnd()*.59
      for(let j=0;j<7;j++){
        const a=j*2*PI/7
        brush(x+13*f*cos(a),y+12*f*sin(a),14*f,7*f,a,tile===2?[255,111+71*rnd(),83+96*rnd()]:[255,209+46*rnd(),72+155*rnd()])
      }
      brush(x,y,8*f,7*f,1,[251,143,24])
      brush(x+1.5,y+2,5*f,4*f,1,[255,241,129])
    }
  }
  const tex=new T.DataTexture(bytes,res,res)
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.needsUpdate=true
  return tex
}

export function leafBeds({scene,clock,mobile},rnd,sakura=false){
  const pos=[],uv=[],col=[],idx=[],norm=[]
  let own=9127
  const vary=(a,b)=>a+(b-a)*((own=Math.imul(own,1664525)+1013904223>>>0)/4294967296)
  function sprig(tile,x,y,z,w,h,angle,tilt,top,base){
    const k=pos.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const a=w*(u-.5),b=h*(v-.5)
      pos.push(x+a*cos(angle)+b*sin(tilt)*sin(angle),y+b*cos(tilt),z-a*sin(angle)+b*sin(tilt)*cos(angle))
      uv.push((tile%2+u)*.5,((tile>1?1:0)+v)*.5)
      const c=v?top:base
      col.push(c.r,c.g,c.b);norm.push(b*sin(tilt)*sin(angle)*.4/h,.96,.26)
    }
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  // Leaves face out of the crown in small tilted tufts. Normals follow the ball
  // rather than the card, so sun and shade fall on one soft, broken mass.
  const out=new T.Vector3(),face=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(),at=new T.Vector3(),n=new T.Vector3()
  function crown(x,y,z,r,tint,back=false){
    for(let i=back?21:57;i>0;i--)rnd()
    const count=back?mobile?7:9:(mobile?17:27)*(sakura?1.45:1)|0,w=r*(back?.78:mobile?.68:.58)*(sakura?1.08:1),turn=vary(0,6.28)
    for(let j=0;j<count;j++){
      const a=j*2.4+turn,b=Math.asin(2*(j+.5)/count-1)
      out.set(cos(b)*sin(a),sin(b),cos(b)*cos(a))
      face.copy(out).add(at.set(vary(-.62,.62),vary(-.3,.66),vary(-.62,.62))).normalize()
      side.set(0,1,0).cross(face)
      if(side.lengthSq()<.03)side.set(1,0,0)
      side.normalize().applyAxisAngle(face,vary(-1.6,1.6));up.copy(face).cross(side)
      const d=r*(sakura?vary(.85,.99):vary(.66,1.06)),size=w*vary(.8,1.22)
      // Hue drifts from tuft to tuft, and the underside stays in shelter.
      const c=new T.Color(tint).offsetHSL(vary(-.018,.022),0,0).multiplyScalar((.98+.3*out.y)*vary(.86,1.22))
      const k=pos.length/3
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        at.set(x+out.x*d,y+out.y*d*.88,z+out.z*d).addScaledVector(side,u*size).addScaledVector(up,v*size).addScaledVector(out,sakura?-.05*size:-.24*size)
        pos.push(at.x,at.y,at.z)
        n.set((at.x-x)/r,(at.y-y)/r+.14,(at.z-z)/r).normalize()
        norm.push(n.x,n.y,n.z)
        uv.push((u*.98+1)*.25,(v*.98+1)*.25)
        const f=.9+.13*n.y;col.push(c.r*f,c.g*f,c.b*f)
      }
      idx.push(k,k+1,k+2,k,k+2,k+3)
    }
    return count*4
  }
  function clump(x,y,z,h,blossoms){
    const tile=blossoms?(rnd()>.5?2:3):1,angle=rnd()*PI
    const shade=new T.Color(.21,.22,.067),tip=blossoms?new T.Color(1,.86,.75):new T.Color(.65,.69,.32)
    for(let j=0;j<3;j++)sprig(j===2?1:tile,x,y+h*.42,z,h*1.21,h,angle+j*PI/3,.41*(rnd()-.5),tip,shade)
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx)
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(col,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
    const m=new T.MeshLambertMaterial({map:botanicalAtlas(rnd,sakura),alphaTest:.324,side:T.DoubleSide,vertexColors:true})
    m.onBeforeCompile=s=>{
      s.uniforms.breeze=clock
      s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.x+=.048*sin(breeze*1.45+position.x+position.y*.74+position.z*.63)*uv.y;
        transformed.y+=.031*cos(.91*breeze+position.z+position.x*.78);
      `)
      s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',`
        // Thin out a card that is seen from its edge.
        float slant=abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition)));
        if(diffuseColor.a<.3+.8*(1.-smoothstep(.1,.38,slant)))discard;
        diffuseColor.rgb/=max(.3,diffuseColor.a);
      `).replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal*=faceDirection;')
        // Sun filters through thin leaves and petals from every side.
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
          totalEmissiveRadiance+=diffuseColor.rgb*${sakura?'.4':'.3'};`)
    }
    const mesh=new T.Mesh(g,m)
    mesh.name='Leaves and flower beds';mesh.receiveShadow=true;scene.add(mesh)
  }
  return {clump,crown,finish}
}
