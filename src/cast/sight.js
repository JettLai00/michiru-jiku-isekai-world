import * as T from 'three'
// Is something between the lens and her? What is solid is known by its outline on the
// ground only. Whether a lens behind it looks through a trunk without a far side or
// straight at a wall, nobody can tell from that. So have a look: when the lens hangs
// close behind her, only the short way from it to her is drawn, into a picture of a few
// dots that nobody sees. Dots that got a depth are covered.
const W=24,H=14,{abs,hypot,min,max}=Math
// Nearer than CLOSE something has pushed the lens in. AGAIN: seconds between two looks.
// REST: the same while nothing moves. The land around her may still be arriving then.
export const CLOSE=2.2,AGAIN=.12,REST=.7
const share=.72,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Covered, and free again. Between the two it stays as it was.
export const full=(all,middle)=>all>.4||middle>.6,free=(all,middle)=>all<.3&&middle<.45
export function measure(dots){
  let all=0,mid=0,n=0
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const on=dots[(j*W+i)*4]>127;all+=on
    // Where she stands in the picture.
    if(i>=W/3&&i<W*2/3&&j>=H/3){n++;mid+=on}
  }
  return [all/W/H,mid/n]
}
// look: draws the line and gives the dots back, or a promise of them.
export function watcher(look){
  // seen: covered looks in a row. need: how many it takes.
  // The first picture of a land comes first: before it nothing stands in its place.
  let wait=.001,busy=false,blocked=false,seen=0,need=2,calm=0,turn=0,last=null
  function rest(){blocked=false;seen=0;last=null;turn++}
  function answer([all,middle]){
    if(blocked){if(free(all,middle)){blocked=false;seen=0}return}
    seen=full(all,middle)?seen+1:0;blocked=seen>=need
  }
  return {
    blocked:()=>blocked,rest,
    tick(line,dt){
      wait-=dt
      // Zoomed in the lens is near by itself.
      if(!line||line.reach>min(CLOSE,line.full*.9)){if(last||blocked)rest();return}
      if(busy||wait>0)return
      const way=last?hypot(line.x-last.x,line.y-last.y,line.z-last.z):0
      // A few looks more after she has stopped, then seldom.
      const same=last&&way<.05&&abs(wrap(line.yaw-last.yaw))+abs(line.tilt-last.tilt)<.03
      if(!same)calm=0
      else if(calm>=3&&wait>AGAIN-REST&&(blocked||!seen))return
      else calm++
      // A tree she only runs past covers her for a moment. The lens stays calm for it.
      need=way>.2?5:2
      wait=AGAIN;last={...line};busy=true;const mine=turn
      // A browser that cannot do it leaves the camera as it always was.
      new Promise(done=>done(look(line))).then(dots=>{if(mine===turn&&dots)answer(measure(dots))}).catch(()=>{}).finally(()=>{busy=false})
    }
  }
}
// straight: does the land go right onto the screen, without a picture in between. The dots
// are drawn the same way, so every shader is there already.
export function sight({renderer,scene,straight=()=>false,hide=()=>[]}){
  const picture=new T.WebGLRenderTarget(W,H,{depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType)}),dots=new T.WebGLRenderTarget(W,H,{depthBuffer:false}),out=new Uint8Array(W*H*4)
  const lens=new T.PerspectiveCamera(58,1,.08,2),eye=new T.Camera(),page=new T.BufferGeometry()
  page.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const tell=new T.ShaderMaterial({uniforms:{deep:{value:picture.depthTexture}},depthTest:false,depthWrite:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D deep;void main(){gl_FragColor=vec4(texelFetch(deep,ivec2(gl_FragCoord.xy),0).x<1.?1.:0.,0.,0.,1.);}'})
  const sheet=new T.Mesh(page,tell),table=new T.Scene();sheet.frustumCulled=false;table.add(sheet)
  function look({x,y,z,yaw,tilt,fov,aspect,reach}){
    lens.fov=fov;lens.aspect=aspect;lens.far=max(.2,reach*share);lens.updateProjectionMatrix()
    lens.position.set(x,y,z);lens.rotation.set(tilt,-yaw,0,'YXZ');lens.updateMatrixWorld()
    const gone=hide().filter(o=>o?.visible),back=renderer.getRenderTarget(),auto=renderer.info.autoReset,shadow=renderer.shadowMap.needsUpdate,moves=scene.matrixWorldAutoUpdate,direct=straight()
    picture.isXRRenderTarget=direct;picture.texture.colorSpace=direct?renderer.outputColorSpace:T.NoColorSpace
    for(const o of gone)o.visible=false
    renderer.info.autoReset=false;renderer.shadowMap.needsUpdate=false;scene.matrixWorldAutoUpdate=false
    try{
      renderer.setRenderTarget(picture);renderer.render(scene,lens)
      renderer.setRenderTarget(dots);renderer.render(table,eye)
    }finally{
      renderer.setRenderTarget(back);renderer.info.autoReset=auto;renderer.shadowMap.needsUpdate=shadow;scene.matrixWorldAutoUpdate=moves
      for(const o of gone)o.visible=true
    }
    return renderer.readRenderTargetPixelsAsync(dots,0,0,W,H,out)
  }
  return {...watcher(look),
    ask(){const back=renderer.getRenderTarget();renderer.setRenderTarget(dots);renderer.compile(table,eye);renderer.setRenderTarget(back)},
    dispose(){for(const x of [picture,dots,page,tell])x.dispose()}}
}
