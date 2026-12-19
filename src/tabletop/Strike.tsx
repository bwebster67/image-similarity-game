import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { between, motionAllowed } from './motion'
import type { Score } from '../domain/score'
import type { CSSProperties } from 'react'
import { Icon, Sleeve } from './Props'
import table from './Tabletop.module.css'
import styles from './Strike.module.css'

export function Match({ tenths, lit, seated = false }: { tenths: number; lit: boolean; seated?: boolean }) {
  const u = tenths / 1000
  // Anchor each tongue at the head. Secondary curls grow at different rates.
  const height = 36 + 157 * u
  const width = 26 + 80 * u
  return <svg className={seated ? undefined : styles.fire} viewBox="-110 -225 220 360" aria-hidden="true"
    x={seated ? -110 : undefined} y={seated ? -225 : undefined} width={220} height={360} overflow="visible">
    {!lit && <defs>
      <radialGradient id="tip" cx=".35" cy=".24" r=".75">
        <stop stopColor="#f87a39"/><stop offset="1" stopColor="#842410"/>
      </radialGradient>
    </defs>}
    <g className={styles.wood}>
      <rect x="-5" y="0" width="10" height={seated ? 86 : 128} fill="#b68249"/>
      <rect x="-5" y="0" width="7" height={seated ? 86 : 128} fill="#f1cb8b"/>
      <ellipse data-testid="head" rx="8" ry="12" fill={lit ? '#382317' : 'url(#tip)'}/>
    </g>
    {lit && <g className={styles.ignition}>
    <g transform={`translate(0 -7) scale(${width / 100} ${height / 200})`}>
      <g className={styles.flame}>
        <path fill="#c43814" d="M0 0C-100 -53 24 -117 -12 -200C79 -100 -44 -111 35 -52Q43 -20 0 0"/>
        <g transform={`scale(${u} ${u * .86})`}>
          <path className={styles.curl} fill="#d84112" d="M0 0Q-90 -28 -59 -123C-49 -63 -15 -105 0 0"/>
          <path className={styles.curl} fill="#e55814" d="M0 0C78 -41 9 -75 58 -170C43 -93 119 -48 0 0"/>
        </g>
        <path fill="#f47913" d="M0 0C-66 -48 19 -87 9 -153C43 -59 70 -42 0 0"/>
        <g transform={`scale(${.57 + u * .6})`}>
          <path className={styles.core} fill="#ffbf18" d="M0 0Q-47 -35 -21 -78Q-22 -58 -9 -52Q9 -67 14 -112C19 -62 58 -39 0 0"/>
          <path fill="#fff4c8" d="M0 0C-29 -25 4 -33 8 -68C9 -41 28 -21 0 0"/>
        </g>
      </g>
    </g>
    {[.3,.5,.7,.88].map((threshold,i) => u > threshold &&
      <ellipse key={threshold} className={styles.ember} cx={(i % 2 ? -1 : 1) * (width * .46 + i * 6)}
        cy={-height * .65} rx="3" ry="6" fill="#e75016" style={{ animationDelay: `${-i * .32}s` }}/>)}
    {tenths === 1000 && <path fill="#d79513" d="M53 -213l4 13 12 4-12 4-4 13-4-13-12-4 12-4Z"/>}
    </g>}
    {lit && !seated && <g className={styles.spark}>
      {Array.from({ length: 9 }, (_, i) => <path key={i} transform={`rotate(${i * 40})`} d="M0 -22 L-5 -74 L5 -67Z" fill={i % 2 ? '#eda614' : '#d74618'}/>)}
    </g>}
  </svg>
}

interface Sound {
  enabled: boolean
  toggle(): Promise<void>
  strike(): void
}

interface Round {
  number: number
  score: Score
  sleeve: DOMRect
  slot: DOMRect
  compare(): void
  advance(): void
}

export function Strike({ sound, round }: { sound: Sound; round?: Round }) {
  const [phase, setPhase] = useState<'ready' | 'lit' | 'instant'>('ready')
  const [sample, setTenths] = useState(750)
  const tenths = round?.score.scoreTenths ?? sample
  const box = useRef<HTMLDivElement>(null)
  const carrier = useRef<HTMLDivElement>(null)
  const leaving = useRef(false)
  const origin = useRef(round)
  const [travel, setTravel] = useState(0)
  const [sweeping, setSweeping] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const drag = useRef<{ id: number; x: number } | null>(null)
  const light = useRef<HTMLButtonElement>(null)
  const result = useRef<HTMLHeadingElement>(null)
  const lit = phase !== 'ready'
  useLayoutEffect(() => {
    const start = origin.current
    const head = carrier.current?.querySelector('ellipse')
    if (!start || !box.current || !carrier.current || !head || lit || !motionAllowed()) return
    const target = box.current.getBoundingClientRect()
    const delta = between(start.sleeve, target)
    const pickup = between(start.slot, head.getBoundingClientRect())
    const slide = box.current.animate([
      { transform: `translate(${delta.x}px,${delta.y}px) rotate(-7deg) scale(${start.sleeve.width / target.width})` },
      { transform: 'none' },
    ], { duration: 350, easing: 'cubic-bezier(.22,.75,.31,1)' })
    // Translate before scaling so the starting head stays inside its tray slot.
    const rest = getComputedStyle(carrier.current).transform
    const flight = carrier.current.animate([
      { transform: `translate(${pickup.x}px,${pickup.y}px) ${rest} scale(.35)`, transformOrigin: '50% 62.5%' },
      { transform: rest, transformOrigin: '50% 62.5%' },
    ], { duration: 330, delay: 170, fill: 'backwards', easing: 'ease-out' })
    return () => { slide.cancel(); flight.cancel() }
  }, [lit])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (lit) result.current?.focus({ preventScroll: true })
    else light.current?.focus({ preventScroll: true })
  }, [lit])

  function cancel() {
    if (!drag.current) return
    drag.current = null
    setTravel(0)
  }
  function reveal(instant = false) {
    window.clearTimeout(timer.current)
    setSweeping(false)
    drag.current = null
    if (!instant) sound.strike()
    setPhase(instant ? 'instant' : 'lit')
  }
  function lightMatch() {
    if (sweeping) return
    cancel()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return reveal()
    setSweeping(true)
    setTravel(.8)
    timer.current = window.setTimeout(() => reveal(), 180)
  }
  const position: CSSProperties & { '--strike-x': string } = { '--strike-x': (travel - .4) * 100 + '%' }

  return <section className={styles.study} data-round={round?.number} onKeyDown={event => {
    if (event.key === 'Escape') cancel()
  }}>
    <div className={styles.stage} data-phase={phase} data-sweeping={sweeping}>
      <div className={styles.box} ref={box}>
        <Sleeve number={round?.number ?? 1}/>
        <div className={styles.strip} data-testid="striker" aria-hidden="true"
          onPointerDown={event => {
            if (!event.isPrimary || event.button !== 0 || sweeping || lit) return
            box.current?.getAnimations().forEach(animation => animation.cancel())
            carrier.current?.getAnimations().forEach(animation => animation.cancel())
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = { id: event.pointerId, x: event.clientX }
          }}
          onPointerMove={event => {
            if (drag.current?.id !== event.pointerId) return
            const distance = event.clientX - drag.current.x
            setTravel(Math.max(0, Math.min(.8, distance / event.currentTarget.clientWidth)))
          }}
          onLostPointerCapture={cancel} onPointerCancel={cancel}
          onPointerUp={event => {
            if (drag.current?.id !== event.pointerId) return
            const threshold = Math.min(64, Math.max(32, event.currentTarget.clientWidth * .25))
            const distance = event.clientX - drag.current.x
            if (distance < threshold) return cancel()
            setTravel(Math.min(.8, distance / event.currentTarget.clientWidth))
            reveal()
          }}/>
      </div>
      <div className={styles.carrier} style={position} ref={carrier}>
        <Match tenths={tenths} lit={lit}/>
      </div>
    </div>
    <div className={styles.caption}>
    <div inert={!lit} className={phase === 'lit' ? styles.reveal : undefined}>
      <h2 tabIndex={-1} ref={result} aria-live="polite">
        {lit && <>{round ? round.score.perfect ? 'Perfect round' : 'Round score' : 'Sample score'} · {(tenths / 10).toFixed(1)} / 100</>}
      </h2>
      {!round && <label>Compare flames <input type="range" min="0" max="1000" value={tenths}
        aria-valuetext={`${(tenths / 10).toFixed(1)} out of 100`}
        onChange={event => setTenths(event.currentTarget.valueAsNumber)}/></label>}
    </div>
    <p inert={lit}>Swipe the match from left to right.</p>
    </div>
    <div className={styles.actions}>
    <div className={table.controls} inert={lit}>
      <button aria-label="Sound" aria-pressed={sound.enabled} onClick={sound.toggle}><Icon name={sound.enabled ? 'on' : 'off'}/></button>
      <button className={table.next} ref={light} onClick={lightMatch}>Light match</button>
      <button onClick={() => reveal(true)}>Show result now</button>
    </div>
    <div className={table.controls} inert={!lit}>
      <button aria-label="Sound" aria-pressed={sound.enabled} onClick={sound.toggle}><Icon name={sound.enabled ? 'on' : 'off'}/></button>
      {round ? <>
        <button onClick={()=>{if (!leaving.current) round.compare()}}>Compare pairs</button>
        <button className={table.next} onClick={() => {
          if (leaving.current) return
          leaving.current=true
          const match=carrier.current
          if (!match || !motionAllowed()) return round.advance()
          const flight=match.animate([
            { translate:'0 0' },
            { translate:'5vw -115vh' },
          ],{duration:360,easing:'cubic-bezier(.5,0,.7,.5)',fill:'forwards'})
          void flight.finished.then(round.advance,round.advance)
        }}>{round.number === 3 ? 'See Grove' : 'Next box'}<Icon name="next"/></button>
      </> : <button className={table.next} onClick={() => { setTravel(0); setPhase('ready') }}>Strike again</button>}
    </div>
    </div>
    <small>{round ? 'Pairs locked · the strike cannot change your score' : 'Fire study · simulated score, independent of swipe speed'}</small>
  </section>
}
