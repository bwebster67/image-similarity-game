import { loadLocalLibrary, LocalLibraryUnavailable } from '../data/localLibrary'
import { fixtureRepository } from '../data/puzzleRepository'

async function loadSource(drawings: boolean) {
  let repository = fixtureRepository
  if (!drawings) {
    try {
      repository = (await loadLocalLibrary()).repository
    } catch (error) {
      if (!(error instanceof LocalLibraryUnavailable)) throw error
    }
  }
  return repository
}

export async function loadTrio(drawings: boolean) {
  const repository = await loadSource(drawings)
  const entries = await repository.list()
  const boards = entries.filter(entry => entry.kind === 'practice')
  // The drawing library has two practice boards and one eight-card tutorial.
  const selected = repository === fixtureRepository
    ? [...boards, ...entries.filter(entry => entry.kind === 'tutorial')]
    : boards.length >= 9 ? boards.slice(6, 9) : boards.slice(0, 3)
  const puzzles = await Promise.all(selected.map(entry => repository.load(entry.puzzleId, entry.revision)))
  if (puzzles.length !== 3 || new Set(puzzles.map(p => p.puzzleId)).size !== 3 ||
      puzzles.some(p => p.cards.length !== 8)) throw new Error('Three distinct eight-card boards required.')
  return { puzzles, repository }
}

export async function loadDeal(index: number, drawings: boolean) {
  const repository = await loadSource(drawings)
  const boards = (await repository.list()).filter(entry => entry.kind === 'practice')
  // Start on the mixed-subject board used in the design review when available.
  const offset = boards.length >= 7 ? 6 : 0
  const entry = boards[(index + offset) % boards.length]
  if (!entry) throw new Error('No practice board available')
  const puzzle = await repository.load(entry.puzzleId, entry.revision)
  if (puzzle.cards.length !== 8) throw new Error('Unsupported board size')
  return puzzle
}
