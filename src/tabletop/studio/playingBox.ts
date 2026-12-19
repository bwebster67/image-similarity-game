import * as T from 'three'
import { buildBox } from './box'
import { print } from './paper'
import { drawerFrame, motionAllowed } from '../motion'

// A transparent, padded viewport travels with the HTML sleeve anchor. The
// camera and geometry stay intact when the anchor changes at submission.
export async function createPlayingBox(labels: SVGSVGElement[], lost: () => void) {
  const maps = await Promise.all(labels.map(print))
  const renderer = new T.WebGLRenderer({alpha:true, antialias:true, powerPreference:'low-power'})
  const canvas = renderer.domElement
  canvas.addEventListener('webglcontextlost',lost)
  renderer.setSize(620,1123,false)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const camera = new T.OrthographicCamera(-3.24,3.24,4.7,-7.036,.1,50)
  camera.position.set(1.45,-2.4,22)
  camera.lookAt(0,0,1.3)
  const scene = new T.Scene()
  const group = new T.Group()
  const light = new T.DirectionalLight('#fff5e6',2.15)
  light.position.set(-5,6,11)
  light.castShadow = true
  light.shadow.mapSize.set(512,512)
  light.shadow.radius = 6
  light.shadow.normalBias = .012
  Object.assign(light.shadow.camera,{top:6,bottom:-7,left:-6,right:6,near:.1,far:30})
  light.shadow.camera.updateProjectionMatrix()
  const ground = new T.Mesh(new T.PlaneGeometry(26,26),new T.ShadowMaterial({color:'#472508',opacity:.32}))
  ground.receiveShadow = true
  scene.add(group,ground,light,new T.HemisphereLight('#fffaff','#ebc38a',1.63))
  const slide = buildBox(group,maps,true)
  let frame = 0
  return {
    attach(host:HTMLElement, number:number, mode:'deal'|'seal'|'strike') {
      host.append(canvas)
      let start = performance.now()
      const animate = motionAllowed()
      let last = ''
      function draw(now:number) {
        const {open,count,done} = drawerFrame(mode, animate ? now-start : Infinity)
        const key = open+'-'+count
        if (key!==last) {
          slide(number-1,open,count)
          renderer.render(scene,camera)
          last=key
        }
        if (!done) frame=requestAnimationFrame(draw)
      }
      draw(start)
      // First-use shader compilation must not consume the drawer animation.
      start = performance.now()
      return () => {
        cancelAnimationFrame(frame)
        canvas.remove()
      }
    },
    dispose() {
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost',lost)
      const textures = new Set<T.Texture>(maps)
      scene.traverse(node=>{
        if (!(node instanceof T.Mesh)) return
        node.geometry.dispose()
        const material:T.Material = node.material
        for (const value of Object.values(material)) if (value instanceof T.Texture) textures.add(value)
        material.dispose()
      })
      textures.forEach(map=>map.dispose())
      light.shadow.dispose()
      renderer.dispose()
    }
  }
}
