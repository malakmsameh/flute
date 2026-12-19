import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import CourseForm from './CourseForm'
import LessonForm from './LessonForm'
import MaterialManager from './MaterialManager'
import QuizManager from './QuizManager'
import StudentManager from './StudentManager'
import { renderPagination } from '../../components/Pagination'
import { courseUpdated } from '../../courses/coursesSlice'
import { adminRecordChanged } from '../../admin/adminSlice'
import { clearCourseWorkspace, clearQuizWorkspace, removeWorkspaceLesson, saveWorkspaceLesson, setLessonFormContext, setMaterialLessonId, setQuizWorkspace, setWorkspaceLessons, updateCourseWorkspace } from '../../ui/uiSlice'
import CourseActions from '../../courses/CourseActions'

export default function CourseManagement() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const workspace = useSelector((state) => state.ui.courseWorkspace)
  const lessonFormContext = useSelector((state) => state.ui.lessonFormContext)
  const quizWorkspace = useSelector((state) => state.ui.quizWorkspace)
  const materialLessonId = useSelector((state) => state.ui.materialLessonId)
  const course = workspace?.course
  const initialSection = workspace?.initialSection || 'lessons'
  const embedded = Boolean(workspace?.embedded)
  const [lessonsPage, setLessonsPage] = useState(1)
  const lessons = workspace?.lessons || []
  const lessonPages = workspace?.lessonPages || { current_page: 1, last_page: 1, total: 0 }
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('lessons')
  const editingCourse = Boolean(workspace?.editingCourse)

  function closeWorkspace() {
    dispatch(clearCourseWorkspace())
  }

  function notifyCourseUpdated(updated) {
    dispatch(updateCourseWorkspace(updated))
    if (workspace?.source === 'admin') dispatch(adminRecordChanged({ resource: 'courses', item: updated }))
    else dispatch(courseUpdated(updated))
  }

  const loadLessons = useCallback(async () => {
    if (!course) return
    try {
      const result = await apiRequest(`/api/v1/courses/${course.id}/lessons?per_page=10&page=${lessonsPage}`)
      const loadedLessons = apiData(result) || []
      dispatch(setWorkspaceLessons({
        items: loadedLessons,
        pagination: { current_page: result.current_page || 1, last_page: result.last_page || 1, total: result.total || 0 },
      }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [course, dispatch, lessonsPage])

  useEffect(() => {
    if (!course) return undefined
    const timer = window.setTimeout(() => { setLoading(true); void loadLessons() }, 0)
    return () => window.clearTimeout(timer)
  }, [course, loadLessons])

  if (!course) return null

  async function deleteLesson(lesson) {
    if (!window.confirm(t('confirmDeleteLesson'))) return
    try {
      await apiRequest(`/api/v1/lessons/${lesson.id}`, { method: 'DELETE' })
      const next = lessons.filter((item) => item.id !== lesson.id)
      dispatch(removeWorkspaceLesson(lesson.id))
      if (next.length === 0 && lessonsPage > 1) setLessonsPage((current) => current - 1)
      if (next.length !== lessons.length) {
        const updatedCourse = { ...course, lessons_count: Math.max(0, (course.lessons_count ?? lessonPages.total) - 1) }
        notifyCourseUpdated(updatedCourse)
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
      dispatch(saveWorkspaceLesson({ lesson: updated, creating: false }))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  function openLessonForm(initialValue) {
    dispatch(setLessonFormContext({ initialValue }))
  }

  function openQuizManager(lesson) {
    dispatch(setQuizWorkspace({ lesson, course, lessons, embedded }))
  }

  function closeQuizManager() {
    dispatch(clearQuizWorkspace())
  }

  return (
    <div className="course-management">
      <div className="form-heading"><div><p className="eyebrow">{t('courseManagement')}</p><h2>{course?.title}</h2></div>{!embedded && <button type="button" className="icon-button" onClick={closeWorkspace} aria-label={t('close')}>×</button>}</div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="management-toolbar">
        <div className="management-tabs">
          <button className={tab === 'lessons' ? 'selected' : ''} onClick={() => setTab('lessons')} type="button">{t('lessons')}</button>
          <button className={tab === 'students' ? 'selected' : ''} onClick={() => setTab('students')} type="button">{t('students')}</button>
        </div>
        <CourseActions />
      </div>
      {editingCourse && <CourseForm />}
      {tab === 'students' ? <StudentManager /> : <>
        <div className="course-lessons-heading"><div><h3>{t('courseLessons')}</h3><p className="muted-note">{t('lessonYoutubeNote')}</p></div><button className="button button-primary" type="button" onClick={() => openLessonForm(null)}>+ {t('addLesson')}</button></div>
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
                  <button className="button button-soft" type="button" onClick={() => openLessonForm(lesson)}>{t('edit')}</button>
                  <button className="button button-outline" type="button" onClick={() => dispatch(setMaterialLessonId(materialLessonId === lesson.id ? null : lesson.id))}>{t('lessonMaterials')}</button>
                  <button className="button button-outline" type="button" onClick={() => openQuizManager(lesson)}>{initialSection === 'quizzes' ? t('createQuiz') : t('quizzes')}</button>
                  <button className="button button-reject" type="button" onClick={() => void deleteLesson(lesson)}>{t('delete')}</button>
                </div>
                {materialLessonId === lesson.id && <MaterialManager />}
              </article>
            ))}
          </div>
        )}
        {renderPagination(lessonPages.current_page, lessonPages.last_page, lessonPages.total, setLessonsPage, t)}
      </>}
      {lessonFormContext && <div className="modal-backdrop nested-modal" role="presentation"><div className="modal-panel"><LessonForm /></div></div>}
      {quizWorkspace && (embedded ? <section className="embedded-quiz-manager"><button className="text-button" type="button" onClick={closeQuizManager}>← {t('courseLessons')}</button><QuizManager key={quizWorkspace.lesson.id} /></section> : <div className="modal-backdrop nested-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeQuizManager() }}><div className="modal-panel quiz-modal" role="dialog" aria-modal="true" aria-label={t('quizManagement')}><QuizManager key={quizWorkspace.lesson.id} /></div></div>)}
    </div>
  )
}
