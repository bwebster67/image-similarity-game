import { afterEach, describe, expect, test, vi } from 'vitest'
import fixture from '../../public/demo/standard-v2.json'
import degenerate from '../../tests/fixtures/degenerate-v1.json'
import golden from '../../tests/fixtures/golden-v1.json'
import index from '../../public/demo/index-v2.json'
import tutorial from '../../public/demo/tutorial-v1.json'
import { fixtureRepository, parseIndex, parsePuzzle } from './puzzleRepository'

afterEach(() => vi.unstubAllGlobals())

describe('puzzle shape and semantic validation', () => {
  test('accepts versioned 4- and 8-card fixtures', () => {
    expect(parsePuzzle(golden).cards).toHaveLength(4)
    expect(parsePuzzle(fixture).edges).toHaveLength(28)
  })

  test.each([
    null, {}, { ...golden, schemaVersion: 2 }, { ...golden, metricVersion: 'spose' },
    { ...golden, unexpected: true }, { ...golden, revision: 1.5 },
    { ...golden, cards: golden.cards.slice(0, 3) },
    { ...golden, cards: [golden.cards[0], golden.cards[0], ...golden.cards.slice(2)] },
    { ...golden, edges: golden.edges.slice(1) },
    { ...golden, edges: [...golden.edges].reverse() },
    { ...golden, edges: golden.edges.map((edge) => ({ ...edge, weight: -1 })) },
    { ...golden, edges: golden.edges.map((edge) => ({ ...edge, weight: 1_000_000_001 })) },
    { ...golden, edges: golden.edges.map((edge) => ({ ...edge, weight: Number.NaN })) },
    { ...golden, edges: golden.edges.map((edge) => ({ ...edge, weight: Infinity })) },
    { ...golden, edges: golden.edges.map((edge) => ({ ...edge, weight: 1.5 })) },
    { ...golden, edges: golden.edges.map((edge) => ({ ...edge, pair: ['a', 'b'] })) },
    { ...golden, edges: golden.edges.map((edge) => ({ ...edge, pair: ['b', 'a'] })) },
    { ...golden, edges: golden.edges.map((edge) => ({ ...edge, pair: ['a', 'a'] })) },
    { ...golden, edges: golden.edges.map((edge) => ({ ...edge, pair: ['a', 'unknown'] })) },
    { ...golden, edgeTotal: 0 }, { ...golden, solution: { pairs: [['a', 'c']], optimalTotal: 85 } },
    { ...golden, solution: { pairs: [['a', 'c'], ['b', 'd']], optimalTotal: 164 } },
    degenerate,
  ])('rejects malformed, inconsistent, unsupported or degenerate data %#', (value) => {
    expect(() => parsePuzzle(value)).toThrow()
  })

  test.each(['../private.svg', '/demo/assets/apple.svg', 'https://example.com/a.svg', 'demo/assets/../secret.svg', 'demo/assets/a.js', 'demo/assets/a.svg?x=1'])('rejects unsafe image path %s', (imagePath) => {
    expect(() => parsePuzzle({ ...golden, cards: golden.cards.map((card) => ({ ...card, imagePath })) })).toThrow()
  })
})

describe('static repository', () => {
  test('fetches and validates the exact requested identity', async () => {
    const fetchMock = vi.fn(async (url: string) => ({ ok: true, json: async () => url.endsWith('index-v2.json') ? index : fixture }))
    vi.stubGlobal('fetch', fetchMock)
    expect((await fixtureRepository.load('synthetic-twelve', 2)).puzzleId).toBe('synthetic-twelve')
    expect(fetchMock).toHaveBeenCalledWith('/demo/standard-v2.json')
    await expect(fixtureRepository.load('other', 1)).rejects.toThrow('Unknown')
    await expect(fixtureRepository.load('synthetic-twelve', 1)).rejects.toThrow('Unknown')
  })

  test.each([
    { ok: false },
    { ok: true, json: async () => ({}) },
    { ok: true, json: async () => { throw new SyntaxError('invalid JSON') } },
    { ok: true, json: async () => ({ ...fixture, revision: 3 }) },
    { ok: true, json: async () => ({ ...fixture, puzzleId: 'wrong-puzzle' }) },
  ])('rejects missing, corrupt or mismatched responses %#', async (response) => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => url.endsWith('index-v2.json') ? { ok: true, json: async () => index } : response))
    await expect(fixtureRepository.load('synthetic-twelve', 2)).rejects.toThrow()
  })

  test('lists versioned fixtures and accepts the independent eight-card tutorial', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => index }))
    expect(await fixtureRepository.list()).toHaveLength(3)
    expect(parsePuzzle(tutorial).kind).toBe('tutorial')
    expect(parsePuzzle(tutorial).cards).toHaveLength(8)
  })

  test.each([
    {}, { ...index, schemaVersion: 99 }, { ...index, puzzles: [] },
    { ...index, puzzles: [index.puzzles[0], index.puzzles[0]] },
    { ...index, puzzles: index.puzzles.filter((entry) => entry.kind !== 'tutorial') },
    { ...index, puzzles: index.puzzles.map((entry) => ({ ...entry, path: '../secret.json' })) },
  ])('rejects malformed index %#', (value) => { expect(() => parseIndex(value)).toThrow() })
})
