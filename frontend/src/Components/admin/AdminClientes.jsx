import { useCallback, useEffect, useMemo, useState } from 'react'
import { useUi } from '../../context/UiContext'
import { api } from '../../api/endpoints'
import { normalizar } from '../../utils/buscar'
import { formatoCorto } from '../../utils/fechas'
import Modal from '../ui/Modal'
import Campo from '../ui/Campo'
import Cargando from '../ui/Cargando'
import { validar, repetido, erroresApi, REGLAS_CLIENTE } from '../../utils/validar'

const VACIO = { dni: '', nombres: '', apellidos: '', celular: '', correo: '' }
const POR_PAGINA = 30
const ESTADO = { pendiente: 'Pendiente', confirmada: 'Confirmada', atendida: 'Atendida', cancelada: 'Cancelada', no_asistio: 'No asistió' }

/**
 * CRUD de clientes (tabla cliente): registrar, listar, modificar y eliminar.
 * "Ver reservas" usa el procedimiento almacenado Listareservas, que une reserva, cliente y mesa.
 */
export default function AdminClientes() {
  const { sesion, notificar } = useUi()
  const [lista, setLista] = useState(null)
  const [buscar, setBuscar] = useState('')
  const [ver, setVer] = useState(POR_PAGINA)
  const [form, setForm] = useState(null)
  const [campos, setCampos] = useState({})
  const [error, setError] = useState('')
  const [borrar, setBorrar] = useState(null)
  const [historial, setHistorial] = useState(null) // { cliente, filas }

  const cargar = useCallback(() => api.clientesAdmin(sesion.token).then(setLista).catch((e) => { setLista([]); notificar(e.message, 'error') }), [sesion.token, notificar])
  useEffect(() => { cargar() }, [cargar])

  const filtrados = useMemo(() => {
    const palabras = normalizar(buscar).split(/\s+/).filter(Boolean)
    if (!lista || !palabras.length) return lista || []
    return lista.filter((c) => { const f = normalizar(`${c.nombres} ${c.apellidos} ${c.dni} ${c.celular} ${c.correo}`); return palabras.every((p) => f.includes(p)) })
  }, [lista, buscar])

  const abrir = (c) => { setCampos({}); setError(''); setForm(c ? { ...c } : { ...VACIO }) }
  const guardar = async (e) => {
    e.preventDefault(); setError('')
    // Validación: vacíos, formato y DNI repetido (la API vuelve a validar)
    const errs = validar(form, REGLAS_CLIENTE)
    if (!errs.dni && repetido(lista, 'dni', form.dni, form.id)) errs.dni = 'Ya existe un cliente con ese DNI.'
    setCampos(errs)
    if (Object.keys(errs).length) return
    const datos = Object.fromEntries(Object.keys(VACIO).map((k) => [k, String(form[k]).trim()]))
    try {
      const { data, message } = form.id ? await api.editarCliente(sesion.token, form.id, datos) : await api.crearCliente(sesion.token, datos)
      setLista((l) => (form.id ? l.map((c) => (c.id === data.id ? data : c)) : [data, ...l]))
      notificar(`${message}: ${data.nombres} ${data.apellidos}`); setForm(null)
    } catch (err) { const c = erroresApi(err); setCampos(c); if (!Object.keys(c).length) setError(err.message) }
  }
  const eliminar = async () => {
    const c = borrar; setBorrar(null)
    try { await api.eliminarCliente(sesion.token, c.id); setLista((l) => l.filter((x) => x.id !== c.id)); notificar('Cliente eliminado.') } catch (err) { notificar(err.message, 'error') }
  }
  const verReservas = async (c) => {
    setHistorial({ cliente: c, filas: null })
    try { const filas = await api.listaReservas(sesion.token); setHistorial({ cliente: c, filas: filas.filter((f) => f.dni === c.dni) }) } catch (err) { setHistorial(null); notificar(err.message, 'error') }
  }

  if (!lista) return <section className="card"><Cargando filas={4} texto="Cargando clientes" /></section>

  return (
    <section className="card">
      <div className="seccion__top">
        <div><h2 className="h3">Clientes</h2><span className="muted">{lista.length} clientes · se registran solos al reservar con su DNI</span></div>
        <button className="btn btn--sm" onClick={() => abrir(null)}>+ Nuevo cliente</button>
      </div>
      <div className="buscador" role="search">
        <span className="buscador__lupa" aria-hidden="true">🔍</span>
        <input className="input buscador__input" type="search" value={buscar} onChange={(e) => { setBuscar(e.target.value); setVer(POR_PAGINA) }}
          placeholder="Buscar por nombre, DNI, celular o correo" aria-label="Buscar clientes" />
        {buscar && <button type="button" className="buscador__x" onClick={() => setBuscar('')} aria-label="Limpiar búsqueda">×</button>}
      </div>
      {!filtrados.length ? <p className="vacio">{buscar ? 'Ningún cliente coincide con la búsqueda.' : 'Aún no tienes clientes.'}</p> : (
        <div className="tabla-scroll">
          <table className="tabla">
            <thead><tr><th>Cliente</th><th>DNI</th><th>Celular</th><th>Correo</th><th>Reservas</th><th /></tr></thead>
            <tbody>
              {filtrados.slice(0, ver).map((c) => (
                <tr key={c.id}>
                  <td className="num">{c.apellidos}, {c.nombres}</td>
                  <td>{c.dni}</td>
                  <td>{c.celular}</td>
                  <td>{c.correo}</td>
                  <td>{c.reservas}{c.inasistencias > 0 && <span className="chip chip--red chip--mini" title="Inasistencias">{c.inasistencias} falta{c.inasistencias > 1 ? 's' : ''}</span>}</td>
                  <td className="tabla__acciones">
                    {c.reservas > 0 && <button className="mini mini--ghost" onClick={() => verReservas(c)}>Ver reservas</button>}
                    <button className="mini mini--ghost" onClick={() => abrir(c)}>Editar</button>
                    <button className="mini mini--danger" onClick={() => setBorrar(c)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtrados.length > ver && <button className="btn btn--ghost btn--sm mas" onClick={() => setVer(ver + POR_PAGINA)}>Mostrar más ({filtrados.length - ver} restantes)</button>}
        </div>
      )}

      <Modal abierto={!!form} titulo={form?.id ? 'Editar cliente' : 'Nuevo cliente'} onCerrar={() => setForm(null)}>
        {form && (
          <form onSubmit={guardar} noValidate className="form-grid">
            <Campo id="cl-dni" label="DNI" error={campos.dni}><input inputMode="numeric" maxLength={8} value={form.dni} onChange={(e) => setForm({ ...form, dni: e.target.value.replace(/\D/g, '') })} placeholder="8 dígitos" /></Campo>
            <Campo id="cl-cel" label="Celular" error={campos.celular}><input inputMode="numeric" maxLength={9} value={form.celular} onChange={(e) => setForm({ ...form, celular: e.target.value.replace(/\D/g, '') })} placeholder="9XXXXXXXX" /></Campo>
            <Campo id="cl-nom" label="Nombres" error={campos.nombres}><input maxLength={100} value={form.nombres} onChange={(e) => setForm({ ...form, nombres: e.target.value })} /></Campo>
            <Campo id="cl-ape" label="Apellidos" error={campos.apellidos}><input maxLength={100} value={form.apellidos} onChange={(e) => setForm({ ...form, apellidos: e.target.value })} /></Campo>
            <Campo id="cl-cor" label="Correo" error={campos.correo} className="span-2"><input type="email" maxLength={100} value={form.correo} onChange={(e) => setForm({ ...form, correo: e.target.value })} /></Campo>
            {form.id && form.reservas > 0 && <p className="muted span-2">Los cambios también se verán en sus {form.reservas} reservas.</p>}
            {error && <p className="aviso aviso--error span-2" role="alert">{error}</p>}
            <div className="modal__acciones span-2"><button type="button" className="btn btn--ghost" onClick={() => setForm(null)}>Cancelar</button><button className="btn">Guardar</button></div>
          </form>
        )}
      </Modal>

      <Modal abierto={!!borrar} titulo="¿Eliminar al cliente?" onCerrar={() => setBorrar(null)}
        acciones={<><button className="btn btn--ghost" onClick={() => setBorrar(null)}>Volver</button><button className="btn" onClick={eliminar}>Eliminar</button></>}>
        <p>{borrar?.nombres} {borrar?.apellidos} (DNI {borrar?.dni}).{borrar?.reservas > 0 ? ' Tiene reservas: la API no permitirá eliminarlo para no perder el historial.' : ''}</p>
      </Modal>

      <Modal abierto={!!historial} titulo={historial ? `Reservas de ${historial.cliente.nombres} ${historial.cliente.apellidos}` : ''} onCerrar={() => setHistorial(null)}>
        {historial && (!historial.filas ? <Cargando filas={3} /> : (
          <div className="tabla-scroll">
            <p className="muted">Listado del procedimiento almacenado <code>Listareservas</code> (reserva + cliente + mesa).</p>
            <table className="tabla">
              <thead><tr><th>Fecha</th><th>Hora</th><th>Mesa</th><th>Personas</th><th>Estado</th></tr></thead>
              <tbody>
                {historial.filas.map((f) => (
                  <tr key={f.idreserva}>
                    <td>{formatoCorto(String(f.fechareserva).slice(0, 10))}</td>
                    <td>{f.horainicio}–{f.horafin}</td>
                    <td>{f.nombremessa} · {f.ubicacionmesa}</td>
                    <td>{f.cantidadpersonas}</td>
                    <td>{ESTADO[f.estado] || f.estado}{f.motivo ? ` · ${f.motivo}` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </Modal>
    </section>
  )
}
