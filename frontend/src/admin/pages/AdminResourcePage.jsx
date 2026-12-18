import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import Pagination from '../../components/Pagination'
import CourseManagement from '../../instructor/components/CourseManagement'
import AdminLayout from '../components/AdminLayout'
import {
  adminRecordChanged,
  adminRecordRemoved,
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminResources,
  fetchCourseCategories,
  moderateReportedReview,
  updateAdminRecord,
} from '../adminSlice'

const resourceConfig = {
  courses: { key: 'adminCourses', title: (item) => item.title, subtitle: (item) => `${item.instructor?.name || '—'} · ${item.category?.name || '—'}`, state: (item) => item.status },
  instructors: { key: 'adminInstructors', title: (item) => item.name, subtitle: (item) => item.email, state: (item) => item.approval_status },
  students: { key: 'adminUsers', title: (item) => item.name, subtitle: (item) => item.email, state: (item) => item.status },
  categories: { key: 'adminCategories', title: (item) => item.name, subtitle: (item) => item.description || item.slug, state: (item) => item.status },
  payments: { key: 'adminPayments', title: (item) => item.transaction_id || `#${item.id}`, subtitle: (item) => `${item.currency} ${item.amount} · ${item.payment_method}`, state: (item) => item.status },
  rewards: { key: 'adminRewards', title: (item) => item.name, subtitle: (item) => item.description || item.criteria, state: () => 'available' },
}

function ReportCard({ report, saving, onModerate, t }) {
  const course = report.enrollment?.course
  const author = report.enrollment?.user
  return (
    <article className="moderation-card">
      <div className="moderation-card-heading">
        <div><span className="eyebrow">{t('reportedCourseReview')}</span><h3>{course?.title || t('unknownCourse')}</h3></div>
        <span className="status-pill status-pending">{t('reportPending')}</span>
      </div>
      <div className="moderation-review">
        <div className="moderation-review-meta"><strong>{author?.name || t('student')}</strong><span aria-label={t('ratingOutOfFive')}>{'★'.repeat(Number(report.rating))}</span></div>
        {report.comment && <p>{report.comment}</p>}
      </div>
      <dl className="moderation-reason"><dt>{t('reportReason')}</dt><dd>{report.report_reason}</dd></dl>
      <small className="muted-note">{report.reported_at ? new Date(report.reported_at).toLocaleString() : ''}</small>
      <div className="moderation-actions">
        <button className="button button-outline" type="button" disabled={saving} onClick={() => void onModerate(report, 'dismiss')}>{t('dismissReport')}</button>
        <button className="button button-reject" type="button" disabled={saving} onClick={() => void onModerate(report, 'hide')}>{t('hideReview')}</button>
      </div>
    </article>
  )
}

export default function AdminResourcePage({ resource }) {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const config = resourceConfig[resource]
  const section = useSelector((state) => state.admin.resources[resource])
  const categories = useSelector((state) => state.admin.courseCategories)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [categoryName, setCategoryName] = useState('')
  const [categoryDescription, setCategoryDescription] = useState('')
  const [saving, setSaving] = useState('')
  const [notice, setNotice] = useState('')
  const [localError, setLocalError] = useState('')
  const [managedCourse, setManagedCourse] = useState(null)
  const records = useMemo(() => section?.items || [], [section?.items])
  const pagination = section?.pagination || { current_page: 1, last_page: 1, total: 0 }
  const loading = section?.loading ?? true
  const error = localError || section?.error || ''
  const isModerationQueue = resource === 'reports' || resource === 'moderation'

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void dispatch(fetchAdminResources({ resource, page, search }))
    }, 200)
    return () => window.clearTimeout(timer)
  }, [dispatch, page, resource, search])

  useEffect(() => {
    if (resource === 'courses') void dispatch(fetchCourseCategories())
  }, [dispatch, resource])

  const filtered = useMemo(() => {
    if (!search.trim() || ['students', 'instructors', 'courses', 'categories', 'rewards'].includes(resource)) return records
    const term = search.trim().toLowerCase()
    return records.filter((item) => `${item.comment || ''} ${item.report_reason || ''} ${item.enrollment?.course?.title || ''} ${item.enrollment?.user?.name || ''}`.toLowerCase().includes(term))
  }, [records, resource, search])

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
    } catch (requestError) {
      setLocalError(requestError)
    } finally {
      setSaving('')
    }
  }

  async function moderate(report, decision) {
    setSaving(String(report.id))
    setLocalError('')
    try {
      await dispatch(moderateReportedReview({ reviewId: report.id, decision })).unwrap()
      setNotice(t(decision === 'hide' ? 'reviewHiddenNotice' : 'reportDismissedNotice'))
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
      <button className="button button-soft" type="button" onClick={() => setManagedCourse(item)}>{t('manageCourse')}</button>
      <button className="button button-outline" type="button" disabled={disabled} onClick={() => void updateRecord(item, { is_featured: !item.is_featured }, 'adminRecordUpdated')}>{t(item.is_featured ? 'unfeatureCourse' : 'featureCourse')}</button>
      {item.status === 'pending_review' && <button className="button button-approve" type="button" disabled={disabled} onClick={() => void updateRecord(item, { status: 'published' }, 'adminRecordUpdated')}>{t('publishCourse')}</button>}
      {item.status === 'published' && <button className="button button-outline" type="button" disabled={disabled} onClick={() => void updateRecord(item, { status: 'draft' }, 'adminRecordUpdated')}>{t('unpublishCourse')}</button>}
      {item.status !== 'archived' && item.status !== 'pending_review' && <button className="button button-reject" type="button" disabled={disabled} onClick={() => void updateRecord(item, { status: 'archived' }, 'adminRecordUpdated')}>{t('archiveCourse')}</button>}
    </>
    if (resource === 'instructors') return item.approval_status === 'pending'
      ? <><button className="button button-approve" type="button" disabled={disabled} onClick={() => void updateRecord(item, { approval_status: 'approved' }, 'adminRecordUpdated')}>{t('approve')}</button><button className="button button-reject" type="button" disabled={disabled} onClick={() => void updateRecord(item, { approval_status: 'rejected', rejection_reason: t('rejectedByAdmin') }, 'adminRecordUpdated')}>{t('reject')}</button></>
      : <button className="button button-outline" type="button" disabled={disabled} onClick={() => void updateRecord(item, { status: item.status === 'active' ? 'suspended' : 'active' }, 'adminRecordUpdated')}>{t(item.status === 'active' ? 'suspendAccount' : 'activateAccount')}</button>
    if (resource === 'students') return <button className="button button-outline" type="button" disabled={disabled} onClick={() => void updateRecord(item, { status: item.status === 'active' ? 'suspended' : 'active' }, 'adminRecordUpdated')}>{t(item.status === 'active' ? 'suspendAccount' : 'activateAccount')}</button>
    if (resource === 'categories') return <><button className="button button-outline" type="button" disabled={disabled} onClick={() => { const name = window.prompt(t('categoryName'), item.name); if (name?.trim()) void updateRecord(item, { name: name.trim() }, 'adminRecordUpdated') }}>{t('edit')}</button><button className="button button-reject" type="button" disabled={disabled} onClick={() => void deleteCategory(item)}>{t('delete')}</button></>
    return <span className="muted-note">{t('readOnly')}</span>
  }

  const title = resource === 'reports' ? 'adminReports' : resource === 'moderation' ? 'adminModeration' : config?.key || 'adminCourses'

  return (
    <AdminLayout title={title}>
      <section className="welcome-row">
        <div><p className="eyebrow">{t('administration')}</p><h1>{t(title)}</h1><p className="page-subtitle">{t(isModerationQueue ? 'reportsSubtitle' : 'adminResourceSubtitle')}</p></div>
        <button className="button button-outline" type="button" onClick={refresh} disabled={loading}>{t('refresh')}</button>
      </section>
      {notice && <p className="notice-banner" role="status">{notice}<button className="icon-button" type="button" aria-label={t('dismiss')} onClick={() => setNotice('')}>×</button></p>}
      {resource === 'categories' && <form className="admin-create-form" onSubmit={createCategory}><label className="field"><span>{t('categoryName')}</span><input required value={categoryName} onChange={(event) => setCategoryName(event.target.value)} /></label><label className="field"><span>{t('description')}</span><input value={categoryDescription} onChange={(event) => setCategoryDescription(event.target.value)} /></label><button className="button button-primary" type="submit" disabled={saving === 'new'}>{t('createCategory')}</button></form>}
      <label className="admin-search"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder={t(isModerationQueue ? 'searchReports' : 'searchRecords')} /></label>
      {error && <div className="error-panel" role="alert"><span>{error}</span><button className="button button-outline" onClick={refresh} type="button">{t('tryAgain')}</button></div>}
      {loading ? <div className="loading-panel" role="status">{t(isModerationQueue ? 'loadingReports' : 'loadingRecords')}</div>
        : !error && filtered.length === 0 ? <div className="empty-panel compact-empty"><h3>{t(isModerationQueue ? 'noPendingReports' : 'noRecords')}</h3></div>
          : !error && isModerationQueue ? <div className="moderation-list">{filtered.map((report) => <ReportCard key={report.id} report={report} saving={saving === String(report.id)} onModerate={moderate} t={t} />)}</div>
            : !error && <div className="admin-resource-list">{filtered.map((item) => <article className="admin-resource-card" key={item.id}><div className="admin-resource-copy"><span className={`status-pill status-${String(config.state(item)).toLowerCase()}`}>{t(`status_${config.state(item)}`, { defaultValue: config.state(item) })}</span><h3>{config.title(item)}</h3><p>{config.subtitle(item)}</p>{resource === 'courses' && <small>{Number(item.price) === 0 ? t('free') : `${item.price} ${item.currency}`}</small>}{resource === 'payments' && <small>{item.paid_at || t('notPaid')}</small>}</div><div className="admin-resource-actions">{actions(item)}</div></article>)}</div>}
      {!loading && !error && <Pagination currentPage={pagination.current_page} lastPage={pagination.last_page} total={pagination.total} onPageChange={setPage} />}
      {managedCourse && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setManagedCourse(null) }}><div className="modal-panel wide-modal" role="dialog" aria-modal="true" aria-label={t('courseManagement')}><CourseManagement course={managedCourse} categories={categories} onClose={() => setManagedCourse(null)} onCourseUpdated={(updated) => { setManagedCourse((current) => ({ ...current, ...updated })); dispatch(adminRecordChanged({ resource: 'courses', item: updated })) }} onCourseDeleted={(id) => { dispatch(adminRecordRemoved({ resource: 'courses', itemId: id })); setManagedCourse(null) }} /></div></div>}
    </AdminLayout>
  )
}
