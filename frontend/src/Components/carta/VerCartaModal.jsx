import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { cargarCarta } from '../../store/catalogoSlice'
import Modal from '../ui/Modal'
import Cargando from '../ui/Cargando'
import CartaMenu from './CartaMenu'
import PromoCard from './PromoCard'

// Carta y promociones dentro del flujo de reserva, sin perder lo que el comensal ya eligió
export default function VerCartaModal({ resto, elegido, onElegir, onCerrar }) {
  const dispatch = useDispatch()
  const platos = useSelector((s) => s.catalogo.cartas[resto.id])
  const promos = useSelector((s) => s.catalogo.promos[resto.id])
  const [tab, setTab] = useState('carta')
  useEffect(() => { dispatch(cargarCarta(resto.id)) }, [dispatch, resto.id])

  return (
    <Modal abierto titulo={`Carta de ${resto.nombre}`} onCerrar={onCerrar} ancho={720}
      acciones={elegido
        ? <button className="btn" onClick={onCerrar}>Seguir con mi reserva</button>
        : <><button className="btn btn--ghost" onClick={onCerrar}>Volver</button><button className="btn" onClick={() => onElegir(resto.id)}>Reservar en {resto.nombre}</button></>}>
      <div className="tabs-sec" role="tablist">
        <button role="tab" aria-selected={tab === 'carta'} className={`tabs-sec__btn ${tab === 'carta' ? 'is-sel' : ''}`} onClick={() => setTab('carta')}>Carta y precios</button>
        <button role="tab" aria-selected={tab === 'promos'} className={`tabs-sec__btn ${tab === 'promos' ? 'is-sel' : ''}`} onClick={() => setTab('promos')}>
          Promociones{promos?.length ? <span className="tabs-sec__n">{promos.length}</span> : null}
        </button>
      </div>
      {tab === 'carta' && (platos ? <CartaMenu platos={platos} /> : <Cargando />)}
      {tab === 'promos' && (promos ? (promos.length ? <div className="promos promos--modal">{promos.map((p) => <PromoCard key={p.id} promo={p} />)}</div>
        : <p className="vacio">Sin promociones vigentes por ahora.</p>) : <Cargando />)}
    </Modal>
  )
}
