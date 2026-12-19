import { useTranslation } from 'react-i18next'

export default function CatalogFilters({ values, categories, onChange, onApply, onClear }) {
  const { t } = useTranslation()
  const instruments = categories.filter((category) => category.category_type === 'instrument')
  const subjects = categories.filter((category) => category.category_type === 'subject')

  function toggleCategory(id) {
    const selected = values.categoryIds.includes(id)
    onChange({
      ...values,
      categoryIds: selected
        ? values.categoryIds.filter((item) => item !== id)
        : [...values.categoryIds, id],
    })
  }

  return (
    <form className="catalog-filters" onSubmit={(event) => { event.preventDefault(); onApply() }}>
      <div className="catalog-finder">
        <span aria-hidden="true">⌕</span>
        <input id="catalog-search" type="search" maxLength={200} value={values.search}
          aria-label={t('catalogSearch')} placeholder={t('catalogSearchPlaceholder')}
          onChange={(event) => onChange({ ...values, search: event.target.value })} />
        <button className="primary-link" type="submit">{t('applyFilters')}</button>
      </div>

      {instruments.length > 0 && <fieldset className="catalog-instrument-pills">
        <legend>{t('catalogInstruments')}</legend>
        <div>
          <button className={!values.categoryIds.length ? 'selected' : ''} type="button" onClick={() => onChange({ ...values, categoryIds: [] })}>{t('allCourses')}</button>
          {instruments.map((category) => <label className={values.categoryIds.includes(String(category.id)) ? 'selected' : ''} key={category.id}>
            <input type="checkbox" checked={values.categoryIds.includes(String(category.id))}
              onChange={() => toggleCategory(String(category.id))} />
            <span>{category.name}</span>
          </label>)}
        </div>
      </fieldset>}

      <details className="catalog-more-filters">
        <summary>{t('moreFilters')}</summary>
        <div className="catalog-more-grid">
          <label className="catalog-field">
            <span>{t('difficulty')}</span>
            <select value={values.level} onChange={(event) => onChange({ ...values, level: event.target.value })}>
              <option value="">{t('allLevels')}</option>
              <option value="beginner">{t('beginner')}</option>
              <option value="intermediate">{t('intermediate')}</option>
              <option value="advanced">{t('advanced')}</option>
            </select>
          </label>
          <label className="catalog-field">
            <span>{t('currency')}</span>
            <select value={values.currency} onChange={(event) => onChange({ ...values, currency: event.target.value })}>
              <option value="">{t('allCurrencies')}</option>
              <option value="JOD">دينار أردني</option><option value="USD">دولار أمريكي</option><option value="EUR">يورو</option>
            </select>
          </label>
          <label className="catalog-field">
            <span>{t('minimumPrice')}</span>
            <input type="number" min="0" step="0.01" disabled={!values.currency} value={values.minPrice}
              onChange={(event) => onChange({ ...values, minPrice: event.target.value })} />
          </label>
          <label className="catalog-field">
            <span>{t('maximumPrice')}</span>
            <input type="number" min={values.minPrice || '0'} step="0.01" disabled={!values.currency} value={values.maxPrice}
              onChange={(event) => onChange({ ...values, maxPrice: event.target.value })} />
          </label>
          <label className="catalog-field">
            <span>{t('sortCourses')}</span>
            <select value={`${values.sort}:${values.direction}`} onChange={(event) => {
              const [sort, direction] = event.target.value.split(':')
              onChange({ ...values, sort, direction })
            }}>
              <option value="date:desc">{t('sortNewest')}</option><option value="popularity:desc">{t('sortPopular')}</option>
              <option value="price:asc">{t('sortPriceLow')}</option><option value="price:desc">{t('sortPriceHigh')}</option>
              <option value="title:asc">{t('sortTitle')}</option>
            </select>
          </label>
          {subjects.length > 0 && <fieldset className="catalog-options">
            <legend>{t('catalogSubjects')}</legend>
            {subjects.map((category) => <label key={category.id}>
              <input type="checkbox" checked={values.categoryIds.includes(String(category.id))}
                onChange={() => toggleCategory(String(category.id))} />{category.name}
            </label>)}
          </fieldset>}
        </div>
      </details>

      <div className="catalog-filter-actions">
        <button className="language-switch" type="button" onClick={onClear}>{t('clearFilters')}</button>
      </div>
    </form>
  )
}
