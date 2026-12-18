import { useTranslation } from 'react-i18next'

export default function Pagination({ currentPage = 1, lastPage = 1, total = 0, onPageChange }) {
  const { t } = useTranslation()
  if (lastPage < 2) return null

  return <nav className="data-pagination" aria-label={t('pagination')}>
    <button type="button" className="button button-outline" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>{t('previous')}</button>
    <span>{t('pageOf', { page: currentPage, total: lastPage })} · {total} {t('records')}</span>
    <button type="button" className="button button-outline" disabled={currentPage >= lastPage} onClick={() => onPageChange(currentPage + 1)}>{t('next')}</button>
  </nav>
}
