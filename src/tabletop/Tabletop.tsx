import { useEffect, useEffectEvent, useLayoutEffect, useReducer, useRef, useState } from 'react'
import type { Card, Puzzle } from '../domain/puzzle'
import { deal, edit } from './layout'
import type { Edit } from './layout'
import { loadDeal } from './library'
import { Icon, Matches, Sleeve } from './Props'
import { Strike } from './Strike'
import { Centerpiece } from './Centerpiece'
import { useWoodClick } from './useWoodClick'
import { movePrints } from './motion'
import type { Completion } from './motion'
import styles from './Tabletop.module.css'

function Photo({ card }: { card: Card }) {
  const [missing, setMissing] = useState(false)
  return missing ? <span>{card.label} (image unavailable)</span> :
    <img alt="" draggable="false" src={import.meta.env.BASE_URL + card.imagePath} onError={() => setMissing(true)} />
}

export function Board({ puzzle, number, next, sound, submit, rack }: {
  rack?: React.ReactNode
  puzzle: Puzzle; number: number; sound: ReturnType<typeof useWoodClick>
} & ({ next: () => void; submit?: never } | { submit: (record: Completion, from: DOMRect) => void; next?: never })) {
  const [{ game, slots }, dispatch] = useReducer(edit, puzzle, deal)
  const scene = useRef<HTMLDivElement>(null)
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const positions = useRef(new Map<string, DOMRect>())
  const focus = useRef<string | undefined>(number > 1 ? slots[0]?.conceptId : undefined)
  const confirm = useRef<HTMLDialogElement>(null)
  const count = game.pairs.length
  const complete = count === 4
  const sealed = game.result !== null
  const finishSeal = useEffectEvent((sleeve: HTMLElement) => {
    if (!game.result || !submit) return
    if (sound.enabled) sound.click(520)
    const bounds = sleeve.getBoundingClientRect()
    const width = sleeve.offsetWidth
    const height = sleeve.offsetHeight
    submit({ puzzle, result: game.result, pairs: game.pairs },
      new DOMRect(bounds.x+(bounds.width-width)/2,bounds.y+(bounds.height-height)/2,width,height))
  })
  const sequence = !!submit

  useLayoutEffect(() => {
    if (!sequence || !scene.current) return
    const sleeve = scene.current.querySelector<HTMLElement>('[data-drawer]')
    if (!sleeve) return
    const prints = Array.from(scene.current.querySelectorAll('button[data-print]'))
    const motion = movePrints(sleeve, prints, sealed)
    if (sealed) {
      let active = true
      void motion.done.then(() => {
        if (active) finishSeal(sleeve)
      })
      return () => { active = false; motion.cancel() }
    }
    return motion.cancel
  }, [sealed, sequence])

  function act(action: Edit) {
    if (action.type === 'submit') { dispatch(action); return }
    const selected = game.selected
    focus.current = action.type === 'activate' ? action.id :
      action.type === 'cancel' ? selected ?? undefined : slots[0]?.conceptId
    if (action.type === 'activate' && sound.enabled) {
      const split = game.pairs.some(pair => pair.includes(action.id))
      if (split || (selected && selected !== action.id)) sound.click(split ? 480 : 890)
    }
    for (const [id, button] of buttons.current) positions.current.set(id, button.getBoundingClientRect())
    dispatch(action)
  }

  // Read the interrupted position before the edit, then animate from there to the
  // new grid cell. Native tab order follows the actual layout, even mid-motion.
  useLayoutEffect(() => {
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    for (const [id, button] of buttons.current) {
      const before = positions.current.get(id)
      if (!before) continue
      button.getAnimations().forEach(animation => animation.cancel())
      if (!animate) continue
      const after = button.getBoundingClientRect()
      const dx = before.left - after.left
      const dy = before.top - after.top
      if (dx || dy) button.animate([
        { transform: `translate(${dx}px,${dy}px)`, zIndex: id === focus.current ? 4 : 2 },
        { transform: 'translate(0,0)', zIndex: id === focus.current ? 4 : 2 },
      ], { duration: Math.abs(dx) + Math.abs(dy) > 50 ? 285 : 165, easing: 'cubic-bezier(.22,.76,.29,1.055)' })
    }
    positions.current.clear()
    if (focus.current) buttons.current.get(focus.current)?.focus({ preventScroll: true })
    focus.current = undefined
  }, [game])

  const instruction = complete ? 'Four pairs together. Tap either photo to split.' :
    game.selected ? 'Choose a partner, or tap again to cancel.' :
    count ? 'Tap a pair to split it, or choose two more.' :
      puzzle.schemaVersion === 1 ? 'Choose two drawings to make a pair.' : 'Choose two photos to make a pair.'

  return <div ref={scene} className={styles.scene} data-sealed={submit ? sealed : undefined} inert={sealed} onKeyDown={event => {
    if (event.key === 'Escape' && game.selected && !confirm.current?.open) act({ type: 'cancel' })
  }}>
    <Sleeve number={number} drawer={!!submit} sealed={sealed} />
    {rack ?? <Matches />}
    <div className={styles.board} role="group" aria-label="Eight cards">
      {slots.map((card, index) => {
        const id = card.conceptId
        const selected = id === game.selected
        const pair = game.pairs.find(p => p.includes(id))
        const partner = pair && slots.find(other => other.conceptId !== id && pair.includes(other.conceptId))
        const label = partner ? `paired with ${partner.label}, activate to split` : selected ? 'selected' : 'available'
        return <button className={styles.card} data-print="" key={id} ref={node => {
          if (node) buttons.current.set(id, node)
          else buttons.current.delete(id)
        }} aria-label={`${card.label}, ${label}`} aria-pressed={selected}
          data-side={pair ? (index % 2 ? 'right' : 'left') : undefined}
          onClick={() => act({ type: 'activate', id })}>
          <span className={styles.print}><Photo card={card} /></span>
        </button>
      })}
    </div>
    <div className={styles.tools}>
      <div className={styles.controls}>
        <button disabled={!game.history.length} onClick={() => act({ type: 'undo' })}><Icon name="undo"/>Undo</button>
        <button disabled={!count && !game.selected} onClick={() => confirm.current?.showModal()}><Icon name="clear"/>Clear</button>
        <span className={styles.progress} aria-label={`${count} of 4 pairs`} role="img">
          {[0,1,2,3].map(n => <i key={n} data-filled={n < count} />)}
        </span>
        <button aria-label="Sound" title={sound.enabled ? 'Mute' : 'Enable sound'} aria-pressed={sound.enabled}
          onClick={sound.toggle}><Icon name={sound.enabled ? 'on' : 'off'} /></button>
        <button className={styles.next} disabled={!complete} onClick={submit ? () => act({ type: 'submit' }) : next}>
          {submit ? 'Submit pairs' : 'Next deal'}<Icon name="next"/>
        </button>
      </div>
      <p role="status">{submit && complete ? 'Submit locks this round. Tap a pair to split it.' : instruction} <span className={styles.sr}>{game.message} {count} of 4 pairs.</span></p>
      {puzzle.schemaVersion === 1 && <small>Practice drawings · synthetic demo</small>}
      {game.error && <p role="alert">{game.error}</p>}
    </div>
    <dialog ref={confirm} aria-label="Clear this deal?">
      <strong>Clear this deal?</strong>
      <p>This also clears your undo history.</p>
      <form method="dialog">
        <button>Keep playing</button>
        <button className={styles.next} onClick={() => act({ type: 'reset' })}>Clear deal</button>
      </form>
    </dialog>
  </div>
}

export function Tabletop() {
  const study = new URLSearchParams(location.search).get('study')
  if (study === 'centerpiece') return <Centerpiece />
  return study === 'strike' ? <StrikeStudy /> : <PairingStudy />
}

function StrikeStudy() {
  const sound = useWoodClick()
  return <main className={styles.table} aria-label="Matchbox strike demo">
    <Strike sound={sound} />
  </main>
}

function PairingStudy() {
  const [index, setIndex] = useState(0)
  const [drawings, setDrawings] = useState(new URLSearchParams(location.search).get('source') === 'fixture')
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null)
  const [error, setError] = useState(false)
  const sound = useWoodClick()
  useEffect(() => {
    let active = true
    loadDeal(index, drawings).then(value => {
      if (active) setPuzzle(value)
    }).catch(() => { if (active) setError(true) })
    return () => { active = false }
  }, [index, drawings])

  return <main className={styles.table} aria-label="Matchbox tabletop pairing demo">
    {error ? <div role="alert">This deal is unavailable.
      <button onClick={() => location.reload()}>Retry</button>
      {!drawings && <button onClick={() => { setError(false); setDrawings(true) }}>Use drawings</button>}
    </div> : puzzle ? <Board puzzle={puzzle} number={index + 1} sound={sound}
      next={() => { setPuzzle(null); setIndex(index + 1) }}/> : <p role="status">Dealing…</p>}
  </main>
}
