import { memo } from 'react'

const TAG = { ocupada: 'Ocupada', bloqueada: 'Bloqueada' }

// Una mesa del plano. React.memo: solo se vuelve a pintar si cambian SUS props
const Mesa = memo(function Mesa({ mesa, estado, chica, seleccionada, onSelect }) {
  const off = estado !== 'libre' || chica
  return (
    <button type="button" disabled={off} onClick={() => onSelect(mesa.id)}
      className={`mesa ${mesa.capacidad >= 6 ? 'mesa--grande' : ''} ${seleccionada ? 'is-sel' : ''} ${estado !== 'libre' ? `is-${estado}` : ''}`}
      aria-pressed={seleccionada} aria-label={`${mesa.nombre}, ${mesa.capacidad} personas, ${mesa.zona}${off ? `, ${TAG[estado] || 'pequeña'}` : ''}`}>
      <span className="mesa__n">{mesa.nombre.replace(/^Mesa\s*/i, '')}</span>
      <span className="mesa__info">{mesa.capacidad} pers · {mesa.zona}</span>
      {TAG[estado] && <span className="mesa__tag">{TAG[estado]}</span>}
      {estado === 'libre' && chica && <span className="mesa__tag">Pequeña</span>}
    </button>
  )
})

// Plano de mesas: libre / ocupada / bloqueada / pequeña para el grupo / seleccionada
function MapaMesas({ mesas, estados, personas, seleccion, onSelect }) {
  return (
    <div className="mapa">
      {mesas.map((m) => (
        <Mesa key={m.id} mesa={m} estado={estados[m.id] || 'libre'} chica={m.capacidad < personas} seleccionada={seleccion === m.id} onSelect={onSelect} />
      ))}
    </div>
  )
}
export default memo(MapaMesas)
