import { readFileSync } from 'node:fs'
import { render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { parsePuzzle } from '../data/puzzleRepository'
import { parseExplanations } from '../data/explanationRepository'
import { scoreMatching } from '../domain/score'
import { Results } from './Results'

function golden() {
  const value: unknown = JSON.parse(readFileSync('tests/fixtures/dimension-explanations-v1.json', 'utf8'))
  if (!value || typeof value !== 'object' || !('puzzle' in value) || !('explanations' in value)) throw new Error('Invalid golden')
  const puzzle = parsePuzzle(value.puzzle)
  return { puzzle, explanations: parseExplanations(value.explanations, puzzle) }
}

it('shows labeled proportional bars only for optimal pairs, without visible values', () => {
  const { puzzle, explanations } = golden()
  render(<Results puzzle={puzzle} pairs={puzzle.solution.pairs} result={scoreMatching(puzzle, puzzle.solution.pairs)} titleRef={null} explanations={{ status: 'ready', value: explanations }} />)
  const best = screen.getByRole('region', { name: 'One best arrangement' })
  const lists = within(best).getAllByRole('list', { name: 'Top dimension contributions' })
  const first = lists[0]
  if (!first) throw new Error('Missing bars')
  expect(within(first).getAllByRole('listitem').map((item) => item.firstChild?.textContent)).toEqual(['round', 'soft', 'wood'])
  const widths = [...first.querySelectorAll('[aria-hidden="true"] > span')].map((bar) => Number.parseFloat(bar.getAttribute('style')?.replace('width: ', '') ?? ''))
  expect(widths[0]).toBe(100)
  expect(widths[1]).toBeCloseTo(400 / 9, 3)
  expect(widths[2]).toBeCloseTo(200 / 9, 3)
  expect(within(first).getByText(/two negative model values/)).toBeVisible()
  expect(within(first).getByText(/about half as strong/)).toBeInTheDocument()
  expect(first.textContent).not.toMatch(/9|4|2|%/)
  expect(within(screen.getByRole('region', { name: 'Your submitted pairs' })).queryByRole('list', { name: 'Top dimension contributions' })).toBeNull()
})

it('handles no positive products and explanation failure without removing the score', () => {
  const { puzzle, explanations } = golden()
  const empty = { ...explanations, pairs: explanations.pairs.map((entry) => ({ ...entry, dimensions: [] })) }
  const props = { puzzle, pairs: puzzle.solution.pairs, result: scoreMatching(puzzle, puzzle.solution.pairs), titleRef: null }
  const { rerender } = render(<Results {...props} explanations={{ status: 'ready', value: empty }} />)
  expect(screen.getAllByText('No positive dimension contributions.')).toHaveLength(2)
  rerender(<Results {...props} explanations={{ status: 'error' }} />)
  expect(screen.getByRole('status')).toHaveTextContent('Pair explanations are unavailable')
  expect(screen.getByText('Perfect total')).toBeVisible()
  rerender(<Results {...props} />)
  expect(screen.queryByText(/Top contributions/)).toBeNull()
})
