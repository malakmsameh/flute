import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { apiData, apiRequest } from '../../api/client'
import { renderCertificateCard } from '../components/CertificateCard'
import '../certificates.css'

export default function MyCertificatesPage() {
  const { t, i18n } = useTranslation()
  const { account } = useSelector((state) => state.auth)
  const studentId = account?.id
  const [certificates, setCertificates] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!studentId) return undefined
    const controller = new AbortController()
    async function loadCertificates() {
      try {
        const response = await apiRequest('/api/v1/students/' + studentId + '/certificates', { signal: controller.signal })
        setCertificates(apiData(response))
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }
    loadCertificates()
    return () => controller.abort()
  }, [studentId])

  let content = <p role="status">{t('student.loading')}</p>
  if (failed) {
    content = <div className="student-error" role="alert"><p>{t('cert.listError')}</p><button className="student-button" onClick={() => window.location.reload()}>{t('tryAgain')}</button></div>
  } else if (certificates?.length) {
    content = <div className="student-grid">{certificates.map(certificate => renderCertificateCard(certificate, t, i18n.resolvedLanguage))}</div>
  } else if (certificates) {
    content = <p className="student-card">{t('cert.empty')}</p>
  }

  return <section>
    <div className="student-heading-row"><h1>{t('cert.mine')}</h1><a className="student-back" href="/certificates/verify">{t('cert.verifyTitle')}</a></div>
    {content}
  </section>
}
