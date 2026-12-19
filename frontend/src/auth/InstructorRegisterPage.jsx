import { useState } from 'react'
import { apiRequest } from '../api/client'
import InstructorPending from './InstructorPending'
import AuthLayout from './AuthLayout'
import AuthRoleLinks from './AuthRoleLinks'

export default function InstructorRegisterPage() {
  const [submitting, setSubmitting] = useState(false)
  const [application, setApplication] = useState(null)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    // FormData sends the certificate and the form fields together.
    const body = new FormData(event.currentTarget)
    if (body.get('certificate').size > 5 * 1024 * 1024) {
      setError('Choose a certificate up to 5 MB.')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const { account } = await apiRequest('/api/v1/auth/register', { method: 'POST', body })
      setApplication(account)
    } catch (err) {
      setError(err.message || 'Could not submit your application. Please try again.')
    } finally {
      setSubmitting(false)
    }

  }

  // A pending application does not start a signed-in session.
  if (application) return <InstructorPending account={application} />

  return (
    <AuthLayout title="Teach on WATTAR.">
      <p className="auth-description">Apply to publish courses and lead live sessions.</p>


      <AuthRoleLinks active="instructor" />

      <form onSubmit={handleSubmit}>
        <input type="hidden" name="account_type" value="instructor" />

        <label>
          <small>Display name</small>
          <input autoComplete="name" name="name" required type="text" />
        </label>

        <label>
          <small>Email address</small>
          <input autoComplete="email" name="email" required type="email" />
        </label>

        <label>
          <small>Phone number</small>
          <input autoComplete="tel" maxLength={30} name="phone" type="tel" />
        </label>

        <label>
          <small>Teaching specialty</small>
          <input maxLength={1000} name="qualifications" required type="text" />
        </label>

        <label>
          <small>Years of teaching experience</small>
          <input
            max="80"
            min="0"
            name="experience_years"
            required
            type="number"
          />
        </label>

        <label>
          <small>Password</small>
          <input
            autoComplete="new-password"
            minLength={8}
            name="password"
            required
            type="password"
          />
        </label>

        <label>
          <small>Confirm password</small>
          <input
            autoComplete="new-password"
            minLength={8}
            name="password_confirmation"
            required
            type="password"
          />
        </label>

        <label>
          <small>Teaching certificate (PDF, JPG or PNG, up to 5 MB)</small>
          <input
            accept=".pdf,.jpg,.jpeg,.png"
            name="certificate"
            required
            type="file"
          />
        </label>

        {error && <p className="auth-alert" role="alert">{error}</p>}
        <button className="btn primary" type="submit" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit for approval →'}
        </button>
      </form>

      <p>An administrator will review your application before you can sign in.</p>

      <a className="btn" href="/instructor/login">
        Back to sign in
      </a>
    </AuthLayout>

  )
}
