import { useUi } from '../../context/UiContext'
import { reiniciarDemo } from '../../api/demo/servidor'

// Avisa cuando la app funciona con datos de demostración (sin la API de Laravel).
// "Reiniciar" deja los datos como al inicio: útil entre un participante y otro en las pruebas de usabilidad.
export default function BannerModo() {
  const { modo } = useUi()
  if (modo !== 'demo') return null
  const reiniciar = () => {
    if (!window.confirm('¿Volver a los datos iniciales de la demostración? Se borrarán las reservas hechas en este navegador.')) return
    reiniciarDemo()
    try { sessionStorage.clear() } catch { /* noop */ }
    window.location.hash = '#/'
    window.location.reload()
  }
  return (
    <div className="banner-modo" role="note">
      Modo demostración: los datos se guardan solo en este navegador.
      <button type="button" className="banner-modo__btn" onClick={reiniciar}>Reiniciar datos</button>
    </div>
  )
}
