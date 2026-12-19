import Ajv2020 from 'ajv/dist/2020.js'
import schema from '../../schemas/puzzle-v1.schema.json'
import preparedSchema from '../../pipeline/matchbox_data/schemas/puzzle-v2.schema.json'
import indexSchema from '../../schemas/index-v1.schema.json'
import { validatePuzzleSemantics } from '../domain/puzzle'
import type { FixturePuzzle, PreparedPuzzle, Puzzle } from '../domain/puzzle'
import type { PairExplanations } from '../domain/explanations'

const validateFixture = new Ajv2020({ allErrors: true }).compile<FixturePuzzle>(schema)
const validatePrepared = new Ajv2020({ allErrors: true }).compile<PreparedPuzzle>(preparedSchema)

export function parsePuzzle(value: unknown): Puzzle {
  if (!validateFixture(value) && !validatePrepared(value)) throw new Error('Puzzle data is malformed or uses an unsupported version.')
  validatePuzzleSemantics(value)
  return value
}

export interface PuzzleRepository {
  list(): Promise<readonly PuzzleEntry[]>
  load(puzzleId: string, revision: number): Promise<Puzzle>
  loadExplanations?(puzzle: Puzzle): Promise<PairExplanations | null>
}

export interface PuzzleEntry {
  readonly puzzleId: string
  readonly revision: number
  readonly kind: Puzzle['kind']
  readonly title: string
  readonly path: string
}

interface PuzzleIndex { readonly schemaVersion: 1; readonly bundleId: string; readonly puzzles: readonly PuzzleEntry[] }
const validateIndex = new Ajv2020({ allErrors: true }).compile<PuzzleIndex>(indexSchema)

export function parseIndex(value: unknown): readonly PuzzleEntry[] {
  if (!validateIndex(value)) throw new Error('Unsupported or malformed library index.')
  const identities = value.puzzles.map((entry) => `${entry.puzzleId}:${entry.revision}`)
  if (new Set(identities).size !== identities.length || new Set(value.puzzles.map((entry) => entry.puzzleId)).size !== identities.length || new Set(value.puzzles.map((entry) => entry.path)).size !== identities.length) throw new Error('Duplicate library entry.')
  if (value.puzzles.filter((entry) => entry.kind === 'tutorial').length !== 1) throw new Error('Library requires one tutorial.')
  return value.puzzles
}

export const fixtureRepository: PuzzleRepository = {
  async list() {
    const response = await fetch(`${import.meta.env.BASE_URL}demo/index-v2.json`)
    if (!response.ok) throw new Error('The fixture library could not be loaded.')
    const value: unknown = await response.json()
    return parseIndex(value)
  },
  async load(puzzleId, revision) {
    const entries = await fixtureRepository.list()
    const entry = entries.find((candidate) => candidate.puzzleId === puzzleId && candidate.revision === revision)
    if (!entry) throw new Error('Unknown fixture identity.')
    const response = await fetch(`${import.meta.env.BASE_URL}${entry.path}`)
    if (!response.ok) throw new Error('The synthetic puzzle could not be loaded.')
    const value: unknown = await response.json()
    const puzzle = parsePuzzle(value)
    if (puzzle.puzzleId !== puzzleId || puzzle.revision !== revision || puzzle.kind !== entry.kind) throw new Error('Puzzle identity does not match the requested revision.')
    return puzzle
  },
}
