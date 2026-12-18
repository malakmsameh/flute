import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  fetchStudentPreferences,
  saveStudentPreferences,
} from './preferencesSlice'
import './RegisterPage.css'
import AuthNavigation from './AuthNavigation'

const MAX_INSTRUMENTS = 6

export default function StudentOnboardingPage() {
  const dispatch = useDispatch()
  const { token, accountType } = useSelector((state) => state.auth)
  const { categories, selectedCategoryIds, fetchStatus, saveStatus, error } =
    useSelector((state) => state.preferences)

  const [draftIds, setDraftIds] = useState(null)
  const isStudent = Boolean(token) && accountType === 'student'
  const isSaving = saveStatus === 'loading'

  // Show saved choices until the student changes them.
  const selectedIds = draftIds ?? categories
    .filter(({ id }) => selectedCategoryIds.some((savedId) => Number(savedId) === Number(id)))
    .map(({ id }) => id)

  const canSave =
    isStudent && fetchStatus === 'succeeded' && !isSaving &&
    selectedIds.length > 0 && selectedIds.length <= MAX_INSTRUMENTS

  useEffect(() => {
    if (isStudent) {
      void dispatch(fetchStudentPreferences())
    }
  }, [dispatch, isStudent, token])

  function toggleInstrument(instrumentId) {
    setDraftIds((previousIds) => {
      const currentIds = previousIds ?? selectedIds

      if (currentIds.includes(instrumentId)) {
        return currentIds.filter((id) => id !== instrumentId)
      }

      if (currentIds.length >= MAX_INSTRUMENTS) {
        return currentIds
      }

      return [...currentIds, instrumentId]
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!canSave) return

    try {
      await dispatch(saveStudentPreferences(selectedIds)).unwrap()
      window.location.assign('/')
    } catch {
      // The preferences slice stores the error shown below.
    }
  }

  return (
    <div className="student-register-page">
      <AuthNavigation />
      <section className="poster">
        <a className="logo" href="/" aria-label="WATTAR home">
          <i className="mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </i>
          WATTAR
          <sub lang="ar">وتّر</sub>
        </a>

        <small>The music learning studio</small>

        <div className="slogan">
          Learn it.
          <br />
          Play it.
          <br />
          Make it yours.
        </div>

        <div className="record" />
        <small>01 / Your next sound</small>
      </section>

      <main className="register-main">
        <div className="heading">
          <small>Step 01 / Your music profile</small>
          <h1>Choose your instruments.</h1>
          <p>Select up to {MAX_INSTRUMENTS} instruments you want to learn.</p>
        </div>

        {!isStudent ? (
          <a className="btn primary" href="/login">
            Sign in as a student
          </a>
        ) : (
          <>
            {error && <p role="alert">{error}</p>}

            {(fetchStatus === 'idle' || fetchStatus === 'loading') && (
              <p role="status">Loading instruments...</p>
            )}

            {fetchStatus === 'failed' && (
              <button
                className="btn"
                type="button"
                onClick={() => void dispatch(fetchStudentPreferences())}
              >
                Try again
              </button>
            )}

            {fetchStatus === 'succeeded' && categories.length === 0 && (
              <p role="status">No instruments are available right now.</p>
            )}

            {fetchStatus === 'succeeded' && categories.length > 0 && (
              <form onSubmit={handleSubmit}>
                <div className="row" role="group" aria-label="Choose instruments">
                  {categories.map((instrument) => {
                    const isSelected = selectedIds.includes(instrument.id)
                    const limitReached = selectedIds.length >= MAX_INSTRUMENTS

                    return (
                      <button
                        key={instrument.id}
                        aria-pressed={isSelected}
                        className={`btn ${isSelected ? 'primary' : ''}`}
                        disabled={isSaving || (!isSelected && limitReached)}
                        onClick={() => toggleInstrument(instrument.id)}
                        type="button"
                      >
                        {isSelected ? '✓ ' : ''}
                        {instrument.name}
                      </button>
                    )
                  })}
                </div>

                <button className="btn primary" disabled={!canSave} type="submit">
                  {isSaving ? 'Saving...' : 'Continue →'}
                </button>
              </form>
            )}
          </>
        )}
      </main>
    </div>
  )
}
