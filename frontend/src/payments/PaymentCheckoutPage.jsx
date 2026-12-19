import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../api/client'
import CourseArtwork from '../courses/CourseArtwork'
import '../student/student.css'
import './payments.css'

export default function PaymentCheckoutPage({ courseId }) {
  const { t } = useTranslation()
  const [course, setCourse] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    apiRequest(`/api/v1/courses/${courseId}`, { signal: controller.signal })
      .then((response) => setCourse(response.data))
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.message)
      })
    return () => controller.abort()
  }, [courseId])

  return <section className="payment-checkout-page">
    <header><p className="student-kicker">{t('pay.checkoutKicker')}</p><h1>{t('pay.checkoutTitle')}</h1><p>{t('pay.checkoutDescription')}</p></header>
    {error && <p className="student-error" role="alert">{error}</p>}
    {!course && !error && <p role="status">{t('student.loading')}</p>}
    {course && <div className="payment-checkout-layout">
      <article className="payment-course-card">
        {course.thumbnail ? <img src={course.thumbnail} alt="" /> : <CourseArtwork course={course} className="payment-course-art" />}
        <div><p className="student-kicker">{course.category?.name || t('musicCourse')}</p><h2>{course.title}</h2><p>{course.instructor?.name}</p></div>
      </article>
      <aside className="payment-summary-card">
        <h2>{t('pay.summary')}</h2>
        <div><span>{t('pay.courseAccess')}</span><strong>{course.price === '0.00' || Number(course.price) === 0 ? t('free') : `${course.price} ${course.currency}`}</strong></div>
        <hr />
        <p className="payment-provider-note" role="status">{t('pay.providerUnavailable')}</p>
        <button className="student-button primary" type="button" disabled>{t('pay.continueWhenAvailable')}</button>
        <a className="student-button" href={`/courses/${course.id}`}>{t('pay.backToCourse')}</a>
      </aside>
    </div>}
  </section>
}
