import * as T from 'three'

function disc(stops){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [at,c] of stops)g.addColorStop(at,c)
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(canvas)
}
export function shade(){
  const tex=disc([[0,'#fff'],[.4,'#ffffff9c'],[1,'#ffffff00']])
  return (w,h,o)=>{
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,color:0x231736,transparent:true,opacity:o,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
    m.rotation.x=-Math.PI/2
    return m
  }
}
