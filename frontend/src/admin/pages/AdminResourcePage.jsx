import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import AdminSidebar from '../components/AdminSidebar'
import SignOutButton from '../../auth/SignOutButton'
import CourseManagement from '../../instructor/components/CourseManagement'

const resourceConfig = {
  courses: { key: 'adminCourses', endpoint: '/api/v1/courses?per_page=100', title: (item) => item.title, subtitle: (item) => `${item.instructor?.name || '—'} · ${item.category?.name || '—'}`, state: (item) => item.status },
  instructors: { key: 'adminInstructors', endpoint: '/api/v1/instructors?per_page=100', title: (item) => item.name, subtitle: (item) => item.email, state: (item) => item.approval_status },
  students: { key: 'adminStudents', endpoint: '/api/v1/students?per_page=100', title: (item) => item.name, subtitle: (item) => item.email, state: (item) => item.status },
  categories: { key: 'adminCategories', endpoint: '/api/v1/categories?per_page=100', title: (item) => item.name, subtitle: (item) => item.description || item.slug, state: (item) => item.status },
  payments: { key: 'adminPayments', endpoint: '/api/v1/payments?per_page=100', title: (item) => item.transaction_id || `#${item.id}`, subtitle: (item) => `${item.currency} ${item.amount} · ${item.payment_method}`, state: (item) => item.status },
}

export default function AdminResourcePage({ resource }) {
  const { t } = useTranslation()
  const config = resourceConfig[resource] || resourceConfig.courses
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [categoryName, setCategoryName] = useState('')
  const [categoryDescription, setCategoryDescription] = useState('')
  const [saving, setSaving] = useState('')
  const [notice, setNotice] = useState('')
  const [categories, setCategories] = useState([])
  const [managedCourse, setManagedCourse] = useState(null)

  const loadRecords = useCallback(async () => {
    try {
      const session = apiData(await apiRequest('/api/v1/session'))
      if (session.role !== 'admin') throw new Error(t('adminAccessRequired'))
      const result = await apiRequest(config.endpoint)
      setRecords(apiData(result) || [])
      if (resource === 'courses') {
        const categoryResult = await apiRequest('/api/v1/categories?per_page=100&status=active')
        setCategories(apiData(categoryResult) || [])
      }
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [config.endpoint, resource, t])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadRecords() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadRecords])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return records
    return records.filter((item) => `${config.title(item)} ${config.subtitle(item)} ${config.state(item)}`.toLowerCase().includes(term))
  }, [records, search, config])

  async function updateRecord(item, body, noticeKey) {
    const path = resource === 'courses' ? `/api/v1/courses/${item.id}`
      : resource === 'instructors' ? `/api/v1/instructors/${item.id}`
        : resource === 'students' ? `/api/v1/students/${item.id}`
          : `/api/v1/categories/${item.id}`
    setSaving(String(item.id))
    setError('')
    try {
      let updated
      if (resource === 'courses' && body.status === 'published') {
        updated = apiData(await apiRequest(`/api/v1/courses/${item.id}/review`, { method: 'POST', body: { decision: 'approve' } }))
      } else if (resource === 'courses' && body.status === 'draft') {
        updated = apiData(await apiRequest(`/api/v1/courses/${item.id}/unpublish`, { method: 'POST' }))
      } else if (resource === 'courses' && body.status === 'archived') {
        updated = apiData(await apiRequest(`/api/v1/courses/${item.id}/archive`, { method: 'POST' }))
      } else {
        updated = apiData(await apiRequest(path, { method: 'PATCH', body }))
      }
      setRecords((current) => current.map((record) => record.id === item.id ? { ...record, ...updated } : record))
      setNotice(t(noticeKey, { name: config.title(item) }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving('')
    }
  }

  async function deleteCategory(item) {
    if (!window.confirm(t('confirmDeleteCategory'))) return
    setSaving(String(item.id))
    try {
      await apiRequest(`/api/v1/categories/${item.id}`, { method: 'DELETE' })
      setRecords((current) => current.filter((record) => record.id !== item.id))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving('')
    }
  }

  async function createCategory(event) {
    event.preventDefault()
    setSaving('new')
    try {
      const created = apiData(await apiRequest('/api/v1/categories', { method: 'POST', body: { name: categoryName, description: categoryDescription, status: 'active' } }))
      setRecords((current) => [...current, created])
      setCategoryName('')
      setCategoryDescription('')
      setNotice(t('categoryCreatedNotice'))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving('')
    }
  }

  function actions(item) {
    const disabled = saving === String(item.id)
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

  return (
    <div className="dashboard-app">
      <AdminSidebar />
      <main className="dashboard-main">
        <header className="dashboard-topbar"><div className="breadcrumb"><a href="/admin">{t('adminDashboard')}</a><span aria-hidden="true">/</span><strong>{t(config.key)}</strong></div><div className="topbar-actions"><SignOutButton role="admin" /><span className="avatar avatar-admin">م</span></div></header>
        <div className="dashboard-content">
          <section className="welcome-row"><div><p className="eyebrow">{t('administration')}</p><h1>{t(config.key)}</h1><p className="page-subtitle">{t('adminResourceSubtitle')}</p></div><button className="button button-outline" type="button" onClick={() => { setLoading(true); void loadRecords() }}>{t('refresh')}</button></section>
          {notice && <p className="notice-banner" role="status">{notice}<button type="button" aria-label={t('dismiss')} onClick={() => setNotice('')}>×</button></p>}
          {resource === 'categories' && <form className="admin-create-form" onSubmit={createCategory}><label className="field"><span>{t('categoryName')}</span><input required value={categoryName} onChange={(event) => setCategoryName(event.target.value)} /></label><label className="field"><span>{t('description')}</span><input value={categoryDescription} onChange={(event) => setCategoryDescription(event.target.value)} /></label><button className="button button-primary" disabled={saving === 'new'}>{t('createCategory')}</button></form>}
          {resource !== 'payments' && <label className="admin-search"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('searchRecords')} /></label>}
          {error && <div className="error-panel" role="alert"><span>{error}</span><button className="button button-outline" onClick={() => void loadRecords()} type="button">{t('tryAgain')}</button></div>}
          {loading ? <div className="loading-panel">{t('loadingRecords')}</div> : !error && filtered.length === 0 ? <div className="empty-panel compact-empty"><h3>{t('noRecords')}</h3></div> : !error && <div className="admin-resource-list">{filtered.map((item) => <article className="admin-resource-card" key={item.id}><div className="admin-resource-copy"><span className={`status-pill status-${String(config.state(item)).toLowerCase()}`}>{t(`status_${config.state(item)}`, { defaultValue: config.state(item) })}</span><h3>{config.title(item)}</h3><p>{config.subtitle(item)}</p>{resource === 'courses' && <small>{item.price === '0.00' || Number(item.price) === 0 ? t('free') : `${item.price} ${item.currency}`}</small>}{resource === 'payments' && <small>{item.paid_at || t('notPaid')}</small>}</div><div className="admin-resource-actions">{actions(item)}</div></article>)}</div>}
          {managedCourse && <div className="modal-backdrop" role="presentation"><div className="modal-panel wide-modal" role="dialog" aria-modal="true" aria-label={t('courseManagement')}><CourseManagement course={managedCourse} categories={categories} onClose={() => setManagedCourse(null)} onCourseUpdated={(updated) => { setManagedCourse((current) => ({ ...current, ...updated })); setRecords((current) => current.map((item) => item.id === updated.id ? { ...item, ...updated } : item)) }} onCourseDeleted={(id) => setRecords((current) => current.filter((item) => item.id !== id))} /></div></div>}
        </div>
      </main>
    </div>
  )
}
