import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../../api/client'
import '../student.css'

export default function StudentRewardsPage({ studentId }) {
  const { t, i18n } = useTranslation()
  const [badges, setBadges] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    async function loadBadges() {
      try {
        const response = await apiRequest(`/api/v1/students/${studentId}/badges`, { signal: controller.signal })
        setBadges(response.data || [])
      } catch (requestError) {
        if (!controller.signal.aborted) setError(requestError.message)
      }
    }
    void loadBadges()
    return () => controller.abort()
  }, [studentId])

  return <section className="student-rewards-page">
    <header className="student-heading-row">
      <div><p className="student-kicker">{t('rewards.kicker')}</p><h1>{t('rewards.title')}</h1><p className="student-muted">{t('rewards.description')}</p></div>
      <a className="student-button primary" href="/student/home">{t('rewards.backToLearning')}</a>
    </header>
    {error && <p className="student-error" role="alert">{error}</p>}
    {!badges && !error && <p role="status">{t('student.loading')}</p>}
    {badges?.length === 0 && <article className="student-card student-rewards-empty"><span aria-hidden="true">◇</span><h2>{t('rewards.emptyTitle')}</h2><p>{t('rewards.emptyDescription')}</p><a href="/student/quizzes">{t('rewards.tryQuiz')} →</a></article>}
    {badges?.length > 0 && <div className="student-rewards-grid">{badges.map((badge) => <article className="student-card student-reward-card" key={badge.id}>
      <span className="student-reward-icon" aria-hidden="true">◇</span>
      <div><p className="student-kicker">{t('rewards.earned')}</p><h2>{badge.name}</h2><p>{badge.description || badge.criteria}</p>
        {badge.pivot?.earned_at && <time dateTime={badge.pivot.earned_at}>{new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'long' }).format(new Date(badge.pivot.earned_at))}</time>}
      </div>
    </article>)}</div>}
  </section>
}
