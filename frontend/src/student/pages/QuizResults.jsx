import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import AttemptHistory from '../components/AttemptHistory'
import { useDispatch } from 'react-redux'
import { setActiveQuizId } from '../../ui/uiSlice'

export default function QuizResults() {
  const attemptId = window.location.pathname.replace(/\/$/, '').split('/')[3]
  const dispatch = useDispatch()
  const { t } = useTranslation()
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [history, setHistory] = useState(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        // Read the result and permitted feedback directly from Laravel.
        const data = apiData(await apiRequest('/api/v1/quiz-attempts/' + attemptId))
        if (!active) return
        if (data.attempt.status === 'in_progress') {
          window.location.replace('/student/attempts/' + attemptId)
          return
        }
        dispatch(setActiveQuizId(data.attempt.quiz_id))
        const attempts = await apiRequest('/api/v1/quiz-attempts?quiz_id=' + data.attempt.quiz_id + '&per_page=10')
        if (active) {
          setResult(data)
          setHistory(attempts)
        }
      } catch (requestError) {
        if (active) setError(requestError.message)
      }
    }
    void load()
    return () => { active = false }
  }, [attemptId, dispatch])

  if (!result) return <section className="student-card">{error ? <p className="student-error" role="alert">{error}</p> : <p role="status">{t('student.loading')}</p>}<a className="student-back" href="/student/quizzes">{t('student.back')}</a></section>

  const attempt = result.attempt
  const graded = attempt.status === 'graded'
  const lastAttempt = history?.data[0]
  const canResume = lastAttempt?.status === 'in_progress'
  const limitReached = attempt.quiz.max_attempts && lastAttempt?.attempt_number >= attempt.quiz.max_attempts && !canResume
  const feedback = [...result.answers].sort((a, b) => a.question.order - b.question.order)

  return <>
    <a className="student-back" href={'/student/quizzes/' + attempt.quiz_id}>{t('student.backToQuiz')}</a>
    <h1 dir="auto">{attempt.quiz.title}</h1>
    <section className="student-card student-result">
      <p className="student-kicker">{t('quizAttempt')} {attempt.attempt_number} · {t('quizAttempt_' + attempt.status)}</p>
      <h2>{graded ? t(attempt.passed ? 'quizPassed' : 'quizFailed') : t('quizAttempt_' + attempt.status)}</h2>
      {graded ? <>
        <div className={'student-result-score ' + (attempt.passed ? 'pass' : 'fail')}>{attempt.percentage}%</div>
        <p>{t('quizScore')}: <strong>{attempt.score} / {attempt.total_marks}</strong> · {t('passingScore')}: {attempt.quiz.passing_score}%</p>
      </> : <p className="student-notice">{t('student.expiredResult')}</p>}
      <div className="student-actions">
        {limitReached ? <p className="student-notice">{t('student.limitReached')}</p> : <a className="student-button primary" href={'/student/quizzes/' + attempt.quiz_id}>{t(canResume ? 'student.resume' : 'student.retake')}</a>}
        <a className="student-button" href="/student/quizzes">{t('student.available')}</a>
      </div>
    </section>
    {graded && <section className="student-card student-feedback">
      <h2>{t('student.feedback')}</h2>
      {feedback.map(answer => <article className="student-feedback-item" key={answer.id}>
        <div className="student-heading-row"><h3 dir="auto">{answer.question.question_text}</h3><span className={answer.is_correct ? 'student-correct' : 'student-incorrect'}>{t(answer.is_correct ? 'student.correct' : 'student.incorrect')} · {answer.marks_awarded}/{answer.question.marks}</span></div>
        <p>{t('student.yourAnswer')}: {answer.selected_option?.option_text || answer.answer_text}</p>
        {answer.question.explanation && <p>{answer.question.explanation}</p>}
        {answer.grading_feedback && <p>{answer.grading_feedback}</p>}
      </article>)}
    </section>}
    <AttemptHistory />
  </>
}
