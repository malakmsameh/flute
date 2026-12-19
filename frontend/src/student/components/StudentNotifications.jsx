import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'

export default function StudentNotifications() {
  const { t } = useTranslation()
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      const result = await apiRequest('/api/v1/notifications?per_page=10')
      setItems(apiData(result) || [])
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }, [])

  useEffect(() => {
    const initialLoad = window.setTimeout(() => { void load() }, 0)
    const timer = window.setInterval(load, 30000)
    return () => {
      window.clearTimeout(initialLoad)
      window.clearInterval(timer)
    }
  }, [load])

  async function markRead(item) {
    try {
      const result = await apiRequest(`/api/v1/notifications/${item.id}/read`, { method: 'POST' })
      setItems((current) => current.map((entry) => entry.id === item.id ? apiData(result) : entry))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const unread = items.filter((item) => !item.read_at).length
  const locale = 'ar'

  return <div className="student-notifications">
    <button type="button" className="student-notification-toggle" aria-expanded={open} onClick={() => { setOpen((value) => !value); if (!open) void load() }}>
      <span aria-hidden="true">♧</span><span>{t('notifications')}</span>{unread > 0 && <b>{unread}</b>}
    </button>
    {open && <section className="student-notification-panel" aria-label={t('notifications')}>
      <header><strong>{t('notifications')}</strong><button type="button" onClick={() => setOpen(false)} aria-label={t('close')}>×</button></header>
      {error && <p role="alert">{error}</p>}
      {items.length === 0 ? <p className="student-notification-empty">{t('noNotifications')}</p> : items.map((item) => {
        let data = item.data || {}
        if (typeof data === 'string') {
          try { data = JSON.parse(data) } catch { data = {} }
        }
        const title = data.title?.[locale] || data.title || t('notifications')
        const body = data.body?.[locale] || data.body || ''
        const href = data.url || '/student/home'
        return <article className={`student-notification-item${item.read_at ? '' : ' unread'}`} key={item.id}>
          <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel={href.startsWith('http') ? 'noreferrer' : undefined} onClick={() => { if (!item.read_at) void markRead(item) }}>
            <strong>{title}</strong><span>{body}</span>{data.scheduled_at && <time>{new Date(data.scheduled_at).toLocaleString(locale)}</time>}
          </a>
          {!item.read_at && <button type="button" onClick={() => void markRead(item)}>{t('markRead')}</button>}
        </article>
      })}
    </section>}
  </div>
}
