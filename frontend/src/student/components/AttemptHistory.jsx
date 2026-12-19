import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../../api/client'
import { renderPagination } from '../../components/Pagination'
import { useSelector } from 'react-redux'

export default function AttemptHistory() {
  const { t, i18n } = useTranslation()
  const route = window.location.pathname.replace(/\/$/, '').split('/')
  const routeSection = route[2]
  const activeQuizId = useSelector((state) => state.ui.activeQuizId)
  const quizId = routeSection === 'quizzes' && route[3] ? route[3] : routeSection === 'results' ? activeQuizId : null
  const [page, setPage] = useState(1)
  const [history, setHistory] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (routeSection === 'results' && !quizId) return undefined
    let active = true
    async function load() {
      try {
        let url = '/api/v1/quiz-attempts?per_page=10&page=' + page
        if (quizId) url += '&quiz_id=' + quizId
        const response = await apiRequest(url)
        if (active) setHistory(response)
      } catch (requestError) {
        if (active) setError(requestError.message)
      }
    }
    void load()
    return () => { active = false }
  }, [quizId, page, routeSection])

  function formatDate(value) {
    if (!value) return '—'
    return new Date(value).toLocaleString(i18n.resolvedLanguage, { dateStyle: 'medium', timeStyle: 'short' })
  }

  function changePage(nextPage) {
    setHistory(null)
    setError('')
    setPage(nextPage)
  }

  return <section className="student-card student-history">
    {quizId ? <h2>{t('student.history')}</h2> : <h1>{t('student.history')}</h1>}
    {error && <p className="student-error" role="alert">{error}</p>}
    {!history && !error && <p role="status">{t('student.loading')}</p>}
    {history && history.data.length === 0 && <p className="student-muted">{t('quizNoAttempts')}</p>}
    {history && history.data.length > 0 && <>
      <div className="student-table-wrap"><table className="student-table">
        <thead><tr><th>{t('quizTitle')}</th><th>{t('quizAttempt')}</th><th>{t('quizAttemptStatus')}</th><th>{t('quizScore')}</th><th>{t('quizPercentage')}</th><th>{t('quizStarted')}</th><th>{t('quizSubmitted')}</th><th>{t('quizResult')}</th></tr></thead>
        <tbody>{history.data.map(attempt => <tr key={attempt.id}>
          <td>{attempt.quiz.title}</td><td>{attempt.attempt_number}</td><td>{t('quizAttempt_' + attempt.status)}</td>
          <td>{attempt.score == null ? '—' : attempt.score + ' / ' + attempt.total_marks}</td>
          <td>{attempt.percentage == null ? '—' : attempt.percentage + '%'}</td>
          <td>{formatDate(attempt.started_at)}</td><td>{formatDate(attempt.submitted_at)}</td>
          <td>{attempt.passed !== null && <span className={attempt.passed ? 'student-correct' : 'student-incorrect'}>{t(attempt.passed ? 'quizPassed' : 'quizFailed')} · </span>}<a href={attempt.status === 'in_progress' ? '/student/attempts/' + attempt.id : '/student/results/' + attempt.id}>{attempt.status === 'in_progress' ? t('student.resume') : t('student.viewResult')}</a></td>
        </tr>)}</tbody>
      </table></div>
      {renderPagination(history.current_page, history.last_page, history.total, changePage, t)}
    </>}
  </section>
}
