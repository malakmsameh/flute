import { useState } from 'react'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../api/client'
import ChatWindow from './ChatWindow'
import './chat.css'

export default function CourseChat({ courseId }) {
  const { t } = useTranslation()
  const token = useSelector((state) => state.auth.token)
  const [open, setOpen] = useState(false)
  const [conversation, setConversation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function openChat() {
    setOpen(true)
    if (conversation) return
    setLoading(true)
    setError('')
    try {
      const result = await apiRequest(`/api/v1/courses/${courseId}/conversation`, { method: 'POST', token })
      setConversation(apiData(result))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button className="course-chat-button" type="button" onClick={() => void openChat()}>{t('messageInstructor')}</button>
      {open && <div className="course-chat-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false) }}>
        <section className="course-chat-dialog" role="dialog" aria-modal="true" aria-labelledby="course-chat-title">
          <div className="course-chat-dialog-heading">
            <h2 id="course-chat-title">{t('messageInstructor')}</h2>
            <button type="button" aria-label={t('close')} onClick={() => setOpen(false)}>×</button>
          </div>
          {loading && <p role="status">{t('chatLoading')}</p>}
          {error && <p className="chat-error" role="alert">{error}</p>}
          {conversation && <ChatWindow conversation={conversation} token={token} />}
          {!loading && error && <button className="button button-soft" type="button" onClick={() => void openChat()}>{t('tryAgain')}</button>}
        </section>
      </div>}
    </>
  )
}
