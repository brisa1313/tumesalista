import { request } from './cliente'

// Lista de llamadas a la API (mismas rutas que routes/api.php de Laravel)
const q = (o) => '?' + new URLSearchParams(Object.entries(o).filter(([, v]) => v != null && v !== '')).toString()

export const api = {
  // Públicas
  restaurantes: () => request('GET', '/restaurantes'),
  platos: (id) => request('GET', `/restaurantes/${id}/platos`),
  promociones: (id) => request('GET', `/restaurantes/${id}/promociones`),
  ocupacion: (id, fecha) => request('GET', `/restaurantes/${id}/ocupacion${q({ fecha })}`),
  resumenHoy: () => request('GET', '/resumen-hoy'),
  reservar: (datos) => request('POST', '/reservas', datos),
  misReservas: (cred) => request('POST', '/mis-reservas', cred),
  modificarMiReserva: (id, cred, cambios) => request('PUT', `/mis-reservas/${id}`, { ...cred, ...cambios }),
  responderMiReserva: (id, cred, estado) => request('PATCH', `/mis-reservas/${id}/estado`, { ...cred, estado }),
  login: (usuario, clave) => request('POST', '/login', { usuario, clave }),

  // Administrador (requieren token)
  logout: (t) => request('POST', '/admin/logout', null, t),
  reservasAdmin: (t, rango = {}) => request('GET', `/admin/reservas${q(rango)}`, null, t),
  modificarReserva: (t, id, cambios) => request('PUT', `/admin/reservas/${id}`, cambios, t),
  estadoReserva: (t, id, estado) => request('PATCH', `/admin/reservas/${id}/estado`, { estado }, t),
  eliminarReserva: (t, id) => request('DELETE', `/admin/reservas/${id}`, null, t),
  mesasAdmin: (t) => request('GET', '/admin/mesas', null, t),
  crearMesa: (t, mesa) => request('POST', '/admin/mesas', mesa, t),
  editarMesa: (t, id, mesa) => request('PUT', `/admin/mesas/${id}`, mesa, t),
  eliminarMesa: (t, id) => request('DELETE', `/admin/mesas/${id}`, null, t),
  bloqueos: (t) => request('GET', '/admin/bloqueos', null, t),
  crearBloqueo: (t, b) => request('POST', '/admin/bloqueos', b, t),
  eliminarBloqueo: (t, id) => request('DELETE', `/admin/bloqueos/${id}`, null, t),
  guardarHorario: (t, dias) => request('PUT', '/admin/horario', { dias }, t),
  crearPlato: (t, p) => request('POST', '/admin/platos', p, t),
  editarPlato: (t, id, p) => request('PUT', `/admin/platos/${id}`, p, t),
  eliminarPlato: (t, id) => request('DELETE', `/admin/platos/${id}`, null, t),
  clientesAdmin: (t) => request('GET', '/admin/clientes', null, t),
  crearCliente: (t, c) => request('POST', '/admin/clientes', c, t),
  editarCliente: (t, id, c) => request('PUT', `/admin/clientes/${id}`, c, t),
  eliminarCliente: (t, id) => request('DELETE', `/admin/clientes/${id}`, null, t),
  listaReservas: (t) => request('GET', '/admin/listareservas', null, t), // procedimiento almacenado Listareservas
  promosAdmin: (t) => request('GET', '/admin/promociones', null, t),
  crearPromo: (t, p) => request('POST', '/admin/promociones', p, t),
  editarPromo: (t, id, p) => request('PUT', `/admin/promociones/${id}`, p, t),
  eliminarPromo: (t, id) => request('DELETE', `/admin/promociones/${id}`, null, t),
}
