import { useCallback, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import { updateLocale } from '../../ui/uiSlice'
import { setActiveConversation } from '../../ui/uiSlice'
import { renderPagination } from '../../components/Pagination'
import ChatWindow from '../../chat/ChatWindow'

function notificationText(notification) {
  let data = notification.data
  if (typeof data === 'string') {
    try { data = JSON.parse(data) } catch { data = { message: data } }
  }
  return data?.message || data?.title || data?.body || 'You have a new notification.'
}

export default function InstructorHeaderTools() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const locale = useSelector((state) => state.ui.locale)
  const languageOnly = window.location.pathname.startsWith('/admin')
  const [panel, setPanel] = useState('')
  const [notifications, setNotifications] = useState([])
  const [notificationPage, setNotificationPage] = useState(1)
  const [notificationPages, setNotificationPages] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [conversations, setConversations] = useState([])
  const [conversationPage, setConversationPage] = useState(1)
  const [conversationPages, setConversationPages] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [selected, setSelected] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const loadNotifications = useCallback(async () => {
    try {
      const result = await apiRequest(`/api/v1/notifications?per_page=10&page=${notificationPage}`)
      setNotifications(apiData(result) || [])
      setNotificationPages({ current_page: result.current_page || 1, last_page: result.last_page || 1, total: result.total || 0 })
    } catch (requestError) { setError(requestError.message) }
  }, [notificationPage])

  useEffect(() => {
    if (panel !== 'notifications') return undefined
    const timer = window.setTimeout(() => { void loadNotifications() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadNotifications, panel])

  const loadConversations = useCallback(async () => {
    try {
      const result = await apiRequest(`/api/v1/conversations?per_page=10&page=${conversationPage}`)
      setConversations(apiData(result) || [])
      setConversationPages({ current_page: result.current_page || 1, last_page: result.last_page || 1, total: result.total || 0 })
    } catch (requestError) { setError(requestError.message) }
  }, [conversationPage])

  useEffect(() => {
    if (panel !== 'messages' || selected) return undefined
    const timer = window.setTimeout(() => { void loadConversations() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadConversations, panel, selected])

  async function switchLanguage() {
    const next = locale === 'ar' ? 'en' : 'ar'
    setBusy(true)
    setError('')
    try {
      const result = await dispatch(updateLocale(next))
      if (updateLocale.rejected.match(result)) setError(result.payload || t('syncError'))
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
    dispatch(setActiveConversation(conversation))
    setError('')
  }

  const unread = notifications.filter((item) => !item.read_at).length
  return <div className="instructor-tools">
    <button className="instructor-tool language-tool" type="button" onClick={() => void switchLanguage()} disabled={busy} aria-label={t('switchLanguage')}>{locale === 'ar' ? t('english') : t('arabic')}</button>
    {!languageOnly && <button className={`instructor-tool${panel === 'messages' ? ' selected' : ''}`} type="button" aria-label={t('messages')} onClick={() => { setPanel(panel === 'messages' ? '' : 'messages'); setSelected(null); setError('') }}>✉ <span>{t('messages')}</span></button>}
    {!languageOnly && <button className={`instructor-tool${panel === 'notifications' ? ' selected' : ''}`} type="button" aria-label={t('notifications')} onClick={() => { setPanel(panel === 'notifications' ? '' : 'notifications'); setError('') }}>♧ <span>{t('notifications')}</span>{unread > 0 && <i>{unread}</i>}</button>}
    {panel && <section className="instructor-popover" aria-label={panel === 'messages' ? t('messages') : t('notifications')}>
      <div className="instructor-popover-head"><strong>{selected ? selected.user?.name || t('student') : panel === 'messages' ? t('messages') : t('notifications')}</strong>{selected ? <button type="button" onClick={() => setSelected(null)}>←</button> : panel === 'notifications' && unread > 0 ? <button type="button" onClick={() => void markAllRead()}>{t('markAllRead')}</button> : null}<button type="button" aria-label={t('close')} onClick={() => setPanel('')}>×</button></div>
      {error && <p className="instructor-tool-error" role="alert">{error}</p>}
      {panel === 'notifications' && <><div className="instructor-popover-list">{notifications.length === 0 ? <p className="instructor-tool-empty">{t('noNotifications')}</p> : notifications.map((item) => <article className={`instructor-notification${item.read_at ? '' : ' unread'}`} key={item.id}><p>{notificationText(item)}</p><small>{item.created_at ? new Date(item.created_at).toLocaleString(locale) : ''}</small>{!item.read_at && <button type="button" onClick={() => void markRead(item)}>{t('markRead')}</button>}</article>)}</div>{renderPagination(notificationPages.current_page, notificationPages.last_page, notificationPages.total, setNotificationPage, t)}</>}
      {panel === 'messages' && !selected && <><div className="instructor-popover-list">{conversations.length === 0 ? <p className="instructor-tool-empty">{t('noMessages')}</p> : conversations.map((conversation) => <button className="instructor-conversation" key={conversation.id} type="button" onClick={() => void openConversation(conversation)}><strong>{conversation.user?.name || t('student')}</strong><span>{conversation.course?.title || t('course')} · {t('openConversation')} →</span></button>)}</div>{renderPagination(conversationPages.current_page, conversationPages.last_page, conversationPages.total, setConversationPage, t)}</>}
      {panel === 'messages' && selected && <ChatWindow />}
    </section>}
  </div>
}
