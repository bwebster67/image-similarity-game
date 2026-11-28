import Ajv2020 from 'ajv/dist/2020.js'
import schema from '../../schemas/progress-v1.schema.json'
import preparedSchema from '../../pipeline/matchbox_data/schemas/progress-v2.schema.json'
import { canonicalPair, validateMatching } from '../domain/puzzle'
import type { Pair, Puzzle } from '../domain/puzzle'
import { scoreMatching } from '../domain/score'
import type { Score } from '../domain/score'

interface ProgressContent {
  readonly puzzleId: string
  readonly revision: number
  readonly datasetVersion: string
  readonly scoringVersion: Puzzle['scoringVersion']
  readonly kind: Puzzle['kind']
  readonly pairs: readonly Pair[]
  readonly updatedAt: string
}

type ProgressIdentity = ProgressContent & (
  | { readonly schemaVersion: 1; readonly metricVersion: 'fixture-v1'; readonly generatorVersion: 'hand-authored-v1' }
  | { readonly schemaVersion: 2; readonly metricVersion: `dot-${string}`; readonly generatorVersion: 'candidate-v1'; readonly kind: 'practice' }
)

export type ProgressRecord = ProgressIdentity & (
  | { readonly status: 'draft'; readonly firstResult: null }
  | { readonly status: 'completed'; readonly firstResult: Score & { readonly completedAt: string } }
)

export type ProgressRead = { readonly status: 'missing' } | { readonly status: 'invalid' } | { readonly status: 'ready'; readonly record: ProgressRecord }
export interface StorageOutcome<T> { readonly value: T; readonly warning: string | null }
export type StoragePort = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export interface ProgressRepository {
  load(puzzle: Puzzle): Promise<StorageOutcome<ProgressRead>>
  saveDraft(puzzle: Puzzle, pairs: readonly Pair[]): Promise<StorageOutcome<ProgressRecord>>
  complete(puzzle: Puzzle, pairs: readonly Pair[]): Promise<StorageOutcome<ProgressRecord>>
  resetInvalid(puzzle: Puzzle): Promise<StorageOutcome<ProgressRead>>
  listCompleted(puzzles: readonly Puzzle[]): Promise<StorageOutcome<readonly ProgressRecord[]>>
}

export function progressKey(puzzle: Puzzle): string {
  return puzzle.schemaVersion === 1
    ? `matchbox.progress.v1:${puzzle.kind}:${puzzle.puzzleId}:${puzzle.revision}`
    : `matchbox.progress.v2:${puzzle.metricVersion}:${puzzle.kind}:${puzzle.puzzleId}:${puzzle.revision}`
}

function identity(puzzle: Puzzle) {
  const common = {
    puzzleId: puzzle.puzzleId, revision: puzzle.revision, datasetVersion: puzzle.datasetVersion,
    scoringVersion: puzzle.scoringVersion,
  }
  return puzzle.schemaVersion === 1
    ? { ...common, schemaVersion: 1 as const, metricVersion: puzzle.metricVersion, generatorVersion: puzzle.generatorVersion, kind: puzzle.kind }
    : { ...common, schemaVersion: 2 as const, metricVersion: puzzle.metricVersion, generatorVersion: puzzle.generatorVersion, kind: puzzle.kind }
}

const validateShape = new Ajv2020({ allErrors: true }).compile<ProgressRecord>(schema)
const validatePreparedShape = new Ajv2020({ allErrors: true }).compile<ProgressRecord>(preparedSchema)

export function parseProgress(value: unknown, puzzle: Puzzle): ProgressRecord {
  if (!validateShape(value) && !validatePreparedShape(value)) throw new Error('Unsupported or malformed progress.')
  const expected = identity(puzzle)
  if (value.schemaVersion !== expected.schemaVersion || value.puzzleId !== expected.puzzleId || value.revision !== expected.revision ||
    value.datasetVersion !== expected.datasetVersion || value.metricVersion !== expected.metricVersion ||
    value.scoringVersion !== expected.scoringVersion || value.generatorVersion !== expected.generatorVersion || value.kind !== expected.kind) {
    throw new Error('Saved progress belongs to a different puzzle version.')
  }
  validateMatching(puzzle, value.pairs, value.status === 'completed')
  if (value.pairs.some(([a, b]) => a >= b)) throw new Error('Saved pairs are not canonical.')
  if (new Date(value.updatedAt).toISOString() !== value.updatedAt) throw new Error('Invalid saved timestamp.')
  if (value.status === 'completed') {
    const score = scoreMatching(puzzle, value.pairs)
    if (score.total !== value.firstResult.total || score.scoreTenths !== value.firstResult.scoreTenths || score.perfect !== value.firstResult.perfect) {
      throw new Error('Saved result does not match its pairs.')
    }
    if (value.firstResult.completedAt !== value.updatedAt) throw new Error('Invalid completion timestamp.')
  }
  return value
}

export function createProgressRepository(
  getStorage: () => StoragePort = () => localStorage,
  now: () => string = () => new Date().toISOString(),
): ProgressRepository {
  const memory = new Map<string, string>()
  let memoryOnly = false
  const warning = () => memoryOnly ? 'Browser storage is unavailable. Progress is kept only in this session and may be lost on refresh.' : null
  const outcome = <T,>(value: T): StorageOutcome<T> => ({ value, warning: warning() })

  function readRaw(key: string): string | null {
    if (!memoryOnly) {
      try {
        const raw = getStorage().getItem(key)
        if (raw !== null) memory.set(key, raw)
        else memory.delete(key)
        return raw
      } catch { memoryOnly = true }
    }
    return memory.get(key) ?? null
  }

  function read(puzzle: Puzzle): ProgressRead {
    const raw = readRaw(progressKey(puzzle))
    if (raw === null) return { status: 'missing' }
    try {
      const value: unknown = JSON.parse(raw)
      return { status: 'ready', record: parseProgress(value, puzzle) }
    } catch { return { status: 'invalid' } }
  }

  function write(puzzle: Puzzle, record: ProgressRecord): ProgressRecord {
    parseProgress(record, puzzle)
    const raw = JSON.stringify(record)
    const key = progressKey(puzzle)
    memory.set(key, raw)
    if (!memoryOnly) {
      try {
        const storage = getStorage()
        storage.setItem(key, raw)
        if (storage.getItem(key) !== raw) throw new Error('Storage write was not retained.')
      } catch { memoryOnly = true }
    }
    return record
  }

  function previous(puzzle: Puzzle): ProgressRecord | null {
    const loaded = read(puzzle)
    if (loaded.status === 'invalid') throw new Error('Saved progress is invalid. Return to the library to review and reset only this puzzle.')
    return loaded.status === 'ready' ? loaded.record : null
  }

  return {
    async load(puzzle) { return outcome(read(puzzle)) },
    async saveDraft(puzzle, pairs) {
      const existing = previous(puzzle)
      if (existing?.status === 'completed') return outcome(existing)
      validateMatching(puzzle, pairs, false)
      const record: ProgressRecord = { ...identity(puzzle), status: 'draft', pairs: pairs.map(([a, b]) => canonicalPair(a, b)), updatedAt: now(), firstResult: null }
      return outcome(write(puzzle, record))
    },
    async complete(puzzle, pairs) {
      // Read immediately before the write; repeated calls retain the first result.
      // localStorage cannot guarantee atomic first-writer wins across simultaneous tabs.
      const existing = previous(puzzle)
      if (existing?.status === 'completed') return outcome(existing)
      const score = scoreMatching(puzzle, pairs)
      const timestamp = now()
      const record: ProgressRecord = { ...identity(puzzle), status: 'completed', pairs: pairs.map(([a, b]) => canonicalPair(a, b)), updatedAt: timestamp, firstResult: { ...score, completedAt: timestamp } }
      return outcome(write(puzzle, record))
    },
    async resetInvalid(puzzle) {
      const loaded = read(puzzle)
      if (loaded.status !== 'invalid') return outcome(loaded)
      const key = progressKey(puzzle)
      memory.delete(key)
      if (!memoryOnly) {
        try {
          const storage = getStorage()
          storage.removeItem(key)
          if (storage.getItem(key) !== null) throw new Error('Progress reset was not retained.')
        } catch { memoryOnly = true }
      }
      return outcome({ status: 'missing' })
    },
    async listCompleted(puzzles) {
      const records: ProgressRecord[] = []
      for (const puzzle of puzzles) {
        const loaded = read(puzzle)
        if (loaded.status === 'ready' && loaded.record.status === 'completed') records.push(loaded.record)
      }
      return outcome(records)
    },
  }
}
