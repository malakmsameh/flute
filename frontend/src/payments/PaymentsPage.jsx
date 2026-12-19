import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../api/client'

export default function PaymentsPage({ paymentId }) {
  const { t, i18n } = useTranslation()
  const [payments, setPayments] = useState(null)
  const [error, setError] = useState(false)
  const page = Number(new URLSearchParams(window.location.search).get('page')) || 1
  const cancelled = new URLSearchParams(window.location.search).has('cancelled')
  const [lastPage, setLastPage] = useState(1)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        let url = '/api/v1/payments?page=' + page
        if (paymentId) url = '/api/v1/payments/' + encodeURIComponent(paymentId)
        const response = await apiRequest(url, { signal: controller.signal })
        setPayments(paymentId ? [response.data] : response.data)
        setLastPage(response.last_page || 1)
      } catch {
        if (!controller.signal.aborted) setError(true)
      }
    }
    load()
    return () => controller.abort()
  }, [paymentId, page])

  return <section>
    <h1>{t(paymentId ? 'pay.result' : 'pay.history')}</h1>
    {error && <p role="alert">{t('pay.error')}</p>}
    {!error && !payments && <p role="status">{t('student.loading')}</p>}
    {payments?.length === 0 && <p>{t('pay.empty')}</p>}
    {payments?.map(payment => <article className="student-card" key={payment.id}>
      <h2>{payment.enrollment.course.title}</h2>
      <p><bdi>#{payment.id} · {payment.amount} {payment.currency}</bdi></p>
      <p>{new Date(payment.paid_at || payment.created_at).toLocaleDateString(i18n.resolvedLanguage)}</p>
      {cancelled && payment.status === 'pending' && <p>{t('pay.abandoned')}</p>}
      <p role="status">{t('pay.' + payment.status, { defaultValue: payment.status })}</p>
      <a href={'/courses/' + payment.enrollment.course.id}>{t('pay.course')}</a>
    </article>)}
    <div className="student-actions">
      <button className="student-button" onClick={() => window.location.reload()}>{t('pay.refresh')}</button>
      {paymentId && <a href="/student/payments">{t('pay.history')}</a>}
      {page > 1 && <a href={'?page=' + (page - 1)}>{t('previous')}</a>}
      {page < lastPage && <a href={'?page=' + (page + 1)}>{t('next')}</a>}
    </div>
  </section>
}
