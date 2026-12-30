// The great doors of the Dragon Palace. They stand a hand open, with light behind them,
// and swing wide when somebody comes up the stairs. One round seal lies over both
// leaves and parts with them. Behind them the hall is seen through moving water.
import * as T from 'three'
import {form} from '../scenery/deep.js'
import {palace} from '../palace-ground.js'

const {sin,cos,PI,abs,exp,hypot,max}=Math
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const GILT=0xe6b04a,LACQUER=0xb3271f,SEA=0x1f7f7c
// The opening in the wall of the great hall: half its width, its height, how deep it goes.
export const gate={half:2.45,top:4.7,deep:2.7,bay:3.6,wall:-124.2,floor:palace.high+palace.hall.up}
const {half,top,deep,bay,wall,floor}=gate,LEAF=half-.14,TALL=top-.12

// What stands still: the frame, the panels beside it and the pearl over it.
export function doorFrame(k,box,curl){
  const {wood,gold,stone,fine}=k
  for(const s of [1,-1]){
    box(gold,s*(half+.12),floor+top/2,wall+.1,.34,top,.62,GILT)
    box(wood,s*(half+.42),floor+top/2+.1,wall+.05,.28,top+.2,.46,LACQUER)
    // A narrow panel fills the wall up to the next post.
    const x=s*(half+.56+bay)/2,w=bay-half-.7
    box(wood,x,floor+2.9,wall+.05,w,5.7,.12,LACQUER);box(wood,x,floor+2.35,wall+.12,w-.16,3.5,.08,SEA)
    for(const e of [1,-1])box(gold,x+e*(w/2-.05),floor+2.35,wall+.15,.06,3.6,.1,GILT)
    for(const y of [.55,4.15])box(gold,x,floor+y,wall+.15,w,.06,.1,GILT)
    if(fine)for(const [y,q] of [[1.1,.16],[2.1,.2],[3.1,.15]])curl(gold,vec(x-s*.05,floor+y,wall+.2),vec(s,0,0),q,.05,10,4,GILT,1.3)
    if(fine)curl(gold,vec(s*(half-.35),floor+top+.44,wall+.3),vec(-s,0,0),.24,.08,14,5,GILT,1.3)
  }
  box(gold,0,floor+top+.13,wall+.1,half*2+.6,.3,.66,GILT,{under:true})
  box(wood,0,floor+top+.62,wall+.05,bay*2,.7,.3,LACQUER,{under:true})
  box(stone,0,floor+.03,wall+.25,half*2+.7,.14,.9,1.12)
  k.pearl(0,floor+top+.6,wall+.42,.27,true)
}

// f is the side that looks out: the left leaf is the right one turned round.
function leafShape(mobile,box,f){
  const b=form(),x=-LEAF/2,sides=mobile?3:5,arc=mobile?7:13
  box(b,x,TALL/2,0,LEAF,TALL,.14,LACQUER,{under:true})
  {
    const z=f*.085
    for(const [u,v,w,h] of [[-.09,TALL/2,.16,TALL],[-LEAF+.07,TALL/2,.12,TALL],[x,.12,LEAF,.22],[x,TALL-.1,LEAF,.18],[x,1.22,LEAF,.08],[x,3.42,LEAF,.08]])box(b,u,v,z,w,h,.05,GILT,{under:true})
    // Studs above and below the seal.
    for(const v of mobile?[.7,3.95]:[.5,.9,3.75,4.15])for(let i=0;i<(mobile?3:4);i++){const u=-.42-i*(mobile?.72:.48);b.tube([vec(u,v,f*.06),vec(u,v,f*.15)],t=>t?.075:.11,sides,()=>GILT)}
    // Half of the seal: sea and gold, with half a pearl in the middle.
    const at=(r,a,d)=>[-LEAF+r*sin(a),2.32+r*cos(a),f*d],ring=(r,w,tone,d)=>b.sheet(1,arc,(u,v)=>[...at(r+w*u,PI*v,d),tone])
    ring(0,.98,SEA,.12);ring(.9,.13,GILT,.15);if(!mobile)ring(.56,.05,GILT,.14);ring(0,.3,0xfff0dc,.17);ring(.3,.07,GILT,.18)
    if(!mobile)for(let i=0;i<4;i++){const a=PI*(i+.5)/4;b.tube([vec(...at(.62,a-.2,.14)),vec(...at(.74,a,.15)),vec(...at(.86,a+.22,.14))],t=>.045*(1-.5*t),4,()=>GILT)}
    // A ring to pull, where a hand would look for it.
    if(!mobile)b.tube(Array.from({length:13},(_,i)=>{const a=i*PI/6;return vec(-LEAF+1.32+cos(a)*.15,2.2+sin(a)*.15,f*.17)}),()=>.03,5,()=>GILT)
  }
  return b.done()
}

export function palaceDoor(world,material,box){
  const {scene,mobile}=world,still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  const leaves=[1,-1].map(s=>{const o=new T.Mesh(leafShape(mobile,box,s),material);o.name=s>0?'Great door, right':'Great door, left';o.position.set(palace.x+s*(half-.05),floor+.08,wall-.02);o.castShadow=o.receiveShadow=!mobile;scene.add(o);return o})
  // The hall behind the water, and the light it throws on the floor outside.
  const g=new T.BufferGeometry(),X=palace.x,back=wall-deep+.04,far=palace.porch.front-.06,y=floor+.05
  g.setAttribute('position',new T.Float32BufferAttribute([X-half,floor,back,X+half,floor,back,X+half,floor+top,back,X-half,floor+top,back, X-3.4,y,far,X+3.4,y,far,X+half,y,back,X-half,y,back],3))
  g.setAttribute('uv',new T.Float32BufferAttribute([-1,0,1,0,1,1,-1,1, -1,1,1,1,1,0,-1,0],2))
  g.setAttribute('lies',new T.Float32BufferAttribute([0,0,0,0,1,1,1,1],1));g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])
  const wide={value:0},glow=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{time:still?{value:3}:world.clock,wide},
    vertexShader:`attribute float lies;varying vec2 p;varying float flat_,far_;void main(){p=uv;flat_=lies;vec4 v=modelViewMatrix*vec4(position,1.);far_=exp(-length(v.xyz)*.006);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 p;varying float flat_,far_;uniform float time,wide;
      float disc(vec2 q,float r,float s){return 1.-smoothstep(r-s,r+s,length(q));}
      void main(){
        if(flat_>.5){
          float spread=mix(.12,.8,wide),a=(1.-smoothstep(spread*.4,spread+.2,abs(p.x)))*pow(max(0.,1.-p.y),1.6);
          a*=.85+.15*sin(p.x*9.+time*1.1)*sin(p.y*14.-time*.8);
          gl_FragColor=vec4(vec3(.62,.44,.2)*a*mix(.45,.8,wide)*far_,0.);
        }else{
          // The sea stands in the doorway like a curtain. Everything behind it moves a little.
          vec2 q=p+vec2(.006*sin(p.y*19.+time*1.3)+.004*sin(p.y*37.-time*1.9),.0025*sin(p.x*13.+time));
          vec2 k=vec2(q.x*2.45,q.y*4.7);
          // Night blue walls and a jade floor that shines.
          vec3 c=mix(vec3(.012,.035,.11),vec3(.10,.028,.012),smoothstep(.3,1.,abs(q.x)));
          float ground=1.-smoothstep(.235,.245,q.y);
          c=mix(c,vec3(.02,.13,.13)+vec3(.10,.05,.015)*smoothstep(.2,.9,abs(q.x)),ground);
          // The round window over the shell throne, and its light on the floor.
          vec2 w=k-vec2(0.,2.45);
          c=mix(c,vec3(.62,.33,.06),disc(w,1.2,.02));c=mix(c,mix(vec3(.02,.22,.34),vec3(.10,.50,.60),smoothstep(-1.,1.,w.y)),disc(w,1.04,.02));
          c=mix(c,vec3(.72,.50,.42)*(.75+.25*cos(atan(w.x,w.y+1.05)*22.)),disc((w+vec2(0.,1.0))*vec2(.95,1.2),.78,.02)*step(-1.05,w.y));
          c=mix(c,vec3(.55,.30,.05),step(abs(w.x),.95)*step(-1.3,w.y)*step(w.y,-1.05));
          c+=vec3(.04,.22,.25)*exp(-q.x*q.x*14.)*ground*smoothstep(-.05,.24,q.y);
          // Coral pillars go back on both sides, a lantern on each.
          for(int i=2;i>=0;i--){float n=float(i),x=.90-.165*n,h=.062-.014*n,low=.05+.075*n;
            float bar=1.-smoothstep(h,h+.008,abs(abs(q.x)-x));
            c=mix(c,vec3(.42,.045,.022)*(1.-.2*n)*(1.25-abs(abs(q.x)-x)/h*.6),bar*step(low,q.y));
            c=mix(c,vec3(.55,.30,.05),bar*step(low,q.y)*(1.-step(low+.035,q.y)));
            c+=vec3(.16,.02,.008)*bar*(1.-step(low,q.y))*smoothstep(low-.2,low,q.y);
            vec2 l=vec2((abs(q.x)-x+.095-.012*n)*2.45,(q.y-.78+.05*n)*4.7);
            c+=vec3(1.,.52,.15)*(1.1*exp(-dot(l,l)*(90.+60.*n))+.16*exp(-dot(l,l)*9.));}
          float line=sin(p.x*21.+sin(p.y*7.+time)*2.2)*sin(p.y*15.-time*1.2+sin(p.x*6.)*2.);
          c+=vec3(.12,.34,.36)*pow(max(0.,line),6.)*.3;
          // Through the gap of a door that is almost shut only light can be seen.
          c+=vec3(.75,.55,.26)*(1.-wide)*exp(-p.x*p.x*40.);
          gl_FragColor=vec4(c,1.);
        }
        #include <colorspace_fragment>
      }`}))
  // First of all see-through things, or it would paint over sparks and halos before it.
  glow.name='Light behind the doors';glow.frustumCulled=false;glow.renderOrder=-1;scene.add(glow)

  let open=still?1:0,then=null
  const pose=()=>{
    const e=open*open*(3-2*open),turn=.1+1.3*e;wide.value=e
    leaves[0].rotation.y=-turn;leaves[1].rotation.y=PI+turn
  }
  pose()
  return {leaves,get open(){return open},tick(time,hero){
    const dt=then===null?0:Math.min(.1,max(0,time-then));then=time
    if(still)return
    const near=hypot(hero.x-X,hero.z-wall-2)<13&&hero.z>wall-1&&(hero.alt||0)<9,was=open
    open=near?Math.min(1,open+dt/1.5):max(0,open-dt/2.4)
    if(open!==was)pose()
  }}
}
