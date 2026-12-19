import { useEffect } from 'react'

export function useCourseModalBehavior(onClose, busy, active) {
  useEffect(() => {
    if (!active) return undefined
    const previousFocus = document.activeElement
    document.querySelector('.course-management-modal .modal-panel input, .course-management-modal .modal-panel select, .course-management-modal .modal-panel textarea, .course-management-modal .modal-panel button')?.focus()
    return () => previousFocus?.focus()
  }, [active])

  useEffect(() => {
    if (!active) return undefined
    function handleKey(event) {
      if (event.key === 'Escape' && !busy) onClose()
      if (event.key !== 'Tab') return
      const controls = document.querySelector('.course-management-modal .modal-panel')?.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')
      if (!controls?.length) return
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [active, busy, onClose])
}

export function renderCourseModal(title, content, onClose, busy) {
  return <div className="modal-backdrop course-management-modal" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}>
    <div className="modal-panel wide-modal" role="dialog" aria-modal="true" aria-label={title}>{content}</div>
  </div>
}
