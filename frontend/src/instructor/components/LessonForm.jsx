import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../../api/client'

export default function LessonForm({ course, nextOrder, onCreated, onCancel }) {
  const { t } = useTranslation()
  const [lesson, setLesson] = useState({ title: '', description: '', content: '', order: nextOrder, duration: 15 })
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
      const payload = { ...lesson, order: Number(lesson.order), duration: Number(lesson.duration) * 60, status: 'draft' }
      await apiRequest(`/api/v1/courses/${course.id}/lessons`, { method: 'POST', body: payload })
      onCreated()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="lesson-form" onSubmit={submit}>
      <div className="form-heading"><div><p className="eyebrow">{course.title}</p><h3>{t('addLesson')}</h3></div><button className="icon-button" type="button" onClick={onCancel} aria-label={t('close')}>×</button></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <label className="field"><span>{t('lessonTitle')}</span><input required maxLength="255" value={lesson.title} onChange={(event) => update('title', event.target.value)} /></label>
      <label className="field"><span>{t('description')}</span><textarea rows="2" value={lesson.description} onChange={(event) => update('description', event.target.value)} /></label>
      <label className="field"><span>{t('lessonContent')}</span><textarea rows="4" value={lesson.content} onChange={(event) => update('content', event.target.value)} /></label>
      <div className="form-grid form-grid-compact">
        <label className="field"><span>{t('lessonOrder')}</span><input required type="number" min="1" value={lesson.order} onChange={(event) => update('order', event.target.value)} /></label>
        <label className="field"><span>{t('durationMinutes')}</span><input min="0" type="number" value={lesson.duration} onChange={(event) => update('duration', event.target.value)} /></label>
      </div>
      <div className="form-footer"><span className="muted-note">{t('lessonSavedAsDraft')}</span><button className="button button-primary" type="submit" disabled={saving}>{saving ? t('saving') : t('saveLesson')}</button></div>
    </form>
  )
}
