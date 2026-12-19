import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { GameAction, GameState } from '../domain/game'
import { pairKey } from '../domain/puzzle'
import type { Card, Pair, Puzzle } from '../domain/puzzle'
import type { ExplanationState } from '../domain/explanations'
import { Results } from './Results'
import { ObjectImage } from './ObjectImage'
import styles from './Game.module.css'

function cardById(puzzle: Puzzle, id: string): Card {
  const card = puzzle.cards.find((candidate) => candidate.conceptId === id)
  if (!card) throw new Error('Unknown card in validated game state.')
  return card
}

const pairColors = ['#dce7f6', '#f6e8bc', '#e9dff5', '#d3ede8', '#f5dded', '#dfe1e5', '#f6dfd9', '#e1ead1',] as const
function pairStyle(index: number): CSSProperties & { '--pair-color': string } {
  return { '--pair-color': pairColors[index] ?? '#ffffff' }
}

export function Game({ state, onAction: dispatch, title, replay, onSkip, explanations = { status: 'absent' } }: {
  state: GameState; onAction: (action: GameAction) => void; title: string; replay: boolean; onSkip: (() => void) | null
  explanations?: ExplanationState
}) {
  const puzzle = state.puzzle
  const [missingImages, setMissingImages] = useState(false)
  const sessionTitle = useRef<HTMLHeadingElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const cards = useRef(new Map<string, HTMLButtonElement>())
  const removals = useRef(new Map<string, HTMLButtonElement>())
  const resultsTitle = useRef<HTMLHeadingElement>(null)
  const confirmButton = useRef<HTMLButtonElement>(null)
  const resetButton = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (state.result) resultsTitle.current?.focus(); else sessionTitle.current?.focus() }, [state.result])
  useEffect(() => { if (confirmReset) confirmButton.current?.focus() }, [confirmReset])

  function activate(card: Card) {
    const pair = state.pairs.find((candidate) => candidate.includes(card.conceptId))
    if (pair) removals.current.get(pairKey(pair))?.focus()
    else dispatch({ type: 'select', id: card.conceptId })
  }

  function remove(pair: Pair) {
    dispatch({ type: 'remove', pair })
    cards.current.get(pair[0])?.focus()
  }

  return (
    <div onKeyDown={(event) => {
      if (event.key === 'Escape' && state.selected !== null) {
        cards.current.get(state.selected)?.focus()
        dispatch({ type: 'cancel' })
      }
    }}>
      <h2 ref={sessionTitle} tabIndex={-1}>{title}</h2>
      {replay && <p className={styles.practice}><strong>Unranked practice replay.</strong> Your first result is preserved. Replay progress is discarded when you leave or refresh.</p>}
      {onSkip && !state.result && <button onClick={onSkip}>Skip tutorial</button>}
      <section className={styles.rules} aria-labelledby="rules-title">
        <h3 id="rules-title">How to play</h3>
        <p>Choose two objects to make a pair. Use every object once: {puzzle.cards.length / 2} pairs in total. Aim for the highest combined similarity.</p>
        <details><summary>Pairing and submission rules</summary>
          <p>Select the same object again or press Escape to cancel. Activate a paired object to find its Remove button. Undo reverses a pairing edit, not a selection. Rearrange freely; weights stay hidden until submission.</p>
          <p>Submit final pairs locks this attempt. {puzzle.schemaVersion === 2 ? 'Scores use the supplied similarity model. Other associations can also be reasonable.' : 'Numbers are synthetic and do not measure human perception.'}</p>
        </details>
      </section>
      {puzzle.kind === 'tutorial' && <section className={styles.lesson} aria-labelledby="lesson-title">
        <h3 id="lesson-title">Think about the whole arrangement</h3>
        <p>Illustrative four-token example: A + B = 95 and C + D = 25, for a total of 120. Choosing A + C = 85 and B + D = 80 gives 165. The strongest single pair can leave a weaker partner elsewhere.</p>
        <p>This is a worked synthetic example, not feedback on your draft. Try the eight-card tutorial below. Tutorial completion is separate from practice progress.</p>
      </section>}
      <p role="status" aria-label="Game status" className={styles.status}>{state.message}{missingImages ? ' Some images are unavailable. Continue using object names; these assets need content repair.' : ''}</p>
      {state.error && <p role="alert">{state.error}</p>}
      {state.result ? <Results puzzle={puzzle} pairs={state.pairs} result={state.result} titleRef={resultsTitle} replay={replay} explanations={explanations} /> : <>
        <section aria-labelledby="board-title">
          <div className={styles.sectionHeader}>
            <h2 id="board-title">Make your pairs</h2>
            <p>{state.pairs.length} of {puzzle.cards.length / 2} pairs</p>
          </div>
          <div className={styles.board}>
            {puzzle.cards.map((card) => {
              const pairIndex = state.pairs.findIndex((pair) => pair.includes(card.conceptId))
              const pair = state.pairs[pairIndex]
              const partnerId = pair?.find((id) => id !== card.conceptId)
              const selected = state.selected === card.conceptId
              const description = partnerId ? `paired with ${cardById(puzzle, partnerId).label}, pair ${pairIndex + 1}. Show pair` : selected ? 'selected. Choose a partner' : 'available'
              return <button key={card.conceptId} className={styles.card} aria-label={`${card.label}, ${description}`} aria-pressed={selected}
                style={pairStyle(pairIndex)} data-paired={Boolean(pair)} ref={(element) => { if (element) cards.current.set(card.conceptId, element); else cards.current.delete(card.conceptId) }}
                onClick={() => activate(card)}>
                <ObjectImage card={card} onMissing={() => setMissingImages(true)} />
                <strong>{card.label}</strong>
                <span className={styles.marker}>{pair ? `Pair ${pairIndex + 1}` : selected ? 'Selected' : 'Available'}</span>
              </button>
            })}
          </div>
        </section>
        <section className={styles.tray} aria-labelledby="pairs-title">
          <h2 id="pairs-title">Your pairs</h2>
          {state.pairs.length === 0 ? <p>No pairs yet. Select two objects above.</p> : <ol className={styles.pairs}>
            {state.pairs.map((pair, index) => {
              const first = cardById(puzzle, pair[0])
              const second = cardById(puzzle, pair[1])
              return <li key={pairKey(pair)} style={pairStyle(index)}>
                <div className={styles.pairContents}>
                  <ObjectImage card={first} onMissing={() => setMissingImages(true)} />
                  <ObjectImage card={second} onMissing={() => setMissingImages(true)} />
                  <span>Pair {index + 1}: {first.label} + {second.label}</span>
                </div>
                <button ref={(element) => { if (element) removals.current.set(pairKey(pair), element); else removals.current.delete(pairKey(pair)) }}
                  aria-label={`Remove ${first.label} and ${second.label}`} onClick={() => remove(pair)}>Remove</button>
              </li>
            })}
          </ol>}
          <div className={styles.actions}>
            <button disabled={state.history.length === 0} onClick={() => {
              const previous = state.history[state.history.length - 1]
              const changed = previous?.find((pair) => !state.pairs.some((candidate) => pairKey(pair) === pairKey(candidate))) ?? state.pairs.find((pair) => !previous?.some((candidate) => pairKey(pair) === pairKey(candidate)))
              dispatch({ type: 'undo' })
              if (changed) cards.current.get(changed[0])?.focus()
            }}>Undo last edit</button>
            <button ref={resetButton} disabled={state.pairs.length === 0 && state.selected === null} onClick={() => setConfirmReset(true)}>Clear all pairs</button>
            <button className={styles.submit} disabled={state.pairs.length !== puzzle.cards.length / 2} onClick={() => dispatch({ type: 'submit' })}>Submit final pairs</button>
          </div>
          {confirmReset && <section className={styles.confirm} aria-labelledby="clear-title">
            <h3 id="clear-title">Clear this draft?</h3>
            <p>All pairs and your current selection will be removed.</p>
            <div className={styles.actions}>
              <button ref={confirmButton} onClick={() => { setConfirmReset(false); resetButton.current?.focus() }}>Keep my pairs</button>
              <button onClick={() => { dispatch({ type: 'reset' }); setConfirmReset(false); const first = puzzle.cards[0]; if (first) cards.current.get(first.conceptId)?.focus() }}>Confirm clear</button>
            </div>
          </section>}
        </section>
      </>}
    </div>
  )
}
