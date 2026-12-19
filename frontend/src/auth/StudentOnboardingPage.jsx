import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { renderAuthLayout } from './AuthLayout'
import StudentAccountActions from './StudentAccountActions'
import { fetchStudentPreferences, saveStudentPreferences } from './preferencesSlice'
import { catalogUrlForPreferences } from '../courses/catalogPreferences'
import './StudentOnboardingPage.css'


const MAX_INSTRUMENTS = 6
const levels = [
  { value: 'beginner', label: 'Beginner', description: 'I’m just getting started.' },
  { value: 'intermediate', label: 'Intermediate', description: 'I know the basics and want to improve.' },
  { value: 'advanced', label: 'Advanced', description: 'I play confidently and want a challenge.' },
]

export default function StudentOnboardingPage() {
  const dispatch = useDispatch()
  const { isAuthenticated, accountType } = useSelector((state) => state.auth)
  const { categories, selectedCategoryIds, learningLevel, fetchStatus, saveStatus, error } =
    useSelector((state) => state.preferences)
  const [step, setStep] = useState(1)
  const [draftLevel, setDraftLevel] = useState(null)
  const [draftIds, setDraftIds] = useState(null)

  const isStudent = isAuthenticated && accountType === 'student'
  const isSaving = saveStatus === 'loading'
  const params = new URLSearchParams(window.location.search)
  // Only allow a return to the student profile, never an arbitrary URL.
  const fromProfile = params.get('edit') === '1' && params.get('from') === 'profile'
  const returnToCourses = params.get('returnTo') === 'courses'
  const isEditing = fromProfile
  const selectedLevel = draftLevel ?? learningLevel
  const selectedIds = draftIds ?? categories
    .filter(({ id }) => selectedCategoryIds.some((savedId) => Number(savedId) === Number(id)))
    .map(({ id }) => id)

  useEffect(() => {
    if (isStudent) {
      void dispatch(fetchStudentPreferences())
    }
  }, [dispatch, isStudent, isAuthenticated])

  useEffect(() => {
    if (!isStudent || fromProfile || fetchStatus !== 'succeeded') return

    const hasInstrument = categories.some(({ id }) =>
      selectedCategoryIds.some((selectedId) => Number(selectedId) === Number(id)),
    )
    if (learningLevel && hasInstrument) {
      window.location.replace(returnToCourses ? '/courses' : '/')
    }
  }, [categories, fetchStatus, fromProfile, isStudent, learningLevel, returnToCourses, selectedCategoryIds])

  function toggleInstrument(id) {
    setDraftIds((previous) => {
      const current = previous ?? selectedIds
      if (current.includes(id)) return current.filter((selectedId) => selectedId !== id)
      if (current.length === MAX_INSTRUMENTS) return current
      return [...current, id]
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!selectedLevel || isSaving || fetchStatus !== 'succeeded') return

    if (step === 1) {
      setStep(2)
      return
    }

    if (selectedIds.length === 0 || selectedIds.length > MAX_INSTRUMENTS) return

    try {
      await dispatch(saveStudentPreferences({
        categoryIds: selectedIds,
        learningLevel: selectedLevel,
      })).unwrap()
      const destination = fromProfile
        ? '/profile'
        : returnToCourses
          ? catalogUrlForPreferences(selectedLevel, selectedIds)
          : '/'
      window.location.assign(destination)
    } catch {
      // The preferences slice stores the API error.
    }
  }

  return renderAuthLayout(isEditing ? 'Edit your music preferences.' : 'Make it sound like you.', <>
      <StudentAccountActions />
      {!isStudent ? (
        <a className="btn primary" href="/login">Sign in as a student</a>
      ) : (
        <section className="onboarding-steps" aria-label="Set up your music profile">
          <ol className="onboarding-progress" aria-label="Setup steps">
            <li aria-current={step === 1 ? 'step' : undefined}><span>1</span> Your level</li>
            <li aria-current={step === 2 ? 'step' : undefined}><span>2</span> Your instruments</li>
          </ol>



          {error && <p className="auth-alert" role="alert">{error}</p>}
          {(fetchStatus === 'idle' || fetchStatus === 'loading') && (
            <p role="status">Loading your preferences…</p>
          )}
          {fetchStatus === 'failed' && (
            <button className="btn" type="button" onClick={() => void dispatch(fetchStudentPreferences())}>
              Try again
            </button>
          )}

          {fetchStatus === 'succeeded' && (
            <form onSubmit={handleSubmit} aria-busy={isSaving}>
              {step === 1 ? (
                <fieldset>
                  <legend>What’s your current level?</legend>
                  <p>Choose the option that best describes you.</p>
                  <div className="onboarding-options">
                    {levels.map(({ value, label, description }) => (
                      <label className="onboarding-option" key={value}>
                        <input
                          name="learning_level"
                          type="radio"
                          value={value}
                          checked={selectedLevel === value}
                          onChange={() => setDraftLevel(value)}
                        />
                        <span><strong>{label}</strong><small>{description}</small></span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <fieldset disabled={isSaving}>
                  <legend>What would you like to learn?</legend>
                  <p>Select 1 to {MAX_INSTRUMENTS} instruments.</p>
                  {categories.length === 0 ? (
                    <p role="status">There are no available instruments right now.</p>
                  ) : (
                    <div className="onboarding-options onboarding-instruments">
                      {categories.map(({ id, name, slug }) => {
                        const checked = selectedIds.includes(id)
                        return (
                          <label className="onboarding-option" key={id}>
                            <input
                              type="checkbox"
                              name="category_ids"
                              checked={checked}
                              disabled={!checked && selectedIds.length >= MAX_INSTRUMENTS}
                              onChange={() => toggleInstrument(id)}
                            />
                            <span>{name || slug}</span>
                          </label>
                        )
                      })}
                    </div>
                  )}
                  <p role="status">{selectedIds.length} of {MAX_INSTRUMENTS} selected</p>
                </fieldset>
              )}

              <div className="onboarding-actions">
                {fromProfile && !isSaving && <a className="btn" href="/profile">Cancel</a>}
                {step === 2 && (
                  <button className="btn" type="button" disabled={isSaving} onClick={() => setStep(1)}>Back</button>
                )}
                <button
                  className="btn primary"
                  type="submit"
                  disabled={isSaving || !selectedLevel || (step === 2 && selectedIds.length === 0)}
                >
                  {step === 1 ? 'Continue' : isSaving ? 'Saving…' : 'Save and finish'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}
  </>)
}
