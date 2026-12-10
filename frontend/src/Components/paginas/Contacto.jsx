import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { selectRestaurantes } from '../../store/catalogoSlice'
import SelectorRestaurante from '../reserva/SelectorRestaurante'
import FichaContacto from '../ui/FichaContacto'
import Cargando from '../ui/Cargando'

// El contacto es con cada restaurante: el comensal elige a cuál escribir
export default function Contacto() {
  const restaurantes = useSelector(selectRestaurantes)
  const hoy = useSelector((s) => s.catalogo.resumenHoy)
  const [params] = useSearchParams()
  const [rid, setRid] = useState(Number(params.get('r')) || null)
  useEffect(() => { if (!rid && restaurantes.length) setRid(restaurantes[0].id) }, [rid, restaurantes])
  const resto = restaurantes.find((r) => r.id === rid)

  return (
    <section className="contenedor seccion">
      <h1 className="h1">Contacto</h1>
      <p className="lead">Elige el restaurante con el que quieres comunicarte.</p>
      {!restaurantes.length ? <Cargando /> : <SelectorRestaurante restaurantes={restaurantes} valor={rid} onChange={setRid} activasHoy={hoy} />}
      {resto && <div className="card" style={{ marginTop: 20 }}><FichaContacto key={resto.id} resto={resto} /></div>}
    </section>
  )
}
