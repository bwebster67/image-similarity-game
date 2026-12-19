import { useEffect, useRef, useState } from 'react'
import { strikeSamples } from './strikeSound'

export function useWoodClick() {
  const audio = useRef<AudioContext | null>(null)
  const playing = useRef<AudioBufferSourceNode | null>(null)
  const [enabled, setEnabled] = useState(false)
  useEffect(() => () => { void audio.current?.close() }, [])

  function click(frequency: number) {
    const context = audio.current
    if (!context || context.state !== 'running') return
    const tone = context.createOscillator()
    const gain = context.createGain()
    const start = context.currentTime
    tone.type = 'triangle'
    tone.frequency.setValueAtTime(frequency, start)
    tone.frequency.exponentialRampToValueAtTime(frequency / 2, start + .04)
    gain.gain.setValueAtTime(.095, start)
    gain.gain.exponentialRampToValueAtTime(.0001, start + .055)
    tone.connect(gain).connect(context.destination)
    tone.start()
    tone.stop(start + .06)
  }

  async function toggle() {
    if (enabled) { playing.current?.stop(); setEnabled(false); return }
    try {
      audio.current ??= new AudioContext()
      await audio.current.resume()
      setEnabled(true)
      click(750)
    } catch { setEnabled(false) }
  }
  function strike() {
    const context = audio.current
    if (!enabled || !context || context.state !== 'running') return
    const samples = strikeSamples(context.sampleRate, Math.random)
    const noise = context.createBuffer(1, samples.length, context.sampleRate)
    noise.getChannelData(0).set(samples)
    playing.current?.stop()
    const source = context.createBufferSource()
    playing.current = source
    source.buffer = noise
    source.connect(context.destination)
    source.start()
  }
  return { enabled, toggle, click, strike }
}
