import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { apiData, apiRequest } from '../../api/client'

export default function MaterialManager() {
  const { t } = useTranslation()
  const lesson = useSelector((state) => state.ui.courseWorkspace?.lessons?.find((item) => item.id === state.ui.materialLessonId))
  const [materials, setMaterials] = useState([])
  const [title, setTitle] = useState('')
  const [type, setType] = useState('document')
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadMaterials = useCallback(async () => {
    if (!lesson) return
    try {
      const result = await apiRequest(`/api/v1/lessons/${lesson.id}/materials`)
      setMaterials(apiData(result) || [])
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [lesson])

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadMaterials() }, 0)
    return () => window.clearTimeout(timer)
  }, [loadMaterials])

  async function upload(event) {
    event.preventDefault()
    if (!file || !lesson) return
    const form = event.currentTarget
    setSaving(true)
    setError('')
    try {
      const body = new FormData()
      body.append('title', title || file.name)
      body.append('material_type', type)
      body.append('file', file)
      const material = apiData(await apiRequest(`/api/v1/lessons/${lesson.id}/materials`, { method: 'POST', body }))
      setMaterials((current) => [...current, material])
      setTitle('')
      setFile(null)
      form.reset()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function updateMaterial(material, titleValue) {
    if (!lesson) return
    try {
      const updated = apiData(await apiRequest(`/api/v1/materials/${material.id}`, { method: 'PATCH', body: { title: titleValue } }))
      setMaterials((current) => current.map((item) => item.id === material.id ? { ...item, ...updated } : item))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function removeMaterial(material) {
    if (!lesson) return
    if (!window.confirm(t('confirmDeleteMaterial'))) return
    try {
      await apiRequest(`/api/v1/materials/${material.id}`, { method: 'DELETE' })
      setMaterials((current) => current.filter((item) => item.id !== material.id))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  if (!lesson) return null

  return (
      <div className="nested-panel">
      <h4>{t('lessonMaterials')}</h4>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? <p className="muted-note">{t('loadingMaterials')}</p> : materials.length === 0 ? <p className="muted-note">{t('noMaterialsYet')}</p> : <div className="material-list">{materials.map((material) => <div className="material-item" key={material.id}><span className="material-type">{t(`material_${material.material_type}`, { defaultValue: material.material_type })}</span><input aria-label={t('materialTitle')} defaultValue={material.title} onBlur={(event) => { if (event.target.value !== material.title) void updateMaterial(material, event.target.value) }} /><a href={`/api/v1/materials/${material.id}/download`}>{t('openMaterial')}</a><button className="text-button danger-text" type="button" onClick={() => void removeMaterial(material)}>{t('delete')}</button></div>)}</div>}
      <form className="material-upload" onSubmit={upload}><label className="field"><span>{t('materialTitle')}</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t('optionalMaterialTitle')} /></label><label className="field"><span>{t('materialType')}</span><select value={type} onChange={(event) => setType(event.target.value)}><option value="document">{t('material_document')}</option><option value="pdf">PDF</option><option value="audio">{t('material_audio')}</option><option value="image">{t('material_image')}</option></select></label><label className="field"><span>{t('chooseFile')}</span><input required type="file" onChange={(event) => setFile(event.target.files?.[0] || null)} /></label><button className="button button-primary" type="submit" disabled={saving || !file}>{saving ? t('uploading') : t('uploadMaterial')}</button></form>
    </div>
  )
}
