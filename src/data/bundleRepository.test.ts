import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { createBundleRepository, parseBundleCatalog, parseBundleIndex } from './bundleRepository'
import { scoreMatching } from '../domain/score'

const root = 'tests/fixtures/prepared-bundle-v2'
const read = (path: string): unknown => JSON.parse(readFileSync(join(root, path), 'utf8'))

it('loads Python-exported minimal static puzzles without Python or embeddings at runtime', async () => {
  const fetchFile = vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const relative = url.replace('/generated/example/', '')
    return new Response(readFileSync(join(root, relative), 'utf8'), { status: 200 })
  })
  const repository = createBundleRepository('generated/example/', fetchFile)
  const entries = await repository.list()
  expect(entries.length).toBe(4)
  for (const entry of entries) {
    const puzzle = await repository.load(entry.puzzleId, entry.revision)
    expect(puzzle.schemaVersion).toBe(2)
    expect(puzzle.cards).toHaveLength(8)
    expect(puzzle.cards.every((card) => card.imagePath.startsWith('generated/example/assets/'))).toBe(true)
    expect(scoreMatching(puzzle, puzzle.solution.pairs).scoreTenths).toBe(1000)
  }
  expect(fetchFile.mock.calls.every(([url]) => typeof url === 'string' && !url.includes('vectors') && !url.includes('weights') && !url.includes('.csv'))).toBe(true)
  await expect(repository.load('unknown', 1)).rejects.toThrow('Unknown')
})

it('validates prepared index/catalog identity, paths and references', () => {
  const index = parseBundleIndex(read('index.json'))
  const catalog = parseBundleCatalog(read('catalog.json'), index)
  expect(() => parseBundleIndex({ ...index, puzzles: [...index.puzzles, index.puzzles[0]] })).toThrow()
  expect(() => parseBundleCatalog({ ...catalog, bundleId: 'bundle-' + '0'.repeat(64) }, index)).toThrow()
  expect(() => parseBundleCatalog({ ...catalog, assets: [...catalog.assets, catalog.assets[0]] }, index)).toThrow()
  expect(() => createBundleRepository('../private/')).toThrow()
  expect(() => createBundleRepository('https://external.example/')).toThrow()
})

it('rejects missing static files and a mismatched model', async () => {
  const failed = createBundleRepository('generated/example/', vi.fn(async () => new Response('', { status: 404 })))
  await expect(failed.list()).rejects.toThrow('could not be loaded')
  const index = parseBundleIndex(read('index.json'))
  const first = index.puzzles[0]
  if (!first) throw new Error('Missing fixture entry')
  const repository = createBundleRepository('generated/example/', vi.fn(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : String(input)
    const relative = url.replace('/generated/example/', '')
    const value = read(relative)
    return new Response(JSON.stringify(relative === 'index.json' ? { ...index, metricVersion: 'dot-' + '0'.repeat(64) } : value))
  }))
  await expect(repository.load(first.puzzleId, 1)).rejects.toThrow('model mismatch')
})
