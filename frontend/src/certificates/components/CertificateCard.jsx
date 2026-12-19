import { useTranslation } from 'react-i18next'

export default function CertificateCard({ certificate }) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage
  const documentUrl = '/api/v1/certificates/' + certificate.id + '/document?lang=' + locale
  const verifyUrl = '/certificates/verify?number=' + encodeURIComponent(certificate.certificate_number)

  return <article className="student-card certificate-card">
    <h2><bdi>{certificate.enrollment.course.title}</bdi></h2>
    <dl className="student-facts">
      <div><dt>{t('cert.number')}</dt><dd><a href={verifyUrl}><bdi>{certificate.certificate_number}</bdi></a></dd></div>
      <div><dt>{t('cert.issued')}</dt><dd>{new Date(certificate.issued_at).toLocaleDateString(locale, { timeZone: 'UTC' })}</dd></div>
    </dl>
    <div className="student-actions">
      <a className="student-button primary" href={documentUrl} target="_blank" rel="noopener noreferrer">{t('cert.view')}</a>
      <a className="student-button" href={documentUrl + '&download=1'} download>{t('cert.download')}</a>
    </div>
  </article>
}
