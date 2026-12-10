import { memo } from 'react'

// Botones de horario; los turnos sin mesas libres para el grupo aparecen tachados
function SelectorHorario({ turnos, valor, onChange, libresPorHora }) {
  if (!turnos.length) return <p className="vacio">El restaurante no atiende ese día. Elige otra fecha.</p>
  return (
    <div className="horas" role="radiogroup" aria-label="Horario">
      {turnos.map((h) => {
        const libres = libresPorHora[h]?.length ?? 0
        return (
          <button key={h} type="button" role="radio" aria-checked={valor === h} disabled={!libres}
            className={`hora ${valor === h ? 'is-sel' : ''} ${libres > 0 && libres <= 2 ? 'is-pocas' : ''}`}
            onClick={() => onChange(h)} title={!libres ? 'Sin mesas' : `${libres} mesas libres`}>
            {h}
          </button>
        )
      })}
    </div>
  )
}
export default memo(SelectorHorario)
