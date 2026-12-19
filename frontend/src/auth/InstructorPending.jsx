import AuthLayout from './AuthLayout'

// Show the actual application returned by the registration API.
export default function InstructorPending({ account }) {
  return (
    <AuthLayout title="You’re in the queue.">
      <p className="auth-description" role="status">
        Application received. You can sign in once a WATTAR admin approves your application.
      </p>
      <section className="instructor-pending-card">
        <small>Pending review · #{account.id}</small>
        <h2>{account.name}</h2>
        <p>{account.qualifications} · Submitted {new Date(account.created_at).toLocaleDateString('en-GB')}</p>
      </section>
      <a className="btn primary" href="/instructor/login">Back to sign in</a>
    </AuthLayout>
  )
}
