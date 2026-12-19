import { useTranslation } from 'react-i18next'
import CourseArtwork from './CourseArtwork'

export default function CourseCard({ course }) {
  const { t, i18n } = useTranslation()
  const rating = Number(course.reviews_avg_rating || 0)
  const category = course.category || {}
  const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'ar'
  const categoryName = category[`name_${locale}`] || category.name || t('musicCourse')
  const thumbnail = course.thumbnail?.startsWith('course-thumbnails/')
    ? `/storage/${course.thumbnail}`
    : course.thumbnail

  return (
    <article className="catalog-card">
      <a className="catalog-card-link" href={`/courses/${course.id}`}>
        {thumbnail
          ? <img className="catalog-card-image" src={thumbnail} alt="" loading="lazy" />
          : <CourseArtwork course={course} className="catalog-card-image" />}
        <div className="catalog-card-body">
          <span className="catalog-tag">{categoryName}</span>
          <h3>{course.title}</h3>
          <p>{course.description}</p>
          <div className="catalog-card-meta">
            <span>{t(`level_${course.level}`, { defaultValue: course.level })}</span>
            <strong>{Number(course.price) === 0 ? t('free') : `${course.price} ${course.currency}`}</strong>
          </div>
          <div className="catalog-card-footer">
            <small>{course.instructor?.name || '—'}</small>
            <small>★ {rating > 0 ? rating.toFixed(1) : t('noRatings')}</small>
          </div>
          <span className="catalog-view-link">{t('viewCourse')} ↗</span>
        </div>
      </a>
    </article>
  )
}
