import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

// Ventana emergente reutilizable: se cierra con Escape o clic fuera y bloquea el scroll de fondo.
// Se dibuja con un portal directamente en <body> para que ningún contenedor (encabezado fijo, animaciones) la recorte.
export default function Modal({ abierto, titulo, onCerrar, children, acciones, ancho }) {
  const ref = useRef(null)
  const cerrarRef = useRef(onCerrar)
  useEffect(() => { cerrarRef.current = onCerrar }, [onCerrar])

  // Solo depende de `abierto`: si dependiera de onCerrar, el foco volvería al diálogo en cada tecla
  useEffect(() => {
    if (!abierto) return
    const previo = document.activeElement
    const alTeclear = (e) => { if (e.key === 'Escape') cerrarRef.current() }
    document.addEventListener('keydown', alTeclear)
    document.body.style.overflow = 'hidden'
    ref.current?.focus({ preventScroll: true })
    return () => { document.removeEventListener('keydown', alTeclear); document.body.style.overflow = ''; previo?.focus?.({ preventScroll: true }) }
  }, [abierto])

  if (!abierto) return null
  return createPortal(
    <div className="modal__fondo" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar() }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo" tabIndex={-1} ref={ref} style={ancho ? { maxWidth: ancho } : undefined}>
        <button className="modal__x" onClick={onCerrar} aria-label="Cerrar">×</button>
        <h2 id="modal-titulo" className="modal__titulo">{titulo}</h2>
        <div className="modal__cuerpo">{children}</div>
        {acciones && <div className="modal__acciones">{acciones}</div>}
      </div>
    </div>,
    document.body
  )
}
