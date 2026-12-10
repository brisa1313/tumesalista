import { createContext, useContext, useReducer, useCallback, useEffect, useMemo, useState } from 'react'
import { fijarHoraSimulada } from '../utils/reglas'
import { alCambiarModo, modoActual } from '../api/cliente'

/**
 * Context + useReducer: estado global de la INTERFAZ (no de los datos):
 * sesión del administrador, notificaciones, hora simulada para la demostración y modo de conexión.
 */
const UiContext = createContext(null)

const leerSesion = () => { try { return JSON.parse(sessionStorage.getItem('tumesalista.sesion')) } catch { return null } }

export function uiReducer(state, accion) {
  switch (accion.type) {
    case 'login': return { ...state, sesion: accion.sesion }
    case 'logout': return { ...state, sesion: null }
    case 'toast': return { ...state, toast: { texto: accion.texto, tipo: accion.tipo || 'ok', id: Date.now() } }
    case 'cerrarToast': return { ...state, toast: null }
    case 'horaSimulada': return { ...state, horaSimulada: accion.hora || null }
    default: return state
  }
}

export function UiProvider({ children, inicial }) {
  const [state, dispatch] = useReducer(uiReducer, inicial ?? { sesion: leerSesion(), toast: null, horaSimulada: null })
  const [modo, setModo] = useState(modoActual())

  useEffect(() => alCambiarModo(setModo), [])
  // La sesión vive solo en esta pestaña (sessionStorage) y se guarda el token, nunca la contraseña
  useEffect(() => {
    try { state.sesion ? sessionStorage.setItem('tumesalista.sesion', JSON.stringify(state.sesion)) : sessionStorage.removeItem('tumesalista.sesion') } catch { /* noop */ }
  }, [state.sesion])
  useEffect(() => { fijarHoraSimulada(state.horaSimulada) }, [state.horaSimulada])

  const notificar = useCallback((texto, tipo) => dispatch({ type: 'toast', texto, tipo }), [])
  const valor = useMemo(() => ({ ...state, modo, dispatch, notificar }), [state, modo, notificar])
  return <UiContext.Provider value={valor}>{children}</UiContext.Provider>
}

export const useUi = () => useContext(UiContext)
