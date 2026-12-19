import { useState, useEffect } from 'react'
import PracticeKit from './PracticeKit'
import Piano from './Piano'
import WattarLogo from '../components/WattarLogo'
import './learning.css'

async function api(path, method = 'GET', body) {
  const token = document.cookie
    .split('; ')
    .find((s) => s.startsWith('XSRF-TOKEN='))
    ?.slice(11)
  const headers = {
    Accept: 'application/json',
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
  if (!response.ok) {
    const details = Object.values(result.errors || {}).flat().find((message) => /[\u0600-\u06FF]/.test(message))
    const message = /[\u0600-\u06FF]/.test(result.message || '') ? result.message : details
    throw Error(message || 'تعذّر إكمال الطلب. حاول مرة أخرى.')
  }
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
  kids: 'أطفال · 5–12',
  teen: 'يافعون · 13–18',
  adult: 'بالغون · 19+',
}
function initialGroup() {
  const params = new URLSearchParams(location.search)
  let mode = params.get('mode')
  if (!mode) {
    try {
      mode = localStorage.getItem('wattar.mode')
    } catch {
      return 'adult'
    }
  }
  return Object.hasOwn(groups, mode) ? mode : 'adult'
}

export default function Learning({ courseId, editing }) {
  const [group, setGroup] = useState(initialGroup)
  useEffect(() => {
    if (editing) return
    try {
      localStorage.setItem(
        'wattar.mode',
        group === 'adult' ? 'advanced' : group,
      )
    } catch {
      return
    }
  }, [group, editing])
  const course = 'courses/' + courseId
  const [signedOut, setSignedOut] = useState(false)
  const [state, setState] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [revision, refresh] = useState(0)
  const selected = new URLSearchParams(location.search).get('lesson')
  useEffect(() => {
    let ignore = false
    async function load() {
      const { data } = await api(course + '/learning')
      if (editing && !data.can_manage)
        throw Error('يمكن لمدرّس الدورة أو الإدارة فقط إدارة هذه الدروس.')
      const items = editing ? await allLessons(course) : data.lessons
      const id = selected ? Number(selected) : editing ? null : data.resume_id
      const current = items.find((item) => item.id === id)
      if (selected && !current)
        throw Error('هذا الدرس غير متاح ضمن هذه الدورة.')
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
  if (signedOut) return <div className="learning" dir="rtl"><p role="alert">سجّل الدخول للوصول إلى هذه الدورة.</p></div>
  const alert = error && <p role="alert">{error}</p>
  if (!state)
    return (
      <div className="learning" dir="rtl">
        {alert || 'جارٍ تحميل الدروس…'}
      </div>
    )
  const { data, items, current, lesson } = state
  const notes = lesson?.group_notes?.[group] || lesson?.content
  const index = items.indexOf(current)
  const next = items[index + 1]
  const prev = items[index - 1]
  return (
    <div className="learning" dir="rtl">
      <header>
        <WattarLogo className="brand" />
        <span>{editing ? 'مساحة المدرّس' : 'تعلّمي'}</span>
        {data.can_manage && (
          <a href={'/' + course + (editing ? '/learn' : '/lessons/edit')}>
            {editing ? 'عرض الدورة' : 'إدارة الدروس'} ↗
          </a>
        )}
      </header>
      {!editing && (
        <div className="audiences" role="group" aria-label="الفئة العمرية للتعلّم">
          {Object.entries(groups).map(([id, label]) => (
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
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="layout">
        <article>
          <small>
            {editing
              ? 'محرر الدورة'
              : current
                ? 'الدرس ' + String(index + 1).padStart(2, '0')
                : 'تعلّمي'}
            / {data.course.title}
          </small>
          <h1>
            {editing
              ? lesson
                ? 'تعديل الدرس'
                : 'إنشاء درس'
              : current?.title || 'لا توجد دروس منشورة بعد'}
          </h1>
          {alert}
          {editing ? (
            <Editor
              lesson={lesson}
              course={course}
              order={(items.at(-1)?.order || 0) + 1}
              busy={busy}
              run={run}
            />
          ) : current?.locked ? (
            <section className="panel">
              <h2>درس مدفوع</h2>
              <p>
                الدروس الثلاثة الأولى مجانية، ويلزم الاشتراك للوصول إلى الدرس الرابع وما بعده.
              </p>
            </section>
          ) : (
            lesson && (
              <>
                <p>{lesson.description}</p>
                {lesson.youtube_id && (
                  <section className="watch">
                    <iframe
                      title={'درس فيديو: ' + lesson.title}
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
                      المشاهدة على يوتيوب ↗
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
                        ? 'حان دورك!'
                        : group === 'teen'
                          ? 'تحدّي التدريب'
                          : 'ملاحظات الدرس'}
                    </h2>
                    <p aria-live="polite">{notes}</p>
                  </section>
                )}
                {instrumentFor(lesson) !== 'none' && (
                  <Practice
                    instrument={instrumentFor(lesson)}
                    key={lesson.id}
                    octave={lesson.piano_octave}
                  />
                )}
                <Resources lesson={lesson} />
                <div className="tools">
                  {prev && <a href={'?lesson=' + prev.id}>→ الدرس السابق</a>}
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
                      إكمال الدرس ✓
                    </button>
                  )}
                  {current.completed && <strong>✓ مكتمل</strong>}
                  {next && (
                    <a className="action" href={'?lesson=' + next.id}>
                      {next.locked ? 'مدفوع' : 'الدرس التالي'} ←
                    </a>
                  )}
                </div>
              </>
            )
          )}
        </article>
        <aside className="panel">
          <small>محتوى الدورة</small>
          <h2>{data.course.title}</h2>
          {!editing && !data.has_access && data.role === 'student' && (
            <div className="coursePayment">
              <strong>الدروس الثلاثة الأولى مجانية</strong>
              <p>تتطلب الدروس بعد المعاينة المجانية اشتراكاً. الدفع الإلكتروني غير متاح حالياً.</p>
            </div>
          )}
          {editing ? (
              <a className="action" href={location.pathname}>
              ＋ درس جديد
            </a>
          ) : (
            data.role === 'student' && (
              <>
                <progress
                  aria-label="التقدّم في الدورة"
                  max="100"
                  value={data.completion_percentage}
                />
                <p>
                  {data.completed_lessons} من أصل {data.total_lessons} دروس مكتملة ·{' '}
                  {data.completion_percentage}%
                </p>
                {data.resume_id && (
                  <a href={'?lesson=' + data.resume_id}>متابعة التعلّم ←</a>
                )}
              </>
            )
          )}
          <nav aria-label="دروس الدورة">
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
                      ? ({ draft: 'مسودة', published: 'منشور', archived: 'مؤرشف' }[item.status] || item.status)
                      : item.locked
                        ? 'مقفل · مدفوع'
                        : item.preview
                          ? 'معاينة مجانية'
                          : item.content_type === 'video' ? 'فيديو' : 'نص'}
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

function Practice({ octave, instrument }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="panel practice">
      <div className="tools">
        <div>
          <small>تدريب اختياري</small>
          <h2>جرّب التدريب على {instrument === 'piano' ? 'البيانو' : instrument === 'guitar' ? 'الغيتار' : 'الطبل'}</h2>
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? 'إغلاق' : 'فتح'}
        </button>
      </div>
      {open &&
        (instrument === 'piano' ? (
          <Piano initialOctave={octave} />
        ) : (
          <PracticeKit instrument={instrument} />
        ))}
    </section>
  )
}

function Resources({ lesson, remove }) {
  const files = lesson.materials.filter(
    (m) => remove || m.material_type !== 'video',
  )
  return (
    files.length > 0 && (
      <section className="panel">
        <h2>مواد التدريب</h2>
        {files.map((m) => (
          <div className="tools" key={m.id}>
            <a href={'/api/v1/materials/' + m.id + '/file'} download>
              ↓ {m.title} · {({ video: 'فيديو', audio: 'صوت', pdf: 'ملف PDF', document: 'مستند', image: 'صورة' }[m.material_type] || 'ملف')}
            </a>
            {remove && (
              <button type="button" onClick={() => remove(m.id)}>
                حذف
              </button>
            )}
          </div>
        ))}
      </section>
    )
  )
}

function Editor({ lesson, course, order, busy, run }) {
  const [type, setType] = useState(
    lesson?.content_type === 'piano'
      ? 'video'
      : lesson?.content_type || 'video',
  )
  const [practice, setPractice] = useState(instrumentFor(lesson))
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
      <form className="panel" onSubmit={save}>
        <label>
          عنوان الدرس
          <input
            name="title"
            required
            maxLength={255}
            defaultValue={lesson?.title}
          />
        </label>
        <label>
          رابط فيديو يوتيوب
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
          آلة التدريب (اختياري)
          <select
            value={practice}
            onChange={(e) => setPractice(e.target.value)}
          >
            <option value="none">بدون</option>
            <option value="piano">بيانو</option>
            <option value="guitar">غيتار</option>
            <option value="drums">طبول</option>
          </select>
        </label>
        <label>
          وصف الدرس
          <textarea name="description" defaultValue={lesson?.description} />
        </label>
        <div className="tools">
          <label>
            الترتيب
            <input
              type="number"
              name="order"
              min="1"
              required
              defaultValue={lesson?.order || order}
            />
          </label>
          <label>
            نوع المحتوى
            <select
              name="content_type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="text">نص</option>
              <option value="video">فيديو</option>
            </select>
          </label>
          {practice === 'piano' && (
            <label>
              طبقة البداية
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
            الحالة
            <select name="status" defaultValue={lesson?.status || 'draft'}>
              <option value="draft">مسودة</option>
              <option value="published">منشور</option>
              <option value="archived">مؤرشف</option>
            </select>
          </label>
        </div>
        <small>
          عند استخدام ترتيب درس موجود، سيتبادل الدرسان موضعيهما. الدروس الثلاثة المنشورة الأولى مجانية.
        </small>
        <label>
          محتوى الدرس
          <textarea rows={6} name="content" defaultValue={lesson?.content} />
        </label>
        <details>
          <summary>تخصيص الملاحظات حسب الفئة العمرية</summary>
          <small>تستخدم الفئات التي تتركها فارغة محتوى الدرس الأساسي.</small>
          {Object.entries(groups).map(([id, label]) => (
            <label key={id}>
              {label}
              <textarea
                rows={4}
                name={'notes_' + id}
                maxLength={10000}
                defaultValue={lesson?.group_notes?.[id] || ''}
              />
            </label>
          ))}
        </details>
        <button disabled={busy}>حفظ الدرس</button>
      </form>
      {!lesson ? (
        <p>احفظ الدرس كمسودة أولاً لإضافة الفيديو ومواد التدريب.</p>
      ) : (
        <>
          <form className="panel" onSubmit={upload}>
            <h2>الفيديو والمواد التعليمية</h2>
            <label>
              الصيغ المدعومة: MP4 وWebM وPDF وJPG وPNG وMP3 وWAV وTXT · حتى 50 ميغابايت
              <input
                name="file"
                type="file"
                required
                accept=".mp4,.webm,.pdf,.jpg,.jpeg,.png,.mp3,.wav,.txt"
              />
            </label>
            <button disabled={busy}>رفع الملف</button>
          </form>
          <Resources
            lesson={lesson}
            remove={(id) => {
              if (window.confirm('هل تريد حذف هذا الملف؟'))
                run(() => api('materials/' + id, 'DELETE'))
            }}
          />
        </>
      )}
    </>
  )
}
