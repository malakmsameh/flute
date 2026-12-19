export function renderInstructorApprovalCard(instructor, rejectionReason, onReasonChange, working, onReview, t, certificateOpened, certificateReviewed, onCertificateOpened, onCertificateReviewed) {
  const hasCertificate = Boolean(instructor.certificate_available)
  const busy = Boolean(working)

  return <article className="admin-instructor-application" key={instructor.id}>
    <header className="admin-instructor-application__header">
      <div><h3>{instructor.name}</h3><a href={`mailto:${instructor.email}`}>{instructor.email}</a></div>
      <span className="status-pill status-pending">{t('status_pending')}</span>
    </header>
    <dl className="admin-instructor-facts">
      <div><dt>{t('phone')}</dt><dd>{instructor.phone ? <a href={`tel:${instructor.phone}`}>{instructor.phone}</a> : '—'}</dd></div>
      <div><dt>{t('yearsExperience')}</dt><dd>{instructor.experience_years ?? 0}</dd></div>
      <div><dt>{t('courses')}</dt><dd>{instructor.courses_count ?? 0}</dd></div>
    </dl>
    <section className="admin-instructor-details"><h4>{t('details')}</h4><p>{instructor.bio || instructor.qualifications || t('noInstructorBio')}</p></section>
    <section className="admin-certificate-review" aria-label={t('attachedCertificate')}>
      <div>
        <h4>{t('attachedCertificate')}</h4>
        {hasCertificate ? <a className="button button-outline" href={`/api/v1/instructors/${instructor.id}/certificate`} target="_blank" rel="noreferrer" onClick={() => onCertificateOpened(instructor.id)}>{t('viewInstructorCertificate')} <span aria-hidden="true">↗</span></a>
          : <p className="admin-certificate-missing" role="status">{t('noCertificateAvailable')}</p>}
      </div>
      <label className="admin-certificate-check"><input type="checkbox" checked={Boolean(certificateReviewed)} disabled={!hasCertificate || !certificateOpened || busy} onChange={(event) => onCertificateReviewed(instructor.id, event.target.checked)} /><span>{t('certificateReviewed')}</span></label>
    </section>
    <label className="admin-rejection-field"><span>{t('rejectionReasonOptional')}</span><textarea rows="2" value={rejectionReason} onChange={(event) => onReasonChange(instructor.id, event.target.value)} aria-label={`${t('rejectionReasonOptional')}: ${instructor.name}`} /></label>
    <div className="admin-resource-actions admin-instructor-actions">
      <button className="button button-reject" type="button" disabled={busy} onClick={() => onReview(instructor, 'rejected')}>{busy ? t('saving') : t('reject')}</button>
      <button className="button button-approve" type="button" disabled={busy || !hasCertificate || !certificateReviewed} onClick={() => onReview(instructor, 'approved')}>{busy ? t('saving') : t('approveInstructor')}</button>
    </div>
  </article>
}
