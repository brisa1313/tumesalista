import { useState, useMemo, useCallback, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { selectRestaurantes } from '../../store/catalogoSlice'
import { api } from '../../api/endpoints'
import { useOcupacion } from '../../hooks/useOcupacion'
import { useUi } from '../../context/UiContext'
import { disponibilidad, estadoMesas, requiereGarantia, erroresDe, REGLAS, turnosDelDia, mesasAdecuadas } from '../../utils/reglas'
import { hoyISO, sumarDias, formatoLargo, soles } from '../../utils/fechas'
import SelectorRestaurante from '../reserva/SelectorRestaurante'
import Calendario from '../reserva/Calendario'
import SelectorHorario from '../reserva/SelectorHorario'
import MapaMesas from '../reserva/MapaMesas'
import MensajeSimulado from '../reserva/MensajeSimulado'
import Modal from '../ui/Modal'
import Cargando from '../ui/Cargando'
import LeyendaHoras from '../reserva/LeyendaHoras'
import VerCartaModal from '../carta/VerCartaModal'

const PASOS = ['Restaurante', 'Fecha y hora', 'Mesa', 'Tus datos']
const VACIO = { dni: '', nombres: '', apellidos: '', celular: '', correo: '' }
// Motivo de la reserva (mejora de la ronda 2): ayuda al restaurante a preparar la mesa
const MOTIVOS = ['Cumpleaños', 'Aniversario', 'Cita', 'Reunión familiar', 'Reunión de trabajo', 'Otro']
const CAMPOS = [['dni', 'DNI', 'numeric', 8], ['celular', 'Celular', 'tel', 9], ['nombres', 'Nombres', 'text'], ['apellidos', 'Apellidos', 'text'], ['correo', 'Correo', 'email']]

// Primer día abierto desde hoy
const primerDiaAbierto = (horario) => { for (let i = 0; i < 14; i++) { const f = sumarDias(hoyISO(), i); if (turnosDelDia(horario, f).length) return f } return hoyISO() }

function FlujoReserva() {
  const restaurantes = useSelector(selectRestaurantes)
  const hoy = useSelector((s) => s.catalogo.resumenHoy)
  const { notificar } = useUi()
  const [params] = useSearchParams()
  const [paso, setPaso] = useState(params.get('r') ? 1 : 0)
  const [rid, setRid] = useState(Number(params.get('r')) || null)
  const resto = restaurantes.find((r) => r.id === rid)
  const [fecha, setFecha] = useState(hoyISO())
  const [personas, setPersonas] = useState(2)
  const [hora, setHora] = useState(null)
  const [mesaId, setMesaId] = useState(null)
  const [form, setForm] = useState(VACIO)
  const [operacion, setOperacion] = useState('')
  const [motivo, setMotivo] = useState('')
  const [detalle, setDetalle] = useState('')
  const [tocado, setTocado] = useState(false)
  const [politicas, setPoliticas] = useState(false)
  const [acepto, setAcepto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const [hecha, setHecha] = useState(null)
  const [respondiendo, setRespondiendo] = useState(false)
  const [cartaDe, setCartaDe] = useState(null) // restaurante cuya carta se está viendo

  // Al elegir restaurante se salta al primer día que atiende
  useEffect(() => { if (resto) setFecha((f) => (turnosDelDia(resto.horario, f).length ? f : primerDiaAbierto(resto.horario))) }, [resto])

  const { turnos, ocupadas, bloqueos, cargando, recargar } = useOcupacion(rid, fecha)
  const mesas = useMemo(() => resto?.mesas.filter((m) => m.activa !== false) || [], [resto])
  const maxPersonas = useMemo(() => Math.max(1, ...mesas.map((m) => m.capacidad)), [mesas])
  const diasCerrados = useMemo(() => resto?.horario.filter((h) => !h.abierto).map((h) => h.dia) || [], [resto])
  // Solo mesas del tamaño del grupo: 2 personas no ven las mesas de 6 (mejora de la ronda 2)
  const mesasGrupo = useMemo(() => mesasAdecuadas(mesas, personas), [mesas, personas])
  const libres = useMemo(() => disponibilidad({ turnos, mesas: mesasGrupo, ocupadas, bloqueos, personas, fecha }), [turnos, mesasGrupo, ocupadas, bloqueos, personas, fecha])
  const estados = useMemo(() => estadoMesas({ mesas: mesasGrupo, ocupadas, bloqueos, hora }), [mesasGrupo, ocupadas, bloqueos, hora])
  const garantia = requiereGarantia(personas)
  const errores = erroresDe(form)
  const errOperacion = garantia && !/^\d{6,12}$/.test(operacion) ? 'Ingresa el número de operación de Yape (6 a 12 dígitos).' : null

  // Si cambia la fecha o el grupo y la hora/mesa ya no sirven, se limpian
  useEffect(() => { if (hora && !libres[hora]?.length) setHora(null) }, [libres, hora])
  useEffect(() => { if (mesaId && !(hora && libres[hora]?.includes(mesaId))) setMesaId(null) }, [libres, hora, mesaId])

  const elegirResto = useCallback((id) => { setRid(id); setHora(null); setMesaId(null) }, [])
  const elegirFecha = useCallback((f) => { setFecha(f); setHora(null) }, [])
  const elegirMesa = useCallback((id) => setMesaId(id), [])

  const puedeSeguir = [!!resto, !!hora, !!mesaId][paso] ?? true
  const siguiente = () => {
    if (paso < 3) return setPaso(paso + 1)
    setTocado(true)
    if (Object.keys(errores).length || errOperacion) return
    setAcepto(false); setPoliticas(true)
  }

  const reservar = async () => {
    setEnviando(true); setError('')
    try {
      const { data } = await api.reservar({ restauranteId: rid, mesaId, fecha, hora, personas, ...form, motivo: motivo ? (detalle.trim() ? `${motivo}: ${detalle.trim()}` : motivo) : '', garantia: garantia ? { operacion } : undefined })
      setHecha(data); setPoliticas(false)
      notificar('¡Reserva registrada! Te llegará un recordatorio 2 h antes.')
      window.scrollTo?.(0, 0)
    } catch (e) {
      setPoliticas(false); setError(e.message)
      if (e.status === 409 || e.status === 422) { recargar(); if (/mesa|horario|ocupad/i.test(e.message)) { setMesaId(null); setPaso(2) } }
    } finally { setEnviando(false) }
  }

  const responder = async (estado) => {
    setRespondiendo(true)
    try {
      const { data } = await api.responderMiReserva(hecha.id, { dni: hecha.dni, celular: hecha.celular }, estado)
      setHecha(data); notificar(estado === 'confirmada' ? 'Asistencia confirmada.' : 'Reserva cancelada.')
    } catch (e) { notificar(e.message, 'error') } finally { setRespondiendo(false) }
  }

  if (!restaurantes.length) return <Cargando />

  // ---------- Confirmación ----------
  if (hecha) {
    const mesa = mesas.find((m) => m.id === hecha.mesaId)
    return (
      <div className="confirmada">
        <div className="card confirmada__card">
          <span className="confirmada__check" aria-hidden="true">✓</span>
          <h1 className="h2">¡Tu mesa está separada!</h1>
          <p className="muted">Código de reserva <strong>#{hecha.id}</strong></p>
          <dl className="resumen">
            <div><dt>Restaurante</dt><dd>{resto.nombre}</dd></div>
            <div><dt>Fecha</dt><dd>{formatoLargo(hecha.fecha)}</dd></div>
            <div><dt>Hora</dt><dd>{hecha.hora} – {hecha.horaFin}</dd></div>
            <div><dt>Mesa</dt><dd>{mesa?.nombre} · {mesa?.zona}</dd></div>
            <div><dt>Personas</dt><dd>{hecha.personas}</dd></div>
            {hecha.motivo && <div><dt>Motivo</dt><dd>{hecha.motivo}</dd></div>}
            {hecha.garantia && <div><dt>Garantía</dt><dd>{soles(hecha.garantia.monto)} (op. {hecha.garantia.operacion})</dd></div>}
          </dl>
          <p className="hint hint--info">Para ver, modificar o cancelar tu reserva entra a <b>Mis reservas</b> con tu DNI y celular.</p>
          <div className="hero__ctas"><Link className="btn" to="/mis-reservas">Ir a Mis reservas</Link><Link className="btn btn--ghost" to="/restaurantes">Volver a restaurantes</Link></div>
        </div>
        <div>
          <h2 className="h3">Así te llegará el recordatorio</h2>
          <p className="muted">2 horas antes te escribiremos al {hecha.celular}. En esta demostración puedes responder aquí mismo.</p>
          <MensajeSimulado reserva={hecha} restaurante={resto} onResponder={responder} respondiendo={respondiendo} />
        </div>
      </div>
    )
  }

  // ---------- Pasos ----------
  return (
    <>
      <ol className="pasos" aria-label="Pasos de la reserva">
        {PASOS.map((p, i) => (
          <li key={p} className={`pasos__item ${i === paso ? 'is-actual' : ''} ${i < paso ? 'is-hecho' : ''}`}>
            <button type="button" disabled={i > paso} onClick={() => setPaso(i)} aria-current={i === paso ? 'step' : undefined}><span>{i < paso ? '✓' : i + 1}</span><b className="pasos__txt">{p}</b></button>
          </li>
        ))}
      </ol>

      <div className="reservar">
        <div className="card reservar__main">
          {paso === 0 && (<>
            <h2 className="h3">¿Dónde quieres comer?</h2>
            <SelectorRestaurante restaurantes={restaurantes} valor={rid} onChange={elegirResto} activasHoy={hoy} onVerCarta={setCartaDe} />
          </>)}

          {paso === 1 && resto && (
            <div className="grid-2">
              <div>
                <h2 className="h3">Fecha</h2>
                <Calendario seleccion={fecha} onSelect={elegirFecha} bloquearPasado diasCerrados={diasCerrados} />
              </div>
              <div>
                <h2 className="h3">¿Cuántas personas?</h2>
                <div className="contador">
                  <button type="button" className="icon-btn" onClick={() => setPersonas((p) => Math.max(1, p - 1))} aria-label="Menos personas">−</button>
                  <output className="contador__n" aria-live="polite">{personas}</output>
                  <button type="button" className="icon-btn" onClick={() => setPersonas((p) => Math.min(maxPersonas, p + 1))} aria-label="Más personas">+</button>
                </div>
                {garantia && <p className="hint hint--info">Para {REGLAS.PERSONAS_GARANTIA} o más personas se pide una garantía de {soles(REGLAS.MONTO_GARANTIA)} por Yape (se descuenta de tu cuenta).</p>}
                <h2 className="h3">Hora {cargando && <small className="muted">· cargando…</small>}</h2>
                <SelectorHorario turnos={turnos} valor={hora} onChange={setHora} libresPorHora={libres} />
                {turnos.length > 0 && <LeyendaHoras personas={personas} />}
              </div>
            </div>
          )}

          {paso === 2 && resto && (<>
            <h2 className="h3">Elige tu mesa · {formatoLargo(fecha)}, {hora}</h2>
            <p className="muted mapa__nota">Te mostramos solo las mesas adecuadas para {personas} {personas === 1 ? 'persona' : 'personas'}, ubicadas en el plano del local.</p>
            <MapaMesas mesas={mesasGrupo} estados={estados} personas={personas} seleccion={mesaId} onSelect={elegirMesa} plano />
            <div className="leyenda"><span className="ley ley--libre">Libre</span><span className="ley ley--sel">Tu mesa</span><span className="ley ley--ocupada">Ocupada</span><span className="ley ley--bloqueada">No disponible</span></div>
          </>)}

          {paso === 3 && (<>
            <h2 className="h3">Tus datos</h2>
            <p className="muted">No necesitas crear cuenta. Con tu DNI y celular podrás ver o cambiar tu reserva.</p>
            <div className="form-grid">
              {CAMPOS.map(([k, l, tipo, max]) => (
                <div key={k} className={k === 'correo' ? 'span-2' : ''}>
                  <label className="lbl" htmlFor={`r-${k}`}>{l}</label>
                  <input id={`r-${k}`} className={`input ${tocado && errores[k] ? 'input--err' : ''}`} value={form[k]} maxLength={max}
                    inputMode={tipo === 'numeric' || tipo === 'tel' ? 'numeric' : undefined} type={tipo === 'email' ? 'email' : 'text'}
                    onChange={(e) => setForm({ ...form, [k]: max ? e.target.value.replace(/\D/g, '') : e.target.value })}
                    aria-invalid={!!(tocado && errores[k])} aria-describedby={`r-${k}-e`} />
                  {tocado && errores[k] && <p className="hint" id={`r-${k}-e`}>{errores[k]}</p>}
                </div>
              ))}
            </div>
            <div className="form-grid motivo">
              <div>
                <label className="lbl" htmlFor="r-motivo">¿Celebran algo? (opcional)</label>
                <select id="r-motivo" className="input" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
                  <option value="">Sin motivo especial</option>
                  {MOTIVOS.map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              {motivo && (
                <div>
                  <label className="lbl" htmlFor="r-detalle">Detalle para el restaurante (opcional)</label>
                  <input id="r-detalle" className="input" maxLength={100} value={detalle} onChange={(e) => setDetalle(e.target.value)}
                    placeholder={motivo === 'Cumpleaños' ? 'Ej. Llevamos torta' : motivo === 'Aniversario' ? 'Ej. Mesa tranquila' : 'Ej. Silla para bebé'} />
                </div>
              )}
            </div>
            {['Cumpleaños', 'Reunión familiar'].includes(motivo) && personas < 6 && (
              <p className="hint hint--info">¿Vienen más personas? Vuelve al paso 2: {resto.nombre} tiene mesas de hasta {maxPersonas} personas (desde 6 se pide una garantía de {soles(REGLAS.MONTO_GARANTIA)}).</p>
            )}
            {garantia && (
              <div className="yape">
                <strong>Garantía por Yape · {soles(REGLAS.MONTO_GARANTIA)}</strong>
                <p>Yapea a <b>{resto.whatsapp}</b> ({resto.nombre}) y escribe el número de operación. Se descuenta de tu consumo; si no asistes, no se devuelve.</p>
                <label className="lbl" htmlFor="r-op">N.º de operación</label>
                <input id="r-op" className={`input ${tocado && errOperacion ? 'input--err' : ''}`} inputMode="numeric" maxLength={12} value={operacion} onChange={(e) => setOperacion(e.target.value.replace(/\D/g, ''))} />
                {tocado && errOperacion && <p className="hint">{errOperacion}</p>}
              </div>
            )}
          </>)}
          {error && <p className="aviso aviso--error" role="alert">{error}</p>}
        </div>

        <aside className="card reservar__resumen">
          <h2 className="h3">Tu reserva</h2>
          <dl className="resumen">
            <div><dt>Restaurante</dt><dd>{resto?.nombre || '—'}</dd></div>
            {resto && <button type="button" className="link resumen__carta" onClick={() => setCartaDe(resto.id)}>🍽 Ver carta y promociones</button>}
            <div><dt>Fecha</dt><dd>{paso >= 1 && resto ? formatoLargo(fecha) : '—'}</dd></div>
            <div><dt>Hora</dt><dd>{hora || '—'}</dd></div>
            <div><dt>Personas</dt><dd>{personas}</dd></div>
            <div><dt>Mesa</dt><dd>{mesas.find((m) => m.id === mesaId)?.nombre || '—'}</dd></div>
            {motivo && <div><dt>Motivo</dt><dd>{motivo}</dd></div>}
          </dl>
          <div className="reservar__nav">
            {paso > 0 && <button className="btn btn--ghost" onClick={() => setPaso(paso - 1)}>Atrás</button>}
            <button key={`paso-${paso}`} className="btn" onClick={siguiente} disabled={!puedeSeguir}>{paso < 3 ? 'Continuar' : 'Reservar'}</button>
          </div>
        </aside>
      </div>

      {cartaDe && (
        <VerCartaModal resto={restaurantes.find((r) => r.id === cartaDe)} elegido={cartaDe === rid}
          onElegir={(id) => { elegirResto(id); setCartaDe(null); setPaso(1) }} onCerrar={() => setCartaDe(null)} />
      )}

      <Modal abierto={politicas} titulo="Antes de confirmar" onCerrar={() => setPoliticas(false)}
        acciones={<><button className="btn btn--ghost" onClick={() => setPoliticas(false)}>Volver</button>
          <button className="btn" onClick={reservar} disabled={!acepto || enviando}>{enviando ? 'Reservando…' : 'Confirmar reserva'}</button></>}>
        <ul className="politicas">
          <li><b>Recordatorio por WhatsApp:</b> 2 horas antes te escribiremos al {form.celular}. Si no respondes, el restaurante puede liberar tu mesa.</li>
          <li><b>Tolerancia:</b> te esperamos {REGLAS.TOLERANCIA_MIN} minutos. Después se marca como “No asistió”.</li>
          <li><b>Inasistencias:</b> con {REGLAS.MAX_INASISTENCIAS} inasistencias en 90 días tu DNI no podrá reservar por {REGLAS.DIAS_BLOQUEO} días.</li>
          <li><b>Cambios:</b> puedes modificar o cancelar en “Mis reservas” hasta 2 horas antes.</li>
          {garantia && <li><b>Garantía:</b> {soles(REGLAS.MONTO_GARANTIA)} por Yape, no reembolsable si no asistes.</li>}
        </ul>
        <label className="check"><input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} /> Entiendo y acepto estas condiciones</label>
      </Modal>
    </>
  )
}

// Al volver a entrar a /reservar (o cambiar ?r=) el flujo empieza de cero
export default function Reservar() {
  const { key } = useLocation()
  return <section className="contenedor seccion"><h1 className="h1">Reservar mesa</h1><FlujoReserva key={key} /></section>
}
