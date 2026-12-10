import { useMemo, useState, memo } from 'react'
import { soles } from '../../utils/fechas'

const ORDEN = ['Entradas', 'Platos de fondo', 'Postres', 'Bebidas', 'Bebidas con alcohol']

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
      {/* Mejora de la ronda 2: algunos usuarios creían que podían pedir desde aquí */}
      <p className="carta__aviso" role="note"><span aria-hidden="true">📋</span><span><b>Carta referencial.</b> Es para que veas platos y precios antes de ir. Aquí no se piden platos: haces tu pedido en el restaurante.</span></p>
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
          {cat === 'Bebidas con alcohol' && <p className="carta__alcohol">Venta exclusiva para mayores de 18 años. Tomar bebidas alcohólicas en exceso es dañino.</p>}
        </section>
      ))}
    </div>
  )
}
export default memo(CartaMenu)
