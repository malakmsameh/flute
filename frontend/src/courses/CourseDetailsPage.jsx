import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { enrollInCourse, fetchCoursePage } from './coursePageSlice'
import StudentCourseLayout from './StudentCourseLayout'
import CourseReviewPanel from './CourseReviewPanel'
import CourseChat from '../chat/CourseChat'
import CourseArtwork from './CourseArtwork'
import { formatArabicCurrency } from '../utils/formatArabicCurrency'
import './discovery.css'

export default function CourseDetailsPage({ courseId }) {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const { course, student, enrollment, loading, enrolling, loadError, enrollError, notice } =
    useSelector((state) => state.coursePage)
  const [localNotice, setLocalNotice] = useState('')
  const lessons = course?.lessons || []

  useEffect(() => {
    void dispatch(fetchCoursePage(courseId))
  }, [dispatch, courseId])

  async function enroll() {
    setLocalNotice('')
    if (!student) {
      setLocalNotice(t('studentLoginRequiredNotice'))
      return
    }
    if (Number(course.price) > 0) {
      window.location.assign(`/student/checkout/${course.id}`)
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

  const canEnroll = !enrollment || enrollment.status === 'pending'
  let purchaseLabel = 'enrollFreeCourse'
  if (Number(course.price) > 0) purchaseLabel = 'continueToCheckout'
  if (enrolling) purchaseLabel = 'student.loading'
  const instructor = course.instructor || {}

  return (
    <StudentCourseLayout page="course">
      <div className="course-details-shell">
      <a className="text-link" href="/courses">← {t('backToCatalog')}</a>
      <header className="course-detail-heading">
        <p className="eyebrow">{course.category?.name_ar || course.category?.name || t('musicCourse')}</p>
        <h1>{course.title}</h1>
        <p>{instructor.name || '—'} · {t(`level_${course.level}`, { defaultValue: course.level })}</p>
      </header>

      <div className="course-detail-layout">
        <div className="course-detail-main">
          {course.thumbnail
            ? <img className="course-detail-image" src={course.thumbnail} alt="" />
            : <CourseArtwork course={course} className="course-detail-art" />}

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
                    <small>{lesson.duration ? `${Math.round(Number(lesson.duration) / 60)} ${t('minutes')}` : t('selfPacedLesson')}</small>
                    </div>
                  </li>
                ))}
              </ol>
            ) : <p className="muted-note">{t('noLessonsYet')}</p>}
          </section>

          <CourseReviewPanel />
        </div>

        <aside className="course-detail-sidebar">
          <section className="course-price-card">
            <p className="eyebrow">{t('fullCourseAccess')}</p>
            <strong className="course-price">
              {Number(course.price) === 0 ? t('free') : formatArabicCurrency(course.price, course.currency)}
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
            {canEnroll && (
              <>
                <button className="primary-link" type="button" disabled={enrolling} onClick={enroll}>
                  {t(purchaseLabel)}
                </button>
                {Number(course.price) > 0 && <p className="paid-enrollment-help">{t('paidEnrollmentHelp')}</p>}
              </>
            )}
            {!canEnroll && <p className="enrollment-status" role="status">{t('alreadyEnrolled')}</p>}
            {(localNotice || notice) && (
              <p className="enrollment-status" role="status">
                {localNotice || t(notice)}
              </p>
            )}
            {enrollError && <p className="catalog-error" role="alert">{enrollError}</p>}
            {student && enrollment && ['active', 'completed'].includes(enrollment.status) && (
              <CourseChat courseId={course.id} />
            )}
            <a className="text-link" href="/courses">{t('backToCatalog')}</a>
          </section>
        </aside>
      </div>
      </div>
    </StudentCourseLayout>
  )
}
