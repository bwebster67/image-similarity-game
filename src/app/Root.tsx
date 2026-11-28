import { useEffect, useRef, useState } from 'react'
import { App } from './App'
import { loadLocalLibrary, LocalLibraryUnavailable } from '../data/localLibrary'
import type { RealLibraryInfo } from '../data/localLibrary'
import type { PuzzleRepository } from '../data/puzzleRepository'

type Source = { status: 'loading' } | { status: 'fixture' } |
  { status: 'real'; repository: PuzzleRepository; info: RealLibraryInfo } | { status: 'error'; message: string }

export function Root({ mode = 'auto' }: { mode?: 'auto' | 'real' | 'fixture' }) {
  const [source, setSource] = useState<Source>(() => mode === 'fixture' ? { status: 'fixture' } : { status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const errorTitle = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (source.status === 'error') errorTitle.current?.focus() }, [source.status])
  useEffect(() => {
    let active = true
    if (mode === 'fixture') return
    loadLocalLibrary().then((library) => {
      if (active) setSource({ status: 'real', ...library })
    }, (error: unknown) => {
      if (active) setSource(mode === 'auto' && error instanceof LocalLibraryUnavailable ? { status: 'fixture' } :
        { status: 'error', message: error instanceof Error ? error.message : 'Real-photo puzzles could not be loaded.' })
    })
    return () => { active = false }
  }, [mode, attempt])
  return <>
    <nav aria-label="Puzzle collection" className="collection-switch">
      <a href="?mode=real" aria-current={source.status === 'real' ? 'page' : undefined}>Real photos</a>
      <a href="?mode=fixture" aria-current={source.status === 'fixture' ? 'page' : undefined}>Synthetic demo</a>
    </nav>
    {source.status === 'loading' ? <main><p role="status">Loading puzzle library…</p></main> : source.status === 'error' ?
      <main><h1 ref={errorTitle} tabIndex={-1}>Real-photo puzzles unavailable</h1><p role="alert">{source.message}</p>
        <button onClick={() => { setSource({ status: 'loading' }); setAttempt((value) => value + 1) }}>Retry real puzzles</button>
        <p>You can use the synthetic demo while the local library is unavailable.</p></main> :
      source.status === 'real' ? <App repository={source.repository} dataInfo={source.info} /> : <App />}
  </>
}
