import { configureStore } from '@reduxjs/toolkit'
import catalogo from './catalogoSlice'
import admin from './adminSlice'

// Redux: estado global de los DATOS que vienen de la API
export const crearStore = (preloadedState) => configureStore({ reducer: { catalogo, admin }, preloadedState })
export const store = crearStore()
