'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const BELL_NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]

type Graph = {
  ctx: AudioContext
  master: GainNode
  echo: GainNode
  timer: number | null
}

function buildGraph(): Graph {
  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)

  // Soft echo gives the chimes a snowy, spacious tail.
  const echo = ctx.createGain()
  const delay = ctx.createDelay(1)
  delay.delayTime.value = 0.38
  const feedback = ctx.createGain()
  feedback.gain.value = 0.38
  const damp = ctx.createBiquadFilter()
  damp.type = 'lowpass'
  damp.frequency.value = 2400
  echo.connect(delay)
  delay.connect(damp)
  damp.connect(feedback)
  feedback.connect(delay)
  damp.connect(master)

  const padFilter = ctx.createBiquadFilter()
  padFilter.type = 'lowpass'
  padFilter.frequency.value = 650
  const padGain = ctx.createGain()
  padGain.gain.value = 0.03
  padFilter.connect(padGain)
  padGain.connect(master)
  for (const freq of [130.81, 196, 261.63, 329.63]) {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = freq
    osc.detune.value = (Math.random() - 0.5) * 8
    osc.connect(padFilter)
    osc.start()
  }
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 0.07
  const lfoGain = ctx.createGain()
  lfoGain.gain.value = 0.012
  lfo.connect(lfoGain)
  lfoGain.connect(padGain.gain)
  lfo.start()

  const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noiseBuffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const noise = ctx.createBufferSource()
  noise.buffer = noiseBuffer
  noise.loop = true
  const wind = ctx.createBiquadFilter()
  wind.type = 'bandpass'
  wind.frequency.value = 500
  wind.Q.value = 0.6
  const windGain = ctx.createGain()
  windGain.gain.value = 0.014
  noise.connect(wind)
  wind.connect(windGain)
  windGain.connect(master)
  noise.start()

  return { ctx, master, echo, timer: null }
}

function chime(graph: Graph) {
  const { ctx, master, echo } = graph
  const now = ctx.currentTime
  const freq = BELL_NOTES[Math.floor(Math.random() * BELL_NOTES.length)]
  const env = ctx.createGain()
  env.gain.setValueAtTime(0.0001, now)
  env.gain.exponentialRampToValueAtTime(0.055, now + 0.01)
  env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4)
  env.connect(master)
  env.connect(echo)

  for (const [ratio, level] of [
    [1, 1],
    [2.01, 0.35],
    [3.98, 0.12],
  ] as const) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq * ratio
    g.gain.value = level
    osc.connect(g)
    g.connect(env)
    osc.start(now)
    osc.stop(now + 2.5)
  }
}

/** Procedural festive ambience (chimes, warm pad, wind). Off by default. */
export function useAmbientSound() {
  const [enabled, setEnabled] = useState(false)
  const graph = useRef<Graph | null>(null)

  const toggle = useCallback(() => {
    // Created inside the click handler so browsers allow playback.
    const g = (graph.current ??= buildGraph())
    const now = g.ctx.currentTime

    if (!enabled) {
      void g.ctx.resume()
      g.master.gain.cancelScheduledValues(now)
      g.master.gain.setValueAtTime(g.master.gain.value, now)
      g.master.gain.linearRampToValueAtTime(0.9, now + 1.2)
      g.timer = window.setInterval(() => {
        if (Math.random() < 0.55) chime(g)
      }, 520)
      setEnabled(true)
    } else {
      g.master.gain.cancelScheduledValues(now)
      g.master.gain.setValueAtTime(g.master.gain.value, now)
      g.master.gain.linearRampToValueAtTime(0, now + 0.6)
      if (g.timer !== null) window.clearInterval(g.timer)
      g.timer = null
      window.setTimeout(() => {
        if (graph.current?.timer === null) void graph.current.ctx.suspend()
      }, 700)
      setEnabled(false)
    }
  }, [enabled])

  useEffect(() => {
    return () => {
      const g = graph.current
      if (!g) return
      if (g.timer !== null) window.clearInterval(g.timer)
      void g.ctx.close()
      graph.current = null
    }
  }, [])

  return { enabled, toggle }
}
