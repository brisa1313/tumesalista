import { useEffect, useState, useCallback } from 'react'
import { api } from '../api/endpoints'

// Ocupación de un restaurante en una fecha (turnos, mesas tomadas y bloqueos, sin datos personales)
export function useOcupacion(restauranteId, fecha) {
  const [datos, setDatos] = useState({ turnos: [], ocupadas: [], bloqueos: [] })
  const [cargando, setCargando] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!restauranteId || !fecha) return
    let vigente = true // evita pintar una respuesta vieja si el usuario cambió de fecha rápido
    setCargando(true)
    api.ocupacion(restauranteId, fecha)
      .then((d) => { if (vigente) setDatos(d) })
      .catch(() => { if (vigente) setDatos({ turnos: [], ocupadas: [], bloqueos: [] }) })
      .finally(() => { if (vigente) setCargando(false) })
    return () => { vigente = false }
  }, [restauranteId, fecha, version])

  const recargar = useCallback(() => setVersion((v) => v + 1), [])
  return { ...datos, cargando, recargar }
}
