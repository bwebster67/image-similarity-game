import Ajv2020 from 'ajv/dist/2020.js'
import pointerSchema from '../../schemas/local-library-v1.schema.json'
import provenanceSchema from '../../pipeline/matchbox_data/schemas/bundle-provenance-v1.schema.json'
import enrichedProvenanceSchema from '../../pipeline/matchbox_data/schemas/bundle-provenance-v2.schema.json'
import { createBundleRepository, parseBundleIndex } from './bundleRepository'
import { fixtureRepository } from './puzzleRepository'
import type { PuzzleEntry, PuzzleRepository } from './puzzleRepository'

interface LocalPointer { readonly schemaVersion: 1; readonly bundleId: string }
export interface LibraryCredit {
  readonly artifact: 'images' | 'embedding' | 'mapping' | 'dimensionLabels' | 'derivedWeights'
  readonly rightsId: string
  readonly license: string
  readonly source: string
  readonly attribution: string
  readonly status: 'approved' | 'local-only' | 'unknown' | 'rejected'
  readonly allowLocalUse: boolean
  readonly allowRedistribution: boolean
  readonly allowDerivatives: boolean
}
export interface RealLibraryInfo {
  readonly bundleId: string
  readonly metricVersion: string
  readonly datasetVersion: string
  readonly sourceCatalogSha256: string
  readonly credits: readonly LibraryCredit[]
  readonly changes: readonly string[]
}
interface Provenance {
  readonly schemaVersion: 1 | 2
  readonly metricVersion: string
  readonly datasetVersion: string
  readonly sourceCatalogSha256: string
  readonly credits: readonly LibraryCredit[]
  readonly changes: readonly string[]
}
const validatePointer = new Ajv2020().compile<LocalPointer>(pointerSchema)
const validateProvenance = new Ajv2020().compile<Provenance>(provenanceSchema)
const validateEnrichedProvenance = new Ajv2020().compile<Provenance>(enrichedProvenanceSchema)

export class LocalLibraryUnavailable extends Error {}

async function readJson(response: Response): Promise<unknown> {
  try { return await response.json() } catch { throw new Error('The local puzzle library contains unreadable data. Reload or reinstall the local library.') }
}

/** Load only the minimal static bundle. Raw catalogs/vectors never enter the browser. */
export async function loadLocalLibrary(fetchFile: typeof fetch = fetch): Promise<{ repository: PuzzleRepository; info: RealLibraryInfo }> {
  const response = await fetchFile(`${import.meta.env.BASE_URL}generated/local.json`, { headers: { Accept: 'application/json' } })
  if (response.status === 404) throw new LocalLibraryUnavailable('Real-photo puzzles are not installed in this copy.')
  if (!response.ok) throw new Error('The local puzzle library could not be loaded.')
  const pointer = await readJson(response)
  if (!validatePointer(pointer)) throw new Error('The local library reference is malformed.')
  const base = `generated/${pointer.bundleId}/`
  async function read(path: string): Promise<unknown> {
    const result = await fetchFile(`${import.meta.env.BASE_URL}${base}${path}`, { headers: { Accept: 'application/json' } })
    if (!result.ok) throw new Error('A local puzzle library file is unavailable.')
    return readJson(result)
  }
  const index = parseBundleIndex(await read('index.json'))
  const provenance: unknown = await read('provenance.json')
  if ((!validateProvenance(provenance) && !validateEnrichedProvenance(provenance)) || provenance.schemaVersion !== (index.schemaVersion === 3 ? 2 : 1) || index.bundleId !== pointer.bundleId ||
      provenance.metricVersion !== index.metricVersion || provenance.datasetVersion !== index.datasetVersion) throw new Error('The local library data versions do not match.')
  if (new Set(provenance.credits.map((credit) => credit.artifact)).size !== 5 || provenance.credits.some((credit) =>
    credit.status === 'unknown' || credit.status === 'rejected' || !credit.allowLocalUse || !credit.allowDerivatives)) throw new Error('Local data permission is not established.')
  const prepared = createBundleRepository(base, fetchFile)
  const entries = index.puzzles.map((entry, i) => ({ ...entry, title: `Real puzzle ${i + 1}` }))
  const info: RealLibraryInfo = { bundleId: index.bundleId, metricVersion: index.metricVersion,
    datasetVersion: index.datasetVersion, sourceCatalogSha256: provenance.sourceCatalogSha256,
    credits: provenance.credits, changes: provenance.changes }
  // The illustrative tutorial is optional: a damaged demo index must not make
  // independently validated real puzzles unavailable. Keep the failed tutorial
  // entry visible so the existing per-puzzle recovery can explain the problem.
  let tutorial: PuzzleEntry | undefined
  try { tutorial = (await fixtureRepository.list()).find((entry) => entry.kind === 'tutorial') }
  catch { tutorial = { puzzleId: 'synthetic-tutorial', revision: 1, kind: 'tutorial', title: 'Drawing tutorial', path: 'demo/tutorial-v1.json' } }
  const repository: PuzzleRepository = {
    async loadExplanations(puzzle) {
      return puzzle.kind === 'tutorial' ? null : prepared.loadExplanations?.(puzzle) ?? null
    },
    async list() {
      return tutorial ? [...entries, tutorial] : entries
    },
    async load(puzzleId, revision) {
      if (!entries.some((entry) => entry.puzzleId === puzzleId && entry.revision === revision)) {
        if (!tutorial || tutorial.puzzleId !== puzzleId || tutorial.revision !== revision) throw new Error('Unknown puzzle identity.')
        return fixtureRepository.load(puzzleId, revision)
      }
      const puzzle = await prepared.load(puzzleId, revision)
      if (puzzle.schemaVersion !== 2 || puzzle.metricVersion !== info.metricVersion || puzzle.datasetVersion !== info.datasetVersion || puzzle.provenance.sourceCatalogSha256 !== info.sourceCatalogSha256) throw new Error('This puzzle belongs to a different data version.')
      return puzzle
    },
  }
  return { repository, info }
}
