import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { buscarReservas, normalizar } from '../utils/buscar'
import { hoyISO, sumarDias } from '../utils/fechas'
import { crearStore } from '../store'
import { cargarRestaurantes } from '../store/catalogoSlice'
import { UiProvider } from '../context/UiContext'
import { __reiniciarModo } from '../api/cliente'
import { reiniciarDemo } from '../api/demo/servidor'
import { Rutas } from '../App'

// Mejora de la ronda 1: el restaurante busca una reserva sin saber la fecha
const R = (id, d, extra = {}) => ({ id, fecha: sumarDias(hoyISO(), d), hora: '20:00', estado: 'confirmada', nombres: 'Ana', apellidos: 'Pérez Díaz', dni: '71234567', celular: '987654321', ...extra })
const lista = [R(1, 5), R(2, 1), R(3, -10, { estado: 'atendida' }), R(4, 3, { nombres: 'Luis', apellidos: 'Rojas', dni: '40000001', celular: '911111111' }), R(5, 2, { estado: 'cancelada' })]

describe('buscarReservas', () => {
  test('busca sin tildes ni mayúsculas, por varias palabras', () => {
    expect(normalizar(' Pérez ')).toBe('perez')
    expect(buscarReservas(lista, 'ana perez').map((r) => r.id)).toEqual([2, 1])
  })
  test('busca por DNI, celular o código', () => {
    expect(buscarReservas(lista, '40000001').map((r) => r.id)).toEqual([4])
    expect(buscarReservas(lista, '987654').map((r) => r.id)).toEqual([2, 1])
    expect(buscarReservas(lista, '#4').map((r) => r.id)).toContain(4)
  })
  test('por defecto solo próximas y activas; si no, también el historial (al final)', () => {
    expect(buscarReservas(lista, 'ana', { soloProximas: false }).map((r) => r.id)).toEqual([2, 5, 1, 3])
  })
  test('texto vacío no devuelve nada', () => { expect(buscarReservas(lista, '  ')).toEqual([]) })
})

test('en el panel se encuentra la reserva por DNI y se puede editar sin buscar día por día', async () => {
  __reiniciarModo('demo'); localStorage.clear(); sessionStorage.clear(); reiniciarDemo()
  const store = crearStore(); await store.dispatch(cargarRestaurantes())
  render(<Provider store={store}><UiProvider><MemoryRouter initialEntries={['/admin']}><Rutas /></MemoryRouter></UiProvider></Provider>)
  await userEvent.type(await screen.findByLabelText('Usuario'), 'admin.nonna')
  await userEvent.type(screen.getByLabelText('Contraseña', { selector: 'input' }), 'nonna123')
  await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
  const buscador = await screen.findByRole('searchbox', { name: /Buscar reserva/ })
  await userEvent.type(buscador, 'pedro')
  await userEvent.click(screen.getByLabelText('Solo próximas y activas'))
  expect(await screen.findByText(/resultados? para “pedro”/)).toBeInTheDocument()
  const fila = screen.getAllByText(/Pedro/)[0].closest('.item')
  expect(within(fila).getByTitle('Ver todas las reservas de ese día')).toBeInTheDocument()
})
