import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { renderPagination } from '../../components/Pagination'
import CourseManagement from '../../instructor/components/CourseManagement'
import { clearCourseDeletedMarker, clearCourseWorkspace, setCourseWorkspace } from '../../ui/uiSlice'
import { renderAdminLayout, useAdminLayoutData } from '../components/AdminLayout'
import {
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminResources,
  fetchCourseCategories,
  resolveReportedReview,
  updateAdminRecord,
} from '../adminSlice'

const resourceConfig = {
  courses: { key: 'adminCourses', title: (item) => item.title, subtitle: (item) => `${item.instructor?.name || '—'} · ${item.category?.name || '—'}`, state: (item) => item.status },
  students: { key: 'adminUsers', title: (item) => item.name, subtitle: (item) => item.email, state: (item) => item.status },
  categories: { key: 'adminCategories', title: (item) => item.name, subtitle: (item) => item.description || item.slug, state: (item) => item.status },
  payments: { key: 'adminPayments', title: (item) => item.transaction_id || `#${item.id}`, subtitle: (item) => `${item.currency} ${item.amount} · ${item.payment_method}`, state: (item) => item.status },
  rewards: { key: 'adminRewards', title: (item) => item.name, subtitle: (item) => item.description || item.criteria, state: () => 'available' },
}

function renderReportRow(report, saving, onResolve, t) {
  const course = report.enrollment?.course
  const student = report.enrollment?.user
  return <tr key={report.id}>
    <td>{course?.title || t('unknownCourse')}</td>
    <td>{student?.name || t('student')}<small className="admin-cell-note">{student?.email || ''}</small></td>
    <td><span className="admin-rating" aria-label={t('ratingOutOfFive')}>{'★'.repeat(Number(report.rating))} <small>{report.rating}/5</small></span></td>
    <td className="admin-long-cell">{report.comment || '—'}</td>
    <td className="admin-long-cell">{report.report_reason || '—'}</td>
    <td>{report.reported_at ? new Date(report.reported_at).toLocaleString() : '—'}</td>
    <td><span className="status-pill status-pending">{t('reportPending')}</span></td>
    <td><div className="admin-resource-actions">
      <button className="button button-outline" type="button" disabled={saving} onClick={() => void onResolve(report, 'dismiss')}>{t('dismissReport')}</button>
      <button className="button button-reject" type="button" disabled={saving} onClick={() => void onResolve(report, 'hide')}>{t('hideReview')}</button>
    </div></td>
  </tr>
}

function additionalDetails(resource, item, t) {
  if (resource === 'courses') {
    const price = Number(item.price) === 0 ? t('free') : `${item.price} ${item.currency}`
    return `${price} · ${t(`level_${item.level}`, { defaultValue: item.level })} · ${item.lessons_count ?? 0} ${t('lessons')} · ${item.enrollments_count ?? 0} ${t('students')}`
  }
  if (resource === 'students') return item.phone || '—'
  if (resource === 'categories') return item.slug || '—'
  if (resource === 'payments') return [item.enrollment?.user?.name, item.enrollment?.course?.title, item.paid_at ? new Date(item.paid_at).toLocaleDateString() : t('notPaid')].filter(Boolean).join(' · ')
  if (resource === 'rewards') return item.criteria || '—'
  return '—'
}

export default function AdminResourcePage() {
  const resource = window.location.pathname.replace(/\/$/, '').split('/')[2]
  const { t } = useTranslation()
  const layout = useAdminLayoutData()
  const dispatch = useDispatch()
  const config = resourceConfig[resource]
  const section = useSelector((state) => state.admin.resources[resource])
  const categories = useSelector((state) => state.admin.courseCategories)
  const courseWorkspace = useSelector((state) => state.ui.courseWorkspace)
  const lastCourseDeletedId = useSelector((state) => state.ui.lastCourseDeletedId)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [categoryName, setCategoryName] = useState('')
  const [categoryDescription, setCategoryDescription] = useState('')
  const [saving, setSaving] = useState('')
  const [notice, setNotice] = useState('')
  const [localError, setLocalError] = useState('')
  const managedCourse = courseWorkspace?.source === 'admin' ? courseWorkspace.course : null
  const records = useMemo(() => section?.items || [], [section?.items])
  const pagination = section?.pagination || { current_page: 1, last_page: 1, total: 0 }
  const loading = section?.loading ?? true
  const error = localError || section?.error || ''
  const isReportsPage = resource === 'reports'

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void dispatch(fetchAdminResources({ resource, page, search }))
    }, 200)
    return () => window.clearTimeout(timer)
  }, [dispatch, page, resource, search])

  useEffect(() => {
    if (resource === 'courses') void dispatch(fetchCourseCategories())
  }, [dispatch, resource])

  useEffect(() => {
    if (!lastCourseDeletedId || resource !== 'courses') return
    const timer = window.setTimeout(() => {
      if (records.length === 0 && page > 1) setPage((current) => current - 1)
      else void dispatch(fetchAdminResources({ resource, page, search }))
      dispatch(clearCourseDeletedMarker())
    }, 0)
    return () => window.clearTimeout(timer)
  }, [dispatch, lastCourseDeletedId, page, records.length, resource, search])

  function openCourseManagement(course) {
    dispatch(setCourseWorkspace({ course, categories, initialSection: 'lessons', source: 'admin', embedded: false }))
  }

  const filtered = useMemo(() => {
    if (!search.trim() || resource !== 'payments') return records
    const term = search.trim().toLowerCase()
    return records.filter((item) => `${resourceConfig[resource].title(item)} ${resourceConfig[resource].subtitle(item)} ${additionalDetails(resource, item, t)}`.toLowerCase().includes(term))
  }, [records, resource, search, t])

  function refresh() {
    setLocalError('')
    void dispatch(fetchAdminResources({ resource, page, search }))
  }

  async function updateRecord(item, body, noticeKey) {
    setSaving(String(item.id))
    setLocalError('')
    try {
      await dispatch(updateAdminRecord({ resource, item, body })).unwrap()
      setNotice(t(noticeKey, { name: config.title(item) }))
    } catch (requestError) {
      setLocalError(requestError)
    } finally {
      setSaving('')
    }
  }

  async function deleteCategory(item) {
    if (!window.confirm(t('confirmDeleteCategory'))) return
    setSaving(String(item.id))
    setLocalError('')
    try {
      await dispatch(deleteAdminCategory(item.id)).unwrap()
      if (records.length === 1 && page > 1) setPage(page - 1)
      else void dispatch(fetchAdminResources({ resource, page, search }))
    } catch (requestError) {
      setLocalError(requestError)
    } finally {
      setSaving('')
    }
  }

  async function createCategory(event) {
    event.preventDefault()
    setSaving('new')
    setLocalError('')
    try {
      await dispatch(createAdminCategory({ name: categoryName, description: categoryDescription, status: 'active' })).unwrap()
      setCategoryName('')
      setCategoryDescription('')
      setNotice(t('categoryCreatedNotice'))
      refresh()
    } catch (requestError) {
      setLocalError(requestError)
    } finally {
      setSaving('')
    }
  }

  async function resolveReport(report, decision) {
    setSaving(String(report.id))
    setLocalError('')
    try {
      await dispatch(resolveReportedReview({ reviewId: report.id, decision })).unwrap()
      setNotice(t(decision === 'hide' ? 'reviewHiddenNotice' : 'reportDismissedNotice'))
      if (records.length === 1 && page > 1) setPage(page - 1)
      else void dispatch(fetchAdminResources({ resource, page, search }))
    } catch (requestError) {
      setLocalError(requestError)
    } finally {
      setSaving('')
    }
  }

  function actions(item) {
    const disabled = saving === String(item.id)
    if (!config) return null
    if (resource === 'courses') return <>
      <button className="button button-soft" type="button" onClick={() => openCourseManagement(item)}>{t('manageCourse')}</button>
      <button className="button button-outline" type="button" disabled={disabled} onClick={() => void updateRecord(item, { is_featured: !item.is_featured }, 'adminRecordUpdated')}>{t(item.is_featured ? 'unfeatureCourse' : 'featureCourse')}</button>
      {item.status === 'pending_review' && <button className="button button-approve" type="button" disabled={disabled} onClick={() => void updateRecord(item, { status: 'published' }, 'adminRecordUpdated')}>{t('publishCourse')}</button>}
      {item.status === 'published' && <button className="button button-outline" type="button" disabled={disabled} onClick={() => void updateRecord(item, { status: 'draft' }, 'adminRecordUpdated')}>{t('unpublishCourse')}</button>}
      {item.status !== 'archived' && item.status !== 'pending_review' && <button className="button button-reject" type="button" disabled={disabled} onClick={() => void updateRecord(item, { status: 'archived' }, 'adminRecordUpdated')}>{t('archiveCourse')}</button>}
    </>
    if (resource === 'students') return <button className="button button-outline" type="button" disabled={disabled} onClick={() => void updateRecord(item, { status: item.status === 'active' ? 'suspended' : 'active' }, 'adminRecordUpdated')}>{t(item.status === 'active' ? 'suspendAccount' : 'activateAccount')}</button>
    if (resource === 'categories') return <><button className="button button-outline" type="button" disabled={disabled} onClick={() => { const name = window.prompt(t('categoryName'), item.name); if (name?.trim()) void updateRecord(item, { name: name.trim() }, 'adminRecordUpdated') }}>{t('edit')}</button><button className="button button-reject" type="button" disabled={disabled} onClick={() => void deleteCategory(item)}>{t('delete')}</button></>
    return <span className="muted-note">{t('readOnly')}</span>
  }

  const title = isReportsPage ? 'adminReports' : config?.key || 'adminCourses'

  return renderAdminLayout(<>
    <section className="welcome-row">
      <div><p className="eyebrow">{t('administration')}</p><h1>{t(title)}</h1><p className="page-subtitle">{t(isReportsPage ? 'reportsSubtitle' : 'adminResourceSubtitle')}</p></div>
      <button className="button button-outline" type="button" onClick={refresh} disabled={loading}>{t('refresh')}</button>
    </section>
    {notice && <p className="notice-banner" role="status">{notice}<button className="icon-button" type="button" aria-label={t('dismiss')} onClick={() => setNotice('')}>×</button></p>}
    {resource === 'categories' && <form className="admin-create-form" onSubmit={createCategory}><label className="field"><span>{t('categoryName')}</span><input required value={categoryName} onChange={(event) => setCategoryName(event.target.value)} /></label><label className="field"><span>{t('description')}</span><input value={categoryDescription} onChange={(event) => setCategoryDescription(event.target.value)} /></label><button className="button button-primary" type="submit" disabled={saving === 'new'}>{t('createCategory')}</button></form>}
    <label className="admin-search"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder={t(isReportsPage ? 'searchReports' : 'searchRecords')} /></label>
    {error && <div className="error-panel" role="alert"><span>{error}</span><button className="button button-outline" onClick={refresh} type="button">{t('tryAgain')}</button></div>}
    {loading ? <div className="loading-panel" role="status">{t(isReportsPage ? 'loadingReports' : 'loadingRecords')}</div>
      : !error && filtered.length === 0 ? <div className="empty-panel compact-empty"><h3>{t(isReportsPage ? 'noPendingReports' : 'noRecords')}</h3></div>
        : !error && isReportsPage ? <div className="table-wrap admin-table-wrap"><table className="dashboard-table admin-data-table admin-report-table">
          <thead><tr><th scope="col">{t('course')}</th><th scope="col">{t('student')}</th><th scope="col">{t('ratingOutOfFive')}</th><th scope="col">{t('reviewText')}</th><th scope="col">{t('reportReason')}</th><th scope="col">{t('reportDate')}</th><th scope="col">{t('courseStatus')}</th><th scope="col">{t('actions')}</th></tr></thead>
          <tbody>{filtered.map((report) => renderReportRow(report, saving === String(report.id), resolveReport, t))}</tbody>
        </table></div>
          : !error && resource === 'payments' ? <div className="table-wrap admin-table-wrap"><table className="dashboard-table admin-data-table admin-payment-table">
            <thead><tr><th scope="col">{t('paymentRecord')}</th><th scope="col">{t('student')}</th><th scope="col">{t('course')}</th><th scope="col">{t('courseCost')}</th><th scope="col">{t('commission')}</th><th scope="col">{t('instructorNet')}</th><th scope="col">{t('courseStatus')}</th></tr></thead>
            <tbody>{filtered.map((item) => {
              const commission = item.enrollment?.commission
              return <tr key={item.id}>
                <td className="admin-record-name">#{item.id}<small className="admin-cell-note">{item.payment_method} · {item.paid_at ? new Date(item.paid_at).toLocaleString() : t('notPaid')}</small></td>
                <td>{item.enrollment?.user?.name || t('student')}<small className="admin-cell-note">{item.enrollment?.user?.email || ''}</small></td>
                <td className="admin-table-detail">{item.enrollment?.course?.title || '—'}</td>
                <td><bdi>{item.amount} {item.currency}</bdi></td>
                <td>{commission ? <><bdi>{commission.commission_amount} {commission.currency}</bdi><small className="admin-cell-note">{commission.commission_rate}%</small></> : '—'}</td>
                <td>{commission ? <bdi>{commission.instructor_amount} {commission.currency}</bdi> : '—'}</td>
                <td><span className={`status-pill status-${String(item.status).toLowerCase()}`}>{t(`status_${item.status}`, { defaultValue: item.status })}</span><small className="admin-cell-note">{commission ? t(`status_${commission.status}`, { defaultValue: commission.status }) : t('commissionPending')}</small></td>
              </tr>
            })}</tbody>
          </table></div>
          : !error && <div className="table-wrap admin-table-wrap"><table className="dashboard-table admin-data-table">
            <thead><tr><th scope="col">{t('record')}</th><th scope="col">{t('details')}</th><th scope="col">{t('additionalDetails')}</th><th scope="col">{t('courseStatus')}</th><th scope="col">{t('actions')}</th></tr></thead>
            <tbody>{filtered.map((item) => {
              const status = config.state(item)
              return <tr key={item.id}>
                <td className="admin-record-name">{config.title(item)}</td>
                <td className="admin-table-detail">{config.subtitle(item) || '—'}</td>
                <td className="admin-table-detail">{additionalDetails(resource, item, t)}</td>
                <td><span className={`status-pill status-${String(status).toLowerCase()}`}>{t(`status_${status}`, { defaultValue: status })}</span></td>
                <td><div className="admin-resource-actions">{actions(item)}</div></td>
              </tr>
            })}</tbody>
          </table></div>}
    {!loading && !error && renderPagination(pagination.current_page, pagination.last_page, pagination.total, setPage, t)}
    {managedCourse && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) dispatch(clearCourseWorkspace()) }}><div className="modal-panel wide-modal" role="dialog" aria-modal="true" aria-label={t('courseManagement')}><CourseManagement /></div></div>}
  </>, title, layout, t)
}
