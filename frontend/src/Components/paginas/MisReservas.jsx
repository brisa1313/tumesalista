import { useState } from 'react'
import { useSelector } from 'react-redux'
import { selectRestaurantes } from '../../store/catalogoSlice'
import { api } from '../../api/endpoints'
import { useUi } from '../../context/UiContext'
import { erroresDe, ETIQUETA_ESTADO, clientePuedeModificar, minutosPara, REGLAS } from '../../utils/reglas'
import { formatoLargo } from '../../utils/fechas'
import EditorReserva from '../reserva/EditorReserva'
import MensajeSimulado from '../reserva/MensajeSimulado'
import Modal from '../ui/Modal'

// El comensal no tiene cuenta: se identifica con DNI + celular (los dos deben coincidir con la reserva)
export default function MisReservas() {
  const restaurantes = useSelector(selectRestaurantes)
  const { notificar } = useUi()
  const [cred, setCred] = useState({ dni: '', celular: '' })
  const [tocado, setTocado] = useState(false)
  const [datos, setDatos] = useState(null)
  const [buscando, setBuscando] = useState(false)
  const [editando, setEditando] = useState(null)
  const [cancelando, setCancelando] = useState(null)
  const [recordatorio, setRecordatorio] = useState(null)
  const errores = erroresDe(cred, ['dni', 'celular'])

  const buscar = async (e) => {
    e?.preventDefault(); setTocado(true)
    if (Object.keys(errores).length) return
    setBuscando(true)
    try { setDatos(await api.misReservas(cred)) } catch (err) { notificar(err.message, 'error') } finally { setBuscando(false) }
  }
  const actualizar = (r) => setDatos((d) => ({ ...d, reservas: d.reservas.map((x) => (x.id === r.id ? r : x)) }))

  const guardarCambio = async (cambios) => {
    const { data } = await api.modificarMiReserva(editando.id, cred, cambios)
    actualizar(data); setEditando(null)
    notificar('Reserva modificada. Te llegará un nuevo recordatorio.')
  }
  const responder = async (r, estado) => {
    try {
      const { data } = await api.responderMiReserva(r.id, cred, estado)
      actualizar(data); setCancelando(null)
      if (recordatorio?.id === r.id) setRecordatorio(data)
      notificar(estado === 'confirmada' ? 'Asistencia confirmada.' : 'Reserva cancelada. La mesa quedó libre.')
    } catch (e) { notificar(e.message, 'error') }
  }

  const proximas = datos?.reservas.filter((r) => ['pendiente', 'confirmada'].includes(r.estado) && minutosPara(r.fecha, r.horaFin) > 0) || []
  const historial = datos?.reservas.filter((r) => !proximas.includes(r)) || []
  const restoDe = (r) => restaurantes.find((x) => x.id === r.restauranteId)

  const Tarjeta = ({ r }) => {
    const resto = restoDe(r)
    const puede = clientePuedeModificar(r)
    const activa = ['pendiente', 'confirmada'].includes(r.estado)
    return (
      <li className="mis__item">
        <div className="mis__fecha"><strong>{r.hora}</strong><small>{formatoLargo(r.fecha)}</small></div>
        <div className="mis__body">
          <strong>{resto?.nombre}</strong>
          <span className="muted">{r.personas} personas · {resto?.mesas.find((m) => m.id === r.mesaId)?.nombre || 'Mesa'} · código #{r.id}</span>
          {activa && !puede && <small className="hint hint--info">Faltan menos de 2 horas: para cambios llama al {resto?.telefono}.</small>}
        </div>
        <span className={`badge badge--${r.estado}`}>{ETIQUETA_ESTADO[r.estado]}</span>
        {activa && (
          <div className="mis__acciones">
            {r.estado === 'pendiente' && <button className="mini" onClick={() => setRecordatorio(r)}>Ver recordatorio</button>}
            <button className="mini mini--ghost" disabled={!puede} onClick={() => setEditando(r)} title={puede ? '' : 'Solo hasta 2 h antes'}>Modificar</button>
            <button className="mini mini--danger" onClick={() => setCancelando(r)}>Cancelar</button>
          </div>
        )}
      </li>
    )
  }

  return (
    <section className="contenedor seccion">
      <h1 className="h1">Mis reservas</h1>
      <p className="lead">Ingresa el DNI y el celular con los que reservaste.</p>
      <form className="card mis__form" onSubmit={buscar} noValidate>
        {[['dni', 'DNI', 8], ['celular', 'Celular', 9]].map(([k, l, max]) => (
          <div key={k}>
            <label className="lbl" htmlFor={`m-${k}`}>{l}</label>
            <input id={`m-${k}`} className={`input ${tocado && errores[k] ? 'input--err' : ''}`} inputMode="numeric" maxLength={max} value={cred[k]}
              onChange={(e) => setCred({ ...cred, [k]: e.target.value.replace(/\D/g, '') })} />
            {tocado && errores[k] && <p className="hint">{errores[k]}</p>}
          </div>
        ))}
        <button className="btn" disabled={buscando}>{buscando ? 'Buscando…' : 'Ver mis reservas'}</button>
      </form>

      {datos && (
        <div className="mis">
          {datos.estadoDni.bloqueado && (
            <p className="aviso aviso--error" role="alert">Tu DNI tiene {datos.estadoDni.faltas} inasistencias recientes y no puede hacer nuevas reservas hasta el {formatoLargo(datos.estadoDni.hasta)}.</p>
          )}
          {!datos.estadoDni.bloqueado && datos.estadoDni.faltas === 1 && (
            <p className="aviso aviso--warn">Tienes 1 inasistencia en los últimos 90 días. Con {REGLAS.MAX_INASISTENCIAS} tu DNI se bloquea por {REGLAS.DIAS_BLOQUEO} días.</p>
          )}
          {!datos.reservas.length && <p className="vacio">No encontramos reservas con ese DNI y celular.</p>}
          {proximas.length > 0 && (<><h2 className="h3">Próximas</h2><ul className="mis__lista">{proximas.map((r) => <Tarjeta key={r.id} r={r} />)}</ul></>)}
          {historial.length > 0 && (<><h2 className="h3">Historial</h2><ul className="mis__lista mis__lista--hist">{historial.map((r) => <Tarjeta key={r.id} r={r} />)}</ul></>)}
        </div>
      )}

      {editando && <EditorReserva reserva={editando} restaurante={restoDe(editando)} modo="cliente" onGuardar={guardarCambio} onCerrar={() => setEditando(null)} />}
      <Modal abierto={!!cancelando} titulo="¿Cancelar tu reserva?" onCerrar={() => setCancelando(null)}
        acciones={<><button className="btn btn--ghost" onClick={() => setCancelando(null)}>No, mantener</button><button className="btn" onClick={() => responder(cancelando, 'cancelada')}>Sí, cancelar</button></>}>
        {cancelando && <p>{restoDe(cancelando)?.nombre} · {formatoLargo(cancelando.fecha)} a las {cancelando.hora}. La mesa quedará libre para otra persona.</p>}
      </Modal>
      <Modal abierto={!!recordatorio} titulo="Recordatorio por WhatsApp" onCerrar={() => setRecordatorio(null)}>
        {recordatorio && <MensajeSimulado reserva={recordatorio} restaurante={restoDe(recordatorio)} onResponder={(e) => responder(recordatorio, e)} />}
      </Modal>
      <p className="hint demo-dato">Dato para la demostración: DNI 45678912 · celular 911222333 (cliente con 2 inasistencias).</p>
    </section>
  )
}
