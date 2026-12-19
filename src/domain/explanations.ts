import type { Pair } from './puzzle'

export interface DimensionContribution {
  readonly dimensionId: number
  readonly label: string
  readonly contribution: number
  readonly bothNegative: boolean
}

export interface PairExplanations {
  readonly schemaVersion: 1
  readonly algorithmVersion: 'positive-dot-top3-v1'
  readonly puzzleId: string
  readonly revision: 1
  readonly metricVersion: string
  readonly sourceCatalogSha256: string
  readonly pairs: readonly { readonly pair: Pair; readonly dimensions: readonly DimensionContribution[] }[]
}

export type ExplanationState =
  | { readonly status: 'absent' | 'loading' | 'error' }
  | { readonly status: 'ready'; readonly value: PairExplanations }

/** Verbal equivalents accompany decorative bars without displaying numbers. */
export function relativeStrength(ratio: number): string {
  if (ratio === 1) return 'strongest contribution'
  if (ratio >= 0.9) return 'nearly as strong as the leading contribution'
  if (ratio >= 0.65) return 'moderately below the leading contribution'
  if (ratio >= 0.4) return 'about half as strong as the leading contribution'
  if (ratio >= 0.15) return 'much smaller than the leading contribution'
  return 'a small fraction of the leading contribution'
}
