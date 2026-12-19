import { useEffect, useReducer, useState } from 'react'
import { Game } from '../components/Game'
import { createGame, gameReducer } from '../domain/game'
import type { GameAction } from '../domain/game'
import type { Puzzle } from '../domain/puzzle'
import type { ProgressRecord, ProgressRepository } from '../data/progressRepository'
import type { PuzzleRepository } from '../data/puzzleRepository'
import type { ExplanationState } from '../domain/explanations'

export function GameSession({ puzzle, title, initial, replay, progress, repository, onLibrary, onReplay, onNext, onSkip, onStorageWarning }: {
  puzzle: Puzzle; title: string; initial: ProgressRecord | null; replay: boolean; progress: ProgressRepository
  repository: PuzzleRepository
  onLibrary: () => void; onReplay: () => void; onNext: (() => void) | null; onSkip: (() => void) | null
  onStorageWarning: (warning: string | null) => void
}) {
  const [state, dispatch] = useReducer(gameReducer, null, () => createGame(puzzle, replay ? [] : initial?.pairs ?? [], !replay && initial?.status === 'completed'))
  const [recorded, setRecorded] = useState<ProgressRecord | null>(replay ? null : initial)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [explanations, setExplanations] = useState<ExplanationState>({ status: repository.loadExplanations ? 'loading' : 'absent' })
  useEffect(() => {
    if (replay || recorded?.status === 'completed') return
    let active = true
    const operation = state.result ? progress.complete(puzzle, state.pairs) : progress.saveDraft(puzzle, state.pairs)
    operation.then((outcome) => {
      if (!active) return
      setRecorded(outcome.value)
      onStorageWarning(outcome.warning)
      setSaveError(null)
    }, (error: unknown) => {
      if (active) setSaveError(error instanceof Error ? error.message : 'Progress could not be saved.')
    })
    return () => { active = false }
  }, [state.pairs, state.result, puzzle, progress, replay, recorded?.status, onStorageWarning])

  // A repository may return a first completion recorded by another tab. Its
  // validated pairs/result take precedence over this tab's later attempt.
  const visible = recorded?.status === 'completed' ? { ...state, pairs: recorded.pairs, result: recorded.firstResult, message: `Saved first result: ${(recorded.firstResult.scoreTenths / 10).toFixed(1)} out of 100.` } : state
  const revealed = Boolean(visible.result)
  useEffect(() => {
    if (!revealed || !repository.loadExplanations) return
    let active = true
    repository.loadExplanations(puzzle).then((value) => {
      if (active) setExplanations(value ? { status: 'ready', value } : { status: 'absent' })
    }).catch(() => { if (active) setExplanations({ status: 'error' }) })
    return () => { active = false }
  }, [revealed, repository, puzzle])
  function act(action: GameAction) { if (!visible.result) dispatch(action) }
  return <>
    {saveError && <p role="alert">{saveError} {state.result ? 'This result has not been recorded.' : ''}</p>}
    <Game state={visible} onAction={act} title={title} replay={replay} onSkip={onSkip} explanations={explanations} />
    {visible.result && <div className="navigation-actions">
      {!replay && state.result && recorded?.status !== 'completed' && !saveError && <p role="status">Recording first result…</p>}
      <button onClick={onLibrary}>Return to library</button>
      <button onClick={onReplay}>Replay in practice mode</button>
      {onNext && <button onClick={onNext}>Next puzzle</button>}
    </div>}
  </>
}
