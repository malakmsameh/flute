import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import CourseForm from './CourseForm'
import LessonForm from './LessonForm'
import MaterialManager from './MaterialManager'
import QuizManager from './QuizManager'
import StudentManager from './StudentManager'

export default function CourseManagement({ course: initialCourse, categories, onClose, onCourseUpdated, onCourseDeleted, initialSection = 'lessons' }) {
  const { t } = useTranslation()
  const [course, setCourse] = useState(initialCourse)
  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('lessons')
  const [editingCourse, setEditingCourse] = useState(false)
  const [editingLesson, setEditingLesson] = useState(null)
  const [expandedMaterials, setExpandedMaterials] = useState(null)
  const [quizLesson, setQuizLesson] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const loadLessons = useCallback(async () => {
    try {
      const result = await apiRequest(`/api/v1/courses/${course.id}/lessons?per_page=100`)
      const loadedLessons = apiData(result) || []
      setLessons(loadedLessons)
      if (initialSection === 'quizzes' && loadedLessons.length > 0) setQuizLesson(loadedLessons[0])
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [course.id, initialSection])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadLessons() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadLessons])

  function saveCourse(updated) {
    setCourse((current) => ({ ...current, ...updated }))
    setEditingCourse(false)
    onCourseUpdated(updated)
  }

  async function deleteCourse() {
    if (!window.confirm(t('confirmDeleteCourse'))) return
    setError('')
    try {
      await apiRequest(`/api/v1/courses/${course.id}`, { method: 'DELETE' })
      onCourseDeleted(course.id)
      onClose()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function submitCourse() {
    setError('')
    setSubmitting(true)
    try {
      const updated = apiData(await apiRequest(`/api/v1/courses/${course.id}/submit`, { method: 'POST' }))
      setCourse((current) => ({ ...current, ...updated }))
      onCourseUpdated(updated)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteLesson(lesson) {
    if (!window.confirm(t('confirmDeleteLesson'))) return
    try {
      await apiRequest(`/api/v1/lessons/${lesson.id}`, { method: 'DELETE' })
      const next = lessons.filter((item) => item.id !== lesson.id)
      setLessons(next)
      if (next.length !== lessons.length) {
        const updatedCourse = { ...course, lessons_count: next.length }
        setCourse(updatedCourse)
        onCourseUpdated(updatedCourse)
      }
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function saveLesson(saved, creating) {
    if (saved) {
      const next = creating ? [...lessons, saved] : lessons.map((lesson) => lesson.id === saved.id ? saved : lesson)
      setLessons(next)
      if (creating) {
        const updatedCourse = { ...course, lessons_count: next.length }
        setCourse(updatedCourse)
        onCourseUpdated(updatedCourse)
      }
    }
    setEditingLesson(null)
  }

  return (
    <div className="course-management">
      <div className="form-heading"><div><p className="eyebrow">{t('courseManagement')}</p><h2>{course.title}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label={t('close')}>×</button></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="management-toolbar"><div className="management-tabs"><button className={tab === 'lessons' ? 'selected' : ''} onClick={() => setTab('lessons')} type="button">{t('lessons')}</button><button className={tab === 'students' ? 'selected' : ''} onClick={() => setTab('students')} type="button">{t('students')}</button></div><div className="management-actions">{['draft', 'rejected'].includes(course.status) && <button className="button button-primary" type="button" disabled={submitting || lessons.length === 0} onClick={() => void submitCourse()}>{submitting ? t('saving') : t('submitForReview')}</button>}<button className="button button-outline" type="button" onClick={() => setEditingCourse((current) => !current)}>{t('editCourse')}</button><button className="button button-reject" type="button" onClick={() => void deleteCourse()}>{t('deleteCourse')}</button></div></div>
      {editingCourse && <CourseForm categories={categories} initialValue={course} onCreated={saveCourse} onCancel={() => setEditingCourse(false)} />}
      {tab === 'students' ? <StudentManager course={course} /> : <>
        <div className="course-lessons-heading"><div><h3>{t('courseLessons')}</h3><p className="muted-note">{t('lessonYoutubeNote')}</p></div><button className="button button-primary" type="button" onClick={() => setEditingLesson({ create: true })}>+ {t('addLesson')}</button></div>
        {loading ? <div className="loading-panel">{t('loadingLessons')}</div> : lessons.length === 0 ? <div className="empty-panel compact-empty"><h3>{t('noLessonsYet')}</h3><p>{t('noLessonsDescription')}</p></div> : <div className="lesson-list">{lessons.map((lesson) => <article className="lesson-item" key={lesson.id}><div className="lesson-item-main"><span className="lesson-order">{lesson.order}</span><div><strong>{lesson.title}</strong><span>{lesson.video_url ? <a href={lesson.video_url} target="_blank" rel="noreferrer">{t('openYoutubeVideo')} ↗</a> : t('youtubeVideoMissing')}</span></div><span className={`status-pill status-${lesson.status}`}>{t(`status_${lesson.status}`, { defaultValue: lesson.status })}</span></div><div className="lesson-item-actions"><button className="button button-soft" type="button" onClick={() => setEditingLesson(lesson)}>{t('edit')}</button><button className="button button-outline" type="button" onClick={() => setExpandedMaterials(expandedMaterials === lesson.id ? null : lesson.id)}>{t('lessonMaterials')}</button><button className="button button-outline" type="button" onClick={() => setQuizLesson(lesson)}>{t('quizzes')}</button><button className="button button-reject" type="button" onClick={() => void deleteLesson(lesson)}>{t('delete')}</button></div>{expandedMaterials === lesson.id && <MaterialManager lesson={lesson} />}</article>)}</div>}
      </>}
      {editingLesson && <div className="modal-backdrop nested-modal" role="presentation"><div className="modal-panel"><LessonForm course={course} nextOrder={lessons.length + 1} initialValue={editingLesson.create ? undefined : editingLesson} onCancel={() => setEditingLesson(null)} onCreated={(saved) => saveLesson(saved, Boolean(editingLesson.create))} /></div></div>}
      {quizLesson && <div className="modal-backdrop nested-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setQuizLesson(null) }}><div className="modal-panel quiz-modal" role="dialog" aria-modal="true" aria-label={t('quizManagement')}><QuizManager lesson={quizLesson} onClose={() => setQuizLesson(null)} /></div></div>}
    </div>
  )
}
