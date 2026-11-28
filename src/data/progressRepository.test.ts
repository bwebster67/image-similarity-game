import { expect, test } from 'vitest'
import goldenJson from '../../tests/fixtures/golden-v1.json'
import savedDraft from '../../tests/fixtures/progress-draft-v1.json'
import savedResult from '../../tests/fixtures/progress-completed-v1.json'
import legacyJson from '../../public/demo/standard-v1.json'
import eightJson from '../../public/demo/standard-v2.json'
import { TestStorage } from '../../tests/helpers/TestStorage'
import { parsePuzzle } from './puzzleRepository'
import { createProgressRepository, parseProgress, progressKey } from './progressRepository'

const puzzle = parsePuzzle(goldenJson)
const timestamp = '2026-11-27T12:00:00.000Z'
const clock = () => timestamp

test('canonical draft and first completion survive a new repository instance', async () => {
  const storage = new TestStorage()
  const repository = createProgressRepository(() => storage, clock)
  expect((await repository.load(puzzle)).value.status).toBe('missing')
  const draft = await repository.saveDraft(puzzle, [['b', 'a']])
  expect(draft.warning).toBeNull()
  expect(draft.value.pairs).toEqual([['a', 'b']])
  expect((await createProgressRepository(() => storage, clock).load(puzzle)).value).toEqual({ status: 'ready', record: draft.value })
  const first = await repository.complete(puzzle, puzzle.solution.pairs)
  expect(first.value.firstResult).toEqual({ total: 165, scoreTenths: 1000, perfect: true, completedAt: timestamp })
  expect((await createProgressRepository(() => storage).load(puzzle)).value).toEqual({ status: 'ready', record: first.value })
})

test('completion, draft writes and resets cannot replace a valid first result', async () => {
  const storage = new TestStorage()
  const repository = createProgressRepository(() => storage, clock)
  const first = await repository.complete(puzzle, [['a', 'b'], ['c', 'd']])
  const raw = storage.getItem(progressKey(puzzle))
  expect((await repository.complete(puzzle, puzzle.solution.pairs)).value).toEqual(first.value)
  expect((await repository.saveDraft(puzzle, [])).value).toEqual(first.value)
  expect((await repository.resetInvalid(puzzle)).value).toEqual({ status: 'ready', record: first.value })
  expect(storage.getItem(progressKey(puzzle))).toBe(raw)
  expect((await repository.listCompleted([puzzle])).value).toEqual([first.value])
})

test('same-session repeated completion is idempotent even when calls overlap', async () => {
  const storage = new TestStorage()
  const stable = createProgressRepository(() => storage, clock)
  const results = await Promise.all([stable.complete(puzzle, [['a', 'b'], ['c', 'd']]), stable.complete(puzzle, puzzle.solution.pairs)])
  expect(results[0]?.value).toEqual(results[1]?.value)
})

test.each([
  '{bad json', JSON.stringify({ ...savedDraft, schemaVersion: 99 }),
  JSON.stringify({ ...savedDraft, revision: 2 }), JSON.stringify({ ...savedDraft, datasetVersion: 'different-v1' }),
  JSON.stringify({ ...savedDraft, scoringVersion: 'different-v1' }), JSON.stringify({ ...savedDraft, metricVersion: 'different-v1' }),
  JSON.stringify({ ...savedDraft, generatorVersion: 'different-v1' }), JSON.stringify({ ...savedDraft, kind: 'tutorial' }),
  JSON.stringify({ ...savedDraft, puzzleId: 'other-puzzle' }), JSON.stringify({ ...savedDraft, updatedAt: '2026-02-31T12:00:00.000Z' }),
  JSON.stringify({ ...savedDraft, pairs: [['a', 'a']] }), JSON.stringify({ ...savedDraft, pairs: [['b', 'a']] }),
  JSON.stringify({ ...savedDraft, pairs: [['a', 'b'], ['a', 'd']] }), JSON.stringify({ ...savedDraft, pairs: [['a', 'unknown']] }),
  JSON.stringify({ ...savedResult, pairs: [['a', 'c']] }),
  JSON.stringify({ ...savedResult, firstResult: { ...savedResult.firstResult, scoreTenths: 999 } }),
  JSON.stringify({ ...savedResult, firstResult: { ...savedResult.firstResult, total: 164 } }),
  JSON.stringify({ ...savedResult, firstResult: { ...savedResult.firstResult, perfect: false } }),
  JSON.stringify({ ...savedResult, firstResult: { ...savedResult.firstResult, completedAt: '2026-11-26T12:00:00.000Z' } }),
])('invalid saved data is preserved until explicit targeted reset %#', async (raw) => {
  const storage = new TestStorage()
  const key = progressKey(puzzle)
  storage.setItem(key, raw)
  storage.setItem('unrelated', 'keep this')
  const repository = createProgressRepository(() => storage, clock)
  expect((await repository.load(puzzle)).value.status).toBe('invalid')
  await expect(repository.saveDraft(puzzle, [])).rejects.toThrow('invalid')
  await expect(repository.complete(puzzle, puzzle.solution.pairs)).rejects.toThrow('invalid')
  expect(storage.getItem(key)).toBe(raw)
  expect((await repository.resetInvalid(puzzle)).value.status).toBe('missing')
  expect(storage.getItem('unrelated')).toBe('keep this')
  expect((await repository.saveDraft(puzzle, [])).value.status).toBe('draft')
})

test('shared portable progress examples validate and transient state is not stored', () => {
  expect(parseProgress(savedDraft, puzzle).status).toBe('draft')
  expect(parseProgress(savedResult, puzzle).status).toBe('completed')
  expect(() => parseProgress({ ...savedDraft, selected: 'a', history: [] }, puzzle)).toThrow()
})

test('getter-denied storage continues in memory and preserves the first result for the session', async () => {
  const repository = createProgressRepository(() => { throw new Error('SecurityError') }, clock)
  expect((await repository.load(puzzle)).warning).toContain('only in this session')
  await repository.saveDraft(puzzle, [['a', 'b']])
  const first = await repository.complete(puzzle, [['a', 'b'], ['c', 'd']])
  expect(first.warning).toContain('only in this session')
  expect((await repository.complete(puzzle, puzzle.solution.pairs)).value).toEqual(first.value)
})

test('quota and silent write loss fall back without claiming durability', async () => {
  for (const mode of ['quota', 'dropWrites'] as const) {
    const storage = new TestStorage()
    const repository = createProgressRepository(() => storage, clock)
    await repository.saveDraft(puzzle, [['a', 'b']])
    storage[mode] = true
    const completed = await repository.complete(puzzle, puzzle.solution.pairs)
    expect(completed.warning).toContain('only in this session')
    expect((await repository.load(puzzle)).value).toEqual({ status: 'ready', record: completed.value })
    const reloaded = await createProgressRepository(() => storage).load(puzzle)
    expect(reloaded.value.status === 'ready' && reloaded.value.record.status).toBe('draft')
  }
})

test('invalid or incomplete submissions never create a stored completion', async () => {
  const storage = new TestStorage()
  const repository = createProgressRepository(() => storage, clock)
  await expect(repository.complete(puzzle, [['a', 'b']])).rejects.toThrow()
  await expect(repository.saveDraft(puzzle, [['a', 'a']])).rejects.toThrow()
  expect(storage.values.size).toBe(0)
})

test('a completion from another repository instance takes precedence over a later draft', async () => {
  const storage = new TestStorage()
  const earlierTab = createProgressRepository(() => storage, clock)
  const laterTab = createProgressRepository(() => storage, clock)
  await laterTab.saveDraft(puzzle, [['a', 'b']])
  const first = await earlierTab.complete(puzzle, puzzle.solution.pairs)
  expect((await laterTab.saveDraft(puzzle, [])).value).toEqual(first.value)
  expect((await laterTab.complete(puzzle, [['a', 'b'], ['c', 'd']])).value).toEqual(first.value)
})

test('eight-card revision starts separately without reinterpreting a twelve-card first result', async () => {
  const storage = new TestStorage()
  const repository = createProgressRepository(() => storage, clock)
  const legacy = parsePuzzle(legacyJson)
  const eight = parsePuzzle(eightJson)
  await repository.complete(legacy, legacy.solution.pairs)
  const original = storage.getItem(progressKey(legacy))
  expect((await repository.load(eight)).value.status).toBe('missing')
  const completed = await repository.complete(eight, eight.solution.pairs)
  expect(completed.value.firstResult?.total).toBe(330)
  expect(storage.getItem(progressKey(legacy))).toBe(original)
  expect((await repository.load(legacy)).value.status).toBe('ready')
})
