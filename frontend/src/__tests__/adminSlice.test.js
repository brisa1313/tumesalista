import reducer, { reservaGuardada, reservaEliminada, bloqueoGuardado, mesaGuardada, panelCerrado } from '../store/adminSlice'
import { uiReducer } from '../context/UiContext'

describe('adminSlice (Redux)', () => {
  const inicial = reducer(undefined, { type: '@@init' })
  test('reservaGuardada reemplaza o agrega', () => {
    let s = reducer(inicial, reservaGuardada({ id: 1, hora: '13:00' }))
    s = reducer(s, reservaGuardada({ id: 1, hora: '21:00' }))
    expect(s.reservas).toEqual([{ id: 1, hora: '21:00' }])
  })
  test('reservaEliminada quita la reserva', () => {
    const s = reducer({ ...inicial, reservas: [{ id: 1 }, { id: 2 }] }, reservaEliminada(1))
    expect(s.reservas).toEqual([{ id: 2 }])
  })
  test('los bloqueos quedan ordenados por fecha y hora', () => {
    let s = reducer(inicial, bloqueoGuardado({ id: 1, fecha: '2026-12-12', desde: '18:00' }))
    s = reducer(s, bloqueoGuardado({ id: 2, fecha: '2026-12-11', desde: '20:00' }))
    expect(s.bloqueos.map((b) => b.id)).toEqual([2, 1])
  })
  test('mesaGuardada y panelCerrado', () => {
    const s = reducer(inicial, mesaGuardada({ id: 7, nombre: 'Mesa 9' }))
    expect(s.mesas).toHaveLength(1)
    expect(reducer(s, panelCerrado())).toEqual(inicial)
  })
})

describe('uiReducer (Context)', () => {
  test('login, toast y logout', () => {
    let s = uiReducer({ sesion: null, toast: null }, { type: 'login', sesion: { token: 't' } })
    s = uiReducer(s, { type: 'toast', texto: 'Hola' })
    expect(s.toast.texto).toBe('Hola')
    expect(uiReducer(s, { type: 'logout' }).sesion).toBeNull()
  })
})
