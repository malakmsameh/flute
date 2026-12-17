import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../api/client'

export default function SignOutButton({ role }) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)

  async function signOut() {
    setLoading(true)
    try {
      await apiRequest(`/api/v1/auth/${role}/logout`, { method: 'POST' })
    } catch {
      // The login page remains the safe destination if the API cannot respond.
    } finally {
      window.location.assign(`/${role}/login`)
    }
  }

  return <button className="signout-button" type="button" disabled={loading} onClick={() => void signOut()}>{loading ? t('signingOut') : t('signOut')}</button>
}
