import { NOMBRE_DIA } from '../../utils/fechas'

// Horario de atención en texto corto (usado en tarjetas y en la cabecera del restaurante)
export function horarioCorto(horario = []) {
  const abiertos = horario.filter((h) => h.abierto)
  if (!abiertos.length) return 'Cerrado temporalmente'
  const mismo = abiertos.every((h) => h.apertura === abiertos[0].apertura && h.cierre === abiertos[0].cierre)
  const dias = abiertos.length === 7 ? 'Lun a Dom' : abiertos.length === 6 && !abiertos.some((h) => h.dia === 7) ? 'Lun a Sáb'
    : abiertos.length === 6 && !abiertos.some((h) => h.dia === 1) ? 'Mar a Dom' : abiertos.map((h) => NOMBRE_DIA[h.dia].slice(0, 3)).join(', ')
  return mismo ? `${dias} · ${abiertos[0].apertura} – ${abiertos[0].cierre}` : `${dias} · horario variable`
}
