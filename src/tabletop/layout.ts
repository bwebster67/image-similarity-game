import { createGame, gameReducer } from '../domain/game'
import type { Card, Puzzle } from '../domain/puzzle'

export function deal(puzzle: Puzzle) {
  if (puzzle.cards.length !== 8) throw new Error('This study requires eight cards.')
  return {
    game: createGame(puzzle),
    slots: puzzle.cards,
    previous: new Array<readonly Card[]>(),
  }
}

export type Table = ReturnType<typeof deal>
export type Edit = { type: 'activate'; id: string } | { type: 'undo' } | { type: 'reset' } | { type: 'cancel' } | { type: 'submit' }

export function edit(table: Table, action: Edit): Table {
  const { game, slots, previous } = table
  if (game.result) return table
  if (action.type === 'submit') return { ...table, game: gameReducer(game, action) }
  if (action.type === 'reset') return deal(game.puzzle)
  if (action.type === 'cancel') return { ...table, game: gameReducer(game, action) }
  if (action.type === 'undo') {
    const last = previous.at(-1)
    return last ? { game: gameReducer(game, action), slots: last, previous: previous.slice(0, -1) } : table
  }

  const id = action.id
  const pair = game.pairs.find(p => p.includes(id))
  const next = gameReducer(game, pair ? { type: 'remove', pair } : { type: 'select', id })
  if (next.pairs === game.pairs) return { ...table, game: next }

  const history = [...previous, slots]
  // Splitting opens the seam in place. Only Undo reverses the last displacement.
  if (pair) return { game: next, slots, previous: history }

  const anchor = slots.findIndex(card => card.conceptId === game.selected)
  const source = slots.findIndex(card => card.conceptId === id)
  // Each consecutive pair of slots is either entirely free or entirely joined.
  const target = anchor % 2 === 0 ? anchor + 1 : anchor - 1
  const displaced = slots[target]
  const moving = slots[source]
  if (!displaced || !moving) throw new Error('Invalid tabletop placement')
  const placed = [...slots]
  placed[target] = moving
  placed[source] = displaced
  return { game: next, slots: placed, previous: history }
}
