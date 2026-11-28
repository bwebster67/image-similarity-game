export type Pair = readonly [string, string]

export interface Card {
  readonly conceptId: string
  readonly label: string
  readonly imagePath: string
}

export interface Edge {
  readonly pair: Pair
  readonly weight: number
}

interface PuzzleContent {
  readonly puzzleId: string
  readonly revision: number
  readonly datasetVersion: string
  readonly scoringVersion: 'chance-adjusted-v1'
  readonly kind: 'practice' | 'tutorial'
  readonly cards: readonly Card[]
  readonly edges: readonly Edge[]
  readonly edgeTotal: number
  readonly solution: { readonly pairs: readonly Pair[]; readonly optimalTotal: number }
}

export interface FixturePuzzle extends PuzzleContent {
  readonly schemaVersion: 1
  readonly metricVersion: 'fixture-v1'
  readonly generatorVersion: 'hand-authored-v1'
  readonly weightScale: 1
  readonly provenance: { readonly kind: 'synthetic'; readonly rights: 'project-authored-fixture'; readonly description: string }
}

export interface PreparedPuzzle extends PuzzleContent {
  readonly schemaVersion: 2
  readonly metricVersion: `dot-${string}`
  readonly generatorVersion: 'candidate-v1'
  readonly weightScale: 1000
  readonly kind: 'practice'
  readonly provenance: {
    readonly kind: 'embedding'
    readonly rights: 'owner-authorized-local' | 'approved-public'
    readonly description: string
    readonly sourceCatalogSha256: string
    readonly candidateId: string
  }
}

export type Puzzle = FixturePuzzle | PreparedPuzzle

export function canonicalPair(a: string, b: string): Pair {
  if (a === b) throw new Error('An object cannot pair with itself.')
  return a < b ? [a, b] : [b, a]
}

export function pairKey(pair: Pair): string {
  return JSON.stringify(canonicalPair(...pair))
}

export function validateMatching(puzzle: Puzzle, pairs: readonly Pair[], complete: boolean): void {
  const known = new Set(puzzle.cards.map((card) => card.conceptId))
  const used = new Set<string>()
  for (const pair of pairs) {
    canonicalPair(...pair)
    for (const id of pair) {
      if (!known.has(id)) throw new Error('Pair contains an unknown object.')
      if (used.has(id)) throw new Error('An object occurs in more than one pair.')
      used.add(id)
    }
  }
  if (complete && used.size !== known.size) throw new Error('Pair every object before submitting.')
}

export function matchingTotal(puzzle: Puzzle, pairs: readonly Pair[]): number {
  return pairs.reduce((total, pair) => {
    const edge = puzzle.edges.find((candidate) => pairKey(candidate.pair) === pairKey(pair))
    if (!edge) throw new Error('A pair weight is missing.')
    return total + edge.weight
  }, 0)
}

export function validatePuzzleSemantics(puzzle: Puzzle): void {
  const count = puzzle.cards.length
  if (count < 4 || count > 16 || count % 2 !== 0) throw new Error('Board size must be even, from 4 to 16.')
  const ids = new Set(puzzle.cards.map((card) => card.conceptId))
  if (ids.size !== count) throw new Error('Duplicate concept IDs.')
  if (puzzle.edges.length !== count * (count - 1) / 2) throw new Error('Puzzle must contain every unordered edge.')
  let previous = ''
  for (const edge of puzzle.edges) {
    const [a, b] = edge.pair
    if (!ids.has(a) || !ids.has(b) || a >= b) throw new Error('Edges require known, distinct, canonical endpoints.')
    const key = pairKey(edge.pair)
    if (key <= previous) throw new Error('Edges must be unique and sorted by endpoints.')
    previous = key
    if (!Number.isSafeInteger(edge.weight) || (puzzle.schemaVersion === 1 && edge.weight < 0) || Math.abs(edge.weight) > 1_000_000_000) {
      throw new Error('Unsafe edge weight.')
    }
  }
  const total = puzzle.edges.reduce((sum, edge) => sum + edge.weight, 0)
  if (!Number.isSafeInteger(total) || total !== puzzle.edgeTotal) throw new Error('Incorrect edge total.')
  validateMatching(puzzle, puzzle.solution.pairs, true)
  for (const pair of puzzle.solution.pairs) {
    if (pair[0] >= pair[1]) throw new Error('Solution endpoints must be canonical.')
  }
  const optimum = puzzle.solution.optimalTotal
  if (!Number.isSafeInteger(optimum) || optimum !== matchingTotal(puzzle, puzzle.solution.pairs)) {
    throw new Error('Incorrect solution total.')
  }
  if (!Number.isSafeInteger(1000 * ((count - 1) * Math.abs(optimum) + Math.abs(total)))) throw new Error('Unsafe scoring bounds.')
  if ((count - 1) * optimum <= total) throw new Error('Degenerate puzzle has no score range.')
}
