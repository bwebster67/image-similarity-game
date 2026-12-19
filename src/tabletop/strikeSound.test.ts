import { expect, test } from 'vitest'
import { strikeSamples } from './strikeSound'

test.each([44100, 48000])('strike at %i Hz has a textured attack and a quiet tail', rate => {
  let seed = 17
  const samples = strikeSamples(rate, () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  })
  const energy = (start: number, end: number) => {
    const segment = samples.slice(start * rate, end * rate)
    return segment.reduce((sum, value) => sum + value * value, 0) / segment.length
  }
  expect(samples.every(sample => Math.abs(sample) < 1)).toBe(true)
  expect(energy(.02,.09)).toBeGreaterThan(.0001)
  expect(energy(.094,.12)).toBeGreaterThan(energy(.25,.35))
  expect(energy(.25,.35)).toBeGreaterThan(energy(.6,.75) * 10)
})
