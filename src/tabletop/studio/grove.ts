import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { place, solid } from './box'
import { softMask, stock } from './paper'

function flame(parent:T.Group, power:number, index:number, mask:T.Texture) {
  const root = place(parent,new T.Group(),0,0,.12)
  const tongues: Array<() => void> = []
  let clock = 0
  // Layered cut-paper silhouettes. Bend each cross-section in proportion to
  // its distance from the wick, leaving the point of ignition stationary.
  function tongue(color:string, width:number, height:number, lean:number, depth:number) {
    const shape = new T.Shape()
    shape.moveTo(0,0)
    shape.bezierCurveTo(-.95,.14,-.13,.58,-.24,1)
    shape.bezierCurveTo(.53,.64,.05,.64,.45,.32)
    shape.bezierCurveTo(.64,.14,.22,.02,0,0)
    const geometry = new T.ShapeGeometry(shape,32)
    const pos = geometry.getAttribute('position')
    const points = Array.from({length:pos.count},(_,i)=>[pos.getX(i),pos.getY(i)] as const)
    const mesh = place(root,new T.Mesh(geometry,new T.MeshBasicMaterial({color,side:T.DoubleSide})),0,0,depth)
    mesh.frustumCulled = false
    tongues.push(() => {
      const t = clock*3.7 + depth*27
      points.forEach(([x,y],i)=>{
        const sway = .12*Math.sin(t-y*6) + .063*Math.sin(t*1.73+y*4)
        pos.setXY(i,width*(x + y*(sway+lean)), height*y*(1+.045*Math.sin(t+3*y)))
      })
      pos.needsUpdate = true
    })
  }
  const w = .44+power*.91
  const h = .77+power*2.34
  tongue('#e7440d', w,h,.05,0)
  if (power>.4) tongue('#ff6410', w*.7,h*.81,.94,.02)
  if (power>.75) tongue('#ea4815',-w*.6,h*.64,1.1,.03)
  tongue('#ff8c0b',-w*.78,h*.75,.06,.05)
  tongue('#ffcc22',w*.56,h*.55,-.1,.07)
  tongue('#fff5b7',-w*.32,h*.36,.09,.09)
  const lamp = place(parent,new T.PointLight('#ff9428',4,6,2),0,.57,1)
  const halo = place(parent,new T.Mesh(new T.PlaneGeometry(5,5),new T.MeshBasicMaterial({
    color:'#ff9620',map:mask,transparent:true,blending:T.AdditiveBlending,depthWrite:false
  })),0,.68,.06)
  const embers = Array.from({length:Math.floor(power*5)},()=>place(root,new T.Mesh(
    new T.SphereGeometry(.043,10,8),new T.MeshBasicMaterial({color:'#ff9c20'}))))
  return (time:number, amount:number, night:number) => {
    clock = time + index * 4.13
    root.scale.setScalar(amount)
    tongues.forEach(update=>update())
    const strength = (1+.07*Math.sin(clock*9)+.09*Math.sin(clock*5))*amount
    lamp.intensity = strength*(1+power*6)*(1+night*.6)
    halo.material.opacity = strength*(.08+night*.32)
    embers.forEach((ember,i)=>{
      const u = (clock*.65+i*.37)%1
      ember.position.set((i%2 ? 1 : -1)*w*(.5+.23*Math.sin(i+u*4)),h*(.4+.7*u),.17)
      const s = Math.sin(u*Math.PI)
      ember.scale.set(s,s*1.9,s)
    })
  }
}

export function buildGrove(pivot:T.Group, scores:readonly number[]) {
  if (scores.length!==3 || scores.some(score=>!Number.isInteger(score) || score<0 || score>1000)) {
    throw new Error('Grove requires three valid round scores')
  }
  // The model's local Y is the stem. Keep the pivot on the table so every
  // angle turns around the centre of the foot, including during the reveal.
  const root = place(pivot,new T.Group(),0,.34,3.65)
  root.rotation.x = Math.PI/2
  const enamel = stock('#ffffff')
  const glaze = (color:string) => new T.MeshStandardMaterial({color,roughness:.37,bumpMap:enamel,bumpScale:.004})
  const olive = glaze('#535d29')
  const orange = glaze('#df481a')
  const ochre = glaze('#ffbf47')
  const pine = new T.MeshStandardMaterial({map:stock('#eabe7b',1,true)})
  const coal = glaze('#402518')
  const mask = softMask(true)
  function branch(...points:T.Vector3[]) {
    const [a,b,c,d] = points
    if (a && b && c && d) solid(root,new T.TubeGeometry(new T.CubicBezierCurve3(a,b,c,d),48,.13,12),olive)
  }
  const p = (x:number,y:number)=>new T.Vector3(x,y,.34)
  branch(p(0,-3.3),p(0,-3),p(0,-2),p(0,-1.35))
  for (const s of [-1,1]) {
    branch(p(0,-3.12),p(s*.63,-2.13),p(3.28*s,-2.79),p(3.28*s,-1.35))
    const leaf = new T.Shape()
    leaf.moveTo(0,0)
    leaf.bezierCurveTo(.18*s,.77,.64*s,1.02,1.14*s,1.03)
    leaf.bezierCurveTo(1.08*s,.45,.68*s,.07,0,0)
    const geometry = new T.ExtrudeGeometry(leaf,{depth:.095,bevelSize:.045,bevelThickness:.05,bevelSegments:4})
    solid(root,geometry,olive,s*1.09,-2.58,.31)
  }
  const base = [[0,0],[1.39,0],[1.48,.035],[1.5,.075],[1.5,.16],[1.45,.2],
    [1.18,.24],[.73,.31],[.33,.39],[.21,.46],[.16,.53],[0,.53]] as const
  solid(root,new T.LatheGeometry(base.map(([x,y])=>new T.Vector2(x,y)),96),olive,0,-3.65,.34)
  solid(root,new T.TorusGeometry(1.49,.023,8,96),ochre,0,-3.565,.34).rotation.x=Math.PI/2
  const contact = new T.MeshBasicMaterial({map:mask,transparent:true,color:'#381904',opacity:.76,depthWrite:false})
  place(pivot,new T.Mesh(new T.PlaneGeometry(4.8,4.8),contact),0,0,.009)
  const matches = scores.map((score,i)=>{
    const x = (i-1)*3.28
    const profile = [[0,-.59],[.15,-.57],[.32,-.48],[.47,-.32],[.53,-.13],[.54,0],[.45,0],[.39,-.18],[0,-.23]]
    const cup = new T.LatheGeometry(profile.map(([r=0,y=0])=>new T.Vector2(r,y)),64)
    solid(root,cup,orange,x,-.97,.56)
    solid(root,new T.TorusGeometry(.498,.04,10,64),ochre,x,-.97,.56).rotation.x = Math.PI/2
    const match = place(root,new T.Group(),x,.43,.59)
    solid(match,new RoundedBoxGeometry(.16,1.53,.16,2,.021),pine,0,-.75)
    solid(match,new T.SphereGeometry(.155,24,16),coal).scale.y = 1.26
    const animate = flame(match,score/1000,i,mask)
    return (time:number,arrival:number,night:number) => {
      const drop = 1-T.MathUtils.smoothstep(arrival,.14+i*.16,.62+i*.16)
      // Enter in sequence with the flame already burning. The lower end
      // straightens over the socket before the final vertical movement.
      const arc = drop*drop
      match.visible = drop<1
      match.position.set(x+arc*(1-i)*.82,.43+drop*1.1+arc*14,.59+arc*1.2)
      match.rotation.set(0,0,(1-i)*arc*.32)
      animate(time,1-arc,night)
    }
  })
  return (time:number,arrival:number,night:number) => matches.forEach(move=>move(time,arrival,night))
}
