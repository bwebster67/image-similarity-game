import * as T from 'three'

// A fixed roll of stock keeps the fibre pattern still as the light moves.
function randomStream() {
  let state = 359
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function sheet(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas textures unavailable')
  return ctx
}

function texture(ctx: CanvasRenderingContext2D, repeat = 1) {
  const map = new T.CanvasTexture(ctx.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.setScalar(repeat)
  map.anisotropy = 4
  return map
}

function grain(ctx: CanvasRenderingContext2D, strength: number, wood = false) {
  const rand = randomStream()
  const { width, height } = ctx.canvas
  const pixels = ctx.getImageData(0, 0, width, height)
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % width
    const y = i / 4 / width
    const streak = wood ? .65 * Math.sin(x * .7 + Math.sin(y / 61 + x / 30)) + .4 * Math.sin(x * .15) : 0
    const delta = (rand() + rand() - 1 + streak) * strength
    for (let c = 0; c < 3; c++) data[i+c] = (data[i+c] ?? 0) + delta
  }
  ctx.putImageData(pixels,0,0)
  for (let i = 0; i < width * height / 65; i++) {
    const x = rand() * width
    const y = rand() * height
    ctx.strokeStyle = rand() < .6 ? '#fff4d329' : '#44200519'
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x + (wood ? 0 : rand()*6-3), y + rand() * (wood ? 66 : 5))
    ctx.stroke()
  }
}

export function stock(color: string, repeat = 1, wood = false, strength = 29) {
  const ctx = sheet(512,512)
  ctx.fillStyle = color
  ctx.fillRect(0,0,512,512)
  grain(ctx, wood ? 23 : strength, wood)
  return texture(ctx,repeat)
}

export async function print(svg: SVGSVGElement) {
  const art = svg.cloneNode(true)
  if (!(art instanceof SVGSVGElement)) throw new Error('Missing artwork')
  art.setAttribute('width','900')
  art.setAttribute('height','1390')
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(art))
  await img.decode()
  const ctx = sheet(900,1390)
  ctx.drawImage(img,0,0)
  grain(ctx,31)
  const rand = randomStream()
  ctx.fillStyle = '#ffebbd'
  for (let i=0; i<11500; i++) {
    const edge = i < 7500
    const side = i % 2 === 0
    const distance = rand() ** 5 * 11
    const x = edge && side ? i % 4 ? distance : 900-distance : rand()*900
    const y = edge && !side ? i % 4 === 1 ? distance : 1390-distance : rand()*1390
    ctx.globalAlpha = rand() * (edge ? .82 : .42)
    ctx.fillRect(x,y,rand()*3,rand()*3)
  }
  return texture(ctx)
}

export function striker() {
  const ctx = sheet(192,960)
  ctx.fillStyle = '#562d21'
  ctx.fillRect(0,0,192,960)
  ctx.fillStyle = '#d6985f'
  for (let j=0; j<=80; j++) for (let i=0; i<=12; i++) {
    ctx.beginPath()
    ctx.arc(i*16 + (j%2)*8, j*12, 4.3, 0, 2*Math.PI)
    ctx.fill()
  }
  grain(ctx,42)
  return texture(ctx)
}

export function softMask(round: boolean) {
  const ctx = sheet(256,256)
  if (round) {
    const halo = ctx.createRadialGradient(128,128,0,128,128,128)
    halo.addColorStop(0,'#fff')
    halo.addColorStop(.36,'#ffffff66')
    halo.addColorStop(1,'#ffffff00')
    ctx.fillStyle = halo
    ctx.fillRect(0,0,256,256)
  } else {
    // Separable penumbra, including at corners. The flat centre sits under the object.
    const pixels=ctx.createImageData(256,256)
    const falloff=(n:number)=>T.MathUtils.smootherstep(Math.min(n,255-n),5,57)
    for (let y=0;y<256;y++) for (let x=0;x<256;x++) {
      pixels.data.set([255,255,255,255*falloff(x)*falloff(y)],(y*256+x)*4)
    }
    ctx.putImageData(pixels,0,0)
  }
  return texture(ctx)
}
