import { useState } from 'react'
import { Atomic, SeatedMatches, Grove, Sunburst } from './Holders'
import { Icon } from './Props'
import table from './Tabletop.module.css'
import styles from './Centerpiece.module.css'

const designs = { Sunburst, Grove, Atomic }
const names = ['Sunburst', 'Grove', 'Atomic'] as const
const initialScores = [375, 1000, 725]

export function Centerpiece() {
  const [design, setDesign] = useState<keyof typeof designs>('Sunburst')
  const [scores, setScores] = useState(initialScores)
  const total = scores.reduce((sum, score) => sum + score, 0)
  const Holder = designs[design]
  const [replay, setReplay] = useState(0)
  const [paused, setPaused] = useState(false)

  return <main className={table.table} aria-label="Matchbox centerpiece demo">
    <section className={styles.study} data-paused={paused}>
      <div className={styles.choices} role="group" aria-label="Holder design">
        {names.map(name => <button key={name} aria-pressed={design === name}
          onClick={() => setDesign(name)}>
          {name}
        </button>)}
      </div>
      <svg className={styles.art} viewBox="0 0 720 482" role="img"
        aria-label={`${design} holder with three flames, left to right: ${scores.map(n => (n / 10).toFixed(1)).join(', ')}`}>
        <circle cx="360" cy="232" r="203" fill="#efab1d" opacity={.03 + total / 3000 * .14}/>
        <g key={replay}>
          <SeatedMatches scores={scores} />
          <g key={design} className={styles.holder}><Holder /></g>
        </g>
      </svg>
      <div className={styles.scores}>
        {scores.map((score,i) => <label key={i}>
          <span>Match {i+1}</span>
          <strong>{(score / 10).toFixed(1)}</strong>
          <input type="range" min="0" max="1000" value={score} aria-label={`Match ${i+1} score`}
            aria-valuetext={`${(score / 10).toFixed(1)} out of 100`}
            onChange={event => {
              const value = event.currentTarget.valueAsNumber
              setScores(previous => previous.map((n,index) => index === i ? value : n))
            }} />
        </label>)}
      </div>
      <div className={styles.summary}>
        <span>Sample total <strong>{(total / 10).toFixed(1)} / 300</strong></span>
        <div className={table.controls}>
          <button onClick={() => setPaused(!paused)}>{paused ? 'Resume' : 'Pause'}</button>
          <button onClick={() => { setPaused(false); setReplay(replay + 1) }}><Icon name="clear"/>Replay</button>
        </div>
      </div>
    </section>
  </main>
}
