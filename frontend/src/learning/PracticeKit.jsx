import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

const shapes = {
  Open: [0, 0, 0, 0, 0, 0],
  D: [null, null, 0, 2, 3, 2],
  A: [null, 0, 2, 2, 2, 0],
}
const tuning = [40, 45, 50, 55, 59, 64]
const pitches = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
const drums = ['Kick', 'Snare L', 'Snare R', 'Hi-hat', 'Tom']
const techniques = ['Pick', 'Hammer-on', 'Bend', 'Vibrato']

function tone(ctx, freq, mode, delay = 0) {
  const start = ctx.currentTime + delay
  const drum = drums.includes(mode)
  const length = drum ? (mode === 'Hi-hat' ? 0.09 : 0.32) : 1.6
  const amp = ctx.createGain()
  amp.connect(ctx.destination)
  amp.gain.setValueAtTime(drum ? 0.42 : 0.115, start)
  amp.gain.exponentialRampToValueAtTime(0.0001, start + length)
  if (mode === 'Hi-hat' || mode.startsWith('Snare')) {
    const noise = ctx.createBufferSource()
    noise.buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * length),
      ctx.sampleRate,
    )
    const samples = noise.buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const filter = ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = mode === 'Hi-hat' ? 6500 : 1200
    noise.connect(filter).connect(amp)
    noise.start(start)
    if (mode === 'Hi-hat') return
  }
  const osc = ctx.createOscillator()
  osc.type = drum ? 'sine' : 'triangle'
  osc.frequency.setValueAtTime(freq, start)
  if (drum) osc.frequency.exponentialRampToValueAtTime(freq * 0.35, start + 0.1)
  if (mode === 'Hammer-on') osc.detune.setValueAtTime(200, start + 0.18)
  if (mode === 'Bend') {
    osc.detune.setValueAtTime(0, start + 0.08)
    osc.detune.linearRampToValueAtTime(200, start + 0.42)
  }
  if (mode === 'Vibrato') {
    const lfo = ctx.createOscillator()
    const depth = ctx.createGain()
    depth.gain.value = 27
    lfo.frequency.value = 5
    lfo.connect(depth).connect(osc.detune)
    lfo.start(start)
    lfo.stop(start + length)
  }
  osc.connect(amp)
  osc.start(start)
  osc.stop(start + length)
}

export default function PracticeKit({ instrument }) {
  const { t } = useTranslation()
  const guitar = instrument === 'guitar'
  const [shape, setShape] = useState('Open')
  const [mode, setMode] = useState('Pick')
  const [error, setError] = useState('')
  const context = useRef(null)
  const keys = guitar ? '123456' : 'asdfg'
  const notes = shapes[shape].map((f, i) => (f === null ? null : tuning[i] + f))
  function play(i) {
    try {
      const ctx = (context.current ??= new AudioContext())
      if (ctx.state === 'suspended')
        ctx.resume().catch(() => setError(t('practice.allowAudio')))
      if (!guitar) {
        tone(ctx, [145, 255, 255, 0, 205][i], drums[i])
        return
      }
      notes.forEach((note, j) => {
        if (note !== null && (i === j || i === -1))
          tone(
            ctx,
            440 * 2 ** ((note - 69) / 12),
            mode,
            i === -1 ? j * 0.035 : 0,
          )
      })
    } catch {
      setError(t('practice.audioUnavailable'))
    }
  }
  useEffect(
    () => () => {
      context.current?.close()
    },
    [],
  )
  return (
    <div className="instrument">
      {guitar && (
        <div className="tools">
          <label>
            {t('practice.chord')}
            <select value={shape} onChange={(e) => setShape(e.target.value)}>
              {Object.keys(shapes).map((name) => (
                <option key={name} value={name}>{t(`practice.chord_${name.toLowerCase()}`)}</option>
              ))}
            </select>
          </label>
          <label>
            {t('practice.technique')}
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              {techniques.map((name) => (
                <option key={name} value={name}>{t(`practice.technique_${name.toLowerCase().replace('-', '')}`)}</option>
              ))}
            </select>
          </label>
          <button onClick={() => play(-1)}>{t('practice.strum')} ↓</button>
        </div>
      )}
      <div className={guitar ? 'strings' : 'pads'}>
        {[...keys].map((key, i) => {
          const index = guitar ? 5 - i : i
          const note = notes[index]
          return (
            <button
              key={key}
              data-sound={key}
              disabled={guitar && note === null}
              onPointerDown={(e) => {
                if (e.button === 0) play(index)
              }}
              onClick={(e) => {
                if (e.detail === 0) play(index)
              }}
            >
              <b>{key.toUpperCase()}</b>
              {guitar ? (
                <>
                  <span style={{ height: 1 + index * 0.65 }} />
                  {note === null ? t('practice.muted') : pitches[note % 12]}
                </>
              ) : t(`practice.drum_${i}`)}
            </button>
          )
        })}
      </div>
      <small>
        {guitar ? t('practice.guitarKeys') : t('practice.drumKeys')}
      </small>
      <Shortcuts keys={keys} />
      {error && <p role="alert">{error}</p>}
    </div>
  )
}

function Shortcuts({ keys }) {
  const anchor = useRef(null)
  useEffect(() => {
    function hit(event) {
      if (
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target.closest?.('input,textarea,select')
      )
        return
      const key = event.key.toLowerCase()
      if (key.length === 1 && keys.includes(key)) {
        const pad = anchor.current.parentElement.querySelector(
          '[data-sound="' + key + '"]',
        )
        pad.click()
        pad.animate([{ background: '#dffb65', color: '#18211c' }, {}], 180)
      }
    }
    window.addEventListener('keydown', hit)
    return () => window.removeEventListener('keydown', hit)
  }, [keys])
  return <span hidden ref={anchor} />
}
