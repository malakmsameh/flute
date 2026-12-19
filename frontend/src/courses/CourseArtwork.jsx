const instrumentFamilies = {
  piano: 'keys', keyboard: 'keys', qanun: 'keys',
  guitar: 'strings', oud: 'strings', violin: 'strings', cello: 'strings',
  drums: 'rhythm', drum: 'rhythm', tabla: 'rhythm', riq: 'rhythm', daf: 'rhythm',
  theory: 'theory',
}

function getFamily(category) {
  const categorySlug = String(category?.slug || category?.name_en || category?.name || '').toLowerCase()
  const match = Object.keys(instrumentFamilies).find((name) => categorySlug.includes(name))
  return instrumentFamilies[match] || 'strings'
}

export default function CourseArtwork({ course, className = '' }) {
  const category = course.category || {}
  const categoryName = category.name || category.name_ar || category.name_en || ''

  return (
    <div className={`wattar-course-art art-${getFamily(category)} ${className}`} aria-hidden="true">
      <span className="wattar-art-lines" />
      <span className="wattar-art-pattern" />
      <span className="wattar-art-label">{categoryName}</span>
    </div>
  )
}
