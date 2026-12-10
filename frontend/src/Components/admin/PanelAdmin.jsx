import { useEffect, useState, lazy, Suspense } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useUi } from '../../context/UiContext'
import { api } from '../../api/endpoints'
import { cargarPanel, panelCerrado } from '../../store/adminSlice'
import { selectRestaurante } from '../../store/catalogoSlice'
import LoginAdmin from './LoginAdmin'
import AdminReservas from './AdminReservas'
import Cargando from '../ui/Cargando'
import RestoAvatar from '../ui/RestoAvatar'

// Las pestañas menos usadas se cargan bajo demanda (React.lazy = archivos JS más pequeños)
const AdminMesas = lazy(() => import('./AdminMesas'))
const AdminCarta = lazy(() => import('./AdminCarta'))
const AdminPromociones = lazy(() => import('./AdminPromociones'))
const AdminReportes = lazy(() => import('./AdminReportes'))
const AdminClientes = lazy(() => import('./AdminClientes'))

const TABS = [['reservas', 'Reservas'], ['mesas', 'Mesas y horario'], ['carta', 'Carta y precios'], ['promos', 'Promociones'], ['clientes', 'Clientes'], ['reportes', 'Reportes']]

function Panel() {
  const { sesion, dispatch: ui, notificar } = useUi()
  const dispatch = useDispatch()
  const estado = useSelector((s) => s.admin.estado)
  const error = useSelector((s) => s.admin.error)
  const resto = useSelector(selectRestaurante(sesion.admin.restauranteId))
  const [tab, setTab] = useState('reservas')

  useEffect(() => {
    dispatch(cargarPanel(sesion.token)).unwrap().catch((e) => {
      if (e.status === 401 || /sesi[oó]n/i.test(e.message || '')) { ui({ type: 'logout' }); notificar('Tu sesión expiró. Vuelve a ingresar.', 'error') }
    })
  }, [sesion.token, dispatch, ui, notificar])

  const salir = async () => {
    try { await api.logout(sesion.token) } catch { /* la sesión ya no era válida */ }
    dispatch(panelCerrado()); ui({ type: 'logout' }); ui({ type: 'horaSimulada', hora: null })
  }

  if (estado === 'error') return <section className="contenedor seccion"><p className="aviso aviso--error">{error}</p><button className="btn" onClick={salir}>Volver a ingresar</button></section>
  if (!resto || estado !== 'listo') return <section className="contenedor seccion"><Cargando filas={5} texto="Cargando panel" /></section>

  return (
    <section className="contenedor seccion panel">
      <div className="panel__top">
        <RestoAvatar resto={resto} size={56} />
        <div><h1 className="h2">{resto.nombre}</h1><span className="muted">Hola, {sesion.admin.nombre} · {sesion.admin.usuario}</span></div>
        <button className="btn btn--ghost btn--sm" onClick={salir}>Cerrar sesión</button>
      </div>
      <div className="tabs-sec" role="tablist">
        {TABS.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} className={`tabs-sec__btn ${tab === k ? 'is-sel' : ''}`} onClick={() => setTab(k)}>{t}</button>)}
      </div>
      <Suspense fallback={<Cargando filas={4} />}>
        {tab === 'reservas' && <AdminReservas resto={resto} />}
        {tab === 'mesas' && <AdminMesas resto={resto} />}
        {tab === 'carta' && <AdminCarta resto={resto} />}
        {tab === 'promos' && <AdminPromociones resto={resto} />}
        {tab === 'clientes' && <AdminClientes />}
        {tab === 'reportes' && <AdminReportes resto={resto} />}
      </Suspense>
    </section>
  )
}

export default function PanelAdmin() {
  const { sesion } = useUi()
  return sesion ? <Panel /> : <LoginAdmin />
}
