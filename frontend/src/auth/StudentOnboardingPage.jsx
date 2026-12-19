import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import AuthLayout from './AuthLayout'
import StudentAccountActions from './StudentAccountActions'
import { fetchStudentPreferences, saveStudentPreferences } from './preferencesSlice'
import './StudentOnboardingPage.css'


const MAX_INSTRUMENTS = 6
const levels = [
  { value: 'beginner', label: 'beginnerLevel', description: 'beginnerLevelDescription' },
  { value: 'intermediate', label: 'intermediateLevel', description: 'intermediateLevelDescription' },
  { value: 'advanced', label: 'advancedLevel', description: 'advancedLevelDescription' },
]

export default function StudentOnboardingPage() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const { isAuthenticated, accountType } = useSelector((state) => state.auth)
  const { categories, selectedCategoryIds, learningLevel, fetchStatus, saveStatus, error } =
    useSelector((state) => state.preferences)
  const [step, setStep] = useState(1)
  const [draftLevel, setDraftLevel] = useState(null)
  const [draftIds, setDraftIds] = useState(null)

  const isStudent = isAuthenticated && accountType === 'student'
  const isSaving = saveStatus === 'loading'
  const isEditing = new URLSearchParams(window.location.search).get('edit') === '1'
  // Only allow a return to the student profile, never an arbitrary URL.
  const fromProfile = isEditing && new URLSearchParams(window.location.search).get('from') === 'profile'
  const selectedLevel = draftLevel ?? learningLevel
  const selectedIds = draftIds ?? categories
    .filter(({ id }) => selectedCategoryIds.some((savedId) => Number(savedId) === Number(id)))
    .map(({ id }) => id)

  useEffect(() => {
    if (isStudent) {
      void dispatch(fetchStudentPreferences())
    }
  }, [dispatch, isStudent, isAuthenticated])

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
      window.location.assign(fromProfile ? '/profile' : '/')
    } catch {
      // The preferences slice stores the API error.
    }
  }

  return (
    <AuthLayout title={t(isEditing ? 'editMusicPreferences' : 'onboardingTitle')}>
      <StudentAccountActions showPreferences={false} />
      {!isStudent ? (
        <a className="btn primary" href="/login">Sign in as a student</a>
      ) : (
        <section className="onboarding-steps" aria-label={t('setupMusicProfile')}>
          <ol className="onboarding-progress" aria-label={t('setupSteps')}>
            <li aria-current={step === 1 ? 'step' : undefined}><span>1</span> {t('yourLevel')}</li>
            <li aria-current={step === 2 ? 'step' : undefined}><span>2</span> {t('yourInstruments')}</li>
          </ol>



          {error && <p className="auth-alert" role="alert">{error}</p>}
          {(fetchStatus === 'idle' || fetchStatus === 'loading') && (
            <p role="status">{t('loadingPreferences')}</p>
          )}
          {fetchStatus === 'failed' && (
            <button className="btn" type="button" onClick={() => void dispatch(fetchStudentPreferences())}>
              {t('tryAgain')}
            </button>
          )}

          {fetchStatus === 'succeeded' && (
            <form onSubmit={handleSubmit} aria-busy={isSaving}>
              {step === 1 ? (
                <fieldset>
                  <legend>{t('currentLevelQuestion')}</legend>
                  <p>{t('chooseLevelDescription')}</p>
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
                        <span><strong>{t(label)}</strong><small>{t(description)}</small></span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <fieldset disabled={isSaving}>
                  <legend>{t('chooseInstrumentsQuestion')}</legend>
                  <p>{t('selectInstrumentCount', { max: MAX_INSTRUMENTS })}</p>
                  {categories.length === 0 ? (
                    <p role="status">{t('noInstrumentsAvailable')}</p>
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
                  <p role="status">{t('instrumentsSelectedCount', { count: selectedIds.length, max: MAX_INSTRUMENTS })}</p>
                </fieldset>
              )}

              <div className="onboarding-actions">
                {fromProfile && !isSaving && <a className="btn" href="/profile">Cancel</a>}
                {step === 2 && (
                  <button className="btn" type="button" disabled={isSaving} onClick={() => setStep(1)}>{t('back')}</button>
                )}
                <button
                  className="btn primary"
                  type="submit"
                  disabled={isSaving || !selectedLevel || (step === 2 && selectedIds.length === 0)}
                >
                  {step === 1 ? t('continue') : isSaving ? t('savingPreferences') : t('saveAndFinish')}
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </AuthLayout>
  )
}
