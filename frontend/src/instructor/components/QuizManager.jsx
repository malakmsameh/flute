import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import Pagination from '../../components/Pagination'

const blankOptions = ['', '', '', '']

export default function QuizManager({ lesson, onClose, showCloseButton = true }) {
  const { t } = useTranslation()
  const [quizzes, setQuizzes] = useState([])
  const [quizPage, setQuizPage] = useState(1)
  const [quizPages, setQuizPages] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [selectedQuiz, setSelectedQuiz] = useState(null)
  const [questions, setQuestions] = useState([])
  const [quizForm, setQuizForm] = useState({ title: '', description: '', passing_score: 70, total_marks: 10, time_limit: 15 })
  const [questionForm, setQuestionForm] = useState({ question_text: '', marks: 1, options: blankOptions, correct: 0 })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadQuizzes = useCallback(async () => {
    try {
      const result = await apiRequest(`/api/v1/lessons/${lesson.id}/quizzes?per_page=10&page=${quizPage}`)
      setQuizzes(apiData(result) || [])
      setQuizPages({ current_page: result.current_page || 1, last_page: result.last_page || 1, total: result.total || 0 })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [lesson.id, quizPage])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadQuizzes() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadQuizzes])

  async function openQuiz(quiz) {
    setError('')
    try {
      const result = apiData(await apiRequest(`/api/v1/quizzes/${quiz.id}`))
      setSelectedQuiz(result)
      setQuestions(result.questions || [])
      setQuizForm({ title: result.title, description: result.description || '', passing_score: result.passing_score, total_marks: result.total_marks, time_limit: result.time_limit || 15 })
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function createQuiz(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const created = apiData(await apiRequest(`/api/v1/lessons/${lesson.id}/quizzes`, { method: 'POST', body: { ...quizForm, passing_score: Number(quizForm.passing_score), total_marks: Number(quizForm.total_marks), time_limit: Number(quizForm.time_limit), status: 'draft' } }))
      setQuizzes((current) => [...current, created])
      setQuizPages((current) => ({ ...current, total: current.total + 1, last_page: Math.max(1, Math.ceil((current.total + 1) / 10)) }))
      await openQuiz(created)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function saveQuiz(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const updated = apiData(await apiRequest(`/api/v1/quizzes/${selectedQuiz.id}`, { method: 'PATCH', body: { ...quizForm, passing_score: Number(quizForm.passing_score), total_marks: Number(quizForm.total_marks), time_limit: Number(quizForm.time_limit) } }))
      setQuizzes((current) => current.map((quiz) => quiz.id === updated.id ? { ...quiz, ...updated } : quiz))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function deleteQuiz() {
    if (!window.confirm(t('confirmDeleteQuiz'))) return
    setSaving(true)
    setError('')
    try {
      await apiRequest(`/api/v1/quizzes/${selectedQuiz.id}`, { method: 'DELETE' })
      setQuizzes((current) => current.filter((quiz) => quiz.id !== selectedQuiz.id))
      setQuizPages((current) => ({ ...current, total: Math.max(0, current.total - 1), last_page: Math.max(1, Math.ceil((current.total - 1) / 10)) }))
      setSelectedQuiz(null)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function setQuizStatus(status) {
    setSaving(true)
    setError('')
    try {
      const action = status === 'published' ? 'publish' : 'archive'
      const updated = apiData(await apiRequest(`/api/v1/quizzes/${selectedQuiz.id}/${action}`, { method: 'POST' }))
      setSelectedQuiz(updated)
      setQuizzes((current) => current.map((quiz) => quiz.id === updated.id ? { ...quiz, ...updated } : quiz))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function createQuestion(event) {
    event.preventDefault()
    const options = questionForm.options.filter((option) => option.trim())
    if (options.length < 2) {
      setError(t('twoOptionsRequired'))
      return
    }
    setSaving(true)
    setError('')
    try {
      const order = Math.max(0, ...questions.map((question) => question.order)) + 1
      const created = apiData(await apiRequest(`/api/v1/quizzes/${selectedQuiz.id}/questions`, { method: 'POST', body: { question_text: questionForm.question_text, question_type: 'multiple_choice', marks: Number(questionForm.marks), order } }))
      const createdOptions = await Promise.all(options.map((option_text, index) => apiRequest(`/api/v1/questions/${created.id}/options`, { method: 'POST', body: { option_text: option_text.trim(), is_correct: index === Number(questionForm.correct) } })))
      const question = { ...created, options: createdOptions.map(apiData) }
      setQuestions((current) => [...current, question])
      setQuestionForm({ question_text: '', marks: 1, options: blankOptions, correct: 0 })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function saveOption(questionId, option) {
    setSaving(true)
    setError('')
    try {
      const updated = apiData(await apiRequest(`/api/v1/options/${option.id}`, { method: 'PATCH', body: { option_text: option.option_text, is_correct: option.is_correct } }))
      setQuestions((current) => current.map((question) => question.id === questionId ? { ...question, options: question.options.map((item) => item.id === option.id ? updated : item) } : question))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function saveQuestion(question) {
    setSaving(true)
    setError('')
    try {
      const updated = apiData(await apiRequest(`/api/v1/questions/${question.id}`, { method: 'PATCH', body: { question_text: question.question_text, marks: Number(question.marks) } }))
      setQuestions((current) => current.map((item) => item.id === question.id ? { ...item, ...updated } : item))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function addOption(questionId) {
    const optionText = window.prompt(t('newAnswerOption'))
    if (!optionText?.trim()) return
    try {
      const option = apiData(await apiRequest(`/api/v1/questions/${questionId}/options`, { method: 'POST', body: { option_text: optionText.trim(), is_correct: false } }))
      setQuestions((current) => current.map((question) => question.id === questionId ? { ...question, options: [...question.options, option] } : question))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function deleteOption(questionId, option) {
    if (!window.confirm(t('confirmDeleteOption'))) return
    try {
      await apiRequest(`/api/v1/options/${option.id}`, { method: 'DELETE' })
      setQuestions((current) => current.map((question) => question.id === questionId ? { ...question, options: question.options.filter((item) => item.id !== option.id) } : question))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function deleteQuestion(question) {
    if (!window.confirm(t('confirmDeleteQuestion'))) return
    try {
      await apiRequest(`/api/v1/questions/${question.id}`, { method: 'DELETE' })
      setQuestions((current) => current.filter((item) => item.id !== question.id))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="quiz-manager">
      <div className="form-heading"><div><p className="eyebrow">{lesson.title}</p><h3>{t('quizManagement')}</h3></div>{showCloseButton && <button type="button" className="icon-button" onClick={onClose} aria-label={t('close')}>×</button>}</div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {!selectedQuiz ? <>
        {loading ? <p className="muted-note">{t('loadingQuizzes')}</p> : quizzes.length === 0 ? <p className="muted-note">{t('noQuizzesYet')}</p> : <div className="quiz-list">{quizzes.map((quiz) => <button className="quiz-list-item" key={quiz.id} type="button" onClick={() => void openQuiz(quiz)}><span><strong>{quiz.title}</strong><small>{t(`status_${quiz.status}`, { defaultValue: quiz.status })} · {quiz.questions_count ?? '—'} {t('questions')}</small></span><span aria-hidden="true">›</span></button>)}</div>}
        <Pagination currentPage={quizPages.current_page} lastPage={quizPages.last_page} total={quizPages.total} onPageChange={setQuizPage} />
        <form className="compact-form" onSubmit={createQuiz}><h4>{t('createQuiz')}</h4><label className="field"><span>{t('quizTitle')}</span><input required value={quizForm.title} onChange={(event) => setQuizForm((form) => ({ ...form, title: event.target.value }))} /></label><label className="field"><span>{t('description')}</span><textarea rows="2" value={quizForm.description} onChange={(event) => setQuizForm((form) => ({ ...form, description: event.target.value }))} /></label><div className="form-grid form-grid-compact"><label className="field"><span>{t('passingScore')}</span><input type="number" min="0" value={quizForm.passing_score} onChange={(event) => setQuizForm((form) => ({ ...form, passing_score: event.target.value }))} /></label><label className="field"><span>{t('totalMarks')}</span><input type="number" min="1" value={quizForm.total_marks} onChange={(event) => setQuizForm((form) => ({ ...form, total_marks: event.target.value }))} /></label></div><button className="button button-primary" disabled={saving}>{t('createQuiz')}</button></form>
      </> : <>
        <button className="text-button" type="button" onClick={() => setSelectedQuiz(null)}>← {t('allQuizzes')}</button>
        <form className="compact-form" onSubmit={saveQuiz}><div className="section-heading"><h4>{t('editQuiz')}</h4><span className={`status-pill status-${selectedQuiz.status}`}>{t(`status_${selectedQuiz.status}`, { defaultValue: selectedQuiz.status })}</span></div><label className="field"><span>{t('quizTitle')}</span><input required value={quizForm.title} onChange={(event) => setQuizForm((form) => ({ ...form, title: event.target.value }))} /></label><label className="field"><span>{t('description')}</span><textarea rows="2" value={quizForm.description} onChange={(event) => setQuizForm((form) => ({ ...form, description: event.target.value }))} /></label><div className="form-grid form-grid-compact"><label className="field"><span>{t('passingScore')}</span><input type="number" min="0" value={quizForm.passing_score} onChange={(event) => setQuizForm((form) => ({ ...form, passing_score: event.target.value }))} /></label><label className="field"><span>{t('totalMarks')}</span><input type="number" min="1" value={quizForm.total_marks} onChange={(event) => setQuizForm((form) => ({ ...form, total_marks: event.target.value }))} /></label></div><div className="form-footer"><button className="button button-reject" type="button" disabled={saving} onClick={() => void deleteQuiz()}>{t('deleteQuiz')}</button><button className="button button-outline" type="button" disabled={saving} onClick={() => void setQuizStatus(selectedQuiz.status === 'published' ? 'archived' : 'published')}>{t(selectedQuiz.status === 'published' ? 'archiveQuiz' : 'publishQuiz')}</button><button className="button button-primary" disabled={saving}>{t('saveChanges')}</button></div></form>
        <div className="question-list"><h4>{t('questions')}</h4>{questions.map((question) => <article className="question-card" key={question.id}><div className="question-edit-heading"><span>{question.order}.</span><input aria-label={t('questionText')} value={question.question_text} onChange={(event) => setQuestions((current) => current.map((item) => item.id === question.id ? { ...item, question_text: event.target.value } : item))} /><label className="marks-field"><span>{t('marks')}</span><input aria-label={t('marks')} type="number" min="1" value={question.marks} onChange={(event) => setQuestions((current) => current.map((item) => item.id === question.id ? { ...item, marks: event.target.value } : item))} /></label><button className="button button-soft" type="button" disabled={saving} onClick={() => void saveQuestion(question)}>{t('save')}</button><button className="text-button danger-text" type="button" onClick={() => void deleteQuestion(question)}>{t('delete')}</button></div><div className="question-options-actions"><button className="text-button" type="button" onClick={() => void addOption(question.id)}>{t('addOption')}</button></div>{question.options?.map((option) => <div className="option-edit-row" key={option.id}><input aria-label={t('answerOption')} value={option.option_text} onChange={(event) => setQuestions((current) => current.map((item) => item.id === question.id ? { ...item, options: item.options.map((choice) => choice.id === option.id ? { ...choice, option_text: event.target.value } : choice) } : item))} /><label><input type="radio" name={`correct-${question.id}`} checked={option.is_correct} onChange={() => setQuestions((current) => current.map((item) => item.id === question.id ? { ...item, options: item.options.map((choice) => ({ ...choice, is_correct: choice.id === option.id })) } : item))} /> {t('correctAnswer')}</label><button className="button button-soft" type="button" disabled={saving} onClick={() => void saveOption(question.id, option)}>{t('save')}</button><button className="text-button danger-text" type="button" onClick={() => void deleteOption(question.id, option)}>{t('delete')}</button></div>)}</article>)}</div>
        <form className="compact-form" onSubmit={createQuestion}><h4>{t('addQuestion')}</h4><label className="field"><span>{t('questionText')}</span><textarea required rows="2" value={questionForm.question_text} onChange={(event) => setQuestionForm((form) => ({ ...form, question_text: event.target.value }))} /></label><div className="form-grid form-grid-compact"><label className="field"><span>{t('marks')}</span><input type="number" min="1" value={questionForm.marks} onChange={(event) => setQuestionForm((form) => ({ ...form, marks: event.target.value }))} /></label><label className="field"><span>{t('correctAnswer')}</span><select value={questionForm.correct} onChange={(event) => setQuestionForm((form) => ({ ...form, correct: event.target.value }))}>{questionForm.options.map((_, index) => <option key={index} value={index}>{t('optionNumber', { number: index + 1 })}</option>)}</select></label></div>{questionForm.options.map((option, index) => <label className="field" key={index}><span>{t('optionNumber', { number: index + 1 })}</span><input value={option} onChange={(event) => setQuestionForm((form) => ({ ...form, options: form.options.map((item, itemIndex) => itemIndex === index ? event.target.value : item) }))} /></label>)}<button className="button button-primary" disabled={saving}>{saving ? t('saving') : t('saveQuestion')}</button></form>
      </>}
    </div>
  )
}
