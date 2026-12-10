// Utilidades de fecha y hora (formato ISO YYYY-MM-DD y HH:MM)
export const aMinutos = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
export const aHora = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
export const isoDia = (d) => {
  const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10)
}
export const hoyISO = () => isoDia(new Date())
export const sumarDias = (iso, n) => isoDia(new Date(iso + 'T12:00').getTime() + n * 864e5)
// 1 = lunes ... 7 = domingo (igual que la API)
export const diaSemana = (iso) => ((new Date(iso + 'T12:00').getDay() + 6) % 7) + 1
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1)
export const formatoLargo = (iso) =>
  cap(new Date(iso + 'T12:00').toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }))
export const formatoCorto = (iso) =>
  new Date(iso + 'T12:00').toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' })
export const soles = (n) => `S/ ${Number(n).toFixed(2)}`
export const NOMBRE_DIA = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
