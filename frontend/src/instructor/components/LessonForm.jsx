import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { apiRequest } from '../../api/client'
import { adminRecordChanged } from '../../admin/adminSlice'
import { courseUpdated } from '../../courses/coursesSlice'
import { saveWorkspaceLesson, setLessonFormContext, updateCourseWorkspace } from '../../ui/uiSlice'

export default function LessonForm() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const workspace = useSelector((state) => state.ui.courseWorkspace)
  const course = workspace?.course
  const lessonForm = useSelector((state) => state.ui.lessonFormContext)
  const initialValue = lessonForm?.initialValue
  const nextOrder = (workspace?.lessonPages?.total || 0) + 1
  const [lesson, setLesson] = useState(() => initialValue ? { ...initialValue, duration: Math.round((initialValue.duration || 0) / 60) } : { title: '', description: '', content: '', video_url: '', order: nextOrder, duration: 15 })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function update(field, value) {
    setLesson((current) => ({ ...current, [field]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const payload = { ...lesson, order: Number(lesson.order), duration: Number(lesson.duration) * 60, ...(!initialValue ? { status: 'draft' } : {}) }
      const result = await apiRequest(initialValue ? `/api/v1/lessons/${initialValue.id}` : `/api/v1/courses/${course.id}/lessons`, { method: initialValue ? 'PATCH' : 'POST', body: payload })
      dispatch(saveWorkspaceLesson({ lesson: result.data, creating: !initialValue }))
      if (!initialValue) {
        const updatedCourse = { ...course, lessons_count: (course.lessons_count || 0) + 1 }
        dispatch(updateCourseWorkspace(updatedCourse))
        if (workspace.source === 'admin') dispatch(adminRecordChanged({ resource: 'courses', item: updatedCourse }))
        else dispatch(courseUpdated(updatedCourse))
      } else if (workspace.source === 'admin') dispatch(adminRecordChanged({ resource: 'courses', item: result.data }))
      dispatch(setLessonFormContext(null))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="lesson-form" onSubmit={submit}>
      <div className="form-heading"><div><p className="eyebrow">{course.title}</p><h3>{t(initialValue ? 'editLesson' : 'addLesson')}</h3></div><button className="icon-button" type="button" onClick={() => dispatch(setLessonFormContext(null))} aria-label={t('close')}>×</button></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <label className="field"><span>{t('lessonTitle')}</span><input required maxLength="255" value={lesson.title} onChange={(event) => update('title', event.target.value)} /></label>
      <label className="field"><span>{t('description')}</span><textarea rows="2" value={lesson.description} onChange={(event) => update('description', event.target.value)} /></label>
      <label className="field"><span>{t('youtubeVideoUrl')}</span><input type="url" placeholder="https://www.youtube.com/watch?v=..." value={lesson.video_url || ''} onChange={(event) => update('video_url', event.target.value)} /></label>
      <label className="field"><span>{t('lessonContent')}</span><textarea rows="4" value={lesson.content} onChange={(event) => update('content', event.target.value)} /></label>
      <div className="form-grid form-grid-compact">
        <label className="field"><span>{t('lessonOrder')}</span><input required type="number" min="1" value={lesson.order} onChange={(event) => update('order', event.target.value)} /></label>
        <label className="field"><span>{t('durationMinutes')}</span><input min="0" type="number" value={lesson.duration} onChange={(event) => update('duration', event.target.value)} /></label>
      </div>
      <div className="form-footer"><span className="muted-note">{!initialValue && t('lessonSavedAsDraft')}</span><button className="button button-primary" type="submit" disabled={saving}>{saving ? t('saving') : t(initialValue ? 'saveChanges' : 'saveLesson')}</button></div>
    </form>
  )
}
