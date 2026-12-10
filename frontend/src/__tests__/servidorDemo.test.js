import { servidorDemo, reiniciarDemo } from '../api/demo/servidor'
import { hoyISO, sumarDias } from '../utils/fechas'
import { turnosDelDia } from '../utils/reglas'

// El servidor de demostración debe responder igual que la API de Laravel (mismas reglas y mensajes)
const api = (m, ruta, cuerpo, token) => servidorDemo(m, ruta, cuerpo, token)
const CLIENTE = { dni: '71234567', nombres: 'Ana', apellidos: 'Torres', celular: '987654321', correo: 'ana@correo.pe' }

async function huecoLibre(rid, personas = 2, desde = 3) {
  const resto = (await api('GET', `/restaurantes/${rid}`))
  for (let d = desde; d < desde + 14; d++) {
    const fecha = sumarDias(hoyISO(), d)
    const oc = await api('GET', `/restaurantes/${rid}/ocupacion?fecha=${fecha}`)
    for (const hora of turnosDelDia(resto.horario, fecha)) {
      const mesa = resto.mesas.find((m) => m.capacidad >= personas && !oc.ocupadas.some((o) => o.mesaId === m.id && Math.abs(+o.hora.slice(0, 2) * 60 + +o.hora.slice(3) - (+hora.slice(0, 2) * 60 + +hora.slice(3))) < 90))
      if (mesa) return { fecha, hora, mesaId: mesa.id, resto }
    }
  }
  throw new Error('sin hueco')
}

describe('servidor de demostración', () => {
  let token
  beforeEach(async () => {
    localStorage.clear(); reiniciarDemo()
    token = (await api('POST', '/login', { usuario: 'admin.nonna', clave: 'nonna123' })).data.token
  })

  test('lista 4 restaurantes con mesas y horario', async () => {
    const r = await api('GET', '/restaurantes')
    expect(r).toHaveLength(4)
    expect(r[0].horario).toHaveLength(7)
    expect(r[0].mesas.length).toBeGreaterThan(0)
  })
  test('login incorrecto devuelve 401', async () => {
    await expect(api('POST', '/login', { usuario: 'admin.nonna', clave: 'x' })).rejects.toMatchObject({ status: 401 })
  })
  test('crea una reserva y rechaza la misma mesa a la misma hora', async () => {
    const { fecha, hora, mesaId } = await huecoLibre(1)
    const r = await api('POST', '/reservas', { restauranteId: 1, mesaId, fecha, hora, personas: 2, ...CLIENTE })
    expect(r.data.estado).toBe('pendiente')
    await expect(api('POST', '/reservas', { restauranteId: 1, mesaId, fecha, hora, personas: 2, ...CLIENTE, dni: '70000001' })).rejects.toMatchObject({ status: 409 })
  })
  test('el DNI con 2 inasistencias no puede reservar', async () => {
    const { fecha, hora, mesaId } = await huecoLibre(1)
    await expect(api('POST', '/reservas', { restauranteId: 1, mesaId, fecha, hora, personas: 2, ...CLIENTE, dni: '45678912' })).rejects.toMatchObject({ status: 403 })
  })
  test('6 personas sin garantía es rechazado', async () => {
    const { fecha, hora, mesaId } = await huecoLibre(1, 6)
    await expect(api('POST', '/reservas', { restauranteId: 1, mesaId, fecha, hora, personas: 6, ...CLIENTE })).rejects.toMatchObject({ status: 422 })
  })
  test('el restaurante edita una reserva y no puede moverla a una mesa ocupada', async () => {
    const a = await huecoLibre(1)
    const r1 = (await api('POST', '/reservas', { restauranteId: 1, ...a, personas: 2, ...CLIENTE })).data
    const b = await huecoLibre(1, 2, 4)
    const r2 = (await api('POST', '/reservas', { restauranteId: 1, ...b, personas: 2, ...CLIENTE, dni: '70000002' })).data
    const movida = (await api('PUT', `/admin/reservas/${r1.id}`, { fecha: b.fecha, hora: b.hora, mesaId: b.mesaId, personas: 2 }, token).catch((e) => e))
    expect(movida.status).toBe(409)
    const ok = await api('PUT', `/admin/reservas/${r2.id}`, { fecha: b.fecha, hora: b.hora, mesaId: b.mesaId, personas: 1 }, token)
    expect(ok.data.personas).toBe(1)
  })
  test('no se puede bloquear una mesa que tiene reservas en ese horario', async () => {
    const a = await huecoLibre(1)
    await api('POST', '/reservas', { restauranteId: 1, ...a, personas: 2, ...CLIENTE })
    await expect(api('POST', '/admin/bloqueos', { mesaId: a.mesaId, fecha: a.fecha, desde: a.hora, hasta: '23:00', motivo: 'Evento' }, token)).rejects.toMatchObject({ status: 409 })
  })
  test('una mesa bloqueada no se puede reservar', async () => {
    const a = await huecoLibre(1)
    const fin = String(+a.hora.slice(0, 2) + (a.hora.endsWith('30') ? 1 : 0)).padStart(2, '0') + (a.hora.endsWith('30') ? ':00' : ':30')
    await api('POST', '/admin/bloqueos', { mesaId: a.mesaId, fecha: a.fecha, desde: a.hora, hasta: fin, motivo: 'Mantenimiento' }, token)
    await expect(api('POST', '/reservas', { restauranteId: 1, ...a, personas: 2, ...CLIENTE })).rejects.toMatchObject({ status: 409 })
  })
  test('CRUD de mesas: crear, no bajar capacidad con reservas grandes, dar de baja', async () => {
    const m = (await api('POST', '/admin/mesas', { nombre: 'Mesa 20', capacidad: 6, zona: 'Terraza' }, token)).data
    expect(m).toMatchObject({ nombre: 'Mesa 20', capacidad: 6, activa: true })
    await expect(api('POST', '/admin/mesas', { nombre: 'Mesa 20', capacidad: 2, zona: 'Salón' }, token)).rejects.toMatchObject({ status: 422 })
    const a = await huecoLibre(1, 5)
    await api('POST', '/reservas', { restauranteId: 1, ...a, mesaId: m.id, personas: 5, ...CLIENTE })
    await expect(api('PUT', `/admin/mesas/${m.id}`, { nombre: 'Mesa 20', capacidad: 4, zona: 'Terraza' }, token)).rejects.toMatchObject({ status: 409 })
    await expect(api('DELETE', `/admin/mesas/${m.id}`, null, token)).rejects.toMatchObject({ status: 409 })
  })
  test('el horario cambia los turnos que ve el comensal', async () => {
    const dias = (await api('GET', '/restaurantes/1')).horario.map((h) => (h.dia === 7 ? { ...h, cierre: '18:00' } : h))
    await api('PUT', '/admin/horario', { dias }, token)
    expect((await api('GET', '/restaurantes/1')).horario[6].cierre).toBe('18:00')
    await expect(api('PUT', '/admin/horario', { dias: dias.map((h) => ({ ...h, cierre: '12:30' })) }, token)).rejects.toMatchObject({ status: 422 })
  })
  test('sin token las rutas de administrador responden 401', async () => {
    await expect(api('GET', '/admin/mesas')).rejects.toMatchObject({ status: 401 })
  })
  test('el comensal modifica su reserva con DNI y celular', async () => {
    const a = await huecoLibre(1)
    const r = (await api('POST', '/reservas', { restauranteId: 1, ...a, personas: 2, ...CLIENTE })).data
    await expect(api('PUT', `/mis-reservas/${r.id}`, { dni: CLIENTE.dni, celular: '900000000', ...a, personas: 3 })).rejects.toMatchObject({ status: 404 })
    const mesa4 = a.resto.mesas.find((m) => m.capacidad >= 3)
    const ok = await api('PUT', `/mis-reservas/${r.id}`, { dni: CLIENTE.dni, celular: CLIENTE.celular, fecha: a.fecha, hora: a.hora, mesaId: mesa4.id, personas: 3 }).catch((e) => e)
    expect([200, 409]).toContain(ok.status ?? 200) // 409 solo si esa mesa ya estaba ocupada a esa hora
  })
})
