import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'

export default function QuizAttempt() {
  const attemptId = window.location.pathname.replace(/\/$/, '').split('/')[3]
  const { t } = useTranslation()
  const [attempt, setAttempt] = useState(null)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState([])
  const [index, setIndex] = useState(0)
  const [draft, setDraft] = useState('')
  const [seconds, setSeconds] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(false)
  const question = questions[index]
  const savedAnswer = answers.find(answer => answer.question_id === question?.id)
  const dirty = question?.question_type === 'short_answer' && draft !== (savedAnswer?.answer_text || '')
  const expired = attempt?.expires_at && seconds === 0

  useEffect(() => {
    let active = true
    async function load() {
      try {
        // Get the server's saved answers and the original attempt deadline.
        const data = apiData(await apiRequest('/api/v1/quiz-attempts/' + attemptId))
        if (!active) return
        if (data.attempt.status !== 'in_progress') {
          window.location.replace('/student/results/' + attemptId)
          return
        }
        const quiz = apiData(await apiRequest('/api/v1/quizzes/' + data.attempt.quiz_id))
        if (!active) return
        setQuestions(quiz.questions)
        setAnswers(data.answers)
        setDraft(data.answers.find(answer => answer.question_id === quiz.questions[0]?.id)?.answer_text || '')
        setAttempt(data.attempt)
      } catch (requestError) {
        if (active) setError(requestError.message)
      }
    }
    void load()
    return () => { active = false }
  }, [attemptId])

  useEffect(() => {
    if (!attempt?.expires_at) return
    let active = true
    let checking = false
    // Use the absolute deadline, never reset the timer after a refresh.
    async function tick() {
      const remaining = Math.max(0, Math.ceil((new Date(attempt.expires_at).getTime() - Date.now()) / 1000))
      setSeconds(remaining)
      if (remaining === 0 && !checking) {
        checking = true
        try {
          const data = apiData(await apiRequest('/api/v1/quiz-attempts/' + attemptId))
          if (active && data.attempt.status !== 'in_progress') {
            window.location.replace('/student/results/' + attemptId)
          }
        } catch (requestError) {
          if (active) setError(requestError.message)
        } finally {
          checking = false
        }
      }
    }
    void tick()
    const interval = window.setInterval(tick, 1000)
    return () => { active = false; window.clearInterval(interval) }
  }, [attempt, attemptId])

  useEffect(() => {
    // Warn before leaving with an unsaved short answer.
    if (!dirty || expired) return
    function warn(event) { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, expired])

  async function checkClosed() {
    try {
      const data = apiData(await apiRequest('/api/v1/quiz-attempts/' + attemptId))
      if (data.attempt.status !== 'in_progress') window.location.replace('/student/results/' + attemptId)
    } catch {
      // Keep the original request error visible.
    }
  }

  async function saveAnswer(answer) {
    setBusy(true)
    setError('')
    try {
      // Only answer IDs and text are sent; Laravel validates and stores them.
      const saved = apiData(await apiRequest('/api/v1/quiz-attempts/' + attemptId + '/answers', {
        method: 'PUT', body: { answers: [answer] },
      }))
      setAnswers(saved)
      if (answer.answer_text !== undefined) {
        const storedAnswer = saved.find(item => item.question_id === answer.question_id)
        setDraft(storedAnswer?.answer_text || '')
      }
      return true
    } catch (requestError) {
      setError(requestError.message)
      await checkClosed()
      return false
    } finally {
      setBusy(false)
    }
  }

  async function saveShortAnswer() {
    if (!draft.trim()) {
      setError(t('student.enterAnswer'))
      return false
    }
    return saveAnswer({ question_id: question.id, answer_text: draft.trim() })
  }

  async function goTo(nextIndex) {
    if (busy || nextIndex === index || nextIndex < 0 || nextIndex >= questions.length) return
    if (dirty && !(await saveShortAnswer())) return
    const nextQuestion = questions[nextIndex]
    setDraft(answers.find(answer => answer.question_id === nextQuestion.id)?.answer_text || '')
    setIndex(nextIndex)
    setError('')
  }

  function answered(questionId) {
    return answers.some(answer => answer.question_id === questionId)
  }

  const answeredCount = questions.filter(item => answered(item.id)).length
  const percent = questions.length ? Math.round(answeredCount / questions.length * 100) : 0
  let saveStatus = ''
  if (busy) saveStatus = t('student.saving')
  else if (dirty) saveStatus = t('student.unsaved')
  else if (savedAnswer) saveStatus = t('student.saved')

  async function confirmSubmit() {
    if (busy || expired) return
    let complete = answeredCount === questions.length
    if (dirty) {
      if (!(await saveShortAnswer())) return
      if (!savedAnswer && answeredCount + 1 === questions.length) complete = true
    }
    if (!complete) {
      setError(t('student.answerAll'))
      return
    }
    setConfirming(true)
  }

  async function submit() {
    if (busy || expired) return
    setBusy(true)
    setError('')
    try {
      // Laravel grades the saved answers. React never calculates the score.
      await apiRequest('/api/v1/quiz-attempts/' + attemptId + '/submit', { method: 'POST' })
      window.location.replace('/student/results/' + attemptId)
    } catch (requestError) {
      setError(requestError.message)
      setConfirming(false)
      await checkClosed()
      setBusy(false)
    }
  }

  function formatTime() {
    if (!attempt?.expires_at) return t('quizUnlimited')
    if (seconds === null) return '—'
    const minutes = Math.floor(seconds / 60)
    const remainder = seconds % 60
    return minutes + ':' + String(remainder).padStart(2, '0')
  }

  if (!attempt || !question) return <section className="student-card">
    {error ? <p role="alert" className="student-error">{error}</p> : <p role="status">{t('student.loading')}</p>}
    {error && <a className="student-button" href="/student/quizzes">{t('student.back')}</a>}
  </section>

  return <>
    <a className="student-back" href={'/student/quizzes/' + attempt.quiz_id}>{t('student.backToQuiz')}</a>
    <div className="student-heading-row"><div><h1 dir="auto">{attempt.quiz.title}</h1><p className="student-muted">{t('quizAttempt')} {attempt.attempt_number}</p></div>
      <div className={'student-timer' + (seconds !== null && seconds <= 60 ? ' warning' : '')}><span>{t('student.remaining')}</span><strong dir="ltr">{formatTime()}</strong></div>
    </div>
    {expired && <p className="student-error" role="status">{t('student.timeEnded')}</p>}
    {error && <p className="student-error" role="alert">{error}</p>}
    <div className="student-test-layout">
      <section className="student-card student-question">
        <div className="student-heading-row"><span className="student-kicker">{t('student.questionOf', { current: index + 1, total: questions.length })}</span><span className="student-muted">{question.marks} {t('marks')}</span></div>
        <p className="student-muted">{t('quizType_' + question.question_type)}</p>
        <h2 dir="auto">{question.question_text}</h2>
        <fieldset disabled={busy || expired || confirming} className="student-options">
          {question.question_type === 'short_answer' ? <>
            <label htmlFor="student-answer">{t('student.yourAnswer')}</label>
            <textarea id="student-answer" dir="auto" maxLength={1000} rows={4} value={draft} onChange={event => setDraft(event.target.value)} />
            <button type="button" className="student-button primary" disabled={!draft.trim() || !dirty} onClick={saveShortAnswer}>{t('student.saveAnswer')}</button>
          </> : question.options.map((option, optionIndex) => <label className={'student-answer' + (savedAnswer?.selected_option_id === option.id ? ' selected' : '')} key={option.id}>
            <input type="radio" name={'question-' + question.id} checked={savedAnswer?.selected_option_id === option.id} onChange={() => saveAnswer({ question_id: question.id, selected_option_id: option.id })} />
            <span className="student-option-letter">{String.fromCharCode(65 + optionIndex)}</span><span dir="auto">{option.option_text}</span>
          </label>)}
        </fieldset>
        <p className="student-save-status" role="status">{saveStatus}</p>
        <div className="student-actions">
          <button className="student-button" disabled={index === 0 || busy || expired || confirming} onClick={() => goTo(index - 1)}>{t('previous')}</button>
          {index < questions.length - 1 && <button className="student-button primary" disabled={busy || expired || confirming} onClick={() => goTo(index + 1)}>{t('next')}</button>}
          {index === questions.length - 1 && <button className="student-button primary" disabled={busy || expired || confirming} onClick={confirmSubmit}>{t('student.submit')}</button>}
        </div>
      </section>
      <aside className="student-card student-navigator">
        <h2>{t('student.progress')}</h2><div className="student-progress-value">{percent}%</div>
        <progress value={answeredCount} max={questions.length} aria-label={t('student.progress')} />
        <p>{t('student.answeredCount', { count: answeredCount, total: questions.length })}</p>
        <div className="student-question-grid">
          {questions.map((item, i) => <button key={item.id} type="button" className={'student-question-number' + (answered(item.id) ? ' answered' : '') + (i === index ? ' current' : '')} disabled={busy || expired || confirming} aria-current={i === index ? 'step' : undefined} aria-label={t('student.questionOf', { current: i + 1, total: questions.length }) + ' — ' + t(answered(item.id) ? 'student.answered' : 'student.unanswered')} onClick={() => goTo(i)}>{i + 1}{answered(item.id) && <span aria-hidden="true"> ✓</span>}</button>)}
        </div>
        <p className="student-muted">{t('student.legend')}</p>
      </aside>
    </div>
    {confirming && <div className="student-confirm" role="dialog" aria-modal="true" aria-labelledby="student-confirm-title">
      <section className="student-card"><h2 id="student-confirm-title">{t('student.confirmTitle')}</h2><p>{t('student.confirmText')}</p>
        <div className="student-actions"><button className="student-button" disabled={busy} onClick={() => setConfirming(false)}>{t('student.cancel')}</button><button className="student-button primary" disabled={busy || expired} onClick={submit}>{busy ? t('student.loading') : t('student.submit')}</button></div>
      </section>
    </div>}
  </>
}
