import { useState, useMemo, useCallback } from 'react'
import Modal from '../ui/Modal'
import Calendario from './Calendario'
import SelectorHorario from './SelectorHorario'
import MapaMesas from './MapaMesas'
import LeyendaHoras from './LeyendaHoras'
import { useOcupacion } from '../../hooks/useOcupacion'
import { disponibilidad, estadoMesas, REGLAS, mesasAdecuadas } from '../../utils/reglas'
import { formatoLargo } from '../../utils/fechas'

/**
 * Modal para modificar una reserva (fecha, hora, personas y mesa). Lo usan el restaurante y el comensal.
 * La reserva que se edita se ignora al calcular la disponibilidad (puede quedarse en su misma mesa).
 * Si la API responde con un conflicto (otra persona tomó la mesa), se muestra el mensaje y se recarga la ocupación.
 */
export default function EditorReserva({ reserva, restaurante, mesas: mesasProp, modo = 'admin', onGuardar, onCerrar }) {
  const [fecha, setFecha] = useState(reserva.fecha)
  const [hora, setHora] = useState(reserva.hora)
  const [personas, setPersonas] = useState(reserva.personas)
  const [mesaId, setMesaId] = useState(reserva.mesaId)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const { turnos, ocupadas, bloqueos, cargando, recargar } = useOcupacion(restaurante.id, fecha)

  const mesas = useMemo(() => (mesasProp || restaurante.mesas).filter((m) => m.activa !== false), [mesasProp, restaurante.mesas])
  const maxPersonas = modo === 'cliente' && !reserva.garantia ? REGLAS.PERSONAS_GARANTIA - 1 : Math.max(...mesas.map((m) => m.capacidad), 1)
  const diasCerrados = useMemo(() => restaurante.horario.filter((h) => !h.abierto).map((h) => h.dia), [restaurante.horario])

  // El comensal solo ve mesas de su tamaño; el restaurante puede usar cualquiera
  const mesasVisibles = useMemo(() => (modo === 'cliente' ? mesasAdecuadas(mesas, personas) : mesas), [modo, mesas, personas])
  const libres = useMemo(() => disponibilidad({ turnos, mesas: mesasVisibles, ocupadas, bloqueos, personas, fecha, ignorarId: reserva.id }), [turnos, mesasVisibles, ocupadas, bloqueos, personas, fecha, reserva.id])
  const estados = useMemo(() => estadoMesas({ mesas: mesasVisibles, ocupadas, bloqueos, hora, ignorarId: reserva.id }), [mesasVisibles, ocupadas, bloqueos, hora, reserva.id])
  const mesaValida = hora && libres[hora]?.includes(mesaId)
  const sinCambios = fecha === reserva.fecha && hora === reserva.hora && personas === reserva.personas && mesaId === reserva.mesaId

  const cambiarFecha = useCallback((f) => { setFecha(f); setError('') }, [])
  const cambiarHora = useCallback((h) => { setHora(h); setError('') }, [])
  const elegirMesa = useCallback((id) => { setMesaId(id); setError('') }, [])

  const guardar = async () => {
    setGuardando(true); setError('')
    try {
      await onGuardar({ fecha, hora, personas, mesaId })
    } catch (e) {
      setError(e.message)
      if (e.status === 409 || e.status === 422) recargar()
    } finally { setGuardando(false) }
  }

  const nombreMesa = mesas.find((m) => m.id === mesaId)?.nombre
  return (
    <Modal abierto titulo={modo === 'admin' ? `Editar reserva de ${reserva.nombres} ${reserva.apellidos}` : 'Modificar mi reserva'} onCerrar={onCerrar} ancho={820}
      acciones={<>
        <button className="btn btn--ghost" onClick={onCerrar}>Cancelar</button>
        <button className="btn" onClick={guardar} disabled={!mesaValida || sinCambios || guardando}>{guardando ? 'Guardando…' : 'Guardar cambios'}</button>
      </>}>
      <p className="muted editor__antes">Antes: {formatoLargo(reserva.fecha)} · {reserva.hora} · {reserva.personas} personas · {mesasProp?.find((m) => m.id === reserva.mesaId)?.nombre || restaurante.mesas.find((m) => m.id === reserva.mesaId)?.nombre || 'Mesa'}</p>
      <div className="editor">
        <div>
          <span className="lbl">Fecha</span>
          <Calendario seleccion={fecha} onSelect={cambiarFecha} bloquearPasado diasCerrados={diasCerrados} />
          <label className="lbl" htmlFor="ed-personas">Personas</label>
          <div className="contador">
            <button type="button" className="icon-btn" onClick={() => setPersonas((p) => Math.max(1, p - 1))} aria-label="Menos personas">−</button>
            <input id="ed-personas" className="input contador__n" type="number" min={1} max={maxPersonas} value={personas}
              onChange={(e) => setPersonas(Math.min(maxPersonas, Math.max(1, +e.target.value || 1)))} />
            <button type="button" className="icon-btn" onClick={() => setPersonas((p) => Math.min(maxPersonas, p + 1))} aria-label="Más personas">+</button>
          </div>
          {modo === 'cliente' && !reserva.garantia && <p className="hint hint--info">Para 6 o más personas se pide garantía: haz una nueva reserva o llama al restaurante.</p>}
        </div>
        <div>
          <span className="lbl">Hora {cargando && <small className="muted">· actualizando…</small>}</span>
          <SelectorHorario turnos={turnos} valor={hora} onChange={cambiarHora} libresPorHora={libres} />
          {turnos.length > 0 && <LeyendaHoras personas={personas} />}
          <span className="lbl">Mesa</span>
          <MapaMesas mesas={mesasVisibles} estados={estados} personas={personas} seleccion={mesaId} onSelect={elegirMesa} plano />
          <div className="leyenda"><span className="ley ley--libre">Libre</span><span className="ley ley--sel">Elegida</span><span className="ley ley--ocupada">Ocupada</span><span className="ley ley--bloqueada">Bloqueada</span></div>
        </div>
      </div>
      {hora && !mesaValida && !cargando && <p className="aviso aviso--warn" role="alert">{nombreMesa || 'La mesa'} no está libre a las {hora} para {personas} personas. Elige otra mesa u otra hora.</p>}
      {mesaValida && !sinCambios && <p className="aviso aviso--ok">Nuevo: {formatoLargo(fecha)} · {hora} · {personas} personas · {nombreMesa}</p>}
      {error && <p className="aviso aviso--error" role="alert">{error}</p>}
      {modo === 'cliente' && <p className="hint hint--gris">Al modificarla, tu reserva vuelve a quedar “por reconfirmar” y te llegará un nuevo recordatorio.</p>}
    </Modal>
  )
}
