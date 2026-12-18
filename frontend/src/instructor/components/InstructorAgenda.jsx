import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import Pagination from '../../components/Pagination'

function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function localDateTimeValue() {
  const date = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
  return date.toISOString().slice(0, 16)
}

export default function InstructorAgenda() {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage === 'ar' ? 'ar-JO' : 'en-US'
  const [month, setMonth] = useState(() => {
    const current = new Date()
    return new Date(current.getFullYear(), current.getMonth(), 1)
  })
  const [selectedDate, setSelectedDate] = useState(() => localDateKey(new Date()))
  const [meetings, setMeetings] = useState([])
  const [meetingPage, setMeetingPage] = useState(1)
  const [meetingPagination, setMeetingPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [students, setStudents] = useState([])
  const [studentPage, setStudentPage] = useState(1)
  const [studentPagination, setStudentPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [formOpen, setFormOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [studentsLoading, setStudentsLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ student_id: '', title: '', scheduled_at: '', duration_minutes: 30 })
  const monthKey = useMemo(() => `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`, [month])
  const monthTitle = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(month)

  const loadMeetings = useCallback(async () => {
    setLoading(true)
    try {
      const result = await apiRequest(`/api/v1/meetings?per_page=10&page=${meetingPage}&month=${monthKey}`)
      setMeetings(apiData(result) || [])
      setMeetingPagination({ current_page: result.current_page || 1, last_page: result.last_page || 1, total: result.total || 0 })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [meetingPage, monthKey])

  const loadStudents = useCallback(async () => {
    setStudentsLoading(true)
    try {
      const result = await apiRequest(`/api/v1/meetings/students?per_page=10&page=${studentPage}`)
      setStudents(apiData(result) || [])
      setStudentPagination({ current_page: result.current_page || 1, last_page: result.last_page || 1, total: result.total || 0 })
      if (!form.student_id && result.data?.[0]) setForm((current) => ({ ...current, student_id: String(result.data[0].id) }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setStudentsLoading(false)
    }
  }, [form.student_id, studentPage])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadMeetings() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadMeetings])
  useEffect(() => {
    if (!formOpen) return undefined
    const timer = window.setTimeout(() => { void loadStudents() }, 0)
    return () => window.clearTimeout(timer)
  }, [formOpen, loadStudents])

  const firstWeekday = (month.getDay() + 6) % 7
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const days = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  while (days.length % 7) days.push(null)
  const weekdays = Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 0, 1 + index)))
  const dayMeetings = meetings.filter((meeting) => localDateKey(new Date(meeting.scheduled_at)) === selectedDate)
  const dayTitle = new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${selectedDate}T12:00:00`))

  function changeMonth(offset) {
    const next = new Date(month.getFullYear(), month.getMonth() + offset, 1)
    setMonth(next)
    setSelectedDate(localDateKey(next))
    setMeetingPage(1)
  }

  async function createMeeting(event) {
    event.preventDefault()
    if (!form.student_id || !form.scheduled_at) return
    setSaving(true)
    setError('')
    try {
      const created = apiData(await apiRequest('/api/v1/meetings', { method: 'POST', body: {
        student_id: Number(form.student_id),
        title: form.title.trim() || t('onlineLesson'),
        scheduled_at: new Date(form.scheduled_at).toISOString(),
        duration_minutes: Number(form.duration_minutes),
      } }))
      setFormOpen(false)
      setForm((current) => ({ ...current, title: '', scheduled_at: '' }))
      setMeetingPage(1)
      setSelectedDate(localDateKey(new Date(form.scheduled_at)))
      const scheduled = new Date(form.scheduled_at)
      setMonth(new Date(scheduled.getFullYear(), scheduled.getMonth(), 1))
      setMeetings((current) => [created, ...current].sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at)).slice(0, 10))
      setMeetingPagination((current) => ({ ...current, total: current.total + 1, last_page: Math.max(1, Math.ceil((current.total + 1) / 10)) }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function cancelMeeting(meeting) {
    if (!window.confirm(t('confirmCancelMeeting'))) return
    setError('')
    try {
      await apiRequest(`/api/v1/meetings/${meeting.id}/cancel`, { method: 'POST' })
      await loadMeetings()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return <div className="instructor-agenda-page">
    <div className="agenda-page-heading"><div><p className="eyebrow">{t('agenda')} / {t('instructorWorkspace')}</p><h1>{t('agendaTitle')}</h1><p>{t('agendaSubtitle')}</p></div><button className="button button-primary" type="button" onClick={() => { setError(''); setFormOpen((open) => !open) }}>{formOpen ? t('close') : `+ ${t('createOnlineMeeting')}`}</button></div>
    {error && <p className="error-panel" role="alert">{error}</p>}
    {formOpen && <form className="workspace-card meeting-form" onSubmit={createMeeting}>
      <h2>{t('scheduleMeeting')}</h2>
      <label className="field"><span>{t('student')}</span><select required value={form.student_id} onChange={(event) => setForm((current) => ({ ...current, student_id: event.target.value }))}><option value="">{t('selectStudent')}</option>{students.map((student) => <option key={student.id} value={student.id}>{student.name} · {student.email}</option>)}</select></label>
      {studentsLoading && <small>{t('loadingStudents')}</small>}
      {!studentsLoading && studentPagination.total === 0 && <p>{t('noMeetingStudents')}</p>}
      <Pagination currentPage={studentPagination.current_page} lastPage={studentPagination.last_page} total={studentPagination.total} onPageChange={setStudentPage} />
      <label className="field"><span>{t('meetingTitle')}</span><input maxLength="180" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder={t('onlineLesson')} /></label>
      <label className="field"><span>{t('meetingDateTime')}</span><input required type="datetime-local" min={localDateTimeValue()} value={form.scheduled_at} onChange={(event) => setForm((current) => ({ ...current, scheduled_at: event.target.value }))} /></label>
      <label className="field"><span>{t('durationMinutes')}</span><select value={form.duration_minutes} onChange={(event) => setForm((current) => ({ ...current, duration_minutes: event.target.value }) )}><option value="15">15 {t('minutes')}</option><option value="30">30 {t('minutes')}</option><option value="45">45 {t('minutes')}</option><option value="60">60 {t('minutes')}</option></select></label>
      <p className="meeting-note">{t('meetingOverlapNote')}</p>
      <button className="button button-primary" type="submit" disabled={saving || studentsLoading || studentPagination.total === 0}>{saving ? t('saving') : t('scheduleMeeting')}</button>
    </form>}
    <div className="workspace-agenda-layout">
      <section className="workspace-card agenda-calendar-card">
        <div className="agenda-month-header"><h2>{monthTitle}</h2><div><button className="agenda-month-button" type="button" onClick={() => changeMonth(-1)} aria-label={t('previousMonth')}>‹</button><button className="agenda-month-button" type="button" onClick={() => changeMonth(1)} aria-label={t('nextMonth')}>›</button></div></div>
        <div className="agenda-calendar-grid">{weekdays.map((day, index) => <span className="agenda-weekday" key={`${day}-${index}`}>{day}</span>)}{days.map((day, index) => {
          if (!day) return <span className="agenda-calendar-blank" key={`blank-${index}`} />
          const date = localDateKey(new Date(month.getFullYear(), month.getMonth(), day))
          const count = meetings.filter((meeting) => localDateKey(new Date(meeting.scheduled_at)) === date).length
          return <button className={`agenda-day${selectedDate === date ? ' selected' : ''}${count ? ' has-lessons' : ''}`} key={date} type="button" onClick={() => setSelectedDate(date)} aria-pressed={selectedDate === date} aria-label={`${day}${count ? `, ${count} ${t('meetings')}` : ''}`}><span>{day}</span>{count > 0 && <i aria-hidden="true">{count}</i>}</button>
        })}</div>
      </section>
      <section className="workspace-card agenda-day-card"><small>{t('selectedDay')}</small><h2>{dayTitle}</h2>{dayMeetings.length === 0 ? <div className="agenda-empty-day"><span aria-hidden="true">▦</span><p>{t('noMeetingsForDay')}</p></div> : <div className="agenda-day-lessons">{dayMeetings.map((meeting) => <article key={meeting.id}><time>{new Date(meeting.scheduled_at).toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit' })}</time><div><strong>{meeting.title}</strong><small>{meeting.student?.name} · {meeting.duration_minutes} {t('minutes')}</small></div></article>)}</div>}</section>
      <section className="workspace-card agenda-planner-card"><div className="section-heading"><div><small>{t('scheduledOnlineMeetings')}</small><h2>{t('meetings')}</h2></div><span>{meetingPagination.total} {t('meetings')}</span></div>{loading ? <p role="status">{t('loadingMeetings')}</p> : meetings.length === 0 ? <p>{t('noMeetingsThisMonth')}</p> : <div className="meeting-list">{meetings.map((meeting) => <article className="meeting-item" key={meeting.id}><div><strong>{meeting.title}</strong><span>{meeting.student?.name} · {meeting.student?.email}</span><time>{new Date(meeting.scheduled_at).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })} · {meeting.duration_minutes} {t('minutes')}</time></div><div className="meeting-item-actions"><a className="button button-primary" href={meeting.meeting_url} target="_blank" rel="noreferrer">{t('joinMeeting')} ↗</a><button className="button button-outline" type="button" onClick={() => void cancelMeeting(meeting)}>{t('cancelMeeting')}</button></div></article>)}</div>}<Pagination currentPage={meetingPagination.current_page} lastPage={meetingPagination.last_page} total={meetingPagination.total} onPageChange={setMeetingPage} /></section>
    </div>
  </div>
}
