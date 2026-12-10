import { useEffect, useState } from 'react'
import { alMedir, ultimaRespuesta } from '../../api/cliente'
import { API_URL } from '../../config'

// Muestra a qué servidor está conectada la app y cuánto tardó la última respuesta
export default function EstadoApi() {
  const [m, setM] = useState(ultimaRespuesta())
  useEffect(() => alMedir(setM), [])
  if (!m) return null
  const api = m.modo === 'api'
  return (
    <p className={`estado-api ${api ? 'estado-api--ok' : ''}`} title={api ? API_URL : 'Servidor simulado en el navegador'}>
      <span className="estado-api__punto" />
      {api ? 'Conectado a la API de Laravel' : 'Modo demostración (datos simulados)'} · última respuesta: {m.metodo} {m.ruta} en <b>{m.ms} ms</b>
    </p>
  )
}
