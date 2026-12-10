import { useEffect, useState } from 'react'
import { alMedir, ultimaRespuesta } from '../../api/cliente'
import { reiniciarDemo } from '../../api/demo/servidor'
import { API_URL } from '../../config'

// Pie de página: a qué servidor está conectada la app y cuánto tardó la última respuesta.
// En modo demostración (Vercel) muestra un aviso discreto y el botón para volver a los datos iniciales.
export default function EstadoApi() {
  const [m, setM] = useState(ultimaRespuesta())
  useEffect(() => alMedir(setM), [])
  if (!m) return null
  const api = m.modo === 'api'

  const reiniciar = () => {
    if (!window.confirm('¿Volver a los datos iniciales de la demostración? Se borrarán las reservas hechas en este navegador.')) return
    reiniciarDemo()
    try { sessionStorage.clear() } catch { /* noop */ }
    window.location.hash = '#/'
    window.location.reload()
  }

  return (
    <p className={`estado-api ${api ? 'estado-api--ok' : ''}`} title={api ? API_URL : 'Servidor simulado en el navegador'}>
      <span className="estado-api__punto" />
      {api ? 'Conectado a la API de Laravel' : 'Modo demostración: datos simulados en este navegador'} · última respuesta: {m.metodo} {m.ruta} en <b>{m.ms} ms</b>
      {!api && <button type="button" className="estado-api__btn" onClick={reiniciar}>Reiniciar datos</button>}
    </p>
  )
}
