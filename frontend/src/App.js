import { lazy, Suspense, useEffect } from 'react'
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { cargarRestaurantes, cargarResumenHoy } from './store/catalogoSlice'
import Navegacion from './Components/layout/Navegacion'
import Footer from './Components/layout/Footer'
import Toast from './Components/ui/Toast'
import BannerModo from './Components/ui/BannerModo'
import Cargando from './Components/ui/Cargando'
import Inicio from './Components/paginas/Inicio'
import './App.css'

// Code splitting: cada página se descarga solo cuando el usuario entra a ella
const Restaurantes = lazy(() => import('./Components/paginas/Restaurantes'))
const RestauranteDetalle = lazy(() => import('./Components/paginas/RestauranteDetalle'))
const Reservar = lazy(() => import('./Components/paginas/Reservar'))
const MisReservas = lazy(() => import('./Components/paginas/MisReservas'))
const Servicios = lazy(() => import('./Components/paginas/Servicios'))
const Contacto = lazy(() => import('./Components/paginas/Contacto'))
const PanelAdmin = lazy(() => import('./Components/admin/PanelAdmin'))
const NoEncontrado = lazy(() => import('./Components/paginas/NoEncontrado'))

function SubirAlCambiar() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo?.(0, 0) }, [pathname])
  return null
}

export function Rutas() {
  return (
    <Suspense fallback={<div className="contenedor seccion"><Cargando filas={4} /></div>}>
      <Routes>
        <Route path="/" element={<Inicio />} />
        <Route path="/restaurantes" element={<Restaurantes />} />
        <Route path="/restaurantes/:id" element={<RestauranteDetalle />} />
        <Route path="/reservar" element={<Reservar />} />
        <Route path="/mis-reservas" element={<MisReservas />} />
        <Route path="/servicios" element={<Servicios />} />
        <Route path="/contacto" element={<Contacto />} />
        <Route path="/admin" element={<PanelAdmin />} />
        <Route path="*" element={<NoEncontrado />} />
      </Routes>
    </Suspense>
  )
}

export default function App() {
  const dispatch = useDispatch()
  useEffect(() => { dispatch(cargarRestaurantes()); dispatch(cargarResumenHoy()) }, [dispatch])
  return (
    <HashRouter>
      <SubirAlCambiar />
      <BannerModo />
      <Navegacion />
      <main id="contenido"><Rutas /></main>
      <Footer />
      <Toast />
    </HashRouter>
  )
}
