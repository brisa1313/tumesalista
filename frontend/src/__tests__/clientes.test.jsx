import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { crearStore } from '../store'
import { cargarRestaurantes } from '../store/catalogoSlice'
import { UiProvider } from '../context/UiContext'
import { __reiniciarModo } from '../api/cliente'
import { servidorDemo, reiniciarDemo } from '../api/demo/servidor'
import { Rutas } from '../App'
import Toast from '../Components/ui/Toast'

// CRUD de clientes y listado del procedimiento almacenado Listareservas (mismas reglas que Laravel)
const api = (m, ruta, cuerpo, token) => servidorDemo(m, ruta, cuerpo, token)
const ANA = { dni: '40000001', nombres: 'Ana', apellidos: 'Prueba Uno', celular: '987654321', correo: 'ana@correo.pe' }

describe('clientes en el servidor de demostración', () => {
  let token
  beforeEach(async () => {
    localStorage.clear(); reiniciarDemo()
    token = (await api('POST', '/login', { usuario: 'admin.nonna', clave: 'nonna123' })).data.token
  })

  test('registrar, listar, modificar y eliminar', async () => {
    const { data } = await api('POST', '/admin/clientes', ANA, token)
    expect((await api('GET', '/admin/clientes', null, token)).some((c) => c.dni === ANA.dni)).toBe(true)
    const edit = await api('PUT', `/admin/clientes/${data.id}`, { ...ANA, celular: '912345678' }, token)
    expect(edit.data.celular).toBe('912345678')
    await api('DELETE', `/admin/clientes/${data.id}`, null, token)
    expect((await api('GET', '/admin/clientes', null, token)).some((c) => c.dni === ANA.dni)).toBe(false)
  })

  test('rechaza vacíos y DNI repetido; no elimina a quien tiene reservas', async () => {
    await expect(api('POST', '/admin/clientes', { dni: '', nombres: '', apellidos: '', celular: '', correo: '' }, token)).rejects.toMatchObject({ status: 422 })
    const lista = await api('GET', '/admin/clientes', null, token)
    const conReservas = lista.find((c) => c.reservas > 0)
    await expect(api('POST', '/admin/clientes', { ...ANA, dni: conReservas.dni }, token)).rejects.toThrow('Ya existe un cliente con ese DNI.')
    await expect(api('DELETE', `/admin/clientes/${conReservas.id}`, null, token)).rejects.toThrow(/No se puede eliminar: el cliente tiene \d+ reservas? registradas?/)
  })

  test('el listado de reservas trae nombres en lugar de códigos', async () => {
    const filas = await api('GET', '/admin/listareservas', null, token)
    expect(filas.length).toBeGreaterThan(0)
    expect(filas[0]).toEqual(expect.objectContaining({ restaurante: 'La Nonna Trattoria', nombres: expect.any(String), nombremessa: expect.stringMatching(/^Mesa/) }))
  })
})

test('el restaurante registra un cliente desde la pestaña Clientes', async () => {
  __reiniciarModo('demo'); localStorage.clear(); sessionStorage.clear(); reiniciarDemo()
  const store = crearStore()
  await store.dispatch(cargarRestaurantes())
  render(<Provider store={store}><UiProvider><MemoryRouter initialEntries={['/admin']}><Rutas /><Toast /></MemoryRouter></UiProvider></Provider>)
  await userEvent.type(await screen.findByLabelText('Usuario'), 'admin.nonna')
  await userEvent.type(screen.getByLabelText('Contraseña', { selector: 'input' }), 'nonna123')
  await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
  await userEvent.click(await screen.findByRole('tab', { name: 'Clientes' }))
  await userEvent.click(await screen.findByRole('button', { name: '+ Nuevo cliente' }))
  const dialogo = screen.getByRole('dialog')
  await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
  expect(within(dialogo).getByText('Ingresa el DNI.')).toBeInTheDocument()
  for (const [label, valor] of [['DNI', ANA.dni], ['Celular', ANA.celular], ['Nombres', ANA.nombres], ['Apellidos', ANA.apellidos], ['Correo', ANA.correo]]) {
    await userEvent.type(within(dialogo).getByLabelText(label), valor)
  }
  await userEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByText(/Cliente registrado: Ana Prueba Uno/)).toBeInTheDocument()
  await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar clientes' }), ANA.dni)
  expect(screen.getByRole('cell', { name: 'Prueba Uno, Ana' })).toBeInTheDocument()
})
