import { memo } from 'react'
import { ETIQUETA_ESTADO, sinRespuesta, toleranciaVencida } from '../../utils/reglas'
import { soles, formatoCorto } from '../../utils/fechas'

// Una fila de reserva del panel. memo: con el polling cada 15 s solo se repintan las filas que cambian
// `ahora` no se usa dentro: al cambiar (hora simulada) obliga a recalcular las alertas de la fila
// eslint-disable-next-line no-unused-vars
const Fila = memo(function Fila({ r, mesa, onAccion, ahora, mostrarFecha, onVerDia }) {
  const alerta = sinRespuesta(r), tarde = toleranciaVencida(r)
  const activa = ['pendiente', 'confirmada'].includes(r.estado)
  return (
    <li className={`item ${alerta ? 'item--alerta' : ''}`}>
      <div className="item__hora">
        {mostrarFecha && <button type="button" className="item__fecha" onClick={() => onVerDia?.(r.fecha)} title="Ver todas las reservas de ese día">{formatoCorto(r.fecha)}</button>}
        <strong>{r.hora}</strong><small>{r.horaFin}</small>
      </div>
      <div className="item__body">
        <strong>{r.nombres} {r.apellidos}</strong>
        <span className="muted">{r.personas} pers · {mesa?.nombre || 'Mesa'}{mesa ? ` (${mesa.zona})` : ''} · DNI {r.dni} · {r.celular}</span>
        {r.garantia && <span className="chip chip--butter">Garantía Yape {soles(r.garantia.monto)} · op. {r.garantia.operacion}</span>}
        {alerta && <span className="chip chip--red">Sin respuesta al recordatorio</span>}
        {r.motivo && <span className="muted">Motivo: {r.motivo}</span>}
      </div>
      <span className={`badge badge--${r.estado}`}>{ETIQUETA_ESTADO[r.estado]}</span>
      <div className="item__acciones">
        {activa && <button className="mini mini--ghost" onClick={() => onAccion('editar', r)}>Editar</button>}
        {r.estado === 'pendiente' && !alerta && <button className="mini" onClick={() => onAccion('confirmada', r)}>Confirmar</button>}
        {alerta && <button className="mini mini--danger" onClick={() => onAccion('liberar', r)}>Liberar mesa</button>}
        {activa && !tarde && <button className="mini mini--ghost" onClick={() => onAccion('cancelada', r)}>Cancelar</button>}
        {activa && <button className="mini" onClick={() => onAccion('atendida', r)}>Llegó</button>}
        {tarde && <button className="mini mini--danger" onClick={() => onAccion('no_asistio', r)}>No asistió</button>}
        {['cancelada', 'no_asistio'].includes(r.estado) && <button className="mini mini--ghost" onClick={() => onAccion('eliminar', r)}>Eliminar</button>}
      </div>
    </li>
  )
})

function ListaReservas({ reservas, mesas, onAccion, ahora, mostrarFecha, onVerDia }) {
  if (!reservas.length) return <p className="vacio">No hay reservas para este día.</p>
  return (
    <ul className="lista">
      {reservas.map((r) => <Fila key={r.id} r={r} mesa={mesas.find((m) => m.id === r.mesaId)} onAccion={onAccion} ahora={ahora} mostrarFecha={mostrarFecha} onVerDia={onVerDia} />)}
    </ul>
  )
}
export default memo(ListaReservas)
