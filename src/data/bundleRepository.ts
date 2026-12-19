import Ajv2020 from 'ajv/dist/2020.js'
import indexSchema from '../../pipeline/matchbox_data/schemas/bundle-index-v2.schema.json'
import enrichedIndexSchema from '../../pipeline/matchbox_data/schemas/bundle-index-v3.schema.json'
import catalogSchema from '../../pipeline/matchbox_data/schemas/bundle-catalog-v2.schema.json'
import { parsePuzzle } from './puzzleRepository'
import type { PuzzleEntry, PuzzleRepository } from './puzzleRepository'
import { parseExplanations, verifyExplanationHash } from './explanationRepository'

interface BundleIndexContent {
  readonly bundleId: string
  readonly catalogPath: 'catalog.json'
  readonly metricVersion: `dot-${string}`
  readonly datasetVersion: string
  readonly releaseProfile: 'local' | 'public'
}
type PreparedEntry = PuzzleEntry & { readonly kind: 'practice'; readonly revision: 1 }
export type BundleIndex = BundleIndexContent & (
  | { readonly schemaVersion: 2; readonly puzzles: readonly PreparedEntry[] }
  | { readonly schemaVersion: 3; readonly puzzles: readonly (PreparedEntry & { readonly explanationPath: string; readonly explanationSha256: string })[] }
)
export interface BundleCatalog {
  readonly schemaVersion: 2
  readonly bundleId: string
  readonly assets: readonly {
    readonly conceptId: string; readonly label: string; readonly imagePath: string
    readonly sha256: string; readonly bytes: number; readonly width: number; readonly height: number; readonly rightsId: string
  }[]
}
const validateIndex = new Ajv2020({ allErrors: true }).compile<BundleIndex>(indexSchema)
const validateEnrichedIndex = new Ajv2020({ allErrors: true }).compile<BundleIndex>(enrichedIndexSchema)
const validateCatalog = new Ajv2020({ allErrors: true }).compile<BundleCatalog>(catalogSchema)

export function parseBundleIndex(value: unknown): BundleIndex {
  if (!validateIndex(value) && !validateEnrichedIndex(value)) throw new Error('Malformed prepared bundle index.')
  if (new Set(value.puzzles.map((entry) => entry.puzzleId)).size !== value.puzzles.length ||
      new Set(value.puzzles.map((entry) => entry.path)).size !== value.puzzles.length ||
      value.puzzles.some((entry) => entry.path !== `puzzles/${entry.puzzleId}.json`)) throw new Error('Duplicate/incorrect prepared puzzle identity or path.')
  if (value.schemaVersion === 3 && value.puzzles.some((entry) => entry.explanationPath !== `explanations/${entry.puzzleId}.json`)) throw new Error('Incorrect explanation path.')
  return value
}

export function parseBundleCatalog(value: unknown, index: BundleIndex): BundleCatalog {
  if (!validateCatalog(value) || value.bundleId !== index.bundleId) throw new Error('Malformed or mismatched prepared catalog.')
  if (new Set(value.assets.map((asset) => asset.conceptId)).size !== value.assets.length ||
      value.assets.some((asset) => asset.imagePath !== `assets/${asset.sha256}.webp`)) throw new Error('Duplicate or inconsistent asset reference.')
  return value
}

/** A prepared static adapter. Selecting a real-data app mode belongs to Milestone 5. */
export function createBundleRepository(basePath: string, fetchFile: typeof fetch = fetch): PuzzleRepository {
  if (!/^(?:[a-zA-Z0-9_-]+\/)+$/.test(basePath)) throw new Error('Bundle path must be a safe same-origin directory relative to the app base.')
  async function read(path: string): Promise<unknown> {
    const response = await fetchFile(`${import.meta.env.BASE_URL}${basePath}${path}`)
    if (!response.ok) throw new Error('Prepared bundle file could not be loaded.')
    return response.json()
  }
  // A repository instance is bound to an immutable bundle directory. Share
  // small validated metadata across parallel board loads, retrying failures.
  let indexRequest: Promise<BundleIndex> | null = null
  let catalogRequest: Promise<BundleCatalog> | null = null
  function index(): Promise<BundleIndex> {
    indexRequest ??= read('index.json').then(parseBundleIndex).catch((error: unknown) => { indexRequest = null; throw error })
    return indexRequest
  }
  function catalog(): Promise<BundleCatalog> {
    catalogRequest ??= index().then(async (manifest) => parseBundleCatalog(await read(manifest.catalogPath), manifest))
      .catch((error: unknown) => { catalogRequest = null; throw error })
    return catalogRequest
  }
  return {
    async list() { return (await index()).puzzles },
    async loadExplanations(puzzle) {
      const manifest = await index()
      if (manifest.schemaVersion === 2) return null
      const entry = manifest.puzzles.find((candidate) => candidate.puzzleId === puzzle.puzzleId && candidate.revision === puzzle.revision)
      if (!entry) throw new Error('Unknown explanation puzzle identity.')
      const response = await fetchFile(`${import.meta.env.BASE_URL}${basePath}${entry.explanationPath}`)
      if (!response.ok) throw new Error('Pair explanations could not be loaded.')
      const bytes = await response.arrayBuffer()
      await verifyExplanationHash(bytes, entry.explanationSha256)
      const value: unknown = JSON.parse(new TextDecoder().decode(bytes))
      return parseExplanations(value, puzzle)
    },
    async load(puzzleId, revision) {
      const manifest = await index()
      const entry = manifest.puzzles.find((candidate) => candidate.puzzleId === puzzleId && candidate.revision === revision)
      if (!entry) throw new Error('Unknown prepared puzzle identity.')
      const assets = await catalog()
      const puzzle = parsePuzzle(await read(entry.path))
      if (puzzle.schemaVersion !== 2 || puzzle.puzzleId !== puzzleId || puzzle.revision !== revision || puzzle.metricVersion !== manifest.metricVersion || puzzle.datasetVersion !== manifest.datasetVersion) throw new Error('Prepared puzzle identity/model mismatch.')
      for (const card of puzzle.cards) {
        const asset = assets.assets.find((candidate) => candidate.conceptId === card.conceptId)
        if (!asset || asset.imagePath !== card.imagePath || asset.label !== card.label) throw new Error('Prepared puzzle references missing/inconsistent asset.')
      }
      // Resolve the relative asset path at the I/O boundary, matching ObjectImage's app-base handling.
      return { ...puzzle, cards: puzzle.cards.map((card) => ({ ...card, imagePath: `${basePath}${card.imagePath}` })) }
    },
  }
}
