import { REGLAS } from '../../utils/reglas'

// Explica los colores de los botones de horario
export default function LeyendaHoras({ personas }) {
  return (
    <>
      <div className="leyenda-horas" aria-hidden="true">
        <span><i /> Disponible</span>
        <span><i className="pocas" /> Quedan pocas mesas</span>
        <span><i className="lleno" /> Lleno para {personas} {personas === 1 ? 'persona' : 'personas'}</span>
      </div>
      <p className="hint hint--gris">Cada reserva dura {REGLAS.DURACION_MIN} minutos.</p>
    </>
  )
}
