import { useState, useEffect } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import Logo from '../ui/Logo'
import { useUi } from '../../context/UiContext'

const LINKS = [['/', 'Inicio'], ['/restaurantes', 'Restaurantes'], ['/mis-reservas', 'Mis reservas'], ['/servicios', 'Para restaurantes'], ['/contacto', 'Contacto']]

export default function Navegacion() {
  const [abierto, setAbierto] = useState(false)
  const { pathname } = useLocation()
  const { sesion } = useUi()
  useEffect(() => setAbierto(false), [pathname])

  return (
    <header className="header">
      <div className="toldo" aria-hidden="true" />
      <div className="header__bar contenedor">
        <Link to="/" aria-label="tumesalista.pe, inicio"><Logo /></Link>
        <button className="burger" onClick={() => setAbierto((a) => !a)} aria-expanded={abierto} aria-controls="menu" aria-label="Menú">
          <span /><span /><span />
        </button>
        <nav id="menu" className={`nav ${abierto ? 'is-open' : ''}`}>
          {LINKS.map(([to, t]) => <NavLink key={to} to={to} end={to === '/'} className="nav__link">{t}</NavLink>)}
          <NavLink to="/admin" className="nav__link nav__link--admin">{sesion ? 'Mi panel' : 'Soy restaurante'}</NavLink>
          <Link to="/reservar" className="btn btn--sm nav__cta">Reservar mesa</Link>
        </nav>
      </div>
    </header>
  )
}
