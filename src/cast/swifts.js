import * as T from 'three'
import {random} from '../route.js'
import {swift,plumed,joints} from './plumage.js'

// A pair of loose flocks bank above the islands and the coastal route.
// Curve the wing tips behind the wrists on each stroke; alternate gliding
// and flapping independently for each bird.
export function swifts({scene,clock,mobile},index){
  const geometry=swift(!mobile,index===1)
  const paint=plumed('swift'+(index===1),{wing:joints.swift,uniforms:{phaseTime:clock},head:'uniform float phaseTime;',glow:.3,move:`
    float phase=float(gl_InstanceID)*9.74,power=smoothstep(-.55,.31,sin(phaseTime*1.26+phase));
    float beat=phaseTime*8.5*(1.+.16*sin(phase*3.))+phase;
    beatWing(at,lean,stroke(beat,power,.05+.05*sin(phaseTime*.9+phase*2.)));
    at.y-=.045*sin(beat)*power;at.xz=-at.xz;lean.xz=-lean.xz;`})
  const r=random(727+index)
  const fliers=Array.from({length:16},(_,i)=>({
    a:i<9?-.31+r()*.35:2.32+r()*.51,
    r:(i<9?72:131)+r()*19,
    h:(i<9?55:65)+r()*9,
    s:.66+r()*.71
  }))
  const flock=new T.InstancedMesh(geometry,paint,fliers.length)
  flock.name='White swifts'
  flock.frustumCulled=false
  flock.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(flock)
  const basis=new T.Object3D()
  const low=[0,-11,0,9,0,23,0][index]
  return time=>{
    for(const [i,b] of fliers.entries()){
      const a=b.a+time*.073,x=b.r*Math.sin(a),z=b.r*Math.cos(a)
      basis.position.set(x-17,b.h+low+1.76*Math.sin(i+time*.48),52-z)
      basis.rotation.set(.08*Math.sin(i+time),-Math.PI/2-a,.23*Math.cos(i+time*.78),'YXZ')
      basis.scale.setScalar(b.s)
      basis.updateMatrix()
      flock.setMatrixAt(i,basis.matrix)
    }
    flock.instanceMatrix.needsUpdate=true
  }
}
