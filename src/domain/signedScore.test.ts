import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import vectors from '../../tests/fixtures/signed-score-vectors-v2.json'
import fixture from '../../tests/fixtures/golden-v1.json'
import { TestStorage } from '../../tests/helpers/TestStorage'
import { parsePuzzle } from '../data/puzzleRepository'
import { createProgressRepository, parseProgress, progressKey } from '../data/progressRepository'
import { scoreMatching } from './score'
import type { Pair } from './puzzle'

function pairList(values: readonly (readonly string[])[]): Pair[] {
  return values.map((pair) => {
    const [a, b] = pair
    if (a === undefined || b === undefined || pair.length !== 2) throw new Error('Invalid golden pair')
    return [a, b]
  })
}
function* matchings(ids: readonly string[]): Generator<readonly Pair[]> {
  const [first, ...rest] = ids
  if (first === undefined) { yield []; return }
  for (const [index, partner] of rest.entries()) {
    for (const tail of matchings(rest.filter((_, i) => i !== index))) yield [[first, partner], ...tail]
  }
}
function sortedKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortedKeys)
  if (typeof value === 'object' && value !== null) return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, item]) => [key, sortedKeys(item)]))
  return value
}

describe('Python/TS signed golden scores', () => {
  it.each(vectors)('$name agrees for samples and every enumerated matching', (example) => {
    const puzzle = parsePuzzle(example.puzzle)
    for (const vector of example.vectors) {
      const pairs = pairList(vector.pairs)
      const expected = { total: vector.total, scoreTenths: vector.scoreTenths, perfect: vector.perfect }
      expect(scoreMatching(puzzle, pairs)).toEqual(expected)
      expect(scoreMatching(puzzle, [...pairs].reverse().map(([a, b]) => [b, a]))).toEqual(expected)
    }
    const all = [...matchings(puzzle.cards.map((card) => card.conceptId).sort())].map((pairs) => scoreMatching(puzzle, pairs))
    expect(all.length).toBe(example.allMatchingCount)
    expect(createHash('sha256').update(JSON.stringify(sortedKeys(all), null, 2) + '\n').digest('hex')).toBe(example.allScoresSha256)
  })

  it('keeps signed progress separate by schema and model and preserves first results', async () => {
    const example = vectors.find((vector) => vector.name === 'negative-optimum')
    if (!example) throw new Error('Missing signed vector')
    const puzzle = parsePuzzle(example.puzzle)
    const replacement = parsePuzzle({ ...example.puzzle, metricVersion: 'dot-' + '2'.repeat(64) })
    const old = parsePuzzle(fixture)
    const storage = new TestStorage()
    const repo = createProgressRepository(() => storage, () => '2026-11-27T12:00:00.000Z')
    const saved = await repo.complete(puzzle, puzzle.solution.pairs)
    expect(saved.value.schemaVersion).toBe(2)
    expect(saved.value.firstResult?.total).toBeLessThan(0)
    expect((await repo.complete(puzzle, pairList(example.vectors[0]?.pairs ?? []))).value).toEqual(saved.value)
    expect((await repo.saveDraft(puzzle, [])).value).toEqual(saved.value)
    expect((await createProgressRepository(() => storage).load(puzzle)).value).toEqual({ status: 'ready', record: saved.value })
    expect((await repo.load(replacement)).value.status).toBe('missing')
    expect(progressKey(puzzle)).not.toBe(progressKey(replacement))
    expect(progressKey(old)).toBe('matchbox.progress.v1:practice:golden-four:1')
    expect(() => parseProgress(saved.value, replacement)).toThrow('different')
    expect(() => parseProgress({ ...saved.value, schemaVersion: 1 }, puzzle)).toThrow()
    await repo.complete(old, old.solution.pairs)
    expect((await repo.load(puzzle)).value).toEqual({ status: 'ready', record: saved.value })
  })

  it('preserves the v1 negative-weight rejection and rejects unsafe/corrupt v2 values', () => {
    const example = vectors[0]
    if (!example) throw new Error('Missing vector')
    expect(() => parsePuzzle({ ...fixture, edges: fixture.edges.map((edge) => ({ ...edge, weight: -edge.weight })) })).toThrow()
    expect(() => parsePuzzle({ ...example.puzzle, edgeTotal: Number.MAX_SAFE_INTEGER + 1 })).toThrow()
    expect(() => parsePuzzle({ ...example.puzzle, edges: example.puzzle.edges.map((edge) => ({ ...edge, weight: -1_000_000_001 })) })).toThrow()
    expect(() => scoreMatching(parsePuzzle(example.puzzle), [['a','a'],['b','c']])).toThrow()
  })
})
