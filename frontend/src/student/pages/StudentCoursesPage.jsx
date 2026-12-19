import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../../api/client'

export default function StudentCoursesPage() {
  const { t, i18n } = useTranslation()
  const [courses, setCourses] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    apiRequest('/api/v1/enrollments?per_page=100', { signal: controller.signal })
      .then((response) => setCourses((response.data || []).filter((enrollment) => ['active', 'completed'].includes(enrollment.status))))
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.message || t('myCoursesError'))
      })
    return () => controller.abort()
  }, [t])

  return <section className="my-courses-page">
    <header className="my-courses-heading">
      <p className="eyebrow">{t('studentWorkspace')}</p>
      <h1>{t('myCourses')}</h1>
      <p>{t('myCoursesDescription')}</p>
    </header>
    {error && <p className="my-courses-message error" role="alert">{error}</p>}
    {!error && !courses && <p role="status">{t('student.loading')}</p>}
    {!error && courses?.length === 0 && <div className="my-courses-empty">
      <span className="my-courses-empty-mark" aria-hidden="true">♫</span>
      <h2>{t('myCoursesEmptyTitle')}</h2>
      <p>{t('myCoursesEmptyDescription')}</p>
      <a className="primary-link" href="/courses">{t('exploreCourses')}</a>
    </div>}
    {!!courses?.length && <div className="my-course-grid">
      {courses.map((enrollment) => {
        const course = enrollment.course || {}
        const coursePath = `/courses/${course.id}/learn`
        return <article className="my-course-card" key={enrollment.id}>
          {course.thumbnail
            ? <img className="my-course-art" src={course.thumbnail} alt="" />
            : <div className="my-course-art my-course-art-placeholder" aria-hidden="true">♫</div>}
          <div className="my-course-body">
            <span className={`my-course-status status-${enrollment.status}`}>{t(`status_${enrollment.status}`, { defaultValue: enrollment.status })}</span>
            <h2>{course.title || t('course')}</h2>
            <p className="my-course-instructor">{t('instructor')}: {course.instructor?.name || '—'}</p>
            {enrollment.enrolled_at && <small>{new Date(enrollment.enrolled_at).toLocaleDateString(i18n.resolvedLanguage)}</small>}
            <a className="primary-link" href={coursePath}>{t('continueLearning')}</a>
          </div>
        </article>
      })}
    </div>}
  </section>
}
