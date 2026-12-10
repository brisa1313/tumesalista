import '@testing-library/jest-dom'
import { configure } from '@testing-library/react'

// Las máquinas de GitHub Actions son más lentas que una laptop.
// - Cada prueba tiene hasta 20 s (los flujos completos hacen login, cargan el panel, etc.).
// - findBy*/waitFor esperan hasta 5 s a que aparezca un elemento (por defecto solo 1 s).
jest.setTimeout(20000)
configure({ asyncUtilTimeout: 5000 })
