import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import AdminLayout from '../components/AdminLayout'
import { fetchAdminOverview } from '../adminSlice'

function MetricCard({ icon, label, value, detail }) {
  return (
    <article className="metric-card">
      <span className="metric-icon" aria-hidden="true">{icon}</span>
      <div>
        <span className="metric-label">{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </article>
  )
}

export default function AdminDashboard() {
  const { t, i18n } = useTranslation()
  const dispatch = useDispatch()
  const { data, loading, error } = useSelector((state) => state.admin.overview)

  useEffect(() => {
    void dispatch(fetchAdminOverview())
  }, [dispatch])

  const pending = data?.instructors?.pending ?? 0
  const activeUsers = data?.users?.active ?? 0
  const formatMoney = (amount, currency) => new Intl.NumberFormat(
    i18n.resolvedLanguage === 'ar' ? 'ar' : 'en',
    { style: 'currency', currency },
  ).format(amount)

  return (
    <AdminLayout title="adminDashboard">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">{t('administration')}</p>
          <h1>{t('adminOverviewTitle')}</h1>
          <p className="page-subtitle">{t('adminOverviewSubtitle')}</p>
        </div>
        <a className="button button-primary" href="/admin/approvals">{t('reviewApprovals')}</a>
      </section>

      {error && (
        <div className="error-panel" role="alert">
          <span>{error}</span>
          <button className="button button-outline" type="button" onClick={() => void dispatch(fetchAdminOverview())}>{t('tryAgain')}</button>
        </div>
      )}
      {loading && !data && <div className="loading-panel" role="status">{t('loadingDashboard')}</div>}

      {data && <>
        <section className="metric-grid admin-overview-grid" aria-label={t('platformSummary')}>
          <MetricCard icon="♙" label={t('totalUsers')} value={(data.users?.total ?? 0).toLocaleString(i18n.resolvedLanguage)} detail={t('activeUsersCount', { count: activeUsers })} />
          <MetricCard icon="✓" label={t('pendingInstructors')} value={(data.instructors?.pending ?? 0).toLocaleString(i18n.resolvedLanguage)} detail={t('awaitingInstructorReview')} />
          <MetricCard icon="♫" label={t('publishedCourses')} value={(data.courses?.published ?? 0).toLocaleString(i18n.resolvedLanguage)} detail={t('visibleToLearners')} />
          <MetricCard icon="⚑" label={t('openReviewReports')} value={(data.pending_review_reports ?? 0).toLocaleString(i18n.resolvedLanguage)} detail={t('awaitingModeration')} />
          <MetricCard icon="◈" label={t('activeEnrollments')} value={(data.enrollments?.active ?? 0).toLocaleString(i18n.resolvedLanguage)} detail={t('enrollmentsAcrossPlatform')} />
          <MetricCard icon="$" label={t('completedPayments')} value={(data.payments?.completed ?? 0).toLocaleString(i18n.resolvedLanguage)} detail={t('verifiedTransactions')} />
        </section>

        <div className="admin-overview-columns">
          <section className="admin-overview-panel">
            <div className="section-heading">
              <div><p className="eyebrow">{t('platformAnalytics')}</p><h2>{t('paymentSummary')}</h2></div>
              <a className="text-button" href="/admin/payments">{t('viewPayments')} ↗</a>
            </div>
            {(data.payments?.revenue_by_currency || []).length === 0
              ? <p className="muted-note">{t('noCompletedPayments')}</p>
              : <div className="admin-revenue-list">{data.payments.revenue_by_currency.map((item) => (
                <div className="admin-revenue-item" key={item.currency}>
                  <span>{t('completedRevenue')} · {item.currency}</span>
                  <strong>{formatMoney(item.total, item.currency)}</strong>
                </div>
              ))}</div>}
            <p className="muted-note">{t('revenueCurrencyNote')}</p>
          </section>

          <section className="admin-overview-panel">
            <div className="section-heading"><div><p className="eyebrow">{t('quickLinks')}</p><h2>{t('adminWorkspace')}</h2></div></div>
            <nav className="admin-shortcuts" aria-label={t('adminWorkspace')}>
              <a href="/admin/users">{t('adminUsers')} <span aria-hidden="true">↗</span></a>
              <a href="/admin/instructors">{t('adminInstructors')} <span aria-hidden="true">↗</span></a>
              <a href="/admin/courses">{t('adminCourses')} <span aria-hidden="true">↗</span></a>
              <a href="/admin/reports">{t('adminReports')} <span aria-hidden="true">↗</span></a>
            </nav>
            <div className="admin-queue-note">
              <strong>{pending.toLocaleString(i18n.resolvedLanguage)}</strong>
              <span>{t('pendingInstructorApplications')}</span>
              <a className="button button-outline" href="/admin/approvals">{t('reviewApprovals')}</a>
            </div>
          </section>
        </div>
      </>}
    </AdminLayout>
  )
}
