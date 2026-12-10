import { datosIniciales } from './datos'
import { hoyISO, aHora, aMinutos } from '../../utils/fechas'
import { limiteSillas, REGLAS, ESTADOS_LIBRES, turnosDelDia, seCruzan, bloqueoQueCruza, minutosPara, estadoDni, VALIDA } from '../../utils/reglas'

/**
 * "Servidor" del modo demo: responde las mismas rutas que la API de Laravel, con las mismas reglas y mensajes,
 * guardando los datos en el navegador (localStorage). Se usa cuando la API no está disponible (por ejemplo, en Vercel).
 */
const CLAVE = 'tumesalista.demo.v4'
let db = null

function cargar() {
  if (db) return db
  try { const g = localStorage.getItem(CLAVE); if (g) db = JSON.parse(g) } catch { /* sin almacenamiento */ }
  if (!db) { db = datosIniciales(); guardar() }
  return db
}
function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(db)) } catch { /* lleno o bloqueado */ } }
export function reiniciarDemo() { db = datosIniciales(); guardar() }

class ErrorDemo extends Error { constructor(status, message, errors) { super(message); this.status = status; this.errors = errors } }
const falla = (status, message, errors) => { throw new ErrorDemo(status, message, errors) }
const ok = (data, message = 'OK') => ({ success: true, message, data })
const copia = (x) => JSON.parse(JSON.stringify(x))

// ---------- formato de salida ----------
const horarioDe = (rid) => db.horarios.filter((h) => h.restauranteId === rid).sort((a, b) => a.dia - b.dia).map(({ dia, apertura, cierre, abierto }) => ({ dia, apertura, cierre, abierto }))
const mesaJson = ({ id, nombre, capacidad, zona, descripcion, codigo, activa }) => ({ id, nombre, capacidad, zona, descripcion, codigo, activa })
const restoJson = (r) => ({ ...r, horario: horarioDe(r.id), mesas: db.mesas.filter((m) => m.restauranteId === r.id && m.activa).map(mesaJson) })

// ---------- reglas (mismas que ReglasReserva.php) ----------
const activasMesa = (mesaId, fecha, ignorarId) => db.reservas.filter((r) => r.mesaId === mesaId && r.fecha === fecha && !ESTADOS_LIBRES.includes(r.estado) && r.id !== ignorarId)

function validar(rid, mesaId, fecha, hora, personas, ignorarId) {
  if (!/^\d{2}:\d{2}$/.test(hora || '')) falla(422, 'La hora no es válida.')
  if (fecha < hoyISO()) falla(422, 'No se puede reservar en una fecha pasada.')
  const horario = horarioDe(rid)
  if (!turnosDelDia(horario, fecha).includes(hora)) {
    const h = horario.find((x) => x.dia === ((new Date(fecha + 'T12:00').getDay() + 6) % 7) + 1)
    falla(422, !h || !h.abierto ? 'El restaurante no atiende ese día.' : `Ese día se atiende de ${h.apertura} a ${h.cierre} (la última reserva es 90 min antes del cierre).`)
  }
  if (fecha === hoyISO() && minutosPara(fecha, hora) < 0) falla(422, 'Esa hora ya pasó.')
  const mesa = db.mesas.find((m) => m.id === mesaId && m.restauranteId === rid)
  if (!mesa || !mesa.activa) falla(422, 'La mesa no existe o fue dada de baja.')
  if (mesa.capacidad < personas) falla(422, `${mesa.nombre} es para ${mesa.capacidad} personas.`)
  if (activasMesa(mesaId, fecha, ignorarId).some((r) => seCruzan(r.hora, hora))) falla(409, 'Esa mesa ya está ocupada en ese horario.')
  const b = bloqueoQueCruza(db.bloqueos.filter((x) => x.fecha === fecha), mesaId, hora)
  if (b) falla(409, `La mesa está bloqueada de ${b.desde} a ${b.hasta} (${b.motivo}).`)
}

// Igual que ReglasReserva::validarTamano: el comensal no ocupa una mesa demasiado grande para su grupo
function validarTamano(rid, mesaId, personas) {
  const m = db.mesas.find((x) => x.id === +mesaId)
  if (m && m.capacidad > limiteSillas(db.mesas.filter((x) => x.restauranteId === +rid), personas)) {
    falla(422, `${m.nombre} es para ${m.capacidad} personas: elige una mesa más adecuada para ${personas}.`)
  }
}

function validarDni(dni, rid, fecha, ignorarId) {
  const est = estadoDni(db.reservas.filter((r) => r.dni === dni))
  if (est.bloqueado) falla(403, `Este DNI tiene ${est.faltas} inasistencias recientes y no puede reservar hasta el ${est.hasta.split('-').reverse().join('/')}.`)
  const futuras = db.reservas.filter((r) => r.dni === dni && r.fecha >= hoyISO() && !['cancelada', 'no_asistio', 'atendida'].includes(r.estado) && r.id !== ignorarId)
  if (!ignorarId && futuras.length >= REGLAS.MAX_ACTIVAS_POR_DNI) falla(409, `Ya tienes ${futuras.length} reservas activas. Cancela alguna en "Mis reservas" para hacer otra.`)
  if (futuras.some((r) => r.restauranteId === rid && r.fecha === fecha)) falla(409, 'Ya tienes una reserva en este restaurante para ese día.')
}

const aplicarCambio = (r, d) => Object.assign(r, { mesaId: d.mesaId, fecha: d.fecha, hora: d.hora, personas: d.personas, horaFin: aHora(aMinutos(d.hora) + REGLAS.DURACION_MIN) })

function adminDe(token) {
  const a = token && db.admins.find((x) => x.token === token)
  if (!a) falla(401, 'Sesión no válida. Vuelve a iniciar sesión.')
  return a
}
const propio = (a, x, nombre) => { if (!x || x.restauranteId !== a.restauranteId) falla(404, `${nombre} no encontrado`); return x }
const exigir = (cond, campo, msg) => { if (!cond) falla(422, msg, { [campo]: [msg] }) }
const igual = (a, b) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase() // unicidad sin importar mayúsculas

// ---------- clientes (en Laravel: tabla cliente; aquí se arman una vez a partir de las reservas) ----------
function clientes() {
  if (!db.clientes) {
    const vistos = new Map()
    for (const r of db.reservas) if (!vistos.has(r.dni)) vistos.set(r.dni, { id: db.seq++, dni: r.dni, nombres: r.nombres, apellidos: r.apellidos, celular: r.celular, correo: r.correo, registrado: r.fecha < hoyISO() ? r.fecha : hoyISO(), restauranteId: null })
    db.clientes = [...vistos.values()]; guardar()
  }
  return db.clientes
}
function guardarClienteDeReserva(d) {
  const c = clientes().find((x) => x.dni === d.dni)
  const datos = { nombres: d.nombres.trim(), apellidos: d.apellidos.trim(), celular: d.celular, correo: d.correo.trim().toLowerCase() }
  if (c) Object.assign(c, datos); else db.clientes.push({ id: db.seq++, dni: d.dni, ...datos, registrado: hoyISO(), restauranteId: null })
}
function clientesDe(rid) {
  const resumen = new Map()
  for (const r of db.reservas) if (r.restauranteId === rid) {
    const x = resumen.get(r.dni) || { reservas: 0, inasistencias: 0, ultima: null }
    x.reservas++; if (r.estado === 'no_asistio') x.inasistencias++; if (!x.ultima || r.fecha > x.ultima) x.ultima = r.fecha
    resumen.set(r.dni, x)
  }
  const json = (c) => ({ id: c.id, dni: c.dni, nombres: c.nombres, apellidos: c.apellidos, celular: c.celular, correo: c.correo, registrado: c.registrado, ...(resumen.get(c.dni) || { reservas: 0, inasistencias: 0, ultima: null }) })
  return { lista: clientes().filter((c) => c.restauranteId === rid || resumen.has(c.dni)), json }
}
const clienteVisible = (rid, id) => clientesDe(rid).lista.find((c) => c.id === +id) || falla(404, 'Cliente no encontrado')
function validarCliente(d, ignorar) {
  for (const k of ['dni', 'nombres', 'apellidos', 'celular', 'correo']) { const v = VALIDA[k](String(d[k] ?? '')); exigir(v === true, k, v) }
  exigir(!clientes().some((c) => c.dni === d.dni && c.id !== ignorar), 'dni', 'Ya existe un cliente con ese DNI.')
  return { dni: d.dni, nombres: d.nombres.trim(), apellidos: d.apellidos.trim(), celular: d.celular, correo: d.correo.trim().toLowerCase() }
}
// Mismas columnas que el procedimiento almacenado Listareservas (reserva + cliente + mesa)
const filaListado = (r) => {
  const m = db.mesas.find((x) => x.id === r.mesaId) || {}
  return { idreserva: r.id, restaurante: db.restaurantes.find((x) => x.id === r.restauranteId)?.nombre, fechareserva: r.fecha, horainicio: r.hora, horafin: r.horaFin,
    dni: r.dni, nombres: r.nombres, apellidos: r.apellidos, telefono: r.celular, nombremessa: m.nombre, ubicacionmesa: m.zona, cantidadpersonas: r.personas,
    motivo: r.motivo || '', tipopago: r.garantia ? 'Garantía Yape' : 'En el local', estado: r.estado }
}

// ---------- rutas ----------
const RUTAS = [
  ['GET', /^\/test$/, () => 'api funcionando'],
  ['GET', /^\/restaurantes$/, () => db.restaurantes.map(restoJson)],
  ['GET', /^\/restaurantes\/(\d+)$/, ([id]) => restoJson(db.restaurantes.find((r) => r.id === +id) || falla(404, 'Restaurante no encontrado'))],
  ['GET', /^\/restaurantes\/(\d+)\/platos$/, ([id]) => db.platos.filter((p) => p.restauranteId === +id)],
  ['GET', /^\/restaurantes\/(\d+)\/promociones$/, ([id]) => db.promos.filter((p) => p.restauranteId === +id && p.activa && p.hasta >= hoyISO())],
  ['GET', /^\/restaurantes\/(\d+)\/ocupacion$/, ([id], _b, _t, qs) => {
    const fecha = qs.get('fecha') || hoyISO()
    const mesas = db.mesas.filter((m) => m.restauranteId === +id).map((m) => m.id)
    return { fecha, turnos: turnosDelDia(horarioDe(+id), fecha),
      ocupadas: db.reservas.filter((r) => r.restauranteId === +id && r.fecha === fecha && !ESTADOS_LIBRES.includes(r.estado)).map(({ id: rid, mesaId, hora }) => ({ id: rid, mesaId, hora })),
      bloqueos: db.bloqueos.filter((b) => b.fecha === fecha && mesas.includes(b.mesaId)) }
  }],
  ['GET', /^\/resumen-hoy$/, () => db.reservas.filter((r) => r.fecha === hoyISO() && !ESTADOS_LIBRES.includes(r.estado)).reduce((a, r) => ({ ...a, [r.restauranteId]: (a[r.restauranteId] || 0) + 1 }), {})],

  ['POST', /^\/reservas$/, (_p, d) => {
    for (const k of ['dni', 'nombres', 'apellidos', 'celular', 'correo']) { const v = VALIDA[k](d[k] ?? ''); exigir(v === true, k, v) }
    validarDni(d.dni, d.restauranteId, d.fecha)
    validar(d.restauranteId, d.mesaId, d.fecha, d.hora, d.personas)
    validarTamano(d.restauranteId, d.mesaId, d.personas)
    if ((d.motivo || '').length > 150) falla(422, 'El motivo no puede tener más de 150 caracteres.', { motivo: ['El motivo no puede tener más de 150 caracteres.'] })
    const garantia = d.personas >= REGLAS.PERSONAS_GARANTIA
    if (garantia && !/^\d{6,12}$/.test(d.garantia?.operacion || '')) falla(422, `Para grupos de ${REGLAS.PERSONAS_GARANTIA} o más personas se requiere la garantía por Yape.`)
    const r = { id: db.seq++, restauranteId: d.restauranteId, mesaId: d.mesaId, fecha: d.fecha, hora: d.hora, horaFin: aHora(aMinutos(d.hora) + REGLAS.DURACION_MIN),
      personas: d.personas, estado: 'pendiente', motivo: (d.motivo || '').trim(), garantia: garantia ? { monto: REGLAS.MONTO_GARANTIA, operacion: d.garantia.operacion } : null,
      dni: d.dni, nombres: d.nombres.trim(), apellidos: d.apellidos.trim(), celular: d.celular, correo: d.correo.trim().toLowerCase() }
    db.reservas.push(r); guardarClienteDeReserva(d)
    return ok(r, 'Reserva registrada')
  }],
  ['POST', /^\/mis-reservas$/, (_p, d) => {
    const propias = db.reservas.filter((r) => r.dni === d.dni && r.celular === d.celular).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora))
    return { reservas: propias, estadoDni: propias.length ? estadoDni(db.reservas.filter((r) => r.dni === d.dni)) : { bloqueado: false, faltas: 0 } }
  }],
  ['PUT', /^\/mis-reservas\/(\d+)$/, ([id], d) => {
    const r = db.reservas.find((x) => x.id === +id && x.dni === d.dni && x.celular === d.celular) || falla(404, 'Reserva no encontrada')
    if (!['pendiente', 'confirmada'].includes(r.estado)) falla(409, 'Esta reserva ya no se puede modificar.')
    if (minutosPara(r.fecha, r.hora) < REGLAS.MIN_ANTES_CAMBIO_CLIENTE) falla(403, 'Solo puedes modificar tu reserva hasta 2 horas antes. Comunícate con el restaurante.')
    if (d.personas >= REGLAS.PERSONAS_GARANTIA && !r.garantia) falla(409, 'Para 6 o más personas se requiere garantía: haz una nueva reserva o llama al restaurante.')
    validarDni(r.dni, r.restauranteId, d.fecha, r.id)
    validar(r.restauranteId, d.mesaId, d.fecha, d.hora, d.personas, r.id)
    validarTamano(r.restauranteId, d.mesaId, d.personas)
    aplicarCambio(r, d); r.estado = 'pendiente'
    return ok(r, 'Reserva modificada')
  }],
  ['PATCH', /^\/mis-reservas\/(\d+)\/estado$/, ([id], d) => {
    const r = db.reservas.find((x) => x.id === +id && x.dni === d.dni && x.celular === d.celular) || falla(404, 'Reserva no encontrada')
    if (!['pendiente', 'confirmada'].includes(r.estado)) falla(409, 'Esta reserva ya no se puede cambiar.')
    r.estado = d.estado
    return ok(r, d.estado === 'confirmada' ? 'Asistencia confirmada' : 'Reserva cancelada')
  }],
  ['POST', /^\/login$/, (_p, d) => {
    const a = db.admins.find((x) => x.usuario === String(d.usuario || '').trim().toLowerCase() && x.clave === d.clave)
    if (!a) falla(401, 'Usuario o contraseña incorrectos.')
    a.token = Math.random().toString(36).slice(2) + Date.now().toString(36)
    return ok({ token: a.token, admin: { usuario: a.usuario, nombre: a.nombre, restauranteId: a.restauranteId } }, 'Bienvenido')
  }],

  // ----- administrador -----
  ['POST', /^\/admin\/logout$/, (_p, _d, t) => { adminDe(t).token = null; return ok(null, 'Sesión cerrada') }],
  ['GET', /^\/admin\/reservas$/, (_p, _d, t, qs) => {
    const a = adminDe(t)
    return db.reservas.filter((r) => r.restauranteId === a.restauranteId && (!qs.get('desde') || r.fecha >= qs.get('desde')) && (!qs.get('hasta') || r.fecha <= qs.get('hasta')))
  }],
  ['PUT', /^\/admin\/reservas\/(\d+)$/, ([id], d, t) => {
    const r = propio(adminDe(t), db.reservas.find((x) => x.id === +id), 'Reserva')
    if (!['pendiente', 'confirmada'].includes(r.estado)) falla(409, 'Solo se pueden modificar reservas pendientes o confirmadas.')
    validar(r.restauranteId, d.mesaId, d.fecha, d.hora, d.personas, r.id)
    aplicarCambio(r, d)
    return ok(r, 'Reserva modificada')
  }],
  ['PATCH', /^\/admin\/reservas\/(\d+)\/estado$/, ([id], d, t) => { const r = propio(adminDe(t), db.reservas.find((x) => x.id === +id), 'Reserva'); r.estado = d.estado; return ok(r, 'Estado actualizado') }],
  ['DELETE', /^\/admin\/reservas\/(\d+)$/, ([id], _d, t) => {
    const r = propio(adminDe(t), db.reservas.find((x) => x.id === +id), 'Reserva')
    if (!ESTADOS_LIBRES.includes(r.estado)) falla(409, 'Solo se eliminan reservas canceladas o no asistidas.')
    db.reservas = db.reservas.filter((x) => x !== r); return ok(null, 'Reserva eliminada')
  }],
  ['GET', /^\/admin\/mesas$/, (_p, _d, t) => db.mesas.filter((m) => m.restauranteId === adminDe(t).restauranteId).map(mesaJson)],
  ['POST', /^\/admin\/mesas$/, (_p, d, t) => {
    const a = adminDe(t); validarMesa(d)
    exigir(!db.mesas.some((m) => m.restauranteId === a.restauranteId && igual(m.nombre, d.nombre)), 'nombre', 'Ya existe una mesa con ese nombre.')
    const m = { id: db.seq++, restauranteId: a.restauranteId, nombre: d.nombre.trim(), capacidad: +d.capacidad, zona: d.zona.trim(), descripcion: d.descripcion || '', codigo: `R${a.restauranteId}-${Date.now()}`, activa: true }
    db.mesas.push(m); return ok(mesaJson(m), 'Mesa registrada correctamente')
  }],
  ['PUT', /^\/admin\/mesas\/(\d+)$/, ([id], d, t) => {
    const m = propio(adminDe(t), db.mesas.find((x) => x.id === +id), 'Mesa'); validarMesa(d)
    exigir(!db.mesas.some((x) => x.restauranteId === m.restauranteId && igual(x.nombre, d.nombre) && x.id !== m.id), 'nombre', 'Ya existe una mesa con ese nombre.')
    const grandes = futurasMesa(m.id).filter((r) => r.personas > +d.capacidad)
    if (grandes.length) falla(409, `No puedes bajar la capacidad: hay ${grandes.length} reserva(s) futura(s) de más de ${d.capacidad} personas en esta mesa. Muévelas primero.`)
    if (d.activa === false && futurasMesa(m.id).length) falla(409, 'La mesa tiene reservas futuras. Muévelas o cancélalas antes de desactivarla.')
    Object.assign(m, { nombre: d.nombre.trim(), capacidad: +d.capacidad, zona: d.zona.trim(), descripcion: d.descripcion || '', activa: d.activa ?? m.activa })
    return ok(mesaJson(m), 'Mesa actualizada')
  }],
  ['DELETE', /^\/admin\/mesas\/(\d+)$/, ([id], _d, t) => {
    const m = propio(adminDe(t), db.mesas.find((x) => x.id === +id), 'Mesa')
    const n = futurasMesa(m.id).length
    if (n) falla(409, `La mesa tiene ${n} reserva(s) futura(s). Muévelas o cancélalas antes de eliminarla.`)
    m.activa = false; return ok(mesaJson(m), 'Mesa dada de baja')
  }],
  ['GET', /^\/admin\/bloqueos$/, (_p, _d, t) => {
    const ids = db.mesas.filter((m) => m.restauranteId === adminDe(t).restauranteId).map((m) => m.id)
    return db.bloqueos.filter((b) => ids.includes(b.mesaId) && b.fecha >= hoyISO()).sort((a, b) => (a.fecha + a.desde).localeCompare(b.fecha + b.desde))
  }],
  ['POST', /^\/admin\/bloqueos$/, (_p, d, t) => {
    const a = adminDe(t)
    exigir(d.mesaId, 'mesaId', 'Elige la mesa que quieres bloquear.')
    exigir(d.fecha, 'fecha', 'Elige la fecha.')
    exigir(d.motivo?.trim(), 'motivo', 'Indica el motivo del bloqueo.')
    const m = propio(a, db.mesas.find((x) => x.id === +d.mesaId), 'Mesa')
    if (d.fecha < hoyISO()) falla(422, 'La fecha ya pasó.')
    const ini = aMinutos(d.desde), fin = aMinutos(d.hasta)
    if (fin <= ini) falla(422, 'La hora final debe ser mayor que la inicial.')
    // Unicidad: la mesa no puede tener dos bloqueos que se crucen el mismo día
    const rep = db.bloqueos.find((b) => b.mesaId === m.id && b.fecha === d.fecha && aMinutos(b.desde) < fin && ini < aMinutos(b.hasta))
    if (rep) falla(422, `Esa mesa ya está bloqueada de ${rep.desde} a ${rep.hasta} ese día.`)
    const choques = activasMesa(m.id, d.fecha).filter((r) => aMinutos(r.hora) < fin && ini < aMinutos(r.hora) + REGLAS.DURACION_MIN)
    if (choques.length) falla(409, `Hay ${choques.length} reserva(s) en ese horario (${choques.map((r) => r.hora).join(', ')}). Muévelas a otra mesa antes de bloquear.`, { reservas: choques.map((r) => r.id) })
    const b = { id: db.seq++, mesaId: m.id, fecha: d.fecha, desde: d.desde, hasta: d.hasta, motivo: d.motivo.trim() }
    db.bloqueos.push(b); return ok(b, 'Mesa bloqueada')
  }],
  ['DELETE', /^\/admin\/bloqueos\/(\d+)$/, ([id], _d, t) => {
    const a = adminDe(t); const b = db.bloqueos.find((x) => x.id === +id)
    propio(a, b && db.mesas.find((m) => m.id === b.mesaId), 'Bloqueo')
    db.bloqueos = db.bloqueos.filter((x) => x !== b); return ok(null, 'Bloqueo eliminado')
  }],
  ['PUT', /^\/admin\/horario$/, (_p, d, t) => {
    const a = adminDe(t)
    for (const x of d.dias) if (x.abierto && aMinutos(x.cierre) - aMinutos(x.apertura) < REGLAS.DURACION_MIN) falla(422, 'Cada día abierto debe tener al menos 90 minutos de atención (dura una reserva).')
    for (const x of d.dias) Object.assign(db.horarios.find((h) => h.restauranteId === a.restauranteId && h.dia === x.dia), { apertura: x.apertura, cierre: x.cierre, abierto: !!x.abierto })
    return ok(horarioDe(a.restauranteId), 'Horario actualizado. Las reservas ya hechas se mantienen.')
  }],
  ['POST', /^\/admin\/platos$/, (_p, d, t) => {
    const a = adminDe(t); validarPlato(d)
    exigir(!db.platos.some((p) => p.restauranteId === a.restauranteId && igual(p.nombre, d.nombre)), 'nombre', 'Ese plato ya está en la carta.')
    const p = { id: db.seq++, restauranteId: a.restauranteId, nombre: d.nombre.trim(), descripcion: d.descripcion || '', categoria: d.categoria, precio: Math.round(+d.precio * 100) / 100, disponible: !!d.disponible }
    db.platos.push(p); return ok(p, 'Plato registrado correctamente')
  }],
  ['PUT', /^\/admin\/platos\/(\d+)$/, ([id], d, t) => {
    const p = propio(adminDe(t), db.platos.find((x) => x.id === +id), 'Plato'); validarPlato(d)
    exigir(!db.platos.some((x) => x.restauranteId === p.restauranteId && x.id !== p.id && igual(x.nombre, d.nombre)), 'nombre', 'Ese plato ya está en la carta.')
    Object.assign(p, { nombre: d.nombre.trim(), descripcion: d.descripcion || '', categoria: d.categoria, precio: Math.round(+d.precio * 100) / 100, disponible: !!d.disponible })
    return ok(p, 'Plato actualizado')
  }],
  ['DELETE', /^\/admin\/platos\/(\d+)$/, ([id], _d, t) => { const p = propio(adminDe(t), db.platos.find((x) => x.id === +id), 'Plato'); db.platos = db.platos.filter((x) => x !== p); return ok(null, 'Plato eliminado correctamente') }],
  ['GET', /^\/admin\/clientes$/, (_p, _d, t) => { const { lista, json } = clientesDe(adminDe(t).restauranteId); return lista.map(json).sort((a, b) => (a.apellidos + a.nombres).localeCompare(b.apellidos + b.nombres)) }],
  ['POST', /^\/admin\/clientes$/, (_p, d, t) => {
    const a = adminDe(t); const c = { id: db.seq++, ...validarCliente(d), registrado: hoyISO(), restauranteId: a.restauranteId }
    clientes().push(c); return ok(clientesDe(a.restauranteId).json(c), 'Cliente registrado')
  }],
  ['PUT', /^\/admin\/clientes\/(\d+)$/, ([id], d, t) => {
    const a = adminDe(t); const c = clienteVisible(a.restauranteId, id); const datos = validarCliente(d, c.id)
    // Como en Laravel las reservas apuntan al cliente, sus reservas muestran los datos nuevos
    for (const r of db.reservas) if (r.dni === c.dni) Object.assign(r, datos)
    Object.assign(c, datos); return ok(clientesDe(a.restauranteId).json(c), 'Cliente actualizado')
  }],
  ['DELETE', /^\/admin\/clientes\/(\d+)$/, ([id], _d, t) => {
    const c = clienteVisible(adminDe(t).restauranteId, id); const n = db.reservas.filter((r) => r.dni === c.dni).length
    if (n) falla(422, `No se puede eliminar: el cliente tiene ${n} ${n === 1 ? 'reserva registrada' : 'reservas registradas'}. Puedes modificar sus datos.`)
    db.clientes = db.clientes.filter((x) => x !== c); return ok(null, 'Cliente eliminado')
  }],
  ['GET', /^\/admin\/listareservas$/, (_p, _d, t) => { const rid = adminDe(t).restauranteId; return db.reservas.filter((r) => r.restauranteId === rid).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora)).map(filaListado) }],
  ['GET', /^\/admin\/promociones$/, (_p, _d, t) => db.promos.filter((p) => p.restauranteId === adminDe(t).restauranteId).sort((a, b) => b.id - a.id)],
  ['POST', /^\/admin\/promociones$/, (_p, d, t) => { const a = adminDe(t); validarPromo(d); promoUnica(a.restauranteId, d.titulo); const p = { id: db.seq++, restauranteId: a.restauranteId, ...limpiaPromo(d) }; db.promos.push(p); return ok(p, 'Promoción publicada') }],
  ['PUT', /^\/admin\/promociones\/(\d+)$/, ([id], d, t) => { const p = propio(adminDe(t), db.promos.find((x) => x.id === +id), 'Promoción'); validarPromo(d); promoUnica(p.restauranteId, d.titulo, p.id); Object.assign(p, limpiaPromo(d)); return ok(p, 'Promoción actualizada') }],
  ['DELETE', /^\/admin\/promociones\/(\d+)$/, ([id], _d, t) => { const p = propio(adminDe(t), db.promos.find((x) => x.id === +id), 'Promoción'); db.promos = db.promos.filter((x) => x !== p); return ok(null, 'Promoción eliminada') }],
]

const futurasMesa = (mesaId) => db.reservas.filter((r) => r.mesaId === mesaId && r.fecha >= hoyISO() && ['pendiente', 'confirmada'].includes(r.estado))
function validarMesa(d) {
  exigir(d.nombre?.trim(), 'nombre', 'Escribe el nombre de la mesa.')
  exigir(+d.capacidad >= 1 && +d.capacidad <= 20, 'capacidad', 'La capacidad va de 1 a 20 personas.')
  exigir(d.zona?.trim(), 'zona', 'Indica la zona (Salón, Terraza…).')
}
function validarPlato(d) {
  exigir((d.nombre || '').trim().length >= 3, 'nombre', 'El nombre del plato debe tener al menos 3 letras.')
  exigir(+d.precio > 0 && +d.precio <= 9999, 'precio', 'Ingresa un precio válido en soles.')
}
function validarPromo(d) {
  exigir((d.titulo || '').trim().length >= 3, 'titulo', 'Ponle un título a la promoción.')
  exigir((d.etiqueta || '').trim(), 'etiqueta', 'Indica el beneficio, por ejemplo -20%, 2x1 o S/ 45.')
  exigir(d.hasta >= hoyISO(), 'hasta', 'La fecha de vigencia no puede estar en el pasado.')
}
const promoUnica = (rid, titulo, ignorar) => exigir(!db.promos.some((p) => p.restauranteId === rid && p.id !== ignorar && igual(p.titulo, titulo)), 'titulo', 'Ya tienes una promoción con ese título.')
const limpiaPromo = (d) => ({ titulo: d.titulo.trim(), descripcion: d.descripcion || '', etiqueta: d.etiqueta.trim(), dias: d.dias || 'Todos los días', hasta: d.hasta, activa: !!d.activa })

/** Atiende una petición como lo haría la API (con una pequeña demora para que se vea el estado "cargando"). */
export async function servidorDemo(metodo, ruta, cuerpo, token) {
  cargar()
  await new Promise((r) => setTimeout(r, process.env.NODE_ENV === 'test' ? 0 : 150))
  const [camino, query] = ruta.split('?')
  const qs = new URLSearchParams(query || '')
  for (const [m, re, fn] of RUTAS) {
    const match = m === metodo && camino.match(re)
    if (!match) continue
    try {
      const res = fn(match.slice(1), cuerpo || {}, token, qs)
      if (metodo !== 'GET') guardar()
      return copia(res)
    } catch (e) {
      if (e instanceof ErrorDemo) {
        const { ApiError } = await import('../cliente')
        throw new ApiError(e.status, e.message, e.errors)
      }
      throw e
    }
  }
  const { ApiError } = await import('../cliente')
  throw new ApiError(404, 'Ruta no encontrada')
}
