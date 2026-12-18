import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { fetchCoursePage, reportCourseReview, submitCourseReview, updateCourseReview } from './coursePageSlice'

function requestErrorMessage(error) {
  return typeof error === 'string' ? error : error?.message || 'The request could not be completed.'
}

export default function CourseReviewPanel() {
  const { t, i18n } = useTranslation()
  const dispatch = useDispatch()
  const { course, reviews, reviewsCount, student, session, enrollment, ownReview } = useSelector((state) => state.coursePage)
  const [rating, setRating] = useState(ownReview?.rating || 5)
  const [comment, setComment] = useState(ownReview?.comment || '')
  const [editing, setEditing] = useState(false)
  const [reportingId, setReportingId] = useState(null)
  const [reportReason, setReportReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const eligible = student && ['active', 'completed'].includes(enrollment?.status)
  const averageRating = Number(course?.reviews_avg_rating || 0)

  async function saveReview(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      if (ownReview) {
        await dispatch(updateCourseReview({ reviewId: ownReview.id, rating, comment })).unwrap()
      } else {
        await dispatch(submitCourseReview({ courseId: course.id, rating, comment })).unwrap()
      }
      await dispatch(fetchCoursePage(course.id)).unwrap()
      setNotice(t(ownReview ? 'reviewUpdatedNotice' : 'reviewSubmittedNotice'))
      setEditing(false)
    } catch (requestError) {
      setError(requestErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function submitReport(event) {
    event.preventDefault()
    if (reportingId === null) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await dispatch(reportCourseReview({ reviewId: reportingId, reason: reportReason })).unwrap()
      await dispatch(fetchCoursePage(course.id)).unwrap()
      setReportingId(null)
      setReportReason('')
      setNotice(t('reviewReportedNotice'))
    } catch (requestError) {
      setError(requestErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  const authorIsCurrentStudent = (review) => student && review.enrollment?.user?.id === session?.id
  const canReport = ['student', 'instructor'].includes(session?.role)

  return (
    <section className="detail-section course-review-section">
      <p className="eyebrow">{t('studentReviews')}</p>
      <div className="course-review-heading"><h2>{averageRating > 0 ? `★ ${averageRating.toFixed(1)}` : t('noRatings')}</h2><span>{t('reviewCount', { count: reviewsCount })}</span></div>
      {error && <p className="catalog-error" role="alert">{error}</p>}
      {notice && <p className="review-notice" role="status">{notice}</p>}

      {eligible && ownReview && !editing && <div className="own-review-note"><span>{t('youReviewedCourse')}</span><button className="button button-outline" type="button" onClick={() => { setRating(ownReview.rating || 5); setComment(ownReview.comment || ''); setEditing(true) }}>{t('editReview')}</button></div>}
      {eligible && (!ownReview || editing) && <form className="course-review-form" onSubmit={saveReview}>
        <h3>{t(ownReview ? 'editReview' : 'writeReview')}</h3>
        <fieldset className="rating-picker"><legend>{t('yourRating')}</legend><div>{[1, 2, 3, 4, 5].map((value) => <button className={value <= rating ? 'selected' : ''} key={value} type="button" aria-label={t('ratingValue', { number: value })} aria-pressed={rating === value} onClick={() => setRating(value)}>★</button>)}</div></fieldset>
        <label className="field"><span>{t('reviewComment')}</span><textarea maxLength="2000" rows="3" value={comment} onChange={(event) => setComment(event.target.value)} placeholder={t('reviewCommentPlaceholder')} /></label>
        <div className="form-footer"><span className="muted-note">{t('reviewEligibilityNote')}</span><div className="review-form-actions">{ownReview && <button className="button button-outline" type="button" onClick={() => setEditing(false)}>{t('cancel')}</button>}<button className="button button-primary" type="submit" disabled={saving}>{saving ? t('saving') : t(ownReview ? 'saveReview' : 'submitReview')}</button></div></div>
      </form>}
      {student && !eligible && <p className="muted-note review-eligibility-note">{t('reviewEnrollmentRequired')}</p>}

      {reviews.length ? <div className="review-list">{reviews.map((review) => <article className="review-card" key={review.id}>
        <div className="review-card-heading"><strong>{review.enrollment?.user?.name || t('student')}</strong><span aria-label={t('ratingOutOfFive')}>{'★'.repeat(Number(review.rating))}</span></div>
        {review.created_at && <small className="review-date">{new Intl.DateTimeFormat(i18n.resolvedLanguage === 'ar' ? 'ar' : 'en', { dateStyle: 'medium' }).format(new Date(review.created_at))}</small>}
        {review.comment && <p>{review.comment}</p>}
        {canReport && !authorIsCurrentStudent(review) && review.report_status !== 'pending' && <button className="text-button report-review-button" type="button" onClick={() => { setReportingId(review.id); setReportReason(''); setError('') }}>{t('reportReview')}</button>}
        {reportingId === review.id && <form className="report-review-form" onSubmit={submitReport}><label className="field"><span>{t('reportReason')}</span><textarea required minLength="5" maxLength="1000" rows="2" value={reportReason} onChange={(event) => setReportReason(event.target.value)} /></label><div className="review-form-actions"><button className="button button-outline" type="button" onClick={() => setReportingId(null)}>{t('cancel')}</button><button className="button button-reject" type="submit" disabled={saving || reportReason.trim().length < 5}>{saving ? t('saving') : t('sendReport')}</button></div></form>}
      </article>)}</div> : <p className="muted-note">{t('noCourseReviews')}</p>}
    </section>
  )
}
