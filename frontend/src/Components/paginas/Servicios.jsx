import { Link } from 'react-router-dom'

const PLANES = [
  ['Gestión de reservas', 'Calendario, edición de reservas, confirmación por WhatsApp y control de inasistencias.'],
  ['Mesas y horario', 'Crea o edita tus mesas, bloquéalas por fecha y hora, y define tus horarios de atención.'],
  ['Carta y promociones', 'Publica tus platos, precios y promociones; tus comensales los ven antes de reservar.'],
  ['Reportes', 'Días con más reservas, horas pico, tipo de mesa más pedida y porcentaje de asistencia.'],
]

export default function Servicios() {
  return (
    <section className="contenedor seccion">
      <p className="eyebrow">Para restaurantes</p>
      <h1 className="h1">Lleva las reservas de tu restaurante a un solo panel</h1>
      <p className="lead">tumesalista.pe es una solución tecnológica para restaurantes: tu equipo recibe usuario propio y administra todo desde el navegador.</p>
      <div className="servicios">
        {PLANES.map(([t, d]) => <article key={t} className="card"><h2 className="h3">{t}</h2><p>{d}</p></article>)}
      </div>
      <div className="card card--butter cta-afiliar">
        <div><h2 className="h3">¿Quieres afiliar tu restaurante?</h2><p>Escríbenos a <strong>afiliaciones@tumesalista.pe</strong> y te creamos tu usuario de administrador.</p></div>
        <Link className="btn" to="/admin">Ya tengo usuario</Link>
      </div>
    </section>
  )
}
