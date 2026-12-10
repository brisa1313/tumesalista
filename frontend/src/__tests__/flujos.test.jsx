import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { crearStore } from '../store'
import { cargarRestaurantes } from '../store/catalogoSlice'
import { UiProvider } from '../context/UiContext'
import { __reiniciarModo } from '../api/cliente'
import { reiniciarDemo } from '../api/demo/servidor'
import { Rutas } from '../App'
import Toast from '../Components/ui/Toast'

async function montar(ruta) {
  __reiniciarModo('demo'); localStorage.clear(); sessionStorage.clear(); reiniciarDemo()
  const store = crearStore()
  await store.dispatch(cargarRestaurantes())
  render(
    <Provider store={store}>
      <UiProvider><MemoryRouter initialEntries={[ruta]}><Rutas /><Toast /></MemoryRouter></UiProvider>
    </Provider>
  )
  return store
}

describe('flujos completos (modo demo)', () => {
  test('la carta muestra el precio de la Pizza Margherita', async () => {
    await montar('/restaurantes/1')
    const plato = (await screen.findByText('Pizza Margherita')).closest('.plato')
    expect(within(plato).getByText('S/ 42.00')).toBeInTheDocument()
  })

  test('desde Reservar mesa se puede ver la carta sin salir del flujo (mejora ronda 1)', async () => {
    await montar('/reservar')
    await userEvent.click(await screen.findByRole('button', { name: 'Ver carta y promociones de La Nonna Trattoria' }))
    const dialogo = screen.getByRole('dialog', { name: 'Carta de La Nonna Trattoria' })
    expect(await within(dialogo).findByText('Pizza Margherita')).toBeInTheDocument()
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Reservar en La Nonna Trattoria' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: '¿Cuántas personas?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ver carta y promociones/ })).toBeInTheDocument() // sigue disponible en el resumen
  })

  test('Mis reservas valida DNI y celular y muestra el DNI bloqueado', async () => {
    await montar('/mis-reservas')
    const boton = await screen.findByRole('button', { name: 'Ver mis reservas' })
    await userEvent.click(boton)
    expect(screen.getByText('El DNI tiene 8 dígitos.')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('DNI'), '45678912')
    await userEvent.type(screen.getByLabelText('Celular'), '911222333')
    await userEvent.click(boton)
    expect(await screen.findByText(/no puede hacer nuevas reservas/)).toBeInTheDocument()
  })

  test('el restaurante inicia sesión y crea una mesa', async () => {
    await montar('/admin')
    await userEvent.type(await screen.findByLabelText('Usuario'), 'admin.nonna')
    await userEvent.type(screen.getByLabelText('Contraseña', { selector: 'input' }), 'nonna123')
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    await userEvent.click(await screen.findByRole('tab', { name: 'Mesas y horario' }))
    await userEvent.click(await screen.findByRole('button', { name: '+ Nueva mesa' }))
    const dialogo = screen.getByRole('dialog')
    await userEvent.type(within(dialogo).getByLabelText('Nombre'), 'Mesa 20')
    await userEvent.clear(within(dialogo).getByLabelText('Capacidad (personas)'))
    await userEvent.type(within(dialogo).getByLabelText('Capacidad (personas)'), '6')
    await userEvent.clear(within(dialogo).getByLabelText('Zona'))
    await userEvent.type(within(dialogo).getByLabelText('Zona'), 'Terraza')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Crear mesa' }))
    expect(await screen.findByText(/Mesa registrada correctamente: Mesa 20/)).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Mesa 20' })).toBeInTheDocument()
  })
})
