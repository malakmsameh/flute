export default function AuthRoleLinks({ active }) {
  return (
    <nav className="row auth-roles" aria-label="Account type">
      <a className={active === 'student' ? 'btn primary' : 'btn'} href="/register"
        aria-current={active === 'student' ? 'page' : undefined}>
        Student
      </a>
      <a className={active === 'instructor' ? 'btn primary' : 'btn'} href="/register/instructor"
        aria-current={active === 'instructor' ? 'page' : undefined}>
        Instructor
      </a>
    </nav>
  )
}
