import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { validar, repetido, vacio, REGLAS_MESA, REGLAS_PLATO, REGLAS_PROMO, REGLAS_BLOQUEO } from '../utils/validar'
import { servidorDemo, reiniciarDemo } from '../api/demo/servidor'
import { crearStore } from '../store'
import { cargarRestaurantes } from '../store/catalogoSlice'
import { UiProvider } from '../context/UiContext'
import { __reiniciarModo } from '../api/cliente'
import { Rutas } from '../App'
import { hoyISO, sumarDias } from '../utils/fechas'

// Criterio 5 de la rúbrica: datos vacíos/nulos y unicidad
describe('validación de datos vacíos o nulos', () => {
  test('vacio reconoce null, undefined, "" y solo espacios', () => {
    expect([null, undefined, '', '   '].every(vacio)).toBe(true)
    expect(vacio('Mesa 1')).toBe(false)
    expect(vacio(0)).toBe(false)
  })
  test('cada formulario del panel exige sus campos obligatorios', () => {
    expect(Object.keys(validar({ nombre: ' ', capacidad: null, zona: '' }, REGLAS_MESA))).toEqual(['nombre', 'capacidad', 'zona'])
    expect(Object.keys(validar({ nombre: '', categoria: 'Postres', precio: '' }, REGLAS_PLATO))).toEqual(['nombre', 'precio'])
    expect(Object.keys(validar({ titulo: '', etiqueta: '', dias: '', hasta: '' }, REGLAS_PROMO))).toEqual(['titulo', 'etiqueta', 'dias', 'hasta'])
    expect(validar({ mesaId: '', fecha: '2026-12-11', desde: '20:00', hasta: '18:00', motivo: '' }, REGLAS_BLOQUEO))
      .toEqual({ mesaId: 'Elige la mesa que quieres bloquear.', hasta: 'La hora final debe ser mayor que la inicial.', motivo: 'Indica el motivo del bloqueo.' })
  })
  test('valores fuera de rango también se rechazan', () => {
    expect(validar({ nombre: 'Mesa 9', capacidad: 0, zona: 'Salón' }, REGLAS_MESA).capacidad).toBe('La capacidad va de 1 a 20 personas.')
    expect(validar({ nombre: 'Té', categoria: 'Bebidas', precio: -5 }, REGLAS_PLATO)).toEqual({ nombre: 'El nombre debe tener al menos 3 letras.', precio: 'Ingresa un precio válido en soles.' })
  })
})

describe('unicidad', () => {
  const lista = [{ id: 1, nombre: 'Mesa 1' }, { id: 2, nombre: 'Terraza VIP' }]
  test('detecta repetidos sin importar mayúsculas ni espacios', () => {
    expect(repetido(lista, 'nombre', '  mesa 1 ')).toBe(true)
    expect(repetido(lista, 'nombre', 'Mesa 3')).toBe(false)
  })
  test('al editar, el propio registro no cuenta como repetido', () => {
    expect(repetido(lista, 'nombre', 'Mesa 1', 1)).toBe(false)
    expect(repetido(lista, 'nombre', 'Mesa 1', 2)).toBe(true)
  })

  describe('la API (modo demo) también lo rechaza', () => {
    let t
    const api = (m, r, b) => servidorDemo(m, r, b, t)
    beforeEach(async () => { localStorage.clear(); reiniciarDemo(); t = (await servidorDemo('POST', '/login', { usuario: 'admin.nonna', clave: 'nonna123' })).data.token })

    test('mesa con nombre repetido', async () => {
      await expect(api('POST', '/admin/mesas', { nombre: 'MESA 1', capacidad: 2, zona: 'Salón' })).rejects.toMatchObject({ status: 422, errors: { nombre: ['Ya existe una mesa con ese nombre.'] } })
    })
    test('plato repetido al crear y al editar', async () => {
      const platos = await servidorDemo('GET', '/restaurantes/1/platos')
      const base = { categoria: 'Postres', precio: 20, disponible: true }
      await expect(api('POST', '/admin/platos', { ...base, nombre: 'tiramisú' })).rejects.toMatchObject({ status: 422 })
      const otro = platos.find((p) => p.nombre !== 'Tiramisú')
      await expect(api('PUT', `/admin/platos/${otro.id}`, { ...base, nombre: 'Tiramisú ' })).rejects.toMatchObject({ errors: { nombre: ['Ese plato ya está en la carta.'] } })
    })
    test('promoción con título repetido', async () => {
      await expect(api('POST', '/admin/promociones', { titulo: 'martes de pasta', etiqueta: '-10%', dias: 'Martes', hasta: sumarDias(hoyISO(), 5), activa: true }))
        .rejects.toMatchObject({ message: 'Ya tienes una promoción con ese título.' })
    })
    test('bloqueo que se cruza con otro de la misma mesa', async () => {
      const mesas = await api('GET', '/admin/mesas')
      const fecha = sumarDias(hoyISO(), 30)
      await api('POST', '/admin/bloqueos', { mesaId: mesas[1].id, fecha, desde: '18:00', hasta: '22:00', motivo: 'Mantenimiento' })
      await expect(api('POST', '/admin/bloqueos', { mesaId: mesas[1].id, fecha, desde: '21:00', hasta: '23:00', motivo: 'Evento' }))
        .rejects.toMatchObject({ message: 'Esa mesa ya está bloqueada de 18:00 a 22:00 ese día.' })
    })
    test('campos vacíos en la API', async () => {
      await expect(api('POST', '/admin/bloqueos', { mesaId: '', fecha: '', desde: '18:00', hasta: '20:00', motivo: '' })).rejects.toMatchObject({ status: 422 })
      await expect(api('POST', '/admin/promociones', { titulo: '', etiqueta: '' })).rejects.toMatchObject({ status: 422 })
    })
  })
})

describe('formulario de mesas en el panel', () => {
  test('no deja guardar en blanco ni repetir un nombre', async () => {
    __reiniciarModo('demo'); localStorage.clear(); sessionStorage.clear(); reiniciarDemo()
    const store = crearStore(); await store.dispatch(cargarRestaurantes())
    render(<Provider store={store}><UiProvider><MemoryRouter initialEntries={['/admin']}><Rutas /></MemoryRouter></UiProvider></Provider>)
    await userEvent.type(await screen.findByLabelText('Usuario'), 'admin.nonna')
    await userEvent.type(screen.getByLabelText('Contraseña', { selector: 'input' }), 'nonna123')
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
    await userEvent.click(await screen.findByRole('tab', { name: 'Mesas y horario' }))
    await userEvent.click(await screen.findByRole('button', { name: '+ Nueva mesa' }))
    const d = screen.getByRole('dialog')
    await userEvent.clear(within(d).getByLabelText('Zona'))
    await userEvent.click(within(d).getByRole('button', { name: 'Crear mesa' }))
    expect(within(d).getByText('Escribe el nombre de la mesa.')).toBeInTheDocument()
    expect(within(d).getByText('Indica la zona (Salón, Terraza…).')).toBeInTheDocument()
    expect(within(d).getByLabelText('Nombre')).toHaveAttribute('aria-invalid', 'true')
    await userEvent.type(within(d).getByLabelText('Nombre'), 'mesa 1')
    await userEvent.type(within(d).getByLabelText('Zona'), 'Salón')
    await userEvent.click(within(d).getByRole('button', { name: 'Crear mesa' }))
    expect(within(d).getByText('Ya existe una mesa con ese nombre.')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument() // no se cerró: no se guardó
  })
})
