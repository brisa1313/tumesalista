import { useMemo, useState, memo } from 'react'
import { soles } from '../../utils/fechas'

const ORDEN = ['Entradas', 'Platos de fondo', 'Postres', 'Bebidas']

// Carta del restaurante agrupada por categoría, con buscador (solo para ver; no se pide comida)
function CartaMenu({ platos }) {
  const [buscar, setBuscar] = useState('')
  const grupos = useMemo(() => {
    const t = buscar.trim().toLowerCase()
    const visibles = platos.filter((p) => !t || p.nombre.toLowerCase().includes(t) || p.descripcion.toLowerCase().includes(t))
    const cats = [...new Set(visibles.map((p) => p.categoria))].sort((a, b) => (ORDEN.indexOf(a) + 99) % 99 - (ORDEN.indexOf(b) + 99) % 99)
    return cats.map((c) => [c, visibles.filter((p) => p.categoria === c)])
  }, [platos, buscar])

  return (
    <div className="carta">
      <input className="input carta__buscar" type="search" placeholder="Buscar un plato…" value={buscar} onChange={(e) => setBuscar(e.target.value)} aria-label="Buscar en la carta" />
      {!grupos.length && <p className="vacio">No encontramos “{buscar}” en la carta.</p>}
      {grupos.map(([cat, lista]) => (
        <section key={cat} className="carta__grupo">
          <h3 className="carta__cat">{cat}</h3>
          {lista.map((p) => (
            <div key={p.id} className={`plato ${p.disponible ? '' : 'plato--agotado'}`}>
              <div><strong>{p.nombre}</strong><p className="muted">{p.descripcion}</p></div>
              <span className="plato__precio">{p.disponible ? soles(p.precio) : 'Agotado'}</span>
            </div>
          ))}
        </section>
      ))}
      <p className="hint hint--gris">La carta es referencial: los pedidos se hacen en el restaurante.</p>
    </div>
  )
}
export default memo(CartaMenu)
