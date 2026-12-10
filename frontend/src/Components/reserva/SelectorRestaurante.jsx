import { memo } from 'react'
import RestoAvatar from '../ui/RestoAvatar'
import { horarioCorto } from '../ui/Horario'

// Tarjetas para elegir restaurante. Si llega onVerCarta, cada tarjeta muestra "Ver carta y promociones"
// (mejora de la ronda 1 de pruebas: el comensal quería ver el menú sin salir de la reserva)
function SelectorRestaurante({ restaurantes, valor, onChange, activasHoy, onVerCarta }) {
  return (
    <div className="restos" role="radiogroup" aria-label="Restaurante">
      {restaurantes.map((r) => (
        <div key={r.id} className={`resto-op ${valor === r.id ? 'is-sel' : ''}`}>
          <button type="button" role="radio" aria-checked={valor === r.id}
            className={`resto ${valor === r.id ? 'is-sel' : ''}`} onClick={() => onChange(r.id)}>
            <RestoAvatar resto={r} />
            <span className="resto__body">
              <strong>{r.nombre}</strong>
              <span className="muted">{r.tipo} · {r.distrito}</span>
              <span className="resto__desc">{horarioCorto(r.horario)}</span>
              <span className="resto__meta">{r.mesas.length} mesas · {activasHoy[r.id] || 0} {activasHoy[r.id] === 1 ? 'reserva' : 'reservas'} hoy</span>
            </span>
            {valor === r.id && <span className="resto__check" aria-hidden="true">✓</span>}
          </button>
          {onVerCarta && (
            <button type="button" className="resto__carta" onClick={() => onVerCarta(r.id)} aria-label={`Ver carta y promociones de ${r.nombre}`}>
              🍽 Ver carta y promociones
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
export default memo(SelectorRestaurante)
