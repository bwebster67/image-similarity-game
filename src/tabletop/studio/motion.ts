export const sampleTenths = [360,960,690] as const

function ease(start:number,end:number,value:number) {
  const x=Math.min(1,Math.max(0,(value-start)/(end-start)))
  return x*x*(3-2*x)
}

export function advanceReveal(progress:number, elapsed:number, grove:boolean) {
  return Math.min(1, Math.max(0,progress + (grove ? elapsed/1.8 : -elapsed/1.15)))
}

export function revealAt(progress:number) {
  return {
    exit:ease(0,.35,progress),
    camera:ease(.07,.73,progress),
    approach:ease(.23,.72,progress),
    seating:ease(.52,1,progress),
  }
}

export function spring(value:number, speed:number, goal:number, elapsed:number) {
  // Small fixed upper bound on the integration step even on software WebGL.
  for (let left = Math.min(elapsed,.12); left > 0; left -= 1/120) {
    const dt = Math.min(left,1/120)
    speed += ((goal-value)*214 - speed*23)*dt
    value += speed*dt
  }
  if (Math.abs(goal-value)<.0008 && Math.abs(speed)<.01) return { value:goal,speed:0 }
  return { value,speed }
}

export const lighting = [
  {x:-5,y:6,z:10, sun:'#fff7eb',sky:'#fffaff', intensity:2.1, fill:1.62, radius:11},
  {x:7,y:4,z:5, sun:'#ffbd71',sky:'#ffebe9', intensity:3.22, fill:1.08, radius:5},
  {x:-5,y:3,z:7, sun:'#729dff',sky:'#697dc4', intensity:.68, fill:.47, radius:10},
] as const

export type Pose = {
  design:number
  light:number
  grove:boolean
  open:boolean
  pull:number | null
  zoom:boolean
  tilt:boolean
  paused:boolean
  turn:number
  replay:number
}
