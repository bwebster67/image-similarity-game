import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { App } from './App'
import fixtureJson from '../../public/demo/standard-v2.json'
import tutorialJson from '../../public/demo/tutorial-v1.json'
import tiesJson from '../../public/demo/ties-v2.json'
import indexJson from '../../public/demo/index-v2.json'
import { parseIndex, parsePuzzle } from '../data/puzzleRepository'
import type { PuzzleRepository } from '../data/puzzleRepository'
import { createProgressRepository, progressKey } from '../data/progressRepository'
import type { ProgressRepository } from '../data/progressRepository'
import { TestStorage } from '../../tests/helpers/TestStorage'

const fixture = parsePuzzle(fixtureJson)
const tutorial = parsePuzzle(tutorialJson)
const ties = parsePuzzle(tiesJson)
const entries = parseIndex(indexJson)
const repository: PuzzleRepository = {
  list: async () => entries,
  load: async (id) => {
    const puzzle = [fixture, tutorial, ties].find((candidate) => candidate.puzzleId === id)
    if (!puzzle) throw new Error('Unknown test fixture')
    return puzzle
  },
}
function setup(storage = new TestStorage()) {
  const progress = createProgressRepository(() => storage, () => '2026-11-27T12:00:00.000Z')
  return { ...render(<App repository={repository} progressRepository={progress} />), progress, storage }
}
async function openStandard() {
  fireEvent.click(await screen.findByRole('button', { name: 'Open The greedy trap' }))
  return screen.findByRole('button', { name: 'Apple, available' })
}
async function finishOptimal() {
  for (const pair of fixture.solution.pairs) {
    for (const id of pair) {
      const card = fixture.cards.find((candidate) => candidate.conceptId === id)
      if (!card) throw new Error('Invalid fixture')
      fireEvent.click(screen.getByRole('button', { name: `${card.label}, available` }))
    }
  }
  fireEvent.click(screen.getByRole('button', { name: 'Submit final pairs' }))
}
async function expectCompleted(progress: ProgressRepository) {
  await waitFor(async () => {
    const saved = (await progress.load(fixture)).value
    expect(saved.status === 'ready' && saved.record.status).toBe('completed')
  })
}

test('pairs, removes, undoes, clears and submits without exposing weights early', async () => {
  const { progress } = setup()
  const apple = await openStandard()
  const submit = screen.getByRole('button', { name: 'Submit final pairs' })
  expect(submit).toBeDisabled()
  expect(screen.queryByText('One best arrangement')).not.toBeInTheDocument()
  fireEvent.click(apple)
  fireEvent.keyDown(apple, { key: 'Escape' })
  expect(apple).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(apple)
  fireEvent.click(screen.getByRole('button', { name: 'Pear, available' }))
  fireEvent.click(apple)
  expect(screen.getByRole('button', { name: 'Remove Apple and Pear' })).toHaveFocus()
  fireEvent.click(screen.getByRole('button', { name: 'Remove Apple and Pear' }))
  expect(apple).toHaveFocus()
  fireEvent.click(screen.getByRole('button', { name: 'Undo last edit' }))
  expect(screen.getByText('1 of 4 pairs')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Clear all pairs' }))
  expect(screen.getByRole('button', { name: 'Keep my pairs' })).toHaveFocus()
  fireEvent.click(screen.getByRole('button', { name: 'Keep my pairs' }))
  expect(screen.getByText('1 of 4 pairs')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Clear all pairs' }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirm clear' }))
  expect(screen.getByRole('button', { name: 'Undo last edit' })).toBeDisabled()
  await finishOptimal()
  await expectCompleted(progress)
  expect(screen.getByRole('heading', { name: 'Your result', level: 2 })).toHaveFocus()
  expect(screen.getByRole('status', { name: 'Game status' })).toHaveTextContent('100.0 out of 100')
  expect(screen.getByText('Perfect total')).toBeVisible()
  expect(within(screen.getByRole('region', { name: 'One best arrangement' })).getAllByRole('listitem')).toHaveLength(4)
  expect(screen.queryByRole('button', { name: 'Submit final pairs' })).not.toBeInTheDocument()
})

test('draft reopens without selection/history and replay cannot overwrite first result', async () => {
  const first = setup()
  const apple = await openStandard()
  fireEvent.click(apple)
  fireEvent.click(screen.getByRole('button', { name: 'Lemon, available' }))
  fireEvent.click(screen.getByRole('button', { name: 'Pear, available' }))
  await waitFor(async () => { expect((await first.progress.load(fixture)).value.status).toBe('ready') })
  first.unmount()
  const second = setup(first.storage)
  fireEvent.click(await screen.findByRole('button', { name: 'Open The greedy trap' }))
  expect(await screen.findByText('1 of 4 pairs')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Pear, available' })).toHaveAttribute('aria-pressed', 'false')
  expect(screen.getByRole('button', { name: 'Undo last edit' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Clear all pairs' }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirm clear' }))
  await finishOptimal()
  await expectCompleted(second.progress)
  const original = second.storage.getItem(progressKey(fixture))
  fireEvent.click(screen.getByRole('button', { name: 'Replay in practice mode' }))
  expect(screen.getByText('Unranked practice replay.')).toBeVisible()
  expect(screen.getByText('0 of 4 pairs')).toBeVisible()
  await finishOptimal()
  expect(screen.getByRole('heading', { name: 'Practice result' })).toHaveFocus()
  expect(second.storage.getItem(progressKey(fixture))).toBe(original)
  fireEvent.click(screen.getByRole('button', { name: 'Return to library' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Open The greedy trap' }))
  expect(await screen.findByRole('heading', { name: 'Your result' })).toBeVisible()
})

test('first Play offers the eight-card tutorial; skip and revisit do not complete practice', async () => {
  setup()
  const play = await screen.findByRole('button', { name: 'Play' })
  fireEvent.click(screen.getByText('How to play', { exact: true }))
  expect(screen.getByText(/Choose two available objects to form a pair/)).toBeVisible()
  fireEvent.click(play)
  expect(await screen.findByText('0 of 4 pairs')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Think about the whole arrangement' })).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Skip tutorial' }))
  expect(await screen.findByText('0 of 4 pairs')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Library' }))
  expect(await screen.findByText('0 of 2 practice puzzles completed. Tutorial progress is separate.')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Open tutorial' }))
  expect(await screen.findByText('0 of 4 pairs')).toBeVisible()
})

test('invalid progress is preserved on cancellation and reset only removes the affected record', async () => {
  const storage = new TestStorage()
  storage.setItem(progressKey(fixture), '{bad')
  storage.setItem('unrelated', 'keep')
  setup(storage)
  fireEvent.click(await screen.findByRole('button', { name: 'Open The greedy trap' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('not been overwritten')
  fireEvent.click(screen.getByRole('button', { name: 'Reset affected progress' }))
  expect(screen.getByRole('button', { name: 'Keep saved data' })).toHaveFocus()
  fireEvent.click(screen.getByRole('button', { name: 'Keep saved data' }))
  expect(storage.getItem(progressKey(fixture))).toBe('{bad')
  fireEvent.click(screen.getByRole('button', { name: 'Reset affected progress' }))
  fireEvent.click(screen.getByRole('button', { name: 'Confirm reset progress' }))
  expect(await screen.findByRole('button', { name: 'Apple, available' })).toBeVisible()
  expect(storage.getItem('unrelated')).toBe('keep')
})

test('missing images stay playable by name and report content repair', async () => {
  setup()
  const apple = await openStandard()
  const image = apple.querySelector('img')
  if (!image) throw new Error('Image expected')
  fireEvent.error(image)
  expect(within(apple).getByText('Image unavailable')).toBeVisible()
  expect(screen.getByRole('status', { name: 'Game status' })).toHaveTextContent('content repair')
  await finishOptimal()
  expect(await screen.findByText('Perfect total')).toBeVisible()
})

test('unavailable puzzle can be retried without affecting other fixtures', async () => {
  let fail = true
  const storage = new TestStorage()
  const progress = createProgressRepository(() => storage)
  render(<App repository={{ list: repository.list, load: async (id, revision) => {
    if (fail && id === fixture.puzzleId) throw new Error('missing fixture')
    return repository.load(id, revision)
  } }} progressRepository={progress} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Open The greedy trap' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('No result was created')
  fail = false
  fireEvent.click(screen.getByRole('button', { name: 'Return to library and retry' }))
  await openStandard()
  expect(screen.getByRole('button', { name: 'Submit final pairs' })).toBeDisabled()
})

test('Continue resumes the most recently edited nonempty draft', async () => {
  const storage = new TestStorage()
  let timestamp = '2026-11-27T12:00:00.000Z'
  const progress = createProgressRepository(() => storage, () => timestamp)
  await progress.saveDraft(tutorial, [['object-01', 'object-02']])
  timestamp = '2026-11-27T13:00:00.000Z'
  await progress.saveDraft(fixture, [['object-01', 'object-02']])
  render(<App repository={repository} progressRepository={progress} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Continue' }))
  expect(await screen.findByText('1 of 4 pairs')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'The greedy trap' })).toHaveFocus()
})
