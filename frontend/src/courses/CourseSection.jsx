import { useTranslation } from 'react-i18next'
import CourseCard from './CourseCard'

export default function CourseSection({ title, eyebrow, courses, loading, emptyMessage }) {
  const { t } = useTranslation()

  return (
    <section className="course-section">
      <div className="course-section-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
        </div>
        <a className="text-link" href="/courses">{t('browseAllCourses')} ↗</a>
      </div>
      {loading ? (
        <p role="status">{t('loadingCourses')}</p>
      ) : courses.length ? (
        <div className="catalog-grid">
          {courses.map((course) => <CourseCard key={course.id} course={course} />)}
        </div>
      ) : (
        <p className="muted-note">{emptyMessage}</p>
      )}
    </section>
  )
}
