import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { webcrypto } from 'node:crypto'
import { afterEach, expect, test, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { loadLocalLibrary, LocalLibraryUnavailable } from '../data/localLibrary'
import { Root } from './Root'
import { App } from './App'
import { scoreMatching } from '../domain/score'
import { formatWeight } from '../domain/formatWeight'
import { createProgressRepository } from '../data/progressRepository'
import { TestStorage } from '../../tests/helpers/TestStorage'
import { parseBundleIndex } from '../data/bundleRepository'

const root = 'tests/fixtures/prepared-bundle-v2'
const index = parseBundleIndex(JSON.parse(readFileSync(join(root, 'index.json'), 'utf8')))
function files(mutate?: (value: unknown, path: string) => unknown, fileRoot = root): typeof fetch {
  const selectedIndex = parseBundleIndex(JSON.parse(readFileSync(join(fileRoot, 'index.json'), 'utf8')))
  return vi.fn(async (input: RequestInfo | URL) => {
    const path = (typeof input === 'string' ? input : String(input)).replace(/^\//, '')
    let value: unknown
    if (path === 'generated/local.json') value = { schemaVersion: 1, bundleId: selectedIndex.bundleId }
    else if (path.startsWith(`generated/${selectedIndex.bundleId}/`)) value = JSON.parse(readFileSync(join(fileRoot, path.slice(`generated/${selectedIndex.bundleId}/`.length)), 'utf8'))
    else if (path.startsWith('demo/')) value = JSON.parse(readFileSync(join('public', path), 'utf8'))
    else return new Response('', { status: 404 })
    return new Response(JSON.stringify(mutate ? mutate(value, path) : value))
  })
}
afterEach(() => vi.unstubAllGlobals())

test('loads versioned real library plus an optional illustrative tutorial', async () => {
  const fetcher = files(); vi.stubGlobal('fetch', fetcher)
  const library = await loadLocalLibrary(fetcher)
  const entries = await library.repository.list()
  expect(entries.filter((entry) => entry.kind === 'practice')).toHaveLength(4)
  expect(entries[0]?.title).toBe('Real puzzle 1')
  expect(entries.filter((entry) => entry.kind === 'tutorial')).toHaveLength(1)
  const first = entries[0]
  if (!first) throw new Error('Missing first entry')
  const puzzle = await library.repository.load(first.puzzleId, first.revision)
  expect(puzzle.schemaVersion).toBe(2)
  expect(puzzle.cards.every((card) => card.imagePath.startsWith(`generated/${index.bundleId}/assets/`))).toBe(true)
  expect(library.info.metricVersion).toBe(puzzle.metricVersion)
  expect(library.info.credits).toHaveLength(5)
})

test('owner can start a real board immediately and see model-scaled weights', async () => {
  const fetcher = files(); vi.stubGlobal('fetch', fetcher)
  const library = await loadLocalLibrary(fetcher)
  const entries = await library.repository.list(); const entry = entries[0]
  if (!entry) throw new Error('Missing entry')
  const puzzle = await library.repository.load(entry.puzzleId, entry.revision)
  const storage = new TestStorage()
  render(<App repository={library.repository} dataInfo={library.info} progressRepository={createProgressRepository(() => storage)} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Play' }))
  expect(await screen.findByRole('heading', { name: 'Real puzzle 1' })).toBeVisible()
  expect(screen.queryByText('One best arrangement')).not.toBeInTheDocument()
  for (const pair of puzzle.solution.pairs) for (const id of pair) {
    const card = puzzle.cards.find((item) => item.conceptId === id)
    if (!card) throw new Error('Invalid fixture')
    fireEvent.click(screen.getByRole('button', { name: `${card.label}, available` }))
  }
  fireEvent.click(screen.getByRole('button', { name: 'Submit final pairs' }))
  expect(await screen.findByText(`Your total: ${(puzzle.solution.optimalTotal / 1000).toFixed(3)} model units`, { exact: true })).toBeVisible()
  expect(screen.getByText('Perfect total')).toBeVisible()
  expect(screen.queryByText(/invented fixture weights/)).not.toBeInTheDocument()
  expect(scoreMatching(puzzle, puzzle.solution.pairs).scoreTenths).toBe(1000)
  expect(formatWeight(puzzle, -35)).toBe('-0.035')
})

test('only a missing local installation falls back automatically; malformed data fails closed', async () => {
  const missing = vi.fn(async () => new Response('', { status: 404 }))
  await expect(loadLocalLibrary(missing)).rejects.toBeInstanceOf(LocalLibraryUnavailable)
  const invalid = files((value, path) => path === 'generated/local.json' ? { schemaVersion: 1, bundleId: '../unsafe' } : value)
  await expect(loadLocalLibrary(invalid)).rejects.toThrow('malformed')
  const mismatched = files((value, path) => path.endsWith('/index.json') && path.startsWith('generated/') && typeof value === 'object' && value !== null ? { ...value, bundleId: 'bundle-' + '0'.repeat(64) } : value)
  await expect(loadLocalLibrary(mismatched)).rejects.toThrow('versions')
})

test('root auto mode chooses installed real photos and offers separate fixture mode', async () => {
  vi.stubGlobal('fetch', files())
  render(<Root />)
  expect(await screen.findByText('Real photos · Local prototype')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Synthetic demo' })).toHaveAttribute('href', '?mode=fixture')
})

test('root explicit real mode reports missing data instead of silently substituting fixtures', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))
  render(<Root mode="real" />)
  expect(await screen.findByRole('heading', { name: 'Real-photo puzzles unavailable' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument()
})


test('root auto mode remains a working standalone fixture app when no real bundle is installed', async () => {
  const fixtureFiles = files()
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const path = typeof input === 'string' ? input : String(input)
    return path.endsWith('generated/local.json') ? new Response('', { status: 404 }) : fixtureFiles(input)
  }))
  render(<Root />)
  expect(await screen.findByText('Synthetic fixture library · Mechanics demo')).toBeVisible()
  expect(await screen.findByRole('button', { name: 'Open The greedy trap' })).toBeVisible()
})

test('unapproved source permissions are rejected before the real library becomes playable', async () => {
  const denied = files((value, path) => {
    if (path.endsWith('/provenance.json') && typeof value === 'object' && value !== null && 'credits' in value && Array.isArray(value.credits)) {
      return { ...value, credits: value.credits.map((credit: unknown) => typeof credit === 'object' && credit !== null ? { ...credit, status: 'unknown' } : credit) }
    }
    return value
  })
  await expect(loadLocalLibrary(denied)).rejects.toThrow('permission')
})


test('a damaged optional demo index does not block independently validated real boards', async () => {
  const working = files()
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const path = typeof input === 'string' ? input : String(input)
    return path.endsWith('demo/index-v2.json') ? new Response('{broken') : working(input)
  }))
  const library = await loadLocalLibrary()
  const entries = await library.repository.list()
  const first = entries[0]
  if (!first) throw new Error('Missing real board')
  expect((await library.repository.load(first.puzzleId, first.revision)).schemaVersion).toBe(2)
  const tutorial = entries.find((entry) => entry.kind === 'tutorial')
  if (!tutorial) throw new Error('Missing recovery entry')
  await expect(library.repository.load(tutorial.puzzleId, tutorial.revision)).rejects.toThrow()
})

test('unreadable installed data has a useful recovery message and focuses its error heading', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>not library data</html>')))
  render(<Root mode="real" />)
  expect(await screen.findByRole('alert')).toHaveTextContent('unreadable data')
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Real-photo puzzles unavailable' })).toHaveFocus())
})

test('an enriched library reopens a legacy first completion and loads explanations independently', async () => {
  vi.stubGlobal('crypto', webcrypto)
  const enrichedRoot = 'tests/fixtures/prepared-bundle-v3'
  const enrichedIndex = parseBundleIndex(JSON.parse(readFileSync(join(enrichedRoot, 'index.json'), 'utf8')))
  const jsonFiles = files(undefined, enrichedRoot)
  const fetcher = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes('/explanations/')) return new Response(new Uint8Array(readFileSync(join(enrichedRoot, url.split(`/${enrichedIndex.bundleId}/`)[1] ?? ''))))
    return jsonFiles(input)
  })
  vi.stubGlobal('fetch', fetcher)
  const old = await loadLocalLibrary(files())
  const entry = (await old.repository.list())[0]
  if (!entry) throw new Error('Missing entry')
  const puzzle = await old.repository.load(entry.puzzleId, entry.revision)
  const storage = new TestStorage()
  const progress = createProgressRepository(() => storage)
  await progress.complete(puzzle, puzzle.solution.pairs)
  const before = await progress.load(puzzle)
  const library = await loadLocalLibrary(fetcher)
  render(<App repository={library.repository} dataInfo={library.info} progressRepository={progress} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Open Real puzzle 1' }))
  expect(await screen.findByRole('heading', { name: 'Your result' })).toBeVisible()
  expect(await screen.findAllByRole('list', { name: 'Top dimension contributions' })).toHaveLength(4)
  expect(await progress.load(puzzle)).toEqual(before)
})
