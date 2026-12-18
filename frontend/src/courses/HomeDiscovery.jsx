import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { fetchHomeDiscovery } from './homeSlice'
import CourseSection from './CourseSection'
import i18n from '../i18n'
import './discovery.css'

export default function HomeDiscovery() {
  const { t } = useTranslation()
  const locale = i18n.resolvedLanguage || 'ar'
  const dispatch = useDispatch()
  const { featured, popular, recommended, instruments, student, loading, error } =
    useSelector((state) => state.homeDiscovery)

  useEffect(() => {
    void dispatch(fetchHomeDiscovery())
  }, [dispatch, locale])

  return (
    <div className="home-discovery">
      {error && (
        <div className="catalog-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => void dispatch(fetchHomeDiscovery())}>{t('tryAgain')}</button>
        </div>
      )}
      <CourseSection eyebrow={t('featuredCourses')} title={t('featuredCourses')}
        courses={featured} loading={loading} emptyMessage={t('catalogNoResults')} />
      <CourseSection eyebrow={t('popularCourses')} title={t('popularCourses')}
        courses={popular} loading={loading} emptyMessage={t('catalogNoResults')} />
      {student && (
        <CourseSection eyebrow={t('recommendedForYou')} title={t('recommendedForYou')}
          courses={recommended} loading={loading} emptyMessage={t('catalogNoResults')} />
      )}
      {instruments.length > 0 && (
        <section className="instrument-section">
          <p className="eyebrow">{t('browseByInstrument')}</p>
          <h2>{t('catalogInstruments')}</h2>
          <div className="instrument-links">
            {instruments.map((category) => (
              <a key={category.id} href={`/courses?category_ids%5B%5D=${category.id}`}>
                {category.name}
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
