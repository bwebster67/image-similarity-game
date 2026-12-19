import * as T from 'three'
import { buildBox } from './box'
import { buildGrove } from './grove'
import { stock, print } from './paper'
import { advanceReveal, spring, lighting, revealAt, sampleTenths } from './motion'
import type { Pose } from './motion'

interface Finale {
  scores: readonly number[]
  panel: HTMLElement
}

export type SceneController = Awaited<ReturnType<typeof studio>>

export async function studio(canvas: HTMLCanvasElement, labels: SVGSVGElement[], initial:Pose, onSettled:(ready:boolean)=>void, finale?:Finale) {
  const maps = await Promise.all(labels.map(print))
  const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-7,7,7,-7,.1,88)
  const lens = new T.PerspectiveCamera()
  const horizon = new T.Color()
  const haze = new T.Fog(0xffffff)
  scene.background = horizon
  scene.fog = haze
  const aim = new T.Vector3()
  const direction = new T.Vector3()
  const front = new T.Quaternion()
  const upright = new T.Vector3(0,0,1)
  const origin = new T.Vector3()
  const orientation = new T.Matrix4()
  const key = new T.DirectionalLight()
  key.castShadow = true
  key.shadow.mapSize.set(1024,1024)
  key.shadow.normalBias = .012
  key.shadow.bias = -.00026
  Object.assign(key.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.2,far:36})
  key.shadow.camera.updateProjectionMatrix()
  const sky = new T.HemisphereLight('#fff','#ebc38a')
  const edge = new T.DirectionalLight('#fff1d8',.45)
  edge.position.set(3,5,2)
  scene.add(key,sky,edge)
  const linen = stock('#f4ebd7',14,false,15)
  const floor = new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshStandardMaterial({
    map:linen,bumpMap:linen,bumpScale:.003,roughness:.89
  }))
  floor.receiveShadow = true
  scene.add(floor)
  const box = new T.Group()
  const grove = new T.Group()
  scene.add(box,grove)
  const slide = finale ? null : buildBox(box,maps)
  const burn = buildGrove(grove,finale?.scores ?? sampleTenths)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let pose = initial
  let open = {value:0,speed:0}
  let tilt = {value:0,speed:0}
  let zoom = {value:0,speed:0}
  let light = {value:initial.light,speed:0}
  let entry = 0
  let progress = 0
  let revealed = false
  let clock = 0
  let frame = 0
  let shadowsMoving = true
  let last = 0
  let width = 0
  let height = 0
  const mix = T.MathUtils.lerp
  const blend = new T.Color()
  function draw(now:number) {
    frame = 0
    // A slow GPU can drop frames. Keep the reveal on wall time while
    // bounding the step used for physical motion and flame sway.
    const elapsed = last ? (now-last)/1000 : .016
    const dt = Math.min(.12,elapsed)
    last = now
    const still = reduce.matches
    const animated = !still && !pose.paused
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    if (width!==w || height!==h) {
      width=w
      height=h
      renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2700000/(w*h))))
      renderer.setSize(w,h,false)
    }
    if (animated) clock += dt
    entry = still ? 1 : Math.min(1,entry+dt*1.23)
    progress = still ? Number(pose.grove) : advanceReveal(progress,elapsed,pose.grove)
    const moving = progress!==Number(pose.grove)
    const shot = revealAt(progress)
    const rise = shot.camera
    const step = (s:typeof open,goal:number) => still ? {value:goal,speed:0} : spring(s.value,s.speed,goal,dt)
    open = pose.pull===null ? step(open,Number(pose.open && entry>.21)) : {value:pose.pull,speed:0}
    tilt = step(tilt,Number(pose.tilt))
    zoom = step(zoom,Number(pose.zoom))
    light = step(light,pose.light)
    const t = T.MathUtils.clamp(light.value,0,2)
    const a = t<1 ? lighting[0] : lighting[1]
    const b = t<1 ? lighting[1] : lighting[2]
    const f = t<1 ? t : t-1
    key.position.set(mix(a.x,b.x,f),mix(a.y,b.y,f)-10*rise,mix(a.z,b.z,f)).setLength(16)
    key.color.set(a.sun).lerp(blend.set(b.sun),f)
    key.intensity = mix(a.intensity,b.intensity,f)
    sky.color.set(a.sky).lerp(blend.set(b.sky),f)
    sky.intensity = mix(a.fill,b.fill,f)
    key.shadow.radius = mix(a.radius,b.radius,f)
    edge.intensity = .35-.12*t+rise*.83
    horizon.set('#f7e8c9').lerp(blend.set('#ffca85'),Math.min(1,t)).lerp(blend.set('#32314c'),Math.max(0,t-1))
    haze.color.copy(horizon)
    const inspection = tilt.value
    const panel = finale?.panel.offsetHeight ?? 0
    const span = finale
      ? Math.max(9.65*h/Math.max(200,h-panel),10.2*h/w)
      : Math.max(mix(12.7,11.9,rise)*h/Math.max(210,h- (w<600?185:150)), mix(11.1,10.2,rise)*h/w)
    const half = span/2*(1-(w<600 ? .21 : .31)*zoom.value)
    camera.top=half
    camera.bottom=-half
    camera.right=half*w/h
    camera.left=-camera.right
    camera.position.set(12*inspection,-2-12*inspection,31-10*inspection)
    camera.lookAt(0,0,0)
    camera.updateProjectionMatrix()
    // Match the orthographic framing at the focal plane, then shorten the
    // focal length as the camera arcs down. Local camera +Z faces the viewer.
    const elevation = .21+.19*inspection
    const yaw = .07+.48*inspection
    direction.set(Math.sin(yaw),-Math.cos(yaw),Math.tan(elevation)).normalize()
    front.setFromRotationMatrix(orientation.lookAt(direction,origin,upright))
    lens.quaternion.copy(camera.quaternion).slerp(front,rise)
    const distance = half/(.32*Math.max(.005,rise))
    const scoreClearance = finale ? 0 : w<600 ? .062 : Math.max(.049,45/h)
    aim.set(0,0,rise*(3.58-span*scoreClearance))
    lens.position.set(0,0,distance).applyQuaternion(lens.quaternion).add(aim)
    lens.fov=T.MathUtils.radToDeg(2*Math.atan(half/distance))
    lens.aspect=w/h
    lens.near=distance*.1
    lens.far=distance+100
    if (finale) lens.setViewOffset(w,h,0,rise*panel/2,w,h)
    lens.updateProjectionMatrix()
    haze.near=rise>.005 ? distance+3 : 50
    haze.far=haze.near+24
    const travel = 1-T.MathUtils.smootherstep(entry,0,.56)
    const view=rise>.005 ? lens : camera
    grove.visible=!!finale || shot.approach>0
    box.visible=!!slide && shot.exit<1
    const lift = span*(w<600 ? .052 : .027)
    if (grove.visible) {
      grove.position.set(0,20*(1-shot.approach),0)
      grove.rotation.z=pose.turn
      burn(clock,shot.seating,Math.max(0,t-1))
    }
    if (box.visible && slide) {
      box.position.set(-(travel+shot.exit)*(camera.right+7)+zoom.value*.72,lift,.001)
      box.rotation.z=pose.turn-travel*.29+shot.exit*.24
      slide(pose.design,open.value,open.speed)
    }
    // The flame silhouettes emit light but never cast shadows. Once the matches
    // are seated, retain the key light's depth map while the flames flicker.
    renderer.shadowMap.needsUpdate = shadowsMoving
    shadowsMoving = moving || entry<1 || open.speed!==0 || light.speed!==0
    renderer.render(scene,view)
    if (revealed!==(progress===1)) {
      revealed=progress===1
      onSettled(revealed)
    }
    if (moving || (pose.grove && animated) || entry<1 || open.speed || tilt.speed || light.speed || zoom.speed) request()
    else last=0
  }
  function request() {
    if (!frame && !document.hidden) frame=requestAnimationFrame(draw)
  }
  function invalidate() {
    shadowsMoving=true
    request()
  }
  const observer = new ResizeObserver(invalidate)
  observer.observe(canvas)
  if (finale) observer.observe(finale.panel)
  reduce.addEventListener('change',invalidate)
  document.addEventListener('visibilitychange',request)
  request()
  return {
    finishReveal() {
      if (!pose.grove) return
      progress=1
      entry=1
      invalidate()
    },
    update(next:Pose) {
      if (next.grove && next.replay!==pose.replay) progress=0
      if (next.design!==pose.design || (!next.grove && next.replay!==pose.replay)) {
        entry=0
        open={value:0,speed:0}
      }
      pose=next
      invalidate()
    },
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      reduce.removeEventListener('change',invalidate)
      document.removeEventListener('visibilitychange',request)
      const textures = new Set<T.Texture>(maps)
      scene.traverse(object=>{
        if (!(object instanceof T.Mesh)) return
        object.geometry.dispose()
        const material:T.Material = object.material
        for (const value of Object.values(material)) if (value instanceof T.Texture) textures.add(value)
        material.dispose()
      })
      textures.forEach(map=>map.dispose())
      key.shadow.dispose()
      renderer.dispose()
    }
  }
}
