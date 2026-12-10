import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { selectRestaurantes } from '../../store/catalogoSlice'
import RestoAvatar from '../ui/RestoAvatar'
import Cargando from '../ui/Cargando'
import { horarioCorto } from '../ui/Horario'

const PASOS = [['1', 'Elige el restaurante', 'Mira su carta, precios y promociones.'], ['2', 'Escoge fecha, hora y mesa', 'Ves en el plano qué mesas están libres.'],
  ['3', 'Deja tu DNI y celular', 'Sin crear cuenta. Te llega un recordatorio 2 h antes.']]

export default function Inicio() {
  const restaurantes = useSelector(selectRestaurantes)
  const estado = useSelector((s) => s.catalogo.estado)
  const hoy = useSelector((s) => s.catalogo.resumenHoy)
  return (
    <>
      <section className="hero">
        <div className="contenedor hero__grid">
          <div>
            <p className="eyebrow">Reservas en Lima</p>
            <h1 className="hero__titulo">Tu mesa lista,<br /><span>sin llamar ni esperar.</span></h1>
            <p className="hero__texto">Elige entre {restaurantes.length || 'varios'} restaurantes, mira su carta y separa tu mesa en menos de un minuto.</p>
            <div className="hero__ctas"><Link className="btn" to="/reservar">Reservar mesa</Link><Link className="btn btn--ghost" to="/restaurantes">Ver restaurantes</Link></div>
          </div>
          <ol className="pasos-home">
            {PASOS.map(([n, t, d]) => <li key={n}><span>{n}</span><div><strong>{t}</strong><p>{d}</p></div></li>)}
          </ol>
        </div>
      </section>
      <section className="contenedor seccion">
        <div className="seccion__top"><h2 className="h2">Restaurantes afiliados</h2><Link to="/restaurantes" className="link">Ver todos →</Link></div>
        {estado === 'cargando' && <Cargando />}
        <div className="tarjetas">
          {restaurantes.map((r) => (
            <Link key={r.id} to={`/restaurantes/${r.id}`} className="tarjeta">
              <RestoAvatar resto={r} size={64} />
              <div>
                <strong>{r.nombre}</strong>
                <span className="muted">{r.tipo} · {r.distrito}</span>
                <small>{horarioCorto(r.horario)}</small>
                <small className="tarjeta__hoy">{hoy[r.id] || 0} reservas hoy</small>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
