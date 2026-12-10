import { useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import { hoyISO, sumarDias, diaSemana, NOMBRE_DIA, formatoLargo } from '../../utils/fechas'
import { estadoDni } from '../../utils/reglas'

const RANGOS = [['30', 'Últimos 30 días'], ['90', 'Últimos 90 días'], ['todo', 'Todo el historial']]
const TIPOS = [['Para 2', (c) => c <= 2, '#C8D9EC'], ['Para 4', (c) => c > 2 && c <= 4, '#F0C94A'], ['Familiar (6+)', (c) => c > 4, '#8E1825']]
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic']

function Barras({ datos, color = 'var(--cherry)', destacar = 1 }) {
  const max = Math.max(1, ...datos.map(([, n]) => n))
  const top = [...datos].sort((a, b) => b[1] - a[1]).slice(0, destacar).map(([k]) => k)
  return (
    <div className="barras">
      {datos.map(([k, n]) => (
        <div key={k} className={`barra ${top.includes(k) && n ? 'is-top' : ''}`} title={`${k}: ${n}`}>
          <span className="barra__n">{n}</span>
          <span className="barra__col" style={{ height: `${(n / max) * 100}%`, background: top.includes(k) && n ? color : undefined }} />
          <span className="barra__k">{k}</span>
        </div>
      ))}
    </div>
  )
}

export default function AdminReportes() {
  const reservas = useSelector((s) => s.admin.reservas)
  const mesas = useSelector((s) => s.admin.mesas)
  const [rango, setRango] = useState('90')

  const r = useMemo(() => {
    const hoy = hoyISO()
    const desde = rango === 'todo' ? '0000' : sumarDias(hoy, -Number(rango))
    const lista = reservas.filter((x) => x.fecha >= desde && x.fecha <= hoy)
    const cuenta = (fn) => lista.reduce((a, x) => { const k = fn(x); a[k] = (a[k] || 0) + 1; return a }, {})
    const validas = lista.filter((x) => x.estado !== 'cancelada')
    const atendidas = lista.filter((x) => x.estado === 'atendida').length
    const faltas = lista.filter((x) => x.estado === 'no_asistio').length
    const porDia = cuenta((x) => diaSemana(x.fecha))
    const porHora = validas.reduce((a, x) => ({ ...a, [x.hora]: (a[x.hora] || 0) + 1 }), {})
    const porFecha = Object.entries(validas.reduce((a, x) => ({ ...a, [x.fecha]: (a[x.fecha] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 5)
    const porMes = Object.entries(validas.reduce((a, x) => { const k = x.fecha.slice(0, 7); a[k] = (a[k] || 0) + 1; return a }, {})).sort()
    const capacidad = (x) => mesas.find((m) => m.id === x.mesaId)?.capacidad ?? x.personas
    const tipos = TIPOS.map(([t, fn, c]) => [t, validas.filter((x) => fn(capacidad(x))).length, c])
    const dnis = [...new Set(lista.filter((x) => x.estado === 'no_asistio').map((x) => x.dni))]
    const faltones = dnis.map((dni) => { const de = reservas.filter((x) => x.dni === dni); return { dni, nombre: `${de[0].nombres} ${de[0].apellidos}`, ...estadoDni(de) } })
      .filter((x) => x.faltas > 0).sort((a, b) => b.faltas - a.faltas).slice(0, 6)
    return {
      total: validas.length, atendidas, faltas, canceladas: lista.length - validas.length,
      asistencia: atendidas + faltas ? Math.round((atendidas / (atendidas + faltas)) * 100) : 0,
      personasProm: validas.length ? (validas.reduce((a, x) => a + x.personas, 0) / validas.length).toFixed(1) : '0',
      porDia: [1, 2, 3, 4, 5, 6, 7].map((d) => [NOMBRE_DIA[d].slice(0, 3), porDia[d] || 0]),
      porHora: Object.keys(porHora).sort().map((h) => [h, porHora[h]]),
      porFecha, porMes: porMes.map(([k, n]) => [`${MESES[+k.slice(5) - 1]} ${k.slice(2, 4)}`, n]), tipos, faltones,
    }
  }, [reservas, mesas, rango])

  const totalTipos = r.tipos.reduce((a, [, n]) => a + n, 0) || 1
  let acum = 0
  const dona = r.tipos.map(([, n, c]) => { const ini = acum; acum += (n / totalTipos) * 100; return `${c} ${ini}% ${acum}%` }).join(', ')
  const pico = r.porHora.reduce((a, b) => (b[1] > a[1] ? b : a), ['—', 0])
  const diaTop = r.porDia.reduce((a, b) => (b[1] > a[1] ? b : a), ['—', 0])

  return (
    <div className="reportes">
      <div className="seccion__top">
        <h2 className="h3">Reportes de reservas</h2>
        <select className="input input--auto" value={rango} onChange={(e) => setRango(e.target.value)} aria-label="Rango del reporte">{RANGOS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
      </div>
      <div className="kpis">
        <div className="kpi kpi--red"><strong>{r.total}</strong><span>Reservas</span></div>
        <div className="kpi kpi--blue"><strong>{r.asistencia}%</strong><span>Asistencia</span></div>
        <div className="kpi kpi--yellow"><strong>{pico[0]}</strong><span>Hora pico</span></div>
        <div className="kpi kpi--choc"><strong>{r.personasProm}</strong><span>Personas por reserva</span></div>
      </div>
      <div className="rep-grid">
        <section className="card"><h3 className="h4">Reservas por día de la semana</h3><p className="muted">Día con más reservas: <b>{diaTop[0]}</b></p><Barras datos={r.porDia} /></section>
        <section className="card"><h3 className="h4">Horas pico</h3><p className="muted">Turnos con más reservas (los 3 más altos resaltados)</p><Barras datos={r.porHora} destacar={3} color="var(--cherry)" /></section>
        <section className="card">
          <h3 className="h4">Tipo de mesa reservada</h3>
          <div className="dona-wrap">
            <div className="dona" style={{ background: `conic-gradient(${dona})` }} role="img" aria-label={r.tipos.map(([t, n]) => `${t}: ${n}`).join(', ')}><span>{r.total}</span></div>
            <ul className="dona__ley">{r.tipos.map(([t, n, c]) => <li key={t}><i style={{ background: c }} />{t}<b>{Math.round((n / totalTipos) * 100)}%</b></li>)}</ul>
          </div>
        </section>
        <section className="card">
          <h3 className="h4">Fechas con más reservas</h3>
          <ol className="ranking">{r.porFecha.map(([f, n]) => <li key={f}><span>{formatoLargo(f)}</span><b>{n}</b></li>)}</ol>
        </section>
        <section className="card"><h3 className="h4">Reservas por mes</h3><Barras datos={r.porMes} color="var(--choc)" /></section>
        <section className="card">
          <h3 className="h4">Asistencia</h3>
          <ul className="grupos">
            <li><span>Atendidas</span><b>{r.atendidas}</b></li><li><span>No asistieron</span><b>{r.faltas}</b></li><li><span>Canceladas</span><b>{r.canceladas}</b></li>
          </ul>
          <h3 className="h4">Clientes con inasistencias</h3>
          {r.faltones.length ? <ul className="grupos">{r.faltones.map((x) => <li key={x.dni}><span>{x.nombre} · DNI {x.dni}</span><b>{x.faltas}{x.bloqueado ? ' · bloqueado' : ''}</b></li>)}</ul> : <p className="vacio">Sin inasistencias.</p>}
        </section>
      </div>
    </div>
  )
}
