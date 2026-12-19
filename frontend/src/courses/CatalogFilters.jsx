import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { draftChanged, filtersApplied, filtersCleared } from './catalogSlice'

export default function CatalogFilters() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const { draft: values, categories } = useSelector((state) => state.catalog)

  function toggleCategory(id) {
    const selected = values.categoryIds.includes(id)
    dispatch(draftChanged({
      ...values,
      categoryIds: selected
        ? values.categoryIds.filter((item) => item !== id)
        : [...values.categoryIds, id],
    }))
  }

  return (
    <form className="catalog-filters" onSubmit={(event) => { event.preventDefault(); dispatch(filtersApplied({ ...values, search: values.search.trim() })) }}>
      <div className="catalog-filter-heading">
        <h2>{t('catalogFilters')}</h2>
        <button className="catalog-clear-button" type="button" onClick={() => dispatch(filtersCleared())}>{t('clearFilters')}</button>
      </div>
      <label className="catalog-field">
        <span>{t('catalogSearch')}</span>
        <input id="catalog-search" type="search" maxLength={200} value={values.search}
          placeholder={t('catalogSearchPlaceholder')}
          onChange={(event) => dispatch(draftChanged({ ...values, search: event.target.value }))} />
      </label>
      <label className="catalog-field">
        <span>{t('difficulty')}</span>
        <select value={values.level} onChange={(event) => dispatch(draftChanged({ ...values, level: event.target.value }))}>
          <option value="">{t('allLevels')}</option>
          <option value="beginner">{t('beginner')}</option>
          <option value="intermediate">{t('intermediate')}</option>
          <option value="advanced">{t('advanced')}</option>
        </select>
      </label>
      <label className="catalog-field">
        <span>{t('sortCourses')}</span>
        <select value={`${values.sort}:${values.direction}`} onChange={(event) => {
          const [sort, direction] = event.target.value.split(':')
          dispatch(draftChanged({ ...values, sort, direction }))
        }}>
          <option value="date:desc">{t('sortNewest')}</option>
          <option value="popularity:desc">{t('sortPopular')}</option>
          <option value="title:asc">{t('sortTitle')}</option>
        </select>
      </label>
      {['instrument', 'subject'].map((type) => {
        const options = categories.filter((category) => category.category_type === type)
        if (!options.length) return null
        return (
          <fieldset className="catalog-options" key={type}>
            <legend>{t(type === 'instrument' ? 'catalogInstruments' : 'catalogSubjects')}</legend>
            {options.map((category) => (
              <label key={category.id}>
                <input type="checkbox" checked={values.categoryIds.includes(String(category.id))}
                  onChange={() => toggleCategory(String(category.id))} />
                {category.name}
              </label>
            ))}
          </fieldset>
        )
      })}
      <div className="catalog-filter-actions">
        <button className="primary-link" type="submit">{t('applyFilters')}</button>
      </div>
    </form>
  )
}
