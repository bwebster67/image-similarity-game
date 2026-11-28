import { matchingTotal, validateMatching, validatePuzzleSemantics } from './puzzle'
import type { Pair, Puzzle } from './puzzle'

export interface Score {
  readonly total: number
  readonly scoreTenths: number
  readonly perfect: boolean
}

export function scoreMatching(puzzle: Puzzle, pairs: readonly Pair[]): Score {
  validatePuzzleSemantics(puzzle)
  validateMatching(puzzle, pairs, true)
  const total = matchingTotal(puzzle, pairs)
  const optimum = puzzle.solution.optimalTotal
  if (total > optimum) throw new Error('Corrupt puzzle: player total exceeds the verified optimum.')
  const factor = puzzle.cards.length - 1
  const numerator = factor * total - puzzle.edgeTotal
  const denominator = factor * optimum - puzzle.edgeTotal
  const scaled = 1000 * Math.max(0, numerator)
  if (!Number.isSafeInteger(total) || !Number.isSafeInteger(numerator) || !Number.isSafeInteger(scaled) || !Number.isSafeInteger(denominator)) throw new Error('Unsafe score arithmetic.')
  // Integer division floors exactly, including near an integer boundary.
  const scoreTenths = Number(BigInt(scaled) / BigInt(denominator))
  return { total, scoreTenths, perfect: total === optimum }
}
