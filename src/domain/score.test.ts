import { describe, expect, test } from 'vitest'
import goldenJson from '../../tests/fixtures/golden-v1.json'
import tiedJson from '../../tests/fixtures/tied-v1.json'
import vectors from '../../tests/fixtures/score-vectors.json'
import { parsePuzzle } from '../data/puzzleRepository'
import { canonicalPair, validateMatching } from './puzzle'
import type { Pair } from './puzzle'
import { scoreMatching } from './score'

const golden = parsePuzzle(goldenJson)
const tied = parsePuzzle(tiedJson)

function pairsFromVector(pairs: readonly (readonly string[])[]): Pair[] {
  return pairs.map((pair) => {
    const [a, b] = pair
    if (pair.length !== 2 || a === undefined || b === undefined) throw new Error('Malformed test vector')
    return [a, b]
  })
}

describe('exact scoring', () => {
  test.each(vectors)('shared $fixture vector with total $total', (vector) => {
    const puzzle = vector.fixture === 'tied-v1.json' ? tied : golden
    const pairs = pairsFromVector(vector.pairs)
    const expected = { total: vector.total, scoreTenths: vector.scoreTenths, perfect: vector.perfect }
    expect(scoreMatching(puzzle, pairs)).toEqual(expected)
    expect(scoreMatching(puzzle, [...pairs].reverse().map(([a, b]) => [b, a]))).toEqual(expected)
  })

  test('canonicalizes without mutating endpoint order or inputs', () => {
    expect(canonicalPair('b', 'a')).toEqual(['a', 'b'])
    expect(() => canonicalPair('a', 'a')).toThrow('itself')
  })

  test.each<readonly Pair[]>([
    [], [['a', 'b']], [['a', 'a'], ['c', 'd']], [['a', 'b'], ['a', 'd']],
    [['a', 'b'], ['c', 'unknown']], [['a', 'b'], ['a', 'b']],
  ])('rejects invalid or incomplete submission %j', (...pairs) => {
    expect(() => scoreMatching(golden, pairs)).toThrow()
  })

  test('drafts may be incomplete but never duplicate, unknown or self paired', () => {
    expect(() => validateMatching(golden, [['b', 'a']], false)).not.toThrow()
    expect(() => validateMatching(golden, [['b', 'a'], ['c', 'b']], false)).toThrow()
  })

  test('rejects an optimum below a valid player total instead of clamping', () => {
    const corrupt = { ...golden, solution: { pairs: [['a', 'b'], ['c', 'd']] satisfies Pair[], optimalTotal: 120 } }
    expect(() => scoreMatching(corrupt, golden.solution.pairs)).toThrow('exceeds')
  })

  test('non-optimal near-perfect total floors to 99.9 and safe boundary weights remain exact', () => {
    const close = parsePuzzle({ ...goldenJson,
      edges: goldenJson.edges.map((edge, index) => ({ ...edge, weight: [1_000_000_000, 999_999_999, 0, 0, 999_999_999, 1_000_000_000][index] })),
      edgeTotal: 3_999_999_998,
      solution: { pairs: [['a', 'b'], ['c', 'd']], optimalTotal: 2_000_000_000 },
    })
    expect(scoreMatching(close, [['a', 'c'], ['b', 'd']])).toEqual({ total: 1_999_999_998, scoreTenths: 999, perfect: false })
    expect(scoreMatching(close, close.solution.pairs).scoreTenths).toBe(1000)
  })
})
