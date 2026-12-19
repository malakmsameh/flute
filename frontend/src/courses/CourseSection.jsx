import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import CourseCard from './CourseCard'

export default function CourseSection({ title, eyebrow, courses, loading, emptyMessage }) {
  const { t, i18n } = useTranslation()
  const carousel = useRef(null)

  function scrollCourses(direction) {
    const step = Math.max(260, Math.round((carousel.current?.clientWidth || 600) * 0.8))
    carousel.current?.scrollBy({
      left: step * direction * (i18n.dir() === 'rtl' ? -1 : 1),
      behavior: 'smooth',
    })
  }

  return (
    <section className="course-section">
      <div className="course-section-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
        <div className="course-section-actions">
          <a className="text-link" href="/courses">{t('browseAllCourses')} ↗</a>
          {courses.length > 1 && <div className="carousel-controls">
            <button type="button" aria-label={t('previousCourses')} onClick={() => scrollCourses(-1)}>‹</button>
            <button type="button" aria-label={t('nextCourses')} onClick={() => scrollCourses(1)}>›</button>
          </div>}
        </div>
      </div>
      {loading ? (
        <p role="status">{t('loadingCourses')}</p>
      ) : courses.length ? (
        <div className="course-carousel" ref={carousel} tabIndex="0" aria-label={title}>
          {courses.map((course) => <CourseCard key={course.id} course={course} />)}
        </div>
      ) : (
        <p className="muted-note">{emptyMessage}</p>
      )}
    </section>
  )
}
