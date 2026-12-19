import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import type { BundleIndex } from '../../src/data/bundleRepository'
import type { PreparedPuzzle } from '../../src/domain/puzzle'

const root = 'tests/fixtures/prepared-bundle-v3'
function read(path: string): unknown { return JSON.parse(readFileSync(path, 'utf8')) }
function schema(path: string): object {
  const value = read(path)
  if (!value || typeof value !== 'object') throw new Error('Invalid schema')
  return value
}
const validateIndex = new Ajv2020().compile<BundleIndex>(schema('pipeline/matchbox_data/schemas/bundle-index-v3.schema.json'))
const index = read(join(root, 'index.json'))
if (!validateIndex(index) || index.schemaVersion !== 3) throw new Error('Invalid enriched fixture')
const first = index.puzzles[0]
if (!first) throw new Error('Missing first fixture')
const validatePuzzle = new Ajv2020().compile<PreparedPuzzle>(schema('pipeline/matchbox_data/schemas/puzzle-v2.schema.json'))
const puzzleValue = read(join(root, first.path))
if (!validatePuzzle(puzzleValue)) throw new Error('Invalid fixture puzzle')
const puzzle = puzzleValue

test.beforeEach(async ({ page }) => {
  await page.route('**/generated/local.json', (route) => route.fulfill({ json: { schemaVersion: 1, bundleId: index.bundleId } }))
  await page.route(`**/generated/${index.bundleId}/**`, (route) => {
    const relative = new URL(route.request().url()).pathname.split(`/${index.bundleId}/`)[1]
    if (!relative || relative.includes('..')) throw new Error('Unsafe fixture path')
    return route.fulfill({ path: join(root, relative), contentType: relative.endsWith('.webp') ? 'image/webp' : 'application/json' })
  })
})

async function submit(page: Page) {
  for (const pair of puzzle.solution.pairs) for (const id of pair) {
    const card = puzzle.cards.find((candidate) => candidate.conceptId === id)
    if (!card) throw new Error('Missing card')
    const button = page.getByRole('button', { name: `${card.label}, available`, exact: true })
    await button.focus()
    await page.keyboard.press('Space')
  }
  await page.getByRole('button', { name: 'Submit final pairs' }).click()
}

test('reveals accessible bars after submit, reloads results, and preserves first completion during replay', async ({ page }) => {
  const explanations: string[] = []
  page.on('request', (request) => { if (request.url().includes('/explanations/')) explanations.push(request.url()) })
  await page.goto('/?mode=real')
  await page.getByRole('button', { name: 'Open Real puzzle 1', exact: true }).click()
  expect(explanations).toEqual([])
  await expect(page.getByRole('list', { name: 'Top dimension contributions' })).toHaveCount(0)
  await submit(page)
  const best = page.getByRole('region', { name: 'One best arrangement' })
  await expect(best.getByRole('list', { name: 'Top dimension contributions' })).toHaveCount(4)
  await expect(page.getByRole('region', { name: 'Your submitted pairs' }).getByRole('list', { name: 'Top dimension contributions' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Your result', exact: true })).toBeFocused()
  const firstBars = best.getByRole('list', { name: 'Top dimension contributions' }).first()
  const widths = await firstBars.locator('[aria-hidden] > span').evaluateAll((bars) => bars.map((bar) => bar.getBoundingClientRect().width))
  expect(widths[0]).toBeGreaterThan(0)
  expect(widths.every((width, i) => i === 0 || width <= (widths[i - 1] ?? 0))).toBe(true)
  const key = `matchbox.progress.v2:${puzzle.metricVersion}:practice:${puzzle.puzzleId}:1`
  await expect.poll(() => page.evaluate((storageKey) => localStorage.getItem(storageKey), key)).not.toBeNull()
  const original = await page.evaluate((storageKey) => localStorage.getItem(storageKey), key)
  await page.reload()
  await page.getByRole('button', { name: 'Open Real puzzle 1', exact: true }).click()
  await expect(best.getByRole('list', { name: 'Top dimension contributions' })).toHaveCount(4)
  await page.getByRole('button', { name: 'Replay in practice mode' }).click()
  await expect(page.getByRole('list', { name: 'Top dimension contributions' })).toHaveCount(0)
  await submit(page)
  await expect(best.getByRole('list', { name: 'Top dimension contributions' })).toHaveCount(4)
  expect(await page.evaluate((storageKey) => localStorage.getItem(storageKey), key)).toBe(original)
  await page.addStyleTag({ content: 'html { font-size: 200%; }' })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

for (const failure of ['missing', 'corrupt']) test(`${failure} explanations leave the result usable`, async ({ page }) => {
  await page.route('**/explanations/*.json', (route) => failure === 'missing' ? route.fulfill({ status: 404 }) : route.fulfill({ json: {} }))
  await page.goto('/?mode=real')
  await page.getByRole('button', { name: 'Open Real puzzle 1', exact: true }).click()
  await submit(page)
  await expect(page.getByText(/Pair explanations are unavailable/)).toBeVisible()
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Replay in practice mode' })).toBeEnabled()
})
