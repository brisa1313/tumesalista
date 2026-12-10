// Validación de formularios del panel (criterio: datos vacíos/nulos y unicidad).
// Se valida en el navegador para avisar al instante, y la API vuelve a validar lo mismo.

export const vacio = (v) => v == null || String(v).trim() === ''
const normal = (v) => String(v ?? '').trim().toLowerCase()

/** reglas = { campo: [[condición que debe cumplirse, mensaje], ...] } → { campo: primer mensaje que falla } */
export function validar(form, reglas) {
  const errores = {}
  for (const [campo, lista] of Object.entries(reglas)) {
    for (const [ok, msg] of lista) {
      if (!ok(form[campo], form)) { errores[campo] = msg; break }
    }
  }
  return errores
}

/** ¿Ya existe otro registro con el mismo valor? (ignora mayúsculas y espacios; al editar ignora el propio id) */
export const repetido = (lista, campo, valor, ignorarId) =>
  lista.some((x) => x.id !== ignorarId && normal(x[campo]) === normal(valor))

/** Convierte los errores de la API ({ campo: [mensajes] }) al formato { campo: mensaje } */
export const erroresApi = (e) => Object.fromEntries(Object.entries(e?.errors || {}).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v[0]]))

export const lleno = (msg) => [(v) => !vacio(v), msg]

export const REGLAS_MESA = {
  nombre: [lleno('Escribe el nombre de la mesa.'), [(v) => String(v).trim().length <= 30, 'Máximo 30 caracteres.']],
  capacidad: [lleno('Indica cuántas personas entran.'), [(v) => Number.isInteger(+v) && +v >= 1 && +v <= 20, 'La capacidad va de 1 a 20 personas.']],
  zona: [lleno('Indica la zona (Salón, Terraza…).')],
}
export const REGLAS_PLATO = {
  nombre: [lleno('Escribe el nombre del plato.'), [(v) => String(v).trim().length >= 3, 'El nombre debe tener al menos 3 letras.']],
  categoria: [lleno('Elige una categoría.')],
  precio: [lleno('Ingresa el precio.'), [(v) => +v > 0 && +v <= 9999, 'Ingresa un precio válido en soles.']],
}
export const REGLAS_PROMO = {
  titulo: [lleno('Ponle un título a la promoción.'), [(v) => String(v).trim().length >= 3, 'El título debe tener al menos 3 letras.']],
  etiqueta: [lleno('Indica el beneficio, por ejemplo -20%, 2x1 o S/ 45.')],
  dias: [lleno('Indica qué días aplica.')],
  hasta: [lleno('Elige hasta cuándo es válida.')],
}
export const REGLAS_BLOQUEO = {
  mesaId: [lleno('Elige la mesa que quieres bloquear.')],
  fecha: [lleno('Elige la fecha.')],
  hasta: [[(v, f) => v > f.desde, 'La hora final debe ser mayor que la inicial.']],
  motivo: [lleno('Indica el motivo del bloqueo.')],
}
export const REGLAS_CLIENTE = {
  dni: [lleno('Ingresa el DNI.'), [(v) => /^\d{8}$/.test(String(v).trim()), 'El DNI tiene 8 dígitos.']],
  nombres: [lleno('Escribe los nombres.'), [(v) => String(v).trim().length >= 2, 'Mínimo 2 letras.']],
  apellidos: [lleno('Escribe los apellidos.'), [(v) => String(v).trim().length >= 2, 'Mínimo 2 letras.']],
  celular: [lleno('Ingresa el celular.'), [(v) => /^9\d{8}$/.test(String(v).trim()), 'El celular tiene 9 dígitos y empieza con 9.']],
  correo: [lleno('Ingresa el correo.'), [(v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim()), 'Correo no válido.']],
}
