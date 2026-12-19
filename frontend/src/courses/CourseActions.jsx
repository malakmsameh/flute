import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../api/client'
import { courseRemoved, courseUpdated } from './coursesSlice'
import { fetchInstructorDashboard } from '../instructor/instructorSlice'
import { adminRecordChanged, adminRecordRemoved } from '../admin/adminSlice'
import { markCourseWorkspaceDeleted, setCourseWorkspaceEditing, setInstructorCoursesPage, updateCourseWorkspace } from '../ui/uiSlice'
import './courses.css'

export default function CourseActions() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const workspace = useSelector((state) => state.ui.courseWorkspace)
  const { items: instructorCourses, pagination } = useSelector((state) => state.courses)
  const course = workspace?.course
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!course) return null
  const editable = ['draft', 'rejected'].includes(course.status)
  const canArchive = ['draft', 'rejected', 'published'].includes(course.status)
  const canDelete = ['draft', 'rejected', 'archived'].includes(course.status) && !course.enrollments_count

  function commit(updated) {
    dispatch(updateCourseWorkspace(updated))
    if (workspace.source === 'admin') dispatch(adminRecordChanged({ resource: 'courses', item: updated }))
    else dispatch(courseUpdated(updated))
  }

  async function changeStatus(action, confirmation) {
    if (confirmation && !window.confirm(t(confirmation))) return
    setBusy(true)
    setError('')
    try {
      commit(apiData(await apiRequest(`/api/v1/courses/${course.id}/${action}`, { method: 'POST' })))
      if (workspace.source === 'instructor') void dispatch(fetchInstructorDashboard())
    }
    catch (requestError) { setError(requestError.message) }
    finally { setBusy(false) }
  }

  async function deleteCourse() {
    if (!window.confirm(t('confirmDeleteCourse'))) return
    setBusy(true)
    setError('')
    try {
      await apiRequest(`/api/v1/courses/${course.id}`, { method: 'DELETE' })
      if (workspace.source === 'admin') dispatch(adminRecordRemoved({ resource: 'courses', itemId: course.id }))
      else {
        dispatch(courseRemoved(course.id))
        void dispatch(fetchInstructorDashboard())
        if (instructorCourses.length === 1 && pagination.current_page > 1) dispatch(setInstructorCoursesPage(pagination.current_page - 1))
      }
      dispatch(markCourseWorkspaceDeleted(course.id))
    } catch (requestError) { setError(requestError.message) }
    finally { setBusy(false) }
  }

  return <div className="course-actions"><div className="management-actions">
    {editable && <button className="button button-outline" type="button" disabled={busy} onClick={() => dispatch(setCourseWorkspaceEditing(!workspace.editingCourse))}>{t('editCourse')}</button>}
    {editable && <button className="button button-primary" type="button" disabled={busy} onClick={() => void changeStatus('submit')}>{t('submitForReview')}</button>}
    {course.status === 'published' && <button className="button button-outline" type="button" disabled={busy} onClick={() => void changeStatus('unpublish', 'confirmUnpublishCourse')}>{t('unpublishCourse')}</button>}
    {canArchive && <button className="button button-outline" type="button" disabled={busy} onClick={() => void changeStatus('archive', 'confirmArchiveCourse')}>{t('archiveCourse')}</button>}
    {canDelete && <button className="button button-reject" type="button" disabled={busy} onClick={() => void deleteCourse()}>{t('deleteCourse')}</button>}
  </div>{error && <p className="form-error" role="alert">{error}</p>}</div>
}
