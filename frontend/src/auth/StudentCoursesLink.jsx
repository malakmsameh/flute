import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { fetchStudentPreferences } from './preferencesSlice'
import { catalogUrlForPreferences } from '../courses/catalogPreferences'
import './StudentCoursesLink.css'

export default function StudentCoursesLink() {
  const dispatch = useDispatch()
  const { t } = useTranslation()
  const { isAuthenticated, accountType } = useSelector((state) => state.auth)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isAuthenticated || accountType !== 'student') {
    return <a className="public-primary-button" href="/login?returnTo=courses">{t('exploreCourses')}</a>
  }

  async function exploreCourses() {
    if (isLoading) return
    setError('')
    setIsLoading(true)

    try {
      const preferences = await dispatch(fetchStudentPreferences()).unwrap()
      const savedIds = new Set(preferences.selected_category_ids.map(String))
      const activeIds = preferences.categories.map(({ id }) => String(id)).filter((id) => savedIds.has(id))

      if (!preferences.learning_level || activeIds.length === 0) {
        window.location.assign('/onboarding?returnTo=courses')
        return
      }

      window.location.assign(catalogUrlForPreferences(preferences.learning_level, activeIds))
    } catch (requestError) {
      setError(typeof requestError === 'string' ? requestError : requestError?.message || t('syncError'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="student-courses-link">
      <button className="public-primary-button" type="button" disabled={isLoading} onClick={exploreCourses}>
        {isLoading ? t('loadingCourses') : t('exploreCourses')}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
