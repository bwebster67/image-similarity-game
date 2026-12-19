import { useEffect, useLayoutEffect, useRef, useState, useMemo } from 'react'
import type { Pose } from './studio/motion'
import type { SceneController } from './studio/render'
import { Board } from './Tabletop'
import { Strike } from './Strike'
import { Grove, SeatedMatches } from './Holders'
import { Icon, Sleeve } from './Props'
import { BoxContext } from './boxContext'
import type { PlayingBox } from './boxContext'
import { useWoodClick } from './useWoodClick'
import { loadTrio } from './library'
import type { Completion } from './motion'
import type { PuzzleRepository } from '../data/puzzleRepository'
import type { ExplanationState } from '../domain/explanations'
import { Results } from '../components/Results'
import table from './Tabletop.module.css'
import art from './Centerpiece.module.css'
import styles from './ThreeRounds.module.css'

type Library = Awaited<ReturnType<typeof loadTrio>>
const loadRenderer = () => import('./studio/render')
const finalPose: Pose = {
  design:2,light:0,grove:true,open:false,pull:null,zoom:false,tilt:false,paused:false,turn:0,replay:0,
}
type Phase =
  | { kind: 'board' }
  | { kind: 'strike'; record: Completion; sleeve: DOMRect; slot: DOMRect }
  | { kind: 'final' }

function Comparison({ record, repository, close }: {
  record: Completion; repository: PuzzleRepository; close: () => void
}) {
  const [details, setDetails] = useState<ExplanationState>({ status: 'loading' })
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
    let active = true
    async function load() {
      try {
        const value = await repository.loadExplanations?.(record.puzzle)
        if (active) setDetails(value ? { status: 'ready', value } : { status: 'absent' })
      } catch {
        if (active) setDetails({ status: 'error' })
      }
    }
    void load()
    return () => { active = false }
  }, [record, repository])
  return <dialog className={styles.receipt} ref={dialog} aria-label="Round comparison" onClose={close}>
    <form method="dialog"><button>Close comparison</button></form>
    <Results {...record} titleRef={title} replay explanations={details} />
  </dialog>
}

function Finale({ records, review, restart }: {
  records: Completion[]; review: (record: Completion) => void; restart: () => void
}) {
  const scores = useMemo(() => records.map(r => r.result.scoreTenths),[records])
  const total = scores.reduce((sum, value) => sum + value, 0)
  const heading = useRef<HTMLHeadingElement>(null)
  const [paused, setPaused] = useState(false)
  const [fallback,setFallback] = useState(false)
  const [settled,setSettled] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const scene = useRef<SceneController | null>(null)
  useEffect(() => {
    const surface = canvas.current
    const controls = panel.current
    if (fallback || !surface || !controls) return
    let active = true
    const fail = () => { if (active) setFallback(true) }
    surface.addEventListener('webglcontextlost',fail)
    async function reveal(target: HTMLCanvasElement, panel: HTMLElement) {
      const {studio} = await loadRenderer()
      if (!active) return
      const view = await studio(target,[],finalPose,setSettled,{scores,panel})
      if (!active) return view.dispose()
      scene.current = view
    }
    void reveal(surface,controls).catch(fail)
    return () => {
      active=false
      surface.removeEventListener('webglcontextlost',fail)
      scene.current?.dispose()
      scene.current=null
    }
  },[fallback,scores])
  useEffect(() => {
    scene.current?.update({...finalPose,paused})
  },[paused])
  useLayoutEffect(() => {
    if (!fallback && !settled) return
    heading.current?.focus({ preventScroll: true })
  }, [fallback,settled])
  return <section className={`${art.study} ${styles.finale}`} data-paused={paused} data-rendered={!fallback}>
    {!fallback ? <>
      <canvas className={styles.grove} ref={canvas} role="img" aria-label="Grove holding your three lit matches"/>
      {!settled && <div className={`${table.controls} ${styles.skip}`}>
        <button onClick={()=>scene.current ? scene.current.finishReveal() : setFallback(true)}>Show scores now</button>
      </div>}
    </> : <svg className={art.art} viewBox="0 0 720 482" role="img" aria-label="Grove holding your three lit matches">
      <circle cx="360" cy="232" r="203" fill="#efab1d" opacity={.03 + total / 3000 * .14}/>
      <g>
        <SeatedMatches scores={scores} />
        <g className={art.holder}><Grove /></g>
      </g>
    </svg>}
    <div className={styles.totals} ref={panel} inert={!fallback && !settled}>
    <div className={art.scores}>
      {records.map((record,i) => <button key={record.puzzle.puzzleId} onClick={() => review(record)}
        aria-label={`Review round ${i+1}, ${(record.result.scoreTenths / 10).toFixed(1)} points`}>
        <span>Round {i+1}</span><strong>{(record.result.scoreTenths / 10).toFixed(1)}</strong>
      </button>)}
    </div>
    <h2 tabIndex={-1} ref={heading}>Total · {(total / 10).toFixed(1)} / 300</h2>
    <p>Choose a round to compare your pairs.</p>
    <div className={table.controls}>
      <button className={styles.pause} onClick={() => setPaused(!paused)}>{paused ? 'Resume flames' : 'Pause flames'}</button>
      <button className={table.next} onClick={restart}><Icon name="clear"/>Play again</button>
    </div>
    </div>
  </section>
}

function Session({ library }: { library: Library }) {
  const [phase, setPhase] = useState<Phase>({ kind: 'board' })
  const [finished, setFinished] = useState<Completion[]>([])
  const [review, setReview] = useState<Completion | null>(null)
  const sound = useWoodClick()
  const tray = useRef<HTMLDivElement>(null)
  const previousTray = useRef<DOMRect | undefined>(undefined)
  const index = finished.length
  const puzzle = library.puzzles[index]
  const number = index + 1

  useEffect(() => {
    if (number === 3) void loadRenderer().catch(() => { /* The illustrated finale remains available. */ })
  },[number])

  useLayoutEffect(()=>{
    const before = previousTray.current
    previousTray.current = undefined
    const rack = tray.current
    if (!rack || !before || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const after = rack.getBoundingClientRect()
    const dx = before.x-after.x+(before.width-after.width)/2
    const dy = before.y-after.y+(before.height-after.height)/2
    const move = rack.animate([
      { transform:`translate(${dx}px,${dy}px) scale(${before.width/after.width})` },
      { transform:'none' },
    ],{duration:310,easing:'cubic-bezier(.22,.75,.31,1)'})
    return ()=>move.cancel()
  },[phase])

  function slotPosition(i: number) {
    previousTray.current = tray.current?.getBoundingClientRect()
    const slot = tray.current?.children[i]
    if (!slot) throw new Error('Missing match slot')
    const rect = slot.getBoundingClientRect()
    return new DOMRect(rect.x + rect.width * .5, rect.y + rect.height * .12, 0, 0)
  }

  function advance(record: Completion) {
    previousTray.current = tray.current?.getBoundingClientRect()
    const records = [...finished, record]
    setPhase(records.length === 3 ? { kind:'final' } : { kind:'board' })
    setFinished(records)
    if (sound.enabled) sound.click(670)
  }

  const used = index + Number(phase.kind === 'strike')
  const rack = <div className={styles.rack} ref={tray} role="img"
    aria-label={`Round ${number} of 3. ${3-used} unused matches`}>
    {[0,1,2].map(i => <div key={i} className={styles.slot}>{i>=used && <i/>}</div>)}
  </div>
  return <>
    {phase.kind === 'strike' && rack}
    {phase.kind === 'board' && puzzle && <Board rack={rack} key={puzzle.puzzleId} puzzle={puzzle} number={number}
      sound={sound} submit={(record, sleeve) => setPhase({ kind: 'strike', record, sleeve, slot: slotPosition(index) })} />}
    {phase.kind === 'strike' && <Strike sound={sound} round={{
      number, sleeve: phase.sleeve, slot: phase.slot, score: phase.record.result,
      compare: () => setReview(phase.record), advance: () => advance(phase.record),
    }}/>}
    {phase.kind === 'final' && <Finale records={finished} review={setReview}
      restart={() => { setFinished([]); setPhase({ kind: 'board' }) }}/>}
    {review && <Comparison record={review} repository={library.repository} close={() => setReview(null)} />}
  </>
}

export function ThreeRounds() {
  const labels = useRef<HTMLDivElement>(null)
  const [model,setModel] = useState<PlayingBox | null | undefined>(undefined)
  useEffect(()=>{
    let active=true
    let box:PlayingBox | undefined
    function fallback() {
      if (active) setModel(null)
    }
    async function loadBox() {
      const {createPlayingBox} = await import('./studio/playingBox')
      if (!active || !labels.current) return
      box = await createPlayingBox(Array.from(labels.current.querySelectorAll('svg')),fallback)
      if (!active) return box.dispose()
      setModel(box)
    }
    void loadBox().catch(fallback)
    return ()=>{active=false; box?.dispose()}
  },[])
  const [library, setLibrary] = useState<Library | null>(null)
  const [failed, setFailed] = useState(false)
  const drawings = new URLSearchParams(location.search).get('source') === 'fixture'
  useEffect(() => {
    let active = true
    loadTrio(drawings).then(value => { if (active) setLibrary(value) })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [drawings])
  return <main className={`${table.table} ${styles.run}`} aria-label="Matchbox · Three-round practice">
    <div hidden ref={labels}>{[1,2,3].map(number=><Sleeve key={number} number={number}/>)}</div>
    {library && model!==undefined ? <BoxContext.Provider value={model}><Session library={library}/></BoxContext.Provider> : failed ? <div role="alert">
      <p>Three boards could not be loaded.</p>
      <button onClick={() => location.reload()}>Retry</button>
      {!drawings && <a href="?source=fixture">Try drawings</a>}
    </div> : <p role="status">Opening the first box…</p>}
  </main>
}
