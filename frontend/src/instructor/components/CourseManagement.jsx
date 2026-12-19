import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import CourseForm from './CourseForm'
import LessonForm from './LessonForm'
import MaterialManager from './MaterialManager'
import QuizManager from './QuizManager'
import StudentManager from './StudentManager'
import Pagination from '../../components/Pagination'
import CourseActions from '../../courses/CourseActions'

export default function CourseManagement({ course: initialCourse, categories, onClose, onCourseUpdated, onCourseDeleted, initialSection = 'lessons', embedded = false }) {
  const { t } = useTranslation()
  const [course, setCourse] = useState(initialCourse)
  const [lessons, setLessons] = useState([])
  const [lessonsPage, setLessonsPage] = useState(1)
  const [lessonPages, setLessonPages] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('lessons')
  const [editingCourse, setEditingCourse] = useState(false)
  const [editingLesson, setEditingLesson] = useState(null)
  const [expandedMaterials, setExpandedMaterials] = useState(null)
  const [quizLesson, setQuizLesson] = useState(null)

  const loadLessons = useCallback(async () => {
    try {
      const result = await apiRequest(`/api/v1/courses/${course.id}/lessons?per_page=10&page=${lessonsPage}`)
      const loadedLessons = apiData(result) || []
      setLessons(loadedLessons)
      setLessonPages({ current_page: result.current_page || 1, last_page: result.last_page || 1, total: result.total || 0 })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [course.id, lessonsPage])

  useEffect(() => {
    const timer = window.setTimeout(() => { setLoading(true); void loadLessons() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadLessons])

  function saveCourse(updated) {
    setCourse((current) => ({ ...current, ...updated }))
    setEditingCourse(false)
    onCourseUpdated(updated)
  }

  function updateCourseStatus(updated) {
    setCourse((current) => ({ ...current, ...updated }))
    setEditingCourse(false)
    onCourseUpdated(updated)
  }

  function deleteCourse() {
    onCourseDeleted(course.id)
    onClose()
  }

  async function deleteLesson(lesson) {
    if (!window.confirm(t('confirmDeleteLesson'))) return
    try {
      await apiRequest(`/api/v1/lessons/${lesson.id}`, { method: 'DELETE' })
      const next = lessons.filter((item) => item.id !== lesson.id)
      setLessons(next)
      setLessonPages((current) => ({ ...current, total: Math.max(0, current.total - 1), last_page: Math.max(1, Math.ceil((current.total - 1) / 10)) }))
      if (next.length === 0 && lessonsPage > 1) setLessonsPage((current) => current - 1)
      if (next.length !== lessons.length) {
        const updatedCourse = { ...course, lessons_count: Math.max(0, (course.lessons_count ?? lessonPages.total) - 1) }
        setCourse(updatedCourse)
        onCourseUpdated(updatedCourse)
      }
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function changeLessonStatus(lesson, status) {
    setError('')
    if (status === 'published' && !lesson.video_url) {
      setError(t('lessonNeedsVideo'))
      return
    }
    try {
      const updated = apiData(await apiRequest(`/api/v1/lessons/${lesson.id}`, {
        method: 'PATCH', body: { status },
      }))
      setLessons((current) => current.map((item) => item.id === lesson.id ? updated : item))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function saveLesson(saved, creating) {
    if (saved) {
      const next = creating ? [...lessons, saved] : lessons.map((lesson) => lesson.id === saved.id ? saved : lesson)
      setLessons(next)
      if (creating) {
        setLessonPages((current) => ({ ...current, total: current.total + 1, last_page: Math.max(current.last_page, Math.ceil((current.total + 1) / 10)) }))
        const updatedCourse = { ...course, lessons_count: (course.lessons_count || 0) + 1 }
        setCourse(updatedCourse)
        onCourseUpdated(updatedCourse)
      }
    }
    setEditingLesson(null)
  }

  return (
    <div className="course-management">
      <div className="form-heading"><div><p className="eyebrow">{t('courseManagement')}</p><h2>{course.title}</h2></div>{!embedded && <button type="button" className="icon-button" onClick={onClose} aria-label={t('close')}>×</button>}</div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="management-toolbar">
        <div className="management-tabs">
          <button className={tab === 'lessons' ? 'selected' : ''} onClick={() => setTab('lessons')} type="button">{t('lessons')}</button>
          <button className={tab === 'students' ? 'selected' : ''} onClick={() => setTab('students')} type="button">{t('students')}</button>
        </div>
        <CourseActions course={course} onEdit={() => setEditingCourse((current) => !current)}
          onUpdated={updateCourseStatus} onDeleted={deleteCourse} />
      </div>
      {editingCourse && <CourseForm categories={categories} initialValue={course} onCreated={saveCourse} onCancel={() => setEditingCourse(false)} />}
      {tab === 'students' ? <StudentManager course={course} /> : <>
        <div className="course-lessons-heading"><div><h3>{t('courseLessons')}</h3><p className="muted-note">{t('lessonYoutubeNote')}</p></div><button className="button button-primary" type="button" onClick={() => setEditingLesson({ create: true })}>+ {t('addLesson')}</button></div>
        {loading ? (
          <div className="loading-panel">{t('loadingLessons')}</div>
        ) : lessons.length === 0 ? (
          <div className="empty-panel compact-empty">
            <h3>{t('noLessonsYet')}</h3>
            <p>{t('noLessonsDescription')}</p>
          </div>
        ) : (
          <div className="lesson-list">
            {lessons.map((lesson) => (
              <article className="lesson-item" key={lesson.id}>
                <div className="lesson-item-main">
                  <span className="lesson-order">{lesson.order}</span>
                  <div>
                    <strong>{lesson.title}</strong>
                    <span>{lesson.video_url
                      ? <a href={lesson.video_url} target="_blank" rel="noreferrer">{t('openYoutubeVideo')} ↗</a>
                      : t('youtubeVideoMissing')}</span>
                  </div>
                  <span className={`status-pill status-${lesson.status}`}>{t(`status_${lesson.status}`, { defaultValue: lesson.status })}</span>
                </div>
                <div className="lesson-item-actions">
                  {['draft', 'rejected'].includes(course.status) && ['draft', 'published'].includes(lesson.status) && (
                    <button className="button button-soft" type="button" onClick={() => void changeLessonStatus(lesson, lesson.status === 'draft' ? 'published' : 'draft')}>
                      {t(lesson.status === 'draft' ? 'markLessonReady' : 'markLessonDraft')}
                    </button>
                  )}
                  <button className="button button-soft" type="button" onClick={() => setEditingLesson(lesson)}>{t('edit')}</button>
                  <button className="button button-outline" type="button" onClick={() => setExpandedMaterials(expandedMaterials === lesson.id ? null : lesson.id)}>{t('lessonMaterials')}</button>
                  <button className="button button-outline" type="button" onClick={() => setQuizLesson(lesson)}>{initialSection === 'quizzes' ? t('createQuiz') : t('quizzes')}</button>
                  <button className="button button-reject" type="button" onClick={() => void deleteLesson(lesson)}>{t('delete')}</button>
                </div>
                {expandedMaterials === lesson.id && <MaterialManager lesson={lesson} />}
              </article>
            ))}
          </div>
        )}
        <Pagination currentPage={lessonPages.current_page} lastPage={lessonPages.last_page} total={lessonPages.total} onPageChange={setLessonsPage} />
      </>}
      {editingLesson && <div className="modal-backdrop nested-modal" role="presentation"><div className="modal-panel"><LessonForm course={course} nextOrder={lessonPages.total + 1} initialValue={editingLesson.create ? undefined : editingLesson} onCancel={() => setEditingLesson(null)} onCreated={(saved) => saveLesson(saved, Boolean(editingLesson.create))} /></div></div>}
      {quizLesson && (embedded ? <section className="embedded-quiz-manager"><button className="text-button" type="button" onClick={() => setQuizLesson(null)}>← {t('courseLessons')}</button><QuizManager key={quizLesson.id} lesson={quizLesson} course={course} lessons={lessons} showCloseButton={false} /></section> : <div className="modal-backdrop nested-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setQuizLesson(null) }}><div className="modal-panel quiz-modal" role="dialog" aria-modal="true" aria-label={t('quizManagement')}><QuizManager key={quizLesson.id} lesson={quizLesson} course={course} lessons={lessons} onClose={() => setQuizLesson(null)} /></div></div>)}
    </div>
  )
}
