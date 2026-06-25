'use client'

import { useEffect, useRef, useState } from 'react'

// Playful, looping chiptune generated entirely with the Web Audio API —
// no audio asset required. Toggle on/off from the header.

// Cheerful bouncy lead melody (Hz), 0 = rest. 16 eighth-notes per loop.
const LEAD = [
  523.25, 659.25, 783.99, 659.25,   // C5 E5 G5 E5
  698.46, 880.00, 783.99, 659.25,   // F5 A5 G5 E5
  587.33, 698.46, 880.00, 698.46,   // D5 F5 A5 F5
  783.99, 659.25, 587.33, 523.25,   // G5 E5 D5 C5
]
// Simple walking bass — one note per beat (every 4 eighths)
const BASS = [130.81, 174.61, 146.83, 196.00] // C3 F3 D3 G3

const STEP = 0.16 // seconds per eighth-note (~94 BPM, relaxed/playful)

export function BackgroundMusic() {
  const [on, setOn] = useState(false)
  const ctxRef = useRef<AudioContext | null>(null)
  const masterRef = useRef<GainNode | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const stepRef = useRef(0)
  const nextTimeRef = useRef(0)

  const playNote = (freq: number, time: number, dur: number, type: OscillatorType, peak: number) => {
    const ctx = ctxRef.current!
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    // soft pluck envelope
    g.gain.setValueAtTime(0.0001, time)
    g.gain.exponentialRampToValueAtTime(peak, time + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur)
    osc.connect(g)
    g.connect(masterRef.current!)
    osc.start(time)
    osc.stop(time + dur + 0.02)
  }

  const stop = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null }
    const ctx = ctxRef.current
    if (ctx) { ctx.close().catch(() => {}); ctxRef.current = null; masterRef.current = null }
    stepRef.current = 0
  }

  const start = () => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AC()
    ctxRef.current = ctx
    const master = ctx.createGain()
    master.gain.value = 0.07 // quiet — it's background
    master.connect(ctx.destination)
    masterRef.current = master
    nextTimeRef.current = ctx.currentTime + 0.1

    // Lookahead scheduler
    timerRef.current = setInterval(() => {
      const c = ctxRef.current
      if (!c) return
      while (nextTimeRef.current < c.currentTime + 0.2) {
        const i = stepRef.current % LEAD.length
        const t = nextTimeRef.current
        const lead = LEAD[i]
        if (lead) playNote(lead, t, STEP * 0.9, 'square', 0.5)
        if (i % 4 === 0) {
          playNote(BASS[(i / 4) % BASS.length], t, STEP * 3.6, 'triangle', 0.7)
        }
        nextTimeRef.current += STEP
        stepRef.current += 1
      }
    }, 30)
  }

  const toggle = () => {
    if (on) { stop(); setOn(false) }
    else { start(); setOn(true) }
  }

  useEffect(() => () => stop(), [])

  return (
    <button
      onClick={toggle}
      aria-label={on ? 'Mute music' : 'Play music'}
      title={on ? 'Mute music' : 'Play music'}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        height: 22, padding: '0 9px',
        background: on ? '#111' : '#fff',
        color: on ? '#fff' : '#888',
        border: '1px solid #dcdcdc',
        borderRadius: 2,
        cursor: 'pointer',
        fontFamily: 'inherit',
        fontSize: 9, letterSpacing: '0.08em',
      }}
    >
      <span style={{ fontSize: 11, lineHeight: 1 }}>{on ? '♪' : '♪'}</span>
      <span>{on ? 'MUSIC ON' : 'MUSIC'}</span>
    </button>
  )
}
