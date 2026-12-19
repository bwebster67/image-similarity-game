import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'
import { expect, test } from '@playwright/test'
import type { PreparedPuzzle, Pair } from '../../src/domain/puzzle'
import type { BundleIndex } from '../../src/data/bundleRepository'

const actual = process.env.MATCHBOX_REAL_BUNDLE
const root = actual ?? 'tests/fixtures/prepared-bundle-v2'
function schema(path: string): object {
  const value: unknown = JSON.parse(readFileSync(path, 'utf8'))
  if (typeof value !== 'object' || value === null) throw new Error('Invalid schema')
  return value
}
const indexValue: unknown = JSON.parse(readFileSync(join(root, 'index.json'), 'utf8'))
const validIndex = new Ajv2020().compile<BundleIndex>(schema('pipeline/matchbox_data/schemas/bundle-index-v2.schema.json'))
const validEnrichedIndex = new Ajv2020().compile<BundleIndex>(schema('pipeline/matchbox_data/schemas/bundle-index-v3.schema.json'))
if (!validIndex(indexValue) && !validEnrichedIndex(indexValue)) throw new Error('Invalid bundle index')
const index = indexValue
const validPuzzle = new Ajv2020().compile<PreparedPuzzle>(schema('pipeline/matchbox_data/schemas/puzzle-v2.schema.json'))
const boards = index.puzzles.map((entry, i) => {
  const value: unknown = JSON.parse(readFileSync(join(root, entry.path), 'utf8'))
  if (!validPuzzle(value)) throw new Error('Invalid puzzle')
  return { puzzle: value, title: `Real puzzle ${i + 1}` }
})
function greedy(puzzle: PreparedPuzzle): Pair[] {
  const used = new Set<string>(); const pairs: Pair[] = []
  for (const edge of [...puzzle.edges].sort((a, b) => b.weight - a.weight || JSON.stringify(a.pair).localeCompare(JSON.stringify(b.pair)))) {
    if (!edge.pair.some((id) => used.has(id))) { pairs.push(edge.pair); edge.pair.forEach((id) => used.add(id)) }
  }
  return pairs
}
function weight(puzzle: PreparedPuzzle, pairs: readonly Pair[]): number {
  return pairs.reduce((total, pair) => {
    const edge = puzzle.edges.find((candidate) => candidate.pair.every((id) => pair.includes(id)))
    if (!edge) throw new Error('Missing weight')
    return total + edge.weight
  }, 0)
}

test.beforeEach(async ({ page }) => {
  if (!actual) {
    await page.route('**/generated/local.json', (route) => route.fulfill({ json: { schemaVersion: 1, bundleId: index.bundleId } }))
    await page.route(`**/generated/${index.bundleId}/**`, (route) => {
      const relative = new URL(route.request().url()).pathname.split(`/${index.bundleId}/`)[1]
      if (!relative || relative.includes('..')) throw new Error('Unsafe test fixture path')
      return route.fulfill({ path: join(root, relative), contentType: relative.endsWith('.webp') ? 'image/webp' : 'application/json' })
    })
  }
})

test('every real-library board loads eight photos in two rows of four without external requests', async ({ page, baseURL }) => {
  test.setTimeout(120000)
  const errors: string[] = []; const outside: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => { if (new URL(request.url()).origin !== baseURL || /\.(csv|npy)(?:$|\?)/.test(request.url())) outside.push(request.url()) })
  await page.goto('/?mode=real')
  await expect(page.getByText('Real photos · Local prototype')).toBeVisible()
  await expect(page.getByText(`0 of ${boards.length} practice puzzles completed. Tutorial progress is separate.`, { exact: true })).toBeVisible()
  for (const board of boards) {
    await page.getByRole('button', { name: `Open ${board.title}`, exact: true }).click()
    await expect(page.getByRole('button', { name: /, available$/ })).toHaveCount(8)
    await expect.poll(() => page.locator('img').evaluateAll((images) => images.length === 8 && images.every((image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0))).toBe(true)
    const grid = await page.locator('button[data-paired]').evaluateAll((cards) => cards.map((card) => ({ x: Math.round(card.getBoundingClientRect().x), y: Math.round(card.getBoundingClientRect().y) })))
    expect(new Set(grid.map((card) => card.x)).size).toBe(4)
    expect(new Set(grid.map((card) => card.y)).size).toBe(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole('button', { name: 'Library', exact: true }).click()
  }
  await page.getByRole('button', { name: 'Credits', exact: true }).click()
  await expect(page.getByText('Credits and data status', { exact: true })).toBeVisible()
  if (actual) {
    await expect(page.getByRole('link', { name: 'CC BY 4.0', exact: true })).toBeVisible()
    await expect(page.getByText(/Martin N. Hebart/)).toBeVisible()
  }
  expect(errors).toEqual([]); expect(outside).toEqual([])
})

test('real similarity score, fixed-point units, reload and unranked replay preserve the first result', async ({ page }) => {
  const board = boards.find(({ puzzle }) => weight(puzzle, greedy(puzzle)) < puzzle.solution.optimalTotal)
  if (!board) throw new Error('Review library must include a verified greedy trap')
  const { puzzle } = board; const pairs = greedy(puzzle); const total = weight(puzzle, pairs)
  const numerator = BigInt(Math.max(0, 7 * total - puzzle.edgeTotal))
  const denominator = BigInt(7 * puzzle.solution.optimalTotal - puzzle.edgeTotal)
  const expected = (Number(1000n * numerator / denominator) / 10).toFixed(1)
  await page.goto('/?mode=real')
  await page.getByRole('button', { name: `Open ${board.title}`, exact: true }).click()
  for (const pair of pairs) for (const id of pair) {
    const card = puzzle.cards.find((item) => item.conceptId === id)
    if (!card) throw new Error('Unknown card')
    await page.getByRole('button', { name: `${card.label}, available`, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByRole('status', { name: 'Game status' })).toContainText(`${expected} out of 100`)
  await expect(page.getByText(`Your total: ${(total / 1000).toFixed(3)} model units`, { exact: true })).toBeVisible()
  await expect(page.getByText(`Optimum: ${(puzzle.solution.optimalTotal / 1000).toFixed(3)} model units`, { exact: true })).toBeVisible()
  if (index.schemaVersion === 3) await expect(page.getByRole('list', { name: 'Top dimension contributions' })).toHaveCount(puzzle.solution.pairs.length)
  const key = `matchbox.progress.v2:${puzzle.metricVersion}:practice:${puzzle.puzzleId}:1`
  await expect.poll(() => page.evaluate((storageKey) => localStorage.getItem(storageKey), key)).not.toBeNull()
  const original = await page.evaluate((storageKey) => localStorage.getItem(storageKey), key)
  await page.reload(); await page.getByRole('button', { name: `Open ${board.title}`, exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your result', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Replay in practice mode' }).click()
  for (const pair of puzzle.solution.pairs) for (const id of pair) {
    const card = puzzle.cards.find((item) => item.conceptId === id)
    if (!card) throw new Error('Unknown card')
    await page.getByRole('button', { name: `${card.label}, available`, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
  expect(await page.evaluate((storageKey) => localStorage.getItem(storageKey), key)).toBe(original)
})
