import {cloudcourt} from '../realms/cloudcourt.js'
import { DoubleSide, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial, MeshLambertMaterial, ShaderMaterial, PlaneGeometry, Color } from 'three'

// An opposite-shore landmark. Local origin is the waterline below the high keep.
// Build continuous profiles into a handful of opaque, independently culled batches.
export function buildCitadel(scene,clock,party) {
  const city=party&&cloudcourt(),standards=[]
  let seed = 707
  const roll = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  const pick = choices => choices[Math.floor(roll() * choices.length)]
  const { PI, sin, cos } = Math, tau = 2 * PI
  const pearl = 0xfff6de, alabaster = 0xfff9ee, stone = 0xe6dccb, shade = 0x918b9b
  const coping = 0xf8dfb0, brass = 0xe39a35, gold = 0xf0c662, window = 0x172842
  const blue = 0x1852a1, indigo = 0x243775, slate = 0x232956, red = 0xe03c38
  const positions = [], tints = [], indices = [], matters = []
  const small = typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches
  // What a pigment is made of. The town material reads this per corner:
  // 1 masonry, 2 crag, 3 foliage, 4 tiles, 5 gilding, 6 timber, 7 ivy wall.
  const made = new Map([
    [10,[coping]],[8,[window,0xffbc42,0x2066ab,0x28417a,0xffba59,0x367eb4,0x276bb4,0xffb33e,0xffb53a,0x6ce9ff]],[9,[red,0xc52037]],
    [1,[pearl,alabaster,stone,shade,0xc1b9b5,0x716779,0x687682,0x7b7c91,0x576785,0xcab9ab,0xded7cc,0x9b956e]],
    [2,[0x535963,0x656062,0x59505a,0x707775,0x6a6463,0x737074,0x414857,0x737877,0x545760]],
    [3,[0x90ae42,0x638435,0x90ac38,0x709139,0x798339,0x284e39,0x477338,0x749033,0x375c38,0x356a3d,0x789a3a,0x4b8438,0x93a93a,0x709b31]],
    [4,[blue,indigo,slate,0x273d69,0x255b8d,0xad4938,0x295683,0x64425a,0xb2553d]],
    [5,[brass,gold]],[6,[0x594155,0x996350,0x7d4434,0x543243,0x976146,0x674533,0x63372c,0x2f3654,0x8a6038]]
  ].flatMap(([kind,list])=>list.map(col=>[col,kind])))
  let ivied = false, trimmed = false
  const palette = new Map()
  const material = city?.material || new MeshLambertMaterial({vertexColors: true})
  function face(col, a, b, c, d) {
    let color = palette.get(col)
    if (!color) palette.set(col, color = new Color(col))
    let start = positions.length / 3
    let kind = made.get(col) ?? 0
    if(kind===1&&ivied)kind=7
    else if(kind===1&&trimmed)kind=10
    function vertex(p) {
      positions.push(p[0], p[1], p[2])
      const v = p[3] ?? 1
      tints.push(color.r*v,color.g*v,color.b*v);matters.push(kind)
    }
    vertex(a); vertex(b); vertex(c)
    indices.push(start,start+1,start+2)
    if (d) {
      vertex(d)
      indices.push(start,start+2,start+3)
    }
  }

  function commit(name, surface=material) {
    const geom = new BufferGeometry()
    geom.setAttribute('position', new Float32BufferAttribute(positions,3))
    geom.setAttribute('color', new Float32BufferAttribute(tints,3))
    if(surface===material)geom.setAttribute('matter', new Float32BufferAttribute(matters,1))
    geom.setIndex(indices)
    geom.computeVertexNormals()
    geom.computeBoundingSphere()
    const mesh = new Mesh(geom, surface)
    mesh.name = name
    mesh.position.set(-62,0,-215)
    scene.add(mesh)
    if(city&&surface===material&&!name.includes('Quay')&&name!=='Water gate')city.expose(mesh)
    positions.length = tints.length = indices.length = matters.length = 0
    return mesh
  }

  function ring(x,z,r,y,n,v=1) {
    return Array.from({length:n},(_,i)=>{
      const a = (i-.5)*tau/n
      return [x+sin(a)*r,y,z+cos(a)*r,v]
    })
  }
  function join(A,B,col) {
    for(let i=0; i<A.length; ++i) {
      const j=(i+1)%A.length
      face(col,A[i],A[j],B[j],B[i])
    }
  }
  function lid(A,col) {
    for(let i=1; i<A.length-1; ++i) face(col,A[0],A[i],A[i+1])
  }
  // Each row specifies the radius and level at the end of the previous course.
  function turn(x,z,n,profile,top) {
    let A
    for (const [r,y,col,v] of profile) {
      const B=ring(x,z,r,y,n,v)
      if(A) join(A,B,col)
      A=B
    }
    if(top) lid(A,top)
  }
  function block(x,z,w,d,y,h,col,a=0,taper=1) {
    const c=cos(a), s=sin(a)
    const rect=(r,u,v)=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>
      [x+(c*i*w+s*j*d)*.5*r,u,z+(-s*i*w+c*j*d)*.5*r,v])
    const A=rect(1,y,.77), B=rect(taper,y+h,1)
    join(A,B,col)
    lid(B,col)
    // Merlons and tall shafts stand on something, so a phone skips the hidden foot.
    if(!small||!(h>2.2||w>=.7&&w<1.25&&d<1.3&&h<1.3))lid(A.reverse(),shade)
  }

  // Each bay has a weathered recess, a hood moulding and a sill. The
  // glass grades from deep violet inside the arch to the sky at the foot.
  function bay(x,z,a,y,w,h,tint=0x367eb4,scale=1){
    const c=cos(a),s=sin(a),p=(u,v,f=0,l=1)=>[x+u*w*c+f*s,y+v*h,z-u*w*s+f*c,l]
    face(0x685571,p(-.68,-.06),p(.68,-.06),p(.68,.76),p(-.68,.76))
    face(0x685571,p(-.68,.76),p(.68,.76),p(0,1.13))
    face(tint,p(-.43,.05,.071,1.75),p(.43,.05,.071,1.75),p(.43,.72,.071,.45),p(-.43,.72,.071,.45))
    face(tint,p(-.43,.72,.071,.45),p(.43,.72,.071,.45),p(0,.94,.071,.17))
    face(coping,p(-.84,-.07,.14),p(.84,-.07,.14),p(.84,.036,.14),p(-.84,.036,.14))
    if(scale>1&&!small){
      face(brass,p(-.06,.042,.159),p(.06,.042,.159),p(.06,.93,.159),p(-.06,.93,.159))
      face(coping,p(-.55,.58,.167),p(.55,.58,.167),p(.55,.64,.167),p(-.55,.64,.167))
    }
  }
  function standard(x,z,a,y,w,h){
    const c=cos(a),s=sin(a)
    const p=(u,v,d=.14)=>[x+c*u*w+s*d,y+v*h,z-s*u*w+c*d]
    face(0xc52037,p(-.5,.14),p(.5,.14),p(.5,1),p(-.5,1))
    face(red,p(-.5,.14),p(0,0),p(.5,.14))
    face(gold,p(0,.29,.22),p(.31,.58,.22),p(0,.79,.22),p(-.31,.58,.22))
    face(red,p(0,.44,.29),p(.127,.58,.29),p(0,.67,.29),p(-.127,.58,.29))
    block(x+s*.18,z+c*.18,w*1.24,.5,y+h-.14,.35,brass,a)
  }
  // Lancets replace the surface between their stone jambs.
  function gallery(x,z,r,n,y,h,col=pearl,glass=window) {
    const distance=r*cos(PI/n), w=r*sin(PI/n)
    for(let i=0; i<n; ++i) {
      const s=sin(i*tau/n), c=cos(i*tau/n)
      const p=(u,v,g=1)=>[x+s*distance+c*u*w,y+h*v,z+c*distance-s*u*w,g]
      const L=p(-1,0), R=p(1,0), TL=p(-1,1,.74), TR=p(1,1,.74)
      if(small&&c<-.3){face(col,L,R,TR,TL);continue}
      const a=p(-.43,0), b=p(.43,0), l=p(-.43,.69), m=p(0,.96), t=p(.43,.69)
      if(city){
        const pane=(u,v,g)=>[...p(u,v,g)]
        const tint=(i+Math.floor(x+z))%5===0?0xffbc42:0x2066ab
        face(tint,pane(-.43,0,1.69),pane(.43,0,1.69),pane(.43,.69,.42),pane(-.43,.69,.42))
        face(window,l,t,m)
        if(w>1.05&&!small){
          const at=(u,v)=>[p(u,v)[0]+s*.11,p(u,v)[1],p(u,v)[2]+c*.11]
          face(brass,at(-.054,0),at(.054,0),at(.054,.78),at(-.054,.78))
          face(coping,at(-.43,.493),at(.43,.493),at(.43,.56),at(-.43,.56))
        }
      }else{
        face(glass,a,b,t,l);face(glass,l,t,m)
      }
      face(col,L,a,l,TL)
      face(col,b,R,TR,t)
      face(col,TL,l,m)
      face(col,m,t,TR)
      face(col,m,TR,TL)
    }
  }

  function pennant(x,z,y,length) {
    if(city){standards.push([x,z,y,length]);return}
    const A=[x,y,z], B=[x,y-1.65,z], C=[x+length*.55,y-.52,z+.9]
    const D=[C[0],C[1]-1.42,C[2]], E=[x+length,y-.17,z+.3]
    // The cloth alone needs both windings. Exactly one survives face culling.
    face(red,A,B,D,C); face(red,C,D,B,A)
    face(0xff763a,C,D,E); face(0xff763a,E,D,C)
  }

  function spire(x,z,r,y,tip,n,col,banner) {
    const s=tip-y, a=t=>y+t*s
    const roof = [[r,y],[r*1.28,a(.025),slate],[r*1.28,a(.072),brass],
      [r*.76,a(.27),col],[r*.47,a(.49),col],[r*.22,a(.73),col]]
    if (banner) {
      roof.push([r*.26,a(.76),gold],[r*.11,a(.84),col],[.19,tip,brass])
      pennant(x,z,tip-.46,Math.min(8,r*1.4))
      // Gilded seams reach up the shoulders of the high towers.
      for(let i=0;i<n;i+=2) {
        const t=(i-.5)*tau/n
        const p=(a,j,k)=>[x+sin(a)*roof[j][0]*k,roof[j][1],z+cos(a)*roof[j][0]*k]
        for(let j=2; j<5; j++) {
          for (const a of [t-.058,t+.058]) {
            const k=p(a,j,.975), l=p(a,j+1,.975), u=p(t,j,1.052), v=p(t,j+1,1.052)
            if(a<t) face(gold,k,u,v,l)
            else face(brass,u,k,l,v)
          }
        }
      }
    } else roof.push([.08,tip,brass])
    turn(x,z,n,roof,gold)
    if(city&&r>2.53&&s>8){
      // Dormers spring out of the hipped eave, varied by tower size.
      for(let j=0;j<n;j+=n===16?4:3){
        const angle=j*tau/n,c=cos(angle),d=sin(angle)
        if(c<-.4)continue
        const u=x+r*.953*d,v=z+r*.953*c,h=Math.min(2.41,s*.149)
        block(u,v,1.47,r*.491,a(.092),h,pearl,angle,.91)
        block(u,v,1.92,r*.59,a(.092)+h,1.27,indigo,angle,.12)
        bay(u+r*.25*d,v+r*.25*c,angle,a(.092)+h*.149,.712,h*.71)
      }
    }
  }

  function turret(x,z,base,cap,tip,r,roof=blue,style=0) {
    const n=style>1 ? small?12:16 : style ? small?10:12 : 8
    const h=cap-base, trim=Math.min(r*.14,h*.043)
    const sill=cap-Math.min(r*1.25,h*.34)-trim
    const crown=style===-1
    turn(x,z,n,[[r*1.07,base,null,.54],[r,base+.41*h,stone],
      [r,sill-1.8*trim,alabaster,.7],[r*1.2,sill-.52*trim,coping],
      [r*1.2,sill,style ? brass : shade]])
    if(crown) turn(x,z,n,[[r*1.2,sill],[r*1.2,cap-trim,pearl]])
    else gallery(x,z,r*1.2,n,sill,cap-trim-sill)
    turn(x,z,n,[[r*1.2,cap-trim],[r*1.2,cap,pearl]])
    if (crown) {
      lid(ring(x,z,r*1.2,cap,n),shade)
      for(let j=0;j<10;j++) {
        const a=j*tau/10
        block(x+sin(a)*r,z+cos(a)*r,.78,.87,cap,1.24,pearl,a)
      }
    } else spire(x,z,r*1.2,cap,tip,n,roof,style>1&&!small)
    if(small&&style>1&&!crown)pennant(x,z,tip-.46,Math.min(8,r*1.7))
    if(city&&r>1.7&&r!==3.2){
      const rows=Math.min(small?3:9,Math.max(1,Math.floor((sill-base-3)/6)))
      for(let i=0;i<n;i++){
        const a=i*tau/n,d=r*cos(PI/n)+.073
        if(cos(a)<(small?-.2:-.47))continue
        for(let j=0;j<rows;j++){
          const u=sill-4.96-5.38*j
          if(u<base+.51)continue
          const e=d+(u<base+.41*h?r*.044:0)
          if(i%3===0&&style>0&&j===0&&h>16)
            standard(x+e*sin(a),z+e*cos(a),a,u-1.23,1.46,4.4)
          else bay(x+e*sin(a),z+e*cos(a),a,u,Math.min(1.13,r*.33),2.62,(j+i)%4===2?0xffba59:0x28417a,r>3?2:1)
        }
      }
      turn(x,z,n,[[r*1.018,sill-2.19*trim],[r*1.073,sill-2*trim,coping],[r*1.073,sill-1.72*trim,shade]])
    }
    if (style>0) {
      for(let j=0; j<6; j++) {
        const a=(j+.5)*tau/6
        if(small&&cos(a)<0)continue
        block(x+sin(a)*r,z+cos(a)*r,.55,.8,base,h*.56,pearl,a,.73)
      }
    }
  }

  // The lake cliff is a single irregular skin. Ledged stone spurs and islands
  // share its foot, with vegetation concentrated along the breaks in slope.
  function spur(x,z,r,base,h) {
    const n=7, shift=roll()*r*.4
    const A=ring(x,z,r*1.23,base,n,.44)
    const B=ring(x+shift,z,r*.78,base+h*.74,n,.83)
    const C=ring(x+shift,z,r*.57,base+h,n)
    for(let i=0;i<n;i++) {
      B[i][1] += (roll()-.5)*h*.35
      C[i][1] -= roll()*h*.1
    }
    join(A,B,pick([0x535963,0x656062,0x59505a]))
    join(B,C,pick([0x707775,0x6a6463,0x737074]))
    lid(C,0x90ae42)
  }
  // Drooping skirts of needles. Every other tip hangs lower, so the outline
  // stays ragged from the opposite shore.
  function cypress(x,z,y,h,col) {
    const n=small?6:8, tiers=small?3:5, turnBy=roll()*tau
    if(!small)turn(x,z,4,[[h*.03,y-1,null,.3],[h*.02,y+h*.4,0x543243,.5]])
    for(let k=0;k<tiers;k++) {
      const t=k/tiers, wide=h*(.19-.135*t)*(.85+roll()*.3), low=y+h*(.12+.74*t), top=low+h*(.36-.17*t)
      const rim=Array.from({length:n},(_,i)=>{
        const a=turnBy+k+(i-.5)*tau/n, r=wide*(i%2?.62:1.12)*(.86+roll()*.28)
        return [x+sin(a)*r,low-(i%2?-.02:.045)*h+roll()*h*.02,z+cos(a)*r,.72+.5*t+(i%2?-.24:.12)]
      })
      const tip=[x+(roll()-.5)*h*.01,k===tiers-1?y+h:top,z,.6+.5*t]
      for(let i=0;i<n;i++) face(col,rim[i],rim[(i+1)%n],tip)
    }
  }
  const portYaw=.32, seats=[]
  const atPort=(a)=>cos(a-portYaw)>cos(.29)
  {
    const n=72
    const radii=Array.from({length:n},(_,i)=>.98+.07*sin(5*tau*i/n)+roll()*.075)
    let A
    for(const [r,y,material,scatter,v] of [
      [61,-3,0,1,.43],[58,5,0x414857,2,.83],[53,7,0x638435,1,.92],
      [51,13,0x737877,2,.86],[47,15,0x90ac38,.8,1],[41,16,0x709139,0,.87],
      [30,30,0x545760,0,.75]]) {
      const B=radii.map((rad,i)=>{
        const a=i*tau/n, d=r*rad+roll()*scatter
        return [d*sin(a),y+roll()*scatter,d*cos(a),(roll()*.48+.75)*v]
      })
      if(A) join(A,B,material)
      A=B
    }
    lid(A,0x798339)
    for(let i=0;i<n;i++) {
      const a=i*tau/n, rad=radii[i], r=rad*(55+roll()*8)
      const x=r*sin(a), z=r*cos(a), h=6+roll()*10
      if(atPort(a)) continue
      spur(x,z,3+roll()*3,-2,h)
      if(roll()<.48&&!small) spur(x*1.15,z*1.15,2+roll()*2,-2,3+roll()*3)
      for(let j=0; j<(small?3:4); j++) {
        const b=a+roll()*.09, d=rad*(45+roll()*7)
        const h=10+roll()*7,col=pick([0x284e39,0x477338,0x749033,0x375c38])
        if(cos(b)>-.72) cypress(sin(b)*d,cos(b)*d,5,h,col)
      }
      // A fringe of bright shrubs on the raised shore breaks up the crag.
      for(let j=0;j<9;j++) {
        const b=a+roll()*.09, d=rad*(46+roll()*8), r=1.2+roll()*2.3
        const x=d*sin(b), z=d*cos(b), y=10+(51-d/rad)*.9+roll()*3
        const col=pick([0x356a3d,0x789a3a,0x4b8438,0x93a93a,0x709b31])
        if(cos(b)>-.65 && j<7){
          if(!city){turn(x,z,5,[[r*.5,5,null,.32],[r,y,col],[r*.6,y+r*.68,col,1.17]],col);continue}
          // The scene layer plants leaves here. The crag only keeps the seats.
          if(!small||j%3===0)seats.push([x-62,y,z-215,r*(small?1.5:1),col])
        }
      }
    }
  }
  commit('Cloudcourt • island').userData.shrubs=seats

  function house(x,z,y,a) {
    const w=1.75+roll()*.75, d=1.8+roll(), e=y+3+roll()*3, top=e+2.7+roll()*1.55
    const c=cos(a),s=sin(a)
    const roof=pick([0x273d69,0x255b8d,0xad4938,0x295683,0x64425a,0xb2553d])
    const p=(u,b,v)=>[x+u*c+v*s,b,z+v*c-u*s]
    block(x,z,2*w,2*d,y-2,e-y+2,pick([stone,pearl,coping,0xcab9ab]),a)
    if(city){
      block(x,z,2*w+.42,2*d+.42,e-.332,.33,0x594155,a)
      for(const i of [-1,1]){
        const u=i*w*.886
        block(x+u*c+s*d,z-u*s+c*d,.191,.22,y,e-y,0x996350,a)
        if(!small)bay(x+i*c*(w+.062),z-i*s*(w+.062),a+i*PI/2,e-2.59,.84,1.64)
      }
      block(x,z,2*w+.24,2*d+.24,e-2.97,.24,0xad7971,a)
    }
    const W=w+.42, D=d+.43
    const A=p(-W,e,D), B=p(W,e,D), C=p(W,e,-D), F=p(-W,e,-D)
    const L=p(0,top,D*.59), R=p(0,top,-D*.59)
    face(roof,A,B,L); face(roof,C,F,R)
    face(roof,L,B,C,R); face(roof,F,A,L,R)
    lid([F,C,B,A],slate)
    for(const i of [-1,1]) {
      const u=i*w*.46
      if(city)bay(x+u*c+s*(d+.079),z-u*s+c*(d+.079),a,e-2.51,.68,1.51,x%4>1?0xffb33e:window)
      else block(x+u*c+s*d,z-u*s+c*d,.66,.35,e-2.48,1.52,window,a)
    }
    if (roll()<.39) block(x-w*.61*c,z+w*.61*s,.66,.66,e,top-e+.33,shade,a)
  }
  function quarter(count,r,y) {
    for(let i=0;i<count;i++) {
      const a=tau*i/count+.054, d=r+roll()*1.2
      if(cos(a)<(small?-.2:-.45) || (sin(a)>.8 && Math.abs(d*cos(a)-10)<4)) continue
      house(d*sin(a),d*cos(a),y,a+(roll()-.5)*.64)
    }
  }
  function rampart(r,base,y,n) {
    const col = r>30 ? 0xded7cc : pearl
    ivied=!!city
    turn(0,0,n,[[r+1,base,null,.46],[r,y-1.8,col,.87],
      [r+.51,y-1.2,shade],[r+.51,y,stone]],0x9b956e)
    ivied=false
    for(let i=0;i<n;i++){
      const a=i*tau/n, s=sin(a), c=cos(a)
      if(c<-.4) continue
      if(city&&i%2===0){
        const w=r>40?1.03:1.22
        if(i%10===0)standard((r+.21)*s,(r+.21)*c,a,y-6.8,1.51,5.31)
        else bay((r+.43)*s,(r+.43)*c,a,y-5.24,w,2.77,window)
      }
      block((r-.55)*s,(r-.55)*c,.9,1.04,y,.83,pearl,a)
      if(i%2===1) block((r+.13)*s,(r+.13)*c,.75,.98,base,y-base-.84,coping,a,.82)
    }
  }
  rampart(43,12,21,small?84:112)
  quarter(40,38,21)
  rampart(34,16,29,small?64:83)
  quarter(31,30,29)
  rampart(25,23,39,small?48:68)
  quarter(21,20,39)
  for(let i=-5;i<=6;i++) {
    const a=i*.34+.06
    const y=25+roll()*4
    turret(43*sin(a),43*cos(a),12,y,y+7+roll()*7,2.18,pick([slate,indigo,blue]),i%2===0?-1:0)
  }
  for(let j=-4;j<=5;j++) {
    const a=j*.49+.13, y=34+roll()*7
    turret(34*sin(a),34*cos(a),20,y,y+10+roll()*7,2.38,pick([blue,indigo]),j%3===1?-1:0)
  }
  for(let i=0;i<17;i++) {
    const a=i*.195-1.65
    const r=25.5
    block(sin(a)*r,cos(a)*r,1.55,1.87,26,12.7,pearl,a,.65)
  }
  commit('Cloudcourt • terraces')

  // Arched spandrel in the XY plane with a projected archivolt and keystone.
  function arcade(x,z,y,w,rise,deck,d,trim) {
    const n=16
    let a,b,c
    for(let i=0; i<=n; ++i) {
      const theta=PI*(i/n-.5), u=x+w*.5*sin(theta), h=y+rise*cos(theta)
      const A=[u,h,z+d],B=[u,h,z-d],C=[u,deck,z+d]
      if(i) {
        face(0x716779,a,b,B,A)
        face(stone,a,A,C,c)
        face(stone,B,b,[c[0],deck,z-d],[u,deck,z-d])
        const col = i%2 ? coping : pearl
        const p=(t,k)=>[t[0],t[1]+k,z+d+.37]
        trimmed=true;face(col,p(a,0),p(A,0),p(A,trim),p(a,trim));trimmed=false
        face(shade,a,p(a,0),p(A,0),A)
      }
      a=A; b=B; c=C
    }
    if(city){
      // A carved keystone with a small gilded boss.
      block(x,z,trim*1.1,d*2+1.16,y+rise-.4*trim,trim*1.75,coping,0,1.16)
      block(x,z+d+.62,trim*.5,.16,y+rise+.16*trim,trim*.55,brass,PI/4,.5)
    }else block(x,z,trim*1.47,d*2+1.34,y+rise-.68*trim,trim*2.13,brass)
  }

  // Elevated flying buttresses hold up a small cloister on the western edge.
  arcade(-25,6,38,16,10.2,50,1.5,.93)
  block(-25,6,16,3.75,50,1.36,coping)
  turret(-34,6,26,58,82,3.17,blue,2)
  turret(-15,6,33,61,78,4,indigo,1)
  arcade(22,0,37,18,13.1,52,1.8,1.06)
  block(22,0,18,4.2,52,1.32,coping)
  turret(32,0,24,56,73,3.7,indigo,-1)
  turret(27,-11,24,46,58,3.12,blue)
  turret(15,-6,32,71,100,3.32,blue,2)
  turret(12,5,37,59,73,4,blue,1)
  turret(17,12,35,48,64,3.18,indigo,1)
  turret(-11,19,36,49,60,2.94,blue)
  turret(-23,-9,29,56,69,2.72,blue)
  turret(-19,-7,34,67,87,3.49,indigo,1)

  // The keep steps back in two rings. Pale ribs frame a double-height lantern.
  turn(0,0,24,[[15,36,null,.63],[14,54,pearl],[14.8,55,coping],
    [14.8,56,brass],[12.42,61,slate]],slate)
  for(let j=0; j<10; j++) {
    const a=tau*j/10, e=57+roll()*7
    turret(13.3*sin(a),13.3*cos(a),39,e,e+12+roll()*5,2.05,blue)
  }
  turn(-3,-2,16,[[10,57],[9,69,alabaster],[10,70,brass]])
  gallery(-3,-2,10,16,70,8)
  turn(-3,-2,16,[[10,78],[10.73,78.5,coping],[10.73,80,brass],[7,84,indigo]],indigo)
  for(let j=0; j<6; j++) {
    const a=(j+.5)*tau/6
    turret(-3+9.4*sin(a),-2+9.4*cos(a),54,78,91+roll()*4,1.52,blue)
  }
  turret(-3,-2,78,89,115,5.82,blue,2)

  // The great hall rises over the curtain wall. Its sun window has an inlaid
  // brass star, a stepped stone reveal and eight cobalt glass petals.
  block(4,19,13,13,36,21,alabaster)
  block(4,19,14.2,14,57,.84,gold)
  block(4,19,14.68,14,57.84,9.6,indigo,0,.07)
  block(4,19,1.12,1.12,67.44,6.5,brass,0,.15)
  for(const x of [-2.6,10.6]) {
    turret(x,25,35,54,64,1.35,blue,1)
    block(x,26.45,1.21,.45,40,9.1,red)
    block(x,26.45,1.21,.45,39,.99,gold)
  }
  const wheel=(a,r,z)=>[4+sin(a)*r,51-cos(a)*r,z]
  for(let j=0;j<32;j++) {
    const a=tau*j/32, b=tau*(j+1)/32
    const ring=(r,s,z,t,col)=>face(col,wheel(a,r,z),wheel(b,r,z),wheel(b,s,t),wheel(a,s,t))
    ring(4.42,4.42,25.5,25.87,shade)
    ring(4.42,3.62,25.87,26.14,brass)
    ring(3.62,3.51,26.14,25.74,window)
    ring(3.51,1.47,25.74,25.74,j%4===0?gold:indigo)
    face(j%2===0?brass:gold,wheel(a,1.47,25.74),wheel(b,1.47,25.74),wheel(0,0,26.62))
  }
  for(const x of [1.3,4,6.7]) {
    block(x,25.63,1.35,.38,39,6.6,window)
    block(x,25.63,1.88,.43,45.6,.55,coping)
  }
  if(city){
    for(let i=0;i<16;i++){
      const a=i*tau/16
      if(cos(a)>-.44)bay(-3+9.76*sin(a),-2+9.76*cos(a),a,63.07,1.63,4.77,0x276bb4,2)
      if(i%2===0){
        const d=a+PI/16
        block(-3+9.82*sin(d),-2+9.82*cos(d),.76,.99,61,17.54,coping,d)
      }
    }
    for(let j=0;j<8;j++){
      const a=PI*(j+.5)/4
      face(0x6ce9ff,wheel(a,1.55,25.97),wheel(a+.22,2.54,25.97),wheel(a,3.46,25.97),wheel(a-.22,2.54,25.97))
      const [x,y,z]=wheel(a,4.14,26.19)
      block(x,z,.48,.49,y-.29,.58,gold)
    }
    block(4,25.72,10.47,.97,37.72,1.24,coping)
    for(const x of [1.3,4,6.7]){
      block(x,25.914,.198,.22,39,6.6,gold)
      block(x,25.916,1.34,.191,42.13,.232,gold)
    }
  }
  commit('Cloudcourt • keep')

  // Bridge piers share the same spring line as the arch below each span.
  const z=10, pitch=25, start=47
  for(let i=0; i<=11; i++) {
    const x=start+pitch*i
    const heavy=i%4===1
    block(x,z,7.6,10.6,-1.6,4.55,shade,0,.82)
    block(x,z,6.3,9.1,2.95,.75,stone)
    block(x,z,5.52,7.27,3.7,5.43,0xc1b9b5,0,4/5.52)
    block(x,z,5.55,7.64,9.13,1.15,coping)
    block(x,z,4,5.2,10.28,13.22,stone)
    block(x,z+2.7,2.35,1.3,10.28,13.01,pearl,0,.64)
    if(city){
      block(x,z,7.24,10.14,.233,.643,0x576785)
      block(x,z,4.52,6.84,22.48,.97,coping)
      standard(x,z+3.41,0,13.15,2.07,8.97)
      if(!heavy)for(let s of [-1,1]){
        block(x+s*1.21,z+3.21,.382,.783,12.13,10.31,coping)
        block(x+s*1.21,z+3.21,.56,.846,21.92,1.14,gold,0,.24)
      }
    }
    if(i<11) {
      arcade(x+pitch/2,z,10,21,11.4,23.5,2.6,1.44)
      block(x+pitch/2,z,pitch,6.9,23.5,.8,shade)
      block(x+pitch/2,z,pitch,6.5,24.3,1.7,pearl)
      if(city){
        block(x+pitch/2,z+3.13,pitch,.541,26.74,.381,coping)
        block(x+pitch/2,z+3.21,pitch,.49,24.31,.25,brass)
        for(let j=1;j<=7;j++)bay(x+j*pitch/8,z+3.361,0,24.41,.97,1.23,shade)
      }
      for(let j=1;j<=7;j++) {
        block(x+j*pitch/8,z+2.8,1.47,.85,26,.73,stone)
      }
    }
    if(heavy || i===0 || i===11) {
      for(const k of [-1,1]) {
        turret(x,z+3.82*k,3.6,30,41,1.98,indigo)
      }
      block(x,z,3.4,6.5,29,1.86,coping)
      block(x,z,4.3,6.9,30.86,3.16,blue,0,.28)
    } else {
      turn(x,z+2.6,6,[[1.64,25.72],[1.31,27.54,coping],[.23,30.4,brass]],gold)
    }
    if(i===5) commit('Crossing • west arches')
  }
  commit('Crossing • east arches')

  // Crown Quay faces the first meridian. Its bronze leaves withdraw behind
  // the flanking bastions and expose a lit passage from across the lake.
  const sx=sin(portYaw), sz=cos(portYaw)
  function quay(mesh) {
    mesh.rotation.y=portYaw
    mesh.position.set(-62+sx*71,0,-215+sz*71)
    if(city&&mesh.name==='Crown Quay')city.expose(mesh)
    return mesh
  }
  block(0,-8,31,26,-3,4.6,shade)
  block(0,-8,32,26.8,1.6,.6,coping)
  block(0,-17.5,22,24,2.2,16,stone)
  if(city)for(const k of [-1,1]){
    block(k*10.6,-18.5,.8,21,18.2,.95,pearl);block(k*10.6,-18.5,1.1,21.2,19.15,.24,coping)
    for(let j=0;j<8;j++)block(k*10.6,-9.2-j*2.6,.9,1.2,19.39,.8,pearl)
    for(let j=0;j<3;j++)for(let i=0;i<2;i++)turn(k*(4.2+i*3.4),-9-j*6.5,8,[[.75,18.2],[.95,18.9,stone],[1.1,19.15,coping],[.7,19.2,0x4b8438],[1,20.1,0x4b8438,.7],[.75,21.1,0x789a3a],[.1,21.9,0x789a3a]])
  }
  arcade(0,0,11,10,5.2,18,2.3,1)
  block(0,0,16,5.8,18,1.33,coping)
  block(0,0,16.8,6.6,19.33,.65,brass)
  block(0,0,15.3,5.7,19.98,4.57,blue,0,.4)
  for(const k of [-1,1]) {
    turret(k*8.7,0,2.2,21.6,36.2,3.2,blue,1)
    block(k*8,1.75,6,1.1,2.2,15.8,pearl)
    block(k*8,-4.62,6,1.9,2.2,15.8,shade)
    block(k*14.67,-13,1.5,21,2.2,8.2,stone)
    block(k*14.67,-13,1.85,21,10.4,.76,coping)
    turn(k*8.7,0,12,[[4.3,2.2],[3.78,6,coping],[3.46,6.45,brass]])
    block(k*8.7,3.32,2.4,city?.16:.44,9.3,8.71,red)
    if(!city)block(k*8.7,3.32,2.5,.46,8.73,.57,gold)
    block(k*8.7,3.32,2.65,.51,18.01,.62,brass)
    if(!city)block(k*8.7,3.59,.51,.22,11.4,5.21,gold)
    else{
      // Swallow tail, bound edges and the eight-pointed sun of the city.
      const at=(u,y,z=3.44)=>[k*8.7+u,y,z]
      face(red,at(-1.2,9.3,3.4),at(0,9.3,3.4),at(-1.2,7.7,3.4));face(red,at(0,9.3,3.4),at(1.2,9.3,3.4),at(1.2,7.7,3.4))
      for(const v of [-1,1]){
        const a=v*1.2,b=v*1.03;face(gold,at(Math.min(a,b),v<0?7.7:7.95),at(Math.max(a,b),v<0?7.95:7.7),at(Math.max(a,b),18),at(Math.min(a,b),18))
      }
      for(let i=0;i<16;i++){
        const p=j=>{const r=j%4===0?1:j%2?.36:.66;return at(sin(j*PI/8)*r*.92,14.6+cos(j*PI/8)*r*1.25,3.45)}
        face(i%2?gold:brass,at(0,14.6,3.6),p(i+1),p(i))
      }
      face(gold,at(-.72,11.3),at(.72,11.3),at(.72,11.55),at(-.72,11.55));face(gold,at(-.5,10.8),at(.5,10.8),at(.5,11),at(-.5,11))
    }
    block(k*13.25,2.66,2.5,2.5,2.2,3.8,pearl,0,.73)
    turn(k*13.25,2.66,8,[[1,6],[.8,6.7,brass],[.11,7.78,gold]],gold)
  }
  if(city){
    for(let side of [-1,1]){
      const t=side*13.25
      block(t,3.96,4.51,5.94,-1,2.8,0x687682)
      block(t,3.96,4.76,6.13,1.81,.47,coping)
      for(let i=0;i<3;i++)block(t+side*.21,6.89+i*.68,3.28,1.32,-.83,2.69-i*.51,stone)
      for(let i=0;i<2;i++)block(t+1.85*(i?1:-1),6.66,.49,.66,0,3.14,brass)
    }
    // Corbels under the cornice, mooring rings, fenders and the day's cargo.
    for(let j=0;j<11;j++)block(-6+j*1.2,2.62,.42,.72,16.9,1.1,coping,0,1.25)
    for(let j=0;j<9;j++)block(-13+j*3.25,5.12,.42,.44,-1.4,3.5,0x7d4434,0,.86)
    for(const [x,z,h,w] of [[5.6,3.9,1.1,1.15],[6.7,4.1,.8,.95],[5.9,4,.72,.8,1],[-5.9,4,1,1.1],[-13.6,5.3,.9,1]]){
      const y=2.2+(w===.8?1.1:0)
      block(x,z,w,w,y,h,0x8a6038,x*.4);block(x,z,w*1.05,w*1.05,y+h*.1,.09,0x63372c,x*.4);block(x,z,w*1.05,w*1.05,y+h*.8,.09,0x63372c,x*.4)
    }
    for(const [x,z] of [[-4.6,4.3],[-5,3.2],[13,5.6],[12.2,5.2]])turn(x,z,10,[[.36,2.2,0x8a6038,.6],[.46,2.55,0x8a6038],[.47,2.62,0x63372c],[.47,2.7,0x63372c],[.46,2.95,0x8a6038],[.36,3.3,0x8a6038]],0x976146)
    for(const x of [-10.9,10.9]){
      turn(x,4.7,8,[[.3,2.2],[.24,2.5,shade],[.1,2.7,shade],[.08,5.2,shade],[.24,5.3,brass]])
      turn(x,4.7,6,[[.22,5.3],[.27,5.95,0xffba59]]);turn(x,4.7,6,[[.36,5.95],[.06,6.45,indigo],[.02,6.75,brass]])
    }
    block(0,2.98,14.16,.464,18.61,.59,brass)
    block(0,3.014,5.1,.56,19.28,2.38,indigo,0,.34)
    for(const x of [-4.41,-2.34,0,2.34,4.41])block(x,2.846,.22,.332,17.8,.74,brass)
  }
  quay(commit('Crown Quay'))
  block(0,-4.42,10.1,.26,2.2,14.8,0xffefab)
  const light = quay(commit('Sunlit passage',new MeshBasicMaterial({vertexColors:true})))
  light.visible=false
  const gates=[-1,1].map(k=>{
    const x=k*2.5
    block(x,-.51,5,.8,2.2,15.6,city?0x2f3654:slate)
    for(let j=0; j<4;j++) block(k*(.18+1.38*j),.03,.29,.32,2.2,15.6,j?shade:brass)
    for(let j=0;j<3;j++) block(x,.23,5,.25,2.4+j*5,.52,brass)
    return quay(commit('Water gate'))
  })
  let wave
  if(city){
    // Stone embankment on the windward side. The piers stay in front of
    // the broken profile of the island, with a covered lantern at each end.
    for(let j=0;j<11;j++){
      const a=-.15-j*.085,c=cos(a),s=sin(a)
      block(61*s,61*c,5.36,11,-1.6,4.16,0x7b7c91,a)
      block(61*s,61*c,5.38,11.31,2.55,.49,stone,a)
      block(64*s,64*c,5.5,.61,3.06,.58,coping,a)
      for(const v of [-1.54,1.54])block(66.26*s+v*c,66.26*c-v*s,.55,1.12,0,3.71,0x7d4434,a)
      if(j%5===0){
        const x=62*s,z=62*c
        turn(x,z,8,[[2.91,2.9],[2.46,6,stone],[2.66,6.4,brass]])
        gallery(x,z,2.49,8,6.4,3.61,pearl,0xffb53a)
        spire(x,z,2.47,10,16.8,8,indigo,false)
      }
    }
    commit('Pilots’ promenade')
    const cloth=new MeshBasicMaterial({vertexColors:true,side:DoubleSide})
    const marks=[]
    for(const [x,z,y,w] of standards){
      for(let i=0;i<11;i++){
        const at=(j,v)=>{
          const t=j/11
          return [x+t*w*1.15,y-.4*t-v*(1-t*.88)*2.47,z,t>.5?1.18:.9]
        }
        for(let j=0;j<2;j++){
          face(j?0xda2731:gold,at(i,j*.17),at(i,j?.999:.17),at(i+1,j?.999:.17),at(i+1,j*.17))
          marks.push(i/11,i/11,(i+1)/11,(i+1)/11)
        }
      }
    }
    const flags=commit('Wind streamers',cloth)
    const points=flags.geometry.attributes.position,rest=points.array.slice()
    flags.geometry.boundingSphere.radius+=2

    // Two pilot boats tack along the lee side of the quay. The short
    // chevron left under each stern sits just proud of the lake surface.
    const tenders=[],{abs,min,pow}=Math
    const canvas=new MeshLambertMaterial({vertexColors:true,side:DoubleSide})
    canvas.userData.bump=.3
    // Two spreading arms of foam and a churned centre line, laid on the swell.
    const foam=new PlaneGeometry(34,16,small?12:24,small?6:10).rotateX(-PI/2).translate(-15,0,0)
    const froth=new ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:clock,grain:{value:city.material.grain}},
      vertexShader:`varying vec2 at;varying float away;uniform float time;void main(){
        at=position.xz;vec4 p=modelMatrix*vec4(position,1.);
        p.y=.045+.053*sin(dot(p.xz,vec2(.21,.46))-time*1.23)+.027*sin(dot(p.xz,vec2(-.51,.28))-time*.91);
        vec4 v=viewMatrix*p;away=length(v.xyz);gl_Position=projectionMatrix*v;gl_Position.z-=.0006*gl_Position.w;}`,
      fragmentShader:`varying vec2 at;varying float away;uniform float time;uniform sampler2D grain;void main(){
        float back=-2.4-at.x,run=clamp(back/33.,0.,1.),side=abs(at.y);
        float a=texture2D(grain,vec2(at.x*.035+time*.021,at.y*.06)).g,b=texture2D(grain,vec2(at.x*.012+time*.012,at.y*.021)).r;
        float arm=.55+back*.2+(b-.5)*.9,wide=.18+back*.03;
        float crest=exp(-pow((side-arm)/wide,2.))*(1.-smoothstep(.35,1.,run));
        float churn=exp(-side*side/(.25+back*.05))*(1.-smoothstep(.08,.62,run))*step(6.,back);
        float inner=(1.-smoothstep(arm-.2,arm+.2,side))*(1.-run)*.16;
        float cover=(crest*.95+churn*.7)*smoothstep(.3,.62,a+.25*(1.-run))+inner;
        cover*=smoothstep(0.,1.4,back)*smoothstep(8.,6.5,side);
        gl_FragColor=vec4(mix(vec3(.52,.83,.88),vec3(.95,1.,1.),cover),min(.92,cover)*exp(-away*.0016));
        #include <colorspace_fragment>
      }`})
    for(let i=0;i<2;i++){
      const accent=i?0x2f7ca4:0xcb3432
      // Lofted planks: narrow at the stem, full amidships, square at the stern.
      const m=small?8:14,levels=small?4:6
      const rib=(i,j,side)=>{
        const q=i/m,t=j/levels,sheer=1.35+.95*pow(abs(q-.42)*1.75,2),beam=1.86*pow(sin(PI*min(1,.16+.84*pow(1-q,.72))),.62)*(q>.985?.04:1)
        return [-5.2+11.4*q+(q>.6?t*.5*(q-.6)*2:0),-1.05+(sheer+1.05)*t,side*beam*pow(sin((.14+.86*t)*PI/2),.6),.62+.42*t]
      }
      for(const side of [-1,1])for(let i=0;i<m;i++)for(let j=0;j<levels;j++){
        const a=rib(i,j,side),b=rib(i+1,j,side),c=rib(i+1,j+1,side),d=rib(i,j+1,side),col=j===levels-1?accent:j===levels-2?coping:0x8a6038
        side>0?face(col,a,b,c,d):face(col,b,a,d,c)
      }
      for(let i=0;i<m;i++){
        const low=p=>[p[0],p[1]-.34,p[2]*.93,.72]
        face(0x976146,low(rib(i,levels,1)),low(rib(i+1,levels,1)),low(rib(i+1,levels,-1)),low(rib(i,levels,-1)))
      }
      for(let j=0;j<levels;j++)face(0x8a6038,rib(0,j,1),rib(0,j+1,1),rib(0,j+1,-1),rib(0,j,-1))
      block(-2.6,0,2.4,1.5,1.05,.62,0x63372c);block(-4.4,0,.5,2.2,1.02,.42,0x976146);block(2.6,0,1.2,1,1.05,.5,0x8a6038)
      block(-5.35,0,.12,.5,-.7,2.6,0x63372c)
      for(let side of [-1,1]){
        const at=(q,t)=>[side*(.19+q*(1-t)*(side===1?4.78:5.24)),2.78+10.24*t-.27*q*(1-t),sin(q*PI)*1.29*(1-t),.88+q*.26]
        for(let j=0;j<7;j++)for(let k=0;k<5;k++)face(j===6||k===0?accent:pearl,at(j/7,k/5),at((j+1)/7,k/5),at((j+1)/7,(k+1)/5),at(j/7,(k+1)/5))
      }
      face(red,[.06,13.1,0],[.06,12.13,0],[3.18,12.83,0])
      const boat=commit('Pilot cutter',canvas)
      const wake=new Mesh(foam,froth);wake.name='Pilot wake';wake.renderOrder=3
      boat.add(wake)
      boat.scale.setScalar(i?.64:.86)
      tenders.push(boat)
    }
    wave=t=>{
      for(let i=0;i<marks.length;i++){
        const u=marks[i],phase=t*4.61+rest[3*i]*.27-u*7.29
        points.setY(i,rest[i*3+1]+u*(.63*sin(phase)+.43*cos(2.61*t)))
        points.setZ(i,rest[i*3+2]+u*.91*sin(phase+.57))
      }
      points.needsUpdate=true
      for(let i=0;i<2;i++){
        const ship=tenders[i],q=t*(i?.055:.044)
        const x=(i?73:-26)+14*sin(q),z=(i?50:88)+5.21*cos(q)
        ship.position.set(-62+x,.028*sin(t*2+i),-215+z)
        ship.rotation.set(.018*sin(t*1.8+i),Math.atan2(5.21*sin(q),14*cos(q)),.011*sin(t*1.41+i),'YXZ')
      }
    }
    wave(0)
  }
  let last=0
  return fraction=>{
    if(city)wave(clock.value)
    const t=Math.min(1,Math.max(0,fraction))
    if(t===last) return
    last=t
    light.visible=t>0
    gates.forEach((gate,i)=>{
      const u=(i?1:-1)*5.3*t
      gate.position.set(-62+sx*71+sz*u,0,-215+sz*71-sx*u)
    })
  }
}
