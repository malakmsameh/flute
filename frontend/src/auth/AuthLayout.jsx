import './RegisterPage.css'

export default function AuthLayout({ title, children }) {
  return (
    <div className="auth-register-page" dir="ltr" lang="en">
      <aside className="poster">
        <a className="logo" href="/" aria-label="WATTAR home">
          <span className="mark" aria-hidden="true"><i /><i /><i /><i /></span>
          WATTAR <span className="auth-arabic" lang="ar" dir="rtl">وتّر</span>
        </a>
        <small>The music learning studio</small>
        <div className="slogan">Learn it.<br />Play it.<br />Make it yours.</div>
        <div className="auth-record" aria-hidden="true" />
      </aside>
      <main className="register-main">
        <h1>{title}</h1>
        {children}
        <nav aria-label="Return to home">
          <a className="btn" href="/">← Back to home</a>
        </nav>
      </main>
    </div>
  )
}
