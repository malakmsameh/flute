import { useEffect, useRef } from 'react'

export default function CourseModal({ title, onClose, busy = false, children }) {
  const panel = useRef(null)

  useEffect(() => {
    const previousFocus = document.activeElement
    panel.current?.querySelector('input, select, textarea, button')?.focus()
    return () => previousFocus?.focus()
  }, [])

  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape' && !busy) onClose()
      if (event.key !== 'Tab') return
      const controls = panel.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')
      if (!controls?.length) return
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose, busy])

  return (
    <div className="modal-backdrop" role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}>
      <div ref={panel} className="modal-panel wide-modal" role="dialog" aria-modal="true" aria-label={title}>
        {children}
      </div>
    </div>
  )
}
