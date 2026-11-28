import type { Ref } from 'react'
import { matchingTotal, pairKey } from '../domain/puzzle'
import type { Pair, Puzzle } from '../domain/puzzle'
import type { Score } from '../domain/score'
import { formatWeight } from '../domain/formatWeight'
import styles from './Game.module.css'

function PairList({ puzzle, pairs }: { puzzle: Puzzle; pairs: readonly Pair[] }) {
  function label(id: string) {
    const card = puzzle.cards.find((candidate) => candidate.conceptId === id)
    if (!card) throw new Error('Unknown result object.')
    return card.label
  }
  return <ol className={styles.resultPairs}>
    {pairs.map((pair) => <li key={pairKey(pair)}>
      <span>{label(pair[0])} + {label(pair[1])}</span>
      <strong>{formatWeight(puzzle, matchingTotal(puzzle, [pair]))} {puzzle.schemaVersion === 2 ? 'model units' : 'units'}</strong>
    </li>)}
  </ol>
}

export function Results({ puzzle, pairs, result, titleRef, replay = false }: { replay?: boolean; puzzle: Puzzle; pairs: readonly Pair[]; result: Score; titleRef: Ref<HTMLHeadingElement> }) {
  const optimum = puzzle.solution.optimalTotal
  const real = puzzle.schemaVersion === 2
  const units = real ? 'model units' : 'units'
  return <section aria-labelledby="results-title">
    <h2 ref={titleRef} id="results-title" tabIndex={-1}>{replay ? 'Practice result' : 'Your result'}</h2>
    <p className={styles.score}>{(result.scoreTenths / 10).toFixed(1)} <span>/ 100</span></p>
    {result.perfect ? <p><strong>Perfect total</strong> — your arrangement reaches the verified optimum.</p> : <p>Your total is {real ? formatWeight(puzzle, optimum - result.total) : optimum - result.total} {real ? 'model' : 'synthetic'} units below the best total. This score measures improvement over the random expectation; totals at or below that expectation score 0.0.</p>}
    <p>Random matching expectation: {(puzzle.edgeTotal / ((puzzle.cards.length - 1) * puzzle.weightScale)).toFixed(3)} {units}. This is an average, not a percentile.</p>
    <div className={styles.comparison}>
      <section aria-labelledby="player-result-title">
        <h3 id="player-result-title">Your submitted pairs</h3>
        <PairList puzzle={puzzle} pairs={pairs} />
        <p><strong>Your total: {formatWeight(puzzle, result.total)} {units}</strong></p>
      </section>
      <section aria-labelledby="best-result-title">
        <h3 id="best-result-title">One best arrangement</h3>
        <PairList puzzle={puzzle} pairs={puzzle.solution.pairs} />
        <p><strong>Optimum: {formatWeight(puzzle, optimum)} {units}</strong></p>
      </section>
    </div>
    <p>All optimal ties earn 100.0, even with different pairs. {real ? 'Pair weights are dot-product similarities from the supplied embedding, rounded to 0.001. They are model units, not human votes or probabilities.' : 'These are invented fixture weights; other associations can be reasonable.'} Strong individual pairs can leave weaker partners elsewhere.</p>
    <p>{replay ? 'This practice attempt is locked. It cannot change your recorded first result.' : 'Your first result is locked. It is saved locally when browser storage is available.'}</p>
  </section>
}
