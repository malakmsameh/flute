import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { apiData, apiRequest } from '../api/client'
import StudentCourseLayout from './StudentCourseLayout'
import HomeDiscovery from './HomeDiscovery'

export default function StudentCourseHomePage() {
  const { t } = useTranslation()
  const { token, accountType } = useSelector((state) => state.auth)
  const [status, setStatus] = useState('loading')
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const accountRequest = token
      ? apiRequest('/api/v1/auth/me', { token }).then((result) => ({ role: result.account_type, account: result.account }))
      : apiRequest('/api/v1/session').then(apiData)

    accountRequest.then((session) => {
      if (!active) return
      if (session?.role !== 'student') {
        window.location.replace('/student/login')
        return
      }
      setName(session.account?.name || session.name || '')
      setStatus('ready')
    }).catch((requestError) => {
      if (!active) return
      if (requestError.status === 401 || accountType !== 'student') {
        window.location.replace('/student/login')
        return
      }
      setError(requestError.message)
      setStatus('error')
    })

    return () => { active = false }
  }, [token, accountType])

  if (status !== 'ready') return (
    <StudentCourseLayout page="home" homeHref="/student/home" studentName={name} signedIn>
      <div className="student-home-state" role={status === 'error' ? 'alert' : 'status'}>
        {status === 'loading' ? t('loadingCourses') : <><p>{error}</p><button type="button" onClick={() => window.location.reload()}>{t('tryAgain')}</button></>}
      </div>
    </StudentCourseLayout>
  )

  return (
    <StudentCourseLayout page="home" homeHref="/student/home" studentName={name} signedIn>
      <header className="student-home-heading">
        <p className="eyebrow">{t('studentWorkspace')}</p>
        <h1>{t('studentHomeTitle', { name })}</h1>
        <p>{t('studentHomeDescription')}</p>
        <a className="primary-link" href="/courses">{t('exploreCourses')} ↗</a>
      </header>
      <HomeDiscovery />
    </StudentCourseLayout>
  )
}
