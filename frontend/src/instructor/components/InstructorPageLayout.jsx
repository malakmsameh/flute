import SignOutButton from '../../auth/SignOutButton'
import '../../workspace/workspace.css'
import InstructorHeaderTools from './InstructorHeaderTools'
import InstructorSidebar from './InstructorSidebar'
import { InstructorSettingsBar, InstructorThemeToggle } from './InstructorSettingsBar'

export function renderInstructorPageLayout(content, page, title, description, actions, t) {
  return <div className="workspace-shell dashboard-app instructor-course-shell instructor-layout">
    <InstructorSidebar />
    <main className="workspace-main dashboard-main">
      <InstructorSettingsBar />
      <header className="workspace-topbar dashboard-topbar">
        <div className="breadcrumb"><span>{t('workspace')}</span><span aria-hidden="true">/</span><strong>{page}</strong></div>
        <div className="topbar-actions"><a className="button button-primary schedule-meeting-shortcut" href="/instructor/agenda">{t('createOnlineMeeting')}</a><a className="role-switch" href="/admin">{t('adminDashboard')} <span aria-hidden="true">↗</span></a><InstructorHeaderTools /><InstructorThemeToggle /><SignOutButton /></div>
      </header>
      <div className="workspace-content dashboard-content">
        <section className="welcome-row"><div><p className="eyebrow">{t('instructorWorkspace')}</p><h1>{title}</h1>{description && <p className="page-subtitle">{description}</p>}</div>{actions}</section>
        {content}
      </div>
    </main>
  </div>
}
