import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { apiRequest } from '../../api/client'

function emptyProfile() {
  return { name: '', email: '', phone: '', profile_image: '' }
}

export default function StudentProfilePage() {
  const { t } = useTranslation()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    apiRequest('/api/v1/profile')
      .then((result) => {
        if (active) setProfile({ ...emptyProfile(), ...result.profile })
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || t('profileLoadError'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => { active = false }
  }, [t])

  function update(field, value) {
    setProfile((current) => ({ ...current, [field]: value }))
  }

  async function save(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const result = await apiRequest('/api/v1/profile', {
        method: 'PATCH',
        body: {
          name: profile.name.trim(),
          phone: profile.phone.trim() || null,
          profile_image: profile.profile_image.trim() || null,
        },
      })
      setProfile({ ...emptyProfile(), ...result.profile })
      setNotice(t('profileSavedNotice'))
    } catch (requestError) {
      setError(requestError.message || t('profileSaveError'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p role="status">{t('loadingProfile')}</p>

  return <section className="student-profile-page">
    <header className="student-profile-heading">
      <p className="eyebrow">{t('account')}</p>
      <h1>{t('myProfile')}</h1>
      <p>{t('profileSubtitle')}</p>
    </header>
    {error && <p className="student-profile-message error" role="alert">{error}</p>}
    {notice && <p className="student-profile-message success" role="status">{notice}</p>}
    {profile && <form className="student-profile-form" onSubmit={save}>
      <label>
        <span>{t('fullName')}</span>
        <input required maxLength={255} value={profile.name} onChange={(event) => update('name', event.target.value)} />
      </label>
      <label>
        <span>{t('emailAddress')}</span>
        <input type="email" value={profile.email} readOnly />
      </label>
      <label>
        <span>{t('phone')}</span>
        <input type="tel" maxLength={50} value={profile.phone || ''} onChange={(event) => update('phone', event.target.value)} />
      </label>
      <label>
        <span>{t('profileImageUrl')}</span>
        <input type="url" maxLength={2048} value={profile.profile_image || ''} onChange={(event) => update('profile_image', event.target.value)} />
      </label>
      <div className="student-profile-actions">
        <button className="primary-link" type="submit" disabled={saving}>{saving ? t('saving') : t('saveChanges')}</button>
      </div>
    </form>}
  </section>
}
