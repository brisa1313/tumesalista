import { useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { selectRestaurantes } from '../../store/catalogoSlice'
import RestoAvatar from '../ui/RestoAvatar'
import Cargando from '../ui/Cargando'
import { horarioCorto } from '../ui/Horario'

export default function Restaurantes() {
  const restaurantes = useSelector(selectRestaurantes)
  const estado = useSelector((s) => s.catalogo.estado)
  const [tipo, setTipo] = useState('Todos')
  const [texto, setTexto] = useState('')
  const tipos = useMemo(() => ['Todos', ...new Set(restaurantes.map((r) => r.tipo))], [restaurantes])
  const lista = useMemo(() => restaurantes.filter((r) => (tipo === 'Todos' || r.tipo === tipo) &&
    (r.nombre + r.distrito + r.descripcion).toLowerCase().includes(texto.trim().toLowerCase())), [restaurantes, tipo, texto])

  return (
    <section className="contenedor seccion">
      <h1 className="h1">Restaurantes</h1>
      <div className="filtros">
        <input className="input" type="search" placeholder="Buscar por nombre o distrito" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar restaurante" />
        <div className="chips" role="group" aria-label="Tipo de cocina">
          {tipos.map((t) => <button key={t} className={`chip ${tipo === t ? 'is-sel' : ''}`} aria-pressed={tipo === t} onClick={() => setTipo(t)}>{t}</button>)}
        </div>
      </div>
      {estado === 'cargando' && <Cargando />}
      {estado === 'error' && <p className="aviso aviso--error">No se pudieron cargar los restaurantes. Intenta de nuevo.</p>}
      <div className="grid-restos">
        {lista.map((r) => (
          <article key={r.id} className="card resto-card">
            <div className="resto-card__top"><RestoAvatar resto={r} /><div><h2 className="h3">{r.nombre}</h2><span className="muted">{r.tipo} · {r.distrito}</span></div></div>
            <p>{r.descripcion}</p>
            <small className="muted">{horarioCorto(r.horario)} · {r.mesas.length} mesas</small>
            <div className="resto-card__acciones">
              <Link className="btn btn--ghost btn--sm" to={`/restaurantes/${r.id}`}>Ver carta</Link>
              <Link className="btn btn--sm" to={`/reservar?r=${r.id}`}>Reservar</Link>
            </div>
          </article>
        ))}
        {estado === 'listo' && !lista.length && <p className="vacio">No hay restaurantes con ese filtro.</p>}
      </div>
    </section>
  )
}
