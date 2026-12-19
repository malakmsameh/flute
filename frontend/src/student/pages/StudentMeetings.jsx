import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../../api/client'

export default function StudentMeetings() {
  const { t, i18n } = useTranslation()
  const [meetings, setMeetings] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    apiRequest('/api/v1/student/meetings', { signal: controller.signal })
      .then((result) => setMeetings(result.data || []))
      .catch((err) => { if (!controller.signal.aborted) setError(err.message) })
    return () => controller.abort()
  }, [])
  return <section className="my-courses-page">
    <header className="my-courses-heading"><p className="eyebrow">{t('studentWorkspace')}</p><h1>{t('student.meetings')}</h1><p>{t('student.meetingsDescription')}</p></header>
    {error && <p role="alert">{error}</p>}
    {!error && !meetings && <p role="status">{t('student.loading')}</p>}
    {meetings?.length === 0 && <p>{t('student.noMeetings')}</p>}
    {!!meetings?.length && <div className="my-course-grid">{meetings.map((meeting) => <article className="my-course-card" key={meeting.id}><div className="my-course-body"><span className="my-course-status">{new Date(meeting.scheduled_at).toLocaleString(i18n.resolvedLanguage)}</span><h2>{meeting.title}</h2><p>{t('instructor')}: {meeting.instructor?.name || '—'}</p><p>{meeting.duration_minutes} {t('minutes')}</p><a className="primary-link" href={meeting.meeting_url} target="_blank" rel="noreferrer">{t('student.joinMeeting')}</a></div></article>)}</div>}
  </section>
}
