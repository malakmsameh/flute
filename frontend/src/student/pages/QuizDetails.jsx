import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import AttemptHistory from '../components/AttemptHistory'

export default function QuizDetails() {
  const quizId = window.location.pathname.replace(/\/$/, '').split('/')[3]
  const { t } = useTranslation()
  const [quiz, setQuiz] = useState(null)
  const [history, setHistory] = useState(null)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const details = apiData(await apiRequest('/api/v1/quizzes/' + quizId))
        const attempts = await apiRequest('/api/v1/quiz-attempts?quiz_id=' + quizId + '&per_page=10')
        if (active) {
          setQuiz(details)
          setHistory(attempts)
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      }
    }
    void load()
    return () => { active = false }
  }, [quizId])

  async function start() {
    if (starting) return
    setStarting(true)
    setError('')
    try {
      // Laravel creates an attempt or resumes the existing active one.
      const data = apiData(await apiRequest('/api/v1/quizzes/' + quizId + '/attempts', { method: 'POST' }))
      window.location.assign('/student/attempts/' + data.attempt.id)
    } catch (requestError) {
      setError(requestError.message)
      setStarting(false)
    }
  }

  const lastAttempt = history?.data[0]
  const canResume = lastAttempt?.status === 'in_progress'
  const limitReached = quiz?.max_attempts && lastAttempt?.attempt_number >= quiz.max_attempts && !canResume
  let startLabel = t('student.start')
  if (canResume) startLabel = t('student.resume')
  else if (lastAttempt) startLabel = t('student.retake')

  return <>
    <a className="student-back" href={quiz ? '/student/lessons/' + quiz.lesson_id : '/student/quizzes'}>{t('student.back')}</a>
    {error && <p className="student-error" role="alert">{error}</p>}
    {!quiz && !error && <p role="status">{t('student.loading')}</p>}
    {quiz && <>
      <h1 dir="auto">{quiz.title}</h1>
      <section className="student-card student-instructions">
        <h2>{t('student.instructions')}</h2>
        {quiz.description && <p>{quiz.description}</p>}
        <dl className="student-facts">
          <div><dt>{t('totalMarks')}</dt><dd>{quiz.total_marks}</dd></div>
          <div><dt>{t('passingScore')}</dt><dd>{quiz.passing_score}%</dd></div>
          <div><dt>{t('student.duration')}</dt><dd>{quiz.time_limit ? t('student.minutes', { count: quiz.time_limit }) : t('quizUnlimited')}</dd></div>
          <div><dt>{t('quizMaxAttempts')}</dt><dd>{quiz.max_attempts ?? t('quizUnlimited')}</dd></div>
        </dl>
        <p>{t('student.questionCount', { count: quiz.questions.length })}</p>
        <ul><li>{t('student.instructionAnswer')}</li><li>{t('student.instructionSave')}</li><li>{t('student.instructionTimer')}</li></ul>
        {limitReached ? <p role="status" className="student-notice">{t('student.limitReached')}</p> : <button className="student-button primary" disabled={starting} onClick={start}>{starting ? t('student.loading') : startLabel}</button>}
      </section>
      <AttemptHistory />
    </>}
  </>
}
