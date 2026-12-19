import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../api/client'
import { fetchStudentPreferences } from '../auth/preferencesSlice'
import i18n from '../i18n'
import { renderPagination } from '../components/Pagination'
import { renderCourseCard } from './CourseCard'
import CatalogFilters from './CatalogFilters'
import { renderCatalogPageLayout } from './CatalogPageLayout'
import { fetchCatalog, fetchCatalogCategories, pageChanged, preferencesApplied } from './catalogSlice'
import './catalog.css'

export default function CourseCatalogPage() {
  const { t } = useTranslation()
  const locale = i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'ar'
  const dispatch = useDispatch()
  const { filters, page, items, pagination, loading, error, categoryError } = useSelector((state) => state.catalog)
  const { isAuthenticated, accountType, account } = useSelector((state) => state.auth)
  const [categoryAttempt, setCategoryAttempt] = useState(0)
  const [access, setAccess] = useState('checking')

  useEffect(() => {
    let active = true
    async function checkAccess() {
      try {
        const session = apiData(await apiRequest('/api/v1/session'))
        if (!active) return
        if (session.role !== 'student') {
          window.location.replace('/login?returnTo=courses')
          return
        }

        const query = new URLSearchParams(window.location.search)
        const hasCourseFilters = query.has('level') || query.has('category_ids[]') || query.has('category_id')
        if (!hasCourseFilters) {
          try {
            const preferences = await dispatch(fetchStudentPreferences()).unwrap()
            const selected = new Set(preferences.selected_category_ids.map(String))
            const categoryIds = preferences.categories.map(({ id }) => String(id)).filter((id) => selected.has(id))
            if (active && preferences.learning_level && categoryIds.length) {
              dispatch(preferencesApplied({ learningLevel: preferences.learning_level, categoryIds }))
            }
          } catch {
            // Keep the catalog available if saved preferences cannot be loaded.
          }
        }
        if (active) setAccess('allowed')
      } catch {
        if (active) window.location.replace('/login?returnTo=courses')
      }
    }
    void checkAccess()
    return () => { active = false }
  }, [dispatch])

  useEffect(() => {
    if (access === 'allowed') void dispatch(fetchCatalog({ filters, page }))
  }, [access, dispatch, filters, page, locale])

  useEffect(() => {
    if (access !== 'allowed') return undefined
    void dispatch(fetchCatalogCategories())
    return undefined
  }, [access, dispatch, locale, categoryAttempt])

  return renderCatalogPageLayout(
      <main className="catalog-shell" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
        <div className="catalog-heading">
          <p className="eyebrow">{t('catalogEyebrow')}</p>
          <h1>{t('catalogTitle')}</h1>
          <p>{t('catalogDescription')}</p>
        </div>
        {access === 'checking' ? (
          <p className="catalog-state" role="status">{t('checkingStudentSession')}</p>
        ) : (
          <div className="catalog-layout" dir="ltr">
            <section className="catalog-filter-sidebar" aria-label={t('catalogFilters')} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
              {categoryError && (
                <div className="catalog-error" role="alert">
                  <p>{categoryError}</p>
                  <button type="button" onClick={() => setCategoryAttempt((attempt) => attempt + 1)}>{t('tryAgain')}</button>
                </div>
              )}
              <CatalogFilters />
            </section>
            <section id="course-results" className="catalog-results" aria-label={t('catalogTitle')} dir={locale === 'ar' ? 'rtl' : 'ltr'}>
              {loading ? (
                <p role="status">{t('loadingCourses')}</p>
              ) : error ? (
                <div className="catalog-error" role="alert">
                  <p>{error}</p>
                  <button type="button" onClick={() => void dispatch(fetchCatalog({ filters, page }))}>{t('tryAgain')}</button>
                </div>
              ) : items.length === 0 ? (
                <p role="status">{t('catalogNoResults')}</p>
              ) : (
                <>
                  <p className="catalog-count" role="status">{t('catalogResultCount', { count: pagination.total })}</p>
                  <div className="catalog-grid">
                    {items.map((course) => renderCourseCard(course, t, locale))}
                  </div>
                  {renderPagination(pagination.current_page, pagination.last_page, pagination.total, (next) => dispatch(pageChanged(next)), t)}
                </>
              )}
            </section>
          </div>
        )}
      </main>
    , t, isAuthenticated, accountType, account,
  )
}
