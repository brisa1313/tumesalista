import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useUi } from '../../context/UiContext'

export default function Toast() {
  const { toast, dispatch } = useUi()
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => dispatch({ type: 'cerrarToast' }), 4000)
    return () => clearTimeout(t)
  }, [toast, dispatch])
  if (!toast) return null
  return createPortal(<div key={toast.id} className={`toast toast--${toast.tipo}`} role="status">{toast.texto}</div>, document.body)
}
