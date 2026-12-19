export default function WattarLogo({ className = '', href = '/', label = 'WATTAR home' }) {
  return (
    <a className={`wattar-logo ${className}`.trim()} href={href} aria-label={label}>
      <span className="wattar-logo-mark" aria-hidden="true">
        <i /><i /><i /><i />
      </span>
      <strong className="wattar-logo-word">WATTAR</strong>
      <small className="wattar-logo-arabic" lang="ar" dir="rtl">وتر</small>
    </a>
  )
}
