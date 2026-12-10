import { useEffect, useRef } from 'react'

// Ejecuta una función cada `ms` milisegundos mientras la pestaña está visible (actualización en tiempo real)
export function usePolling(fn, ms, activo = true) {
  const ref = useRef(fn)
  useEffect(() => { ref.current = fn }, [fn])
  useEffect(() => {
    if (!activo) return
    const tick = () => { if (document.visibilityState === 'visible') ref.current() }
    const id = setInterval(tick, ms)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [ms, activo])
}
