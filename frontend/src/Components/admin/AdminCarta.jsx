import { useEffect, useState, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useUi } from '../../context/UiContext'
import { api } from '../../api/endpoints'
import { cargarCarta } from '../../store/catalogoSlice'
import { soles } from '../../utils/fechas'
import Modal from '../ui/Modal'
import Cargando from '../ui/Cargando'
import Campo from '../ui/Campo'
import { validar, repetido, erroresApi, REGLAS_PLATO } from '../../utils/validar'

const CATEGORIAS = ['Entradas', 'Platos de fondo', 'Postres', 'Bebidas', 'Bebidas con alcohol']
const VACIO = { nombre: '', categoria: 'Platos de fondo', precio: '', descripcion: '', disponible: true }

export default function AdminCarta({ resto }) {
  const dispatch = useDispatch()
  const { sesion, notificar } = useUi()
  const platos = useSelector((s) => s.catalogo.cartas[resto.id])
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [campos, setCampos] = useState({})
  const [borrar, setBorrar] = useState(null)
  const [cat, setCat] = useState('Todas')

  useEffect(() => { dispatch(cargarCarta(resto.id)) }, [dispatch, resto.id])
  const recargar = () => dispatch(cargarCarta(resto.id))
  const lista = useMemo(() => (platos || []).filter((p) => cat === 'Todas' || p.categoria === cat), [platos, cat])

  const guardar = async (e) => {
    e.preventDefault(); setError('')
    // Validación: campos vacíos y plato repetido (también lo valida la API)
    const errs = validar(form, REGLAS_PLATO)
    if (!errs.nombre && repetido(platos, 'nombre', form.nombre, form.id)) errs.nombre = 'Ese plato ya está en la carta.'
    setCampos(errs)
    if (Object.keys(errs).length) return
    const datos = { ...form, nombre: form.nombre.trim(), precio: +form.precio }
    try {
      const { message } = form.id ? await api.editarPlato(sesion.token, form.id, datos) : await api.crearPlato(sesion.token, datos)
      notificar(`${message}: ${form.nombre} · ${soles(datos.precio)}`); setForm(null); recargar()
    } catch (err) { const c = erroresApi(err); setCampos(c); if (!Object.keys(c).length) setError(err.message) }
  }
  const alternar = async (p) => {
    try { await api.editarPlato(sesion.token, p.id, { ...p, disponible: !p.disponible }); recargar(); notificar(`${p.nombre}: ${p.disponible ? 'marcado como agotado' : 'disponible otra vez'}.`) } catch (err) { notificar(err.message, 'error') }
  }
  const eliminar = async () => {
    const p = borrar; setBorrar(null)
    try { await api.eliminarPlato(sesion.token, p.id); recargar(); notificar(`${p.nombre} eliminado de la carta.`) } catch (err) { notificar(err.message, 'error') }
  }

  if (!platos) return <Cargando />
  return (
    <section className="card">
      <div className="seccion__top"><h2 className="h3">Carta y precios ({platos.length} platos)</h2><button className="btn btn--sm" onClick={() => { setError(''); setCampos({}); setForm(VACIO) }}>+ Nuevo plato</button></div>
      <div className="chips">{['Todas', ...CATEGORIAS].map((c) => <button key={c} className={`chip ${cat === c ? 'is-sel' : ''}`} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="tabla-scroll">
        <table className="tabla">
          <thead><tr><th>Plato</th><th>Categoría</th><th>Precio</th><th>Disponible</th><th /></tr></thead>
          <tbody>
            {lista.map((p) => (
              <tr key={p.id} className={p.disponible ? '' : 'is-off'}>
                <td><strong>{p.nombre}</strong><br /><small className="muted">{p.descripcion}</small></td>
                <td>{p.categoria}</td><td className="num">{soles(p.precio)}</td>
                <td><label className="switch"><input type="checkbox" checked={p.disponible} onChange={() => alternar(p)} aria-label={`${p.nombre} disponible`} /><span className="switch__ui" /></label></td>
                <td className="tabla__acciones"><button className="mini mini--ghost" onClick={() => { setError(''); setCampos({}); setForm({ ...p }) }}>Editar</button><button className="mini mini--danger" onClick={() => setBorrar(p)}>Eliminar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Modal abierto={!!form} titulo={form?.id ? 'Editar plato' : 'Nuevo plato'} onCerrar={() => setForm(null)}>
        {form && (
          <form onSubmit={guardar} noValidate className="form-grid">
            <Campo id="p-nombre" label="Nombre" className="span-2" error={campos.nombre}><input maxLength={100} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></Campo>
            <Campo id="p-cat" label="Categoría" error={campos.categoria}><select value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</select></Campo>
            <Campo id="p-precio" label="Precio (S/)" error={campos.precio}><input type="number" step="0.10" min="0" value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} /></Campo>
            <div className="span-2"><label className="lbl" htmlFor="p-desc">Descripción</label><textarea id="p-desc" rows={2} className="input" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></div>
            <label className="check span-2"><input type="checkbox" checked={form.disponible} onChange={(e) => setForm({ ...form, disponible: e.target.checked })} /> Disponible hoy</label>
            {error && <p className="aviso aviso--error span-2" role="alert">{error}</p>}
            <div className="modal__acciones span-2"><button type="button" className="btn btn--ghost" onClick={() => setForm(null)}>Cancelar</button><button className="btn">Guardar</button></div>
          </form>
        )}
      </Modal>
      <Modal abierto={!!borrar} titulo={`¿Eliminar ${borrar?.nombre}?`} onCerrar={() => setBorrar(null)}
        acciones={<><button className="btn btn--ghost" onClick={() => setBorrar(null)}>Volver</button><button className="btn" onClick={eliminar}>Eliminar</button></>}>
        <p>Dejará de aparecer en la carta. Si solo se acabó hoy, mejor desactiva “Disponible”.</p>
      </Modal>
    </section>
  )
}
