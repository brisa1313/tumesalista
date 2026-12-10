import { Link } from 'react-router-dom'
export default function NoEncontrado() {
  return <section className="contenedor seccion vacio"><h1 className="h1">Página no encontrada</h1><Link className="btn" to="/">Volver al inicio</Link></section>
}
