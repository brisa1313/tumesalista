import { turnosDelDia, disponibilidad, estadoMesas, clientePuedeModificar, estadoDni, erroresDe, seCruzan, requiereGarantia, fijarHoraSimulada } from '../utils/reglas'

const HORARIO = [1, 2, 3, 4, 5, 6, 7].map((dia) => ({ dia, apertura: '12:00', cierre: '16:00', abierto: dia !== 1 }))
const MESAS = [{ id: 1, capacidad: 2 }, { id: 2, capacidad: 4 }, { id: 3, capacidad: 6 }]

describe('reglas de reserva', () => {
  beforeAll(() => { jest.useFakeTimers(); jest.setSystemTime(new Date('2026-12-07T10:00:00')) }) // lunes
  afterAll(() => { jest.useRealTimers(); fijarHoraSimulada(null) })

  test('los turnos van cada 30 min y el último es 90 min antes del cierre', () => {
    expect(turnosDelDia(HORARIO, '2026-12-08')).toEqual(['12:00', '12:30', '13:00', '13:30', '14:00', '14:30'])
  })
  test('un día cerrado no tiene turnos', () => {
    expect(turnosDelDia(HORARIO, '2026-12-07')).toEqual([])
  })
  test('dos reservas se cruzan si están a menos de 90 minutos', () => {
    expect(seCruzan('13:00', '14:00')).toBe(true)
    expect(seCruzan('13:00', '14:30')).toBe(false)
  })
  test('la disponibilidad descarta mesas pequeñas, ocupadas y bloqueadas', () => {
    const libres = disponibilidad({
      turnos: ['13:00', '15:00'], mesas: MESAS, personas: 3, fecha: '2026-12-08',
      ocupadas: [{ id: 9, mesaId: 2, hora: '13:30' }], bloqueos: [{ mesaId: 3, desde: '12:00', hasta: '14:00' }],
    })
    expect(libres['13:00']).toEqual([])   // mesa 1 es chica, la 2 ocupada y la 3 bloqueada
    expect(libres['15:00']).toEqual([2, 3])
  })
  test('al editar, la propia reserva no bloquea su mesa', () => {
    const base = { turnos: ['13:00'], mesas: MESAS, personas: 2, fecha: '2026-12-08', ocupadas: [{ id: 9, mesaId: 1, hora: '13:00' }], bloqueos: [] }
    expect(disponibilidad(base)['13:00']).not.toContain(1)
    expect(disponibilidad({ ...base, ignorarId: 9 })['13:00']).toContain(1)
  })
  test('estadoMesas marca ocupada y bloqueada', () => {
    const e = estadoMesas({ mesas: MESAS, hora: '13:00', ocupadas: [{ id: 5, mesaId: 1, hora: '12:30' }], bloqueos: [{ mesaId: 2, desde: '13:00', hasta: '14:00' }] })
    expect(e).toEqual({ 1: 'ocupada', 2: 'bloqueada', 3: 'libre' })
  })
  test('el comensal solo puede modificar hasta 2 horas antes', () => {
    expect(clientePuedeModificar({ estado: 'pendiente', fecha: '2026-12-07', hora: '12:00' })).toBe(true)  // faltan 120 min
    expect(clientePuedeModificar({ estado: 'pendiente', fecha: '2026-12-07', hora: '11:30' })).toBe(false)
    expect(clientePuedeModificar({ estado: 'cancelada', fecha: '2026-12-09', hora: '20:00' })).toBe(false)
  })
  test('con 2 inasistencias en 90 días el DNI queda bloqueado 30 días', () => {
    const r = [{ estado: 'no_asistio', fecha: '2026-11-20' }, { estado: 'no_asistio', fecha: '2026-12-01' }]
    expect(estadoDni(r)).toEqual({ bloqueado: true, hasta: '2026-12-31', faltas: 2 })
    expect(estadoDni(r.slice(0, 1)).bloqueado).toBe(false)
  })
  test('grupos de 6 o más requieren garantía', () => {
    expect(requiereGarantia(5)).toBe(false)
    expect(requiereGarantia(6)).toBe(true)
  })
  test('validación de datos del comensal', () => {
    expect(erroresDe({ dni: '1234', nombres: 'A', apellidos: 'Paz', celular: '812345678', correo: 'x@y' })).toEqual({
      dni: 'El DNI tiene 8 dígitos.', nombres: 'Ingresa tus nombres.', celular: '9 dígitos, empieza con 9.', correo: 'Correo no válido.',
    })
    expect(erroresDe({ dni: '71234567', nombres: 'Ana', apellidos: 'Paz', celular: '987654321', correo: 'ana@correo.pe' })).toEqual({})
  })
})
