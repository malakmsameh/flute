import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import SignOutButton from '../../auth/SignOutButton'
import InstructorHeaderTools from '../components/InstructorHeaderTools'
import InstructorSidebar from '../components/InstructorSidebar'
import { InstructorSettingsBar, InstructorThemeToggle } from '../components/InstructorSettingsBar'
import { fetchInstructorProfile, updateInstructorProfile } from '../instructorSlice'

function profileFormValues(account) {
  return {
    name: account?.name || '',
    phone: account?.phone || '',
    profile_image: account?.profile_image || '',
    bio: account?.bio || '',
    experience_years: account?.experience_years ?? 0,
    qualifications: account?.qualifications || '',
  }
}

export default function InstructorSettingsPage() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const { account, loading, saving, error } = useSelector((state) => state.instructorDashboard)
  const [draft, setDraft] = useState(null)
  const [notice, setNotice] = useState('')
  const form = draft || (account ? profileFormValues(account) : null)

  useEffect(() => {
    void dispatch(fetchInstructorProfile())
  }, [dispatch])

  function changeField(field, value) {
    setDraft((current) => ({ ...(current || profileFormValues(account)), [field]: value }))
    setNotice('')
  }

  async function saveProfile(event) {
    event.preventDefault()
    setNotice('')
    try {
      const savedProfile = await dispatch(updateInstructorProfile({
        ...form,
        experience_years: Number(form.experience_years),
      })).unwrap()
      setDraft(profileFormValues(savedProfile))
      setNotice(t('profileSavedNotice'))
    } catch {
      // The shared Redux request error is shown above the form.
    }
  }

  return (
    <div className="dashboard-app instructor-layout">
      <InstructorSidebar account={account} />
      <main className="dashboard-main">
        <InstructorSettingsBar />
        <header className="dashboard-topbar">
          <div className="breadcrumb"><span>{t('instructorWorkspace')}</span><span aria-hidden="true">/</span><strong>{t('instructorSettings')}</strong></div>
          <div className="topbar-actions">
            <a className="role-switch" href="/admin">{t('adminDashboard')} <span aria-hidden="true">↗</span></a>
            <InstructorHeaderTools controlsOnly />
            <InstructorThemeToggle />
            <SignOutButton role="instructor" />
          </div>
        </header>
        <div className="dashboard-content">
          <section className="welcome-row"><div><p className="eyebrow">{t('instructorWorkspace')}</p><h1>{t('instructorSettings')}</h1><p className="page-subtitle">{t('instructorSettingsSubtitle')}</p></div></section>
          {error && <p className="error-panel" role="alert">{error}</p>}
          {notice && <p className="notice-banner" role="status">{notice}</p>}
          {loading || !form ? <div className="loading-panel" role="status">{t('loadingProfile')}</div> : <form className="form-card instructor-profile-form" onSubmit={saveProfile}>
            <div className="form-grid">
              <label className="field"><span>{t('fullName')}</span><input required maxLength="255" value={form.name} onChange={(event) => changeField('name', event.target.value)} /></label>
              <label className="field"><span>{t('email')}</span><input value={account?.email || ''} disabled readOnly /></label>
              <label className="field"><span>{t('phone')}</span><input maxLength="50" value={form.phone} onChange={(event) => changeField('phone', event.target.value)} /></label>
              <label className="field"><span>{t('profileImageUrl')}</span><input type="url" maxLength="2048" value={form.profile_image} onChange={(event) => changeField('profile_image', event.target.value)} /></label>
              <label className="field"><span>{t('yearsExperience')}</span><input required type="number" min="0" value={form.experience_years} onChange={(event) => changeField('experience_years', event.target.value)} /></label>
              <label className="field field-wide"><span>{t('instructorBio')}</span><textarea rows="4" maxLength="10000" value={form.bio} onChange={(event) => changeField('bio', event.target.value)} /></label>
              <label className="field field-wide"><span>{t('qualifications')}</span><textarea rows="3" value={form.qualifications} onChange={(event) => changeField('qualifications', event.target.value)} /></label>
            </div>
            <div className="form-footer"><span className="muted-note">{t('profileSettingsHelp')}</span><button className="button button-primary" type="submit" disabled={saving}>{saving ? t('saving') : t('saveChanges')}</button></div>
          </form>}
        </div>
      </main>
    </div>
  )
}
