import { useRef } from 'react'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'

export default function CourseSection() {
  const { t, i18n } = useTranslation()
  const { featured, popular, recommended, student, loading } = useSelector((state) => state.homeDiscovery)
  const carousels = useRef({})
  const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'ar'
  const sections = [
    { id: 'featured', label: t('featuredCourses'), items: featured },
    { id: 'popular', label: t('popularCourses'), items: popular },
    ...(student ? [{ id: 'recommended', label: t('recommendedForYou'), items: recommended }] : []),
  ]

  function scrollCourses(id, direction) {
    const carousel = carousels.current[id]
    const step = Math.max(260, Math.round((carousel?.clientWidth || 600) * 0.8))
    carousel?.scrollBy({ left: step * direction * (i18n.dir() === 'rtl' ? -1 : 1), behavior: 'smooth' })
  }

  return <div className="landing-course-sections">
    {sections.map((section) => <section className="course-section landing-course-section" key={section.id}>
      <div className="course-section-heading">
        <div><p className="eyebrow">{section.label}</p><h2>{section.label}</h2></div>
        <div className="course-section-actions">
          <a className="text-link" href="/courses">{t('browseAllCourses')} ↗</a>
          {section.items.length > 1 && <div className="carousel-controls">
            <button type="button" aria-label={t('previousCourses')} onClick={() => scrollCourses(section.id, -1)}>‹</button>
            <button type="button" aria-label={t('nextCourses')} onClick={() => scrollCourses(section.id, 1)}>›</button>
          </div>}
        </div>
      </div>
      {loading ? <p role="status">{t('loadingCourses')}</p> : section.items.length ? (
        <div className="landing-course-carousel" ref={(element) => { carousels.current[section.id] = element }} tabIndex="0" aria-label={section.label}>
          {section.items.map((course) => {
            const category = course.category || {}
            const categoryName = category[`name_${locale}`] || category.name || t('musicCourse')
            const thumbnail = course.thumbnail?.startsWith('course-thumbnails/') ? `/storage/${course.thumbnail}` : course.thumbnail
            const rating = Number(course.reviews_avg_rating || 0)
            return <article className="landing-course-card" key={course.id}>
              <a className="landing-course-card-link" href={`/courses/${course.id}`}>
                <div className="landing-course-art">
                  {thumbnail ? <img src={thumbnail} alt="" loading="lazy" /> : <span aria-hidden="true">♫</span>}
                  <span className="landing-course-category">{categoryName}</span>
                </div>
                <div className="landing-course-body">
                  <div className="landing-course-title-row"><h3>{course.title}</h3><span className="landing-course-rating">★ {rating > 0 ? rating.toFixed(1) : t('noRatings')}</span></div>
                  <p>{course.description}</p>
                  <div className="landing-course-meta"><span>{t(`level_${course.level}`, { defaultValue: course.level })}</span><strong>{Number(course.price) === 0 ? t('free') : `${course.price} ${course.currency}`}</strong></div>
                  <div className="landing-course-footer"><small>{course.instructor?.name || '—'}</small><span>{t('viewCourse')} <b aria-hidden="true">↗</b></span></div>
                </div>
              </a>
            </article>
          })}
        </div>
      ) : <p className="muted-note">{t('catalogNoResults')}</p>}
    </section>)}
  </div>
}
