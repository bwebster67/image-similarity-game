import { canonicalPair, pairKey, validateMatching, validatePuzzleSemantics } from './puzzle'
import type { Pair, Puzzle } from './puzzle'
import { scoreMatching } from './score'
import type { Score } from './score'

export interface GameState {
  readonly puzzle: Puzzle
  readonly pairs: readonly Pair[]
  readonly selected: string | null
  readonly result: Score | null
  readonly message: string
  readonly error: string | null
  readonly history: readonly (readonly Pair[])[]
}

export type GameAction =
  | { readonly type: 'select'; readonly id: string }
  | { readonly type: 'cancel' }
  | { readonly type: 'remove'; readonly pair: Pair }
  | { readonly type: 'reset' }
  | { readonly type: 'submit' }
  | { readonly type: 'undo' }

export function createGame(puzzle: Puzzle, pairs: readonly Pair[] = [], completed = false): GameState {
  validatePuzzleSemantics(puzzle)
  validateMatching(puzzle, pairs, completed)
  const result = completed ? scoreMatching(puzzle, pairs) : null
  return { puzzle, pairs, selected: null, result, history: [], message: result ? `Saved first result: ${(result.scoreTenths / 10).toFixed(1)} out of 100.` : 'Choose two objects to make a pair.', error: null }
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  if (state.result) return state
  try {
    validateMatching(state.puzzle, state.pairs, false)
    switch (action.type) {
      case 'select': {
        const card = state.puzzle.cards.find((candidate) => candidate.conceptId === action.id)
        if (!card) throw new Error('That object is not on this board.')
        if (state.pairs.some((pair) => pair.includes(action.id))) return state
        if (state.selected === action.id) return { ...state, selected: null, message: 'Selection cancelled.', error: null }
        if (state.selected === null) return { ...state, selected: action.id, message: `${card.label} selected. Choose a partner.`, error: null }
        const pairs = [...state.pairs, canonicalPair(state.selected, action.id)]
        validateMatching(state.puzzle, pairs, false)
        return { ...state, pairs, history: [...state.history, state.pairs], selected: null, message: `Pair ${pairs.length} created.`, error: null }
      }
      case 'cancel':
        return { ...state, selected: null, message: 'Selection cancelled.', error: null }
      case 'remove': {
        const key = pairKey(action.pair)
        if (!state.pairs.some((pair) => pairKey(pair) === key)) throw new Error('That pair does not exist.')
        return { ...state, pairs: state.pairs.filter((pair) => pairKey(pair) !== key), history: [...state.history, state.pairs], selected: null, message: 'Pair removed. Both objects are available.', error: null }
      }
      case 'undo': {
        const pairs = state.history[state.history.length - 1]
        if (!pairs) return state
        return { ...state, pairs, selected: null, history: state.history.slice(0, -1), message: 'Last pairing edit undone.', error: null }
      }
      case 'reset':
        return { ...createGame(state.puzzle), message: 'All pairs cleared.' }
      case 'submit': {
        const result = scoreMatching(state.puzzle, state.pairs)
        return { ...state, result, selected: null, message: `Submitted. Score ${(result.scoreTenths / 10).toFixed(1)} out of 100.${result.perfect ? ' Perfect total.' : ''}`, error: null }
      }
    }
  } catch (error) {
    return { ...state, error: error instanceof Error ? error.message : 'Invalid game transition.' }
  }
}
