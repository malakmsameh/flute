import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../api/client'
import i18n from '../i18n'
import Pagination from '../components/Pagination'
import StudentCourseLayout from './StudentCourseLayout'
import CourseCard from './CourseCard'
import CatalogFilters from './CatalogFilters'
import { fetchCatalog, filtersApplied, pageChanged } from './catalogSlice'
import './catalog.css'

async function loadCategories() {
  const categories = []
  let page = 1
  let lastPage
  do {
    const result = await apiRequest(`/api/v1/categories?status=active&per_page=100&page=${page}`)
    categories.push(...(apiData(result) || []))
    lastPage = result.last_page || 1
    page += 1
  } while (page <= lastPage)
  return categories
}

export default function CourseCatalogPage() {
  const { t } = useTranslation()
  const locale = i18n.resolvedLanguage || 'ar'
  const dispatch = useDispatch()
  const { filters, page, items, pagination, loading, error } = useSelector((state) => state.catalog)
  const [draft, setDraft] = useState(filters)
  const [categories, setCategories] = useState([])
  const [categoryError, setCategoryError] = useState('')
  const [categoryAttempt, setCategoryAttempt] = useState(0)

  useEffect(() => {
    void dispatch(fetchCatalog({ filters, page }))
  }, [dispatch, filters, page, locale])

  useEffect(() => {
    let active = true
    loadCategories().then((result) => {
      if (active) {
        setCategories(result)
        setCategoryError('')
      }
    }).catch((requestError) => {
      if (active) setCategoryError(requestError.message)
    })
    return () => { active = false }
  }, [locale, categoryAttempt])

  function applyFilters() {
    dispatch(filtersApplied({ ...draft, search: draft.search.trim() }))
  }

  function clearFilters() {
    const cleared = {
      search: '', categoryIds: [], level: '', minPrice: '', maxPrice: '',
      currency: '', sort: 'date', direction: 'desc',
    }
    setDraft(cleared)
    dispatch(filtersApplied(cleared))
  }

  return (
    <StudentCourseLayout page="courses">
      <div className="catalog-shell">
        <div className="catalog-heading">
          <p className="eyebrow">{t('catalogEyebrow')}</p>
          <h1>{t('catalogTitle')}</h1>
          <p>{t('catalogDescription')}</p>
        </div>
        <div className="catalog-layout">
          <aside>
            {categoryError && (
              <div className="catalog-error" role="alert">
                <p>{categoryError}</p>
                <button type="button" onClick={() => setCategoryAttempt((attempt) => attempt + 1)}>{t('tryAgain')}</button>
              </div>
            )}
            <CatalogFilters values={draft} categories={categories} onChange={setDraft}
              onApply={applyFilters} onClear={clearFilters} />
          </aside>
          <section className="catalog-results" aria-label={t('catalogTitle')}>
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
                  {items.map((course) => <CourseCard key={course.id} course={course} />)}
                </div>
                <Pagination currentPage={pagination.current_page} lastPage={pagination.last_page}
                  total={pagination.total} onPageChange={(next) => dispatch(pageChanged(next))} />
              </>
            )}
          </section>
        </div>
      </div>
    </StudentCourseLayout>
  )
}
