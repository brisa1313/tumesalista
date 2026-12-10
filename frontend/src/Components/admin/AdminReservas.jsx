import { useState, useMemo, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useUi } from '../../context/UiContext'
import { api } from '../../api/endpoints'
import { refrescarReservas, reservaGuardada, reservaEliminada } from '../../store/adminSlice'
import { usePolling } from '../../hooks/usePolling'
import { ESTADOS_LIBRES, sinRespuesta } from '../../utils/reglas'
import { hoyISO, formatoLargo, aHora } from '../../utils/fechas'
import Calendario from '../reserva/Calendario'
import ListaReservas from '../reserva/ListaReservas'
import EditorReserva from '../reserva/EditorReserva'
import Modal from '../ui/Modal'
import { buscarReservas } from '../../utils/buscar'

const FILTROS = [['activas', 'Activas'], ['todas', 'Todas'], ['pendiente', 'Por reconfirmar'], ['confirmada', 'Confirmadas'], ['cerradas', 'Atendidas / canceladas']]
const PREGUNTA = {
  liberar: ['¿Liberar la mesa?', 'El cliente no respondió al recordatorio. La reserva se cancelará y la mesa quedará libre.', 'Liberar mesa'],
  cancelada: ['¿Cancelar la reserva?', 'La mesa quedará libre para otros comensales.', 'Cancelar reserva'],
  no_asistio: ['¿Marcar como “No asistió”?', 'Pasaron los 15 minutos de tolerancia. Se sumará una inasistencia al DNI del cliente.', 'Marcar inasistencia'],
  eliminar: ['¿Eliminar del registro?', 'Se borrará definitivamente esta reserva cancelada.', 'Eliminar'],
}
const HORAS_DEMO = Array.from({ length: 25 }, (_, i) => aHora(600 + i * 30))

export default function AdminReservas({ resto }) {
  const dispatch = useDispatch()
  const { sesion, notificar, horaSimulada, dispatch: ui } = useUi()
  const reservas = useSelector((s) => s.admin.reservas)
  const mesas = useSelector((s) => s.admin.mesas)
  const actualizado = useSelector((s) => s.admin.actualizado)
  const [fecha, setFecha] = useState(hoyISO())
  const [filtro, setFiltro] = useState('activas')
  // Buscador global (mejora ronda 1): el cliente llama y no recuerda la fecha de su reserva
  const [buscar, setBuscar] = useState('')
  const [soloProximas, setSoloProximas] = useState(true)
  const buscando = buscar.trim().length >= 2
  const resultados = useMemo(() => (buscando ? buscarReservas(reservas, buscar, { soloProximas }) : []), [reservas, buscar, soloProximas, buscando])
  const [editando, setEditando] = useState(null)
  const [pregunta, setPregunta] = useState(null)

  // Tiempo real: cada 15 s se piden las reservas nuevas (solo si la pestaña está visible)
  const refrescar = useCallback(() => dispatch(refrescarReservas(sesion.token)), [dispatch, sesion.token])
  usePolling(refrescar, 15000)

  const conteo = useMemo(() => reservas.reduce((a, r) => (ESTADOS_LIBRES.includes(r.estado) ? a : { ...a, [r.fecha]: (a[r.fecha] || 0) + 1 }), {}), [reservas])
  const delDia = useMemo(() => reservas.filter((r) => r.fecha === fecha).sort((a, b) => a.hora.localeCompare(b.hora)), [reservas, fecha])
  const visibles = useMemo(() => delDia.filter((r) => filtro === 'todas' || (filtro === 'activas' ? ['pendiente', 'confirmada'].includes(r.estado)
    : filtro === 'cerradas' ? !['pendiente', 'confirmada'].includes(r.estado) : r.estado === filtro)), [delDia, filtro])
  const activas = delDia.filter((r) => ['pendiente', 'confirmada'].includes(r.estado))
  const kpis = [
    ['Reservas', activas.length, 'red'], ['Personas', activas.reduce((a, r) => a + r.personas, 0), 'blue'],
    ['Por reconfirmar', activas.filter((r) => r.estado === 'pendiente').length, 'yellow'],
    ['Sin respuesta', fecha === hoyISO() ? activas.filter(sinRespuesta).length : 0, 'choc'],
  ]

  const cambiarEstado = async (r, estado) => {
    try {
      const { data } = await api.estadoReserva(sesion.token, r.id, estado)
      dispatch(reservaGuardada(data)); notificar(`Reserva de ${r.nombres}: ${estado === 'atendida' ? 'cliente atendido' : estado === 'confirmada' ? 'confirmada' : estado === 'no_asistio' ? 'no asistió' : 'cancelada, mesa libre'}.`)
    } catch (e) { notificar(e.message, 'error') }
  }
  const onAccion = useCallback((accion, r) => {
    if (accion === 'editar') return setEditando(r)
    if (PREGUNTA[accion]) return setPregunta({ accion, r })
    cambiarEstado(r, accion)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const confirmarPregunta = async () => {
    const { accion, r } = pregunta; setPregunta(null)
    if (accion === 'eliminar') {
      try { await api.eliminarReserva(sesion.token, r.id); dispatch(reservaEliminada(r.id)); notificar('Reserva eliminada.') } catch (e) { notificar(e.message, 'error') }
    } else cambiarEstado(r, accion === 'liberar' ? 'cancelada' : accion)
  }
  const guardarEdicion = async (cambios) => {
    const { data } = await api.modificarReserva(sesion.token, editando.id, cambios)
    dispatch(reservaGuardada(data)); setEditando(null)
    notificar(`Reserva de ${data.nombres} movida a ${formatoLargo(data.fecha)}, ${data.hora}.`)
    if (data.fecha !== fecha) setFecha(data.fecha)
  }

  return (
    <div className="admin-res">
      <aside>
        <Calendario seleccion={fecha} onSelect={setFecha} conteo={conteo} />
        <div className="card demo-hora">
          <label className="lbl" htmlFor="demo-hora">Modo demostración: hora actual</label>
          <select id="demo-hora" className="input" value={horaSimulada || ''} onChange={(e) => ui({ type: 'horaSimulada', hora: e.target.value })}>
            <option value="">Hora real</option>
            {HORAS_DEMO.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
          <p className="hint hint--gris">Sirve para mostrar en clase las alertas de “sin respuesta” y “no asistió”.</p>
        </div>
      </aside>
      <div>
        <div className="buscador" role="search">
          <span className="buscador__lupa" aria-hidden="true">🔍</span>
          <input className="input buscador__input" type="search" value={buscar} onChange={(e) => setBuscar(e.target.value)}
            placeholder="Buscar reserva por nombre, DNI, celular o código" aria-label="Buscar reserva por nombre, DNI, celular o código" />
          {buscar && <button type="button" className="buscador__x" onClick={() => setBuscar('')} aria-label="Limpiar búsqueda">×</button>}
        </div>
        {buscando ? (
          <>
            <div className="admin-res__top">
              <h2 className="h3" aria-live="polite">{resultados.length} {resultados.length === 1 ? 'resultado' : 'resultados'} para “{buscar.trim()}”</h2>
              <label className="check check--sm"><input type="checkbox" checked={soloProximas} onChange={(e) => setSoloProximas(e.target.checked)} /> Solo próximas y activas</label>
            </div>
            {resultados.length
              ? <ListaReservas reservas={resultados.slice(0, 30)} mesas={mesas} onAccion={onAccion} ahora={horaSimulada} mostrarFecha onVerDia={(f) => { setFecha(f); setBuscar('') }} />
              : <p className="vacio">No encontramos reservas{soloProximas ? ' próximas' : ''} con ese dato.{soloProximas && ' Prueba desmarcando “Solo próximas y activas”.'}</p>}
            {resultados.length > 30 && <p className="hint hint--gris">Se muestran las 30 primeras. Escribe más datos para afinar la búsqueda.</p>}
          </>
        ) : (<>
        <div className="admin-res__top">
          <h2 className="h3">{formatoLargo(fecha)}</h2>
          <span className="en-vivo" title="Se actualiza cada 15 segundos"><span className="en-vivo__punto" />En vivo · {actualizado ? new Date(actualizado).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}</span>
        </div>
        <div className="kpis">{kpis.map(([t, n, c]) => <div key={t} className={`kpi kpi--${c}`}><strong>{n}</strong><span>{t}</span></div>)}</div>
        <div className="chips" role="group" aria-label="Filtrar reservas">
          {FILTROS.map(([k, t]) => <button key={k} className={`chip ${filtro === k ? 'is-sel' : ''}`} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{t}</button>)}
        </div>
        <ListaReservas reservas={visibles} mesas={mesas} onAccion={onAccion} ahora={horaSimulada} />
        </>)}
      </div>

      {editando && <EditorReserva reserva={editando} restaurante={resto} mesas={mesas} modo="admin" onGuardar={guardarEdicion} onCerrar={() => setEditando(null)} />}
      <Modal abierto={!!pregunta} titulo={pregunta && PREGUNTA[pregunta.accion][0]} onCerrar={() => setPregunta(null)}
        acciones={<><button className="btn btn--ghost" onClick={() => setPregunta(null)}>Volver</button><button className="btn" onClick={confirmarPregunta}>{pregunta && PREGUNTA[pregunta.accion][2]}</button></>}>
        {pregunta && <p><b>{pregunta.r.nombres} {pregunta.r.apellidos}</b> · {pregunta.r.hora} · {pregunta.r.personas} personas. {PREGUNTA[pregunta.accion][1]}</p>}
      </Modal>
    </div>
  )
}
