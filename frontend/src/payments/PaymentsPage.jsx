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
    let timer
    let elapsed = 0
    let nextConfirmationAt = 0
    async function load() {
      try {
        const confirmPayment = paymentId && !cancelled && Date.now() >= nextConfirmationAt
        const url = paymentId
          ? '/api/v1/payments/' + encodeURIComponent(paymentId) + (confirmPayment ? '?confirm=1' : '')
          : '/api/v1/payments?page=' + page
        const response = await apiRequest(url, { signal: controller.signal })
        if (controller.signal.aborted) return
        if (confirmPayment) nextConfirmationAt = Date.now() + 10000
        const result = paymentId ? [response.data] : response.data
        setPayments(result)
        setError(false)
        setLastPage(response.last_page || 1)
        if (paymentId && !cancelled && result[0]?.status === 'completed') {
          window.location.replace('/student/courses')
          return
        }
        if (paymentId && !cancelled && result[0]?.status === 'pending' && elapsed < 120000) {
          timer = window.setTimeout(() => {
            elapsed += 2000
            void load()
          }, 2000)
        }
      } catch {
        if (!controller.signal.aborted) setError(true)
      }
    }
    void load()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [paymentId, page, cancelled])

  return <section className="payment-history-page">
    <header className="payment-history-heading">
      <p className="eyebrow">{t('studentWorkspace')}</p>
      <h1>{t(paymentId ? 'pay.result' : 'pay.history')}</h1>
      {paymentId && <p>{t('paymentConfirmationDescription')}</p>}
    </header>
    {error && <p className="payment-message error" role="alert">{t('pay.error')}</p>}
    {!error && !payments && <p role="status">{t('student.loading')}</p>}
    {payments?.length === 0 && <p>{t('pay.empty')}</p>}
    {payments?.map((payment) => {
      const course = payment.enrollment?.course
      const confirmed = payment.status === 'completed'
      return <article className="payment-history-card" key={payment.id}>
        <div className="payment-history-card-heading">
          <div>
            <small>{t('paymentTransaction', { id: payment.id })}</small>
            <h2>{course?.title || t('course')}</h2>
          </div>
          <span className={`my-course-status status-${payment.status}`}>{t('pay.' + payment.status, { defaultValue: payment.status })}</span>
        </div>
        <p><bdi>{payment.amount} {payment.currency}</bdi></p>
        <p>{new Date(payment.paid_at || payment.created_at).toLocaleDateString(i18n.resolvedLanguage)}</p>
        {cancelled && payment.status === 'pending' && <p>{t('pay.abandoned')}</p>}
        {paymentId && payment.status === 'pending' && !cancelled && <p className="payment-message" role="status">{t('paymentConfirming')}</p>}
        {confirmed && <p className="payment-message success" role="status">{t('paymentAddedToCourses')}</p>}
        <div className="payment-history-actions">
          {confirmed && course?.id && <a className="primary-link" href={`/courses/${course.id}/learn`}>{t('continueLearning')}</a>}
          {confirmed && <a className="secondary-link" href="/student/courses">{t('myCourses')}</a>}
          {course?.id && <a className="text-link" href={'/courses/' + course.id}>{t('pay.course')}</a>}
          {paymentId && <a className="text-link" href="/student/payments">{t('pay.history')}</a>}
        </div>
      </article>
    })}
    <div className="student-actions">
      <button className="student-button" onClick={() => window.location.reload()}>{t('pay.refresh')}</button>
      {page > 1 && <a href={'?page=' + (page - 1)}>{t('previous')}</a>}
      {page < lastPage && <a href={'?page=' + (page + 1)}>{t('next')}</a>}
    </div>
  </section>
}
