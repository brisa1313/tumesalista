import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { api } from '../api/endpoints'

// Datos del panel del restaurante. El token viene del contexto de sesión.
export const cargarPanel = createAsyncThunk('admin/panel', async (token) => {
  const [reservas, mesas, bloqueos, promos] = await Promise.all([api.reservasAdmin(token), api.mesasAdmin(token), api.bloqueos(token), api.promosAdmin(token)])
  return { reservas, mesas, bloqueos, promos }
})
// Actualización en tiempo real: solo reservas (se llama cada 15 s)
export const refrescarReservas = createAsyncThunk('admin/refrescar', (token) => api.reservasAdmin(token))

const reemplazar = (lista, item) => { const i = lista.findIndex((x) => x.id === item.id); if (i >= 0) lista[i] = item; else lista.push(item) }

const adminSlice = createSlice({
  name: 'admin',
  initialState: { reservas: [], mesas: [], bloqueos: [], promos: [], estado: 'inicial', error: null, actualizado: null },
  reducers: {
    reservaGuardada: (s, { payload }) => reemplazar(s.reservas, payload),
    reservaEliminada: (s, { payload }) => { s.reservas = s.reservas.filter((r) => r.id !== payload) },
    mesaGuardada: (s, { payload }) => reemplazar(s.mesas, payload),
    bloqueoGuardado: (s, { payload }) => { s.bloqueos.push(payload); s.bloqueos.sort((a, b) => (a.fecha + a.desde).localeCompare(b.fecha + b.desde)) },
    bloqueoEliminado: (s, { payload }) => { s.bloqueos = s.bloqueos.filter((b) => b.id !== payload) },
    promoGuardada: (s, { payload }) => reemplazar(s.promos, payload),
    promoEliminada: (s, { payload }) => { s.promos = s.promos.filter((p) => p.id !== payload) },
    panelCerrado: () => adminSlice.getInitialState(),
  },
  extraReducers: (b) => {
    b.addCase(cargarPanel.pending, (s) => { s.estado = 'cargando'; s.error = null })
      .addCase(cargarPanel.fulfilled, (s, { payload }) => { Object.assign(s, payload); s.estado = 'listo'; s.actualizado = Date.now() })
      .addCase(cargarPanel.rejected, (s, a) => { s.estado = 'error'; s.error = a.error.message })
      .addCase(refrescarReservas.fulfilled, (s, { payload }) => { s.reservas = payload; s.actualizado = Date.now() })
  },
})

export const { reservaGuardada, reservaEliminada, mesaGuardada, bloqueoGuardado, bloqueoEliminado, promoGuardada, promoEliminada, panelCerrado } = adminSlice.actions
export default adminSlice.reducer
