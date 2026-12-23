/** Short key sounds made in the browser, so nothing is downloaded. */

let audio: AudioContext | null = null

function context(): AudioContext | null {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    return audio
  } catch {
    return null
  }
}

function tone(from: number, to: number, seconds: number, volume: number, delay = 0, type: OscillatorType = 'triangle') {
  const ctx = context()
  if (!ctx) return
  const at = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + seconds)
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
  osc.connect(gain).connect(ctx.destination)
  osc.start(at)
  osc.stop(at + seconds)
}

/** A soft pop for a right key, a lower thud for a wrong one. */
export function playKey(right: boolean): void {
  if (right) tone(520 + Math.random() * 90, 180, 0.055, 0.13)
  else tone(170, 85, 0.13, 0.2, 0, 'square')
}

/** Three rising notes for a new key, a new best or a pass. */
export function playCheer(): void {
  tone(523, 523, 0.16, 0.14)
  tone(659, 659, 0.16, 0.14, 0.1)
  tone(784, 784, 0.34, 0.14, 0.2)
}
