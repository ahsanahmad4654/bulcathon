/**
 * Tiny Web Audio synth: every sound is generated in code, so there are no audio assets or licences.
 * All sound (these effects and the ambience in ambience.ts) goes through one master bus, so mute is one switch.
 */
let ctx: AudioContext | null = null
let master: GainNode | null = null
let muted = false

export function setMuted(value: boolean) {
  muted = value
  if (ctx && master) master.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.08)
}

export function isMuted() {
  return muted
}

/** The shared context and master bus. Created on first use; browsers only allow sound after a click or key press. */
export function audio(): { ctx: AudioContext; out: AudioNode } | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
    // A gentle limiter so stacked effects and ambience never clip.
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -14
    limiter.knee.value = 8
    limiter.ratio.value = 6
    limiter.attack.value = 0.004
    limiter.release.value = 0.25
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 1
    master.connect(limiter).connect(ctx.destination)
  }
  if (ctx.state === 'suspended' && !document.hidden) void ctx.resume()
  return { ctx, out: master! }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.06, slideTo?: number) {
  const a = audio()
  if (!a || muted) return
  const { ctx: c, out } = a
  const t0 = c.currentTime + start
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
  g.gain.setValueAtTime(0, t0)
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(out)
  osc.start(t0)
  osc.stop(t0 + dur + 0.05)
}

export const sfx = {
  click: () => tone(880, 0, 0.05, 'triangle', 0.03),
  open: () => tone(520, 0, 0.09, 'sine', 0.04, 780),
  clue: () => {
    tone(660, 0, 0.12, 'sine', 0.05)
    tone(990, 0.08, 0.18, 'sine', 0.05)
  },
  error: () => {
    tone(180, 0, 0.16, 'square', 0.035)
    tone(140, 0.1, 0.22, 'square', 0.035)
  },
  unlock: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.25, 'triangle', 0.05)),
  tick: () => tone(1200, 0, 0.03, 'square', 0.02),
  start: () => {
    tone(220, 0, 0.5, 'sawtooth', 0.03, 440)
    tone(330, 0.15, 0.4, 'sine', 0.04, 660)
  },
  glitch: () => tone(90, 0, 0.18, 'sawtooth', 0.04, 40),
  escape: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.6, 'sine', 0.05)),
  timeout: () => tone(330, 0, 1.4, 'sawtooth', 0.04, 55),
}
