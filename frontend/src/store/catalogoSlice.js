import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { api } from '../api/endpoints'

// Datos públicos: restaurantes (con mesas y horario), cartas y promociones
export const cargarRestaurantes = createAsyncThunk('catalogo/restaurantes', () => api.restaurantes())
export const cargarResumenHoy = createAsyncThunk('catalogo/resumenHoy', () => api.resumenHoy())
export const cargarCarta = createAsyncThunk('catalogo/carta', async (id) => ({ id, platos: await api.platos(id), promos: await api.promociones(id) }))

const catalogoSlice = createSlice({
  name: 'catalogo',
  initialState: { restaurantes: [], estado: 'inicial', error: null, cartas: {}, promos: {}, resumenHoy: {} },
  reducers: {
    // Cuando el admin cambia su horario o sus mesas, el catálogo se actualiza sin recargar
    restauranteActualizado(state, { payload }) {
      const r = state.restaurantes.find((x) => x.id === payload.id)
      if (r) Object.assign(r, payload)
    },
  },
  extraReducers: (b) => {
    b.addCase(cargarRestaurantes.pending, (s) => { s.estado = 'cargando'; s.error = null })
      .addCase(cargarRestaurantes.fulfilled, (s, a) => { s.estado = 'listo'; s.restaurantes = a.payload })
      .addCase(cargarRestaurantes.rejected, (s, a) => { s.estado = 'error'; s.error = a.error.message })
      .addCase(cargarResumenHoy.fulfilled, (s, a) => { s.resumenHoy = a.payload || {} })
      .addCase(cargarCarta.fulfilled, (s, { payload }) => { s.cartas[payload.id] = payload.platos; s.promos[payload.id] = payload.promos })
  },
})

export const { restauranteActualizado } = catalogoSlice.actions
export default catalogoSlice.reducer

// Selectores
export const selectRestaurantes = (s) => s.catalogo.restaurantes
export const selectRestaurante = (id) => (s) => s.catalogo.restaurantes.find((r) => r.id === Number(id) || r.slug === id)
