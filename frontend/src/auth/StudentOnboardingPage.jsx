import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { renderAuthLayout } from './AuthLayout'
import { useTranslation } from 'react-i18next'
import StudentAccountActions from './StudentAccountActions'
import { fetchStudentPreferences, saveStudentPreferences } from './preferencesSlice'
import { catalogUrlForPreferences } from '../courses/catalogPreferences'
import './StudentOnboardingPage.css'


const MAX_INSTRUMENTS = 6
const levels = ['beginner', 'intermediate', 'advanced']

export default function StudentOnboardingPage() {
  const { t, i18n } = useTranslation()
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

  return renderAuthLayout(t(isEditing ? 'onboardingEditTitle' : 'onboardingTitle'), <>
      <StudentAccountActions />
      {!isStudent ? (
        <a className="btn primary" href="/login">{t('onboardingStudentSignIn')}</a>
      ) : (
        <section className="onboarding-steps" aria-label={t('onboardingProfileLabel')}>
          <ol className="onboarding-progress" aria-label={t('onboardingStepsLabel')}>
            <li aria-current={step === 1 ? 'step' : undefined}><span>1</span> {t('onboardingLevel')}</li>
            <li aria-current={step === 2 ? 'step' : undefined}><span>2</span> {t('onboardingInstruments')}</li>
          </ol>



          {error && <p className="auth-alert" role="alert">{error}</p>}
          {(fetchStatus === 'idle' || fetchStatus === 'loading') && (
            <p role="status">{t('onboardingLoading')}</p>
          )}
          {fetchStatus === 'failed' && (
            <button className="btn" type="button" onClick={() => void dispatch(fetchStudentPreferences())}>
              {t('onboardingRetry')}
            </button>
          )}

          {fetchStatus === 'succeeded' && (
            <form onSubmit={handleSubmit} aria-busy={isSaving}>
              {step === 1 ? (
                <fieldset>
                  <legend>{t('onboardingLevelQuestion')}</legend>
                  <p>{t('onboardingLevelHelp')}</p>
                  <div className="onboarding-options">
                    {levels.map((value) => (
                      <label className="onboarding-option" key={value}>
                        <input
                          name="learning_level"
                          type="radio"
                          value={value}
                          checked={selectedLevel === value}
                          onChange={() => setDraftLevel(value)}
                        />
                        <span><strong>{t(`level_${value}`)}</strong><small>{t(`onboarding${value[0].toUpperCase()}${value.slice(1)}Description`)}</small></span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <fieldset disabled={isSaving}>
                  <legend>{t('onboardingInstrumentQuestion')}</legend>
                  <p>{t('onboardingInstrumentLimit', { limit: MAX_INSTRUMENTS })}</p>
                  {categories.length === 0 ? (
                    <p role="status">{t('onboardingNoInstruments')}</p>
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
                  <p role="status">{t('onboardingSelectedCount', { count: selectedIds.length, limit: MAX_INSTRUMENTS })}</p>
                </fieldset>
              )}

              <div className="onboarding-actions">
                {fromProfile && !isSaving && <a className="btn" href="/profile">{t('onboardingCancel')}</a>}
                {step === 2 && (
                  <button className="btn" type="button" disabled={isSaving} onClick={() => setStep(1)}>{t('onboardingBack')}</button>
                )}
                <button
                  className="btn primary"
                  type="submit"
                  disabled={isSaving || !selectedLevel || (step === 2 && selectedIds.length === 0)}
                >
                  {step === 1 ? t('onboardingContinue') : isSaving ? t('onboardingSaving') : t('onboardingSaveFinish')}
                </button>
              </div>
            </form>
          )}
        </section>
      )}
  </>, t, i18n.resolvedLanguage)
}
