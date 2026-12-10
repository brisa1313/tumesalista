import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MapaMesas from '../Components/reserva/MapaMesas'
import SelectorHorario from '../Components/reserva/SelectorHorario'
import Modal from '../Components/ui/Modal'

const MESAS = [{ id: 1, nombre: 'Mesa 1', capacidad: 2, zona: 'Ventana' }, { id: 2, nombre: 'Mesa 2', capacidad: 4, zona: 'Salón' }, { id: 3, nombre: 'Mesa 3', capacidad: 6, zona: 'Terraza' }]

describe('MapaMesas', () => {
  test('deshabilita ocupadas, bloqueadas y pequeñas; permite elegir las libres', async () => {
    const onSelect = jest.fn()
    render(<MapaMesas mesas={MESAS} estados={{ 1: 'libre', 2: 'ocupada', 3: 'libre' }} personas={3} seleccion={null} onSelect={onSelect} />)
    expect(screen.getByRole('button', { name: /Mesa 1.*pequeña/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Mesa 2.*Ocupada/i })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: /Mesa 3/ }))
    expect(onSelect).toHaveBeenCalledWith(3)
  })
  test('marca la mesa elegida con aria-pressed', () => {
    render(<MapaMesas mesas={MESAS} estados={{}} personas={2} seleccion={2} onSelect={() => {}} />)
    expect(screen.getByRole('button', { name: /Mesa 2/ })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('SelectorHorario', () => {
  test('tacha los horarios sin mesas', async () => {
    const onChange = jest.fn()
    render(<SelectorHorario turnos={['13:00', '13:30']} valor={null} onChange={onChange} libresPorHora={{ '13:00': [], '13:30': [1] }} />)
    expect(screen.getByRole('radio', { name: '13:00' })).toBeDisabled()
    await userEvent.click(screen.getByRole('radio', { name: '13:30' }))
    expect(onChange).toHaveBeenCalledWith('13:30')
  })
  test('avisa si el restaurante no atiende', () => {
    render(<SelectorHorario turnos={[]} valor={null} onChange={() => {}} libresPorHora={{}} />)
    expect(screen.getByText(/no atiende ese día/i)).toBeInTheDocument()
  })
})

describe('Modal', () => {
  test('se cierra con Escape', async () => {
    const onCerrar = jest.fn()
    render(<Modal abierto titulo="Prueba" onCerrar={onCerrar}>Hola</Modal>)
    expect(screen.getByRole('dialog', { name: 'Prueba' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(onCerrar).toHaveBeenCalled()
  })
})
