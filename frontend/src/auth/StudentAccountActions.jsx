import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { persistor } from '../store'
import { logoutStudent } from './authSlice'
import './StudentAccountActions.css'

export default function StudentAccountActions({ showSignIn = false, showPreferences = true }) {
  const dispatch = useDispatch()
  const { t, i18n } = useTranslation()
  const { account, isAuthenticated, accountType } = useSelector((state) => state.auth)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [error, setError] = useState('')
  const isArabic = i18n.resolvedLanguage?.startsWith('ar')
  const isStudent = isAuthenticated && accountType === 'student'

  async function handleSignOut() {
    if (isSigningOut) return
    setError('')
    setIsSigningOut(true)

    try {
      await dispatch(logoutStudent()).unwrap()
      await persistor.flush()
      window.location.replace('/login')
    } catch {
      setError(isArabic
        ? 'تعذّر تسجيل الخروج. جرّب مرة ثانية.'
        : 'Unable to sign out. Please try again.')
    } finally {
      setIsSigningOut(false)
    }
  }

  if (!isStudent && !showSignIn) return null

  return (
    <section className="student-account-actions" aria-label={t('studentWorkspace')}>
      <div className="student-account-actions__buttons">
        {isStudent ? (
          <>
            {showSignIn && account?.name && <strong dir="auto">{account.name}</strong>}
            {showSignIn && <a href="/profile">{isArabic ? 'ملفي الشخصي' : 'My profile'}</a>}
            {showPreferences && (
              <a href="/onboarding?edit=1">{isArabic ? 'تعديل تفضيلاتي' : 'Edit my preferences'}</a>
            )}
            <button type="button" onClick={handleSignOut} disabled={isSigningOut}>
              {isSigningOut ? t('signingOut') : t('signOut')}
            </button>
          </>
        ) : (
          <>
            <a href="/login">{t('student.signIn')}</a>
            <a href="/register">{isArabic ? 'حساب طالب جديد' : 'Register as student'}</a>
            <a href="/register/instructor">{isArabic ? 'التقديم كمدرّس' : 'Apply as instructor'}</a>
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
