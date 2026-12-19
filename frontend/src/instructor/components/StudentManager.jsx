import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import Pagination from '../../components/Pagination'

export default function StudentManager({ course }) {
  const { t } = useTranslation()
  const [enrollments, setEnrollments] = useState([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadStudents = useCallback(async () => {
    try {
      const result = await apiRequest(`/api/v1/enrollments?course_id=${course.id}&certificates=1&per_page=10&page=${page}`)
      setEnrollments(apiData(result) || [])
      setPages({ current_page: result.current_page || 1, last_page: result.last_page || 1, total: result.total || 0 })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [course.id, page])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadStudents() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadStudents])

  async function addStudent(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const result = apiData(await apiRequest(`/api/v1/courses/${course.id}/students`, { method: 'POST', body: { email } }))
      setEnrollments((current) => [result, ...current])
      setPages((current) => ({ ...current, total: current.total + 1, last_page: Math.max(1, Math.ceil((current.total + 1) / 10)) }))
      setEmail('')
      setNotice(t('studentAddedNotice'))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function blockStudent(enrollment) {
    if (!window.confirm(t('confirmBlockStudent', { name: enrollment.user?.name }))) return
    setSaving(true)
    setError('')
    try {
      const result = apiData(await apiRequest(`/api/v1/enrollments/${enrollment.id}/block`, { method: 'POST' }))
      setEnrollments((current) => current.map((item) => item.id === enrollment.id ? result : item))
      setNotice(t('studentBlockedNotice'))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function issueCertificate(enrollment) {
    if (!window.confirm(t('cert.confirmIssue', { name: enrollment.user?.name }))) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await apiRequest('/api/v1/certificates', { method: 'POST', body: { enrollment_id: enrollment.id } })
      await loadStudents()
      setNotice(t('cert.issuedNotice'))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="course-subsection">
      <div className="subsection-heading"><div><p className="eyebrow">{course.title}</p><h3>{t('courseStudents')}</h3></div><span className="section-count">{pages.total} {t('students')}</span></div>
      <form className="inline-add-form" onSubmit={addStudent}>
        <label className="field"><span>{t('addExistingStudent')}</span><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="student@example.com" /></label>
        <button className="button button-primary" type="submit" disabled={saving}>{saving ? t('saving') : t('addStudent')}</button>
      </form>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="notice-banner" role="status">{notice}<button type="button" aria-label={t('dismiss')} onClick={() => setNotice('')}>×</button></p>}
      {loading ? <div className="loading-panel">{t('loadingStudents')}</div> : enrollments.length === 0 ? <div className="empty-panel compact-empty"><h3>{t('noStudentsYet')}</h3><p>{t('noStudentsDescription')}</p></div> : (
        <div className="table-wrap"><table className="dashboard-table"><thead><tr><th>{t('student')}</th><th>{t('email')}</th><th>{t('enrollmentStatus')}</th><th>{t('cert.number')}</th><th>{t('actions')}</th></tr></thead><tbody>{enrollments.map((enrollment) => <tr key={enrollment.id}><td>{enrollment.user?.name}</td><td>{enrollment.user?.email}</td><td><span className={`status-pill status-${enrollment.status}`}>{t(`status_${enrollment.status}`, { defaultValue: enrollment.status })}</span></td><td>
          {enrollment.certificate ? <>
            {t('cert.statusIssued')}{' '}
            <a href={'/certificates/verify?number=' + encodeURIComponent(enrollment.certificate.certificate_number)}><bdi>{enrollment.certificate.certificate_number}</bdi></a>
          </> : t(enrollment.certificate_eligible ? 'cert.eligible' : 'cert.notEligible')}
        </td><td>
          <button className="button" type="button" disabled={saving || !enrollment.certificate_eligible || Boolean(enrollment.certificate)} onClick={() => void issueCertificate(enrollment)}>{t('cert.issue')}</button>
          {!['blocked', 'completed'].includes(enrollment.status) && <button className="button button-reject" type="button" disabled={saving} onClick={() => void blockStudent(enrollment)}>{t('blockStudent')}</button>}</td></tr>)}</tbody></table></div>
      )}
      <Pagination currentPage={pages.current_page} lastPage={pages.last_page} total={pages.total} onPageChange={setPage} />
    </section>
  )
}
