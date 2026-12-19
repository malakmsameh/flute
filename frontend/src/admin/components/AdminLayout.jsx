import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import SignOutButton from '../../auth/SignOutButton'
import InstructorHeaderTools from '../../instructor/components/InstructorHeaderTools'
import { InstructorThemeToggle } from '../../instructor/components/InstructorSettingsBar'
import { fetchAdminSession } from '../adminSlice'
import AdminSidebar from './AdminSidebar'
import '../../workspace/workspace.css'

export function useAdminLayoutData() {
  const dispatch = useDispatch()
  const { account, loading, error } = useSelector((state) => state.admin.session)
  useEffect(() => { void dispatch(fetchAdminSession()) }, [dispatch])
  useEffect(() => { if (!loading && error) window.location.replace('/admin/login') }, [error, loading])
  return { account, loading, error }
}

export function renderAdminLayout(content, title, layout, t) {
  if (layout.loading || !layout.account) return <main className="workspace-loading" role="status">{t('loadingDashboard')}</main>
  const { account } = layout
  return <div className="workspace-shell dashboard-app instructor-course-shell admin-dashboard-shell">
    <AdminSidebar />
    <main className="workspace-main dashboard-main">
      <div className="instructor-settings"><InstructorHeaderTools /></div>
      <header className="workspace-topbar dashboard-topbar">
        <div className="breadcrumb"><span>{t('administration')}</span><span aria-hidden="true">/</span><strong>{t(title)}</strong></div>
        <div className="topbar-actions"><a className="role-switch" href="/instructor">{t('instructorDashboard')} <span aria-hidden="true">↗</span></a><InstructorThemeToggle /><SignOutButton /><span className="avatar avatar-admin" aria-label={t('administration')}>{account.name?.slice(0, 1) || 'A'}</span></div>
      </header>
      <div className="workspace-content dashboard-content">{content}</div>
    </main>
  </div>
}
