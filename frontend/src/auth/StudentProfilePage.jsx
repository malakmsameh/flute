import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../api/client'
import WattarLogo from '../components/WattarLogo'
import { fetchCurrentAccount } from './authSlice'
import { fetchStudentPreferences } from './preferencesSlice'
import StudentAccountActions from './StudentAccountActions'
import './StudentProfilePage.css'

function ProfileEditor({ profile, ar }) {
  const dispatch = useDispatch()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function save(event) {
    event.preventDefault()
    if (saving) return
    const form = new FormData(event.currentTarget)
    const name = form.get('name').trim()
    const phone = form.get('phone').trim()
    if (!name) return setError(ar ? 'أدخلي الاسم' : 'Enter a display name.')
    setSaving(true)
    setSaved(false)
    setError('')
    try {
      // The server identifies the owner from the session.
      await apiRequest('/api/v1/profile', { method: 'PATCH', body: { name, phone } })
      await dispatch(fetchCurrentAccount())
      setSaved(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="sp-card" onSubmit={save} onChange={() => setSaved(false)}>
      <h2>{ar ? 'بيانات الحساب' : 'Account details'}</h2>
      <label>{ar ? 'الاسم' : 'Display name'}
        <input name="name" dir="auto" autoComplete="name" defaultValue={profile.name} required maxLength={255} />
      </label>
      <label>{ar ? 'البريد الإلكتروني' : 'Email'}
        <input type="email" dir="ltr" value={profile.email} readOnly />
      </label>
      <label>{ar ? 'رقم الهاتف' : 'Phone number'}
        <input name="phone" type="tel" dir="ltr" autoComplete="tel" maxLength={50} defaultValue={profile.phone || ''} />
      </label>
      {error && <p role="alert">{error}</p>}
      {saved && <p role="status">{ar ? 'تم حفظ التغييرات' : 'Changes saved.'}</p>}
      <button className="sp-link sp-primary" disabled={saving}>
        {saving ? '…' : ar ? 'حفظ التغييرات' : 'Save changes'}
      </button>
    </form>
  )
}

function MusicPreferences({ ar }) {
  const dispatch = useDispatch()
  const { categories, selectedCategoryIds, learningLevel, fetchStatus, error } = useSelector(state => state.preferences)
  const levels = ar
    ? { beginner: 'مبتدئ', intermediate: 'متوسط', advanced: 'متقدم' }
    : { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }

  useEffect(() => {
    dispatch(fetchStudentPreferences())
  }, [dispatch])

  // Match saved IDs to the active instruments returned by the API.
  const ids = new Set(selectedCategoryIds.map(String))
  const instruments = categories.filter(item => ids.has(String(item.id)))
  return (
    <section className="sp-card">
      <h2>{ar ? 'تفضيلاتي الموسيقية' : 'Music preferences'}</h2>
      {fetchStatus === 'failed' ? (
        <>
          <p role="alert">{error}</p>
          <button className="sp-link" onClick={() => dispatch(fetchStudentPreferences())}>{ar ? 'إعادة المحاولة' : 'Retry'}</button>
        </>
      ) : fetchStatus !== 'succeeded' ? <p role="status">…</p> : (
        <>
          <p>{ar ? 'المستوى' : 'Level'} · <strong>{levels[learningLevel] || (ar ? 'غير محدد' : 'Not set')}</strong></p>
          <div className="sp-chips">
            {instruments.map(item => <span key={item.id}>{item.name}</span>)}
            {!instruments.length && (ar ? 'لم تختر آلات بعد' : 'No instruments selected yet.')}
          </div>
          <a className="sp-link" href="/onboarding?edit=1&from=profile">
            {ar ? 'تعديل تفضيلاتي' : 'Edit preferences'} ↗
          </a>
        </>
      )}
    </section>
  )
}

export default function StudentProfilePage() {
  const { i18n } = useTranslation()
  const ar = i18n.resolvedLanguage?.startsWith('ar')
  const { accountType, account } = useSelector(state => state.auth)
  const [profile, setProfile] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (accountType !== 'student') return
    let active = true
    apiRequest('/api/v1/profile').then(result => {
      if (result.account_type !== 'student' || result.profile.id !== account.id) {
        throw new Error(ar ? 'تغيّر الحساب. أعد تحميل الصفحة.' : 'Account changed. Reload the page.')
      }
      if (active) setProfile(result.profile)
    }).catch(err => {
      if (active) setError(err.message)
    })
    return () => { active = false }
  }, [accountType, account?.id, ar])

  return (
    <main className="student-profile" dir={ar ? 'rtl' : 'ltr'}>
      <div className="sp-wrap">
        <header>
          <WattarLogo className="sp-brand" label={ar ? 'الصفحة الرئيسية لوتر' : 'WATTAR home'} />
          <a href="/" className="sp-link">{ar ? 'الرئيسية' : 'Home'}</a>
        </header>
        <small>{ar ? 'الحساب / الطالب' : 'Account / Student'}</small>
        <h1>{ar ? 'ملفي الشخصي' : 'Your profile'}</h1>
        {accountType !== 'student' ? (
          <a className="sp-link sp-primary" href="/login">{ar ? 'دخول الطالب' : 'Sign in as a student'}</a>
        ) : error ? (
          <div><p role="alert">{error}</p><a className="sp-link" href="/profile">{ar ? 'إعادة المحاولة' : 'Retry'}</a></div>
        ) : !profile ? <p role="status">{ar ? 'جارٍ التحميل…' : 'Loading…'}</p> : (
          <div className="sp-grid">
            <ProfileEditor profile={profile} ar={ar} />
            <aside>
              <MusicPreferences ar={ar} />
              <section className="sp-card">
                <h2>{ar ? 'إجراءات الحساب' : 'Account actions'}</h2>
                <a className="sp-link" href="/student">{ar ? 'مساحة الطالب' : 'Student workspace'} ↗</a>
                <StudentAccountActions showPreferences={false} />
              </section>
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}
