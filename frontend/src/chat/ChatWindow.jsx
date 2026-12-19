import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { apiData, apiRequest } from '../api/client'
import { createChatEcho } from './realtime'

function appendOnce(messages, message) {
  return messages.some((item) => item.id === message.id) ? messages : [...messages, message]
}

export default function ChatWindow() {
  const { t } = useTranslation()
  const conversation = useSelector((state) => state.ui.activeConversation)
  const isInstructor = useSelector((state) => state.auth.accountType === 'instructor')
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    let active = true
    let incoming = []
    let echo

    async function connect() {
      try {
        echo = createChatEcho()
        const connection = echo.connector.pusher.connection
        const updateConnection = (state) => active && setConnected(state.current === 'connected')
        connection.bind('state_change', updateConnection)
        const channel = echo.private(`conversations.${conversation.id}`)
        channel.listen('.message.sent', (message) => {
          incoming = appendOnce(incoming, message)
          if (active) setMessages((current) => appendOnce(current, message))
        })
      } catch (requestError) {
        if (active) setError(requestError.message)
      }

      try {
        const result = await apiRequest(`/api/v1/conversations/${conversation.id}/messages?per_page=50`)
        if (active) setMessages(incoming.reduce(appendOnce, (apiData(result) || []).slice().reverse()))
      } catch (requestError) {
        if (active) setError(requestError.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    void connect()
    return () => {
      active = false
      echo?.leave(`conversations.${conversation.id}`)
      echo?.disconnect()
    }
  }, [conversation?.id])

  async function sendMessage(event) {
    event.preventDefault()
    const message = draft.trim()
    if (!message || sending) return
    setSending(true)
    setError('')
    try {
      const saved = apiData(await apiRequest(`/api/v1/conversations/${conversation.id}/messages`, {
        method: 'POST', body: { message },
      }))
      setMessages((current) => appendOnce(current, saved))
      setDraft('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSending(false)
    }
  }

  if (!conversation) return null
  return (
    <section className="chat-window" aria-label={t('messages')}>
      <div className="chat-window-heading">
        <strong>{conversation.course?.title || t('course')}</strong>
        <span className={connected ? 'chat-connected' : 'chat-disconnected'}>
          {connected ? t('chatLive') : t('chatReconnecting')}
        </span>
      </div>
      {error && <p className="chat-error" role="alert">{error}</p>}
      <div className="chat-message-list" aria-live="polite">
        {loading ? <p role="status">{t('chatLoading')}</p> : messages.length === 0
          ? <p className="chat-empty">{t('chatEmpty')}</p>
          : messages.map((message) => (
            <p className={`chat-message${(isInstructor ? String(message.sender_type).includes('Instructor') : !String(message.sender_type).includes('Instructor')) ? ' mine' : ''}`} key={message.id}>
              {message.message}
            </p>
          ))}
      </div>
      <form className="chat-compose" onSubmit={sendMessage}>
        <input value={draft} onChange={(event) => setDraft(event.target.value)}
          placeholder={t('writeMessage')} aria-label={t('writeMessage')} maxLength={5000} />
        <button type="submit" disabled={sending || !draft.trim()}>{sending ? t('sending') : t('send')}</button>
      </form>
    </section>
  )
}
