// Esqueleto de carga (se muestra mientras llega la respuesta de la API)
export default function Cargando({ filas = 3, texto = 'Cargando…' }) {
  return (
    <div className="cargando" role="status" aria-label={texto}>
      {Array.from({ length: filas }, (_, i) => <div key={i} className="cargando__fila" style={{ width: `${90 - i * 12}%` }} />)}
    </div>
  )
}
