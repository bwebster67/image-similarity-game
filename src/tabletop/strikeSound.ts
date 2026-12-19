// A short dry scrape, a sharp catch and a much softer rush of air.
// Synthesise at the output sample rate so the sound works offline.
export function strikeSamples(rate: number, random: () => number) {
  const samples = new Float32Array(Math.round(rate * .76))
  const noise = () => 2 * random() - 1
  const smoothing = (hz: number) => 1 - Math.exp(-2 * Math.PI * hz / rate)
  const treble = smoothing(6600)
  const mid = smoothing(1450)
  const bass = smoothing(380)
  let bright = 0, body = 0, air = 0
  let grain = 0
  const grainDecay = Math.exp(-1 / (.0017 * rate))
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate
    const white = noise()
    bright += treble * (white - bright)
    body += mid * (white - body)
    air += bass * (white - air)
    // Irregular pressure peaks give the striker its gritty texture.
    if (t < .122) {
      grain *= grainDecay
      if (random() < (260 + 2400 * t) / rate) grain = .3 + random()
      const pressure = Math.sin(Math.PI * t / .122)
      samples[i] = (bright - body) * (.05 + .21 * grain) * pressure
    }
    const age = t - .094
    if (age >= 0) {
      const catchPop = .36 * Math.exp(-age * 145) * (bright - air)
      const swell = (1 - Math.exp(-age * 47)) * Math.exp(-age * 7.4)
      const hiss = .14 * Math.exp(-age * 14) * bright
      samples[i] = (samples[i] ?? 0) + catchPop + swell * (air * .79 + body * .16 + hiss)
    }
  }
  // Flecks of ignition crackle, thinning out as the flame settles.
  for (const onset of [.099, .108, .124, .163, .232, .377]) {
    const start = Math.floor(rate * onset)
    for (let j = 0; j < rate * .009; j++) {
      samples[start + j] = (samples[start + j] ?? 0) + noise() * .23 * Math.exp(-j * 850 / rate - onset * 5)
    }
  }
  return samples
}
