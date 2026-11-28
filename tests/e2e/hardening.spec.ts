import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import Ajv2020 from 'ajv/dist/2020.js'
import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import type { BundleIndex } from '../../src/data/bundleRepository'
import type { PreparedPuzzle } from '../../src/domain/puzzle'

function schema(path: string): object {
  const value: unknown = JSON.parse(readFileSync(path, 'utf8'))
  if (typeof value !== 'object' || value === null) throw new Error('Invalid schema')
  return value
}
const root = 'tests/fixtures/prepared-bundle-v2'
const rawIndex: unknown = JSON.parse(readFileSync(join(root, 'index.json'), 'utf8'))
const checkIndex = new Ajv2020().compile<BundleIndex>(schema('pipeline/matchbox_data/schemas/bundle-index-v2.schema.json'))
if (!checkIndex(rawIndex)) throw new Error('Invalid test index')
const index = rawIndex
const first = index.puzzles[0]
if (!first) throw new Error('Missing fixture')
const rawPuzzle: unknown = JSON.parse(readFileSync(join(root, first.path), 'utf8'))
const checkPuzzle = new Ajv2020().compile<PreparedPuzzle>(schema('pipeline/matchbox_data/schemas/puzzle-v2.schema.json'))
if (!checkPuzzle(rawPuzzle)) throw new Error('Invalid test puzzle')
const puzzle = rawPuzzle

async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 90; i++) {
    await page.keyboard.press('Tab')
    if (await target.evaluate((element) => element === document.activeElement)) return
  }
  throw new Error('Target unreachable by keyboard')
}
async function pairOptimally(page: Page) {
  for (const pair of puzzle.solution.pairs) for (const id of pair) {
    const card = puzzle.cards.find((candidate) => candidate.conceptId === id)
    if (!card) throw new Error('Missing card')
    await page.getByRole('button', { name: `${card.label}, available`, exact: true }).click()
  }
}

test.beforeEach(async ({ page }) => {
  await page.route('**/generated/local.json', (route) => route.fulfill({ json: { schemaVersion: 1, bundleId: index.bundleId } }))
  await page.route(`**/generated/${index.bundleId}/**`, (route) => {
    const path = new URL(route.request().url()).pathname.split(`/${index.bundleId}/`)[1]
    if (!path || path.includes('..')) throw new Error('Unsafe fixture path')
    return route.fulfill({ path: join(root, path), contentType: path.endsWith('.webp') ? 'image/webp' : 'application/json' })
  })
})

test('damaged real-library JSON fails closed, focuses recovery and retries safely', async ({ page }) => {
  let bad = true
  await page.route('**/generated/local.json', (route) => bad ? route.fulfill({ body: '<html>not JSON</html>', contentType: 'text/html' }) :
    route.fulfill({ json: { schemaVersion: 1, bundleId: index.bundleId } }))
  await page.goto('/?mode=real')
  await expect(page.getByRole('heading', { name: 'Real-photo puzzles unavailable' })).toBeFocused()
  await expect(page.getByRole('alert')).toContainText('unreadable data')
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  bad = false
  await page.getByRole('button', { name: 'Retry real puzzles' }).click()
  await expect(page.getByRole('button', { name: 'Open Real puzzle 1', exact: true })).toBeVisible()
})

test('a corrupt optional tutorial index does not block the real library', async ({ page }) => {
  await page.route('**/demo/index-v2.json', (route) => route.fulfill({ json: { schemaVersion: 99 } }))
  await page.goto('/?mode=real')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByRole('button', { name: /, available$/ })).toHaveCount(8)
  await page.getByRole('button', { name: 'Library', exact: true }).click()
  await page.getByRole('button', { name: 'Open tutorial', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Puzzle unavailable' })).toBeFocused()
})

test('real-mode keyboard completion, accessible states and 200% text reflow stay consistent', async ({ page }) => {
  await page.goto('/?mode=real')
  await tabTo(page, page.getByRole('button', { name: 'Play', exact: true })); await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Real puzzle 1', exact: true })).toBeVisible()
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  for (const pair of puzzle.solution.pairs) for (const id of pair) {
    const card = puzzle.cards.find((candidate) => candidate.conceptId === id)
    if (!card) throw new Error('Missing card')
    const control = page.getByRole('button', { name: `${card.label}, available`, exact: true })
    await tabTo(page, control)
    expect(await control.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe('solid')
    await page.keyboard.press('Space')
  }
  const snapshot = await page.getByRole('main').ariaSnapshot()
  expect(snapshot).toContain('paired with')
  expect(snapshot).toContain('Pair 1')
  expect(snapshot).not.toContain('model units')
  await tabTo(page, page.getByRole('button', { name: 'Submit final pairs' })); await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Your result', exact: true })).toBeFocused()
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
  await expect(page.getByRole('status', { name: 'Game status' })).toContainText('100.0 out of 100')
})

test('broken real-photo asset preserves names, announces repair and allows valid scoring', async ({ page }) => {
  const card = puzzle.cards[0]
  if (!card) throw new Error('Missing card')
  await page.route(`**/generated/${index.bundleId}/${card.imagePath}`, (route) => route.fulfill({ status: 404, body: 'missing' }))
  await page.goto('/?mode=real'); await page.getByRole('button', { name: 'Play', exact: true }).click()
  await expect(page.getByText('Image unavailable', { exact: true })).toBeVisible()
  await expect(page.getByRole('status', { name: 'Game status' })).toContainText('assets need content repair')
  await pairOptimally(page); await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
})

test('blocked real-mode storage keeps play and replay available with an explicit warning', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('denied', 'SecurityError') } }))
  await page.goto('/?mode=real')
  await expect(page.getByRole('alert')).toContainText('only in this session')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await pairOptimally(page); await page.getByRole('button', { name: 'Submit final pairs' }).click()
  await expect(page.getByText('Perfect total', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Replay in practice mode' }).click()
  await expect(page.getByText('Unranked practice replay.', { exact: true })).toBeVisible()
})
