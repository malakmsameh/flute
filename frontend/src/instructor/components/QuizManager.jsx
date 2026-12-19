import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import Pagination from '../../components/Pagination'

const questionTypes = ['multiple_choice', 'true_false', 'short_answer']
const emptyPages = { current_page: 1, last_page: 1, total: 0 }
const blankQuiz = () => ({ title: '', description: '', passing_score: 70, total_marks: 10, time_limit: 15, max_attempts: '' })
const option = (option_text = '', is_correct = false) => ({ option_text, is_correct })
const blankQuestion = () => ({ question_text: '', question_type: 'multiple_choice', difficulty: 'medium', marks: 1, explanation: '', options: [option('', true), option()] })
const quizFields = (quiz) => ({ title: quiz.title, description: quiz.description || '', passing_score: quiz.passing_score, total_marks: quiz.total_marks, time_limit: quiz.time_limit ?? '', max_attempts: quiz.max_attempts ?? '' })
const nullableNumber = (value) => value === '' || value == null ? null : Number(value)
const quizBody = (form) => ({ title: form.title.trim(), description: form.description.trim(), passing_score: Number(form.passing_score), total_marks: Number(form.total_marks), time_limit: nullableNumber(form.time_limit), max_attempts: nullableNumber(form.max_attempts) })
const ordered = (items) => [...items].sort((a, b) => a.order - b.order)
const questionBody = (question) => ({ question_text: question.question_text.trim(), question_type: question.question_type, difficulty: question.difficulty || 'medium', marks: Number(question.marks), explanation: question.explanation?.trim() || null })
const optionBody = (choice) => ({ option_text: choice.option_text.trim(), is_correct: Boolean(choice.is_correct) })

function QuizFields({ form, onChange, disabled }) {
  const { t } = useTranslation()
  const update = (key, value) => onChange({ ...form, [key]: value })
  return <fieldset className="quiz-fieldset" disabled={disabled}>
    <label className="field"><span>{t('quizTitle')}</span><input required maxLength={255} value={form.title} onChange={(e) => update('title', e.target.value)} /></label>
    <label className="field"><span>{t('description')}</span><textarea rows="2" value={form.description} onChange={(e) => update('description', e.target.value)} /></label>
    <div className="form-grid form-grid-compact">
      <label className="field"><span>{t('passingScore')} (%)</span><input required type="number" min="0" max="100" step="1" value={form.passing_score} onChange={(e) => update('passing_score', e.target.value)} /></label>
      <label className="field"><span>{t('totalMarks')}</span><input required type="number" min="1" step="1" value={form.total_marks} onChange={(e) => update('total_marks', e.target.value)} /></label>
      <label className="field"><span>{t('quizTimeLimit')}</span><input type="number" min="1" max="525600" step="1" placeholder={t('quizUnlimited')} value={form.time_limit} onChange={(e) => update('time_limit', e.target.value)} /></label>
      <label className="field"><span>{t('quizMaxAttempts')}</span><input type="number" min="1" max="100000" step="1" placeholder={t('quizUnlimited')} value={form.max_attempts} onChange={(e) => update('max_attempts', e.target.value)} /></label>
    </div>
    <p className="muted-note">{t('quizUnlimitedHint')}</p>
  </fieldset>
}

function QuestionFields({ question, onChange, disabled, name }) {
  const { t } = useTranslation()
  const update = (key, value) => onChange({ ...question, [key]: value })
  const choices = question.options || []
  const short = question.question_type === 'short_answer'
  const multiple = question.question_type === 'multiple_choice'
  function changeType(type) {
    if (type === question.question_type) return
    let next = [option('', true), option()]
    if (type === 'short_answer') next = [option('', true)]
    if (type === 'true_false') next = [option(t('quizTrue'), true), option(t('quizFalse'))]
    onChange({ ...question, question_type: type, options: next })
  }
  function updateChoice(index, text) {
    update('options', choices.map((choice, i) => i === index ? { ...choice, option_text: text } : choice))
  }
  function chooseCorrect(index) {
    update('options', choices.map((choice, i) => ({ ...choice, is_correct: i === index })))
  }
  function removeChoice(index) {
    const next = choices.filter((_, i) => i !== index)
    if (!next.some((choice) => choice.is_correct) && next.length) next[0] = { ...next[0], is_correct: true }
    update('options', next)
  }
  return <fieldset className="quiz-fieldset" disabled={disabled}>
    <label className="field"><span>{t('questionText')}</span><textarea required rows="2" value={question.question_text} onChange={(e) => update('question_text', e.target.value)} /></label>
    <div className="form-grid form-grid-compact">
      <label className="field"><span>{t('quizQuestionType')}</span><select value={question.question_type} onChange={(e) => changeType(e.target.value)}>{questionTypes.map((type) => <option key={type} value={type}>{t(`quizType_${type}`)}</option>)}</select></label>
      <label className="field"><span>{t('quizAiDifficulty')}</span><select value={question.difficulty || 'medium'} onChange={(e) => update('difficulty', e.target.value)}><option value="easy">{t('quizDifficulty_easy')}</option><option value="medium">{t('quizDifficulty_medium')}</option><option value="hard">{t('quizDifficulty_hard')}</option></select></label>
      <label className="field"><span>{t('marks')}</span><input type="number" required min="1" step="1" value={question.marks} onChange={(e) => update('marks', e.target.value)} /></label>
    </div>
    <div className="section-heading quiz-options-heading"><strong>{short ? t('correctAnswer') : t('quizAnswerOptions')}</strong>{multiple && <button className="text-button" type="button" onClick={() => update('options', [...choices, option()])}>{t('addOption')}</button>}</div>
    {short && <p className="muted-note">{t('quizShortHint')}</p>}
    {choices.map((choice, index) => <div className={`option-edit-row quiz-option ${choice.is_correct ? 'quiz-option-correct' : ''}`} key={choice.id ?? `new-${index}`}>
      <input required maxLength={1000} aria-label={short ? t('correctAnswer') : t('optionNumber', { number: index + 1 })} placeholder={short ? t('correctAnswer') : t('optionNumber', { number: index + 1 })} value={choice.option_text} onChange={(e) => updateChoice(index, e.target.value)} />
      {!short && <label><input type="radio" name={`correct-${name}`} checked={Boolean(choice.is_correct)} onChange={() => chooseCorrect(index)} /> {t('correctAnswer')}</label>}
      {multiple && choices.length > 2 && <button className="text-button danger-text" type="button" onClick={() => removeChoice(index)}>{t('delete')}</button>}
    </div>)}
    {!short && <p className="muted-note">{t('quizOneCorrectHint')}</p>}
    <label className="field"><span>{t('quizExplanation')}</span><textarea rows="2" value={question.explanation || ''} onChange={(e) => update('explanation', e.target.value)} /></label>
  </fieldset>
}

function AiQuizForm({ lesson, lessons, form, onChange, onSubmit, loading, onCancel }) {
  const { t } = useTranslation()
  const availableLessons = [...new Map([lesson, ...lessons].map((item) => [item.id, item])).values()]
  const update = (key, value) => onChange({ ...form, [key]: value })
  const toggleLesson = (lessonId) => {
    const selected = form.lesson_ids.includes(lessonId)
    update('lesson_ids', selected
      ? form.lesson_ids.filter((id) => id !== lessonId)
      : [...form.lesson_ids, lessonId])
  }
  const toggleQuestionType = (type) => {
    const selected = form.question_types.includes(type)
    update('question_types', selected
      ? form.question_types.filter((item) => item !== type)
      : [...form.question_types, type])
  }

  return <form className="compact-form quiz-ai-form" onSubmit={onSubmit}>
    <h4>{t('quizAiGenerate')}</h4>
    <label className="field"><span>{t('quizAiScope')}</span><select value={form.scope} onChange={(event) => update('scope', event.target.value)}>
      <option value="current_lesson">{t('quizAiCurrentLesson')}</option>
      <option value="selected_lessons">{t('quizAiSelectedLessons')}</option>
      <option value="course">{t('quizAiWholeCourse')}</option>
    </select></label>
    {form.scope === 'selected_lessons' && <fieldset className="quiz-ai-lessons">
      <legend>{t('quizAiChooseLessons')}</legend>
      {availableLessons.map((item) => <label key={item.id}><input type="checkbox" checked={form.lesson_ids.includes(item.id)} onChange={() => toggleLesson(item.id)} /> {item.title}</label>)}
    </fieldset>}
    <label className="field"><span>{t('quizTitle')}</span><input maxLength="255" value={form.title} onChange={(event) => update('title', event.target.value)} placeholder={t('quizAiTitleOptional')} /></label>
    <div className="form-grid form-grid-compact">
      <label className="field"><span>{t('quizAiQuestionCount')}</span><input type="number" min="2" max="15" value={form.question_count} onChange={(event) => update('question_count', Number(event.target.value))} /></label>
      <label className="field"><span>{t('quizAiDifficulty')}</span><select value={form.difficulty} onChange={(event) => update('difficulty', event.target.value)}><option value="easy">{t('quizDifficulty_easy')}</option><option value="medium">{t('quizDifficulty_medium')}</option><option value="hard">{t('quizDifficulty_hard')}</option></select></label>
      <label className="field"><span>{t('quizAiLanguage')}</span><select value={form.locale} onChange={(event) => update('locale', event.target.value)}><option value="ar">{t('quizAiArabic')}</option><option value="en">{t('quizAiEnglish')}</option></select></label>
    </div>
    <fieldset className="quiz-ai-types">
      <legend>{t('quizAiQuestionTypes')}</legend>
      {questionTypes.map((type) => <label key={type}><input type="checkbox" checked={form.question_types.includes(type)} onChange={() => toggleQuestionType(type)} /> {t(`quizType_${type}`)}</label>)}
    </fieldset>
    <label className="field"><span>{t('quizAiInstructions')}</span><textarea rows="2" maxLength="1000" value={form.instructions} onChange={(event) => update('instructions', event.target.value)} placeholder={t('quizAiInstructionsHint')} /></label>
    <p className="muted-note">{t('quizAiReviewNotice')}</p>
    <div className="quiz-action-row">
      <button className="button button-primary" disabled={loading || (form.scope === 'selected_lessons' && form.lesson_ids.length === 0) || form.question_types.length === 0}>{loading ? t('quizAiGenerating') : t('quizAiGenerate')}</button>
      <button className="button button-outline" type="button" disabled={loading} onClick={onCancel}>{t('cancel')}</button>
    </div>
  </form>
}

function AiQuizReview({ preview, onChange, onSave, onCancel, onRegenerate, regenerating, saving }) {
  const { t } = useTranslation()
  const replaceQuestion = (index, question) => onChange({ ...preview, questions: preview.questions.map((item, i) => i === index ? question : item) })
  const moveQuestion = (index, direction) => {
    const next = [...preview.questions]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange({ ...preview, questions: next })
  }

  return <section className="compact-form quiz-ai-review">
    <h4>{t('quizAiReview')}</h4>
    <label className="field"><span>{t('quizTitle')}</span><input required maxLength="255" value={preview.title} onChange={(event) => onChange({ ...preview, title: event.target.value })} /></label>
    <label className="field"><span>{t('description')}</span><textarea rows="2" value={preview.description} onChange={(event) => onChange({ ...preview, description: event.target.value })} /></label>
    {preview.questions.map((question, index) => <article className="question-card quiz-ai-question" key={`preview-${index}`}>
      <div className="section-heading"><strong>{t('quizQuestionNumber', { number: index + 1 })}</strong><div className="quiz-action-row">
        <button type="button" className="text-button" disabled={regenerating || saving} onClick={() => onRegenerate(index)}>{t('quizAiRegenerateQuestion')}</button>
        <button type="button" className="text-button" disabled={index === 0 || saving} onClick={() => moveQuestion(index, -1)}>{t('quizMoveUp')}</button>
        <button type="button" className="text-button" disabled={index === preview.questions.length - 1 || saving} onClick={() => moveQuestion(index, 1)}>{t('quizMoveDown')}</button>
        <button type="button" className="text-button danger-text" disabled={saving} onClick={() => onChange({ ...preview, questions: preview.questions.filter((_, i) => i !== index) })}>{t('delete')}</button>
      </div></div>
      <QuestionFields question={question} onChange={(updated) => replaceQuestion(index, updated)} disabled={regenerating || saving} name={`ai-${index}`} />
    </article>)}
    <div className="quiz-action-row">
      <button type="button" className="button button-outline" disabled={saving} onClick={() => onChange({ ...preview, questions: [...preview.questions, blankQuestion()] })}>+ {t('quizAiAddQuestion')}</button>
      <button type="button" className="button button-primary" disabled={saving || regenerating || preview.questions.length < 2 || !preview.title.trim()} onClick={onSave}>{saving ? t('saving') : t('quizAiSaveDraft')}</button>
      <button type="button" className="button button-outline" disabled={saving || regenerating} onClick={onCancel}>{t('quizAiDiscardPreview')}</button>
    </div>
  </section>
}

function Gradebook({ grades, pages, loading, error, onPageChange, onRefresh, disabled }) {
  const { t, i18n } = useTranslation()
  const formatDate = (value) => value ? new Date(value).toLocaleString(i18n.language === 'ar' ? 'ar' : 'en', { dateStyle: 'short', timeStyle: 'short' }) : '—'
  return <section className="compact-form quiz-gradebook" id="quiz-gradebook">
    <div className="section-heading"><h4>{t('quizGradebook')}</h4><button className="button button-outline" type="button" disabled={loading || disabled} onClick={onRefresh}>{t('refresh')}</button></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <p className="muted-note" role="status">{t('loadingRecords')}</p> : !error && (grades.length === 0 ? <p className="muted-note">{t('quizNoAttempts')}</p> : <div className="table-wrap"><table className="dashboard-table quiz-grade-table"><thead><tr>
      <th scope="col">{t('student')}</th><th scope="col">{t('quizAttempt')}</th><th scope="col">{t('quizScore')}</th><th scope="col">{t('quizPercentage')}</th><th scope="col">{t('quizResult')}</th><th scope="col">{t('quizAttemptStatus')}</th><th scope="col">{t('quizStarted')}</th><th scope="col">{t('quizSubmitted')}</th>
    </tr></thead><tbody>{grades.map((attempt) => <tr key={attempt.id}>
      <td>{attempt.student?.name ?? `#${attempt.user_id}`}</td><td>{attempt.attempt_number}</td><td>{attempt.score == null ? '—' : `${attempt.score} / ${attempt.total_marks}`}</td><td>{attempt.percentage == null ? '—' : `${attempt.percentage}%`}</td><td>{attempt.passed == null ? '—' : t(attempt.passed ? 'quizPassed' : 'quizFailed')}</td><td>{t(`quizAttempt_${attempt.status}`, { defaultValue: attempt.status })}</td><td>{formatDate(attempt.started_at)}</td><td>{formatDate(attempt.submitted_at)}</td>
    </tr>)}</tbody></table></div>)}
    {!error && <Pagination currentPage={pages.current_page} lastPage={pages.last_page} total={pages.total} onPageChange={onPageChange} />}
  </section>
}

export default function QuizManager({ lesson, course, lessons = [], onClose, showCloseButton = true }) {
  const { t, i18n } = useTranslation()
  const [quizList, setQuizList] = useState(null)
  const [selectedQuiz, setSelectedQuiz] = useState(null)
  const [questions, setQuestions] = useState([])
  const [quizForm, setQuizForm] = useState(blankQuiz)
  const [questionForm, setQuestionForm] = useState(blankQuestion)
  const [editingQuestion, setEditingQuestion] = useState(null)
  const [gradebook, setGradebook] = useState(null)
  const [gradeLoading, setGradeLoading] = useState(false)
  const [gradeError, setGradeError] = useState('')
  const [saving, setSaving] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSaving, setAiSaving] = useState(false)
  const [aiRegenerating, setAiRegenerating] = useState(false)
  const [aiPreview, setAiPreview] = useState(null)
  const [aiForm, setAiForm] = useState(() => ({
    scope: 'current_lesson', lesson_ids: [lesson.id], title: '', question_count: 5,
    difficulty: 'medium', question_types: ['multiple_choice'],
    locale: i18n.resolvedLanguage === 'en' ? 'en' : 'ar', instructions: '',
  }))
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const hasAttempts = (gradebook?.total || 0) > 0
  const locked = !gradebook || hasAttempts || gradeLoading || Boolean(gradeError)
  const canEditQuestions = !locked && selectedQuiz?.status === 'draft'
  const metadataDirty = selectedQuiz && JSON.stringify(quizBody(quizForm)) !== JSON.stringify(quizBody(quizFields(selectedQuiz)))
  const questionDirty = JSON.stringify(questionForm) !== JSON.stringify(editingQuestion || blankQuestion())
  const assignedMarks = questions.reduce((sum, question) => sum + Number(question.marks), 0)

  // A lesson's quiz list is paginated by Laravel.
  async function loadQuizzes(page = 1) {
    try {
      const result = await apiRequest(`/api/v1/lessons/${lesson.id}/quizzes?per_page=10&page=${page}`)
      if (page > result.last_page) {
        const lastPage = await apiRequest(`/api/v1/lessons/${lesson.id}/quizzes?per_page=10&page=${result.last_page}`)
        setQuizList(lastPage)
      } else {
        setQuizList(result)
      }
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  useEffect(() => {
    let active = true
    apiRequest(`/api/v1/lessons/${lesson.id}/quizzes?per_page=10&page=1`)
      .then(result => { if (active) setQuizList(result) })
      .catch(requestError => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [lesson.id])

  useEffect(() => {
    if (!metadataDirty && !questionDirty && !aiPreview) return
    function warn(event) {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [metadataDirty, questionDirty, aiPreview])

  function aiRequestBody(questionCount = aiForm.question_count, questionTypes = aiForm.question_types, difficulty = aiForm.difficulty) {
    return {
      scope: aiForm.scope,
      lesson_ids: aiForm.scope === 'selected_lessons' ? aiForm.lesson_ids : undefined,
      title: aiForm.title,
      question_count: Number(questionCount),
      difficulty,
      question_types: questionTypes,
      locale: aiForm.locale,
      instructions: aiForm.instructions,
    }
  }

  async function generateAiQuiz(event) {
    event.preventDefault()
    if (!aiForm.question_types.length || (aiForm.scope === 'selected_lessons' && !aiForm.lesson_ids.length)) {
      setError(t('quizAiSelectRequirements'))
      return
    }
    setError('')
    setNotice('')
    setAiLoading(true)
    try {
      const result = apiData(await apiRequest(`/api/v1/lessons/${lesson.id}/quizzes/ai/generate`, {
        method: 'POST', body: aiRequestBody(),
      }))
      setAiPreview(result.preview)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setAiLoading(false)
    }
  }

  async function regenerateAiQuestion(index) {
    const current = aiPreview?.questions[index]
    if (!current) return
    setError('')
    setAiRegenerating(true)
    try {
      const result = apiData(await apiRequest(`/api/v1/lessons/${lesson.id}/quizzes/ai/generate`, {
        method: 'POST', body: aiRequestBody(1, [current.question_type], current.difficulty || aiForm.difficulty),
      }))
      setAiPreview((preview) => ({
        ...preview,
        questions: preview.questions.map((question, i) => i === index ? result.preview.questions[0] : question),
      }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setAiRegenerating(false)
    }
  }

  async function saveAiDraft() {
    setError('')
    setNotice('')
    setAiSaving(true)
    try {
      const created = apiData(await apiRequest(`/api/v1/lessons/${lesson.id}/quizzes/ai/save`, {
        method: 'POST',
        body: { ...aiPreview, passing_score: 70, time_limit: null },
      }))
      setAiPreview(null)
      setAiOpen(false)
      await loadQuizzes(quizList?.current_page || 1)
      await openQuiz(created)
      setNotice(t('quizAiSaved'))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setAiSaving(false)
    }
  }

  async function loadGrades(quizId, page = 1) {
    setGradeLoading(true)
    setGradeError('')
    try {
      setGradebook(await apiRequest(`/api/v1/quizzes/${quizId}/grades?per_page=10&page=${page}`))
    } catch (requestError) {
      setGradeError(requestError.message)
    } finally {
      setGradeLoading(false)
    }
  }

  function clearQuestionForm() {
    setEditingQuestion(null)
    setQuestionForm(blankQuestion())
  }

  function startAction() {
    setSaving(true)
    setError('')
    setNotice('')
  }

  async function openQuiz(quiz) {
    startAction()
    setGradebook(null)
    clearQuestionForm()
    try {
      const details = apiData(await apiRequest(`/api/v1/quizzes/${quiz.id}`))
      setSelectedQuiz(details)
      setQuizForm(quizFields(details))
      setQuestions(ordered(details.questions || []))
      await loadGrades(details.id)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  function backToList() {
    if ((metadataDirty || questionDirty) && !window.confirm(t('quizDiscardChanges'))) return
    setSelectedQuiz(null)
    setQuizForm(blankQuiz())
    clearQuestionForm()
    setError('')
    setNotice('')
    void loadQuizzes(quizList?.current_page || 1)
  }

  async function saveQuiz(event) {
    event.preventDefault()
    startAction()
    try {
      if (!selectedQuiz) {
        const created = apiData(await apiRequest(`/api/v1/lessons/${lesson.id}/quizzes`, {
          method: 'POST', body: { ...quizBody(quizForm), status: 'draft' },
        }))
        await openQuiz(created)
      } else {
        const updated = apiData(await apiRequest(`/api/v1/quizzes/${selectedQuiz.id}`, {
          method: 'PATCH', body: quizBody(quizForm),
        }))
        setSelectedQuiz(updated)
        setQuizForm(quizFields(updated))
      }
      setNotice(t('quizSaved'))
    } catch (requestError) {
      setError(requestError.message)
      if (selectedQuiz) await loadGrades(selectedQuiz.id)
    } finally {
      setSaving(false)
    }
  }

  async function deleteQuiz() {
    if (!window.confirm(t('confirmDeleteQuiz'))) return
    startAction()
    try {
      await apiRequest(`/api/v1/quizzes/${selectedQuiz.id}`, { method: 'DELETE' })
      setSelectedQuiz(null)
      setQuizForm(blankQuiz())
      clearQuestionForm()
      await loadQuizzes(quizList?.current_page || 1)
      setNotice(t('quizDeleted'))
    } catch (requestError) {
      setError(requestError.message)
      await loadGrades(selectedQuiz.id)
    } finally {
      setSaving(false)
    }
  }

  async function setQuizStatus(status) {
    if (metadataDirty || questionDirty) {
      setError(t('quizSaveBeforeStatus'))
      return
    }
    if (status === 'published' && (!questions.length || assignedMarks !== Number(selectedQuiz.total_marks))) {
      setError(t('quizAssignedMarks', { assigned: assignedMarks, total: selectedQuiz.total_marks }))
      return
    }
    startAction()
    try {
      const path = `/api/v1/quizzes/${selectedQuiz.id}`
      let response
      if (status === 'draft') {
        response = await apiRequest(path, { method: 'PATCH', body: { status } })
      } else {
        const action = status === 'published' ? 'publish' : 'archive'
        response = await apiRequest(path + '/' + action, { method: 'POST' })
      }
      setSelectedQuiz(apiData(response))
      setNotice(t('quizSaved'))
    } catch (requestError) {
      setError(requestError.message)
      await loadGrades(selectedQuiz.id)
    } finally {
      setSaving(false)
    }
  }

  function validateQuestion() {
    const choices = questionForm.options
    const texts = choices.map(choice => choice.option_text.trim().toLowerCase())
    if (!questionForm.question_text.trim() || !Number.isInteger(Number(questionForm.marks)) || Number(questionForm.marks) < 1) return t('quizQuestionRequired')
    if (texts.some(text => !text || text.length > 1000) || new Set(texts).size !== texts.length) return t('quizUniqueOptions')
    const count = choices.length
    if ((questionForm.question_type === 'multiple_choice' && count < 2) || (questionForm.question_type === 'true_false' && count !== 2) || (questionForm.question_type === 'short_answer' && count !== 1)) return t('quizOptionCount')
    if (choices.filter(choice => choice.is_correct).length !== 1) return t('quizOneCorrectHint')
    return ''
  }

  async function reloadQuestions() {
    const response = await apiRequest(`/api/v1/quizzes/${selectedQuiz.id}/questions`)
    setQuestions(ordered(apiData(response) || []))
  }

  function editQuestion(question) {
    if (questionDirty && !window.confirm(t('quizDiscardChanges'))) return
    setEditingQuestion(question)
    setQuestionForm(question)
    setError('')
    setNotice('')
    document.getElementById('quiz-question-editor')?.scrollIntoView({ block: 'start' })
  }

  async function saveQuestion(event) {
    event.preventDefault()
    const validation = validateQuestion()
    if (validation) {
      setError(validation)
      return
    }
    startAction()
    let created = null
    let optionsSaved = false
    try {
      let questionId
      if (editingQuestion) {
        questionId = editingQuestion.id
        await apiRequest(`/api/v1/questions/${questionId}`, { method: 'PATCH', body: questionBody(questionForm) })
        // Delete removed options before saving replacements.
        for (const previous of editingQuestion.options) {
          if (!questionForm.options.find(choice => choice.id === previous.id)) {
            await apiRequest(`/api/v1/options/${previous.id}`, { method: 'DELETE' })
          }
        }
      } else {
        const order = Math.max(0, ...questions.map(question => question.order)) + 1
        created = apiData(await apiRequest(`/api/v1/quizzes/${selectedQuiz.id}/questions`, {
          method: 'POST', body: { ...questionBody(questionForm), order },
        }))
        questionId = created.id
      }
      // The API stores each option separately. Write sequentially for SQLite.
      for (const choice of questionForm.options) {
        if (choice.id) {
          const previous = editingQuestion.options.find(item => item.id === choice.id)
          if (JSON.stringify(optionBody(previous)) !== JSON.stringify(optionBody(choice))) {
            await apiRequest(`/api/v1/options/${choice.id}`, { method: 'PATCH', body: optionBody(choice) })
          }
        } else {
          await apiRequest(`/api/v1/questions/${questionId}/options`, { method: 'POST', body: optionBody(choice) })
        }
      }
      optionsSaved = true
      clearQuestionForm()
      await reloadQuestions()
      setNotice(t('quizQuestionSaved'))
    } catch (requestError) {
      // Roll back only a new, partially created question. Existing records are never removed here.
      try {
        if (created && !optionsSaved) await apiRequest(`/api/v1/questions/${created.id}`, { method: 'DELETE' })
        await reloadQuestions()
        if (editingQuestion) clearQuestionForm()
        setError(requestError.message + ' ' + t('quizRefreshQuestionError'))
      } catch (refreshError) {
        setError(requestError.message + ' ' + refreshError.message)
      }
      await loadGrades(selectedQuiz.id)
    } finally {
      setSaving(false)
    }
  }

  async function deleteQuestion(question) {
    if (!window.confirm(t('confirmDeleteQuestion'))) return
    startAction()
    try {
      await apiRequest(`/api/v1/questions/${question.id}`, { method: 'DELETE' })
      if (editingQuestion?.id === question.id) clearQuestionForm()
      await reloadQuestions()
      setNotice(t('quizSaved'))
    } catch (requestError) {
      setError(requestError.message)
      await loadGrades(selectedQuiz.id)
    } finally {
      setSaving(false)
    }
  }

  async function moveQuestion(index, direction) {
    const current = questions[index]
    const neighbor = questions[index + direction]
    if (!neighbor) return
    startAction()
    try {
      // Use a free order temporarily to avoid duplicate orders in the database.
      const temporary = Math.max(...questions.map(question => question.order)) + 1
      await apiRequest(`/api/v1/questions/${current.id}/reorder`, { method: 'POST', body: { order: temporary } })
      await apiRequest(`/api/v1/questions/${neighbor.id}/reorder`, { method: 'POST', body: { order: current.order } })
      await apiRequest(`/api/v1/questions/${current.id}/reorder`, { method: 'POST', body: { order: neighbor.order } })
      await reloadQuestions()
    } catch (requestError) {
      setError(requestError.message)
      try { await reloadQuestions() } catch (refreshError) { setError(refreshError.message) }
      await loadGrades(selectedQuiz.id)
    } finally {
      setSaving(false)
    }
  }

  const status = selectedQuiz?.status
  const gradePages = gradebook || emptyPages
  return <div className="quiz-manager">
    <div className="form-heading"><div><p className="eyebrow">{lesson.title}</p><h3>{t('quizManagement')}</h3></div>{showCloseButton && <button type="button" className="icon-button" disabled={saving} onClick={onClose} aria-label={t('close')}>x</button>}</div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="quiz-notice" role="status">{notice}</p>}
    {!selectedQuiz ? <>
      <div className="quiz-ai-toolbar">
        <div><strong>{t('quizAiGenerate')}</strong><p className="muted-note">{t('quizAiHelp', { course: course?.title || '' })}</p></div>
        <button type="button" className="button button-outline" disabled={aiLoading || aiSaving} aria-expanded={aiOpen} onClick={() => setAiOpen((open) => !open)}>{aiOpen ? t('cancel') : t('quizAiGenerate')}</button>
      </div>
      {aiOpen && !aiPreview && <AiQuizForm lesson={lesson} lessons={lessons} form={aiForm} onChange={setAiForm} onSubmit={generateAiQuiz} loading={aiLoading} onCancel={() => setAiOpen(false)} />}
      {aiLoading && <p className="muted-note" role="status">{t('quizAiGenerating')}</p>}
      {aiPreview && <AiQuizReview preview={aiPreview} onChange={setAiPreview} onSave={saveAiDraft} onCancel={() => setAiPreview(null)} onRegenerate={regenerateAiQuestion} regenerating={aiRegenerating} saving={aiSaving} />}
      {!quizList && !error && <p className="muted-note" role="status">{t('loadingQuizzes')}</p>}
      {quizList?.data.length === 0 && <p className="muted-note">{t('noQuizzesYet')}</p>}
      <div className="quiz-list">{quizList?.data.map(quiz => <button className="quiz-list-item" key={quiz.id} type="button" disabled={saving} onClick={() => openQuiz(quiz)}><span><strong>{quiz.title}</strong><small>{t('status_' + quiz.status)} · {quiz.questions_count} {t('questions')}</small></span><span aria-hidden="true">›</span></button>)}</div>
      {quizList && <Pagination currentPage={quizList.current_page} lastPage={quizList.last_page} total={quizList.total} onPageChange={loadQuizzes} />}
      <form className="compact-form" onSubmit={saveQuiz}><h4>{t('createQuiz')}</h4><QuizFields form={quizForm} onChange={setQuizForm} disabled={saving} /><button className="button button-primary" disabled={saving}>{saving ? t('saving') : t('createQuiz')}</button></form>
    </> : <>
      <div className="quiz-action-row"><button className="text-button" type="button" disabled={saving} onClick={backToList}>{t('allQuizzes')}</button><a className="text-button" href="#quiz-gradebook">{t('quizGradebook')}</a></div>
      {hasAttempts && <p className="quiz-lock-note" role="status">{t('quizLockedAttempts')}</p>}
      {gradeError && <p className="quiz-lock-note" role="status">{t('quizLockUnknown')}</p>}
      <form className="compact-form" onSubmit={saveQuiz}>
        <div className="section-heading"><h4>{t('editQuiz')}</h4><span className={'status-pill status-' + status}>{t('status_' + status)}</span></div>
        <QuizFields form={quizForm} onChange={setQuizForm} disabled={saving || locked} />
        <div className="form-footer quiz-action-row">
          <button className="button button-reject" type="button" disabled={saving || locked} onClick={deleteQuiz}>{t('deleteQuiz')}</button>
          {!locked && status !== 'draft' && <button className="button button-outline" type="button" disabled={saving} onClick={() => setQuizStatus('draft')}>{t('quizReturnToDraft')}</button>}
          {status === 'published' ? <button className="button button-outline" type="button" disabled={saving || gradeLoading || !!gradeError} onClick={() => setQuizStatus('archived')}>{t('archiveQuiz')}</button> : <button className="button button-outline" type="button" disabled={saving || gradeLoading || !!gradeError} onClick={() => setQuizStatus('published')}>{t('publishQuiz')}</button>}
          <button className="button button-primary" disabled={saving || locked || !metadataDirty}>{saving ? t('saving') : t('saveChanges')}</button>
        </div>
      </form>
      {canEditQuestions && <form id="quiz-question-editor" className="compact-form" onSubmit={saveQuestion}>
        <h4>{editingQuestion ? t('edit') + ' ' + t('questionText') : t('quizAddQuestion')}</h4>
        <QuestionFields question={questionForm} onChange={setQuestionForm} disabled={saving} name="question" />
        <div className="quiz-action-row">
          <button className="button button-primary" disabled={saving}>{saving ? t('saving') : t('saveQuestion')}</button>
          {(editingQuestion || questionDirty) && <button className="button button-outline" type="button" disabled={saving} onClick={clearQuestionForm}>{t('cancel')}</button>}
        </div>
      </form>}
      <div className="question-list">
        <div className="section-heading"><h4>{t('questions')}</h4><span className={'quiz-marks-summary' + (assignedMarks !== Number(quizForm.total_marks) ? ' quiz-marks-mismatch' : '')}>{t('quizAssignedMarks', { assigned: assignedMarks, total: quizForm.total_marks })}</span></div>
        {!canEditQuestions && !locked && <p className="muted-note">{t('quizDraftToEdit')}</p>}
        {questions.length === 0 && <p className="muted-note">{t('quizNoQuestions')}</p>}
        {questions.map((question, index) => <article className="question-card quiz-question-form" key={question.id}>
          <div className="section-heading"><strong>{t('quizQuestionNumber', { number: index + 1 })}: {question.question_text}</strong><span>{question.marks} {t('marks')}</span></div>
          <small>{t('quizType_' + question.question_type)}</small>
          <ul>{question.options.map(choice => <li key={choice.id}>{choice.option_text}{choice.is_correct && ' ✓'}</li>)}</ul>
          <div className="quiz-action-row">
            <button type="button" className="button button-outline" disabled={saving || !canEditQuestions} onClick={() => editQuestion(question)}>{t('edit')}</button>
            <button type="button" className="button button-outline" disabled={saving || !canEditQuestions || questionDirty || index === 0} onClick={() => moveQuestion(index, -1)}>{t('quizMoveUp')}</button>
            <button type="button" className="button button-outline" disabled={saving || !canEditQuestions || questionDirty || index === questions.length - 1} onClick={() => moveQuestion(index, 1)}>{t('quizMoveDown')}</button>
            <button type="button" className="text-button danger-text" disabled={saving || !canEditQuestions || questionDirty} onClick={() => deleteQuestion(question)}>{t('delete')}</button>
          </div>
        </article>)}
      </div>
      <Gradebook grades={gradebook?.data || []} pages={gradePages} loading={gradeLoading} error={gradeError} disabled={saving} onRefresh={() => loadGrades(selectedQuiz.id, gradePages.current_page)} onPageChange={page => loadGrades(selectedQuiz.id, page)} />
    </>}
  </div>
}
