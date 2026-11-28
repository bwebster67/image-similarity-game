import type { Puzzle } from './puzzle'

/** Display conversion only; scores and equality always use the original integers. */
export function formatWeight(puzzle: Puzzle, total: number): string {
  return puzzle.weightScale === 1 ? String(total) : (total / puzzle.weightScale).toFixed(3)
}
