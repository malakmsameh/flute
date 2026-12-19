import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import './teachingPlanner.css'

const endpoint = '/api/v1/courses/ai/teaching-plan'
const steps = ['title', 'objective', 'demonstration', 'practice', 'check']

export default function TeachingPlanner({
  accountId,
  categories,
  firstCourse,
}) {
  const { i18n } = useTranslation()
  const ar = (i18n.resolvedLanguage || 'ar').startsWith('ar')
  const say = (a, b) => (ar ? a : b)
  const [open, setOpen] = useState(false)
  const [assigned, setAssigned] = useState([])
  const [selected, select] = useState('')
  const [plan, setPlan] = useState(null)
  const [params, setParams] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [reviewed, review] = useState(false)
  const [saved, setSaved] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    apiRequest('/api/v1/instructors/' + accountId + '/categories', {
      signal: controller.signal,
    })
      .then((result) => setAssigned(apiData(result).map((c) => c.id)))
      .catch(() => {
        /* All active instruments remain selectable. */
      })
    return () => controller.abort()
  }, [accountId])

  const instruments = categories.filter(
    (c) => c.category_type === 'instrument' && c.slug !== 'music-theory',
  )
  const name = (c) => c?.[ar ? 'name_ar' : 'name_en'] || c?.name
  const preferred = instruments.find((c) => assigned.includes(c.id))
  const instrument =
    instruments.find((c) => String(c.id) === selected) || preferred
  const labels = [
    say('عنوان الحصة', 'Lesson title'),
    say('هدف الحصة', 'Learning objective'),
    say('ماذا تعرض في الفيديو؟', 'What to demonstrate'),
    say('تمرين الطالب', 'Student exercise'),
    say('كيف تتحقق من الإتقان؟', 'Readiness check'),
  ]
  async function generate(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    fields.language = ar ? 'ar' : 'en'
    setBusy('generate')
    setError('')
    try {
      const result = apiData(
        await apiRequest(endpoint, { method: 'POST', body: fields }),
      )
      setParams(fields)
      setPlan(result.plan)
      review(false)
    } catch (err) {
      setError(
        err.status === 422
          ? err.message
          : say(
              'تعذّر إعداد الخطة. تأكد من تشغيل Ollama محليًا ثم حاول مجددًا.',
              'Could not generate a plan. Check that Ollama is running locally and try again.',
            ),
      )
    } finally {
      setBusy('')
    }
  }
  async function save(event) {
    event.preventDefault()
    if (!reviewed || busy) return
    setBusy('save')
    setError('')
    try {
      const draft = apiData(
        await apiRequest(endpoint + '/draft', {
          method: 'POST',
          body: { ...params, plan, reviewed },
        }),
      )
      setSaved(draft.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy('')
    }
  }
  function edit(field, value, index) {
    review(false)
    if (index === undefined) setPlan({ ...plan, [field]: value })
    else
      setPlan({
        ...plan,
        lessons: plan.lessons.map((item, i) =>
          i === index ? { ...item, [field]: value } : item,
        ),
      })
  }
  function textField(field, label, index) {
    const value = (index === undefined ? plan : plan.lessons[index])[field]
    return (
      <label key={field}>
        {label}
        <textarea
          required
          lang={params.language}
          dir={params.language === 'ar' ? 'rtl' : 'ltr'}
          rows={field === 'title' ? 1 : 2}
          maxLength={
            field === 'title'
              ? 255
              : field === 'description'
                ? 2000
                : ['objective', 'check'].includes(field)
                  ? 800
                  : 1500
          }
          value={value}
          onChange={(e) => edit(field, e.target.value, index)}
        />
      </label>
    )
  }
  function reset() {
    setSaved(null)
    setPlan(null)
    setError('')
    review(false)
  }
  return (
    <section className="teaching-plan">
      <div className="tp-head">
        <div>
          <small>
            ✦ {say('مساعد التدريس المجاني', 'Free AI teaching assistant')}
          </small>
          <h2>
            {firstCourse
              ? say('كيف تحب تبدأ دورتك الأولى؟', 'Planning your first course?')
              : say('خطّط لدروسك', 'Plan your lessons')}
          </h2>
          <p>
            {say(
              'اختر الآلة وعمر الطلاب ومستواهم لتحصل على خطة من ثلاث حصص.',
              'Choose an instrument, age group and level for a three-lesson plan.',
            )}
          </p>
        </div>
        <button
          type="button"
          className="button button-primary"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open
            ? say('طيّ الخطة', 'Collapse')
            : plan
              ? say('عرض الخطة', 'View plan')
              : say('اقترح لي خطة', 'Suggest a plan')}
        </button>
      </div>
      <div hidden={!open}>
        <form onSubmit={generate} hidden={!!plan}>
          <fieldset disabled={!!busy} className="tp-grid">
            <label>
              {say('الآلة الموسيقية', 'Instrument')}
              <select
                name="category_id"
                required
                value={instrument?.id || ''}
                onChange={(e) => select(e.target.value)}
              >
                <option value="" disabled>
                  {say('اختر آلة', 'Choose instrument')}
                </option>
                {instruments.map((c) => (
                  <option key={c.id} value={c.id}>
                    {name(c)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {say('الفئة العمرية', 'Age group')}
              <select
                name="audience"
                defaultValue={
                  ['kids', 'teen'].includes(localStorage.getItem('wattar.mode'))
                    ? localStorage.getItem('wattar.mode')
                    : 'adult'
                }
              >
                <option value="kids">{say('أطفال', 'Kids')} · 5–12</option>
                <option value="teen">{say('يافعون', 'Teen')} · 13–18</option>
                <option value="adult">{say('بالغون', 'Adult')} · 19+</option>
              </select>
            </label>
            <label>
              {say('المستوى', 'Level')}
              <select name="level">
                <option value="beginner">{say('مبتدئ', 'Beginner')}</option>
                <option value="intermediate">
                  {say('متوسط', 'Intermediate')}
                </option>
                <option value="advanced">{say('متقدم', 'Advanced')}</option>
              </select>
            </label>
            <details className="tp-wide">
              <summary>{say('تخصيص الخطة (اختياري)', 'Customize plan (optional)')}</summary>
              <label>
                {say('عدد الحصص', 'Lessons')}
                <input
                  name="lesson_count"
                  type="number"
                  required
                  min={2}
                  max={8}
                  defaultValue={3}
                />
              </label>
              <label className="tp-wide">
                {say(
                  'ماذا تريد أن يتقن الطالب؟ (اختياري)',
                  'What should the student achieve? (optional)',
                )}
                <input
                  name="goal"
                  maxLength={300}
                  placeholder={say(
                    'مثلاً، عزف لحن قصير بإيقاع ثابت',
                    'For example, play a short melody with a steady beat',
                  )}
                />
              </label>
            </details>
          </fieldset>
          <p aria-live="polite">
            {say('ستُكتب الخطة بالعربية.', 'Your plan will be written in English.')}
          </p>
          <button
            className="button button-primary"
            disabled={!!busy || !instruments.length}
          >
            {busy
              ? say('جارٍ إعداد الخطة…', 'Planning…')
              : say('ولّد الخطة', 'Generate plan')}
          </button>
          <p role="status">
            {busy
              ? say(
                  'قد يستغرق التوليد بضع دقائق.',
                  'Generation may take a few minutes.',
                )
              : say(
                  'لن تُحفظ الخطة قبل مراجعتك.',
                  'Review the plan before saving anything.',
                )}
          </p>
        </form>
        {saved ? (
          <div className="tp-actions">
            <a
              className="button button-primary"
              href={'/courses/' + saved + '/lessons/edit'}
            >
              {say('افتح الدروس المحفوظة كمسودة', 'Open draft lessons')}
            </a>
            <button type="button" className="button" onClick={reset}>
              {say('خطة جديدة', 'New plan')}
            </button>
          </div>
        ) : (
          plan && (
            <form onSubmit={save}>
              {params.language !== (ar ? 'ar' : 'en') && (
                <p role="status">
                  {say(
                    'هذه المسودة بالإنجليزية. لتوليد خطة بالعربية، اختَر تغيير الإعدادات.',
                    'This draft is in Arabic. Choose Change settings to generate a new plan in English.',
                  )}
                </p>
              )}
              <fieldset disabled={!!busy}>
                {textField('title', say('عنوان الدورة', 'Course title'))}
                {textField(
                  'description',
                  say('وصف الدورة', 'Course description'),
                )}
                {plan.lessons.map((step, i) => (
                  <details key={i} open={i === 0}>
                    <summary>
                      {i + 1} · {step.title}
                    </summary>
                    {steps.map((field, k) => textField(field, labels[k], i))}
                  </details>
                ))}
                <label className="tp-confirm">
                  <input
                    type="checkbox"
                    checked={reviewed}
                    onChange={(e) => review(e.target.checked)}
                  />
                  {say(
                    'راجعت الخطة وأريد حفظها كمسودة غير منشورة.',
                    'I reviewed this plan and want to save it as an unpublished draft.',
                  )}
                </label>
                <p>
                  {say(
                    'حدّد السعر وأضف الفيديوهات قبل النشر. السعر المبدئي للمسودة 0 دينار.',
                    'Set a price and add videos before publishing. The initial draft price is 0 JOD.',
                  )}
                </p>
                <div className="tp-actions">
                  <button
                    className="button button-primary"
                    disabled={!reviewed || !!busy}
                  >
                    {say('حفظ كمسودة', 'Save draft')}
                  </button>
                  <button
                    className="button"
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          say(
                            'تجاهل هذه الخطة والعودة للإعدادات؟',
                            'Discard this plan and return to settings?',
                          ),
                        )
                      )
                        reset()
                    }}
                  >
                    {say('تغيير الإعدادات', 'Change settings')}
                  </button>
                </div>
              </fieldset>
            </form>
          )
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </section>
  )
}
