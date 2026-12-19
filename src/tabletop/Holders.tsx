import { Match } from './Strike'
import styles from './Centerpiece.module.css'

// Shared positions for the three sockets and match heads.
const centres = [170, 360, 550] as const

export function SeatedMatches({ scores }: { scores: readonly number[] }) {
  return centres.map((x,i) => <g key={x} transform={`translate(${x} 224)`}>
    <g data-seat="" className={styles.arrival} style={{ animationDelay: `${.18 + i * .11}s` }}>
      <Match tenths={scores[i] ?? 0} lit seated />
    </g>
  </g>)
}

const mustard = '#dfa328'
const orange = '#c94921'
const olive = '#485126'
const ink = '#30362a'
const teal = '#27625a'

export function Sunburst() {
  return <>
    <rect x="279" y="406" width="162" height="14" rx="7" fill={orange}/>
    <path fill={orange} d="M118 306H602C563 450 157 450 118 306Z"/>
    <path fill={mustard} d="M292 306H428A68 68 0 0 1 292 306Z"/>
    {centres.map(x => <rect key={x} x={x-17} y="293" width="34" height="15" rx="3" fill={mustard}/>)}
  </>
}

export function Grove() {
  return <>
    <path d="M360 441V317M360 426C331 371 170 405 170 313M360 426C389 371 550 405 550 313"
      stroke={olive} strokeWidth="14" fill="none"/>
    <path fill={olive} d="M300 388Q238 383 233 325Q292 333 300 388M420 388Q482 383 487 325Q428 333 420 388"/>
    {centres.map(x => <path key={x} transform={`translate(${x} 295)`}
      fill={orange} d="M-31 0H31Q28 34 0 34Q-28 34-31 0"/>)}
    <path fill={olive} d="M272 450Q360 422 448 450V457H272Z"/>
  </>
}

export function Atomic() {
  return <>
    <path fill="none" stroke={ink} strokeWidth="8" strokeLinejoin="round"
      d="M170 315L360 413L550 315M360 413V315"/>
    <path fill={teal} d="M217 435C245 397 359 392 459 425C527 448 445 465 374 449C281 428 190 468 217 435Z"/>
    {centres.map((x,i) => <g key={x} transform={`translate(${x} 305) rotate(${(1-i)*8})`}>
      <path fill={i === 1 ? mustard : teal} d="M-48 -4H48Q0 38-48-4"/>
    </g>)}
  </>
}
