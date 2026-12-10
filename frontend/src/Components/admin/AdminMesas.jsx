import { useState, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useUi } from '../../context/UiContext'
import { api } from '../../api/endpoints'
import { mesaGuardada, bloqueoGuardado, bloqueoEliminado } from '../../store/adminSlice'
import { restauranteActualizado } from '../../store/catalogoSlice'
import { hoyISO, formatoCorto, NOMBRE_DIA, aHora, aMinutos } from '../../utils/fechas'
import Modal from '../ui/Modal'
import Campo from '../ui/Campo'
import { validar, repetido, erroresApi, REGLAS_MESA, REGLAS_BLOQUEO } from '../../utils/validar'

const MEDIAS_HORAS = Array.from({ length: 37 }, (_, i) => aHora(360 + i * 30)) // 06:00 a 24:00
const MESA_VACIA = { nombre: '', capacidad: 4, zona: 'Salón', descripcion: '' }

export default function AdminMesas({ resto }) {
  const dispatch = useDispatch()
  const { sesion, notificar } = useUi()
  const mesas = useSelector((s) => s.admin.mesas)
  const bloqueos = useSelector((s) => s.admin.bloqueos)
  const reservas = useSelector((s) => s.admin.reservas)
  const [form, setForm] = useState(null) // { id?, nombre, capacidad, zona, descripcion }
  const [errorMesa, setErrorMesa] = useState('')
  const [camposMesa, setCamposMesa] = useState({})
  const [camposBq, setCamposBq] = useState({})
  const [baja, setBaja] = useState(null)
  const [bq, setBq] = useState({ mesaId: '', fecha: hoyISO(), desde: '18:00', hasta: '22:00', motivo: '' })
  const [errorBq, setErrorBq] = useState('')
  const [horario, setHorario] = useState(resto.horario)
  const [errorHorario, setErrorHorario] = useState('')
  const [guardando, setGuardando] = useState(false)

  const activas = useMemo(() => mesas.filter((m) => m.activa !== false).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true })), [mesas])
  const zonas = useMemo(() => [...new Set(mesas.map((m) => m.zona))], [mesas])
  const futuras = (id) => reservas.filter((r) => r.mesaId === id && r.fecha >= hoyISO() && ['pendiente', 'confirmada'].includes(r.estado)).length
  const horarioCambiado = JSON.stringify(horario) !== JSON.stringify(resto.horario)

  // Mantiene sincronizado el catálogo público (lo que ve el comensal al reservar)
  const publicar = (lista) => dispatch(restauranteActualizado({ id: resto.id, mesas: lista.filter((m) => m.activa !== false) }))

  const guardarMesa = async (e) => {
    e.preventDefault(); setErrorMesa('')
    // Validación: campos vacíos y nombre repetido (también lo valida la API)
    const errs = validar(form, REGLAS_MESA)
    if (!errs.nombre && repetido(mesas, 'nombre', form.nombre, form.id)) errs.nombre = 'Ya existe una mesa con ese nombre.'
    setCamposMesa(errs)
    if (Object.keys(errs).length) return
    setGuardando(true)
    try {
      const datos = { nombre: form.nombre, capacidad: +form.capacidad, zona: form.zona, descripcion: form.descripcion }
      const { data, message } = form.id ? await api.editarMesa(sesion.token, form.id, datos) : await api.crearMesa(sesion.token, datos)
      dispatch(mesaGuardada(data))
      publicar(form.id ? mesas.map((m) => (m.id === data.id ? data : m)) : [...mesas, data])
      notificar(`${message}: ${data.nombre} (${data.capacidad} personas, ${data.zona}).`); setForm(null)
    } catch (err) { const c = erroresApi(err); setCamposMesa(c); if (!Object.keys(c).length) setErrorMesa(err.message) } finally { setGuardando(false) }
  }
  const darDeBaja = async () => {
    const m = baja; setBaja(null)
    try {
      const { data } = await api.eliminarMesa(sesion.token, m.id)
      dispatch(mesaGuardada(data)); publicar(mesas.map((x) => (x.id === data.id ? data : x))); notificar(`${m.nombre} dada de baja.`)
    } catch (err) { notificar(err.message, 'error') }
  }
  const bloquear = async (e) => {
    e.preventDefault(); setErrorBq('')
    const errs = validar(bq, REGLAS_BLOQUEO)
    // Unicidad: la misma mesa no puede tener dos bloqueos que se crucen ese día
    const choque = !errs.hasta && bloqueos.find((b) => b.mesaId === +bq.mesaId && b.fecha === bq.fecha && aMinutos(b.desde) < aMinutos(bq.hasta) && aMinutos(bq.desde) < aMinutos(b.hasta))
    if (choque) errs.mesaId = `Esa mesa ya está bloqueada de ${choque.desde} a ${choque.hasta} ese día.`
    setCamposBq(errs)
    if (Object.keys(errs).length) return
    try {
      const { data } = await api.crearBloqueo(sesion.token, { ...bq, mesaId: +bq.mesaId })
      dispatch(bloqueoGuardado(data)); setBq({ ...bq, motivo: '' })
      notificar(`${mesas.find((m) => m.id === data.mesaId)?.nombre} bloqueada el ${formatoCorto(data.fecha)} de ${data.desde} a ${data.hasta}.`)
    } catch (err) { const c = erroresApi(err); setCamposBq(c); if (!Object.keys(c).length) setErrorBq(err.message) }
  }
  const quitarBloqueo = async (b) => {
    try { await api.eliminarBloqueo(sesion.token, b.id); dispatch(bloqueoEliminado(b.id)); notificar('Bloqueo eliminado: la mesa vuelve a estar disponible.') } catch (err) { notificar(err.message, 'error') }
  }
  const cambiarDia = (dia, campo, valor) => { setErrorHorario(''); setHorario((h) => h.map((x) => (x.dia === dia ? { ...x, [campo]: valor } : x))) }
  const guardarHorario = async () => {
    setErrorHorario('')
    try {
      const { data, message } = await api.guardarHorario(sesion.token, horario)
      dispatch(restauranteActualizado({ id: resto.id, horario: data })); setHorario(data); notificar(message)
    } catch (err) { setErrorHorario(err.message) }
  }

  return (
    <div className="admin-mesas">
      {/* ---------- Mesas ---------- */}
      <section className="card">
        <div className="seccion__top"><h2 className="h3">Mesas ({activas.length})</h2><button className="btn btn--sm" onClick={() => { setErrorMesa(''); setCamposMesa({}); setForm(MESA_VACIA) }}>+ Nueva mesa</button></div>
        <div className="tabla-scroll">
          <table className="tabla">
            <thead><tr><th>Mesa</th><th>Capacidad</th><th>Zona</th><th>Reservas futuras</th><th /></tr></thead>
            <tbody>
              {activas.map((m) => (
                <tr key={m.id}>
                  <td><strong>{m.nombre}</strong>{m.descripcion && <small className="muted"> · {m.descripcion}</small>}</td>
                  <td>{m.capacidad} pers.</td><td>{m.zona}</td><td>{futuras(m.id)}</td>
                  <td className="tabla__acciones">
                    <button className="mini mini--ghost" onClick={() => { setErrorMesa(''); setCamposMesa({}); setForm({ ...m }) }}>Editar</button>
                    <button className="mini mini--danger" onClick={() => setBaja(m)}>Dar de baja</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---------- Bloqueos ---------- */}
      <section className="card">
        <h2 className="h3">Bloquear mesa por fecha y hora</h2>
        <p className="muted">Para mantenimiento, eventos privados o mesas reservadas por teléfono. Mientras esté bloqueada nadie podrá reservarla.</p>
        <form className="form-bloqueo" onSubmit={bloquear} noValidate>
          <Campo id="b-mesa" label="Mesa" error={camposBq.mesaId}>
            <select value={bq.mesaId} onChange={(e) => setBq({ ...bq, mesaId: e.target.value })}>
              <option value="">Elegir…</option>{activas.map((m) => <option key={m.id} value={m.id}>{m.nombre} · {m.capacidad} pers · {m.zona}</option>)}
            </select>
          </Campo>
          <Campo id="b-fecha" label="Fecha" error={camposBq.fecha}><input type="date" min={hoyISO()} value={bq.fecha} onChange={(e) => setBq({ ...bq, fecha: e.target.value })} /></Campo>
          <Campo id="b-desde" label="Desde" error={camposBq.desde}><select value={bq.desde} onChange={(e) => setBq({ ...bq, desde: e.target.value })}>{MEDIAS_HORAS.map((h) => <option key={h}>{h}</option>)}</select></Campo>
          <Campo id="b-hasta" label="Hasta" error={camposBq.hasta}><select value={bq.hasta} onChange={(e) => setBq({ ...bq, hasta: e.target.value })}>{MEDIAS_HORAS.map((h) => <option key={h}>{h}</option>)}</select></Campo>
          <Campo id="b-motivo" label="Motivo" className="span-2" error={camposBq.motivo}><input placeholder="Ej. Mantenimiento, cumpleaños privado" value={bq.motivo} onChange={(e) => setBq({ ...bq, motivo: e.target.value })} /></Campo>
          <button className="btn">Bloquear</button>
        </form>
        {errorBq && <p className="aviso aviso--error" role="alert">{errorBq}</p>}
        {bloqueos.length ? (
          <ul className="bloqueos">
            {bloqueos.map((b) => (
              <li key={b.id}><span className="chip chip--choc">{mesas.find((m) => m.id === b.mesaId)?.nombre}</span>
                <span>{formatoCorto(b.fecha)} · {b.desde} – {b.hasta}</span><span className="muted">{b.motivo}</span>
                <button className="mini mini--ghost" onClick={() => quitarBloqueo(b)}>Quitar</button></li>
            ))}
          </ul>
        ) : <p className="vacio">No hay mesas bloqueadas.</p>}
      </section>

      {/* ---------- Horario ---------- */}
      <section className="card">
        <h2 className="h3">Horario de atención</h2>
        <p className="muted">Define qué días abres y en qué horario. El último turno de reserva es 90 minutos antes del cierre.</p>
        <div className="horario-ed">
          {horario.map((h) => (
            <div key={h.dia} className={`horario-ed__fila ${h.abierto ? '' : 'is-cerrado'}`}>
              <label className="switch"><input type="checkbox" checked={h.abierto} onChange={(e) => cambiarDia(h.dia, 'abierto', e.target.checked)} /><span className="switch__ui" /> <strong>{NOMBRE_DIA[h.dia]}</strong></label>
              {h.abierto ? (<>
                <select className="input" aria-label={`Apertura ${NOMBRE_DIA[h.dia]}`} value={h.apertura} onChange={(e) => cambiarDia(h.dia, 'apertura', e.target.value)}>{MEDIAS_HORAS.map((x) => <option key={x}>{x}</option>)}</select>
                <span>a</span>
                <select className="input" aria-label={`Cierre ${NOMBRE_DIA[h.dia]}`} value={h.cierre} onChange={(e) => cambiarDia(h.dia, 'cierre', e.target.value)}>{MEDIAS_HORAS.map((x) => <option key={x}>{x}</option>)}</select>
              </>) : <span className="muted">Cerrado</span>}
            </div>
          ))}
        </div>
        {errorHorario && <p className="aviso aviso--error" role="alert">{errorHorario}</p>}
        <div className="reservar__nav">
          <button className="btn btn--ghost" disabled={!horarioCambiado} onClick={() => { setHorario(resto.horario); setErrorHorario('') }}>Deshacer</button>
          <button className="btn" disabled={!horarioCambiado} onClick={guardarHorario}>Guardar horario</button>
        </div>
      </section>

      <Modal abierto={!!form} titulo={form?.id ? `Editar ${form.nombre}` : 'Nueva mesa'} onCerrar={() => setForm(null)}>
        {form && (
          <form onSubmit={guardarMesa} noValidate className="form-grid">
            <Campo id="m-nombre" label="Nombre" error={camposMesa.nombre}><input placeholder={`Mesa ${mesas.length + 1}`} maxLength={30} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></Campo>
            <Campo id="m-cap" label="Capacidad (personas)" error={camposMesa.capacidad}><input type="number" min={1} max={20} value={form.capacidad} onChange={(e) => setForm({ ...form, capacidad: e.target.value })} /></Campo>
            <Campo id="m-zona" label="Zona" error={camposMesa.zona}><input list="zonas" value={form.zona} onChange={(e) => setForm({ ...form, zona: e.target.value })} /></Campo>
            <datalist id="zonas">{zonas.map((z) => <option key={z} value={z} />)}</datalist>
            <Campo id="m-desc" label="Descripción (opcional)"><input placeholder="Junto a la ventana" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></Campo>
            {errorMesa && <p className="aviso aviso--error span-2" role="alert">{errorMesa}</p>}
            <div className="modal__acciones span-2"><button type="button" className="btn btn--ghost" onClick={() => setForm(null)}>Cancelar</button><button className="btn" disabled={guardando}>{form.id ? 'Guardar cambios' : 'Crear mesa'}</button></div>
          </form>
        )}
      </Modal>
      <Modal abierto={!!baja} titulo={`¿Dar de baja ${baja?.nombre}?`} onCerrar={() => setBaja(null)}
        acciones={<><button className="btn btn--ghost" onClick={() => setBaja(null)}>Volver</button><button className="btn" onClick={darDeBaja}>Dar de baja</button></>}>
        <p>La mesa dejará de aparecer para reservar. El historial de reservas se conserva.{baja && futuras(baja.id) > 0 && <b> Tiene {futuras(baja.id)} reserva(s) futura(s): primero muévelas.</b>}</p>
      </Modal>
    </div>
  )
}
