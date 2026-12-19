import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import i18n from '../i18n'
import { setLearningEditor, setLearningPractice } from '../ui/uiSlice'
import PracticeKit from './PracticeKit'
import Piano from './Piano'
import './learning.css'

async function api(path, method = 'GET', body) {
  const token = document.cookie
    .split('; ')
    .find((s) => s.startsWith('XSRF-TOKEN='))
    ?.slice(11)
  const headers = {
    Accept: 'application/json',
    'Accept-Language': i18n.resolvedLanguage || document.documentElement.lang || 'ar',
    'X-Locale': i18n.resolvedLanguage || document.documentElement.lang || 'ar',
    'X-XSRF-TOKEN': decodeURIComponent(token || ''),
  }
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(body)
  }
  const response = await fetch('/api/v1/' + path, {
    method,
    headers,
    body,
    cache: 'no-store',
  })
  if (response.status === 401)
    throw new SessionRequired()
  const result = await response.json()
  if (!response.ok)
    throw Error(
      Object.values(result.errors || {})
        .flat()
        .join(' ') ||
        result.message ||
        i18n.t('learningRequestFailed'),
    )
  return result
}

class SessionRequired extends Error {}

async function allLessons(course) {
  const items = []
  let page = 1
  while (true) {
    const result = await api(course + '/lessons?per_page=100&page=' + page)
    items.push(...result.data)
    if (page++ >= result.last_page) return items
  }
}

const groups = {
  kids: 'kidsMode',
  teen: 'intermediateMode',
  adult: 'advancedMode',
}
export default function Learning() {
  const { t, i18n: language } = useTranslation()
  const dispatch = useDispatch()
  const learningMode = useSelector((state) => state.ui.learningMode)
  const route = location.pathname.match(/^\/courses\/(\d+)\/(learn|lessons\/edit)\/?$/)
  const courseId = route?.[1]
  const editing = route?.[2] !== 'learn'
  const [group, setGroup] = useState(() => {
    const params = new URLSearchParams(location.search)
    const selected = params.get('mode') || learningMode
    return Object.hasOwn(groups, selected) ? selected : 'adult'
  })
  const course = 'courses/' + courseId
  const [signedOut, setSignedOut] = useState(false)
  const [state, setState] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [practiceOpen, setPracticeOpen] = useState(false)
  const [revision, refresh] = useState(0)
  const selected = new URLSearchParams(location.search).get('lesson')
  useEffect(() => {
    let ignore = false
    async function load() {
      const { data } = await api(course + '/learning')
      if (editing && !data.can_manage)
        throw Error(i18n.t('learningOwnerRequired'))
      const items = editing ? await allLessons(course) : data.lessons
      const id = selected ? Number(selected) : editing ? null : data.resume_id
      const current = items.find((item) => item.id === id)
      if (selected && !current)
        throw Error(i18n.t('learningLessonUnavailable'))
      const lesson =
        current && !current.locked ? (await api('lessons/' + id)).data : null
      if (!ignore) setState({ data, items, current, lesson })
    }
    load().catch((e) => {
      if (!ignore) {
        if (e instanceof SessionRequired) setSignedOut(true)
        else setError(e.message)
      }
    })
    return () => {
      ignore = true
    }
  }, [course, editing, selected, revision])

  useEffect(() => {
    if (!state) return
    dispatch(setLearningEditor({ lesson: state.lesson, nextOrder: (state.items.at(-1)?.order || 0) + 1 }))
    dispatch(setLearningPractice({ instrument: instrumentFor(state.lesson), octave: state.lesson?.piano_octave || 4 }))
  }, [dispatch, state])
  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
      refresh((n) => n + 1)
    } catch (e) {
      if (e instanceof SessionRequired) setSignedOut(true)
      else setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  const locale = language.resolvedLanguage?.startsWith('en') ? 'en' : 'ar'
  const direction = locale === 'ar' ? 'rtl' : 'ltr'
  if (signedOut) return <div className="learning" dir={direction} lang={locale}><p role="alert">{t('learningSignInRequired')}</p></div>
  const alert = error && <p role="alert">{error}</p>
  if (!state)
    return (
      <div className="learning" dir={direction} lang={locale}>
        {alert || t('learningLoadingLessons')}
      </div>
    )
  const { data, items, current, lesson } = state
  const notes = lesson?.group_notes?.[group] || lesson?.content
  const index = items.indexOf(current)
  const next = items[index + 1]
  const prev = items[index - 1]
  return (
    <div className="learning" dir={direction} lang={locale}>
      <header>
        <a href="/" className="brand">
          <b>▮▥▮</b> WATTAR {locale === 'ar' && <small lang="ar">وتّر</small>}
        </a>
        <span>{editing ? t('learningInstructorWorkspace') : t('learningMyLearning')}</span>
        {data.can_manage && (
          <a href={'/' + course + (editing ? '/learn' : '/lessons/edit')}>
            {editing ? t('learningViewCourse') : t('learningEditLessons')} ↗
          </a>
        )}
      </header>
      {!editing && (
        <div className="audiences" role="group" aria-label={t('learningGroup')}>
          {Object.entries(groups).map(([id, labelKey]) => (
            <button
              key={id}
              aria-pressed={group === id}
              onClick={() => {
                setGroup(id)
                const url = new URL(location.href)
                url.searchParams.set('mode', id)
                history.replaceState(null, '', url)
              }}
            >
              {t(labelKey)}
            </button>
          ))}
        </div>
      )}
      <div className="layout">
        <article>
          <small>
            {editing
              ? t('learningCourseEditor')
              : current
                ? t('learningLessonNumber', { number: String(index + 1).padStart(2, '0') })
                : t('learningMyCourse')}
            / {data.course.title}
          </small>
          <h1>
            {editing
              ? lesson
                ? t('learningEditLesson')
                : t('learningCreateLesson')
              : current?.title || t('learningNoLessons')}
          </h1>
          {alert}
          {editing ? (
            <Editor />
          ) : current?.locked ? (
            <section className="panel">
              <h2>{t('learningPremiumLesson')}</h2>
              <p>
                {t('learningFirstThreeFree')} {t('learningPaymentFromFourth')}
              </p>
            </section>
          ) : (
            lesson && (
              <>
                <p>{lesson.description}</p>
                {lesson.youtube_id && (
                  <section className="watch">
                    <iframe
                      title={'Video lesson: ' + lesson.title}
                      src={
                        'https://www.youtube-nocookie.com/embed/' +
                        lesson.youtube_id +
                        '?playsinline=1&rel=0'
                      }
                      allow="encrypted-media; picture-in-picture; fullscreen"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                    />
                    <a
                      target="_blank"
                      rel="noopener noreferrer"
                      href={
                        'https://www.youtube.com/watch?v=' + lesson.youtube_id
                      }
                    >
                      {t('learningWatchYoutube')} ↗
                    </a>
                  </section>
                )}
                {lesson.materials
                  .filter((m) => m.material_type === 'video')
                  .map((m) => (
                    <video
                      key={m.id}
                      aria-label={m.title}
                      controls
                      playsInline
                      preload="metadata"
                      src={'/api/v1/materials/' + m.id + '/file'}
                    />
                  ))}
                {notes && (
                  <section className="panel">
                    <h2>
                      {group === 'kids'
                        ? t('learningYourTurn')
                        : group === 'teen'
                          ? t('learningPracticeChallenge')
                          : t('learningLessonNotes')}
                    </h2>
                    <p aria-live="polite">{notes}</p>
                  </section>
                )}
                {instrumentFor(lesson) !== 'none' && <section className="panel practice"><div className="tools"><div><small>{t('learningOptionalPractice')}</small><h2>{t('learningTryInstrument', { instrument: t(`learningInstrument_${instrumentFor(lesson)}`) })}</h2></div><button type="button" aria-expanded={practiceOpen} onClick={() => setPracticeOpen((open) => !open)}>{t(practiceOpen ? 'learningCloseInstrument' : 'learningOpenInstrument', { instrument: t(`learningInstrument_${instrumentFor(lesson)}`) })}</button></div>{practiceOpen && (instrumentFor(lesson) === 'piano' ? <Piano /> : <PracticeKit />)}</section>}
                {renderResources(lesson, null, t)}
                <div className="tools">
                  {prev && <a href={'?lesson=' + prev.id}>← {t('previous')}</a>}
                  {data.role === 'student' && !current.completed && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        run(() =>
                          api(course + '/learning/progress', 'POST', {
                            lesson_id: lesson.id,
                            is_completed: true,
                          }),
                        )
                      }
                    >
                      {t('learningMarkComplete')} ✓
                    </button>
                  )}
                  {current.completed && <strong>✓ {t('learningCompleted')}</strong>}
                  {next && (
                    <a className="action" href={'?lesson=' + next.id}>
                      {next.locked ? t('learningPremiumLesson') : t('learningNextLesson')} →
                    </a>
                  )}
                </div>
              </>
            )
          )}
        </article>
        <aside className="panel">
          <small>{t('learningCourseContent')}</small>
          <h2>{data.course.title}</h2>
          {!editing && !data.has_access && data.role === 'student' && (
            <div className="coursePayment">
              <strong>{t('learningFirstThreeLessons')}</strong>
              <a className="action" href={'/courses/' + courseId}>{t('learningViewCourseAndCheckout')}</a>
              <small>{t('paymentRequiredNotice')}</small>
            </div>
          )}
          {editing ? (
            <a className="action" href={location.pathname}>
              + {t('learningNewLesson')}
            </a>
          ) : (
            data.role === 'student' && (
              <>
                <progress
                  aria-label={t('learningCourseProgress')}
                  max="100"
                  value={data.completion_percentage}
                />
                <p>
                  {t('learningLessonsCompleted', { completed: data.completed_lessons, total: data.total_lessons, percentage: data.completion_percentage })}
                </p>
                {data.resume_id && (
                  <a href={'?lesson=' + data.resume_id}>{t('learningResume')} →</a>
                )}
              </>
            )
          )}
          <nav aria-label={t('learningCourseLessons')}>
            {items.map((item, i) => (
              <a
                key={item.id}
                aria-current={item.id === current?.id ? 'step' : undefined}
                href={'?lesson=' + item.id}
              >
                <b>{item.completed ? '✓' : editing ? item.order : i + 1}</b>
                <div>
                  {item.title}
                  <small>
                    {editing
                      ? t(`status_${item.status}`, { defaultValue: item.status })
                      : item.locked
                        ? t('learningLockedPremium')
                        : item.preview
                          ? t('learningFreePreview')
                          : t(`learningContentType_${item.content_type}`, { defaultValue: item.content_type })}
                  </small>
                </div>
              </a>
            ))}
          </nav>
        </aside>
      </div>
    </div>
  )
}

function instrumentFor(lesson) {
  return (
    lesson?.practice_instrument ??
    (lesson?.practice_piano || lesson?.content_type === 'piano'
      ? 'piano'
      : 'none')
  )
}

function renderResources(lesson, remove, t) {
  const files = lesson.materials.filter(
    (m) => remove || m.material_type !== 'video',
  )
  return (
    files.length > 0 && (
      <section className="panel">
        <h2>{t('learningPracticeMaterial')}</h2>
        {files.map((m) => (
          <div className="tools" key={m.id}>
            <a href={'/api/v1/materials/' + m.id + '/file'} download>
              ↓ {m.title} · {t(`learningMaterialType_${m.material_type}`, { defaultValue: m.material_type })}
            </a>
            {remove && (
              <button type="button" onClick={() => remove(m.id)}>
                {t('learningRemove')}
              </button>
            )}
          </div>
        ))}
      </section>
    )
  )
}

function Editor() {
  const { t } = useTranslation()
  const { lesson, nextOrder: order } = useSelector((state) => state.ui.learningEditor)
  const route = location.pathname.match(/^\/courses\/(\d+)/)
  const course = 'courses/' + route?.[1]
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [type, setType] = useState(
    lesson?.content_type === 'piano'
      ? 'video'
      : lesson?.content_type || 'video',
  )
  const [practice, setPractice] = useState(instrumentFor(lesson))
  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }
  function save(e) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    fields.practice_instrument = practice
    fields.group_notes = {}
    for (const id of Object.keys(groups)) {
      fields.group_notes[id] = fields['notes_' + id].trim() || null
      delete fields['notes_' + id]
    }
    run(async () => {
      const { data } = await api(
        lesson ? 'lessons/' + lesson.id : course + '/lessons',
        lesson ? 'PATCH' : 'POST',
        fields,
      )
      location.assign('?lesson=' + data.id)
    })
  }
  function upload(e) {
    e.preventDefault()
    const form = e.currentTarget
    const fields = new FormData(form)
    const file = fields.get('file')
    const ext = file.name.split('.').pop().toLowerCase()
    fields.set(
      'material_type',
      {
        mp4: 'video',
        webm: 'video',
        mp3: 'audio',
        wav: 'audio',
        txt: 'document',
        pdf: 'pdf',
      }[ext] || 'image',
    )
    fields.set('title', file.name)
    run(async () => {
      await api('lessons/' + lesson.id + '/materials', 'POST', fields)
      form.reset()
    })
  }
  return (
    <>
      {error && <p role="alert">{error}</p>}
      <form className="panel" onSubmit={save}>
        <label>
          {t('learningTitle')}
          <input
            name="title"
            required
            maxLength={255}
            defaultValue={lesson?.title}
          />
        </label>
        <label>
          {t('learningYoutubeUrl')}
          <input
            type="url"
            name="youtube_url"
            placeholder="https://www.youtube.com/watch?v=…"
            defaultValue={
              lesson?.youtube_id
                ? 'https://www.youtube.com/watch?v=' + lesson.youtube_id
                : ''
            }
          />
        </label>
        <label>
          {t('learningOptionalPracticeLabel')}
          <select
            value={practice}
            onChange={(e) => setPractice(e.target.value)}
          >
            <option value="none">{t('learningNone')}</option>
            <option value="piano">{t('learningInstrument_piano')}</option>
            <option value="guitar">{t('learningInstrument_guitar')}</option>
            <option value="drums">{t('learningInstrument_drums')}</option>
          </select>
        </label>
        <label>
          {t('learningDescription')}
          <textarea name="description" defaultValue={lesson?.description} />
        </label>
        <div className="tools">
          <label>
            {t('learningOrder')}
            <input
              type="number"
              name="order"
              min="1"
              required
              defaultValue={lesson?.order || order}
            />
          </label>
          <label>
            {t('learningContentType')}
            <select
              name="content_type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="text">{t('learningContentType_text')}</option>
              <option value="video">{t('learningContentType_video')}</option>
            </select>
          </label>
          {practice === 'piano' && (
            <label>
              {t('learningStartingOctave')}
              <input
                name="piano_octave"
                type="number"
                required
                min="1"
                max="6"
                defaultValue={lesson?.piano_octave || 4}
              />
            </label>
          )}
          <label>
            {t('learningStatus')}
            <select name="status" defaultValue={lesson?.status || 'draft'}>
              <option value="draft">{t('status_draft')}</option>
              <option value="published">{t('status_published')}</option>
              <option value="archived">{t('status_archived')}</option>
            </select>
          </label>
        </div>
        <small>{t('learningLessonOrderNote')}</small>
        <label>
          {t('learningLessonNotesLabel')}
          <textarea rows={6} name="content" defaultValue={lesson?.content} />
        </label>
        <details>
          <summary>{t('learningCustomizeNotes')}</summary>
          <small>{t('learningBlankGroupNotes')}</small>
          {Object.entries(groups).map(([id, label]) => (
            <label key={id}>
              {t(groups[id] || label)}
              <textarea
                rows={4}
                name={'notes_' + id}
                maxLength={10000}
                defaultValue={lesson?.group_notes?.[id] || ''}
              />
            </label>
          ))}
        </details>
        <button disabled={busy}>{t('learningSaveLesson')}</button>
      </form>
      {!lesson ? (
        <p>{t('learningSaveDraftFirst')}</p>
      ) : (
        <>
          <form className="panel" onSubmit={upload}>
            <h2>{t('learningVideoMaterials')}</h2>
            <label>
              {t('learningMaterialTypes')}
              <input
                name="file"
                type="file"
                required
                accept=".mp4,.webm,.pdf,.jpg,.jpeg,.png,.mp3,.wav,.txt"
              />
            </label>
            <button disabled={busy}>{t('learningUploadFile')}</button>
          </form>
          {renderResources(lesson, (id) => {
              if (window.confirm(t('learningConfirmRemoveFile')))
                run(() => api('materials/' + id, 'DELETE'))
            }, t)}
        </>
      )}
    </>
  )
}
