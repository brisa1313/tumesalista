import { useState, useEffect, memo } from 'react'
import { isoDia, hoyISO, diaSemana } from '../../utils/fechas'

const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

// Calendario mensual reutilizable. conteo = { 'YYYY-MM-DD': n }; diasCerrados = [1..7] que el restaurante no atiende
function Calendario({ seleccion, onSelect, conteo = {}, bloquearPasado = false, diasCerrados = [] }) {
  const [mes, setMes] = useState(() => new Date(seleccion + 'T12:00'))

  // Si la fecha seleccionada cambia de mes desde fuera, el calendario la sigue
  useEffect(() => {
    const s = new Date(seleccion + 'T12:00')
    setMes((m) => (s.getMonth() !== m.getMonth() || s.getFullYear() !== m.getFullYear() ? s : m))
  }, [seleccion])

  const año = mes.getFullYear(), m = mes.getMonth()
  const offset = (new Date(año, m, 1).getDay() + 6) % 7
  const totalDias = new Date(año, m + 1, 0).getDate()
  const celdas = [...Array(offset).fill(null), ...Array.from({ length: totalDias }, (_, i) => i + 1)]
  const hoy = hoyISO()
  const titulo = mes.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' })

  return (
    <div className="cal">
      <div className="cal__top">
        <button type="button" className="icon-btn" onClick={() => setMes(new Date(año, m - 1, 1))} aria-label="Mes anterior">‹</button>
        <strong className="cal__mes">{titulo[0].toUpperCase() + titulo.slice(1)}</strong>
        <button type="button" className="icon-btn" onClick={() => setMes(new Date(año, m + 1, 1))} aria-label="Mes siguiente">›</button>
      </div>
      <div className="cal__grid">
        {DIAS.map((d, i) => <span key={i} className="cal__dow">{d}</span>)}
        {celdas.map((d, i) => {
          if (!d) return <span key={i} />
          const iso = isoDia(new Date(año, m, d))
          const cerrado = diasCerrados.includes(diaSemana(iso))
          const deshab = (bloquearPasado && iso < hoy) || cerrado
          const n = conteo[iso] || 0
          return (
            <button type="button" key={i} disabled={deshab} onClick={() => onSelect(iso)} title={cerrado ? 'Cerrado' : undefined}
              className={`cal__dia ${iso === seleccion ? 'is-sel' : ''} ${iso === hoy ? 'is-hoy' : ''} ${cerrado ? 'is-cerrado' : ''}`}
              aria-label={`${d}${n ? `, ${n} reservas` : ''}${cerrado ? ', cerrado' : ''}`} aria-pressed={iso === seleccion}>
              {d}
              {n > 0 && <span className="cal__punto">{n}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
export default memo(Calendario)
