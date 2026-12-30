// Draws the words of a building film over the picture: a tag for the thing that
// is being built right now, and a count at the bottom.
import * as T from 'three'
const spot=new T.Vector3(),ease=p=>{p=Math.min(1,Math.max(0,p));return 1-(1-p)**3}
const night='18 20 58',soft='#a9bbff'
const sans=(weight,size)=>weight+' '+size+'px system-ui, sans-serif',mono=size=>'600 '+size+'px ui-monospace, Menlo, monospace'

// A card stays on the side where it began, also when the camera turns.
const big=new WeakMap(),little=new WeakMap(),side=(step,p,right,sides)=>{if(p<.15||!sides.has(step))sides.set(step,right);return sides.get(step)}
function tag(g,W,H,camera,at,lines,p,step,small=false,far=74){
  spot.set(...at).project(camera);if(spot.z>1)return
  const k=small?.72:1,x=(spot.x*.5+.5)*W,y=(-spot.y*.5+.5)*H,seen=x>-60&&x<W+60&&y>-60&&y<H+60
  if(!seen)return
  g.font=sans(700,30*k);let wide=g.measureText(lines[0]).width
  if(lines[1]){g.font=mono(21*k);wide=Math.max(wide,g.measureText(lines[1]).width)}
  if(lines[2]){g.font=sans(500,19*k);wide=Math.max(wide,g.measureText(lines[2]).width)}
  const w=wide+44*k,h=(lines[2]?122:lines[1]?92:62)*k,right=!step.left&&side(step,p,x+w+far*k+36<W-20,small?little:big)
  const cx=Math.min(W-w-24,Math.max(24,right?x+far*k:x-far*k-w)),cy=Math.min(H-h-92,Math.max(24,y-h-58*k)),q=ease(p)
  g.save();g.globalAlpha*=Math.min(1,p*3)
  {
    // A dot on the thing, a line to the card.
    const tx=right?cx:cx+w,ty=cy+h*.6
    g.strokeStyle='#fff';g.lineWidth=2.5*k;g.beginPath();g.moveTo(x,y);g.lineTo(x+(tx-x)*q,y+(ty-y)*q);g.stroke()
    g.fillStyle='#fff';g.beginPath();g.arc(x,y,6.5*k,0,7);g.fill()
    if(!small){g.globalAlpha*=.8*(1-q);g.beginPath();g.arc(x,y,8+46*q,0,7);g.stroke();g.globalAlpha=Math.min(1,p*3)}
  }
  g.globalAlpha*=ease(p*1.6-.5)
  g.translate(cx,cy+(1-q)*14)
  g.fillStyle='rgb('+night+' / .92)';g.beginPath();g.roundRect(0,0,w,h,14*k);g.fill()
  g.textBaseline='alphabetic';g.fillStyle='#fff';g.font=sans(700,30*k);g.fillText(lines[0],22*k,40*k)
  if(lines[1]){g.fillStyle=soft;g.font=mono(21*k);g.fillText(lines[1],22*k,72*k)}
  if(lines[2]){g.fillStyle='#fff';g.font=sans(500,19*k);g.fillText(lines[2],22*k,102*k)}
  g.restore()
}
// The last word of a film: how little all of it weighs.
function weight(g,W,H,plan,bytes,p){
  const q=ease(p*.7),w=760,h=256,x=(W-w)/2,y=H-h-96;g.save();g.globalAlpha=ease(p*2);g.translate(x,y+(1-ease(p*2))*18)
  g.fillStyle='rgb('+night+' / .94)';g.beginPath();g.roundRect(0,0,w,h,24);g.fill();g.textAlign='center';g.textBaseline='alphabetic'
  g.fillStyle='#fff';g.font=sans(800,120);g.fillText(kb(bytes*q),w/2,122)
  g.font=sans(600,30);g.fillText(plan.weight[0],w/2,174);g.fillStyle=soft;g.font=sans(500,24);g.fillText(plan.weight[1],w/2,216)
  g.restore()
}
const kb=bytes=>Math.round(bytes/1000)+' KB'
// lines: how many lines and bytes each file has, counted when the page is built.
export function notes(g,W,H,camera,plan,t,lines={}){
  g.clearRect(0,0,W,H);const S=H/720;g.save();g.scale(S,S);W/=S;H=720
  const files=new Set(),end=plan.tags??plan.seconds-3.4,close=end+4.1
  for(const [i,s] of plan.steps.entries()){
    if(t<s.from)break
    const f=s.file??plan.file;if(f)files.add(f)
    const next=plan.steps[i+1]?.from??end,out=s.until??Math.max(s.to,next)-.05
    if(t<out)tag(g,W,H,camera,s.at,[s.title??s.name,s.file??plan.file,s.note??(lines[f]?lines[f][0]+' lines, '+kb(lines[f][1]):'')].filter((l,k)=>k<2||l),(t-s.from)/.7,s,false,s.far??plan.far)
  }
  // At the end every file shows once more what it made.
  if(plan.all&&t>end&&t<close)for(const [i,s] of plan.steps.filter(s=>s.file&&s.grow&&!s.hide).entries())tag(g,W,H,camera,s.last??s.at,[s.short??s.name,s.file.split('/').pop()],(t-end-i*.09)/.5,s,true)
  // The count. It climbs while a new file comes in.
  let bytes=0,all=0;for(const f of files){const from=plan.steps.find(s=>(s.file??plan.file)===f).from,b=lines[f]?.[1]??0;all+=b;bytes+=b*ease((t-from)/.8)}
  if(plan.weight&&t>close)weight(g,W,H,plan,all,(t-close)/1.1)
  const n=files.size,text=n+(n===1?' JavaScript file':' JavaScript files')+'   ·   '+kb(bytes)+'   ·   0 models   ·   0 pictures'
  g.font=sans(600,22);const w=g.measureText(text).width+48;g.fillStyle='rgb('+night+' / .92)';g.beginPath();g.roundRect(24,H-70,w,46,13);g.fill()
  g.fillStyle='#fff';g.textBaseline='middle';g.fillText(text,48,H-46)
  g.fillStyle='rgb(255 255 255 / .22)';g.fillRect(24+w+18,H-49,W-w-66,4);g.fillStyle='#fff';g.fillRect(24+w+18,H-49,(W-w-66)*Math.min(1,t/plan.seconds),4)
  g.restore()
}
// The floor of the empty scene: thin lines that end in the dark.
export function board(size=272,cells=34){
  const p=[];for(let i=0;i<=cells;i++){const q=(i/cells-.5)*size;for(let j=0;j<cells;j++){const a=(j/cells-.5)*size,b=((j+1)/cells-.5)*size;p.push(q,0,a,q,0,b,a,0,q,b,0,q)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{show:{value:1}},vertexShader:'varying float r;void main(){r=length(position.xz)/'+(size/2).toFixed(1)+';gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float r;uniform float show;void main(){gl_FragColor=vec4(.34,.44,1.,show*.75*smoothstep(1.35,.2,r));}'})
  const grid=new T.LineSegments(g,m);grid.userData.film=true;grid.frustumCulled=false;grid.renderOrder=-1
  return grid
}
// Bones as dots and lines. They follow the creature.
export function skeleton(root){
  const bones=[];root.traverse(o=>{if(o.isBone)bones.push(o)})
  const g=new T.BufferGeometry(),d=new T.BufferGeometry(),pairs=bones.filter(b=>b.parent?.isBone)
  // Legs hang on the root, so their upper end is joined to the body by hand.
  const legs=bones.filter(b=>/^up/.test(b.name)).map(b=>[b,bones.find(o=>o.name===(b.name[2]==='F'?'chest':'body'))]),low=bones.filter(b=>/^(lo|to)/.test(b.name)).map(b=>[b,bones.find(o=>o.name===(b.name[0]==='l'?'up':'lo')+b.name.slice(2))])
  const all=[...pairs.map(b=>[b,b.parent]),...legs,...low].filter(p=>p[1])
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(all.length*6),3));d.setAttribute('position',new T.BufferAttribute(new Float32Array(bones.length*3),3))
  const line=new T.LineSegments(g,new T.LineBasicMaterial({color:new T.Color(.5,.7,2.4),depthTest:false,transparent:true,fog:false})),dot=new T.Points(d,new T.PointsMaterial({color:new T.Color(1.6,1.8,2.6),size:11,sizeAttenuation:false,depthTest:false,transparent:true,fog:false}))
  const group=new T.Group();group.add(line,dot);for(const o of [line,dot]){o.userData.film=true;o.frustumCulled=false;o.renderOrder=9}
  return {group,update(p,fade){
    root.updateMatrixWorld(true);group.visible=fade>0
    all.forEach(([a,b],i)=>{const k=Math.min(1,Math.max(0,p*all.length*1.1-i));b.getWorldPosition(spot).toArray(g.attributes.position.array,i*6);const x=spot.clone();a.getWorldPosition(spot);x.lerp(spot,k).toArray(g.attributes.position.array,i*6+3)})
    bones.forEach((b,i)=>{b.getWorldPosition(spot);if(p*bones.length*1.1<i)spot.y=-999;spot.toArray(d.attributes.position.array,i*3)})
    g.attributes.position.needsUpdate=d.attributes.position.needsUpdate=true;line.material.opacity=dot.material.opacity=fade
  }}
}
// Glides from one camera place to the next without a stop in between.
export function glide(keys,t,out=[]){
  let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++
  const a=keys[i],b=keys[i+1],before=keys[i-1]??a,after=keys[i+2]??b,h=b[0]-a[0],s=Math.min(1,Math.max(0,(t-a[0])/h)),s2=s*s,s3=s2*s
  for(const k of [1,2])out[k-1]=a[k].map((v,j)=>{
    const m0=(b[k][j]-before[k][j])/Math.max(.1,b[0]-before[0])*h,m1=(after[k][j]-v)/Math.max(.1,after[0]-a[0])*h
    return (2*s3-3*s2+1)*v+(s3-2*s2+s)*m0+(3*s2-2*s3)*b[k][j]+(s3-s2)*m1
  })
  return out
}
