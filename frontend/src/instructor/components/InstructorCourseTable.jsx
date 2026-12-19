import { useTranslation } from 'react-i18next'
import { formatArabicCurrency } from '../../utils/formatArabicCurrency'

export default function InstructorCourseTable({ courses, mode, onManage, onEdit, onDelete }) {
  const { t } = useTranslation()
  const actionLabel = mode === 'lessons'
    ? t('viewLessons')
    : mode === 'quizzes' ? t('createQuiz') : t('manageCourse')

  return (
    <div className="table-wrap instructor-course-table-wrap">
      <table className="dashboard-table instructor-course-table">
        <thead>
          <tr>
            <th scope="col">{t('course')}</th>
            <th scope="col">{t('instrumentCategory')}</th>
            <th scope="col">{t('difficulty')}</th>
            <th scope="col">{t('courseLessons')}</th>
            <th scope="col">{t('students')}</th>
            <th scope="col">{t('courseStatus')}</th>
            <th scope="col">{t('price')}</th>
            <th scope="col">{t('actions')}</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course) => {
            const editable = ['draft', 'rejected'].includes(course.status)
            const deletable = ['draft', 'rejected', 'archived'].includes(course.status) && !course.enrollments_count
            return (
              <tr key={course.id}>
                <td className="instructor-course-name"><strong>{course.title}</strong><small>{course.description}</small></td>
                <td>{course.category?.name || t('musicCourse')}</td>
                <td>{t(`level_${course.level}`, { defaultValue: course.level })}</td>
                <td>{course.lessons_count ?? 0}</td>
                <td>{course.enrollments_count ?? 0}</td>
                <td><span className={`status-pill status-${course.status}`}>{t(`status_${course.status}`, { defaultValue: course.status })}</span></td>
                <td>{Number(course.price) === 0 ? t('free') : formatArabicCurrency(course.price, course.currency)}</td>
                <td>
                  <div className="instructor-table-actions">
                    <button className="button button-soft" type="button" onClick={() => onManage(course)}>{actionLabel}</button>
                    {mode === 'courses' && editable && <button className="button button-outline" type="button" onClick={() => onEdit(course)}>{t('editCourse')}</button>}
                    {mode === 'courses' && deletable && <button className="button button-reject" type="button" onClick={() => onDelete(course)}>{t('deleteCourse')}</button>}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
