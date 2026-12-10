import { hoyISO } from './fechas'

// Texto sin tildes ni mayúsculas, para que "perez" encuentre "Pérez"
export const normalizar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/**
 * Busca reservas en TODAS las fechas por nombre, apellido, DNI, celular o código (#123).
 * Cada palabra debe aparecer (ej. "ana paz"). Primero las próximas (de la más cercana a la más lejana), luego las pasadas.
 */
export function buscarReservas(reservas, texto, { soloProximas = true } = {}) {
  const palabras = normalizar(texto).replace(/^#/, '').split(/\s+/).filter(Boolean)
  if (!palabras.length) return []
  const hoy = hoyISO()
  const activas = ['pendiente', 'confirmada']
  return reservas
    .filter((r) => {
      const ficha = normalizar(`${r.nombres} ${r.apellidos} ${r.dni} ${r.celular} ${r.id}`)
      return palabras.every((p) => ficha.includes(p))
    })
    .filter((r) => !soloProximas || (r.fecha >= hoy && activas.includes(r.estado)))
    .sort((a, b) => {
      const fa = a.fecha >= hoy, fb = b.fecha >= hoy
      if (fa !== fb) return fa ? -1 : 1
      const k = `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`)
      return fa ? k : -k
    })
}
