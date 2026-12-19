import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { fetchStudentProfile, updateStudentProfile } from './profileSlice'
import {
  beginPreferenceEdit,
  cancelPreferenceEdit,
  fetchStudentPreferences,
  saveStudentPreferences,
  setDraftLearningLevel,
  toggleDraftCategory,
} from './preferencesSlice'
import StudentAccountActions from './StudentAccountActions'
import './StudentProfilePage.css'

function ProfileEditor() {
  const dispatch = useDispatch()
  const { profile, saveStatus, error } = useSelector((state) => state.profile)
  const ar = useSelector((state) => state.ui.locale === 'ar')
  const saving = saveStatus === 'loading'
  const saved = saveStatus === 'succeeded'

  async function save(event) {
    event.preventDefault()
    if (saving || !profile) return
    const form = new FormData(event.currentTarget)
    const name = form.get('name').trim()
    const phone = form.get('phone').trim()
    if (!name) return
    await dispatch(updateStudentProfile({ name, phone }))
  }

  return (
    <form className="sp-card" onSubmit={save}>
      <h2>{ar ? 'بيانات الحساب' : 'Account details'}</h2>
      <label>{ar ? 'الاسم' : 'Display name'}
          <input name="name" dir="auto" autoComplete="name" defaultValue={profile?.name || ''} required maxLength={255} />
      </label>
      <label>{ar ? 'البريد الإلكتروني' : 'Email'}
          <input type="email" dir="ltr" value={profile?.email || ''} readOnly />
      </label>
      <label>{ar ? 'رقم الهاتف' : 'Phone number'}
          <input name="phone" type="tel" dir="ltr" autoComplete="tel" maxLength={50} defaultValue={profile?.phone || ''} />
      </label>
      {error && <p role="alert">{error}</p>}
      {saved && <p role="status">{ar ? 'تم حفظ التغييرات' : 'Changes saved.'}</p>}
      <button className="sp-link sp-primary" disabled={saving}>
        {saving ? '…' : ar ? 'حفظ التغييرات' : 'Save changes'}
      </button>
    </form>
  )
}

function MusicPreferences() {
  const dispatch = useDispatch()
  const { categories, selectedCategoryIds, learningLevel, fetchStatus, saveStatus, error, editing, draftLevel, draftCategoryIds } = useSelector(state => state.preferences)
  const ar = useSelector((state) => state.ui.locale === 'ar')
  const levels = ar
    ? { beginner: 'مبتدئ', intermediate: 'متوسط', advanced: 'متقدم' }
    : { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }

  useEffect(() => {
    dispatch(fetchStudentPreferences())
  }, [dispatch])

  // Match saved IDs to the active instruments returned by the API.
  const ids = new Set((draftCategoryIds || selectedCategoryIds).map(String))
  const instruments = categories.filter(item => ids.has(String(item.id)))
  const currentLevel = editing ? draftLevel : learningLevel
  const currentIds = draftCategoryIds || selectedCategoryIds

  async function savePreferences(event) {
    event.preventDefault()
    if (!draftLevel || currentIds.length === 0 || saveStatus === 'loading') return
    await dispatch(saveStudentPreferences({ categoryIds: currentIds, learningLevel: draftLevel }))
  }

  return (
    <section className="sp-card">
      <h2>{ar ? 'تفضيلاتي الموسيقية' : 'Music preferences'}</h2>
      {fetchStatus === 'failed' ? (
        <>
          <p role="alert">{error}</p>
          <button className="sp-link" onClick={() => dispatch(fetchStudentPreferences())}>{ar ? 'إعادة المحاولة' : 'Retry'}</button>
        </>
      ) : fetchStatus !== 'succeeded' ? <p role="status">…</p> : editing ? (
        <form className="sp-preferences-form" onSubmit={savePreferences} aria-busy={saveStatus === 'loading'}>
          <label>{ar ? 'المستوى' : 'Level'}
            <select value={draftLevel || ''} onChange={(event) => dispatch(setDraftLearningLevel(event.target.value))} required>
              <option value="">{ar ? 'اختاري مستواك' : 'Choose your level'}</option>
              {Object.entries(levels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <fieldset className="sp-preference-instruments">
            <legend>{ar ? 'الآلات التي تودين تعلمها' : 'Instruments you want to learn'}</legend>
            {categories.map((item) => {
              const checked = currentIds.some((id) => String(id) === String(item.id))
              return <label key={item.id}>
                <input type="checkbox" checked={checked} disabled={!checked && currentIds.length >= 6}
                  onChange={() => dispatch(toggleDraftCategory(item.id))} />
                <span>{item.name}</span>
              </label>
            })}
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <div className="sp-preference-actions">
            <button className="sp-link sp-primary" disabled={saveStatus === 'loading' || !draftLevel || currentIds.length === 0}>
              {saveStatus === 'loading' ? '…' : ar ? 'حفظ التفضيلات' : 'Save preferences'}
            </button>
            <button className="sp-link" type="button" onClick={() => dispatch(cancelPreferenceEdit())} disabled={saveStatus === 'loading'}>
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
          </div>
        </form>
      ) : (
        <>
          <p>{ar ? 'المستوى' : 'Level'} · <strong>{levels[currentLevel] || (ar ? 'غير محدد' : 'Not set')}</strong></p>
          <div className="sp-chips">
            {instruments.map(item => <span key={item.id}>{item.name}</span>)}
            {!instruments.length && (ar ? 'لم تختر آلات بعد' : 'No instruments selected yet.')}
          </div>
          <button className="sp-link" type="button" onClick={() => dispatch(beginPreferenceEdit())}>
            {ar ? 'تعديل تفضيلاتي' : 'Edit preferences'}
          </button>
        </>
      )}
    </section>
  )
}

export default function StudentProfilePage() {
  const dispatch = useDispatch()
  const { i18n } = useTranslation()
  const ar = i18n.resolvedLanguage?.startsWith('ar')
  const { accountType, account } = useSelector(state => state.auth)
  const { profile, loadStatus, error } = useSelector((state) => state.profile)

  useEffect(() => {
    if (accountType === 'student') dispatch(fetchStudentProfile())
  }, [accountType, account?.id, dispatch])

  return (
    <main className="student-profile" dir={ar ? 'rtl' : 'ltr'}>
      <div className="sp-wrap">
        <header>
          <a href="/" className="sp-brand">WATTAR {ar && <span>وتّر</span>}</a>
          <a href="/" className="sp-link">{ar ? 'الرئيسية' : 'Home'}</a>
        </header>
        <small>{ar ? 'الحساب / الطالب' : 'Account / Student'}</small>
        <h1>{ar ? 'ملفي الشخصي' : 'Your profile'}</h1>
        {accountType !== 'student' ? (
          <a className="sp-link sp-primary" href="/login">{ar ? 'دخول الطالب' : 'Sign in as a student'}</a>
        ) : error && loadStatus === 'failed' ? (
          <div><p role="alert">{error}</p><a className="sp-link" href="/profile">{ar ? 'إعادة المحاولة' : 'Retry'}</a></div>
        ) : !profile || loadStatus === 'loading' ? <p role="status">{ar ? 'جارٍ التحميل…' : 'Loading…'}</p> : (
          <div className="sp-grid">
            <ProfileEditor />
            <aside>
              <MusicPreferences />
              <section className="sp-card">
                <h2>{ar ? 'إجراءات الحساب' : 'Account actions'}</h2>
                <a className="sp-link" href="/student">{ar ? 'مساحة الطالب' : 'Student workspace'} ↗</a>
                <StudentAccountActions />
              </section>
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}
