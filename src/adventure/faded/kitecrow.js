// Kite Crow: somebody's lost kite that a crow mended, piece by piece, with
// itself. It still carries the reel. One patch never did match.
import * as T from 'three'
import {Clay,ticks,path,profile,step,mix,bell,hash,add,cross,unit} from './craft.js'
import {dyesFrom} from './paint.js'
import {sin,cos,PI,min,max,abs,exp} from './rig.js'

const tau=2*PI,mid=1.70
// A wing lies in its own plane: A runs out along it, B back across it, N is up
// through the paper. The plane leans, so it shows from the front and from above.
const A=unit([1,.13,0]),B=unit([.13*.66,-.66,-.75]),N=unit(cross(A,B)),root=[.125,1.80,.00]
const wing=(a,b,h=0)=>[0,1,2].map(i=>root[i]+A[i]*a+B[i]*b+N[i]*h)
const wrist=[.40,-.155]
// Every sheet: where it hangs, its angle, length, width, bend and its look.
const sheets=[
  {n:'p*1',at:wrist,q:.02,l:.62,w:.140,c:.10,look:0,long:1},{n:'p*2',at:[.385,-.13],q:.30,l:.66,w:.152,c:.09,look:1,long:1},
  {n:'p*3',at:[.365,-.11],q:.60,l:.63,w:.162,c:.07,look:0,long:1},{n:'p*4',at:[.340,-.10],q:.92,l:.60,w:.176,c:.05,look:2,long:1},
  {n:'s*1',at:[.270,-.10],q:1.22,l:.58,w:.215,c:.03,look:0},{n:'s*2',at:[.165,-.06],q:1.42,l:.55,w:.215,c:.0,look:1},{n:'s*3',at:[.055,-.01],q:1.60,l:.49,w:.195,c:-.03,look:0}
]
const hinge=o=>wing(...o.at),knots=[[0,1.095,-.985],[0,.930,-1.095],[0,.770,-1.180],[0,.620,-1.275],[0,.490,-1.390],[0,.400,-1.530]]
const bones={
  body:[null,[0,mid,0]],neck:['body',[0,1.82,.13]],head:['neck',[0,1.93,.22]],jaw:['head',[0,1.945,.40]],crest:['head',[0,2.12,.22]],
  feet:['body',[0,1.53,-.02]],reel:['feet',[0,1.385,.035]],kite:['body',[0,1.565,-.30]]
}
for(const [q,s] of [['L',1],['R',-1]]){
  const f=p=>[p[0]*s,p[1],p[2]]
  bones['arm'+q]=['body',f(root)];bones['hand'+q]=['arm'+q,f(wing(...wrist))]
  for(const o of sheets)bones[o.n.replace('*',q)]=[(o.long?'hand':'arm')+q,f(hinge(o))]
}
knots.slice(0,5).forEach((p,i)=>bones['string'+i]=[i?'string'+(i-1):'kite',p])

export const kitecrow={
  name:'kitecrow',fine:[.80,.46],tall:2.2,radius:.55,hue:0x3f8fe0,line:1.05,reach:3.2,
  dyes:hue=>dyesFrom(hue,{accent:.44,light:.03,deep:.04}),
  greys:[0x2f3652,0xbcc5da],bones,flood:[.35,1.85],
  face:{eye:[.124,2.012,.392],across:[.66,-.02,-.75],up:[-.06,1,-.10],size:[.054,.062],mouth:[1.9,9,.03,1]},
  build(m,fine){
    const tiny=fine<.6,clay=new Clay(.05)
    clay.ball('body',[0,1.715,.045],[.175,.190,.200]).ball('body',[0,1.625,-.13],[.135,.130,.200],{turn:[-.35,0,0],k:.09}).limb('body',[0,1.60,-.22],[0,1.555,-.36],.085,.040,{k:.06})
      .limb('neck',[0,1.80,.11],[0,1.93,.22],.135,.128,{k:.07}).ball('head',[0,1.985,.265],[.172,.158,.182]).ball('head',[.075,1.945,.335],[.078,.066,.078],{both:true,k:.05}).limb('head',[0,1.985,.38],[0,1.970,.46],.070,.046,{k:.05})
      .ball('body',[.135,1.785,.005],[.070,.065,.095],{both:true,k:.06}).ball('feet',[.070,1.545,-.015],[.058,.080,.066],{both:true,k:.04})
    clay.q.forEach(o=>{o.bone=o.bone.replace(/^(body|head|feet)[LR]$/,'$1')})
    m.skin(clay,ticks(fine,-.24,.0265,.24),ticks(fine,1.44,.027,2.18),ticks(fine,-.42,.034,.12,.0265,.54),{soft:.035})
    // A sharp little beak that can open.
    m.strand(path([[0,1.982,.415],[0,1.985,.48],[0,1.970,.555],[0,1.935,.625],[0,1.885,.660]],m.count(10,7)),profile([[0,.062],[.25,.054],[.6,.034],[.85,.016],[1,0]]),{sides:m.count(10,7),flat:t=>mix(.92,.70,t),up:[0,1,0],kind:4,bone:'head',seat:clay,melt:.015})
    m.strand(path([[0,1.950,.40],[0,1.946,.47],[0,1.934,.54],[0,1.908,.602]],m.count(7,5)),profile([[0,.044],[.4,.034],[1,0]]),{sides:m.count(8,6),flat:1.05,up:[0,1,0],kind:4,bone:'jaw',tone:[1,0,0]})
    for(const [q,s] of [['L',1],['R',-1]]){
      const side=p=>[p[0]*s,p[1],p[2]]
      // Long slim kites for the fingers, broad ones along the arm.
      sheets.forEach((o,i)=>{
        const name=o.n.replace('*',q),odd=q==='L'&&i===5,nv=m.count(o.long?9:8,5),nu=2
        const wide=o.long?profile([[0,.34],[.60,1],[1,.05]]):profile([[0,.62],[.72,1],[1,.06]]),line=v=>o.long?mix(.34,1,min(1,v/.62))*(1-step(.62,1.12,v)*1.16)+.02:mix(.66,1,min(1,v/.72))*(1-.95*max(0,(v-.72)/.28))
        const at=(u,v,lift=0)=>{const d=v*o.l,k=o.c*v*v*o.l*2,x=(u-.5)*o.w*max(.04,line(v)),ca=cos(o.q),sa=sin(o.q)
          return side(wing(o.at[0]+ca*d-sa*(k+x),o.at[1]+sa*d+ca*(k+x),lift+.010*(i-3)*(o.long?1:-.6)-.012*(i>3?i-3:0)+.030*sin(PI*min(1,v*1.05))*(1-(2*u-1)**2*.55)+(o.long?.085*v*v:.02*v)))}
        // Which hand is mended first: the two wings take turns.
        const turn=((6-i)*2+(s>0?0:1))/13
        m.leaf(nu,nv,at,{kind:odd?3:2,thick:()=>.0035,bone:name,tone:[turn,o.look/4,o.w*2],ao:(u,v)=>mix(.62,1,step(0,.24,v)),flow:(u,v)=>.05*v*v*(abs(u-.5)*2)})
        // The spar: bent wood, bound with thread, a little longer than its sheet.
        const spar=Array.from({length:nv+1},(_,j)=>{const v=mix(-.02,1.05,j/nv);return at(.5,v,.002)})
        m.part(!tiny||o.long,()=>m.strand(spar,t=>mix(.0115,.0065,t),{sides:tiny?3:5,kind:5,bone:name,up:N,tone:[turn,0,0]}))
      })
      // The arm is still crow: dark feathers that end where the thread begins.
      const arm=path([wing(-.06,.02),wing(.09,-.035),wing(.25,-.120),wing(...wrist),wing(.47,-.165)].map(side),m.count(11,7))
      m.strand(arm,profile([[0,.080],[.35,.062],[.75,.040],[.92,.026],[1,.012]]),{sides:m.count(8,6),flat:.62,up:unit(side(B)),kind:1,bone:t=>{const k=step(.72,.86,t);return [['arm'+q,1-k],['hand'+q,k]]},seat:clay,melt:.03,flow:0})
      const n=tiny?4:7
      for(let i=0;i<n;i++)for(const h of tiny?[1]:[1,-1]){
        const v=(i+.4)/n,a=mix(.0,.40,v),b=mix(.0,-.150,v**.8),l=mix(.150,.085,v)*(1+.25*hash(i)),lean=mix(.02,.07,v)
        m.part(false,()=>m.strand([wing(a,b,h*.030),wing(a+lean*.4,b+l*.45,h*(.042-.012*v)),wing(a+lean,b+l,h*(.028-.01*v))].map(side),profile([[0,.018],[.45,.040],[1,0]]),{sides:5,flat:.28,up:unit(side(A)),kind:1,bone:a>.36?'hand'+q:'arm'+q,tone:[0,0,.3+.7*v]}))
      }
      // Feet that never let go of the reel.
      m.strand(path([[.066*s,1.500,-.010],[.068*s,1.455,.000],[.066*s,1.425,.030]],m.count(4,3)),.0135,{sides:5,kind:4,bone:'feet',tone:[0,1,0]})
      m.part(!tiny,()=>{for(const a of [-1,0,1])m.strand(path([[.066*s,1.430,.026],[(.066+a*.022)*s,1.440,.070],[(.066+a*.026)*s,1.405,.112],[(.066+a*.024)*s,1.362,.104]],m.count(5,4)),profile([[0,.013],[.7,.011],[1,0]]),{sides:5,kind:4,bone:'reel',tone:[0,1,0]})
        m.strand([[.066*s,1.430,.026],[.066*s,1.420,-.022],[.066*s,1.375,-.044]],profile([[0,.012],[1,0]]),{sides:5,kind:4,bone:'reel',tone:[0,1,0]})})
    }
    const wood=m.count(14,8)
    m.turned([-.150,1.385,.035],[1,0,0],tiny?[[0,0],[0,.060],[.026,.066],[.040,.040],[.150,.053],[.260,.040],[.274,.066],[.300,.060],[.300,0]]:[[0,0],[0,.052],[.008,.066],[.026,.066],[.034,.052],[.040,.030],[.046,.046],[.150,.053],[.254,.046],[.260,.030],[.266,.052],[.274,.066],[.292,.066],[.300,.052],[.300,0]],wood,{kind:6,bone:'reel'})
    m.part(!tiny,()=>m.strand(path([[.03,1.340,.045],[.045,1.275,.050],[.015,1.215,.035],[.050,1.150,.040],[.030,1.090,.020]],m.count(8,5)),.0055,{sides:4,kind:7,bone:'reel',flow:t=>.10*t*t,tone:[0,0,0]}))
    m.part(false,()=>{
      // A shaggy throat, a crest that never lies flat, feathers at the beak.
      const lock=(p,bone,w,flow,o={})=>m.strand(path(p,m.count(6,3)),t=>w*(.60+.9*sin(PI*min(1,t*.85+.12)))*(1-t)**.65,{sides:tiny?4:6,flat:.40,kind:1,bone,flow:t=>flow*t*t,up:[1,0,0],seat:clay,melt:.012,...o})
      for(let i=0;i<13;i++){const row=i<4?0:i<9?1:2,c=[4,5,4][row],k=(i-[0,4,9][row]-(c-1)/2)/(c/2),y=[1.895,1.820,1.735][row],z=[.335,.262,.222][row],x=k*[.105,.135,.125][row],l=[.13,.14,.13][row]
        lock([[x*.9,y+.02,z-.035*k*k-.02],[x,y-l*.35,z-.05*k*k+.012],[x*1.05,y-l*.8,z-.06*k*k+.002],[x*1.0,y-l*1.2,z-.06*k*k+.020]],row?'body':'neck',.042,.10,{tone:[0,0,.15+.25*row]})}
      for(let i=0;i<5;i++){const s=(i-2)/2,k=abs(s);lock([[s*.030,2.110,.30-.05*k-.03],[s*.050,2.160-.012*k,.215-.03*k],[s*.078,2.200-.045*k,.120-.02*k],[s*.105,2.235-.085*k,.030+.01*k]],'crest',.034,.10,{tone:[0,0,.6]})}
      for(const s of [1,-1])for(const y of [1.985,1.955])lock([[s*.035,y,.425],[s*.052,y+.006,.470],[s*.045,y+.002,.520]],'head',.018,.0,{tone:[0,0,.2]})
      for(let i=0;i<5;i++){const s=(i-2)/2;lock([[s*.05,1.60-.01*abs(s),-.27],[s*.085,1.575,-.36],[s*.115,1.535,-.44],[s*.12,1.500,-.50]],'kite',.036,.04,{tone:[0,0,.7]})}
    })
    // The tail: a proper kite, four papers on a cross of wood.
    const D=unit([0,-.555,-.832]),U=unit([0,.832,-.555]),K=(x,d,h=0)=>[x,1.565+D[1]*d+U[1]*h,-.30+D[2]*d+U[2]*h],len=.835,half=v=>v<.36?mix(.03,.375,v/.36):mix(.375,.012,(v-.36)/.64)
    const bow=(u,v)=>.050*(2*u-1)**2*sin(PI*min(1,v*1.3))+.012*sin(PI*v)
    const nu=m.count(6,4);m.leaf(nu%2?nu+1:nu,m.count(11,7),(u,v)=>{return K((2*u-1)*half(v),v*len,bow(u,v))},{kind:8,thick:()=>.0035,bone:'kite',tone:[.1,0,0],ao:(u,v)=>mix(.6,1,step(0,.2,v))})
    m.strand(Array.from({length:6},(_,i)=>K(0,mix(-.03,1.04,i/5)*len,.012*sin(PI*i/5)+.002)),.0095,{sides:5,kind:5,bone:'kite',up:[1,0,0]})
    m.strand(Array.from({length:m.count(9,7)},(_,i,n=m.count(9,7)-1)=>{const x=i/n*2-1;return K(x*.392,.36*len,bow((x+1)/2,.36)+.004)}),.0095,{sides:5,kind:5,bone:'kite',up:U})
    // Its string, with bows of whatever cloth there was.
    const n=m.count(22,13),str=path(knots,n),who=t=>{const k=min(4.999,t*5),i=k|0,f=step(.72,1,k-i);return i<4?[['string'+i,1-f],['string'+(i+1),f]]:[['string4',1]]}
    m.part(!tiny,()=>m.strand(str,.0075,{sides:4,kind:7,bone:who,flow:t=>.02*t}))
    ;[.10,.32,.54,.76].forEach((t,i)=>{
      const p=str[Math.round(t*n)],size=mix(.150,.105,i/3),a=[.35,-.55,.6,-.3][i],X=[cos(a),.12*(i%2?1:-1),sin(a)],Y=[.0,.82,-.57],b=who(t)
      for(const s of [1,-1])m.leaf(2,tiny?2:3,(u,v)=>add(add(add(p,X,s*(.006+size*v)),Y,(u-.5)*size*(.18+1.05*sin(PI*.5*min(1,v*1.25)))),[0,0,1],.022*sin(PI*v)*(i%2?1:-1)),{kind:9,thick:()=>.004,bone:b,tone:[i/4,0,0],flow:(u,v)=>.05*v+.02})
      m.part(!tiny,()=>m.block(p,[.017,.024,.017],.007,{kind:9,tone:[i/4,1,0],bone:b[0][1]>.5?b[0][0]:b[1][0]}))
      for(const s of [1,-1])m.part(false,()=>m.leaf(1,2,(u,v)=>add(add(p,[X[0]*s,0,X[2]*s],(.10+.32*v+(u-.5)*.30)*size),[0,-1,-.3],v*size*.95),{kind:9,thick:()=>.003,bone:b,tone:[i/4,0,0],flow:(u,v)=>.09*v+.02}))
    })
    m.leaf(2,m.count(6,4),(u,v)=>{const p=knots[5],w=.045+.035*v;return [p[0]+(u-.5)*w*2,p[1]-.06*v,p[2]+.02-.24*v+(abs(u-.5)<.1?.05*v**4:0)]},{kind:9,thick:()=>.003,bone:'string4',tone:[1,0,0],flow:(u,v)=>.04+.14*v})
  },
  tools:`
  // Thread that dips in and out of the paper.
  float sewn(float across,float along){return cut(max(abs(across)-.0042,(abs(fract(along)-.5)-.31)*.03));}
  `,
  marks:`
    vec3 ink=mix(dye[1]*.40,vec3(.05,.05,.12),.35);
    if(kind<.5){
      // Glossy feathers, laid like tiles, with a sheen of the dye.
      float along=dot(r-vec3(0.,1.70,0.),vec3(0.,.80,.60)),row=along*21.,a=atan(r.x,dot(r-vec3(0.,1.70,0.),vec3(0.,.60,-.80))+.02)*4.;
      float id=floor(row),f=row-id,g=fract(a+.5*mod(id,2.))-.5,scale_=f+1.5*g*g;bool head=r.y>1.90;float comb_=cloud(vec3(r.x*70.,r.y*50.,r.z*60.));
      c=mix(ink,dye[1]*.80,smoothstep(.1,.9,vTurn.y*.5+.5)*.42);
      if(!head){c=mix(c,mix(dye[1],dye[0],.55),.55*cut((abs(scale_-.55)-.10)*.05));c*=.90+.16*smoothstep(.0,.9,f);}
      else{float comb=cloud(vec3(r.x*46.,r.y*18.-r.z*14.,3.));c*=.88+.26*comb;c=mix(c,mix(dye[0],dye[3],.35),.30*smoothstep(.25,.75,vTurn.y)*smoothstep(.45,.75,comb));}
      // Pale skin round the eye, drawn out to a clever corner.
      vec3 q=vec3(abs(r.x),r.yz)-eyeAt;vec2 e=vec2(dot(q,eyeU),dot(q,eyeV))/eyeSize;
      float mask=length(vec2(e.x*(e.x>0.?.80-.16*smoothstep(0.,1.8,e.x):.80),(e.y-.10)*(.72+.16*max(e.x,0.))))-1.+.05*(comb_-.5);
      if(head)c=mix(c,mix(dye[2],dye[0],.12),cut(mask*.05)*step(.0,r.z-.24));
      shine=.85*(1.-cut(mask*.05)*step(1.9,r.y));dull=.6;keep=.10;
    }else if(kind<1.5){
      float t=vPart.z,barb=sin(vPart.y*50.+t*22.)*.5+.5;c=mix(ink,dye[1]*.78,.62*smoothstep(.0,.8,t));c=mix(c,mix(dye[0],dye[3],.25),vTone.b*.55*smoothstep(.45,1.,t));c*=.88+.18*barb;shine=.8;keep=.10;dull=.5;
    }else if(kind<3.5||kind>7.5&&kind<8.5){
      // Paper with fibres in it, folded over at the hem and sewn.
      bool tail_=kind>7.5,odd=kind>2.5&&!tail_;float u=vPart.y,v=vPart.z,w=tail_?.75:vTone.b*.5,long_=tail_?.835:.56,look=tail_?0.:floor(vTone.g*4.+.5);
      float fibre=cloud(vec3(u*w*150.,v*long_*34.,look+3.)),mottle=cloud(vec3(u*w*16.,v*long_*16.,vTone.r*40.)),turn=vTone.r;
      float half_=tail_?(v<.36?mix(.08,1.,v/.36):mix(1.,.03,(v-.36)/.64)):1.;
      float hem=min(u,1.-u)*w*half_,end_=tail_?9.:(1.-v)*long_;
      vec3 one=dye[0],two=mix(dye[0],dye[2],.62);
      if(tail_){float q=step(.5,u),z=step(.36,v);turn=.02+.10*(q+2.*(1.-z));one=abs(q-z)<.5?dye[3]:mix(dye[0],dye[2],.70);two=one;}
      else if(look>1.5){one=dye[1]*1.25;two=dye[0];}
      else if(look>.5){one=mix(dye[0],dye[2],.72);two=mix(dye[2],vec3(1.),.3);}
      float cross_=(v-.60-.22*(u-.5)*(look>.5?-1.:1.))*long_;c=tail_?one:mix(one,two,cut(-cross_)*.85);
      if(odd){
        // The patch that never matched: somebody's checked tablecloth.
        vec2 k=vec2((u-.5)*w,v*long_)*mat2(.94,-.34,.34,.94)*17.;float chk=step(.5,fract(k.x))+step(.5,fract(k.y));
        c=mix(mix(dye[3],vec3(1.),.72),dye[3],chk*.5);c=mix(c,dye[4],cut((length(fract(k)-vec2(.25))-.13)*.06));
      }
      c*=.86+.20*fibre;c=mix(c,c*mix(vec3(1.),dye[1],.30),smoothstep(.45,.85,mottle)*.6);
      c=mix(c,c*.78,exp(-abs(hem-.013)/.0035)*.6);c=mix(c,mix(c,vec3(1.,.98,.93),.42),cut(hem-.012));
      vec3 thread=odd?dye[1]*.6:mix(dye[2],vec3(1.),.5);if(look>.5&&look<1.5||tail_&&dot(c,vec3(.33))>.6)thread=dye[1]*.8;
      float sew=sewn(hem-.019,v*long_*30.);if(!tail_&&!odd)sew=max(sew,sewn(cross_,u*w*40.));
      if(tail_)sew=max(sew,max(sewn(abs(u-.5)*w*half_-.020,v*long_*30.),sewn(abs(v-.36)*long_-.020,u*w*32.)));
      if(odd){float zig=abs(fract(v*long_*22.)-.5)*.040;sew=max(sew,cut(abs(hem-.004-zig)-.0032));}
      c=mix(c,thread,sew*.92);
      c=mix(c,dye[1]*.7,.30*exp(-abs(u-.5)*w*half_/.012));
      wash=.04;keep=odd?.62:.05;dull=odd?1.:.3;
      // Light comes through thin paper once it is wet with colour.
      lit+=c*.10*tide.x*(1.-.5*fibre);
      // Sheet after sheet takes its colour, each from its root to its tip.
      r.y=rise.x+rise.y*(tail_?.16+turn+.06*v:.36+.56*turn+.13*v);
    }else if(kind<4.5){
      shine=1.;c=vTone.g>.5?mix(vec3(.34,.30,.36),dye[1],.3):mix(vec3(.16,.15,.21),vec3(.42,.40,.48),smoothstep(.55,1.,vPart.z)*.6+.25*smoothstep(.1,.9,vTurn.y));
      if(vTone.g<.5)c=mix(c,vec3(.95,.72,.40),.18*vTone.r);dull=1.;
    }else if(kind<5.5){
      // Split bamboo, dark at its joints, bound where it is tied.
      float t=vPart.z,node=cut((abs(fract(t*3.+.2)-.5)-.035)*.05);c=mix(vec3(.80,.60,.36),vec3(.95,.80,.55),cloud(r*vec3(60.)));c=mix(c,vec3(.42,.26,.18),node*.8);
      float bind=step(t,.10);c=mix(c,mix(dye[3],vec3(1.),.2)*(.75+.35*step(.5,fract(t*60.))),bind);keep=.16;dull=.6;
      if(r.x*r.x>.02)r.y=rise.x+rise.y*(.36+.56*vTone.r+.13*t);
    }else if(kind<6.5){
      float x=abs(r.x);if(x<.104){float w=sin((r.x*1.+.004*sin(atan(r.y-1.385,r.z-.035)))*900.)*.5+.5;c=mix(dye[3]*.72,mix(dye[3],vec3(1.),.35),w);keep=.30;}
      else{float ring=sin(length(r.yz-vec2(1.385,.035))*260.)*.5+.5;c=mix(vec3(.62,.36,.20),vec3(.86,.60,.36),.4+.5*ring*step(.140,x));shine=.5;keep=.18;}
    }else if(kind<7.5){c=mix(vec3(.93,.88,.78),vec3(.70,.60,.50),step(.5,fract(vPart.z*40.+vPart.y)));keep=.1;}
    else{
      // Bows cut from old cloth: stripes, dots, plain, stripes.
      float id=floor(vTone.r*4.+.5),u=vPart.y,v=vPart.z;vec3 a=id<.5?dye[3]:id<1.5?dye[0]:id<2.5?dye[4]:id<3.5?dye[3]:dye[0],b=mix(dye[2],vec3(1.),.4);
      c=a;if(vTone.g<.5){if(id<.5||id>2.5)c=mix(a,b,step(.62,fract(v*4.+.1)));else if(id<1.5)c=mix(a,b,cut((length(fract(vec2(u*3.,v*3.5))-.5)-.22)*.05));c=mix(c,b,cut((min(u,1.-u)-.07)*.1)*.8);c*=.80+.25*smoothstep(.0,.55,v);}else c=a*.72;
      keep=.22;
    }`,
  pace:4,
  wire(r){
    const V=(p,s)=>new T.Vector3(p[0],p[1]*s,p[2]*s)
    // A mirrored turn has the same angle about the mirrored axis.
    r.side=[['L',1],['R',-1]].map(([q,s])=>({s,arm:r.B['arm'+q],hand:r.B['hand'+q],N:V(N,s),H:V(B.map(x=>-x),s),Z:new T.Vector3(0,0,s),A:V(A,s),p:[1,2,3,4].map(i=>r.B['p'+q+i]),q:[1,2,3].map(i=>r.B['s'+q+i])}))
    r.root=r.B.body.parent;r.str=[0,1,2,3,4].map(i=>r.B['string'+i]);r.lag=new Float64Array(5);r.sway=new Float64Array(5)
    r.a=new T.Quaternion();r.b=new T.Quaternion();r.now={yaw:0,bank:0,roll:0,spin:0,drop:0,fall:0,hurt:0,flare:0,sign:1,crest:0,cv:0}
  },
  pose({B,rest,side,root:body,str,lag,sway,a,b,now},s,f){
    const {t,dt,move,wind,strike,hurt,free,alert}=s,glad=step(.5,.72,free),lost=1-step(.25,.5,free),live=strike>0&&strike<1
    // Which way it turns, felt through the root the game steers.
    const dy=body.rotation.y-now.yaw,turn=dt?max(-6,min(6,Math.atan2(sin(dy),cos(dy))/dt)):0;now.yaw=body.rotation.y
    now.bank+=(max(-.75,min(.75,-turn*.22))*(live?.2:1)-now.bank)*(dt?1-exp(-6*dt):1)
    // Climb with hard strokes, fold up, hang, drop.
    const w=live?1-step(0,.10,strike):wind,climb=w*step(0,.62,wind+(live?1:0)),fold=w*step(.50,.80,live?1:wind),tip=w*step(.70,1,live?1:wind)
    const dive=live?step(0,.16,strike)*(1-step(.66,.90,strike)):0,down=live?step(.0,.32,strike)*(1-step(.66,1,strike)):0
    now.flare+=((live&&strike>.76?1:0)-now.flare)*(dt?1-exp(-(live?24:3.2)*dt):1);const flare=now.flare
    // A hit knocks it round its own middle; it needs a moment to find the beat.
    if(hurt>now.hurt+.15){now.sign=-now.sign;now.spin+=now.sign*13;now.fall-=2.2}now.hurt=hurt
    if(dt){now.spin+=(-now.roll*46-now.spin*5.2)*dt;now.roll+=now.spin*dt;now.fall+=(-now.drop*60-now.fall*8)*dt;now.drop+=now.fall*dt}else now.roll=now.spin=now.drop=now.fall=0
    const knocked=min(1,hurt+abs(now.roll)*.8)*(1-dive)
    const loop=step(.40,.90,free),round=-tau*loop,cheer=glad*(1-step(.985,1,free)*.4)
    const glide=(1-move)*(1-min(1,w*3))*(1-glad)*step(.05,.70,sin(t*.95))*(live?0:1)*(1-knocked)
    const rate=(1.25+1.05*move+1.7*climb*(1-fold)+1.6*glad+.5*alert*(1-move)+1.2*flare)*(1-.55*glide)
    s.walk+=dt*rate*(1+.9*knocked*sin(t*31))
    const ph=s.walk*tau,beat=sin(ph),late=sin(ph-.95),up=max(0,cos(ph)),amp=(1-.86*glide)*(1-fold)*(1-dive)*(1+.35*climb+.25*flare)*(1-.2*move)
    const breath=sin(t*1.7)
    const y=rest.body.y+.045*sin(t*1.05)-.060*amp*sin(ph-.35)+.80*climb*(1-down)*(live?0:1)+(live?.80*(1-step(0,.30,strike)):0)-down+.007*w*tip*sin(t*37)+now.drop*.5+.10*min(1,abs(now.roll))+.42*step(.22,.50,free)*(1-step(.80,1,free))
    const pitch=.10*glide+.26*move*(1-w)*(live?0:1)-.42*climb*(1-fold)-.22*fold*(1-tip)+.95*tip+(live?mix(1.05,.50,step(.10,.34,strike))*dive:0)-.46*flare-.20*hurt
    const low=step(1.62,1.0,y)*(1-loop)
    B.body.position.set(.030*sin(t*.63)*(1-w)*(live?0:1)+.010*tip*sin(t*43),y+.34*(1-cos(round)),-.26*fold+.30*sin(-round))
    B.body.rotation.set(pitch+round,.10*sin(t*.5)*(1-w)*(live?0:1),now.bank+now.roll+.10*sin(t*.8)*(1-move)*(1-w)*(live?0:1)+.07*sin(t*1.9)*move+.16*sin(t*5)*cheer)
    for(let i=0;i<2;i++){
      const o=side[i],k=o.s,askew=knocked*(k*now.sign>0?1:-.8)
      const flap=.10+.10*glide+.52*amp*beat+.34*fold+.16*dive+.38*flare*(1-step(.0,.5,free))*.6+.5*askew+.05*glide*sin(t*5+k)+.10*cheer
      const back=(.10*amp*up+.92*fold+.60*dive+.16*move*(1-dive)*(1-fold)+.25*abs(askew)),wrap=.34*amp*up+.80*fold+.52*dive+.5*max(0,askew)-.06*flare,shut=min(1,.30*amp*up+.92*fold+.50*dive-.10*flare-.10*glide)
      a.setFromAxisAngle(o.Z,flap);b.setFromAxisAngle(o.N,back);o.arm.quaternion.multiplyQuaternions(a,b);a.setFromAxisAngle(o.A,.16*amp*cos(ph)-.25*flare+.12*dive);o.arm.quaternion.multiply(a)
      a.setFromAxisAngle(o.H,.42*amp*late+.10*glide-.15*fold+.2*flare);b.setFromAxisAngle(o.N,wrap);o.hand.quaternion.multiplyQuaternions(a,b)
      // The fan of the hand shuts as the wing folds.
      for(let j=0;j<4;j++){a.setFromAxisAngle(o.N,shut*(.74-sheets[j].q)*.92);b.setFromAxisAngle(o.H,(.16-.03*j)*amp*sin(ph-1.5-.12*j)+.03*glide*sin(t*6.5+j));o.p[j].quaternion.multiplyQuaternions(b,a)}
      for(let j=0;j<3;j++){a.setFromAxisAngle(o.N,-back*(.62+.14*j)+.10*shut*(1-j));o.q[j].quaternion.copy(a)}
    }
    // The head stays level and keeps an eye on you, whatever the rest does.
    const level=-pitch*.62,peer=(1-w)*(live?0:1)*(1-move*.7),look=sin(t*.47)*.5+.5*sin(t*.21+2),cock=step(.55,.9,sin(t*.62+1))*(1-glad)
    B.neck.rotation.set(level*.45+.05*breath*.4-.10*alert,.16*look*peer*(1-alert),0)
    B.head.rotation.set(level*.55-.03*amp*beat+.12*tip+.10*glad*sin(t*7)-.25*flare*.4,.22*look*peer*(1-alert),.30*cock*peer+.10*sin(t*2.4)*glad-now.bank*.55-now.roll*.25)
    const caw=max(glad*max(0,sin(t*8.5))**.5,step(.08,.2,free)*(1-step(.34,.46,free))*.7,live?step(.05,.15,strike)*(1-step(.75,.95,strike))*.8:0,hurt*.8,climb*(1-fold)*.35)
    B.jaw.rotation.set(.52*caw,0,0);B.head.rotation.x-=.14*caw*glad
    const cr=.10*breath-.45*alert*lost-.7*climb*(1-fold)+.55*dive-.5*hurt-.35*glad;now.crest+=(cr-now.crest)*(dt?1-exp(-10*dt):1);B.crest.rotation.set(now.crest,0,.05*sin(t*2.2))
    B.feet.rotation.set(.18*move+.5*dive+.14*sin(t*1.05-.9)+.05*amp*late-.35*climb*(1-fold),0,.06*sin(t*1.3));B.reel.rotation.set(.12*sin(t*1.05-1.4)+.35*flare-.2*move,0,.10*sin(t*1.3-.8)+.2*now.roll)
    const steer=now.bank*.5+.10*sin(t*.9);B.kite.rotation.set(.10*sin(ph-1.3)*amp+.12*move+.30*dive-.30*fold*(1-tip)-.10*flare+.12*glide+.50*low,steer,-now.bank*.4+.10*sin(t*6)*glad)
    // The string follows the air, not the bird: each knot comes after the last.
    const own=pitch+round+B.kite.rotation.x,want=.06*sin(t*.8)+.62*move+.95*dive+.30*fold+round+.35*flare+.85*low+.55*step(0,.25,-round)*(1-loop);let from=own,side_=0
    for(let i=0;i<5;i++){
      const e=i?lag[i-1]:want,k=dt?1-exp(-(live?20:11-i)*dt):1;if(abs(e-lag[i])>5||!dt)lag[i]=e;else lag[i]+=(e-lag[i])*k
      const x=(i?sway[i-1]:now.bank*.9+.5*turn*.06),z=dt?1-exp(-(9-i)*dt):1;sway[i]+=(x-sway[i])*z
      const sw=sway[i]+(.12+.05*i)*sin(t*(1.9+1.6*move+1.5*glad)-i*.95)*(1-.5*dive);str[i].rotation.set(max(-2.4,min(2.4,lag[i]-from))+.07*sin(t*2.7-i*1.1)*(1+move),sw-side_,0);from=lag[i];side_=sw
    }
    f.cross=lost*max(.34+.40*alert,w,live?1:0);f.shut=max(f.shut,lost*(1-alert)*.10*(1-w));f.wince=hurt>.12&&free<.05?1:0;f.joy=free>.66?1:0;f.blush=mix(0,.35,glad);f.lamp=.3+.5*w+.5*free
    if(alert>.3){f.x*=.25;f.y=-.1}
  }
}
