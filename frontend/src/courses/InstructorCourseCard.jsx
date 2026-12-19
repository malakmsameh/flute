import { useTranslation } from 'react-i18next'
import { formatArabicCurrency } from '../utils/formatArabicCurrency'

export default function InstructorCourseCard({ course, mode, onManage, onEdit, onDelete }) {
  const { t } = useTranslation()
  const actionLabel = mode === 'lessons'
    ? t('viewLessons')
    : mode === 'quizzes' ? t('createQuiz') : t('manageCourse')

  const artwork = course.thumbnail
    ? { backgroundImage: `linear-gradient(0deg, rgb(0 31 52 / 62%), transparent), url("${course.thumbnail}")` }
    : undefined
  const editable = ['draft', 'rejected'].includes(course.status)
  const deletable = ['draft', 'rejected', 'archived'].includes(course.status) && !course.enrollments_count

  return (
    <article className="course-card">
      <div className="course-art" style={artwork}>
        <span className="course-category">{course.category?.name || t('musicCourse')}</span>
        <span className={`status-pill status-${course.status}`}>
          {t(`status_${course.status}`, { defaultValue: course.status })}
        </span>
        {!course.thumbnail && <span className="course-note" aria-hidden="true">♫</span>}
      </div>
      <div className="course-card-body">
        <div className="course-meta">
          <span>{t(`level_${course.level}`, { defaultValue: course.level })}</span>
          <span>{Number(course.price) === 0 ? t('free') : formatArabicCurrency(course.price, course.currency)}</span>
        </div>
        <h3>{course.title}</h3>
        <p className="course-description">{course.description}</p>
        <div className="course-card-footer">
          <span className="course-lessons">♬ {course.lessons_count ?? '—'} {t('lessons')}</span>
          <button className="button button-soft" type="button" onClick={() => onManage(course)}>
            {actionLabel}
          </button>
        </div>
        {mode === 'courses' && (editable || deletable) && (
          <div className="course-card-actions">
            {editable && <button className="text-button" type="button" onClick={() => onEdit(course)}>{t('editCourse')}</button>}
            {deletable && <button className="text-button danger-text" type="button" onClick={() => onDelete(course)}>{t('deleteCourse')}</button>}
          </div>
        )}
      </div>
    </article>
  )
}
