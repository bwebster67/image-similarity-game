import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { webcrypto } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { createBundleRepository, parseBundleIndex } from './bundleRepository'
import { parseExplanations } from './explanationRepository'

const root = 'tests/fixtures/prepared-bundle-v3'
afterEach(() => vi.unstubAllGlobals())
function files(corrupt = false): typeof fetch {
  return vi.fn(async (input: RequestInfo | URL) => {
    const path = String(input).replace('/generated/example/', '')
    const bytes = readFileSync(join(root, path))
    return new Response(corrupt && path.startsWith('explanations/') ? '{}' : new Uint8Array(bytes))
  })
}

it('loads hash-checked Python-exported explanations, retaining legacy absence', async () => {
  vi.stubGlobal('crypto', webcrypto)
  const repository = createBundleRepository('generated/example/', files())
  const entry = (await repository.list())[0]
  if (!entry) throw new Error('Missing entry')
  const puzzle = await repository.load(entry.puzzleId, entry.revision)
  const value = await repository.loadExplanations?.(puzzle)
  expect(value?.pairs.map((pair) => pair.pair)).toEqual(puzzle.solution.pairs)
  const index = parseBundleIndex(JSON.parse(readFileSync(join(root, 'index.json'), 'utf8')))
  expect(index.schemaVersion).toBe(3)
  const legacy = createBundleRepository('generated/example/', vi.fn(async (input: RequestInfo | URL) => new Response(readFileSync(join('tests/fixtures/prepared-bundle-v2', String(input).replace('/generated/example/', '')), 'utf8'))))
  expect(await legacy.loadExplanations?.(puzzle)).toBeNull()
  const corrupt = createBundleRepository('generated/example/', files(true))
  await expect(corrupt.loadExplanations?.(puzzle)).rejects.toThrow('checksum')
  const missing = createBundleRepository('generated/example/', vi.fn(async (input: RequestInfo | URL) => String(input).includes('/explanations/') ? new Response('', { status: 404 }) : files()(input)))
  await expect(missing.loadExplanations?.(puzzle)).rejects.toThrow('could not be loaded')
})

it('rejects incorrect source, pair coverage, dimension order and values', async () => {
  vi.stubGlobal('crypto', webcrypto)
  const repository = createBundleRepository('generated/example/', files())
  const entry = (await repository.list())[0]
  if (!entry) throw new Error('Missing entry')
  const puzzle = await repository.load(entry.puzzleId, entry.revision)
  const value = await repository.loadExplanations?.(puzzle)
  if (!value) throw new Error('Missing explanation')
  expect(() => parseExplanations({ ...value, sourceCatalogSha256: '0'.repeat(64) }, puzzle)).toThrow()
  expect(() => parseExplanations({ ...value, pairs: [...value.pairs].reverse() }, puzzle)).toThrow()
  for (const dimensions of [
    [{ dimensionId: 0, label: 'test', contribution: Infinity, bothNegative: false }],
    [{ dimensionId: 0, label: ' ', contribution: 1, bothNegative: false }],
    [{ dimensionId: 1, label: 'test', contribution: 1, bothNegative: false }, { dimensionId: 0, label: 'test', contribution: 2, bothNegative: false }],
    [{ dimensionId: 0, label: 'test', contribution: 1, bothNegative: false }, { dimensionId: 0, label: 'test', contribution: 1, bothNegative: false }],
  ]) expect(() => parseExplanations({ ...value, pairs: value.pairs.map((pair, i) => i === 0 ? { ...pair, dimensions } : pair) }, puzzle)).toThrow()
})
