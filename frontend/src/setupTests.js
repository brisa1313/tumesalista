import '@testing-library/jest-dom'

// Los flujos completos (login + panel) tardan más en las máquinas de GitHub Actions que en una laptop:
// damos 20 s por prueba para que el CI no falle por lentitud del servidor, no por un error real.
jest.setTimeout(20000)
