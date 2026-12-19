import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { stock, striker, softMask } from './paper'

export function place<G extends T.Object3D>(parent: T.Object3D, object: G, x=0,y=0,z=0) {
  parent.add(object)
  object.position.set(x,y,z)
  return object
}

export function solid(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x=0,y=0,z=0) {
  const mesh = place(parent, new T.Mesh(geometry, material), x,y,z)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export function contact(parent: T.Object3D, width: number, height: number, z: number, opacity: number) {
  const ink = new T.MeshBasicMaterial({ color: '#421b09', map: softMask(false), transparent: true, opacity, depthWrite: false })
  return place(parent, new T.Mesh(new T.PlaneGeometry(width,height),ink), 0,0,z)
}

export function buildBox(root: T.Group, maps: T.Texture[], cards = false) {
  const box = place(root,new T.Group())
  const drawer = place(box,new T.Group())
  const pulp = stock('#f3d7a2')
  const print = new T.MeshStandardMaterial({map: maps[0] ?? null, bumpMap: pulp, bumpScale:.012, roughness:.78})
  const kraft = new T.MeshStandardMaterial({map:pulp, bumpMap:pulp, bumpScale:.012})
  const strip = striker()
  const grit = new T.MeshStandardMaterial({map:strip, bumpMap:strip, bumpScale:.026})
  const ink = new T.MeshStandardMaterial({color:'#d94918',bumpMap:pulp,bumpScale:.012})
  const slab = (w:number,h:number,d:number,r=.019) => new RoundedBoxGeometry(w,h,d,2,r)
  solid(box,slab(3.6,5.56,.09,.041),ink,0,0,1.25)
  if (cards) {
    box.scale.y = 6.52/5.56
    solid(box,new T.PlaneGeometry(3.54,4.68),print,0,.41,1.296)
    solid(box,new T.PlaneGeometry(.71,3.38),kraft,0,-2.28,1.30).rotation.z=Math.PI/2
    solid(box,new T.PlaneGeometry(.64,3.30),grit,0,-2.28,1.31).rotation.z=Math.PI/2
  } else solid(box,new T.PlaneGeometry(3.54,5.50),print,0,0,1.296)
  solid(box,slab(3.6,5.56,.08),kraft,0,0,.045)
  contact(box,4.77,7.14,.003,.68)
  for (const s of [-1,1]) {
    solid(box,slab(.08,5.56,1.21),ink,s*1.76,0,.64)
    for (const [offset,mat] of [[0,kraft],[.002,grit]] as const) {
      const plane = new T.PlaneGeometry(offset ? .91 : 1.04, offset ? 5.16 : 5.28)
      solid(box,plane,mat,s*(1.801+offset),0,.64).rotation.y = s*Math.PI/2
    }
  }
  // A folded tray with a second lip on the end panels, clear of the sleeve.
  solid(drawer,slab(3.36,5.5,.09),kraft,0,0,.15)
  contact(drawer,4.45,7.08,.002,.62)
  for (const s of [-1,1]) {
    solid(drawer,slab(.105,5.45,.94),kraft,s*1.625,0,.65)
    solid(drawer,slab(3.35,.105,1),kraft,0,s*2.7,.61)
    solid(drawer,slab(3.12,.05,.82),kraft,0,s*2.616,.65)
  }
  function label(index:number) {
    print.map = maps[index] ?? null
    ink.color.set(['#d94918','#edaf21','#414920'][index] ?? '#d94918')
  }

  if (cards) {
    const stack:T.Mesh[]=[]
    const paper = new T.MeshStandardMaterial({color:'#fff5d8',bumpMap:pulp,bumpScale:.008})
    for (let i=0;i<8;i++) {
      const card = solid(drawer,slab(3,2.56,.076),paper,0,-1.18,.24+i*.085)
      card.rotation.z = Math.sin(i*5)*.024
      stack.push(card)
    }
    return (index:number, open:number, count:number) => {
      label(index)
      drawer.position.y = -1.95*open
      stack.forEach((card,i)=>{card.visible=i<count})
    }
  }
  const wood = stock('#f8ce89',1,true)
  const sand = stock('#c7421c')
  const pine = new T.MeshStandardMaterial({map:wood, bumpMap:wood, bumpScale:.006, roughness:.72})
  const red = new T.MeshStandardMaterial({map:sand, bumpMap:sand, bumpScale:.017, roughness:.84})
  const stem = slab(.145,3.91,.145,.018)
  const tip = new T.SphereGeometry(.146,24,16)
  const shade = new T.MeshBasicMaterial({map:softMask(false),color:'#48220a',transparent:true,opacity:.41,depthWrite:false})
  const footprint = new T.PlaneGeometry(.35,5.07)
  function match(parent:T.Group,x:number,y:number,z:number,angle:number,flipped=false) {
    const stick = place(parent,new T.Group(),x,y,z)
    stick.rotation.z = angle + (flipped ? Math.PI : 0)
    solid(stick,stem,pine,0,.055).rotation.x = -.021
    solid(stick,tip,red,0,-1.93,.054).scale.y = 1.48
    place(stick,new T.Mesh(footprint,shade),0,0,-.112)
    return stick
  }
  const contents = Array.from({length:11},(_,i) =>
    match(drawer, (i-5)*.281, 0, .31+(i%2)*.03, .015*Math.sin(i),i%4===2))
  match(root,3.01,-.22,.114,-.34,true)
  match(root,3.73,-1.35,.114,-.16,true)
  // Occlusion under the sleeve stays fixed at the mouth as the tray moves.
  const veil = contact(box,4,1.5,.59,.68)
  veil.position.y = -2.45
  veil.scale.x = .82
  return (index:number, open:number, velocity:number) => {
    label(index)
    box.position.set(-.99,1.46*open,.002)
    box.rotation.z = .205 + velocity*.002
    drawer.position.y = -3.05*open
    contents.forEach((stick,i) => {
      stick.rotation.x = Math.sin(i*12.8)*velocity*.002
      stick.position.y = .11+.19*Math.sin(i*3.72) + Math.min(.1,Math.max(-.09,velocity*.021))*Math.cos(i*.22)
    })
  }
}
