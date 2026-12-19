import { useEffect, useRef, useState } from 'react'
import { fixtureRepository } from '../data/puzzleRepository'
import type { PuzzleEntry, PuzzleRepository } from '../data/puzzleRepository'
import { createProgressRepository } from '../data/progressRepository'
import type { ProgressRead, ProgressRepository } from '../data/progressRepository'
import type { Puzzle } from '../domain/puzzle'
import type { RealLibraryInfo } from '../data/localLibrary'
import { GameSession } from './GameSession'
import styles from './App.module.css'

interface LibraryItem { entry: PuzzleEntry; puzzle: Puzzle | null; progress: ProgressRead }
type LibraryState = { status: 'loading' } | { status: 'ready'; items: readonly LibraryItem[] } | { status: 'error' }
type View = { kind: 'library' | 'rules' | 'credits' } | { kind: 'game'; item: LibraryItem; replay: boolean; serial: number }

export function App({ repository = fixtureRepository, progressRepository, dataInfo }: { repository?: PuzzleRepository; progressRepository?: ProgressRepository; dataInfo?: RealLibraryInfo }) {
  const [progress] = useState(() => progressRepository ?? createProgressRepository())
  const [library, setLibrary] = useState<LibraryState>({ status: 'loading' })
  const [view, setView] = useState<View>({ kind: 'library' })
  const [attempt, setAttempt] = useState(0)
  const [warning, setWarning] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const pageTitle = useRef<HTMLHeadingElement>(null)
  const keepProgress = useRef<HTMLButtonElement>(null)
  const sessionSerial = useRef(0)
  useEffect(() => {
    let active = true
    repository.list().then(async (entries) => {
      const items = await Promise.all(entries.map(async (entry): Promise<LibraryItem> => {
        try {
          const puzzle = await repository.load(entry.puzzleId, entry.revision)
          const loaded = await progress.load(puzzle)
          if (active && loaded.warning) setWarning(loaded.warning)
          return { entry, puzzle, progress: loaded.value }
        } catch { return { entry, puzzle: null, progress: { status: 'missing' } } }
      }))
      if (active) setLibrary({ status: 'ready', items })
    }).catch(() => { if (active) setLibrary({ status: 'error' }) })
    return () => { active = false }
  }, [repository, progress, attempt])
  useEffect(() => { pageTitle.current?.focus() }, [view.kind, attempt])
  useEffect(() => { if (confirmReset) keepProgress.current?.focus() }, [confirmReset])

  function goLibrary() {
    setConfirmReset(false)
    setView({ kind: 'library' })
    setLibrary({ status: 'loading' })
    setAttempt((value) => value + 1)
  }
  function open(item: LibraryItem, replay = false) {
    setConfirmReset(false)
    sessionSerial.current += 1
    setView({ kind: 'game', item, replay, serial: sessionSerial.current })
  }
  const items = library.status === 'ready' ? library.items : []
  const practices = items.filter((item) => item.entry.kind === 'practice')
  const tutorial = items.find((item) => item.entry.kind === 'tutorial')
  const completed = practices.filter((item) => item.progress.status === 'ready' && item.progress.record.status === 'completed').length
  const drafts = items.filter((item) => (!dataInfo || item.entry.kind === 'practice') && item.progress.status === 'ready' && item.progress.record.status === 'draft' && item.progress.record.pairs.length > 0)
  const editedAt = (item: LibraryItem) => item.progress.status === 'ready' ? item.progress.record.updatedAt : ''
  const recentDraft = drafts.reduce<LibraryItem | undefined>((latest, item) => latest && editedAt(latest) >= editedAt(item) ? latest : item, undefined)
  const primary = recentDraft ??
    (dataInfo || tutorial?.progress.status === 'ready' && tutorial.progress.record.status === 'completed' ? undefined : tutorial) ??
    practices.find((item) => !(item.progress.status === 'ready' && item.progress.record.status === 'completed')) ?? practices[0]
  function label(item: LibraryItem): string {
    if (!item.puzzle) return 'Puzzle unavailable'
    if (item.progress.status === 'invalid') return 'Review saved progress'
    if (item.progress.status !== 'ready') return 'Not started'
    return item.progress.record.status === 'completed' ? `First score ${(item.progress.record.firstResult.scoreTenths / 10).toFixed(1)}` : `${item.progress.record.pairs.length} pairs saved`
  }

  let gameContent = null
  if (view.kind === 'game') {
    const { item } = view
    if (!item.puzzle) gameContent = <section aria-labelledby="load-error">
      <h2 id="load-error" ref={pageTitle} tabIndex={-1}>Puzzle unavailable</h2>
      <p role="alert">This puzzle is missing, malformed, or uses an unsupported version. No result was created.</p>
      <button onClick={goLibrary}>Return to library and retry</button>
    </section>
    else if (item.progress.status === 'invalid') gameContent = <section aria-labelledby="progress-error">
      <h2 id="progress-error" ref={pageTitle} tabIndex={-1}>Saved progress needs attention</h2>
      <p role="alert">Saved data is invalid or belongs to a different puzzle version. It has not been overwritten.</p>
      <button onClick={() => setConfirmReset(true)}>Reset affected progress</button>
      <button onClick={goLibrary}>Return to library</button>
      {confirmReset && <section aria-labelledby="reset-progress-title">
        <h3 id="reset-progress-title">Delete only this puzzle’s invalid progress?</h3>
        <button ref={keepProgress} onClick={() => { setConfirmReset(false); pageTitle.current?.focus() }}>Keep saved data</button>
        <button onClick={() => {
          const puzzle = item.puzzle
          if (!puzzle) return
          progress.resetInvalid(puzzle).then((outcome) => {
            setWarning(outcome.warning)
            open({ ...item, progress: outcome.value })
          })
        }}>Confirm reset progress</button>
      </section>}
    </section>
    else {
      const initial = item.progress.status === 'ready' ? item.progress.record : null
      const position = practices.findIndex((candidate) => candidate.entry.puzzleId === item.entry.puzzleId)
      const next = item.entry.kind === 'tutorial' ? practices[0] : practices[position + 1]
      gameContent = <GameSession key={`${item.entry.puzzleId}:${item.entry.revision}:${view.serial}:${view.replay}`} puzzle={item.puzzle} title={item.entry.title}
        initial={initial} replay={view.replay} progress={progress} repository={repository} onLibrary={goLibrary} onStorageWarning={setWarning}
        onReplay={() => open(item, true)} onNext={next ? () => open(next) : null}
        onSkip={item.entry.kind === 'tutorial' && !view.replay ? () => { const first = practices[0]; if (first) open(first); else goLibrary() } : null} />
    }
  }

  return <main className={styles.container}>
    <header>
      <p className={styles.eyebrow}>{dataInfo ? 'Real photos · Local prototype' : 'Synthetic fixture library · Mechanics demo'}</p>
      <h1>Matchbox</h1>
      <p className={styles.intro}>Match everything once. Think about all the pairs.</p>
      <p>{dataInfo ? 'Pair photographs using the supplied similarity data. Your score appears after submission.' : 'Original drawings and invented weights. No SPoSE or human similarity judgments.'}</p>
      <nav aria-label="Main navigation" className="navigation-actions">
        <button onClick={goLibrary}>Library</button>
        <button onClick={() => setView({ kind: 'rules' })}>Rules</button>
        <button onClick={() => setView({ kind: 'credits' })}>Credits</button>
      </nav>
    </header>
    {warning && <p role="alert">{warning}</p>}
    {view.kind === 'game' ? gameContent : view.kind === 'rules' ? <section aria-labelledby="rules-page">
      <h2 id="rules-page" ref={pageTitle} tabIndex={-1}>Rules</h2>
      <p>Pair each object exactly once. Standard boards and the tutorial have eight cards, arranged in two rows of four. Select two available cards with touch, Enter or Space. Select the same card or press Escape to cancel.</p>
      <p>Activate a paired card to focus its Remove button. Remove returns both objects. Undo reverses the latest successful creation or removal, including the original pair order. Clear all pairs asks for confirmation and clears undo history. Selection and undo history reset on reload.</p>
      <p>Similarity stays hidden until you submit all pairs. Your first result is locked and saved locally. Completed boards open that result; replay is explicitly unranked and never replaces it.</p>
      <p>The score measures improvement above a uniformly random matching’s expected total, floored to tenths. At or below that expectation it is 0.0. Any exact optimal total earns 100.0, including tied arrangements. {dataInfo ? 'Real-puzzle weights are embedding dot products, not human votes, probabilities or percentiles. The optional drawing tutorial uses invented weights.' : 'These weights are synthetic, not human votes or percentiles.'}</p>
      <p>Progress is specific to this browser and origin. Clearing browser data removes it. If storage is blocked, a warning explains that progress is kept only in the current session. Simultaneous tabs are best-effort; no anti-cheat is claimed.</p>
    </section> : view.kind === 'credits' ? <section aria-labelledby="credits-page">
      <h2 id="credits-page" ref={pageTitle} tabIndex={-1}>Credits and data status</h2>
      {dataInfo ? <>
        <p>This library combines owner-cleared photographs with the supplied embedding and its recorded permissions. The image and embedding permissions are listed separately below.</p>
        <p>Similarity uses the supplied embedding’s dot products without normalization, rounded to three decimal places. The score compares your total with the random expectation and verified optimum; it is not a percentage of people who agree.</p>
        {dataInfo.credits.some((credit) => credit.source.includes('10.7554/eLife.82580')) && <p><a href="https://doi.org/10.7554/eLife.82580" target="_blank" rel="noreferrer">THINGS-data paper</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a></p>}
        {dataInfo.credits.some((credit) => credit.artifact === 'images' && credit.license.includes('CC0')) && <p><a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">CC0 image dedication</a>. The separately restricted reference-image previews are not used.</p>}
        <p>{dataInfo.credits.find((credit) => credit.artifact === 'embedding')?.attribution}</p>
        <details><summary>Source notices, transformations and versions</summary>
          {dataInfo.credits.filter((credit) => credit.artifact === 'images' || credit.artifact === 'embedding').map((credit) => <div key={credit.artifact}>
            <h3>{credit.artifact === 'images' ? 'Photographs' : 'Embedding, mappings, labels and derived similarities'}</h3>
            <p>{credit.license}</p><p>{credit.source}</p>
          </div>)}
          <ul>{dataInfo.changes.map((change) => <li key={change}>{change}</li>)}</ul>
          <p>Dataset: {dataInfo.datasetVersion}</p><p>Metric: {dataInfo.metricVersion}</p><p>Bundle: {dataInfo.bundleId}</p>
          <p>Scoring: chance-adjusted-v1. The optional drawing tutorial is project-authored and uses synthetic-objects-v1 / fixture-v1.</p>
        </details>
        <p>This local set is ready for owner validation. Other associations may be reasonable. No endorsement or scientific gameplay validation is claimed.</p>
      </> : <>
        <p>All twelve SVG object drawings and fixture integer weights were authored for the Matchbox project. No third-party artwork, photographs, embeddings or labels are used in this demo.</p>
        <p>Fixture dataset: synthetic-objects-v1. Metric: fixture-v1, integer units. Score: chance-adjusted-v1. Authorship, transformations and SHA-256 checksums are documented in the repository’s fixture provenance manifest.</p>
        <p>This is a mechanics demonstration, not scientific validation or an endorsement by dataset authors.</p>
      </>}
      <p>Matchbox is a working name. Source licensing, name clearance and public-release approval remain unresolved. No telemetry, accounts or backend are included.</p>
    </section> : <section aria-labelledby="library-title">
      <h2 id="library-title" ref={pageTitle} tabIndex={-1}>Practice library</h2>
      {library.status === 'loading' && <p role="status">Loading {dataInfo ? 'real-photo' : 'fixture'} library…</p>}
      {library.status === 'error' && <><p role="alert">The library index is missing or invalid. No puzzle or result was fabricated.</p><button onClick={goLibrary}>Retry library</button></>}
      {library.status === 'ready' && <>
        <p>{completed} of {practices.length} practice puzzles completed. Tutorial progress is separate.</p>
        <p>{dataInfo ? 'Eight photographs, four pairs. Play any puzzle below; the drawing tutorial is optional. These boards are ready for your gameplay validation.' : 'Practice now uses eight cards. Earlier 12-card results are preserved separately.'}</p>
        <details><summary>How to play</summary>
          <p>Choose two available objects to form a pair. Use every object once, rearrange with Remove or Undo, then submit your final pairs. Similarity stays hidden until submission, which locks your first result.</p>
        </details>
        {primary && <button className={styles.primary} onClick={() => open(primary)}>{primary.progress.status === 'ready' && primary.progress.record.status === 'completed' ? 'View results' : primary.progress.status === 'ready' && primary.progress.record.pairs.length > 0 ? 'Continue' : 'Play'}</button>}
        <ul className={styles.library}>
          {items.map((item) => <li key={`${item.entry.puzzleId}:${item.entry.revision}`}>
            <h3>{item.entry.title}</h3>
            <p>{item.entry.kind === 'tutorial' ? '8-card tutorial · Illustrative drawings' : dataInfo ? '8-photo puzzle' : '8-card practice'} · {label(item)}</p>
            <button onClick={() => open(item)}>{item.entry.kind === 'tutorial' ? 'Open tutorial' : `Open ${item.entry.title}`}</button>
          </li>)}
        </ul>
      </>}
    </section>}
    <footer className={styles.note}>
      <p>First results and drafts are saved on this browser when storage is available. Practice replays are temporary and cannot replace first results.</p>
      <p>Static weights and answers are inspectable. Matchbox is a working name; {dataInfo ? 'this local prototype' : 'this synthetic demo'} is not a public release.</p>
    </footer>
  </main>
}
