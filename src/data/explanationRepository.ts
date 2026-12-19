import Ajv2020 from 'ajv/dist/2020.js'
import schema from '../../pipeline/matchbox_data/schemas/pair-explanations-v1.schema.json'
import type { PairExplanations } from '../domain/explanations'
import { pairKey } from '../domain/puzzle'
import type { Puzzle } from '../domain/puzzle'

const validate = new Ajv2020({ allErrors: true }).compile<PairExplanations>(schema)

export function parseExplanations(value: unknown, puzzle: Puzzle): PairExplanations {
  if (!validate(value) || puzzle.schemaVersion !== 2 || value.puzzleId !== puzzle.puzzleId || value.revision !== puzzle.revision ||
      value.metricVersion !== puzzle.metricVersion || value.sourceCatalogSha256 !== puzzle.provenance.sourceCatalogSha256 ||
      value.pairs.length !== puzzle.solution.pairs.length) throw new Error('Malformed or mismatched pair explanations.')
  for (const [index, entry] of value.pairs.entries()) {
    const pair = puzzle.solution.pairs[index]
    if (!pair || entry.pair[0] >= entry.pair[1] || pairKey(entry.pair) !== pairKey(pair)) throw new Error('Explanation optimal-pair coverage mismatch.')
    const ids = new Set<number>()
    for (const [position, dimension] of entry.dimensions.entries()) {
      const previous = entry.dimensions[position - 1]
      if (ids.has(dimension.dimensionId) || !dimension.label.trim() || !Number.isFinite(dimension.contribution) ||
          previous && (dimension.contribution > previous.contribution || dimension.contribution === previous.contribution && dimension.dimensionId < previous.dimensionId)) throw new Error('Invalid explanation dimensions/order.')
      ids.add(dimension.dimensionId)
    }
  }
  return value
}

export async function verifyExplanationHash(bytes: ArrayBuffer, expected: string): Promise<void> {
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
  if (hash !== expected) throw new Error('Explanation checksum mismatch.')
}
