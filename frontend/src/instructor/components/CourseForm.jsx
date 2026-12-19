import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDispatch, useSelector } from 'react-redux'
import { apiData, apiRequest } from '../../api/client'
import { adminRecordChanged } from '../../admin/adminSlice'
import { courseCreated, courseUpdated } from '../../courses/coursesSlice'
import { fetchInstructorDashboard } from '../instructorSlice'
import { clearCourseFormContext, setCourseFormSaving, setCourseWorkspaceEditing, updateCourseWorkspace } from '../../ui/uiSlice'
import i18n from '../../i18n'

function newCourse() {
  return { title: '', category_id: '', description: '', price: '0', currency: 'JOD', level: 'beginner', thumbnail: '', content_locale: i18n.resolvedLanguage?.startsWith('en') ? 'en' : 'ar' }
}

export default function CourseForm() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const formContext = useSelector((state) => state.ui.courseFormContext)
  const workspace = useSelector((state) => state.ui.courseWorkspace)
  const categories = formContext?.categories || workspace?.categories || []
  const initialValue = formContext?.initialValue || (workspace?.editingCourse ? workspace.course : null)
  const [course, setCourse] = useState(() => {
    if (!initialValue) return newCourse()
    const sourceLocale = initialValue.source_locale || 'ar'
    return {
      ...newCourse(),
      ...initialValue,
      title: initialValue[`title_${sourceLocale}`] || initialValue.title,
      description: initialValue[`description_${sourceLocale}`] || initialValue.description,
      category_id: String(initialValue.category_id),
      content_locale: sourceLocale,
    }
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [createdCourse, setCreatedCourse] = useState(null)

  function update(field, value) {
    setCourse((current) => ({ ...current, [field]: value }))
  }

  function closeForm(saved = null) {
    if (saved) commit(saved)
    dispatch(clearCourseFormContext())
    if (workspace?.editingCourse) dispatch(setCourseWorkspaceEditing(false))
  }

  function commit(saved) {
    dispatch(updateCourseWorkspace(saved))
    if (workspace?.source === 'admin') dispatch(adminRecordChanged({ resource: 'courses', item: saved }))
    else if (initialValue) dispatch(courseUpdated(saved))
    else dispatch(courseCreated(saved))
  }

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSaving(true)
    dispatch(setCourseFormSaving(true))
    try {
      const existingId = initialValue?.id || createdCourse?.id
      let saved = apiData(await apiRequest(existingId ? `/api/v1/courses/${existingId}` : '/api/v1/courses', {
        method: existingId ? 'PATCH' : 'POST',
        body: {
          title: course.title,
          category_id: Number(course.category_id),
          description: course.description,
          price: Number(course.price),
          currency: course.currency,
          level: course.level,
          content_locale: course.content_locale,
        },
      }))
      if (!initialValue) setCreatedCourse(saved)
      if (thumbnailFile) {
        const form = new FormData()
        form.append('thumbnail', thumbnailFile)
        const upload = apiData(await apiRequest(`/api/v1/courses/${saved.id}/thumbnail`, { method: 'POST', body: form }))
        saved = { ...saved, thumbnail: upload.url }
        setThumbnailFile(null)
      }
      commit(saved)
      if (!initialValue && formContext?.source === 'dashboard') void dispatch(fetchInstructorDashboard())
      closeForm()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
      dispatch(setCourseFormSaving(false))
    }
  }

  return (
    <form className="form-card" id="course-form" onSubmit={submit}>
      <div className="form-heading">
        <div><p className="eyebrow">{t('courseDetails')}</p><h3>{t(initialValue ? 'editCourse' : 'newCourse')}</h3></div>
        <button className="icon-button" type="button" disabled={saving} onClick={() => closeForm(createdCourse)} aria-label={t('close')}>×</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-grid">
        <label className="field field-wide">
          <span>{t('courseTitle')}</span>
          <input required maxLength="255" value={course.title}
            onChange={(event) => update('title', event.target.value)}
            placeholder={t('courseTitlePlaceholder')} />
        </label>
        <label className="field">
          <span>{t('instrumentCategory')}</span>
          <select required value={course.category_id} onChange={(event) => update('category_id', event.target.value)}>
            <option value="">{t('chooseCategory')}</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>{t('difficulty')}</span>
          <select value={course.level} onChange={(event) => update('level', event.target.value)}>
            <option value="beginner">{t('beginner')}</option>
            <option value="intermediate">{t('intermediate')}</option>
            <option value="advanced">{t('advanced')}</option>
          </select>
        </label>
        {!initialValue && (
          <label className="field">
            <span>{t('courseContentLanguage')}</span>
            <select disabled={Boolean(createdCourse)} value={course.content_locale}
              onChange={(event) => update('content_locale', event.target.value)}>
              <option value="ar">{t('arabicLanguage')}</option>
              <option value="en">{t('englishLanguage')}</option>
            </select>
          </label>
        )}
        <label className="field">
          <span>{t('price')}</span>
          <div className="input-with-suffix">
            <input required min="0" step="0.01" type="number" value={course.price}
              onChange={(event) => update('price', event.target.value)} />
            <span>{course.currency}</span>
          </div>
        </label>
        <label className="field">
          <span>{t('currency')}</span>
          <select value={course.currency} onChange={(event) => update('currency', event.target.value)}>
            <option>JOD</option>
            <option>USD</option>
            <option>EUR</option>
          </select>
        </label>
        <label className="field field-wide">
          <span>{t('courseThumbnail')}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp"
            onChange={(event) => setThumbnailFile(event.target.files?.[0] || null)} />
          {course.thumbnail && <small>{t('thumbnailAlreadyUploaded')}</small>}
        </label>
        <label className="field field-wide">
          <span>{t('description')}</span>
          <textarea required rows="4" value={course.description}
            onChange={(event) => update('description', event.target.value)}
            placeholder={t('courseDescriptionPlaceholder')} />
        </label>
      </div>
      {createdCourse && <p className="muted-note">{t('courseDraftAlreadySaved')}</p>}
      <div className="form-footer"><span className="muted-note">{!initialValue && t('courseSavedAsDraft')}</span><button className="button button-primary" type="submit" disabled={saving}>{saving ? t('saving') : t(initialValue ? 'saveChanges' : 'saveCourse')}</button></div>
    </form>
  )
}
