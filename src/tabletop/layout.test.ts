import { test, expect } from 'vitest'
import data from '../../public/demo/standard-v2.json'
import { parsePuzzle } from '../data/puzzleRepository'
import { deal, edit } from './layout'
import type { Table } from './layout'

const initial = deal(parsePuzzle(data))

test('submission locks the exact matching even during the closing animation', () => {
  expect(edit(initial, { type: 'submit' }).game.result).toBeNull()
  let draft = initial
  for (const index of [0,7, 3,6, 5,7, 6,7]) draft = tap(draft, index)
  const sealed = edit(draft, { type: 'submit' })
  expect(sealed.game.result).toBeTruthy()
  expect(tap(sealed, 0)).toBe(sealed)
  for (const type of ['undo', 'reset', 'submit'] as const) expect(edit(sealed, { type })).toBe(sealed)
})

function tap(table: Table, index: number) {
  const card = table.slots[index]
  if (!card) throw new Error('Missing test card')
  return edit(table, { type: 'activate', id: card.conceptId })
}

test('every ordered first pair only displaces the anchor’s neighbour and undo restores the deal', () => {
  for (let a = 0; a < 8; a++) {
    for (let b = 0; b < 8; b++) {
      const result = tap(tap(initial, a), b)
      if (a === b) {
        expect(result.game.selected).toBeNull()
        expect(result.previous).toHaveLength(0)
        continue
      }
      const neighbour = a ^ 1
      expect(result.slots[neighbour]).toBe(initial.slots[b])
      expect(result.slots[b]).toBe(initial.slots[neighbour])
      expect(result.slots[a]).toBe(initial.slots[a])
      expect(new Set(result.slots).size).toBe(8)
      expect(edit(result, { type: 'undo' }).slots).toEqual(initial.slots)
    }
  }
})

test('split in place, re-pair and undo preserve unrelated joins and the original puzzle', () => {
  let table = initial
  for (const i of [0,7, 3,6, 5,7, 6,7]) table = tap(table, i)
  expect(table.game.pairs).toHaveLength(4)
  const split = tap(table, 3)
  expect(split.slots).toBe(table.slots)
  expect(split.game.pairs).toHaveLength(3)
  const rearranged = tap(tap(tap(split, 4), 4), 2)
  expect(rearranged.slots.slice(0,2)).toEqual(table.slots.slice(0,2))
  expect(rearranged.slots.slice(6)).toEqual(table.slots.slice(6))
  const restored = edit(edit(edit(rearranged, { type: 'undo' }), { type: 'undo' }), { type: 'undo' })
  expect(restored.slots).toEqual(table.slots)
  expect(restored.game.pairs).toEqual(table.game.pairs)
  expect(edit(restored, { type: 'reset' })).toEqual(initial)
})
