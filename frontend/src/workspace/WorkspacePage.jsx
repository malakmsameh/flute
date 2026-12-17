import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { apiData, apiRequest } from '../api/client'
import SignOutButton from '../auth/SignOutButton'
import InstructorSidebar from '../instructor/components/InstructorSidebar'
import InstructorHeaderTools from '../instructor/components/InstructorHeaderTools'
import { InstructorSettingsBar, InstructorThemeToggle } from '../instructor/components/InstructorSettingsBar'
import './workspace.css'

const adminPages = {
  overview: { title: 'Platform overview.', crumb: 'Overview', subtitle: 'Monitor learning activity, instructor approvals, payments, and safety.' },
  users: { title: 'Users', crumb: 'Users', subtitle: 'Manage student, instructor, and admin access.' },
  rewards: { title: 'Rewards', crumb: 'Rewards', subtitle: 'Manage learner achievements and platform rewards.' },
  reports: { title: 'Reports', crumb: 'Reports', subtitle: 'Track platform health and engagement across roles.' },
  moderation: { title: 'Moderation', crumb: 'Moderation', subtitle: 'Review flagged content and protect the learning community.' },
}

const instructorPages = {
  overview: { title: 'Your teaching studio.', crumb: 'Overview', subtitle: 'Good evening. Here’s how your courses are performing.' },
  students: { title: 'Student progress', crumb: 'Students', subtitle: 'Review learner activity across your courses.' },
  agenda: { title: 'Teaching agenda', crumb: 'Agenda', subtitle: 'Plan and review lessons across your courses.' },
  analytics: { title: 'Measure the learning.', crumb: 'Analytics', subtitle: 'Enrollment, completion, and student outcomes for the last 30 days.' },
  pending: { title: 'You’re in the queue.', crumb: 'Application received', subtitle: 'Your instructor application is awaiting an admin review.' },
}

const datasets = {
  users: { heading: 'Users overview', columns: ['Name', 'Email', 'Role', 'Status'], rows: [['Lina Nassar', 'lina.nassar@example.com', 'Student', 'Active'], ['Maya Haddad', 'maya.haddad@example.com', 'Instructor', 'Approved'], ['Nadia Faris', 'nadia.faris@example.com', 'Instructor', 'Pending']] },
  rewards: { heading: 'Reward catalog', columns: ['Reward', 'Earned by', 'Status'], rows: [['Practice streak', '1,248 learners', 'Active'], ['First performance', '462 learners', 'Active'], ['Course graduate', '318 learners', 'Active']] },
  reports: { heading: 'Reports overview', columns: ['Report', 'Period', 'Value', 'Status'], rows: [['Active learners', 'Last 30 days', '4,821', 'Available'], ['Average completion', 'Last 30 days', '71%', 'Available'], ['New instructors', 'December', '12', 'Available']] },
  moderation: { heading: 'Moderation overview', columns: ['Item', 'Reason', 'Date', 'Action'], rows: [['Review on Piano Foundations', 'Spam or promotion', 'Dec 17', 'Review'], ['Review on Beatmaking 101', 'Off topic', 'Dec 16', 'Flagged'], ['Instructor profile edit', 'Reported content', 'Dec 15', 'In review']] },
  students: { heading: 'Student performance', columns: ['Student', 'Course', 'Completion', 'Quiz average', 'Status'], rows: [['Lina Nassar', 'Piano Foundations', '85%', '93%', 'Active'], ['Adam Malik', 'Sight-reading', '42%', '82%', 'Paused']] },
}

const adminNav = [
  ['Overview', '/admin', '⌂'], ['Users', '/admin/users', '♙'], ['Approvals', '/admin/approvals', '✓'],
  ['Courses', '/admin/courses', '◈'], ['Payments', '/admin/payments', '$'], ['Rewards', '/admin/rewards', '◇'],
  ['Reports', '/admin/reports', '▥'], ['Moderation', '/admin/moderation', '⚑'],
]
const instructorNav = [
  ['Overview', '/instructor', '⌂'], ['Students', '/instructor/students', '♙'], ['Courses', '/instructor/courses', '◈'], ['Lessons', '/instructor/lessons', '▤'], ['Quizzes', '/instructor/quizzes', '◇'], ['Agenda', '/instructor/agenda', '▦'],
]

function DataTable({ data, emptyMessage }) {
  return <section className="workspace-card workspace-table"><h2>{data.heading}</h2><div className="workspace-scroll"><table><thead><tr>{data.columns.map((col) => <th key={col}>{col}</th>)}</tr></thead><tbody>{data.rows.map((row) => <tr key={row[0]}>{row.map((cell, i) => <td key={`${row[0]}-${i}`}>{i === row.length - 1 ? <span className="workspace-chip">{cell}</span> : cell}</td>)}</tr>)}</tbody></table></div>{data.rows.length === 0 && <p className="workspace-empty">{emptyMessage}</p>}</section>
}

function Stats({ items }) {
  return <div className="workspace-stats">{items.map(([label, value, note]) => <section className="workspace-card" key={label}><small>{label}</small><strong>{value}</strong><span>{note}</span></section>)}</div>
}

function Chart({ title, values, labels, period = 'Recent activity' }) {
  return <section className="workspace-card workspace-chart"><small>{period}</small><h2>{title}</h2><div className="workspace-bars">{values.map((value, index) => <div key={labels[index]}><i style={{ height: `${value}px` }} /><small>{labels[index]}</small></div>)}</div></section>
}

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function InstructorAgenda({ lessons, slots, onSlotChange, isArabic }) {
  const [month, setMonth] = useState(() => {
    const today = new Date()
    return new Date(today.getFullYear(), today.getMonth(), 1)
  })
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()))
  const locale = isArabic ? 'ar' : 'en'
  const firstWeekday = (month.getDay() + 6) % 7
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const dates = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)]
  while (dates.length % 7) dates.push(null)
  const weekdays = Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 0, 1 + index)))
  const scheduled = lessons.filter((lesson) => slots[lesson.id]?.date === selectedDate)
  const monthTitle = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(month)
  const dayTitle = new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${selectedDate}T12:00:00`))
  const phrase = (en, ar) => isArabic ? ar : en

  return <div className="workspace-agenda-layout">
    <section className="workspace-card agenda-calendar-card">
      <div className="agenda-month-header"><h2>{monthTitle}</h2><div><button className="agenda-month-button" type="button" onClick={() => { const next = new Date(month.getFullYear(), month.getMonth() - 1, 1); setMonth(next); setSelectedDate(dateKey(next)) }} aria-label={phrase('Previous month', 'الشهر السابق')}>‹</button><button className="agenda-month-button" type="button" onClick={() => { const next = new Date(month.getFullYear(), month.getMonth() + 1, 1); setMonth(next); setSelectedDate(dateKey(next)) }} aria-label={phrase('Next month', 'الشهر التالي')}>›</button></div></div>
      <div className="agenda-calendar-grid">{weekdays.map((day, index) => <span className="agenda-weekday" key={`${day}-${index}`}>{day}</span>)}{dates.map((day, index) => {
        if (!day) return <span className="agenda-calendar-blank" key={`blank-${index}`} />
        const date = dateKey(new Date(month.getFullYear(), month.getMonth(), day))
        const dayLessons = lessons.filter((lesson) => slots[lesson.id]?.date === date)
        return <button className={`agenda-day${selectedDate === date ? ' selected' : ''}${dayLessons.length ? ' has-lessons' : ''}`} key={date} type="button" onClick={() => setSelectedDate(date)} aria-pressed={selectedDate === date} aria-label={`${day}${dayLessons.length ? `, ${dayLessons.length} ${phrase('lessons', 'دروس')}` : ''}`}><span>{day}</span>{dayLessons.length > 0 && <i aria-hidden="true">{dayLessons.length}</i>}</button>
      })}</div>
    </section>
    <section className="workspace-card agenda-day-card"><small>{phrase('Selected day', 'اليوم المحدد')}</small><h2>{dayTitle}</h2>{scheduled.length === 0 ? <div className="agenda-empty-day"><span aria-hidden="true">▦</span><p>{phrase('Nothing scheduled for this day yet.', 'لا توجد دروس مجدولة لهذا اليوم.')}</p></div> : <div className="agenda-day-lessons">{scheduled.sort((a, b) => (slots[a.id]?.time || '').localeCompare(slots[b.id]?.time || '')).map((lesson) => <article key={lesson.id}><time>{slots[lesson.id]?.time || phrase('Time not set', 'لم يُحدد الوقت')}</time><div><strong>{lesson.title}</strong><small>{lesson.courseTitle}</small></div></article>)}</div>}<a className="workspace-button" href="/instructor/lessons">{phrase('Manage lessons', 'إدارة الدروس')}</a></section>
    <section className="workspace-card agenda-planner-card"><div className="section-heading"><div><small>{phrase('Plan lessons', 'خطط للدروس')}</small><h2>{phrase('Course lesson schedule', 'جدول دروس الدورات')}</h2></div><span>{lessons.length} {phrase('lessons', 'دروس')}</span></div>{lessons.length === 0 ? <p>{phrase('Add a lesson to one of your courses and it will be available to schedule here.', 'أضف درساً إلى إحدى دوراتك ليظهر هنا وتتمكن من تحديد موعده.')}</p> : <div className="agenda-list">{lessons.map((lesson) => { const slot = slots[lesson.id] || {}; return <article className="agenda-item" key={lesson.id}><div className="agenda-lesson"><strong>{lesson.title}</strong><small>{lesson.courseTitle} · {phrase('Lesson', 'درس')} {lesson.order}</small></div><label><span>{phrase('Date', 'التاريخ')}</span><input type="date" value={slot.date || ''} onChange={(event) => onSlotChange(lesson.id, 'date', event.target.value)} /></label><label><span>{phrase('Time', 'الوقت')}</span><input type="time" value={slot.time || ''} onChange={(event) => onSlotChange(lesson.id, 'time', event.target.value)} /></label></article> })}</div>}</section>
  </div>
}

export default function WorkspacePage({ role, page }) {
  const { t, i18n: activeI18n } = useTranslation()
  const isAdmin = role === 'admin'
  const isArabic = activeI18n.resolvedLanguage === 'ar'
  const phrase = (en, ar) => isArabic ? ar : en
  const [authorized, setAuthorized] = useState(page === 'pending')
  const [account, setAccount] = useState(null)
  const [studentEnrollments, setStudentEnrollments] = useState([])
  const [studentLoading, setStudentLoading] = useState(page === 'students')
  const [studentError, setStudentError] = useState('')
  const [agendaLessons, setAgendaLessons] = useState([])
  const [agendaLoading, setAgendaLoading] = useState(page === 'agenda')
  const [agendaError, setAgendaError] = useState('')
  const [agendaSlots, setAgendaSlots] = useState({})
  useEffect(() => {
    if (page === 'pending') return undefined
    let active = true
    apiRequest('/api/v1/session').then((result) => {
      const session = apiData(result)
      if (!active) return
      if (session.role !== role) {
        window.location.replace(`/${role}/login`)
        return
      }
      if (role === 'instructor' && (session.approval_status !== 'approved' || session.status !== 'active')) {
        window.location.replace('/instructor/pending')
        return
      }
      if (role === 'instructor') setAccount(session)
      setAuthorized(true)
    }).catch(() => {
      if (active) window.location.replace(`/${role}/login`)
    })
    return () => { active = false }
  }, [page, role])
  useEffect(() => {
    if (isAdmin || page !== 'students' || !authorized) return undefined
    let active = true
    apiRequest('/api/v1/enrollments?per_page=100').then((result) => {
      if (active) setStudentEnrollments(apiData(result) || [])
    }).catch((requestError) => {
      if (active) setStudentError(requestError.message)
    }).finally(() => { if (active) setStudentLoading(false) })
    return () => { active = false }
  }, [authorized, isAdmin, page])
  useEffect(() => {
    if (isAdmin || page !== 'agenda' || !authorized || !account?.id) return undefined
    let active = true
    async function loadAgenda() {
      try {
        const courseResult = await apiRequest('/api/v1/courses?per_page=100&sort=date&direction=desc')
        const courses = apiData(courseResult) || []
        const lessonResults = await Promise.all(courses.map(async (course) => {
          const result = await apiRequest(`/api/v1/courses/${course.id}/lessons?per_page=100`)
          return (apiData(result) || []).map((lesson) => ({ ...lesson, courseTitle: course.title }))
        }))
        let savedSlots = {}
        try {
          const saved = window.localStorage.getItem(`watter.agenda.${account?.id}`)
          savedSlots = saved ? JSON.parse(saved) : {}
        } catch { /* Start with an empty plan if local storage is unavailable. */ }
        if (active) {
          setAgendaLessons(lessonResults.flat().sort((left, right) => Number(left.order) - Number(right.order)))
          setAgendaSlots(savedSlots)
        }
      } catch (requestError) {
        if (active) setAgendaError(requestError.message)
      } finally {
        if (active) setAgendaLoading(false)
      }
    }
    void loadAgenda()
    return () => { active = false }
  }, [account, authorized, isAdmin, page])
  function updateAgendaSlot(lessonId, field, value) {
    const next = { ...agendaSlots, [lessonId]: { ...agendaSlots[lessonId], [field]: value } }
    setAgendaSlots(next)
    try { window.localStorage.setItem(`watter.agenda.${account.id}`, JSON.stringify(next)) } catch { /* Keep the schedule for this view. */ }
  }
  const content = (isAdmin ? adminPages : instructorPages)[page] || (isAdmin ? adminPages.overview : instructorPages.overview)
  const nav = isAdmin ? adminNav : instructorNav
  const instructorContent = {
    overview: [phrase('Your teaching studio.', 'استوديو التدريس الخاص بك.'), phrase('Here’s how your courses are performing.', 'إليك أداء دوراتك.')],
    students: [phrase('Student progress', 'تقدم الطلاب'), phrase('Review learner activity across your courses.', 'تابع نشاط المتعلمين في دوراتك.')],
    agenda: [phrase('Teaching agenda', 'الجدول التعليمي'), phrase('Plan and review lessons across your courses.', 'خطط لدروسك وتابعها في جميع دوراتك.')],
    analytics: [phrase('Measure the learning.', 'تابع نتائج التعلم.'), phrase('Enrollment, completion, and student outcomes for the last 30 days.', 'التسجيل والإكمال ونتائج الطلاب خلال آخر 30 يوماً.')],
    pending: [phrase('You’re in the queue.', 'طلبك قيد المراجعة.'), phrase('Your instructor application is awaiting an admin review.', 'طلبك للانضمام كمدرّس بانتظار مراجعة الإدارة.')],
  }[page]
  const table = !isAdmin && page === 'students' ? {
    heading: phrase('Student enrollments', 'تسجيلات الطلاب'), columns: [phrase('Student', 'الطالب'), phrase('Course', 'الدورة'), phrase('Enrolled', 'تاريخ التسجيل'), phrase('Status', 'الحالة')],
    rows: studentEnrollments.map((enrollment) => [enrollment.user?.name || '—', enrollment.course?.title || '—', enrollment.enrolled_at ? new Intl.DateTimeFormat(isArabic ? 'ar' : 'en', { dateStyle: 'medium' }).format(new Date(enrollment.enrolled_at)) : '—', t(`status_${enrollment.status}`, { defaultValue: enrollment.status })]),
  } : datasets[page]
  const dateLabel = new Intl.DateTimeFormat(isArabic ? 'ar' : 'en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(2026, 11, 17))
  if (!authorized) return <main className="workspace-loading" role="status">Loading workspace…</main>
  return <div className={`workspace-shell${isAdmin ? '' : ' instructor-layout'}`}>
      {isAdmin ? <aside className="workspace-sidebar">
      <a className="workspace-brand" href="/"><span>♫</span> WATTAR <small lang="ar">وتّر</small></a>
      <p>{isAdmin ? 'Admin workspace' : 'Instructor workspace'}</p>
      <nav>{nav.map(([label, href, icon]) => <a className={(href === `/${role}` ? page === 'overview' : href.endsWith(`/${page}`) || (page === 'overview' && href === '/admin' && isAdmin)) ? 'active' : ''} href={href} key={href}><span>{icon}</span>{label}</a>)}</nav>
      <div className="workspace-account"><small>Signed in as</small><strong>{isAdmin ? 'Platform admin' : 'Instructor'}</strong><SignOutButton role={role} /></div>
      </aside> : <InstructorSidebar account={account} />}
    <main className="workspace-main">
      {!isAdmin && <InstructorSettingsBar />}
      <header className="workspace-topbar"><span>{isAdmin ? 'Admin' : t('instructorWorkspace')} / {isAdmin ? content.crumb : t(page === 'overview' ? 'dashboard' : page)}</span><a className="workspace-brand compact" href="/"><span className="workspace-wave-mark"><i /><i /><i /><i /></span> {isAdmin ? 'WATTAR' : t('brand')}</a><span>{dateLabel}</span>{!isAdmin && <><InstructorHeaderTools controlsOnly /><InstructorThemeToggle /><SignOutButton role="instructor" /></>}<a className="workspace-mode" href={isAdmin ? '/instructor' : '/admin'}>{isAdmin ? 'Instructor view ↗' : `${t('adminDashboard')} ↗`}</a></header>
      <div className="workspace-content">
        <div className="workspace-heading"><div><small>{isAdmin ? content.crumb : t(page === 'overview' ? 'dashboard' : page)} / {isAdmin ? 'Admin' : t('instructorWorkspace')}</small><h1>{!isAdmin && instructorContent ? instructorContent[0] : content.title}</h1><p>{!isAdmin && instructorContent ? instructorContent[1] : content.subtitle}</p></div>{page === 'overview' && <a className="workspace-button primary" href={isAdmin ? '/admin/approvals' : '/instructor/courses'}>{isAdmin ? 'Review approvals →' : t('editCourse')}</a>}</div>
        {page === 'overview' && isAdmin && <>
          <Stats items={[["Active users", '4,821', '↑ 9% vs. last month'], ['Instructor applications', '7', '3 submitted this week'], ['Net sales', '$12,480', '↑ 12% vs. last month'], ['Open flags', '4', '2 need attention today']]} />
          <div className="workspace-columns"><Chart title="Net course revenue" values={[37,63,58,88,78,116]} labels={['Nov 12','Nov 19','Nov 26','Dec 03','Dec 10','Dec 17']} /><section className="workspace-card"><small>Operations queue</small><h2>Needs review</h2><p>Nadia Faris · instructor application</p><a className="workspace-button" href="/admin/approvals">Review application ↗</a><p>4 flagged course reviews</p><a className="workspace-button" href="/admin/moderation">Open moderation</a></section></div>
          <DataTable data={{ heading: 'Recent transactions', columns: ['Order','Course','Amount','Method','Status'], rows: [['WT-1048','Piano Foundations','$39.00','Stripe','Paid'],['WT-1047','Beatmaking 101','$42.00','PayPal','Paid']] }} />
        </>}
        {page === 'overview' && !isAdmin && <>
          <Stats items={[[phrase('Active learners','المتعلمون النشطون'),'284',phrase('↑ 18% vs. last month','↑ 18٪ مقارنة بالشهر الماضي')],[phrase('Course completion','إكمال الدورات'),'71%',phrase('↑ 6 percentage points','↑ 6 نقاط مئوية')],[phrase('Average rating','متوسط التقييم'),'4.9',phrase('86 verified reviews','86 تقييماً موثقاً')],[phrase('Your lessons','دروسك'),'—',phrase('Review your teaching agenda','راجع جدولك التعليمي')]]} />
          <div className="workspace-columns"><Chart period={phrase('Last 7 days','آخر 7 أيام')} title={phrase('Course enrollments','التسجيل في الدورات')} values={[39,66,52,74,87,70,111]} labels={isArabic ? ['الجمعة','السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس'] : ['Fri','Sat','Sun','Mon','Tue','Wed','Thu']} /><section className="workspace-card"><small>{phrase('Teaching agenda','الجدول التعليمي')}</small><h2>{phrase('Plan your next lessons','خطط لدروسك القادمة')}</h2><p>{phrase('Review lesson videos, materials and quizzes across your courses.','راجع فيديوهات الدروس وموادها واختباراتها في دوراتك.')}</p><a className="workspace-button primary" href="/instructor/agenda">{phrase('Open agenda','افتح الجدول')}</a></section></div>
          <DataTable data={{ heading: phrase('Your courses','دوراتك'), columns: [phrase('Course','الدورة'),phrase('Enrolled','المسجلون'),phrase('Completion','الإكمال'),phrase('Status','الحالة')], rows: [[phrase('Piano Foundations','أساسيات البيانو'),'186','74%',phrase('Published','منشورة')],[phrase('Sight-reading for Beginners','قراءة النوتة للمبتدئين'),'98','65%',phrase('Published','منشورة')]] }} />
        </>}
        {table && <>{studentError && <div className="error-panel" role="alert">{studentError} <a href="/instructor/students">{t('tryAgain')}</a></div>}{studentLoading ? <div className="workspace-card" role="status">{t('loadingStudents')}</div> : <DataTable data={table} emptyMessage={page === 'students' ? phrase('No student enrollments yet.', 'لا توجد تسجيلات طلاب بعد.') : t('noRecords')} />}</>}
        {!isAdmin && page === 'agenda' && <><div className="workspace-heading"><div><small>{t('agenda')} / {t('instructorWorkspace')}</small><h1>{phrase('Your teaching agenda', 'جدولك التعليمي')}</h1><p>{phrase('Schedule lessons and keep your teaching week organized.', 'حدد مواعيد دروسك ونظّم أسبوعك التعليمي.')}</p></div></div>{agendaError && <p className="error-panel" role="alert">{agendaError}</p>}{agendaLoading ? <div className="workspace-card" role="status">{phrase('Loading your teaching agenda…', 'جارٍ تحميل جدولك التعليمي…')}</div> : <InstructorAgenda lessons={agendaLessons} slots={agendaSlots} onSlotChange={updateAgendaSlot} isArabic={isArabic} />}</>}
        {page === 'analytics' && <><Stats items={[[phrase('New enrollments','تسجيلات جديدة'),'84','↑ 12%'],[phrase('Active learners','المتعلمون النشطون'),'284','↑ 18%'],[phrase('Pass rate','نسبة النجاح'),'86%',phrase('↑ 4 pts','↑ 4 نقاط')],[phrase('Watch hours','ساعات المشاهدة'),'312','↑ 27 h']]} /><Chart title={phrase('Enrollments over time','التسجيلات بمرور الوقت')} values={[45,72,59,91,118]} labels={['Nov 19','Nov 26','Dec 03','Dec 10','Dec 17']} /></>}
        {page === 'pending' && <section className="workspace-card workspace-pending"><small>{phrase('Pending review · APP-0248','قيد المراجعة · APP-0248')}</small><h2>{phrase('Nadia Faris','نادية فارس')}</h2><p>{phrase('Classical piano · submitted Dec 17, 2026','بيانو كلاسيكي · أُرسل في 17 ديسمبر 2026')}</p><a className="workspace-button primary" href="/instructor/login">{t('signIn')}</a></section>}
      </div>
    </main>
  </div>
}
