import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useUi } from '../../context/UiContext'
import { api } from '../../api/endpoints'
import { promoGuardada, promoEliminada } from '../../store/adminSlice'
import { cargarCarta } from '../../store/catalogoSlice'
import { hoyISO, sumarDias } from '../../utils/fechas'
import PromoCard from '../carta/PromoCard'
import Modal from '../ui/Modal'
import Campo from '../ui/Campo'
import { validar, repetido, erroresApi, REGLAS_PROMO } from '../../utils/validar'

const VACIO = () => ({ titulo: '', etiqueta: '', descripcion: '', dias: 'Todos los días', hasta: sumarDias(hoyISO(), 30), activa: true })

export default function AdminPromociones({ resto }) {
  const dispatch = useDispatch()
  const { sesion, notificar } = useUi()
  const promos = useSelector((s) => s.admin.promos)
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [campos, setCampos] = useState({})
  const [borrar, setBorrar] = useState(null)
  const refrescarPublico = () => dispatch(cargarCarta(resto.id))

  const guardar = async (e) => {
    e.preventDefault(); setError('')
    // Validación: campos vacíos, fecha pasada y título repetido (también lo valida la API)
    const errs = validar(form, REGLAS_PROMO)
    if (!errs.hasta && form.hasta < hoyISO()) errs.hasta = 'La fecha de vigencia no puede estar en el pasado.'
    if (!errs.titulo && repetido(promos, 'titulo', form.titulo, form.id)) errs.titulo = 'Ya tienes una promoción con ese título.'
    setCampos(errs)
    if (Object.keys(errs).length) return
    try {
      const { data, message } = form.id ? await api.editarPromo(sesion.token, form.id, form) : await api.crearPromo(sesion.token, form)
      dispatch(promoGuardada(data)); refrescarPublico(); notificar(`${message}: ${data.titulo}`); setForm(null)
    } catch (err) { const c = erroresApi(err); setCampos(c); if (!Object.keys(c).length) setError(err.message) }
  }
  const alternar = async (p) => {
    try { const { data } = await api.editarPromo(sesion.token, p.id, { ...p, activa: !p.activa }); dispatch(promoGuardada(data)); refrescarPublico() } catch (err) { notificar(err.message, 'error') }
  }
  const eliminar = async () => {
    const p = borrar; setBorrar(null)
    try { await api.eliminarPromo(sesion.token, p.id); dispatch(promoEliminada(p.id)); refrescarPublico(); notificar('Promoción eliminada.') } catch (err) { notificar(err.message, 'error') }
  }

  return (
    <section className="card">
      <div className="seccion__top"><h2 className="h3">Promociones</h2><button className="btn btn--sm" onClick={() => { setError(''); setCampos({}); setForm(VACIO()) }}>+ Nueva promoción</button></div>
      {!promos.length && <p className="vacio">Aún no tienes promociones.</p>}
      <div className="promos">
        {promos.map((p) => (
          <div key={p.id} className="promo-admin">
            <PromoCard promo={p} />
            <div className="promo-admin__acciones">
              <label className="switch"><input type="checkbox" checked={p.activa} onChange={() => alternar(p)} aria-label={`${p.titulo} visible`} /><span className="switch__ui" /> {p.activa ? 'Visible' : 'Oculta'}</label>
              {p.hasta < hoyISO() && <span className="chip chip--red">Vencida</span>}
              <button className="mini mini--ghost" onClick={() => { setError(''); setCampos({}); setForm({ ...p }) }}>Editar</button>
              <button className="mini mini--danger" onClick={() => setBorrar(p)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>
      <Modal abierto={!!form} titulo={form?.id ? 'Editar promoción' : 'Nueva promoción'} onCerrar={() => setForm(null)}>
        {form && (
          <form onSubmit={guardar} noValidate className="form-grid">
            <Campo id="pr-t" label="Título" error={campos.titulo}><input maxLength={100} value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Martes de pasta" /></Campo>
            <Campo id="pr-e" label="Beneficio" error={campos.etiqueta}><input maxLength={20} value={form.etiqueta} onChange={(e) => setForm({ ...form, etiqueta: e.target.value })} placeholder="-20%, 2x1, S/ 45" /></Campo>
            <Campo id="pr-d" label="Descripción (opcional)" className="span-2"><input value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></Campo>
            <Campo id="pr-dias" label="Días" error={campos.dias}><input value={form.dias} onChange={(e) => setForm({ ...form, dias: e.target.value })} /></Campo>
            <Campo id="pr-h" label="Válida hasta" error={campos.hasta}><input type="date" min={hoyISO()} value={form.hasta} onChange={(e) => setForm({ ...form, hasta: e.target.value })} /></Campo>
            <label className="check span-2"><input type="checkbox" checked={form.activa} onChange={(e) => setForm({ ...form, activa: e.target.checked })} /> Mostrar a los comensales</label>
            {form.titulo && form.etiqueta && <div className="span-2"><span className="lbl">Vista previa</span><PromoCard promo={form} /></div>}
            {error && <p className="aviso aviso--error span-2" role="alert">{error}</p>}
            <div className="modal__acciones span-2"><button type="button" className="btn btn--ghost" onClick={() => setForm(null)}>Cancelar</button><button className="btn">Publicar</button></div>
          </form>
        )}
      </Modal>
      <Modal abierto={!!borrar} titulo="¿Eliminar la promoción?" onCerrar={() => setBorrar(null)}
        acciones={<><button className="btn btn--ghost" onClick={() => setBorrar(null)}>Volver</button><button className="btn" onClick={eliminar}>Eliminar</button></>}>
        <p>{borrar?.titulo} dejará de mostrarse.</p>
      </Modal>
    </section>
  )
}
