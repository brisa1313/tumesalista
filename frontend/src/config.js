// Configuración por entorno (.env.development / .env.production / variables de Vercel)
// REACT_APP_MODO: 'api' = Laravel, 'demo' = datos simulados en el navegador, 'auto' = API y si no responde, demo
export const API_URL = (process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '')
export const MODO = process.env.REACT_APP_MODO || 'auto'
