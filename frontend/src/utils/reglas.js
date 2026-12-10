import { aMinutos, aHora, hoyISO, sumarDias, diaSemana } from './fechas'

// Reglas de negocio. Son las mismas que valida la API en app/Services/ReglasReserva.php
export const REGLAS = {
  DURACION_MIN: 90,           // cada reserva ocupa la mesa 90 minutos
  INTERVALO_MIN: 30,          // turnos cada 30 minutos
  RECORDATORIO_HORAS: 2,      // el mensaje de reconfirmación sale 2 h antes
  TOLERANCIA_MIN: 15,         // minutos de espera antes de marcar "No asistió"
  MAX_INASISTENCIAS: 2,       // con 2 inasistencias (90 días) el DNI se bloquea
  DIAS_BLOQUEO: 30,
  MAX_ACTIVAS_POR_DNI: 3,
  PERSONAS_GARANTIA: 6,
  MONTO_GARANTIA: 20,
  MIN_ANTES_CAMBIO_CLIENTE: 120, // el comensal puede modificar hasta 2 h antes
}

export const ESTADOS_LIBRES = ['cancelada', 'no_asistio'] // ya no ocupan mesa
export const ETIQUETA_ESTADO = { pendiente: 'Por reconfirmar', confirmada: 'Confirmada', cancelada: 'Cancelada', atendida: 'Atendida', no_asistio: 'No asistió' }

// ---- Hora actual (con "modo demostración" para mostrar estados en clase) ----
let horaSimulada = null
export const fijarHoraSimulada = (hhmm) => { horaSimulada = hhmm || null }
export const minutoActual = () => { if (horaSimulada) return aMinutos(horaSimulada); const d = new Date(); return d.getHours() * 60 + d.getMinutes() }

/** Minutos que faltan para una fecha/hora (negativo si ya pasó). */
export const minutosPara = (fecha, hora) => {
  const dias = Math.round((new Date(fecha + 'T12:00') - new Date(hoyISO() + 'T12:00')) / 864e5)
  return dias * 1440 + aMinutos(hora) - minutoActual()
}

/** Turnos de un día según el horario del restaurante (último turno: 90 min antes del cierre). */
export function turnosDelDia(horario, fecha) {
  const h = (horario || []).find((x) => x.dia === diaSemana(fecha))
  if (!h || !h.abierto) return []
  const out = []
  for (let t = aMinutos(h.apertura); t + REGLAS.DURACION_MIN <= aMinutos(h.cierre); t += REGLAS.INTERVALO_MIN) out.push(aHora(t))
  return out
}

export const seCruzan = (horaA, horaB) => Math.abs(aMinutos(horaA) - aMinutos(horaB)) < REGLAS.DURACION_MIN

/** ¿Algún bloqueo de la mesa se cruza con [hora, hora + 90)? */
export const bloqueoQueCruza = (bloqueos, mesaId, hora) => {
  const ini = aMinutos(hora), fin = ini + REGLAS.DURACION_MIN
  return (bloqueos || []).find((b) => b.mesaId === mesaId && aMinutos(b.desde) < fin && ini < aMinutos(b.hasta))
}

/**
 * Disponibilidad de un día: para cada turno, las mesas libres para ese grupo.
 * ocupadas = [{ id, mesaId, hora }] (sin datos personales), ignorarId = reserva que se está editando.
 */
/**
 * Mesa adecuada al grupo (mejora de la ronda 2): hasta 2 sillas más que las personas;
 * si el restaurante no tiene ninguna así, la más pequeña que alcance. Igual que ReglasReserva::limiteSillas en Laravel.
 */
export function limiteSillas(mesas, personas) {
  const alcanzan = mesas.filter((m) => m.activa !== false && m.capacidad >= personas).map((m) => m.capacidad)
  return Math.max(personas + 2, alcanzan.length ? Math.min(...alcanzan) : 0)
}
export const mesasAdecuadas = (mesas, personas) => {
  const lim = limiteSillas(mesas, personas)
  return mesas.filter((m) => m.capacidad >= personas && m.capacidad <= lim)
}

export function disponibilidad({ turnos, mesas, ocupadas, bloqueos, personas, fecha, ignorarId }) {
  const hoy = hoyISO()
  const res = {}
  for (const hora of turnos) {
    const pasada = fecha === hoy && minutosPara(fecha, hora) < 0
    res[hora] = pasada ? [] : mesas.filter((m) => m.activa !== false && m.capacidad >= personas &&
      !ocupadas.some((o) => o.id !== ignorarId && o.mesaId === m.id && seCruzan(o.hora, hora)) &&
      !bloqueoQueCruza(bloqueos, m.id, hora)).map((m) => m.id)
  }
  return res
}

/** Mesas ocupadas o bloqueadas en un turno concreto (para pintar el plano). */
export function estadoMesas({ mesas, ocupadas, bloqueos, hora, ignorarId }) {
  const out = {}
  for (const m of mesas) {
    if (!hora) { out[m.id] = 'libre'; continue }
    if (bloqueoQueCruza(bloqueos, m.id, hora)) out[m.id] = 'bloqueada'
    else if (ocupadas.some((o) => o.id !== ignorarId && o.mesaId === m.id && seCruzan(o.hora, hora))) out[m.id] = 'ocupada'
    else out[m.id] = 'libre'
  }
  return out
}

// Reserva pendiente de reconfirmar dentro de las 2 h previas: el restaurante puede liberar la mesa
export const sinRespuesta = (r) => r.estado === 'pendiente' && minutosPara(r.fecha, r.hora) <= REGLAS.RECORDATORIO_HORAS * 60
// Pasó la tolerancia: el restaurante puede marcar "No asistió"
export const toleranciaVencida = (r) => ['pendiente', 'confirmada'].includes(r.estado) && minutosPara(r.fecha, r.hora) <= -REGLAS.TOLERANCIA_MIN
// El comensal puede modificar su reserva hasta 2 h antes
export const clientePuedeModificar = (r) => ['pendiente', 'confirmada'].includes(r.estado) && minutosPara(r.fecha, r.hora) >= REGLAS.MIN_ANTES_CAMBIO_CLIENTE
export const requiereGarantia = (personas) => personas >= REGLAS.PERSONAS_GARANTIA

/** Inasistencias recientes y bloqueo de un DNI a partir de sus reservas. */
export function estadoDni(reservasDelDni) {
  const recientes = reservasDelDni.filter((r) => r.estado === 'no_asistio' && r.fecha >= sumarDias(hoyISO(), -90))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
  if (recientes.length >= REGLAS.MAX_INASISTENCIAS) {
    const hasta = sumarDias(recientes[0].fecha, REGLAS.DIAS_BLOQUEO)
    if (hasta >= hoyISO()) return { bloqueado: true, hasta, faltas: recientes.length }
  }
  return { bloqueado: false, faltas: recientes.length }
}

// Validaciones de los formularios
export const VALIDA = {
  dni: (v) => /^\d{8}$/.test(v) || 'El DNI tiene 8 dígitos.',
  nombres: (v) => v.trim().length >= 2 || 'Ingresa tus nombres.',
  apellidos: (v) => v.trim().length >= 2 || 'Ingresa tus apellidos.',
  celular: (v) => /^9\d{8}$/.test(v) || '9 dígitos, empieza con 9.',
  correo: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Correo no válido.',
}
export const erroresDe = (form, campos = Object.keys(VALIDA)) =>
  Object.fromEntries(campos.map((k) => [k, VALIDA[k](form[k] ?? '')]).filter(([, v]) => v !== true))
