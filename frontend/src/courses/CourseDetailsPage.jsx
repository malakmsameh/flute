import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { enrollInCourse, fetchCoursePage } from './coursePageSlice'
import StudentCourseLayout from './StudentCourseLayout'
import './discovery.css'

export default function CourseDetailsPage({ courseId }) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'ar'
  const dispatch = useDispatch()
  const { course, reviews, student, enrollment, loading, enrolling, loadError, enrollError, notice } =
    useSelector((state) => state.coursePage)
  const [localNotice, setLocalNotice] = useState('')
  const rating = Number(course?.reviews_avg_rating || 0)
  const lessons = course?.lessons || []

  useEffect(() => {
    void dispatch(fetchCoursePage(courseId))
  }, [dispatch, courseId, locale])

  async function enroll() {
    setLocalNotice('')
    if (!student) {
      setLocalNotice(t('studentLoginRequiredNotice'))
      return
    }
    if (Number(course.price) > 0) {
      setLocalNotice(t('paidEnrollmentUnavailable'))
      return
    }
    await dispatch(enrollInCourse(course.id))
  }

  if (loading) return (
    <StudentCourseLayout page="course">
      <div className="course-details-shell"><p role="status">{t('loadingCourses')}</p></div>
    </StudentCourseLayout>
  )
  if (loadError || !course) {
    return (
      <StudentCourseLayout page="course">
        <div className="course-details-shell">
        <p className="catalog-error" role="alert">{loadError || t('courseUnavailable')}</p>
        <a className="text-link" href="/courses">{t('backToCatalog')}</a>
        </div>
      </StudentCourseLayout>
    )
  }

  const instructor = course.instructor || {}

  return (
    <StudentCourseLayout page="course">
      <div className="course-details-shell">
      <a className="text-link" href="/courses">← {t('backToCatalog')}</a>
      <header className="course-detail-heading">
        <p className="eyebrow">{course.category?.[`name_${locale}`] || course.category?.name || t('musicCourse')}</p>
        <h1>{course.title}</h1>
        <p>{instructor.name || '—'} · {t(`level_${course.level}`, { defaultValue: course.level })}</p>
      </header>

      <div className="course-detail-layout">
        <div className="course-detail-main">
          {course.thumbnail
            ? <img className="course-detail-image" src={course.thumbnail} alt="" />
            : <div className="course-detail-placeholder" aria-hidden="true">♫</div>}

          <section className="detail-section">
            <p className="eyebrow">{t('aboutCourse')}</p>
            <h2>{t('whatYouWillLearn')}</h2>
            <p className="course-detail-description">{course.description}</p>
          </section>

          <section className="detail-section">
            <p className="eyebrow">{t('courseCurriculum')}</p>
            <h2>{t('courseLessons')}</h2>
            {lessons.length ? (
              <ol className="curriculum-list">
                {lessons.map((lesson, index) => (
                  <li key={lesson.id}>
                    <span className="curriculum-order">{String(index + 1).padStart(2, '0')}</span>
                    <div>
                      <strong>{lesson.title}</strong>
                      <small>{lesson.duration ? `${lesson.duration} ${t('minutes')}` : t('selfPacedLesson')}</small>
                    </div>
                  </li>
                ))}
              </ol>
            ) : <p className="muted-note">{t('noLessonsYet')}</p>}
          </section>

          <section className="detail-section">
            <p className="eyebrow">{t('studentReviews')}</p>
            <h2>★ {rating > 0 ? rating.toFixed(1) : t('noRatings')}</h2>
            {reviews.length ? (
              <div className="review-list">
                {reviews.map((review) => (
                  <article className="review-card" key={review.id}>
                    <strong>{review.enrollment?.user?.name || t('student')}</strong>
                    <span aria-label={t('ratingOutOfFive')}>{'★'.repeat(Number(review.rating))}</span>
                    {review.comment && <p>{review.comment}</p>}
                  </article>
                ))}
              </div>
            ) : <p className="muted-note">{t('noCourseReviews')}</p>}
          </section>
        </div>

        <aside className="course-detail-sidebar">
          <section className="course-price-card">
            <p className="eyebrow">{t('fullCourseAccess')}</p>
            <strong className="course-price">
              {Number(course.price) === 0 ? t('free') : `${course.price} ${course.currency}`}
            </strong>
            <p>{t('learnAtYourOwnPace')}</p>
            <hr />
            <div className="instructor-summary">
              {instructor.profile_image && <img src={instructor.profile_image} alt="" />}
              <div>
                <small>{t('instructor')}</small>
                <strong>{instructor.name || '—'}</strong>
                {instructor.bio && <span>{instructor.bio}</span>}
              </div>
            </div>
            {enrollment ? (
              <p className="enrollment-status" role="status">
                {t(enrollment.status === 'active' || enrollment.status === 'completed'
                  ? 'alreadyEnrolled'
                  : 'paymentPendingStatus')}
              </p>
            ) : Number(course.price) > 0 ? (
              <>
                <button className="primary-link" type="button" disabled>{t('continueToCheckout')}</button>
                <p className="muted-note">{t('paidEnrollmentHelp')}</p>
              </>
            ) : (
              <button className="primary-link" type="button" disabled={enrolling} onClick={() => void enroll()}>
                {enrolling ? t('enrolling') : t('enrollFreeCourse')}
              </button>
            )}
            {(localNotice || notice) && (
              <p className="enrollment-status" role="status">
                {localNotice || t(notice)}
              </p>
            )}
            {enrollError && <p className="catalog-error" role="alert">{enrollError}</p>}
            <a className="text-link" href="/courses">{t('backToCatalog')}</a>
          </section>
        </aside>
      </div>
      </div>
    </StudentCourseLayout>
  )
}
