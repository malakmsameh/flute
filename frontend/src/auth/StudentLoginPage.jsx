import './RegisterPage.css'

export default function StudentLoginPage() {
  function handleSubmit(event) {
    // Stop the browser from refreshing; we will connect the API next.
    event.preventDefault()
  }

  return (
    <div className="auth-register-page">
      <section className="poster">
        <a className="logo" href="/" aria-label="WATTAR home">
          <i className="mark" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </i>
          WATTAR
          <sub lang="ar">وتّر</sub>
        </a>

        <small>The music learning studio</small>

        <div className="slogan">
          Learn it.
          <br />
          Play it.
          <br />
          Make it yours.
        </div>

        <div className="record" />

        <small>01 / Your next sound</small>
      </section>

      <main className="register-main">
        <div className="heading">
          <small>Welcome back / 01</small>
          <h1>Find your next sound.</h1>
          <p>Sign in to pick up where you left off.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <input type="hidden" name="account_type" value="student" />

          <label>
            <small>Email address</small>
            <input
              autoComplete="email"
              name="email"
              required
              type="email"
            />
          </label>

          <label>
            <small>Password</small>
            <input
              autoComplete="current-password"
              name="password"
              required
              type="password"
            />
          </label>

          <a className="btn" href="/forgot-password">
            Reset password
          </a>

          <div style={{ height: 22 }} />

          <button className="btn primary" type="submit">
            Sign in →
          </button>
        </form>

        <a className="btn" href="/register">
          Create an account
        </a>
      </main>
    </div>
  )
}