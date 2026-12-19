import { useEffect, useRef, useState } from 'react'
import { ControlledPiano } from 'react-piano'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import 'react-piano/dist/styles.css'

const keys = 'awsedftgyhujk'
const names = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B C'.split(' ')

export default function Piano() {
  const { t } = useTranslation()
  const initialOctave = useSelector((state) => state.ui.practiceOctave)
  const [octave, setOctave] = useState(initialOctave)
  const [volume, setVolume] = useState(55)
  const [active, setActive] = useState([])
  const [error, setError] = useState('')
  const sound = useRef(null)
  const first = 12 * (octave + 1)
  function play(note) {
    try {
      if (!sound.current) {
        const context = new (window.AudioContext || window.webkitAudioContext)()
        const master = context.createGain()
        master.gain.value = volume / 100
        master.connect(context.destination)
        sound.current = { context, master, voices: new Map() }
      }
      const { context, master, voices } = sound.current
      if (context.state !== 'running')
        context
          .resume()
          .catch(() => setError(t('instrumentAudioPermission')))
      if (voices.has(note)) return
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.type = 'triangle'
      oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12)
      envelope.gain.setValueAtTime(0, context.currentTime)
      envelope.gain.linearRampToValueAtTime(0.14, context.currentTime + 0.008)
      envelope.gain.setTargetAtTime(0.047, context.currentTime + 0.02, 0.32)
      oscillator.connect(envelope).connect(master)
      oscillator.start()
      voices.set(note, () => {
        const now = context.currentTime
        envelope.gain.cancelScheduledValues(now)
        envelope.gain.setTargetAtTime(0, now, 0.025)
        oscillator.stop(now + 0.15)
      })
    } catch {
      setError(t('instrumentAudioUnavailable'))
    }
  }
  function stop(note) {
    const voices = sound.current?.voices
    voices?.get(note)?.()
    voices?.delete(note)
  }
  function press(note) {
    setActive((notes) => (notes.includes(note) ? notes : [...notes, note]))
  }
  function release(note) {
    setActive((notes) => notes.filter((n) => n !== note))
  }
  useEffect(() => {
    const reset = () => setActive([])
    function keyUp(event) {
      const index = keys.indexOf(event.key.toLowerCase())
      if (index >= 0) release(first + index)
    }
    window.addEventListener('blur', reset)
    window.addEventListener('keyup', keyUp)
    document.addEventListener('visibilitychange', reset)
    return () => {
      window.removeEventListener('blur', reset)
      window.removeEventListener('keyup', keyUp)
      document.removeEventListener('visibilitychange', reset)
    }
  }, [first])
  useEffect(
    () => () => {
      sound.current?.context.close()
      sound.current = null
    },
    [],
  )
  // react-piano switches to touch mode after the first touch. Handle that first note too.
  function touch(event, action) {
    const label = event.target
      .closest('.ReactPiano__Key')
      ?.querySelector('[data-note]')
    if (label) action(Number(label.dataset.note))
  }
  return (
    <section className="instrument" aria-label={t('instrumentPracticePiano')}>
      <div className="tools">
        <strong>{t('instrumentPracticePiano')}</strong>
        <label>
          {t('instrumentOctave')}{' '}
          <select
            value={octave}
            onChange={(e) => {
              setActive([])
              setOctave(Number(e.target.value))
            }}
          >
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          {t('instrumentVolume')}{' '}
          <input
            type="range"
            value={volume}
            onChange={(e) => {
              const v = Number(e.target.value)
              setVolume(v)
              if (sound.current) sound.current.master.gain.value = v / 100
            }}
          />
        </label>
      </div>
      <div
        className="keys"
        onTouchStartCapture={(e) => touch(e, press)}
        onTouchEndCapture={(e) => touch(e, release)}
        onTouchCancelCapture={(e) => touch(e, release)}
      >
        <ControlledPiano
          key={first}
          activeNotes={active}
          noteRange={{ first, last: first + 12 }}
          keyboardShortcuts={[...keys].map((key, i) => ({
            key,
            midiNumber: first + i,
          }))}
          onPlayNoteInput={press}
          onStopNoteInput={release}
          playNote={play}
          stopNote={stop}
          renderNoteLabel={({ midiNumber, keyboardShortcut }) => (
            <span data-note={midiNumber}>
              {names[midiNumber - first]}
              <br />
              {keyboardShortcut.toUpperCase()}
            </span>
          )}
        />
      </div>
      <small>
        {t('instrumentPianoInstructions', { octave, nextOctave: octave + 1 })}
      </small>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
