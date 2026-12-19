export default function WattarLogo({ className = '', href = '/', label = 'الصفحة الرئيسية لوتر' }) {
  return (
    <a className={`wattar-logo ${className}`.trim()} href={href} aria-label={label}>
      <span className="wattar-logo-mark" aria-hidden="true">
        <i /><i /><i /><i />
      </span>
      <strong className="wattar-logo-word" lang="ar" dir="rtl">وتر</strong>
    </a>
  )
}
