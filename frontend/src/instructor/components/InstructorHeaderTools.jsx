import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n, { saveLocale } from '../../i18n'
import { apiData, apiRequest } from '../../api/client'

function notificationText(notification) {
  let data = notification.data
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { data = { message: data } }
  }
  return data?.message || data?.title || data?.body || 'You have a new notification.'
}

export default function InstructorHeaderTools({ languageOnly = false, controlsOnly = false }) {
  const { t } = useTranslation()
  const locale = i18n.resolvedLanguage || 'ar'
  const [panel, setPanel] = useState('')
  const [notifications, setNotifications] = useState([])
  const [conversations, setConversations] = useState([])
  const [selected, setSelected] = useState(null)
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/api/preferences/locale').then(async (preference) => {
      if (active && preference.authenticated && ['ar', 'en'].includes(preference.locale) && preference.locale !== i18n.resolvedLanguage) {
        saveLocale(preference.locale)
        await i18n.changeLanguage(preference.locale)
      }
    }).catch(() => {
      // Keep the local language choice when the preference endpoint is unavailable.
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (panel !== 'notifications' || notifications.length) return
    apiRequest('/api/v1/notifications').then((result) => setNotifications(apiData(result) || [])).catch((requestError) => setError(requestError.message))
  }, [panel, notifications.length])

  useEffect(() => {
    if (panel !== 'messages' || conversations.length) return
    apiRequest('/api/v1/conversations').then((result) => setConversations(apiData(result) || [])).catch((requestError) => setError(requestError.message))
  }, [panel, conversations.length])

  async function switchLanguage() {
    const next = locale === 'ar' ? 'en' : 'ar'
    setBusy(true)
    setError('')
    await i18n.changeLanguage(next)
    saveLocale(next)
    try {
      await apiRequest('/api/preferences/locale', { method: 'PUT', body: { locale: next } })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function markRead(item) {
    try {
      await apiRequest(`/api/v1/notifications/${item.id}/read`, { method: 'POST' })
      setNotifications((current) => current.map((entry) => entry.id === item.id ? { ...entry, read_at: new Date().toISOString() } : entry))
    } catch (requestError) { setError(requestError.message) }
  }

  async function markAllRead() {
    try {
      await apiRequest('/api/v1/notifications/read-all', { method: 'POST' })
      setNotifications((current) => current.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() })))
    } catch (requestError) { setError(requestError.message) }
  }

  async function openConversation(conversation) {
    setSelected(conversation)
    setError('')
    try {
      const result = await apiRequest(`/api/v1/conversations/${conversation.id}/messages`)
      setMessages((apiData(result) || []).slice().reverse())
    } catch (requestError) { setError(requestError.message) }
  }

  async function sendMessage(event) {
    event.preventDefault()
    if (!draft.trim() || !selected) return
    setBusy(true)
    setError('')
    try {
      const sent = apiData(await apiRequest(`/api/v1/conversations/${selected.id}/messages`, { method: 'POST', body: { message: draft.trim() } }))
      setMessages((current) => [...current, sent])
      setDraft('')
    } catch (requestError) { setError(requestError.message) } finally { setBusy(false) }
  }

  const unread = notifications.filter((item) => !item.read_at).length
  return <div className="instructor-tools">
    {!controlsOnly && <button className="instructor-tool language-tool" type="button" onClick={() => void switchLanguage()} disabled={busy} aria-label={t('switchLanguage')}>{locale === 'ar' ? t('english') : t('arabic')}</button>}
    {!languageOnly && <button className={`instructor-tool${panel === 'messages' ? ' selected' : ''}`} type="button" aria-label={t('messages')} onClick={() => { setPanel(panel === 'messages' ? '' : 'messages'); setSelected(null); setError('') }}>✉ <span>{t('messages')}</span></button>}
    {!languageOnly && <button className={`instructor-tool${panel === 'notifications' ? ' selected' : ''}`} type="button" aria-label={t('notifications')} onClick={() => { setPanel(panel === 'notifications' ? '' : 'notifications'); setError('') }}>♧ <span>{t('notifications')}</span>{unread > 0 && <i>{unread}</i>}</button>}
    {panel && <section className="instructor-popover" aria-label={panel === 'messages' ? t('messages') : t('notifications')}>
      <div className="instructor-popover-head"><strong>{selected ? selected.user?.name || t('student') : panel === 'messages' ? t('messages') : t('notifications')}</strong>{selected ? <button type="button" onClick={() => setSelected(null)}>←</button> : panel === 'notifications' && unread > 0 ? <button type="button" onClick={() => void markAllRead()}>{t('markAllRead')}</button> : null}<button type="button" aria-label={t('close')} onClick={() => setPanel('')}>×</button></div>
      {error && <p className="instructor-tool-error" role="alert">{error}</p>}
      {panel === 'notifications' && <div className="instructor-popover-list">{notifications.length === 0 ? <p className="instructor-tool-empty">{t('noNotifications')}</p> : notifications.map((item) => <article className={`instructor-notification${item.read_at ? '' : ' unread'}`} key={item.id}><p>{notificationText(item)}</p><small>{item.created_at ? new Date(item.created_at).toLocaleString(locale) : ''}</small>{!item.read_at && <button type="button" onClick={() => void markRead(item)}>{t('markRead')}</button>}</article>)}</div>}
      {panel === 'messages' && !selected && <div className="instructor-popover-list">{conversations.length === 0 ? <p className="instructor-tool-empty">{t('noMessages')}</p> : conversations.map((conversation) => <button className="instructor-conversation" key={conversation.id} type="button" onClick={() => void openConversation(conversation)}><strong>{conversation.user?.name || t('student')}</strong><span>{t('openConversation')} →</span></button>)}</div>}
      {panel === 'messages' && selected && <><div className="instructor-chat-messages">{messages.map((message) => <p className={String(message.sender_type).includes('Instructor') ? 'mine' : ''} key={message.id}>{message.message}</p>)}</div><form className="instructor-chat-form" onSubmit={sendMessage}><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={t('writeMessage')} aria-label={t('writeMessage')} /><button type="submit" disabled={busy || !draft.trim()}>{t('send')}</button></form></>}
    </section>}
  </div>
}
