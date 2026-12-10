import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useUi } from '../../context/UiContext'
import { api } from '../../api/endpoints'
import { promoGuardada, promoEliminada } from '../../store/adminSlice'
import { cargarCarta } from '../../store/catalogoSlice'
import { hoyISO, sumarDias } from '../../utils/fechas'
import PromoCard from '../carta/PromoCard'
import Modal from '../ui/Modal'

const VACIO = () => ({ titulo: '', etiqueta: '', descripcion: '', dias: 'Todos los días', hasta: sumarDias(hoyISO(), 30), activa: true })

export default function AdminPromociones({ resto }) {
  const dispatch = useDispatch()
  const { sesion, notificar } = useUi()
  const promos = useSelector((s) => s.admin.promos)
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  const [borrar, setBorrar] = useState(null)
  const refrescarPublico = () => dispatch(cargarCarta(resto.id))

  const guardar = async (e) => {
    e.preventDefault(); setError('')
    try {
      const { data, message } = form.id ? await api.editarPromo(sesion.token, form.id, form) : await api.crearPromo(sesion.token, form)
      dispatch(promoGuardada(data)); refrescarPublico(); notificar(`${message}: ${data.titulo}`); setForm(null)
    } catch (err) { setError(err.message) }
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
      <div className="seccion__top"><h2 className="h3">Promociones</h2><button className="btn btn--sm" onClick={() => { setError(''); setForm(VACIO()) }}>+ Nueva promoción</button></div>
      {!promos.length && <p className="vacio">Aún no tienes promociones.</p>}
      <div className="promos">
        {promos.map((p) => (
          <div key={p.id} className="promo-admin">
            <PromoCard promo={p} />
            <div className="promo-admin__acciones">
              <label className="switch"><input type="checkbox" checked={p.activa} onChange={() => alternar(p)} aria-label={`${p.titulo} visible`} /><span className="switch__ui" /> {p.activa ? 'Visible' : 'Oculta'}</label>
              {p.hasta < hoyISO() && <span className="chip chip--red">Vencida</span>}
              <button className="mini mini--ghost" onClick={() => { setError(''); setForm({ ...p }) }}>Editar</button>
              <button className="mini mini--danger" onClick={() => setBorrar(p)}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>
      <Modal abierto={!!form} titulo={form?.id ? 'Editar promoción' : 'Nueva promoción'} onCerrar={() => setForm(null)}>
        {form && (
          <form onSubmit={guardar} noValidate className="form-grid">
            <div><label className="lbl" htmlFor="pr-t">Título</label><input id="pr-t" className="input" value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Martes de pasta" /></div>
            <div><label className="lbl" htmlFor="pr-e">Beneficio</label><input id="pr-e" className="input" value={form.etiqueta} onChange={(e) => setForm({ ...form, etiqueta: e.target.value })} placeholder="-20%, 2x1, S/ 45" /></div>
            <div className="span-2"><label className="lbl" htmlFor="pr-d">Descripción</label><input id="pr-d" className="input" value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></div>
            <div><label className="lbl" htmlFor="pr-dias">Días</label><input id="pr-dias" className="input" value={form.dias} onChange={(e) => setForm({ ...form, dias: e.target.value })} /></div>
            <div><label className="lbl" htmlFor="pr-h">Válida hasta</label><input id="pr-h" type="date" min={hoyISO()} className="input" value={form.hasta} onChange={(e) => setForm({ ...form, hasta: e.target.value })} /></div>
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
