import './RegisterPage.css'

export default function InstructorRegisterPage() {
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
          <small>New account</small>
          <h1>Teach on WATTAR.</h1>
          <p>Apply to publish courses and lead live sessions.</p>
        </div>

        <div className="row">
          <a className="btn" href="/register">
            Student
          </a>
          <a className="btn primary" href="/register/instructor">
            Instructor
          </a>
        </div>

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
            <input autoComplete="tel" name="phone" type="tel" />
          </label>

          <label>
            <small>Teaching specialty</small>
            <input name="qualifications" required type="text" />
          </label>

          <label>
            <small>Years of teaching experience</small>
            <input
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
            <small>Teaching certificate</small>
            <input
              accept=".pdf,.jpg,.jpeg,.png"
              name="certificate"
              required
              type="file"
            />
          </label>

          <button className="btn primary" type="submit">
            Submit for approval →
          </button>
        </form>

        <p>Your application will be reviewed by an administrator.</p>

        <a className="btn" href="/instructor/login">
          Back to sign in
        </a>
      </main>
    </div>
  )
}