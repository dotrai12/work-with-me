import { useSyncExternalStore } from 'react'

/**
 * Little messenger sounds, synthesized with Web Audio so there are no files to load.
 * Browsers only allow audio after the person has tapped or typed, so sounds before that are skipped
 * (not queued up to play all at once later).
 */
export type SoundName = 'receive' | 'send' | 'tap' | 'skip' | 'open' | 'levelUp' | 'notify'

const KEY = 'wwm-sound'
let ctx: AudioContext | null = null
let out: GainNode | null = null
let enabled = readEnabled()
const listeners = new Set<() => void>()
const lastPlayed: Partial<Record<SoundName, number>> = {}

function readEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

/** Creates or wakes the audio context. Only called from a tap or key press, which browsers require. */
function unlock() {
  if (typeof window === 'undefined') return
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx = new AC()
    out = ctx.createGain()
    out.gain.value = 0.32
    out.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock, { capture: true })
  window.addEventListener('keydown', unlock, { capture: true })
}

interface Tone {
  freq: number
  /** Glide to this pitch over the tone's length. */
  to?: number
  type?: OscillatorType
  at?: number
  dur: number
  vol?: number
}

function tone(c: AudioContext, dest: AudioNode, { freq, to, type = 'sine', at = 0, dur, vol = 0.5 }: Tone) {
  const t0 = c.currentTime + at
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(dest)
  osc.start(t0)
  osc.stop(t0 + dur + 0.03)
}

const SOUNDS: Record<SoundName, Tone[]> = {
  // A bright two-note "ding-ding" for a new message.
  receive: [
    { freq: 988, dur: 0.16, vol: 0.45 },
    { freq: 1976, type: 'triangle', dur: 0.1, vol: 0.08 },
    { freq: 1319, at: 0.085, dur: 0.32, vol: 0.42 },
    { freq: 2637, type: 'triangle', at: 0.085, dur: 0.14, vol: 0.06 },
  ],
  // A rising "bloop" when the person sends a reply.
  send: [
    { freq: 420, to: 980, dur: 0.12, vol: 0.4 },
    { freq: 840, to: 1960, type: 'triangle', dur: 0.08, vol: 0.06 },
  ],
  // A tiny click for picking an option.
  tap: [{ freq: 1700, to: 900, type: 'triangle', dur: 0.045, vol: 0.22 }],
  // A soft falling blip for skipping.
  skip: [{ freq: 700, to: 420, dur: 0.12, vol: 0.3 }],
  // The "buddy signed on" chime: a quick rising arpeggio.
  open: [523, 659, 784, 1047].map((freq, i) => ({ freq, type: 'triangle' as const, at: i * 0.07, dur: 0.26, vol: 0.3 })),
  // A "knock-knock" for a new message from someone else: two quick low-high pops.
  notify: [
    { freq: 660, type: 'triangle', dur: 0.09, vol: 0.4 },
    { freq: 1320, type: 'sine', at: 0.13, dur: 0.18, vol: 0.38 },
    { freq: 1760, type: 'triangle', at: 0.13, dur: 0.1, vol: 0.06 },
  ],
  // A little fanfare for clearing a level.
  levelUp: [
    ...[523, 659, 784, 1047, 1319].map((freq, i) => ({ freq, type: 'triangle' as const, at: i * 0.075, dur: 0.22, vol: 0.28 })),
    ...[1047, 1319, 1568].map((freq) => ({ freq, at: 0.4, dur: 0.7, vol: 0.18 })),
  ],
}

export function playSound(name: SoundName) {
  if (!enabled || !ctx || !out || ctx.state !== 'running') return
  // Don't stack the same sound when two things fire at once.
  const now = performance.now()
  if (now - (lastPlayed[name] ?? -Infinity) < 70) return
  lastPlayed[name] = now
  for (const t of SOUNDS[name]) tone(ctx, out, t)
}

export function isSoundOn() {
  return enabled
}

export function setSoundOn(on: boolean) {
  enabled = on
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // Private mode: the setting just lasts for this visit.
  }
  listeners.forEach((l) => l())
  if (on) {
    unlock()
    playSound('tap')
  }
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useSoundOn(): boolean {
  return useSyncExternalStore(subscribe, isSoundOn, () => true)
}
