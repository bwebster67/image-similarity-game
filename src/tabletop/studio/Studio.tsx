import { useEffect,useRef,useState } from 'react'
import { Sleeve, Icon } from '../Props'
import type { Pose } from './motion'
import { sampleTenths } from './motion'
import { studio } from './render'
import styles from './Studio.module.css'

const initial:Pose = {design:0,light:0,grove:false,open:true,pull:null,zoom:false,tilt:false,paused:false,turn:0,replay:0}
const designs = ['Bird','Fish','Trees']
const lights = ['Daylight','Sunset','Moonlight']
function Sun({index}:{index:number}) {
  return <svg viewBox="0 0 28 28" width="25" height="25" aria-hidden="true" fill="currentColor">
    {index===2 ? <path d="M19 3A11 11 0 1 0 25 19Q9 21 19 3M22 5l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/> : <>
      <g transform={index===1?'translate(0 4)':undefined}>
        {index===0 ? <circle cx="14" cy="14" r="6"/> : <path d="M7 14a7 7 0 0 1 14 0M3 16h22v2H3zm5 4h12v2H8z"/>}
        {Array.from({length:index===1?7:12},(_,i)=><path key={i} transform={'rotate('+(i*30-90)+' 14 14)'} d="M13 1h2v4h-2z"/>)}
      </g></>}
  </svg>
}
export function Studio() {
  const [pose,setPose]=useState(initial)
  const [settled,setSettled]=useState(false)
  const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading')
  const canvas=useRef<HTMLCanvasElement>(null)
  const labels=useRef<HTMLDivElement>(null)
  const engine=useRef<Awaited<ReturnType<typeof studio>> | null>(null)
  const pointer=useRef<{id:number,x:number,y:number,turn:number,axis:'x'|'y'|null}|null>(null)
  useEffect(()=>{
    const surface=canvas.current
    if (!surface || !labels.current) return
    let active=true
    const fail=()=>{ if(active) setStatus('error') }
    surface.addEventListener('webglcontextlost',fail)
    studio(surface,Array.from(labels.current.querySelectorAll('svg')),initial,setSettled).then(view=>{
      if (!active) return view.dispose()
      engine.current=view
      setStatus('ready')
    }).catch(fail)
    return ()=>{
      active=false
      surface.removeEventListener('webglcontextlost',fail)
      engine.current?.dispose()
      engine.current=null
    }
  },[])
  useEffect(()=>{engine.current?.update(pose)},[pose,status])
  const change=(patch:Partial<Pose>)=>setPose(old=>({...old,...patch}))
  const replay=()=>change({replay:pose.replay+1,turn:0,paused:false})
  const action=()=>pose.grove ? change({paused:!pose.paused}) : change({open:!pose.open})
  const cycle=(step:number)=>change({design:(pose.design+step+3)%3,turn:0})
  const name=pose.grove?'Grove':designs[pose.design]
  return <main className={styles.room} data-light={pose.light} data-zoom={pose.zoom}>
    <div hidden ref={labels}>{designs.map((d,i)=><Sleeve number={i+1} key={d}/>)}</div>
    <canvas ref={canvas} aria-label={name+' · 3D material study. Use left and right arrows to turn.'} role="img"
      tabIndex={status==='ready'?0:-1}
      onKeyDown={event=>{
        if (event.key==='ArrowLeft' || event.key==='ArrowRight') {
          event.preventDefault()
          change({turn:Math.max(-.48,Math.min(.48,pose.turn+(event.key==='ArrowLeft'?-.08:.08)))})
        }
      }}
      onPointerDown={event=>{
        if (pointer.current || event.button!==0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        pointer.current={x:event.clientX,y:event.clientY,id:event.pointerId,turn:pose.turn,axis:null}
      }}
      onPointerMove={event=>{
        const start=pointer.current
        if (start?.id!==event.pointerId) return
        const dx=event.clientX-start.x
        const dy=event.clientY-start.y
        if (!start.axis && Math.hypot(dx,dy)>5) start.axis=Math.abs(dx)>Math.abs(dy)?'x':'y'
        if (start.axis==='x') change({turn:Math.max(-.48,Math.min(.48,start.turn+dx*.004))})
        if (!pose.grove && start.axis==='y') {
          const distance=Math.min(event.currentTarget.clientWidth*.23,event.currentTarget.clientHeight*.16)
          change({pull:Math.max(0,Math.min(1,Number(pose.open)+dy/distance))})
        }
      }}
      onLostPointerCapture={event=>{
        if(event.pointerId!==pointer.current?.id) return
        pointer.current=null
        setPose(old=>({...old,open:old.pull===null?old.open:old.pull>=.5,pull:null}))
      }}/>
    {status==='ready' ? <>
      <header>
        <div className={styles.brand}><svg width="27" height="36" viewBox="0 0 27 36" aria-hidden="true">
          <path fill="#d94417" d="M13 35Q-6 25 7 10Q7 16 10 16Q17 9 13 0Q38 24 13 35"/>
          <path fill="#ffbb1a" d="M13 35Q4 28 14 17Q13 22 18 23Q21 29 13 35"/>
        </svg>Matchbox</div>
        <div className={styles.lights}>
          <button title="Close-up" aria-label="Close-up" aria-pressed={pose.zoom} onClick={()=>change({zoom:!pose.zoom})}>
            <svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
              <circle cx="10" cy="10" r="7.5"/><path d="M16 16l6 6M6 10h8"/>{!pose.zoom && <path d="M10 6v8"/>}
            </svg>
          </button>
          {lights.map((light,i)=><button key={light} title={light} aria-label={light} aria-pressed={pose.light===i}
            onClick={()=>change({light:i})}><Sun index={i}/></button>)}
        </div>
      </header>
      <footer>
        {pose.grove ? <div className={styles.results} aria-live="polite">
          {settled && <>
            <div>{sampleTenths.map((score,i)=><span key={i}>R{i+1} <b>{(score/10).toFixed(1)}</b></span>)}</div>
            <strong>{(sampleTenths.reduce((sum,score)=>sum+score,0)/10).toFixed(1)} / 300</strong>
          </>}
        </div> : <div className={styles.caption}>
          <button aria-label="Previous sleeve" onClick={()=>cycle(-1)}><Icon name="next"/></button>
          <span aria-live="polite">{'0'+(pose.design+1)+'  /  '+name}</span>
          <button aria-label="Next sleeve" onClick={()=>cycle(1)}><Icon name="next"/></button>
        </div>}
        <div className={styles.controls}>
          <button aria-label="Replay entrance" title="Replay entrance" onClick={replay}><Icon name="clear"/></button>
          <button aria-pressed={pose.tilt} onClick={()=>change({tilt:!pose.tilt,turn:0})}>{pose.grove ? pose.tilt?'Front':'Angle' : pose.tilt?'Overhead':'Tilt'}</button>
          <button className={styles.action} onClick={action}>{pose.grove ? pose.paused?'Resume':'Pause' : pose.open?'Close box':'Open box'}</button>
          <button onClick={()=>change({grove:!pose.grove,turn:0,tilt:false,paused:false,zoom:false})}>{pose.grove?'Box':'Grove'} <Icon name="next"/></button>
        </div>
        <small>{pose.grove?'Grove · Sample scores · ':''}Drag sideways to turn{!pose.grove && (pose.open?' · Push up to close':' · Pull down to open')}</small>
      </footer>
    </> : <div className={styles.message} role="status">
      {status==='error'?<>3D preview unavailable. This study needs WebGL 2. <a href="/play.html">Play the tabletop demo</a></>:'Setting the table…'}
    </div>}
  </main>
}
