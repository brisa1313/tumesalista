import { API_URL, MODO } from '../config'
import { servidorDemo } from './demo/servidor'

export class ApiError extends Error {
  constructor(status, message, errors) { super(message); this.status = status; this.errors = errors }
}

// Modo efectivo: se decide una sola vez (la primera petición) y se comparte
let modoActivo = MODO === 'auto' ? null : MODO
let deteccion = null
const oyentes = new Set()
export const alCambiarModo = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn) }
export const modoActual = () => modoActivo
const fijarModo = (m) => { modoActivo = m; oyentes.forEach((fn) => fn(m)) }

async function detectarModo() {
  if (modoActivo) return modoActivo
  if (!deteccion) {
    deteccion = (async () => {
      try {
        const ctrl = new AbortController()
        const t = setTimeout(() => ctrl.abort(), 2500)
        const r = await fetch(`${API_URL}/test`, { signal: ctrl.signal })
        clearTimeout(t)
        fijarModo(r.ok ? 'api' : 'demo')
      } catch { fijarModo('demo') }
      return modoActivo
    })()
  }
  return deteccion
}

/**
 * Única puerta de entrada a los datos. Los componentes y Redux no saben si responde Laravel o el modo demo:
 * ambos devuelven lo mismo y lanzan ApiError(status, message, errors) con el mensaje de la regla que falló.
 */
// Tiempo de respuesta (para medir qué tan rápido se mueven los datos)
let ultimaMedicion = null
const oyentesTiempo = new Set()
export const alMedir = (fn) => { oyentesTiempo.add(fn); return () => oyentesTiempo.delete(fn) }
export const ultimaRespuesta = () => ultimaMedicion
const medir = (metodo, ruta, inicio) => {
  ultimaMedicion = { metodo, ruta: ruta.split('?')[0], ms: Math.round(performance.now() - inicio), modo: modoActivo }
  oyentesTiempo.forEach((fn) => fn(ultimaMedicion))
}

export async function request(metodo, ruta, cuerpo, token) {
  const modo = await detectarModo()
  const inicio = performance.now()
  try {
    return await enviar(modo, metodo, ruta, cuerpo, token)
  } finally { medir(metodo, ruta, inicio) }
}

async function enviar(modo, metodo, ruta, cuerpo, token) {
  if (modo === 'demo') return servidorDemo(metodo, ruta, cuerpo, token)
  let r
  try {
    r = await fetch(API_URL + ruta, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    })
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa que la API de Laravel esté encendida.')
  }
  const datos = r.status === 204 ? null : await r.json().catch(() => null)
  if (!r.ok) {
    const primerError = datos?.errors && Object.values(datos.errors)[0]?.[0]
    throw new ApiError(r.status, datos?.message && !/given data|validation/i.test(datos.message) ? datos.message : primerError || datos?.message || 'Ocurrió un error.', datos?.errors)
  }
  return datos
}

// Solo para pruebas automáticas
export const __reiniciarModo = (m = null) => { modoActivo = m; deteccion = null }
