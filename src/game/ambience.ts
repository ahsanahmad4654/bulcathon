/**
 * The haunting: a horror soundscape generated live with Web Audio. No audio files, no licences.
 *
 *   lobby    Start page. A low drone, wind through an empty house, now and then a music box winding down.
 *   hunt     The clock is running. Everything tightens as time drains: the drone opens up, the wind rises,
 *            things knock and whisper more often, a heartbeat starts at 2:00 and races to the end,
 *            and in the last 30 seconds a thin ringing joins it.
 *   escaped  Everything lets go and fades to silence.
 *   timeout  The heartbeat flatlines and the drone sinks into a low rumble that stays.
 *
 * Every layer goes through the shared master bus in sfx.ts, so the mute button silences it too.
 */
import { TOTAL_MS } from './content'
import { audio } from './sfx'

export type Mood = 'lobby' | 'hunt' | 'escaped' | 'timeout'

type Rig = {
  ctx: AudioContext
  bus: GainNode
  verb: ConvolverNode
  drone: GainNode
  droneFilter: BiquadFilterNode
  droneOscs: OscillatorNode[]
  wind: GainNode
  ring: GainNode
  noise: AudioBuffer
}

let rig: Rig | null = null
let mood: Mood | null = null
let hidden = false
/** Midnight theme: horror off. Softer, and nothing jumps out. */
let calm = false
/** 0 = calm, 1 = the last second. */
let tension = 0
let remainingSec = TOTAL_MS / 1000
let beatTimer: number | undefined
let beating = false
let eventTimer: number | undefined
let settleTimer: number | undefined

const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo)
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)]

/* ───────────── Building the rig ───────────── */

function noiseBuffer(ctx: AudioContext, seconds: number, brown: boolean): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
  const d = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    const white = Math.random() * 2 - 1
    if (brown) {
      last = (last + 0.02 * white) / 1.02
      d[i] = last * 3.5
    } else d[i] = white
  }
  return buf
}

/** A long, dark room: decaying stereo noise as the impulse response. */
function roomImpulse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds)
  const buf = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
  }
  return buf
}

function lfo(ctx: AudioContext, rate: number, depth: number, target: AudioParam, type: OscillatorType = 'sine') {
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.value = rate
  g.gain.value = depth
  osc.connect(g).connect(target)
  osc.start()
  return osc
}

function build(): Rig | null {
  const a = audio()
  if (!a) return null
  const { ctx, out } = a

  const bus = ctx.createGain()
  bus.gain.value = 0
  bus.connect(out)

  const verb = ctx.createConvolver()
  verb.buffer = roomImpulse(ctx, 4, 2.6)
  const wet = ctx.createGain()
  wet.gain.value = 0.85
  verb.connect(wet).connect(bus)

  // The drone: two beating saws on A1, a sub octave and a tritone above. A slow filter breathes over it.
  const droneFilter = ctx.createBiquadFilter()
  droneFilter.type = 'lowpass'
  droneFilter.frequency.value = 200
  droneFilter.Q.value = 7
  const drone = ctx.createGain()
  drone.gain.value = 0
  droneFilter.connect(drone)
  drone.connect(bus)
  const droneSend = ctx.createGain()
  droneSend.gain.value = 0.35
  drone.connect(droneSend).connect(verb)
  const droneOscs = (
    [
      [55, 'sawtooth', 0.5],
      [55.37, 'sawtooth', 0.5],
      [27.5, 'sine', 0.9],
      [77.78, 'triangle', 0.25],
    ] as const
  ).map(([freq, type, level]) => {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    g.gain.value = level
    osc.connect(g).connect(droneFilter)
    osc.start()
    return osc
  })
  lfo(ctx, 0.06, 90, droneFilter.frequency)
  lfo(ctx, 0.11, 0.25, droneOscs[3].detune)

  // Wind through an empty house: brown noise in a wandering band, drifting left and right.
  const noise = noiseBuffer(ctx, 3, false)
  const windSrc = ctx.createBufferSource()
  windSrc.buffer = noiseBuffer(ctx, 6, true)
  windSrc.loop = true
  const windBand = ctx.createBiquadFilter()
  windBand.type = 'bandpass'
  windBand.frequency.value = 420
  windBand.Q.value = 1.4
  const wind = ctx.createGain()
  wind.gain.value = 0
  const windPan = ctx.createStereoPanner()
  windSrc.connect(windBand).connect(wind).connect(windPan).connect(bus)
  lfo(ctx, 0.045, 260, windBand.frequency)
  lfo(ctx, 0.031, 0.7, windPan.pan)
  windSrc.start()

  // The ringing in your ears near the end: a thin tone with a nervous wobble.
  const ringOsc = ctx.createOscillator()
  ringOsc.frequency.value = 2637
  const ring = ctx.createGain()
  ring.gain.value = 0
  ringOsc.connect(ring).connect(bus)
  lfo(ctx, 5.5, 9, ringOsc.frequency)
  ringOsc.start()

  return { ctx, bus, verb, drone, droneFilter, droneOscs, wind, ring, noise }
}

/* ───────────── One-shot events ───────────── */

/** An envelope gain: up in `attack`, held, then down over `release`. */
function envelope(r: Rig, at: number, peak: number, attack: number, hold: number, release: number) {
  const g = r.ctx.createGain()
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(peak, at + attack)
  g.gain.setValueAtTime(peak, at + attack + hold)
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release)
  return g
}

/** Send a node mostly into the room, a little dry, from somewhere in the stereo field. */
function place(r: Rig, node: AudioNode, dry: number, pan = rand(-0.8, 0.8)) {
  const p = r.ctx.createStereoPanner()
  p.pan.value = pan
  const d = r.ctx.createGain()
  d.gain.value = dry
  node.connect(p)
  p.connect(d).connect(r.bus)
  p.connect(r.verb)
}

function heartbeat(r: Rig, at: number, gap: number, level: number) {
  for (const [offset, amp] of [
    [0, 1],
    [gap, 0.7],
  ] as const) {
    const t = at + offset
    const osc = r.ctx.createOscillator()
    osc.frequency.setValueAtTime(62, t)
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.16)
    const g = envelope(r, t, level * amp, 0.008, 0.02, 0.2)
    const lp = r.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 150
    osc.connect(lp).connect(g).connect(r.bus)
    osc.start(t)
    osc.stop(t + 0.3)
  }
}

/** Hushed voices: bursts of breathy noise moving through speech-like formants. */
function whisper(r: Rig, at: number, level = 0.05) {
  const src = r.ctx.createBufferSource()
  src.buffer = r.noise
  src.loop = true
  const band = r.ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 5
  const hp = r.ctx.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 600
  const g = r.ctx.createGain()
  g.gain.setValueAtTime(0, at)
  let t = at
  const syllables = Math.floor(rand(5, 12))
  for (let i = 0; i < syllables; i++) {
    const len = rand(0.07, 0.17)
    band.frequency.setValueAtTime(rand(900, 3200), t)
    g.gain.linearRampToValueAtTime(level * rand(0.5, 1), t + len * 0.3)
    g.gain.linearRampToValueAtTime(0, t + len)
    t += len + rand(0.01, 0.09)
  }
  src.connect(hp).connect(band).connect(g)
  place(r, g, 0.4)
  src.start(at)
  src.stop(t + 0.1)
}

/** An old music box, out of tune, winding down. */
function musicBox(r: Rig, at: number) {
  const scale = [440, 466.2, 523.3, 622.3, 659.3, 698.5, 830.6, 880]
  const notes = Math.floor(rand(4, 7))
  let t = at
  let gap = rand(0.38, 0.5)
  const out = r.ctx.createGain()
  out.gain.value = 1
  place(r, out, 0.25)
  for (let i = 0; i < notes; i++) {
    const f = pick(scale) * (1 + rand(-0.012, 0.012))
    for (const [mult, amp, type] of [
      [1, 0.022, 'triangle'],
      [2.01, 0.008, 'sine'],
    ] as const) {
      const osc = r.ctx.createOscillator()
      osc.type = type
      osc.frequency.value = f * mult
      const g = envelope(r, t, amp, 0.004, 0, 1.6)
      osc.connect(g).connect(out)
      osc.start(t)
      osc.stop(t + 1.7)
    }
    t += gap
    gap *= rand(1.08, 1.22)
  }
}

/** A door somewhere slowly opening: a slow pulse train ringing a tight resonance. */
function creak(r: Rig, at: number) {
  const dur = rand(1.4, 2.6)
  const osc = r.ctx.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(rand(14, 22), at)
  for (let i = 1; i <= 4; i++) osc.frequency.linearRampToValueAtTime(rand(12, 48), at + (dur * i) / 4)
  const band = r.ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 18
  band.frequency.setValueAtTime(rand(700, 1100), at)
  band.frequency.linearRampToValueAtTime(rand(500, 1300), at + dur)
  const g = envelope(r, at, 0.11, dur * 0.3, dur * 0.4, dur * 0.3)
  osc.connect(band).connect(g)
  place(r, g, 0.3)
  osc.start(at)
  osc.stop(at + dur + 0.1)
}

/** Three knocks from behind a wall. */
function knock(r: Rig, at: number) {
  const count = pick([2, 3, 3, 4])
  for (let i = 0; i < count; i++) {
    const t = at + i * rand(0.2, 0.28)
    const osc = r.ctx.createOscillator()
    osc.frequency.setValueAtTime(110, t)
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.08)
    const g = envelope(r, t, 0.09, 0.003, 0, 0.14)
    const lp = r.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 400
    osc.connect(lp).connect(g)
    place(r, g, 0.25, -0.6 + Math.random() * 0.3)
    osc.start(t)
    osc.stop(t + 0.2)
  }
}

/** A dissonant cluster that swells out of the dark and sinks back. */
function swell(r: Rig, at: number) {
  const root = pick([110, 98, 123.5])
  const g = envelope(r, at, 0.03, 2.6, 0.8, 3.2)
  place(r, g, 0.3, 0)
  for (const ratio of [1, 1.059, 1.414, 2.12]) {
    const osc = r.ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = root * ratio
    osc.detune.setValueAtTime(0, at)
    osc.detune.linearRampToValueAtTime(rand(-30, -10), at + 6.6)
    osc.connect(g)
    osc.start(at)
    osc.stop(at + 6.8)
  }
}

/** Something rushing closer, then cut dead. */
function riser(r: Rig, at: number) {
  const dur = rand(1.8, 2.6)
  const src = r.ctx.createBufferSource()
  src.buffer = r.noise
  src.loop = true
  const hp = r.ctx.createBiquadFilter()
  hp.type = 'bandpass'
  hp.Q.value = 2
  hp.frequency.setValueAtTime(300, at)
  hp.frequency.exponentialRampToValueAtTime(4200, at + dur)
  const g = r.ctx.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(0.06, at + dur)
  g.gain.linearRampToValueAtTime(0, at + dur + 0.02)
  src.connect(hp).connect(g)
  place(r, g, 0.8, 0)
  src.start(at)
  src.stop(at + dur + 0.05)
  boom(r, at + dur + 0.02, 0.12)
}

/** A deep hit that fills the room. */
function boom(r: Rig, at: number, level = 0.16) {
  const osc = r.ctx.createOscillator()
  osc.frequency.setValueAtTime(70, at)
  osc.frequency.exponentialRampToValueAtTime(28, at + 1.4)
  const g = envelope(r, at, level, 0.01, 0.1, 1.6)
  osc.connect(g)
  place(r, g, 0.9, 0)
  osc.start(at)
  osc.stop(at + 1.8)
}

/* ───────────── Scheduling ───────────── */

const live = () => rig !== null && !hidden && rig.ctx.state === 'running'

function bpm(): number | null {
  if (mood !== 'hunt' || remainingSec > 120) return null
  // 2:00 → 58 bpm, 1:00 → 84, 0:30 → 104, 0:00 → 138.
  if (remainingSec > 60) return 58 + ((120 - remainingSec) / 60) * 26
  if (remainingSec > 30) return 84 + ((60 - remainingSec) / 30) * 20
  return 104 + ((30 - remainingSec) / 30) * 34
}

function scheduleBeat() {
  window.clearTimeout(beatTimer)
  const rate = bpm()
  beating = rate !== null
  if (rate === null) return
  const interval = 60 / rate
  if (live()) {
    const level = remainingSec > 60 ? 0.16 : remainingSec > 30 ? 0.22 : 0.28
    heartbeat(rig!, rig!.ctx.currentTime + 0.03, Math.min(0.28, interval * 0.32), level)
  }
  beatTimer = window.setTimeout(scheduleBeat, interval * 1000)
}

function scheduleEvent(first = false) {
  window.clearTimeout(eventTimer)
  if (mood !== 'lobby' && mood !== 'hunt') return
  const base = mood === 'lobby' ? 15 : 18 - tension * 12
  const delay = first ? rand(3, 6) : base * rand(0.6, 1.4)
  eventTimer = window.setTimeout(() => {
    if (live()) {
      const r = rig!
      const at = r.ctx.currentTime + 0.05
      const pool: ((r: Rig, at: number) => void)[] = calm
        ? [musicBox, swell, swell]
        : mood === 'lobby'
          ? [musicBox, musicBox, musicBox, swell, swell, creak, whisper]
          : [whisper, whisper, whisper, creak, creak, knock, knock, swell, swell, musicBox]
      if (!calm && mood === 'hunt' && tension > 0.55) pool.push(riser, riser, whisper)
      pick(pool)(r, at)
    }
    scheduleEvent()
  }, delay * 1000)
}

function ramp(param: AudioParam, value: number, seconds: number) {
  if (!rig) return
  const now = rig.ctx.currentTime
  param.cancelScheduledValues(now)
  param.setValueAtTime(param.value, now)
  param.linearRampToValueAtTime(value, now + seconds)
}

/** Sets every continuous layer for the current mood and tension. */
function applyLayers(seconds: number) {
  if (!rig) return
  const r = rig
  if (mood === 'lobby' || mood === 'hunt') {
    const t = mood === 'lobby' ? 0 : tension
    ramp(r.bus.gain, hidden ? 0 : calm ? 0.45 : 1, seconds)
    ramp(r.drone.gain, mood === 'lobby' ? 0.05 : 0.06 + 0.05 * t, seconds)
    ramp(r.droneFilter.frequency, 180 + 720 * Math.pow(t, 1.6), seconds)
    ramp(r.wind.gain, mood === 'lobby' ? 0.05 : 0.05 + 0.06 * t, seconds)
    const ring = mood === 'hunt' && remainingSec <= 30 ? 0.004 + ((30 - remainingSec) / 30) * 0.01 : 0
    ramp(r.ring.gain, ring, seconds)
    for (const osc of r.droneOscs) ramp(osc.detune, 0, seconds)
  } else if (mood === 'escaped') {
    ramp(r.bus.gain, 0, 2.5)
    ramp(r.ring.gain, 0, 0.3)
  } else if (mood === 'timeout') {
    // Flatline, then the floor gives way: the drone sinks an octave into a low rumble.
    const at = r.ctx.currentTime + 0.05
    const osc = r.ctx.createOscillator()
    osc.frequency.value = 880
    const g = envelope(r, at, 0.025, 0.02, 2.2, 1.4)
    osc.connect(g).connect(r.bus)
    osc.start(at)
    osc.stop(at + 3.8)
    ramp(r.ring.gain, 0, 0.1)
    ramp(r.bus.gain, hidden ? 0 : 1, 0.2)
    ramp(r.drone.gain, 0.1, 3)
    ramp(r.droneFilter.frequency, 110, 5)
    ramp(r.wind.gain, 0.07, 4)
    for (const osc of r.droneOscs) ramp(osc.detune, -1200, 6)
    boom(r, at + 2.4, 0.14)
    window.clearTimeout(settleTimer)
    settleTimer = window.setTimeout(() => {
      if (mood === 'timeout' && rig) {
        ramp(rig.drone.gain, 0.05, 6)
        ramp(rig.wind.gain, 0.04, 6)
      }
    }, 8000)
  }
}

/* ───────────── Public API ───────────── */

export const ambience = {
  /** Call from inside a click or key press: browsers only start audio after a gesture. Safe to call again. */
  arm(initial: Mood) {
    if (rig) {
      audio() // resumes a suspended context
      return
    }
    rig = build()
    if (!rig) return
    // The mood may have been set before there was sound; apply it now.
    const current = mood ?? initial
    mood = null
    ambience.setMood(current)
  },

  get armed() {
    return rig !== null
  },

  setMood(next: Mood) {
    if (mood === next || !rig) {
      mood = next
      return
    }
    mood = next
    window.clearTimeout(settleTimer)
    if (next === 'lobby') {
      tension = 0
      remainingSec = TOTAL_MS / 1000
    }
    applyLayers(next === 'lobby' ? 3 : 1.5)
    scheduleEvent(true)
    scheduleBeat()
  },

  /** Called about once a second while the clock runs. */
  update(remainingMs: number, level: number) {
    remainingSec = remainingMs / 1000
    const timeFrac = 1 - remainingMs / TOTAL_MS
    tension = Math.min(1, timeFrac * 0.85 + (level - 1) * 0.08)
    if (mood !== 'hunt') return
    applyLayers(1)
    // The heartbeat keeps its own rhythm; this starts it once the clock reaches 2:00.
    if (!beating && bpm() !== null) scheduleBeat()
  },

  setCalm(value: boolean) {
    if (calm === value) return
    calm = value
    if (mood === 'lobby' || mood === 'hunt') applyLayers(1.5)
  },

  /** The house reacts to what the player does. */
  react(kind: 'wrong' | 'unlock') {
    if (!live() || mood !== 'hunt' || calm) return
    const at = rig!.ctx.currentTime
    if (kind === 'wrong') whisper(rig!, at + 0.35, 0.07)
    else boom(rig!, at + 0.05, 0.13)
  },

  /** Fade out while the tab is hidden; nothing piles up in the background. */
  setHidden(value: boolean) {
    hidden = value
    if (!rig) return
    if (value) ramp(rig.bus.gain, 0, 0.3)
    else {
      audio()
      if (mood === 'lobby' || mood === 'hunt' || mood === 'timeout') ramp(rig.bus.gain, calm ? 0.45 : 1, 1.2)
    }
  },
}
