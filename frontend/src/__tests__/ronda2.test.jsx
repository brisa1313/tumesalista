import { render, screen } from '@testing-library/react'
import { mesasAdecuadas, limiteSillas } from '../utils/reglas'
import { servidorDemo, reiniciarDemo } from '../api/demo/servidor'
import { hoyISO, sumarDias } from '../utils/fechas'
import { turnosDelDia } from '../utils/reglas'
import CartaMenu from '../Components/carta/CartaMenu'
import MapaMesas from '../Components/reserva/MapaMesas'

// Mejoras de la ronda 2 de pruebas de usabilidad
const NONNA = [2, 2, 4, 4, 4, 6, 6, 8, 10].map((capacidad, i) => ({ id: i + 1, nombre: `Mesa ${i + 1}`, capacidad, zona: capacidad === 2 ? 'Ventana' : capacidad === 4 ? 'Salón' : 'Terraza' }))

describe('mesa adecuada al tamaño del grupo', () => {
  test('2 personas solo ven mesas de 2 a 4, no las de 6', () => {
    expect(mesasAdecuadas(NONNA, 2).map((m) => m.capacidad)).toEqual([2, 2, 4, 4, 4])
  })
  test('grupos grandes ven las mesas familiares', () => {
    expect(mesasAdecuadas(NONNA, 7).map((m) => m.capacidad)).toEqual([8])
    expect(mesasAdecuadas(NONNA, 9).map((m) => m.capacidad)).toEqual([10])
  })
  test('si el local no tiene mesas pequeñas, se usa la más pequeña que alcance', () => {
    const brasa = [4, 4, 6, 8, 12].map((capacidad, i) => ({ id: i, capacidad }))
    expect(limiteSillas(brasa, 1)).toBe(4)
    expect(mesasAdecuadas(brasa, 10).map((m) => m.capacidad)).toEqual([12])
  })
})

describe('API (modo demo): tamaño de mesa y motivo', () => {
  beforeEach(() => { localStorage.clear(); reiniciarDemo() })
  async function turnoLibre(rid, mesaNombre) {
    const resto = await servidorDemo('GET', `/restaurantes/${rid}`)
    const mesa = resto.mesas.find((m) => m.nombre === mesaNombre)
    for (let d = 3; d < 20; d++) {
      const fecha = sumarDias(hoyISO(), d)
      const oc = await servidorDemo('GET', `/restaurantes/${rid}/ocupacion?fecha=${fecha}`)
      const hora = turnosDelDia(resto.horario, fecha).find((h) => h >= '16:00' && !oc.ocupadas.some((o) => o.mesaId === mesa.id && Math.abs((+o.hora.slice(0, 2) * 60 + +o.hora.slice(3)) - (+h.slice(0, 2) * 60 + +h.slice(3))) < 90))
      if (hora) return { fecha, hora, mesaId: mesa.id }
    }
    throw new Error('sin turno')
  }
  const CLI = { dni: '71234567', nombres: 'Ana', apellidos: 'Paz', celular: '987654321', correo: 'ana@correo.pe' }

  test('2 personas no pueden reservar la mesa de 8', async () => {
    const t = await turnoLibre(1, 'Mesa 8')
    await expect(servidorDemo('POST', '/reservas', { restauranteId: 1, ...t, personas: 2, ...CLI }))
      .rejects.toMatchObject({ status: 422, message: 'Mesa 8 es para 8 personas: elige una mesa más adecuada para 2.' })
  })
  test('se guarda el motivo de la reserva', async () => {
    const t = await turnoLibre(1, 'Mesa 1')
    const { data } = await servidorDemo('POST', '/reservas', { restauranteId: 1, ...t, personas: 2, ...CLI, motivo: 'Aniversario: mesa tranquila' })
    expect(data.motivo).toBe('Aniversario: mesa tranquila')
  })
  test('cada restaurante tiene mesas para más de 6 y bebidas con alcohol', async () => {
    for (const r of await servidorDemo('GET', '/restaurantes')) {
      expect(Math.max(...r.mesas.map((m) => m.capacidad))).toBeGreaterThan(6)
      const platos = await servidorDemo('GET', `/restaurantes/${r.id}/platos`)
      expect(platos.some((p) => p.categoria === 'Bebidas con alcohol')).toBe(true)
    }
  })
})

test('la carta avisa que es referencial y muestra la advertencia de alcohol', () => {
  render(<CartaMenu platos={[{ id: 1, nombre: 'Sangría', descripcion: 'Jarra', categoria: 'Bebidas con alcohol', precio: 55, disponible: true }]} />)
  expect(screen.getByText(/Aquí no se piden platos/)).toBeInTheDocument()
  expect(screen.getByText(/mayores de 18 años/)).toBeInTheDocument()
})

test('el plano agrupa las mesas por zona', () => {
  render(<MapaMesas mesas={NONNA.slice(0, 5)} estados={{}} personas={2} seleccion={null} onSelect={() => {}} plano />)
  expect(screen.getByRole('region', { name: 'Zona Ventana' })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Zona Salón' })).toBeInTheDocument()
})
