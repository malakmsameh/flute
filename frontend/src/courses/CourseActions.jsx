import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../api/client'
import './courses.css'

export default function CourseActions({ course, onEdit, onUpdated, onDeleted }) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const editable = ['draft', 'rejected'].includes(course.status)
  const canArchive = ['draft', 'rejected', 'published'].includes(course.status)
  const canDelete = ['draft', 'rejected', 'archived'].includes(course.status) && !course.enrollments_count

  async function changeStatus(action, confirmation) {
    if (confirmation && !window.confirm(t(confirmation))) return
    setBusy(true)
    setError('')
    try {
      const result = await apiRequest(`/api/v1/courses/${course.id}/${action}`, { method: 'POST' })
      onUpdated(apiData(result))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function deleteCourse() {
    if (!window.confirm(t('confirmDeleteCourse'))) return
    setBusy(true)
    setError('')
    try {
      await apiRequest(`/api/v1/courses/${course.id}`, { method: 'DELETE' })
      onDeleted(course.id)
    } catch (requestError) {
      setError(requestError.message)
      setBusy(false)
    }
  }

  return (
    <div className="course-actions">
      <div className="management-actions">
        {editable && <button className="button button-outline" type="button" disabled={busy} onClick={onEdit}>{t('editCourse')}</button>}
        {editable && <button className="button button-primary" type="button" disabled={busy} onClick={() => void changeStatus('submit')}>{t('submitForReview')}</button>}
        {course.status === 'published' && <button className="button button-outline" type="button" disabled={busy} onClick={() => void changeStatus('unpublish', 'confirmUnpublishCourse')}>{t('unpublishCourse')}</button>}
        {canArchive && <button className="button button-outline" type="button" disabled={busy} onClick={() => void changeStatus('archive', 'confirmArchiveCourse')}>{t('archiveCourse')}</button>}
        {canDelete && <button className="button button-reject" type="button" disabled={busy} onClick={() => void deleteCourse()}>{t('deleteCourse')}</button>}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  )
}
