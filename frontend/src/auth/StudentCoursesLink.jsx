import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { fetchStudentPreferences } from './preferencesSlice'
import './StudentCoursesLink.css'

export default function StudentCoursesLink() {
  const dispatch = useDispatch()
  const { t } = useTranslation()
  const { isAuthenticated, accountType } = useSelector((state) => state.auth)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  if (isAuthenticated === false || accountType !== 'student') {
    return <a className="primary-link" href="/courses">{t('exploreCourses')}</a>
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
        window.location.assign('/onboarding')
        return
      }

      const query = new URLSearchParams({ level: preferences.learning_level })
      activeIds.forEach((id) => query.append('category_ids[]', id))
      window.location.assign(`/courses?${query.toString()}`)
    } catch (requestError) {
      setError(typeof requestError === 'string' ? requestError : requestError?.message || t('syncError'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="student-courses-link">
      <button className="primary-link" type="button" disabled={isLoading} onClick={exploreCourses}>
        {isLoading ? t('loadingCourses') : t('exploreCourses')}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
