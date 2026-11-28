import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'
import { expect, test } from '@playwright/test'
import type { PreparedPuzzle } from '../../src/domain/puzzle'
import type { BundleIndex } from '../../src/data/bundleRepository'

function schema(path: string): object {
  const value: unknown = JSON.parse(readFileSync(path, 'utf8'))
  if (typeof value !== 'object' || value === null) throw new Error('Invalid schema object')
  return value
}
const preparedIndex: unknown = JSON.parse(readFileSync('tests/fixtures/prepared-bundle-v2/index.json', 'utf8'))
const validIndex = new Ajv2020().compile<BundleIndex>(schema('pipeline/matchbox_data/schemas/bundle-index-v2.schema.json'))
if (!validIndex(preparedIndex)) throw new Error('Invalid prepared fixture index')
const first = preparedIndex.puzzles[0]
if (!first) throw new Error('Missing prepared fixture')
const candidate: unknown = JSON.parse(readFileSync(join('tests/fixtures/prepared-bundle-v2', first.path), 'utf8'))
const validate = new Ajv2020().compile<PreparedPuzzle>(schema('pipeline/matchbox_data/schemas/puzzle-v2.schema.json'))
if (!validate(candidate)) throw new Error('Invalid prepared fixture')
const puzzle = candidate

test('production browser loads a prepared signed puzzle, submits and reloads v2 progress', async ({ page, baseURL }) => {
  const errors: string[] = []
  const requests: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => requests.push(request.url()))
  const tutorial = { puzzleId: 'synthetic-tutorial', revision: 1, kind: 'tutorial', title: 'Learn to match', path: 'demo/tutorial-v1.json' }
  await page.route('**/demo/index-v2.json', (route) => route.fulfill({ json: {
    schemaVersion: 1, bundleId: 'synthetic-signed-test-v2', puzzles: [tutorial,
      { puzzleId: puzzle.puzzleId, revision: 1, kind: 'practice', title: 'Prepared signed regression', path: 'demo/prepared-v2.json' }],
  } }))
  await page.route('**/demo/prepared-v2.json', (route) => route.fulfill({ json: puzzle }))
  await page.route(/\/assets\/[a-f0-9]{64}\.webp$/, (route) => route.fulfill({
    path: join('tests/fixtures/prepared-bundle-v2', new URL(route.request().url()).pathname.slice(1)), contentType: 'image/webp',
  }))
  await page.goto('/?mode=fixture')
  await page.getByRole('button', { name: 'Open Prepared signed regression', exact: true }).click()
  await expect(page.getByRole('button', { name: /, available$/ })).toHaveCount(8)
  expect(puzzle.edges.some((edge) => edge.weight < 0)).toBe(true)
  await expect.poll(() => page.locator('img').evaluateAll((images) => images.every((image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0))).toBe(true)
  for (const pair of puzzle.solution.pairs) {
    for (const conceptId of pair) {
      const card = puzzle.cards.find((item) => item.conceptId === conceptId)
      if (!card) throw new Error('Unknown fixture object')
      await page.getByRole('button', { name: `${card.label}, available`, exact: true }).click()
    }
  }
  await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
  const key = `matchbox.progress.v2:${puzzle.metricVersion}:practice:${puzzle.puzzleId}:1`
  const original = await page.evaluate((storageKey) => localStorage.getItem(storageKey), key)
  expect(original).not.toBeNull()
  await page.reload()
  await page.getByRole('button', { name: 'Open Prepared signed regression', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your result', exact: true })).toBeVisible()
  expect(await page.evaluate((storageKey) => localStorage.getItem(storageKey), key)).toBe(original)
  expect(requests.every((url) => new URL(url).origin === baseURL && !/\.(?:npy|csv)(?:$|\?)/.test(url))).toBe(true)
  expect(errors).toEqual([])
})
