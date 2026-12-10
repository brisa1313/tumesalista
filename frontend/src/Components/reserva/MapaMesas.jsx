import { memo } from 'react'

const TAG = { ocupada: 'Ocupada', bloqueada: 'Bloqueada' }
const ICONO = { ventana: '🪟', salón: '🍽', salon: '🍽', terraza: '🌿', patio: '🌳', barra: '🍸', 'barra sushi': '🍣', privado: '🚪', familiar: '👨‍👩‍👧' }
const icono = (zona) => ICONO[zona.toLowerCase()] || '📍'

// Una mesa del plano. React.memo: solo se vuelve a pintar si cambian SUS props
const Mesa = memo(function Mesa({ mesa, estado, chica, seleccionada, onSelect, conZona }) {
  const off = estado !== 'libre' || chica
  return (
    <button type="button" disabled={off} onClick={() => onSelect(mesa.id)}
      className={`mesa ${mesa.capacidad >= 6 ? 'mesa--grande' : ''} ${seleccionada ? 'is-sel' : ''} ${estado !== 'libre' ? `is-${estado}` : ''}`}
      aria-pressed={seleccionada} aria-label={`${mesa.nombre}, ${mesa.capacidad} personas, ${mesa.zona}${off ? `, ${TAG[estado] || 'pequeña'}` : ''}`}>
      <span className="mesa__n">{mesa.nombre.replace(/^Mesa\s*/i, '')}</span>
      <span className="mesa__info">{mesa.capacidad} pers{conZona ? ` · ${mesa.zona}` : ''}</span>
      {TAG[estado] && <span className="mesa__tag">{TAG[estado]}</span>}
      {estado === 'libre' && chica && <span className="mesa__tag">Pequeña</span>}
    </button>
  )
})

/**
 * Plano de mesas: libre / ocupada / bloqueada / pequeña para el grupo / seleccionada.
 * Con `plano`, las mesas se agrupan por zona como un mapa del local (mejora de la ronda 2).
 */
function MapaMesas({ mesas, estados, personas, seleccion, onSelect, plano = false }) {
  const pinta = (m) => <Mesa key={m.id} mesa={m} estado={estados[m.id] || 'libre'} chica={m.capacidad < personas} seleccionada={seleccion === m.id} onSelect={onSelect} conZona={!plano} />
  if (!mesas.length) return <p className="vacio">No hay mesas para ese número de personas.</p>
  if (!plano) return <div className="mapa">{mesas.map(pinta)}</div>

  const zonas = [...new Set(mesas.map((m) => m.zona))]
  return (
    <div className="plano" role="group" aria-label="Plano del local">
      <div className="plano__zonas">
        {zonas.map((z) => (
          <section key={z} className={`zona zona--${z.toLowerCase().replace(/\s+/g, '-').normalize('NFD').replace(/[̀-ͯ]/g, '')}`} aria-label={`Zona ${z}`}>
            <h4 className="zona__titulo"><span aria-hidden="true">{icono(z)}</span> {z}</h4>
            <div className="zona__mesas">{mesas.filter((m) => m.zona === z).map(pinta)}</div>
          </section>
        ))}
      </div>
      <div className="plano__pie" aria-hidden="true"><span className="plano__entrada">🚪 Entrada</span><span className="plano__cocina">Cocina</span></div>
    </div>
  )
}
export default memo(MapaMesas)
