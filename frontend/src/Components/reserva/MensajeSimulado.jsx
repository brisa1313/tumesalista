import { formatoLargo, aMinutos, aHora } from '../../utils/fechas'

// Simulación del recordatorio por WhatsApp que se envía 2 h antes de la reserva
export default function MensajeSimulado({ reserva, restaurante, onResponder, respondiendo }) {
  const respondida = reserva.estado !== 'pendiente'
  return (
    <div className="wsp" aria-label="Simulación de mensaje de WhatsApp">
      <div className="wsp__top"><span className="wsp__avatar">t</span><div><strong>tumesalista.pe</strong><small>Cuenta de empresa</small></div></div>
      <div className="wsp__chat">
        <div className="wsp__msg">
          Hola {reserva.nombres} 👋 Te recordamos tu reserva en <b>{restaurante.nombre}</b>: {formatoLargo(reserva.fecha)} a las <b>{reserva.hora}</b>, {reserva.personas} personas.
          <br /><br />¿Confirmas tu asistencia? Si no respondes, el restaurante podrá liberar tu mesa.
          <span className="wsp__hora">{aHora(Math.max(0, aMinutos(reserva.hora) - 120))}</span>
        </div>
        {respondida
          ? <div className="wsp__msg wsp__msg--yo">{reserva.estado === 'confirmada' ? '✅ Confirmo mi asistencia' : '❌ Cancelar reserva'}<span className="wsp__hora">✓✓</span></div>
          : (
            <div className="wsp__botones">
              <button className="wsp__btn" onClick={() => onResponder('confirmada')} disabled={respondiendo}>✅ Confirmo mi asistencia</button>
              <button className="wsp__btn" onClick={() => onResponder('cancelada')} disabled={respondiendo}>❌ Cancelar reserva</button>
            </div>
          )}
        {respondida && <div className="wsp__msg">{reserva.estado === 'confirmada' ? '¡Listo! Te esperamos. Recuerda que hay 15 minutos de tolerancia.' : 'Tu reserva fue cancelada y la mesa quedó libre. ¡Gracias por avisar!'}</div>}
      </div>
    </div>
  )
}
