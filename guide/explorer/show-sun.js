// The film of one spell. Every effect is a plain function of its own age, so time
// can run slowly, stand almost still while the camera goes round, and run on.
import {notes,board} from './notes.js'
import {sun as plan} from './plan-aster.js'
// Where the sun comes down in the court of the Hollow Castle.
const X=0,Z=16
const soft=(a,b,t)=>{const p=Math.min(1,Math.max(0,(t-a)/(b-a)));return p*p*(3-2*p)}
// How old the spell is at each second of the film.
function ageAt(t){
  const k=plan.age;let i=0;while(i<k.length-2&&t>k[i+1][0])i++
  const [a,x]=k[i],[b,y]=k[i+1];return x+(y-x)*Math.min(1,Math.max(0,(t-a)/(b-a)))
}
// The parts of a spell are six lists. Each can be left out of the picture.
const parts=['motes','strokes','washes','shells','petals','crystals']
// Before the colours come in, all light has the pale blue of a drawing.
const pale=[.01,.02,.08, .06,.1,.42, .2,.28,.72, .72,.86,1.4],pots=[2,6,7]

export function showSun({open,ground,lines}){
  const {world,film,inner,fx}=open('castle',null),y=ground(X,Z),grid=board(64,48);grid.position.set(X,y+.02,Z);world.scene.add(grid)
  const show={},V=(x,y,z)=>({x,y,z});let pal,dyes
  for(const scene of new Set([inner?.glow?.scene,world.scene]))scene?.traverse(o=>{
    const name=parts.find(p=>o.name==='Light • '+p);if(!name)return
    const m=o.material;show[name]={value:1};m.uniforms={...m.uniforms,filmShow:show[name]};m.needsUpdate=true
    m.fragmentShader='uniform float filmShow;\n'+m.fragmentShader.replace(/}\s*$/,'gl_FragColor*=filmShow;}')
    pal=m.uniforms.pal;dyes??=pal.value.slice()
  })
  for(const s of plan.steps)s.home??=s.at
  for(const s of plan.steps)s.at=[s.home[0]+X,s.home[1]+y,s.home[2]+Z]
  let age=0,drawn=0,casts=0,now=0
  return {plan,film,seconds:plan.seconds,at(t){
    now=t
    // The spell is cast twice: once slowly, once as it is in the game.
    const second=t>=plan.again;age=second?t-plan.again:ageAt(t)
    if(age>0&&casts===0||second&&casts===1){fx.cast('sun',V(X,y+1.2,Z+15),V(X,y,Z),()=>{});casts++;drawn=0}
    for(const name of parts)if(show[name]){const k=plan.shown[name];show[name].value=k&&!second?Math.max(1-soft(...plan.apart,t),soft(k,k+.7,t)):1}
    if(pal){const w=1-soft(...plan.dye,t);for(const p of pots)for(let i=0;i<12;i++){const j=p*12+i;pal.value[j]=dyes[j]+(pale[i]-dyes[j])*w}}
    // The castle around it comes when the spell is over.
    const [a,b]=plan.land;film.at(soft(a,b,t)*film.seconds);grid.material.uniforms.show.value=1-soft(a,a+1,t)
    // Slowly closer, once round the explosion while it stands still, then the view of a player.
    const round=soft(10.2,19.2,t),turn=-.55+.8*soft(0,9,t)+(Math.PI*2-.25)*round,far=15-2.2*soft(0,8.6,t)+5.4*soft(8.9,10.4,t)-1.2*soft(21.2,25.2,t),high=3.4+.9*soft(1,8,t)+2.6*soft(10,12.5,t)*(1-soft(16.7,19.2,t))-.9*soft(18.2,19.7,t)
    world.view={cam:[X+Math.sin(turn)*far,y+high,Z+Math.cos(turn)*far],look:[X,y+4.3-.7*soft(9.4,10.6,t)+.7*soft(18.2,19.7,t),Z],fov:52}
  },
  // What the light is painted with: how much older it is, and its own clock.
  spell(){const dt=Math.max(0,age-drawn);drawn=age;return {dt,t:20+(now>=plan.again?10:0)+age}},
  words(g,W,H,camera,t){notes(g,W,H,camera,plan,t,lines)},
  end(){film.at(film.seconds);if(pal)pal.value.set(dyes);for(const s of Object.values(show))s.value=1;world.view=null;grid.removeFromParent()}}
}
