import { Link } from 'react-router-dom'
import Logo from '../ui/Logo'
import EstadoApi from '../ui/EstadoApi'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="contenedor footer__grid">
        <div><Logo claro /><p>Reserva tu mesa en los mejores restaurantes de Lima, sin crear cuenta.</p></div>
        <div><strong>Comensales</strong><Link to="/restaurantes">Restaurantes</Link><Link to="/reservar">Reservar</Link><Link to="/mis-reservas">Mis reservas</Link></div>
        <div><strong>Restaurantes</strong><Link to="/servicios">Afilia tu restaurante</Link><Link to="/admin">Ingresar al panel</Link></div>
      </div>
      <div className="contenedor"><EstadoApi /></div>
      <p className="footer__legal contenedor">© 2026 tumesalista.pe · Proyecto académico IDAT – Desarrollo de Interfaces 2 · Jhonatan Morzán y Brisaida Uceda</p>
    </footer>
  )
}
