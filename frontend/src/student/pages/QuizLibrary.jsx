import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import CourseChat from '../../chat/CourseChat'
// Fetch every page so eligible courses or lessons are not silently omitted.
async function loadAllPages(path) {
  let page = 1
  let records = []
  let lastPage
  const separator = path.includes('?') ? '&' : '?'
  do {
    const response = await apiRequest(path + separator + 'per_page=100&page=' + page)
    records = records.concat(response.data)
    lastPage = response.last_page || 1
    page += 1
  } while (page <= lastPage)
  return records
}

export function QuizFacts({ quiz }) {
  const { t } = useTranslation()
  return <dl className="student-facts">
    <div><dt>{t('totalMarks')}</dt><dd>{quiz.total_marks}</dd></div>
    <div><dt>{t('passingScore')}</dt><dd>{quiz.passing_score}%</dd></div>
    <div><dt>{t('student.duration')}</dt><dd>{quiz.time_limit ? t('student.minutes', { count: quiz.time_limit }) : t('quizUnlimited')}</dd></div>
    <div><dt>{t('quizMaxAttempts')}</dt><dd>{quiz.max_attempts ?? t('quizUnlimited')}</dd></div>
  </dl>
}

export default function QuizLibrary({ section, id }) {
  const { t, i18n } = useTranslation()
  const [items, setItems] = useState([])
  const [title, setTitle] = useState('')
  const [courseId, setCourseId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const isCourse = section === 'courses' && id
  const isLesson = section === 'lessons' && id

  useEffect(() => {
    let active = true
    async function load() {
      try {
        let records = []
        let heading = ''
        let parent = null
        if (isCourse) {
          records = await loadAllPages('/api/v1/courses/' + id + '/lessons')
          const course = apiData(await apiRequest('/api/v1/courses/' + id))
          heading = course.title
        } else if (isLesson) {
          records = apiData(await apiRequest('/api/v1/lessons/' + id + '/quizzes'))
          const lesson = apiData(await apiRequest('/api/v1/lessons/' + id))
          heading = lesson.title
          parent = lesson.course_id
        } else {
          const enrollments = await loadAllPages('/api/v1/enrollments')
          records = enrollments.filter(item => item.status === 'active' || item.status === 'completed').map(item => item.course)
        }
        if (active) {
          setError('')
          setItems(records)
          setTitle(heading)
          setCourseId(parent)
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [id, isCourse, isLesson, i18n.resolvedLanguage])

  let heading = t('student.available')
  let label = t('student.openCourse')
  let href = '/student/courses/'
  let empty = t('student.noCourses')
  if (isCourse) {
    heading = title || t('student.lessons')
    label = t('student.openLesson')
    href = '/student/lessons/'
    empty = t('student.noLessons')
  } else if (isLesson) {
    heading = title || t('quizzes')
    label = t('student.viewQuiz')
    href = '/student/quizzes/'
    empty = t('noQuizzesYet')
  }
  return <>
    {(isCourse || isLesson) && <a className="student-back" href={courseId ? '/student/courses/' + courseId : '/student/quizzes'}>{t('student.back')}</a>}
    <h1 dir="auto">{heading}</h1>
    <p className="student-muted">{isCourse ? t('student.chooseLesson') : isLesson ? t('student.chooseQuiz') : t('student.chooseCourse')}</p>
    {isCourse && <CourseChat courseId={id} />}
    {loading && <p role="status">{t('student.loading')}</p>}
    {error && <div className="student-error" role="alert">{error} <button className="student-button" onClick={() => window.location.reload()}>{t('tryAgain')}</button></div>}
    {!loading && !error && items.length === 0 && <p className="student-card">{empty}</p>}
    {!error && <div className="student-grid">{items.map(item => <article key={item.id} className="student-card student-list-card">
      <h2 dir="auto">{item.title}</h2>
      {isLesson && <><QuizFacts quiz={item} />{item.description && <p className="student-muted">{item.description}</p>}</>}
      <a className="student-button primary" href={href + item.id}>{label}</a>
    </article>)}</div>}
  </>
}
