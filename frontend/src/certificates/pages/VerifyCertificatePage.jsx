import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../../api/client'
import { StudentLanguageButton } from '../../student/StudentApp'
import WattarLogo from '../../components/WattarLogo'
import '../certificates.css'

export default function VerifyCertificatePage() {
  const { t, i18n } = useTranslation()
  const number = (new URLSearchParams(window.location.search).get('number') || '').trim()
  const [input, setInput] = useState(number)
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState(number ? 'loading' : 'idle')

  useEffect(() => {
    if (!number) return
    const controller = new AbortController()
    async function verify() {
      // Browsers normalize these path segments before the request reaches Laravel.
      if (number === '.' || number === '..') {
        setStatus('unknown')
        return
      }
      try {
        const response = await apiRequest('/api/v1/certificates/verify/' + encodeURIComponent(number), { signal: controller.signal })
        const certificate = apiData(response)
        if (certificate.valid === true) {
          setResult(certificate)
          setStatus('valid')
        } else {
          setStatus('unknown')
        }
      } catch (error) {
        if (controller.signal.aborted) return
        setStatus(error.status === 404 ? 'unknown' : 'error')
      }
    }
    verify()
    return () => controller.abort()
  }, [number])

  function handleSubmit(event) {
    event.preventDefault()
    // Keeping the number in the address makes the result shareable and refreshable.
    window.location.assign('/certificates/verify?number=' + encodeURIComponent(input.trim()))
  }

  return <div className="student-shell">
    <header className="student-header"><WattarLogo className="student-brand" label={t('brandHome')} /><StudentLanguageButton /></header>
    <main className="student-content certificate-verify">
      <h1>{t('cert.verifyTitle')}</h1>
      <form className="student-card certificate-form" onSubmit={handleSubmit}>
        <label htmlFor="certificate-number">{t('cert.number')}</label>
        <input id="certificate-number" dir="ltr" required value={input} onChange={event => setInput(event.target.value)} />
        <button className="student-button primary" disabled={!input.trim()}>{t('cert.verify')}</button>
      </form>
      <section aria-live="polite" aria-busy={status === 'loading'}>
        {status === 'loading' && <p>{t('student.loading')}</p>}
        {status === 'unknown' && <p className="student-notice">{t('cert.unknown')}</p>}
        {status === 'error' && <p className="student-error">{t('cert.error')}</p>}
        {status === 'valid' && <article className="student-card certificate-card">
          <p className="certificate-valid">{t('cert.valid')}</p>
          <h2><bdi>{result.course_title}</bdi></h2>
          <dl className="student-facts">
            <div><dt>{t('cert.number')}</dt><dd><bdi>{result.certificate_number}</bdi></dd></div>
            <div><dt>{t('cert.issued')}</dt><dd>{new Date(result.issued_at).toLocaleDateString(i18n.resolvedLanguage, { timeZone: 'UTC' })}</dd></div>
            <div><dt>{t('cert.completed')}</dt><dd>{new Date(result.completed_at).toLocaleDateString(i18n.resolvedLanguage, { timeZone: 'UTC' })}</dd></div>
          </dl>
        </article>}
      </section>
    </main>
  </div>
}
