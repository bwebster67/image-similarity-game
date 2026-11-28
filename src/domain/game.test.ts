import { expect, test } from 'vitest'
import goldenJson from '../../tests/fixtures/golden-v1.json'
import { parsePuzzle } from '../data/puzzleRepository'
import { createGame, gameReducer } from './game'

const puzzle = parsePuzzle(goldenJson)

test('select, deselect, cancel, create and remove preserve matching invariants', () => {
  const initial = createGame(puzzle)
  const selected = gameReducer(initial, { type: 'select', id: 'b' })
  expect(selected.selected).toBe('b')
  expect(gameReducer(selected, { type: 'select', id: 'b' }).selected).toBeNull()
  expect(gameReducer(selected, { type: 'cancel' }).selected).toBeNull()
  const paired = gameReducer(selected, { type: 'select', id: 'a' })
  expect(paired.pairs).toEqual([['a', 'b']])
  expect(paired.selected).toBeNull()
  expect(gameReducer(paired, { type: 'select', id: 'a' })).toBe(paired)
  const withSelection = gameReducer(paired, { type: 'select', id: 'c' })
  const removed = gameReducer(withSelection, { type: 'remove', pair: ['b', 'a'] })
  expect(removed.pairs).toEqual([])
  expect(removed.selected).toBeNull()
  expect(initial.pairs).toEqual([])
  expect(paired.pairs).toEqual([['a', 'b']])
})

test('reset clears draft progress and pending selection', () => {
  let state = createGame(puzzle)
  for (const id of ['a', 'b', 'c']) state = gameReducer(state, { type: 'select', id })
  state = gameReducer(state, { type: 'reset' })
  expect(state.pairs).toEqual([])
  expect(state.selected).toBeNull()
  expect(state.result).toBeNull()
})

test('incomplete submission, unknown selections and invalid removal are rejected', () => {
  const initial = createGame(puzzle)
  expect(gameReducer(initial, { type: 'submit' }).error).toContain('Pair every')
  expect(gameReducer(initial, { type: 'submit' }).result).toBeNull()
  expect(gameReducer(initial, { type: 'select', id: 'unknown' }).pairs).toEqual([])
  expect(gameReducer(initial, { type: 'remove', pair: ['a', 'b'] }).error).toContain('does not exist')
})

test('valid submission calculates the score once and locks every editing action', () => {
  let state = createGame(puzzle)
  for (const id of ['a', 'c', 'b', 'd']) state = gameReducer(state, { type: 'select', id })
  state = gameReducer(state, { type: 'submit' })
  expect(state.result).toEqual({ total: 165, scoreTenths: 1000, perfect: true })
  expect(gameReducer(state, { type: 'submit' })).toBe(state)
  expect(gameReducer(state, { type: 'reset' })).toBe(state)
  expect(gameReducer(state, { type: 'select', id: 'a' })).toBe(state)
  expect(gameReducer(state, { type: 'remove', pair: ['a', 'c'] })).toBe(state)
  expect(gameReducer(state, { type: 'undo' })).toBe(state)
})

test('undo restores creation/removal in order, ignoring selection and clearing it', () => {
  let state = createGame(puzzle)
  expect(gameReducer(state, { type: 'undo' })).toBe(state)
  for (const id of ['a', 'b', 'c', 'd']) state = gameReducer(state, { type: 'select', id })
  const both = state.pairs
  state = gameReducer(state, { type: 'remove', pair: ['a', 'b'] })
  state = gameReducer(state, { type: 'select', id: 'a' })
  state = gameReducer(state, { type: 'undo' })
  expect(state.pairs).toEqual(both)
  expect(state.selected).toBeNull()
  state = gameReducer(state, { type: 'undo' })
  expect(state.pairs).toEqual([['a', 'b']])
  state = gameReducer(state, { type: 'reset' })
  expect(state.history).toEqual([])
  expect(gameReducer(state, { type: 'undo' }).pairs).toEqual([])
})

test('hydration recomputes completed score and keeps history and selection transient', () => {
  const state = createGame(puzzle, puzzle.solution.pairs, true)
  expect(state.result?.scoreTenths).toBe(1000)
  expect(state.history).toEqual([])
  expect(state.selected).toBeNull()
  expect(() => createGame(puzzle, [['a', 'a']])).toThrow()
})
