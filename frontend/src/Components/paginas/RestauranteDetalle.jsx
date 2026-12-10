import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import { cargarCarta, selectRestaurante } from '../../store/catalogoSlice'
import RestoAvatar from '../ui/RestoAvatar'
import Cargando from '../ui/Cargando'
import CartaMenu from '../carta/CartaMenu'
import PromoCard from '../carta/PromoCard'
import FichaContacto from '../ui/FichaContacto'
import { NOMBRE_DIA } from '../../utils/fechas'

const TABS = [['carta', 'Carta y precios'], ['promos', 'Promociones'], ['horario', 'Horario'], ['contacto', 'Contacto']]

export default function RestauranteDetalle() {
  const { id } = useParams()
  const dispatch = useDispatch()
  const resto = useSelector(selectRestaurante(id))
  const estado = useSelector((s) => s.catalogo.estado)
  const platos = useSelector((s) => (resto ? s.catalogo.cartas[resto.id] : null))
  const promos = useSelector((s) => (resto ? s.catalogo.promos[resto.id] : null))
  const [tab, setTab] = useState('carta')

  useEffect(() => { if (resto) dispatch(cargarCarta(resto.id)) }, [resto?.id, dispatch]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!resto) return <section className="contenedor seccion">{estado === 'listo' ? <p className="vacio">Restaurante no encontrado. <Link to="/restaurantes">Ver todos</Link></p> : <Cargando />}</section>

  return (
    <section className="contenedor seccion">
      <Link to="/restaurantes" className="link">← Restaurantes</Link>
      <div className="detalle__top">
        <RestoAvatar resto={resto} size={96} />
        <div>
          <h1 className="h1">{resto.nombre}</h1>
          <p className="muted">{resto.tipo} · {resto.distrito} · {resto.direccion}</p>
          <p>{resto.descripcion}</p>
        </div>
        <Link className="btn" to={`/reservar?r=${resto.id}`}>Reservar aquí</Link>
      </div>
      <div className="tabs-sec" role="tablist">
        {TABS.map(([k, t]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`tabs-sec__btn ${tab === k ? 'is-sel' : ''}`} onClick={() => setTab(k)}>
            {t}{k === 'promos' && promos?.length ? <span className="tabs-sec__n">{promos.length}</span> : null}
          </button>
        ))}
      </div>
      <div className="card" role="tabpanel">
        {tab === 'carta' && (platos ? <CartaMenu platos={platos} /> : <Cargando />)}
        {tab === 'promos' && (promos ? (promos.length ? <div className="promos">{promos.map((p) => <PromoCard key={p.id} promo={p} />)}</div> : <p className="vacio">Sin promociones vigentes por ahora.</p>) : <Cargando />)}
        {tab === 'horario' && (
          <table className="tabla tabla--horario">
            <tbody>{resto.horario.map((h) => <tr key={h.dia}><th>{NOMBRE_DIA[h.dia]}</th><td>{h.abierto ? `${h.apertura} – ${h.cierre}` : <span className="muted">Cerrado</span>}</td></tr>)}</tbody>
          </table>
        )}
        {tab === 'contacto' && <FichaContacto resto={resto} />}
      </div>
    </section>
  )
}
